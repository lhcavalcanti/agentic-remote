import { execFile } from 'node:child_process'
import {
  createHash, createPrivateKey, createPublicKey, ECDH, generateKeyPairSync, type KeyObject,
} from 'node:crypto'
import { createReadStream } from 'node:fs'
import { lstat, readFile } from 'node:fs/promises'
import { platform, userInfo } from 'node:os'
import { dirname, resolve } from 'node:path'
import { z } from 'zod'

export const phoneLoginSteps = [
  'profile', 'cli', 'account', 'tunnel', 'acl', 'port-acl', 'precheck-wait', 'issue-profile', 'issue-cli',
  'liveness', 'token', 'recheck-account', 'recheck-tunnel', 'recheck-acl', 'recheck-port-acl', 'recheck-cli',
  'final-liveness',
] as const
export const phoneLoginCategories = ['timeout', 'exit', 'output', 'mismatch', 'deadline', 'closed', 'io', 'internal'] as const
export type PhoneLoginStep = typeof phoneLoginSteps[number]
export type PhoneLoginCategory = typeof phoneLoginCategories[number]
// Receives only fixed names and a duration, never data from a step.
export type PhoneLoginTrace = (step: PhoneLoginStep, ms: number, outcome: 'ok' | PhoneLoginCategory) => void
export type PhoneLoginLiveness = 'ok' | 'deadline' | 'closed' | 'mismatch'
type Liveness = () => PhoneLoginLiveness | Promise<PhoneLoginLiveness>

// Started once the device proof verifies; issues at most one grant.
export type PreparedPhoneGrant = { issue: (current: Liveness) => Promise<string> }

export type PhoneLoginIssuer = {
  origin: string
  deviceKey: string
  issuerKey: KeyObject
  // `pending` turns false once the attempt can no longer be approved.
  prepare: (trace: PhoneLoginTrace, pending: () => boolean) => PreparedPhoneGrant
}

const cliProfile = z.object({
  origin: z.string().max(128),
  username: z.string().min(1).max(320).regex(/^[^\s\p{Cc}]+$/u),
  provider: z.string().regex(/^(github|aad|entra|microsoft|microsoft entra id|azure active directory)$/i),
  cliPath: z.string().max(4096),
  cliSha256: z.string().regex(/^[0-9a-f]{64}$/),
})
export type PhoneGrantProfile = z.infer<typeof cliProfile>

const operatorProfile = z.strictObject({
  ...cliProfile.shape,
  deviceKey: z.string().length(87),
  issuerPublicKey: z.string().length(87),
  issuerCredential: z.string().max(8192),
})

class PhoneLoginFailure extends Error {
  constructor(readonly category: PhoneLoginCategory) {
    super('Phone login unavailable')
  }
}

function requireValid(condition: unknown, category: PhoneLoginCategory = 'mismatch'): asserts condition {
  if (!condition) throw new PhoneLoginFailure(category)
}

function categoryOf(error: unknown): PhoneLoginCategory {
  if (error instanceof PhoneLoginFailure) return error.category
  if (error instanceof z.ZodError) return 'mismatch'
  if (error instanceof Error && typeof (error as NodeJS.ErrnoException).code === 'string') return 'io'
  return 'internal'
}

async function step<T>(trace: PhoneLoginTrace | undefined, name: PhoneLoginStep, run: () => Promise<T>): Promise<T> {
  const started = performance.now()
  try {
    const result = await run()
    trace?.(name, performance.now() - started, 'ok')
    return result
  } catch (error) {
    trace?.(name, performance.now() - started, categoryOf(error))
    throw error
  }
}

async function live(current: Liveness) {
  const state = await current()
  if (state !== 'ok') throw new PhoneLoginFailure(phoneLoginCategories.includes(state) ? state : 'internal')
}

// Whether the Dev Tunnels CLI tolerates concurrent use of its login store is
// undocumented, so every invocation in this process runs one at a time. A
// submitted approval's work goes first; background pre-checks wait while any
// approval runs; otherwise the earliest-started chain continues.
type Waiter = { order: number; urgent: () => boolean; start: () => void }
const waiters: Waiter[] = []
let cliBusy = false
let approvals = 0
let chains = 0

function dispatch() {
  if (cliBusy) return
  const urgent = waiters.filter(waiter => waiter.urgent())
  const eligible = urgent.length || approvals ? urgent : waiters
  const next = eligible.reduce<Waiter | undefined>((first, waiter) => !first || waiter.order < first.order ? waiter : first, undefined)
  if (!next) return
  waiters.splice(waiters.indexOf(next), 1)
  cliBusy = true
  next.start()
}

function exclusive<T>(operation: () => Promise<T>,
  { order = ++chains, urgent = () => true }: { order?: number; urgent?: () => boolean } = {}): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    waiters.push({ order, urgent, start: () => {
      void Promise.resolve().then(operation).then(resolve, reject).finally(() => {
        cliBusy = false
        dispatch()
      })
    } })
    dispatch()
  })
}

async function approving<T>(operation: () => Promise<T>): Promise<T> {
  approvals += 1
  try {
    return await operation()
  } finally {
    approvals -= 1
    dispatch()
  }
}

// Never surface a parser, subprocess or filesystem diagnostic to the caller;
// only a fixed category survives.
async function guarded<T>(operation: () => Promise<T>): Promise<T> {
  try {
    return await operation()
  } catch (error) {
    throw new PhoneLoginFailure(categoryOf(error))
  }
}

function tunnelFor(origin: string) {
  const parts = /^https:\/\/([a-z0-9](?:[a-z0-9-]*[a-z0-9])?)-([1-9]\d{0,4})\.([a-z][a-z0-9]{1,14})\.devtunnels\.ms$/.exec(origin)
  requireValid(parts)
  const [, id, port, cluster] = parts
  const qualified = `${id}.${cluster}`
  const selected = process.env.AGENTIC_REMOTE_DEVTUNNEL_ID?.trim()
  const origins = process.env.AGENTIC_REMOTE_ALLOWED_ORIGINS?.split(',').map((entry) => entry.trim())
  requireValid(id.length + port.length < 63 && Number(port) <= 65535 &&
    port === (process.env.PORT || '4318') && origins?.includes(origin) &&
    (!selected || selected === qualified || selected === id))
  return { id, port, cluster, qualified }
}

// A root-owned file in a replaceable directory is still worker-controlled.
// Check the complete chain from / down, rejecting symlinks at every step.
async function trustedPath(path: string, config = false) {
  requireValid(platform() === 'linux' && resolve(path) === path && path !== '/' && (!config || path.startsWith('/etc/')))
  const parents: string[] = []
  for (let parent = dirname(path); ; parent = dirname(parent)) {
    parents.push(parent)
    if (parent === '/') break
  }
  for (const parent of parents.reverse()) {
    const stat = await lstat(parent)
    requireValid(stat.isDirectory() && stat.uid === 0 && !(stat.mode & 0o022))
  }
  const stat = await lstat(path)
  requireValid(stat.isFile() && stat.uid === 0 && !(stat.mode & 0o6022))
  if (config) requireValid(!(stat.mode & 0o007) && stat.size <= 16384)
  else requireValid(stat.mode & 0o111)
}

async function checkCli(profile: PhoneGrantProfile) {
  requireValid(!profile.cliPath.startsWith('/mnt/') && !/\.exe$/i.test(profile.cliPath))
  await trustedPath(profile.cliPath)
  const hash = createHash('sha256')
  let first = true
  for await (const chunk of createReadStream(profile.cliPath)) {
    // Reject Windows interop even for a renamed, pinned PE executable.
    if (first) requireValid(chunk[0] !== 0x4d || chunk[1] !== 0x5a)
    first = false
    hash.update(chunk)
  }
  requireValid(!first)
  requireValid(hash.digest('hex') === profile.cliSha256)
}

function commandOptions() {
  const { uid, homedir } = userInfo()
  requireValid(uid > 0)
  return {
    cwd: '/',
    env: { PATH: '/usr/bin:/bin', HOME: homedir, LANG: 'C.UTF-8', DOTNET_EnableDiagnostics: '0' },
    timeout: 6000,
    maxBuffer: 256 * 1024,
    killSignal: 'SIGKILL' as const,
  }
}

function runCommand(file: string, args: string[], input?: Buffer): Promise<Buffer> {
  return new Promise((accept, reject) => {
    const fail = (category: PhoneLoginCategory) => reject(new PhoneLoginFailure(category))
    const child = execFile(file, args, { ...commandOptions(), encoding: 'buffer' }, (error, stdout, stderr) => {
      // Some CLI builds write user status to stderr instead of stdout.
      const userStatus = args[0] === 'user'
      if (error || (userStatus && stdout.length && stderr.length)) {
        stdout.fill(0)
        stderr.fill(0)
        const code = (error as NodeJS.ErrnoException | null)?.code as unknown
        fail(!error ? 'output'
          : error.killed ? 'timeout'
          : code === 'ERR_CHILD_PROCESS_STDIO_MAXBUFFER' ? 'output'
          : typeof code === 'number' || error.signal ? 'exit'
          : 'io')
      } else if (userStatus && !stdout.length) {
        accept(stderr)
      } else {
        stderr.fill(0)
        accept(stdout)
      }
    })
    // Send key bytes only after launch; even debug output of child options
    // must never contain the private key.
    child.stdin?.on('error', () => fail('io')).end(input)
  })
}

async function query(cli: string, args: string[]): Promise<unknown> {
  const output = await runCommand(cli, [...args, '--json'])
  try {
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(output))
  } catch {
    throw new PhoneLoginFailure('output')
  } finally {
    output.fill(0)
  }
}

const denyOnly = z.array(z.object({ isDeny: z.literal(true) }))
const account = z.object({ status: z.string().regex(/^logged in$/i), provider: z.string(), username: z.string() })
// `devtunnel token --scopes connect --json`. Current CLIs (seen in 1.0.1435 and
// 1.0.2214) also print the tunnel (spelled `tunneldId`), a port list, lifetime
// and expiry; any it sends must name exactly the configured tunnel and port.
// Only the token leaves this function.
const connectFor = (qualified: string, port: string) => z.strictObject({
  token: z.string().min(1).max(16384).regex(/^[A-Za-z0-9._~+/-]+=*$/),
  scope: z.literal('connect').optional(),
  scopes: z.tuple([z.literal('connect')]).optional(),
  tunneldId: z.literal(qualified).optional(),
  ports: z.union([z.tuple([]), z.tuple([z.union([z.literal(Number(port)), z.literal(port)])])]).optional(),
  lifeTime: z.string().max(64).optional(),
  expiration: z.string().max(64).optional(),
})

type AccessSteps = Record<'account' | 'tunnel' | 'acl' | 'port-acl', PhoneLoginStep>
const accessSteps: AccessSteps = { account: 'account', tunnel: 'tunnel', acl: 'acl', 'port-acl': 'port-acl' }
const accessRechecks: AccessSteps = {
  account: 'recheck-account', tunnel: 'recheck-tunnel', acl: 'recheck-acl', 'port-acl': 'recheck-port-acl',
}

// Runs one named check; a pre-check takes a separate CLI turn for each.
type Turn = <T>(name: PhoneLoginStep, body: () => Promise<T>) => Promise<T>

async function checkAccess(profile: PhoneGrantProfile, names = accessSteps, turn: Turn = (_name, body) => body()) {
  const { id, port, cluster, qualified } = tunnelFor(profile.origin)
  const run = (...args: string[]) => query(profile.cliPath, args)
  await turn(names.account, async () => {
    const identity = account.parse(await run('user', 'show'))
    requireValid(identity.provider === profile.provider && identity.username === profile.username)
  })
  const metadata = {
    clusterId: z.literal(cluster).optional(),
    tunnelId: z.enum([id, qualified]).optional(),
    isPublic: z.literal(false).optional(),
    allowAnonymous: z.literal(false).optional(),
    accessControl: z.union([denyOnly, z.object({ entries: denyOnly })]).optional(),
    accessControlEntries: denyOnly.optional(),
  }
  const singlePort = z.object({
    ...metadata, portNumber: z.literal(Number(port)), protocol: z.string().regex(/^(http|https|auto)$/i),
  })
  await turn(names.tunnel, async () => {
    z.object({
      tunnel: z.object({ ...metadata, tunnelId: z.literal(qualified), ports: z.tuple([singlePort]) }),
    }).parse(await run('show', qualified))
  })
  const acl = z.object({ ...metadata, accessControlEntries: denyOnly, portNumber: z.never().optional() })
  await turn(names.acl, async () => { acl.parse(await run('access', 'list', qualified)) })
  await turn(names['port-acl'], async () => {
    acl.extend({ portNumber: z.literal(Number(port)).optional() })
      .parse(await run('access', 'list', qualified, '--port-number', port))
  })
  return qualified
}

/**
 * The read-only checks that must pass before a grant is requested: the pinned
 * CLI, then account, tunnel and both ACLs. Nothing here can mint, so it may
 * start as soon as the device proof verifies.
 */
export function precheckPhoneGrant(profile: PhoneGrantProfile, trace?: PhoneLoginTrace,
  pending?: () => boolean, claimed: () => boolean = () => true): Promise<void> {
  // Work for an expired or abandoned attempt stops before its next CLI call.
  const ready = () => requireValid(!pending || pending(), 'deadline')
  // Each step takes its own CLI turn, so a submitted approval runs ahead of
  // background pre-checks for an attempt that is not `claimed`.
  const order = ++chains
  const turn: Turn = (name, body) =>
    exclusive(() => step(trace, name, async () => { ready(); return body() }), { order, urgent: claimed })
  return guarded(async () => {
    const pinned = cliProfile.parse(profile)
    tunnelFor(pinned.origin)
    await turn('cli', () => checkCli(pinned))
    await checkAccess(pinned, accessSteps, turn)
  })
}

/**
 * Requests a `connect` grant only after every pre-check passed, then repeats
 * every check and discards the grant if any fails. `prechecked` is the
 * attempt's own precheckPhoneGrant result for this profile; without it the
 * pre-checks run here.
 */
export function verifiedPhoneGrant(profile: PhoneGrantProfile, current?: Liveness,
  { trace, prechecked }: { trace?: PhoneLoginTrace; prechecked?: Promise<void> } = {}): Promise<string> {
  return guarded(() => approving(async () => {
    const pinned = cliProfile.parse(profile)
    const { qualified, port } = tunnelFor(pinned.origin)
    if (prechecked) await step(trace, 'precheck-wait', () => prechecked)
    else await precheckPhoneGrant(pinned, trace)
    return exclusive(async () => {
      // The pre-check may be minutes old; pin the binary again right before it mints.
      if (prechecked) await step(trace, 'issue-cli', () => checkCli(pinned))
      if (current) await step(trace, 'liveness', () => live(current))
      const { token } = await step(trace, 'token', async () =>
        connectFor(qualified, port).parse(await query(pinned.cliPath, ['token', qualified, '--scopes', 'connect'])))
      await checkAccess(pinned, accessRechecks, (name, body) => step(trace, name, body))
      await step(trace, 'recheck-cli', () => checkCli(pinned))
      return token
    })
  }))
}

const creds = '/usr/bin/systemd-creds'
const credentialName = '--name=agentic-remote.phone-login'

function credential(action: 'encrypt' | 'decrypt', input: Buffer) {
  const args = ['--user', credentialName, ...(action === 'encrypt' ? ['--with-key=host'] : []), action, '-', '-']
  return runCommand(creds, args, input)
}

// Non-root systemd-creds can delegate selection to the system service. Only
// allow its user-scoped host formats (systemd src/shared/creds-util.h).
const scopedHostFormats = new Set([
  '55b9ed1d38594d43a8319d2ebb332ac6', // CRED_AES256_GCM_BY_HOST_SCOPED
  'ef4ac13679a9480ea7db68897f9f165d', // CRED_AES256_GCM_BY_HOST_AND_TPM2_HMAC_SCOPED
  'adbc4ca3efb64201ba881b6f2e4095ea', // CRED_AES256_GCM_BY_HOST_AND_TPM2_HMAC_WITH_PK_SCOPED
])

function checkedCiphertext(text: string) {
  const encrypted = Buffer.from(text, 'base64')
  requireValid(encrypted.toString('base64') === text &&
    scopedHostFormats.has(encrypted.subarray(0, 16).toString('hex')))
  return text
}

export function checkPhoneCredentials() {
  return guarded(async () => {
    await trustedPath(creds)
    const probe = Buffer.from('agentic-remote phone login probe')
    const encrypted = await credential('encrypt', probe)
    const scoped = checkedCiphertext(encrypted.toString('utf8').replace(/\s/g, ''))
    requireValid((await credential('decrypt', Buffer.from(scoped))).equals(probe))
  })
}

function publicPoint(key: KeyObject) {
  const { x, y, crv } = createPublicKey(key).export({ format: 'jwk' })
  requireValid(crv === 'P-256' && x && y)
  return Buffer.concat([Buffer.from([4]), Buffer.from(x, 'base64url'), Buffer.from(y, 'base64url')]).toString('base64url')
}

export function provisionPhoneLoginKey() {
  return guarded(async () => {
    await trustedPath(creds)
    const { privateKey } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' })
    const der = privateKey.export({ format: 'der', type: 'pkcs8' })
    try {
      const encrypted = await credential('encrypt', der)
      const issuerCredential = checkedCiphertext(encrypted.toString('utf8').replace(/\s/g, ''))
      return { issuerCredential, issuerPublicKey: publicPoint(privateKey) }
    } finally {
      der.fill(0)
    }
  })
}

async function readProfile(path: string) {
  await trustedPath(path, true)
  return readFile(path, 'utf8')
}

export function preflightPhoneLogin() {
  return guarded(async () => {
    const path = process.env.AGENTIC_REMOTE_PHONE_LOGIN_CONFIG
    requireValid(path)
    const profile = z.union([cliProfile.strict(), operatorProfile]).parse(JSON.parse(await readProfile(path)))
    await checkCli(profile)
    await checkAccess(profile)
  })
}

export async function loadPhoneLoginIssuer(): Promise<PhoneLoginIssuer | undefined> {
  const path = process.env.AGENTIC_REMOTE_PHONE_LOGIN_CONFIG
  if (!path) return undefined
  return guarded(async () => {
    const original = await readProfile(path)
    const profile = operatorProfile.parse(JSON.parse(original))
    const { origin, deviceKey, issuerPublicKey, issuerCredential } = profile
    tunnelFor(origin)
    const point = Buffer.from(deviceKey, 'base64url')
    requireValid(deviceKey !== issuerPublicKey && point.length === 65 && point[0] === 4 && point.toString('base64url') === deviceKey &&
      ECDH.convertKey(point, 'prime256v1').equals(point))
    await checkCli(profile)
    await trustedPath(creds)
    const der = await credential('decrypt', Buffer.from(checkedCiphertext(issuerCredential)))
    let issuerKey: KeyObject
    try {
      issuerKey = createPrivateKey({ key: der, format: 'der', type: 'pkcs8' })
      requireValid(issuerKey.asymmetricKeyType === 'ec' && issuerKey.asymmetricKeyDetails?.namedCurve === 'prime256v1' &&
        publicPoint(issuerKey) === issuerPublicKey)
    } finally {
      der.fill(0)
    }
    const unchanged = async () => requireValid(await readProfile(path) === original)
    return {
      origin, deviceKey, issuerKey,
      prepare: (trace, pending) => {
        let used = false
        const prechecked = guarded(async () => {
          await step(trace, 'profile', unchanged)
          await precheckPhoneGrant(profile, trace, pending, () => used)
        })
        // Awaited by issue; an abandoned attempt must not raise an unhandled rejection.
        prechecked.catch(() => {})
        return {
          issue: (current) => guarded(async () => {
            requireValid(!used)
            used = true
            return approving(async () => {
              await step(trace, 'issue-profile', unchanged)
              const stillApproved = async () => await readProfile(path) === original ? current() : 'mismatch'
              const grant = await verifiedPhoneGrant(profile, stillApproved, { trace, prechecked })
              await step(trace, 'final-liveness', () => live(stillApproved))
              return grant
            })
          }),
        }
      },
    }
  })
}
