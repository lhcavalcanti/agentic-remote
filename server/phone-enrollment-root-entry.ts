// Keep this bootstrap builtin-only. The packaged command and all third-party
// code live in a data-URL payload initialized only after physical-file checks.
import { createHash } from 'node:crypto'
import { constants, type Stats } from 'node:fs'
import { lstat, open } from 'node:fs/promises'
import { platform } from 'node:os'
import { dirname, isAbsolute, join, parse, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

declare const __PHONE_PAIR_PACKAGED_ROOT_ENTRY__: boolean
export type RootPhonePairApproval = { path: string; sha256: string; payloadSha256: string }
export class RootPhonePairError extends Error {}
const fail = (reason: string) => new RootPhonePairError(`Root phone tool refused: ${reason}`)
const sha256 = (bytes: string | Buffer) => createHash('sha256').update(bytes).digest('hex')
const same = (a: Stats, b: Stats) => a.dev === b.dev && a.ino === b.ino
const maxArtifact = 16 * 1024 * 1024

function rootOnly() {
  if (platform() !== 'linux' || process.getuid?.() !== 0 || process.geteuid?.() !== 0) {
    throw fail('local Linux root required')
  }
}
function localPath(path: string) {
  if (!isAbsolute(path) || path.includes('\0') || resolve(path) !== path) throw fail('normalized absolute local path required')
}
function trusted(stat: Stats, directory: boolean) {
  if (stat.uid !== 0 || stat.mode & 0o6022 || (directory ? !stat.isDirectory() : !stat.isFile() || stat.nlink !== 1)) {
    throw fail('code, dependencies and every parent must be root-owned, non-writable by group/others, without symlinks or hardlinks')
  }
}
async function parents(path: string) {
  localPath(path)
  const root = parse(path).root
  const components = [root]
  for (const part of dirname(path).slice(root.length).split('/').filter(Boolean)) components.push(join(components[components.length - 1], part))
  for (const component of components) {
    const before = await lstat(component)
    trusted(before, true)
    const handle = await open(component, constants.O_RDONLY | constants.O_DIRECTORY | constants.O_NOFOLLOW)
    try {
      const after = await handle.stat()
      trusted(after, true)
      if (!same(before, after)) throw fail('parent substituted during open')
    } finally { await handle.close() }
  }
}
async function trustedFile(path: string, maximum: number, privateFile = false): Promise<Buffer> {
  await parents(path)
  const before = await lstat(path)
  trusted(before, false)
  if (before.size > maximum || privateFile && before.mode & 0o0037) throw fail('file size or private permissions invalid')
  const handle = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK)
  try {
    const opened = await handle.stat()
    trusted(opened, false)
    if (!same(before, opened) || opened.size !== before.size || opened.size > maximum) throw fail('file substituted during open')
    const bytes = Buffer.alloc(opened.size + 1)
    let length = 0
    while (length < bytes.length) {
      const { bytesRead } = await handle.read(bytes, length, bytes.length - length, length)
      if (!bytesRead) break
      length += bytesRead
    }
    const after = await handle.stat()
    trusted(after, false)
    if (!same(opened, after) || length !== opened.size || after.size !== opened.size ||
      after.ctimeMs !== opened.ctimeMs || after.mtimeMs !== opened.mtimeMs) throw fail('file changed during read')
    return bytes.subarray(0, length)
  } finally { await handle.close() }
}
async function runtime() {
  rootOnly()
  const [major, minor] = process.versions.node.split('.').map(Number)
  if (major < 22 || major === 22 && minor < 12) throw fail('trusted Node 22.12+ required')
  if (process.execArgv.length || process.env.NODE_OPTIONS || process.env.NODE_PATH) throw fail('Node preload arguments/environment forbidden; use the installed clean-environment shebang')
  await parents(process.execPath)
  const before = await lstat(process.execPath)
  trusted(before, false)
  const executable = await open(process.execPath, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK)
  try {
    const after = await executable.stat()
    trusted(after, false)
    if (!same(before, after)) throw fail('Node executable substituted')
  } finally { await executable.close() }
}
function embeddedPayload(bytes: Buffer) {
  const matches = [...bytes.toString('utf8').matchAll(/^const phonePairPayload = "([A-Za-z0-9+/=]+)";$/gm)]
  if (matches.length !== 1) throw fail('one self-contained packaged payload required; TS/tsx source is not a root entry')
  const encoded = matches[0][1]
  const decoded = Buffer.from(encoded, 'base64')
  if (!decoded.length || decoded.toString('base64') !== encoded) throw fail('invalid packaged payload')
  return { encoded, decoded }
}
async function snapshot(path: string) {
  rootOnly()
  localPath(path)
  if (/\.(?:[cm]?ts|tsx)$/i.test(path)) throw fail('TS/tsx source entry forbidden; install the reviewed self-contained tool')
  const bytes = await trustedFile(path, maxArtifact)
  const payload = embeddedPayload(bytes)
  return { approval: { path, sha256: sha256(bytes), payloadSha256: sha256(payload.decoded) }, ...payload }
}
export async function verifyRootPhonePairArtifact(path: string): Promise<RootPhonePairApproval> {
  return (await snapshot(path)).approval
}
export async function verifyReviewedRootPhonePairArtifact(path: string, independentlyReviewedSha256: string): Promise<RootPhonePairApproval> {
  rootOnly()
  if (!/^[0-9a-f]{64}$/.test(independentlyReviewedSha256)) throw fail('independently reviewed SHA256 required')
  if (sha256(await trustedFile(path, maxArtifact)) !== independentlyReviewedSha256) throw fail('reviewed artifact hash mismatch; nothing executed')
  const approval = await verifyRootPhonePairArtifact(path)
  if (approval.sha256 !== independentlyReviewedSha256) throw fail('reviewed artifact hash mismatch; nothing executed')
  return approval
}
export async function loadRootPhonePairPayload(path: string) {
  await runtime()
  const verified = await snapshot(path)
  const module = await import(/* @vite-ignore */ `data:text/javascript;base64,${verified.encoded}`) as Record<string, unknown>
  return { approval: verified.approval, module }
}
export async function requireRootPhonePairApproval(approval: RootPhonePairApproval | undefined, executingModuleUrl: string): Promise<void> {
  await runtime()
  if (!approval) throw fail('use the installed agentic-remote-phone-pair, not an imported source command')
  const current = await verifyRootPhonePairArtifact(approval.path)
  if (current.sha256 !== approval.sha256 || current.payloadSha256 !== approval.payloadSha256) throw fail('approved artifact changed')
  const prefix = 'data:text/javascript;base64,'
  if (!executingModuleUrl.startsWith(prefix)) throw fail('command must execute from the approved bundled payload')
  const code = Buffer.from(executingModuleUrl.slice(prefix.length), 'base64')
  if (sha256(code) !== current.payloadSha256) throw fail('executing dependency payload differs from approved artifact')
}

function uid(value: unknown, name: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1 || value > 2147483647) throw fail(`invalid non-root ${name}`)
  return value
}
export type RootPhonePairHubOptions = {
  hubUid?: number; hubGid?: number; operatorConfigPath?: string
  accountDatabasePath?: string
}
// The separate owner profile contains only the configured issuer UID. The
// strict original phone.json and its ciphertext remain byte-for-byte unchanged.
export async function resolveRootPhonePairHub(options: RootPhonePairHubOptions): Promise<{ hubUid: number; hubGid: number }> {
  rootOnly()
  let hubUid = options.hubUid === undefined ? undefined : uid(options.hubUid, 'hub UID')
  const explicitGid = options.hubGid === undefined ? undefined : uid(options.hubGid, 'hub GID')
  if (hubUid === undefined) {
    let profile: unknown
    try {
      profile = JSON.parse((await trustedFile(options.operatorConfigPath ?? '/etc/agentic-remote/phone-pair-operator.json', 4096, true)).toString('utf8'))
    } catch { throw fail('trusted owner operator profile unavailable; complete the one-time owner setup or pass explicit overrides') }
    if (!profile || typeof profile !== 'object' || Array.isArray(profile) ||
      Object.keys(profile).sort().join(',') !== 'issuerUid,version' || (profile as { version?: unknown }).version !== 1) {
      throw fail('invalid owner operator profile')
    }
    hubUid = uid((profile as { issuerUid?: unknown }).issuerUid, 'issuer UID')
  }
  if (explicitGid !== undefined) return { hubUid, hubGid: explicitGid }
  const database = (await trustedFile(options.accountDatabasePath ?? '/etc/passwd', 1024 * 1024)).toString('utf8')
  const matches: number[] = []
  for (const line of database.split('\n')) {
    if (!line || line.startsWith('#')) continue
    const fields = line.split(':')
    if (fields.length !== 7 || !/^[0-9]+$/.test(fields[2]) || !/^[0-9]+$/.test(fields[3])) throw fail('invalid trusted OS account database')
    if (Number(fields[2]) === hubUid) matches.push(uid(Number(fields[3]), 'primary hub GID'))
  }
  if (matches.length !== 1) throw fail('hub UID missing or ambiguous in trusted local OS account database; use explicit owner overrides')
  return { hubUid, hubGid: matches[0] }
}

export async function runRootPhonePair(args: string[]): Promise<void> {
  rootOnly()
  const physical = fileURLToPath(import.meta.url)
  if (process.argv[1] && resolve(process.argv[1]) !== physical) throw fail('launch the physical installed tool, not a symlink or alias')
  const loaded = await loadRootPhonePairPayload(physical)
  if (typeof loaded.module.runPhoneEnrollmentCommand !== 'function') throw fail('packaged command export missing')
  await (loaded.module.runPhoneEnrollmentCommand as (
    args: string[], io: undefined, approval: RootPhonePairApproval
  ) => Promise<void>)(args, undefined, loaded.approval)
}
const directlyLaunched = import.meta.url.startsWith('file:') && process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
if (typeof __PHONE_PAIR_PACKAGED_ROOT_ENTRY__ !== 'undefined' ? __PHONE_PAIR_PACKAGED_ROOT_ENTRY__ : directlyLaunched) {
  runRootPhonePair(process.argv.slice(2)).catch(error => {
    process.stderr.write(error instanceof RootPhonePairError ? `${error.message}\n` :
      'Phone pairing failed; no success confirmed. Check trusted installation, permissions, operator profile, expiry or policy lock.\n')
    process.exitCode = 1
  })
}
