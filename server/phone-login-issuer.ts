import { execFile } from 'node:child_process'
import {
  createHash, createPrivateKey, createPublicKey, ECDH, generateKeyPairSync, type KeyObject,
} from 'node:crypto'
import { createReadStream } from 'node:fs'
import { lstat, readFile } from 'node:fs/promises'
import { platform, userInfo } from 'node:os'
import { dirname, resolve } from 'node:path'
import { z } from 'zod'

export type PhoneLoginIssuer = {
  origin: string
  deviceKey: string
  issuerKey: KeyObject
  issue: (current: () => boolean) => Promise<string>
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

function requireValid(condition: unknown): asserts condition {
  if (!condition) throw new Error('Phone login unavailable')
}

// Never surface a parser, subprocess or filesystem diagnostic to the caller.
async function guarded<T>(operation: () => Promise<T>): Promise<T> {
  try {
    return await operation()
  } catch {
    throw new Error('Phone login unavailable')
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
    const fail = () => reject(new Error('Phone login unavailable'))
    const child = execFile(file, args, { ...commandOptions(), encoding: 'buffer' }, (error, stdout, stderr) => {
      // Some CLI builds write user status to stderr instead of stdout.
      const userStatus = args[0] === 'user'
      if (error || (userStatus && stdout.length && stderr.length)) {
        stdout.fill(0)
        stderr.fill(0)
        fail()
      } else if (userStatus && !stdout.length) {
        accept(stderr)
      } else {
        stderr.fill(0)
        accept(stdout)
      }
    })
    // Send key bytes only after launch; even debug output of child options
    // must never contain the private key.
    child.stdin?.on('error', fail).end(input)
  })
}

async function query(cli: string, args: string[]): Promise<unknown> {
  const output = await runCommand(cli, [...args, '--json'])
  try {
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(output))
  } finally {
    output.fill(0)
  }
}

const denyOnly = z.array(z.object({ isDeny: z.literal(true) }))
const account = z.object({ status: z.string().regex(/^logged in$/i), provider: z.string(), username: z.string() })
const connect = z.strictObject({
  token: z.string().min(1).max(16384).regex(/^[A-Za-z0-9._~+/-]+=*$/),
  scope: z.literal('connect').optional(),
  scopes: z.tuple([z.literal('connect')]).optional(),
})

async function checkAccess(profile: PhoneGrantProfile) {
  const { id, port, cluster, qualified } = tunnelFor(profile.origin)
  const run = (...args: string[]) => query(profile.cliPath, args)
  const identity = account.parse(await run('user', 'show'))
  requireValid(identity.provider === profile.provider && identity.username === profile.username)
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
  z.object({
    tunnel: z.object({ ...metadata, tunnelId: z.literal(qualified), ports: z.tuple([singlePort]) }),
  }).parse(await run('show', qualified))
  const acl = z.object({ ...metadata, accessControlEntries: denyOnly, portNumber: z.never().optional() })
  acl.parse(await run('access', 'list', qualified))
  acl.extend({ portNumber: z.literal(Number(port)).optional() })
    .parse(await run('access', 'list', qualified, '--port-number', port))
  return qualified
}

export function verifiedPhoneGrant(profile: PhoneGrantProfile, current?: () => Promise<boolean>): Promise<string> {
  return guarded(async () => {
    const pinned = cliProfile.parse(profile)
    tunnelFor(pinned.origin)
    await checkCli(pinned)
    const qualified = await checkAccess(pinned)
    if (current) requireValid(await current())
    const { token } = connect.parse(await query(pinned.cliPath, ['token', qualified, '--scopes', 'connect']))
    await checkAccess(pinned)
    await checkCli(pinned)
    return token
  })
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
    return {
      origin, deviceKey, issuerKey,
      issue: (current) => guarded(async () => {
        requireValid(await readProfile(path) === original)
        const stillApproved = async () => await readProfile(path) === original && current()
        const grant = await verifiedPhoneGrant(profile, stillApproved)
        requireValid(await stillApproved())
        return grant
      }),
    }
  })
}
