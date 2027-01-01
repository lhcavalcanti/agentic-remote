import { execFile } from 'node:child_process'
import {
  createHash, createPrivateKey, createPublicKey, ECDH, generateKeyPairSync, type KeyObject,
} from 'node:crypto'
import { createReadStream } from 'node:fs'
import { lstat, readFile } from 'node:fs/promises'
import { platform, userInfo } from 'node:os'
import { dirname, resolve } from 'node:path'
import { z } from 'zod'
import { PhoneGrantLedger } from './phone-login-ledger.js'
import { phoneDeviceAuthorities, phoneDeviceID, type PhoneDeviceAuthority } from './phone-login-policy.js'

export const phoneLoginSteps = [
  'profile', 'cli', 'account', 'tunnel', 'acl', 'port-acl', 'precheck-wait', 'issue-profile', 'issue-cli',
  'liveness', 'token', 'recheck-account', 'recheck-tunnel', 'recheck-acl', 'recheck-port-acl', 'recheck-cli',
  'final-liveness', 'issue-state',
] as const
export const phoneLoginCategories = [
  'timeout', 'exit', 'output', 'mismatch', 'signed-out', 'deadline', 'closed', 'io', 'internal',
] as const
export type PhoneLoginStep = typeof phoneLoginSteps[number]
export type PhoneLoginCategory = typeof phoneLoginCategories[number]
export type PhoneLoginFailedStep = { step: PhoneLoginStep | 'unknown'; category: PhoneLoginCategory }
export type PhoneLoginProblem = 'owner-login' | 'executable' | 'tunnel-policy' | 'state' | 'sign-in-needed' | 'unavailable'

/** What a phone is told about the step that failed: no more than that step showed. */
export function phoneLoginProblem({ step, category }: PhoneLoginFailedStep): PhoneLoginProblem {
  if (category === 'deadline' || category === 'closed') return 'sign-in-needed'
  switch (step) {
    case 'account': case 'recheck-account':
      // Signing in again helps when there is no sign-in or it is someone else's, not after a timeout.
      return category === 'signed-out' || category === 'mismatch' ? 'owner-login' : 'unavailable'
    case 'cli': case 'issue-cli': case 'recheck-cli':
      return 'executable'
    case 'tunnel': case 'acl': case 'port-acl': case 'recheck-tunnel': case 'recheck-acl': case 'recheck-port-acl':
      return category === 'mismatch' ? 'tunnel-policy' : 'unavailable'
    case 'issue-state':
      return 'state'
    default:
      return 'unavailable'
  }
}
// Receives only fixed names and a duration, never data from a step.
export type PhoneLoginTrace = (step: PhoneLoginStep, ms: number, outcome: 'ok' | PhoneLoginCategory) => void
export type PhoneLoginLiveness = 'ok' | 'deadline' | 'closed' | 'mismatch'
type Liveness = () => PhoneLoginLiveness | Promise<PhoneLoginLiveness>

// Started once the device proof verifies; issues at most one grant.
export type PreparedPhoneGrant = { issue: (current: Liveness) => Promise<string> }
// An unknown deadline permits legacy delivery, never automatic renewal.
export type MintedPhoneGrant = { token: string; expires?: number }
export type PreparedDetailedPhoneGrant = {
  issue: (current: Liveness) => Promise<MintedPhoneGrant>
  attempted?: () => boolean
}
export type PhoneLoginV2Issuer = {
  device: (id: string) => Promise<PhoneDeviceAuthority | undefined>
  devices?: () => Promise<PhoneDeviceAuthority[]>
  ledger: PhoneGrantLedger
  prepare: (device: PhoneDeviceAuthority, trace: PhoneLoginTrace, pending: () => boolean, renewal: boolean,
    prechecked?: Promise<void>) => PreparedDetailedPhoneGrant
  precheck?: (trace: PhoneLoginTrace, pending: () => boolean, claimed: () => boolean) => Promise<void>
  inspect: (device: PhoneDeviceAuthority) => Promise<'ok' | 'owner-login' | 'unavailable'>
  ownerLoginCommand: string
}

export type PhoneLoginIssuer = {
  origin: string
  deviceKey: string
  issuerKey: KeyObject
  // `pending` turns false once the attempt can no longer be approved.
  prepare: (trace: PhoneLoginTrace, pending: () => boolean) => PreparedPhoneGrant
  v2?: PhoneLoginV2Issuer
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
const absent = (error: unknown) =>
  typeof error === 'object' && error !== null && 'code' in error && error.code === 'ENOENT'
export const defaultPhoneDevicesConfig = '/etc/agentic-remote/phone-devices.json'

async function trustedPath(path: string, config = false, optional = false): Promise<boolean> {
  requireValid(platform() === 'linux' && resolve(path) === path && path !== '/' && (!config || path.startsWith('/etc/')))
  const parents: string[] = []
  for (let parent = dirname(path); ; parent = dirname(parent)) {
    parents.push(parent)
    if (parent === '/') break
  }
  for (const parent of parents.reverse()) {
    try {
      const stat = await lstat(parent)
      requireValid(stat.isDirectory() && stat.uid === 0 && !(stat.mode & 0o022))
    } catch (error) {
      if (!optional || !absent(error)) throw error
    }
  }
  const stat = await lstat(path).catch((error: unknown) => {
    if (optional && absent(error)) return undefined
    throw error
  })
  if (!stat) return false
  requireValid(stat.isFile() && stat.uid === 0 && !(stat.mode & 0o6022))
  if (config) requireValid(!(stat.mode & 0o007) && stat.size <= 16384)
  else requireValid(stat.mode & 0o111)
  return true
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

function runCommand(file: string, args: string[], input?: Buffer, started?: () => void): Promise<Buffer> {
  return new Promise((accept, reject) => {
    const fail = (category: PhoneLoginCategory) => reject(new PhoneLoginFailure(category))
    const options = { ...commandOptions(), encoding: 'buffer' as const }
    started?.()
    const child = execFile(file, args, options, (error, stdout, stderr) => {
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

async function query(cli: string, args: string[], started?: () => void): Promise<unknown> {
  const output = await runCommand(cli, [...args, '--json'], undefined, started)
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
// The CLI's own words (1.0.2214) for no sign-in, and for one it can't renew. It exits normally with either.
const signedOut = z.object({ status: z.string().regex(/^(?:not logged in|login token expired)$/i) })
// `devtunnel token --scopes connect --json`. Current CLIs (seen in 1.0.1435 and
// 1.0.2214) also print the tunnel (spelled `tunneldId`), a port list, lifetime
// and expiry; any it sends must name exactly the configured tunnel and port.
// Legacy callers receive only the token; renewal retains absolute deadlines.
const connectFor = (qualified: string, port: string) => z.strictObject({
  token: z.string().min(1).max(16384).regex(/^[A-Za-z0-9._~+/-]+=*$/),
  scope: z.literal('connect').optional(),
  scopes: z.tuple([z.literal('connect')]).optional(),
  tunneldId: z.literal(qualified).optional(),
  ports: z.union([z.tuple([]), z.tuple([z.union([z.literal(Number(port)), z.literal(port)])])]).optional(),
  lifeTime: z.string().max(64).optional(),
  expiration: z.string().max(64).optional(),
})

function providerDeadline(token: string, expiration: string | undefined, now: number): number | undefined {
  let claims: unknown
  const parts = token.split('.')
  if (parts.length === 3) {
    try {
      claims = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'))
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error
      // Opaque tokens may still have an absolute CLI deadline.
    }
  }
  const parsed = z.object({ exp: z.number().finite().optional() }).safeParse(claims)
  if (claims !== undefined && !parsed.success) return undefined
  const jwt = parsed.success && parsed.data.exp !== undefined ? parsed.data.exp * 1000 : undefined
  let cli: number | undefined
  if (expiration !== undefined) {
    const utc = /^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}:\d{2}) UTC$/.exec(expiration)
    const iso = utc ? `${utc[1]}T${utc[2]}.000Z` : expiration
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(iso)) return undefined
    cli = Date.parse(iso)
    if (!Number.isFinite(cli) || new Date(cli).toISOString().slice(0, 19) !== iso.slice(0, 19)) return undefined
  }
  const expires = jwt === undefined ? cli : cli === undefined ? jwt : Math.min(jwt, cli)
  return expires !== undefined && Number.isFinite(expires) && expires > now && expires <= now + 7 * 86_400_000
    ? expires : undefined
}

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
    const shown = await run('user', 'show')
    requireValid(!signedOut.safeParse(shown).success, 'signed-out')
    const identity = account.safeParse(shown)
    requireValid(identity.success, 'output')
    requireValid(identity.data.provider === profile.provider && identity.data.username === profile.username)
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
  options: { trace?: PhoneLoginTrace; prechecked?: Promise<void> } = {}): Promise<string> {
  return verifiedPhoneGrantDetails(profile, current, options).then(({ token }) => token)
}

export function verifiedPhoneGrantDetails(profile: PhoneGrantProfile, current?: Liveness,
  { trace, prechecked, started }: { trace?: PhoneLoginTrace; prechecked?: Promise<void>; started?: () => void } = {}): Promise<MintedPhoneGrant> {
  return guarded(() => approving(async () => {
    const pinned = cliProfile.parse(profile)
    const { qualified, port } = tunnelFor(pinned.origin)
    if (prechecked) await step(trace, 'precheck-wait', () => prechecked)
    else await precheckPhoneGrant(pinned, trace)
    return exclusive(async () => {
      // The pre-check may be minutes old; pin the binary again right before it mints.
      if (prechecked) await step(trace, 'issue-cli', () => checkCli(pinned))
      if (current) await step(trace, 'liveness', () => live(current))
      const minted = await step(trace, 'token', async () =>
        connectFor(qualified, port).parse(await query(pinned.cliPath, ['token', qualified, '--scopes', 'connect'], started)))
      const expires = providerDeadline(minted.token, minted.expiration, Date.now())
      await checkAccess(pinned, accessRechecks, (name, body) => step(trace, name, body))
      await step(trace, 'recheck-cli', () => checkCli(pinned))
      return { token: minted.token, ...(expires === undefined ? {} : { expires }) }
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
    const override = process.env.AGENTIC_REMOTE_PHONE_DEVICES_CONFIG?.trim()
    const devicesPath = override || defaultPhoneDevicesConfig
    let lastPolicyFailure: string | undefined
    const devices = async () => {
      try {
        if (!await trustedPath(devicesPath, true, !override)) {
          throw Object.assign(new Error('Policy not installed'), { code: 'ENOENT' })
        }
        const result = phoneDeviceAuthorities(await readFile(devicesPath, 'utf8'), profile)
        lastPolicyFailure = undefined
        return result
      }
      catch (error) {
        const reason = absent(error) ? 'not installed' : 'unsafe, unreadable or invalid'
        if (lastPolicyFailure !== reason) {
          console.warn(`Phone device policy ${reason}. Renewal, one-step sign-in and QR pairing are disabled. ` +
            'Ask root to run sudo agentic-remote-phone-pair allow-renewal or repair the device policy. Legacy sign-in remains available.')
          lastPolicyFailure = reason
        }
        return []
      }
    }
    await devices()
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
    const ledger = new PhoneGrantLedger(resolve(
      process.env.AGENTIC_REMOTE_DATA_DIR || resolve(userInfo().homedir, '.agentic-remote'), 'phone-login-v2',
    ))
    const device = async (id: string) => {
      await unchanged()
      requireValid(/^[0-9a-f]{64}$/.test(id))
      return (await devices()).find(value => value.id === id)
    }
    const prepare = (trace: PhoneLoginTrace, pending: () => boolean,
      selected?: PhoneDeviceAuthority, renewal = false, enrollmentPrechecked?: Promise<void>): PreparedDetailedPhoneGrant => {
      let used = false
      let mintAttempted = false
      let approved = selected
      let legacyOnly = false
      let renewalDeadline: number | undefined
      const check = async () => {
        await unchanged()
        const next = await device(selected?.id ?? phoneDeviceID(deviceKey))
        if (!selected && !renewal && (legacyOnly || (!approved && !next))) {
          legacyOnly = true
          return
        }
        requireValid(next)
        approved ??= next
        requireValid(next.key === approved.key && next.binding === approved.binding && next.revision === approved.revision)
        if (renewal) {
          requireValid(next.renewal && ledger)
          renewalDeadline ??= (await ledger.snapshot(next.binding))?.deadline
          requireValid(renewalDeadline !== undefined && Date.now() < renewalDeadline, 'deadline')
        }
      }
      const prechecked = guarded(async () => {
        await step(trace, 'profile', check)
        if (enrollmentPrechecked) await enrollmentPrechecked
        else await precheckPhoneGrant(profile, trace, pending, () => used)
      })
      prechecked.catch(() => {})
      return {
        attempted: () => mintAttempted,
        issue: (current) => guarded(async () => {
          requireValid(!used)
          used = true
          return approving(async () => {
            await step(trace, 'issue-profile', check)
            await prechecked
            if (ledger && approved && !legacyOnly) {
              await step(trace, 'issue-state', () => ledger.assertReady(approved!.binding))
            }
            const stillApproved = async () => { await check(); return current() }
            const grant = await verifiedPhoneGrantDetails(profile, stillApproved, {
              trace, prechecked, started: () => { mintAttempted = true },
            })
            await step(trace, 'final-liveness', () => live(stillApproved))
            if (ledger && approved && !legacyOnly) {
              await ledger.record(approved.binding, grant.expires)
              await step(trace, 'final-liveness', () => live(stillApproved))
            }
            return grant
          })
        }),
      }
    }
    const loginExecutable = /^\/[A-Za-z0-9/._-]+$/.test(profile.cliPath) ? profile.cliPath :
      `'${profile.cliPath.replaceAll("'", "'\\''")}'`
    return {
      origin, deviceKey, issuerKey,
      prepare: (trace, pending) => {
        const prepared = prepare(trace, pending)
        return {
          issue: current => prepared.issue(current).then(({ token }) => token),
        }
      },
      v2: {
        device, devices: async () => {
          await unchanged()
          return devices()
        }, ledger, prepare: (selected, trace, pending, renewal, prechecked) => prepare(trace, pending, selected, renewal, prechecked),
        precheck: (trace, pending, claimed) => guarded(async () => {
          await step(trace, 'profile', unchanged)
          await precheckPhoneGrant(profile, trace, pending, claimed)
        }),
        ownerLoginCommand: `${loginExecutable} user login -d${profile.provider.toLowerCase() === 'github' ? ' -g' : ''}`,
        inspect: async (selected: PhoneDeviceAuthority) => {
          let failed: PhoneLoginFailedStep | undefined
          try {
            const before = await device(selected.id)
            requireValid(before?.revision === selected.revision && before.binding === selected.binding)
            await precheckPhoneGrant(profile, (step, _ms, outcome) => {
              if (outcome !== 'ok') failed ??= { step, category: outcome }
            })
            const after = await device(selected.id)
            requireValid(after?.revision === selected.revision && after.binding === selected.binding)
            return 'ok' as const
          } catch {
            return failed && phoneLoginProblem(failed) === 'owner-login' ? 'owner-login' as const : 'unavailable' as const
          }
        },
      },
    }
  })
}
