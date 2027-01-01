// Keep this bootstrap builtin-only. The packaged command and all third-party
// code live in a data-URL payload initialized only after physical-file checks.
import { createHash, randomBytes } from 'node:crypto'
import { execFile } from 'node:child_process'
import { constants, type Stats } from 'node:fs'
import { lstat, mkdir, open, readlink, rename, unlink } from 'node:fs/promises'
import { platform } from 'node:os'
import { dirname, isAbsolute, join, parse, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

declare const __PHONE_PAIR_PACKAGED_ROOT_ENTRY__: boolean
export type RootPhonePairApproval = { path: string; sha256: string; payloadSha256: string }
export class RootPhonePairError extends Error {
  readonly code = 'PHONE_ROOT_TRUST_FAILED'
}
export const phonePairNodeRepair = 'Node 22.12+ is required. Install a root-owned /usr/bin/node using your trusted system package manager (configure an approved Node 22+ package source first), then rerun sudo agentic-remote-phone-pair.'
export const phonePairPolicySavedMessage = 'Phone device policy was saved, but pairing completion was not published. On the phone, use a fresh Connect; no rescan is needed. Never replay the old confirmation or completion attempt.'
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
function trusted(stat: Stats, directory: boolean, path?: string) {
  if (stat.uid !== 0 || stat.mode & 0o6022 || (directory ? !stat.isDirectory() : !stat.isFile() || stat.nlink !== 1)) {
    const reason = stat.uid !== 0 ? 'must be root-owned' :
      (directory ? !stat.isDirectory() : !stat.isFile()) ? 'must be a regular file or directory without symlinks' :
      !directory && stat.nlink !== 1 ? 'own files must not have hardlinks' : 'must be non-writable by group/others, without setuid/setgid'
    throw fail(`${path ? `${JSON.stringify(path)}: ` : ''}${reason}; restore trusted ownership and permissions, then retry`)
  }
}
async function parents(path: string) {
  localPath(path)
  const root = parse(path).root
  const components = [root]
  for (const part of dirname(path).slice(root.length).split('/').filter(Boolean)) components.push(join(components[components.length - 1], part))
  for (const component of components) {
    const before = await lstat(component)
    trusted(before, true, component)
    const handle = await open(component, constants.O_RDONLY | constants.O_DIRECTORY | constants.O_NOFOLLOW)
    try {
      const after = await handle.stat()
      trusted(after, true, component)
      if (!same(before, after)) throw fail(`${JSON.stringify(component)}: parent substituted during open; check this directory before retrying`)
    } finally { await handle.close() }
  }
}
async function trustedFile(path: string, maximum: number, privateFile = false): Promise<Buffer> {
  await parents(path)
  const before = await lstat(path)
  trusted(before, false, path)
  if (before.size > maximum || privateFile && before.mode & 0o0037) throw fail(`${JSON.stringify(path)}: file size or private permissions invalid; restore the expected file and retry`)
  const handle = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK)
  try {
    const opened = await handle.stat()
    trusted(opened, false, path)
    if (!same(before, opened) || opened.size !== before.size || opened.size > maximum) throw fail(`${JSON.stringify(path)}: file substituted during open; check the file before retrying`)
    const bytes = Buffer.alloc(opened.size + 1)
    let length = 0
    while (length < bytes.length) {
      const { bytesRead } = await handle.read(bytes, length, bytes.length - length, length)
      if (!bytesRead) break
      length += bytesRead
    }
    const after = await handle.stat()
    trusted(after, false, path)
    if (!same(opened, after) || length !== opened.size || after.size !== opened.size ||
      after.ctimeMs !== opened.ctimeMs || after.mtimeMs !== opened.mtimeMs) throw fail(`${JSON.stringify(path)}: file changed during read; check the file before retrying`)
    return bytes.subarray(0, length)
  } finally { await handle.close() }
}
export async function verifyRootSystemExecutable(path: string): Promise<{ path: string; stat: Stats }> {
  rootOnly()
  localPath(path)
  function systemTrusted(stat: Stats, directory: boolean, current: string) {
    const name = JSON.stringify(current)
    if (stat.uid !== 0) throw fail(`${name}: system path must be root-owned (UID ${stat.uid})`)
    if (stat.mode & 0o022) throw fail(`${name}: system path is group/other writable`)
    if (stat.mode & 0o6000) throw fail(`${name}: system path has setuid/setgid permissions`)
    if (directory ? !stat.isDirectory() : !stat.isFile()) {
      throw fail(`${name}: system ${directory ? 'directory' : 'regular file'} required`)
    }
    if (!directory && !(stat.mode & 0o111)) throw fail(`${name}: system program is not executable`)
    // Distribution programs may share an inode. Root ownership and protected
    // modes prevent non-root writes through any alias; own files stay single-link.
  }
  const links: { path: string; stat: Stats }[] = []
  const visited = new Set<string>()
  let steps = 0
  for (;;) {
    if (visited.has(path)) throw fail(`${JSON.stringify(path)}: system executable symlink cycle`)
    visited.add(path)
    const parts = path.split('/').filter(Boolean)
    let current = '/', restart = false
    for (let index = -1; index < parts.length; index++) {
      if (++steps > 256) throw fail(`${JSON.stringify(current)}: excessive system executable path resolution`)
      if (index >= 0) current = join(current, parts[index])
      const before = await lstat(current)
      if (before.isSymbolicLink()) {
        // Linux link mode is always 0777. Its root owner and protected parent,
        // not those meaningless mode bits, prevent other users replacing it.
        if (before.uid !== 0) throw fail(`${JSON.stringify(current)}: system symlink must be root-owned (UID ${before.uid})`)
        if (links.length >= 32) throw fail(`${JSON.stringify(current)}: excessive system executable symlinks`)
        const target = await readlink(current)
        const after = await lstat(current)
        if (!same(before, after) || before.ctimeMs !== after.ctimeMs || before.mtimeMs !== after.mtimeMs) {
          throw fail(`${JSON.stringify(current)}: system executable symlink substituted`)
        }
        links.push({ path: current, stat: before })
        const base = isAbsolute(target) ? target : `${dirname(current)}/${target}`
        path = `${base}${parts.slice(index + 1).length ? `/${parts.slice(index + 1).join('/')}` : ''}`
        restart = true
        break
      }
      const directory = index < parts.length - 1
      systemTrusted(before, directory, current)
      const handle = await open(current, constants.O_RDONLY | constants.O_NOFOLLOW |
        (directory ? constants.O_DIRECTORY : constants.O_NONBLOCK))
      try {
        const after = await handle.stat()
        systemTrusted(after, directory, current)
        if (!same(before, after) || !directory && (before.ctimeMs !== after.ctimeMs || before.mtimeMs !== after.mtimeMs)) {
          throw fail(`${JSON.stringify(current)}: system executable path substituted`)
        }
      } finally { await handle.close() }
      if (!directory) {
        for (const link of links) {
          const after = await lstat(link.path)
          if (!same(link.stat, after) || after.uid !== 0 ||
            after.ctimeMs !== link.stat.ctimeMs || after.mtimeMs !== link.stat.mtimeMs) {
            throw fail(`${JSON.stringify(link.path)}: system executable link changed during resolution`)
          }
        }
        return { path: current, stat: before }
      }
    }
    if (!restart) throw fail(`${JSON.stringify(path)}: system executable must be a regular executable file`)
  }
}
async function runtime() {
  rootOnly()
  const [major, minor] = process.versions.node.split('.').map(Number)
  if (major < 22 || major === 22 && minor < 12) throw fail(phonePairNodeRepair)
  if (process.execArgv.length || process.env.NODE_OPTIONS || process.env.NODE_PATH) throw fail('Node preload arguments/environment forbidden; use the installed clean-environment shebang')
  await verifyRootSystemExecutable('/usr/bin/env')
  await verifyRootSystemExecutable('/bin/sh')
  const actual = await verifyRootSystemExecutable(process.execPath)
  const pinned = await verifyRootSystemExecutable('/usr/bin/node')
  if (!same(actual.stat, pinned.stat)) throw fail('executing Node differs from trusted /usr/bin/node')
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
  askServiceAccount?: () => Promise<string>
  isTTY?: boolean
}
async function localAccounts(path: string) {
  const database = (await trustedFile(path, 1024 * 1024)).toString('utf8')
  return database.split('\n').filter(line => line && !line.startsWith('#')).map(line => {
    const fields = line.split(':')
    if (fields.length !== 7 || !/^[0-9]+$/.test(fields[2]) || !/^[0-9]+$/.test(fields[3])) throw fail('invalid trusted OS account database')
    return { name: fields[0], uid: Number(fields[2]), gid: Number(fields[3]), line }
  })
}
async function removeOwnFile(path: string, created: Stats) {
  const current = await lstat(path)
  trusted(current, false)
  if (!same(current, created)) throw fail('setup file changed; explicit owner recovery required')
  await unlink(path)
}
async function firstRunProfile(path: string, options: RootPhonePairHubOptions): Promise<void> {
  if (!(options.isTTY ?? Boolean(process.stdin.isTTY && process.stdout.isTTY))) throw fail('first-run setup requires a trusted root TTY terminal')
  if (!options.askServiceAccount) throw fail('owner profile missing; run the installed tool in a trusted local terminal')
  try { await parents(path) } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
    await parents(dirname(path))
    await mkdir(dirname(path), { mode: 0o755 })
    await parents(path)
  }
  const lockPath = `${path}.setup-lock`
  let lock
  try { lock = await open(lockPath, constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL | constants.O_NOFOLLOW, 0o600) }
  catch { throw fail('first-run setup locked or unavailable; explicit owner recovery required') }
  let lockStat: Stats
  try { lockStat = await lock.stat(); trusted(lockStat, false) } finally { await lock.close() }
  let temporary: { path: string; stat: Stats } | undefined
  try {
    // The lock serializes cooperating root operators. Never replace an existing
    // profile, including an invalid one, with a new first-run identity.
    try { await lstat(path); throw fail('owner profile appeared; rerun and validate it') }
    catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error }
    const name = (await options.askServiceAccount()).trim()
    if (!/^[A-Za-z_][A-Za-z0-9_.-]{0,63}\$?$/.test(name)) throw fail('invalid local service account name')
    const accounts = await localAccounts(options.accountDatabasePath ?? '/etc/passwd')
    const matches = accounts.filter(account => account.name === name)
    if (matches.length !== 1 || accounts.filter(account => account.uid === matches[0].uid).length !== 1) {
      throw fail('service account missing or ambiguous in trusted local OS account database')
    }
    const getent = await verifyRootSystemExecutable('/usr/bin/getent')
    const record = await new Promise<string>((resolve, reject) => {
      execFile(getent.path, ['-s', 'files', '--', 'passwd', name], {
        env: { PATH: '/usr/sbin:/usr/bin:/sbin:/bin' }, encoding: 'utf8', timeout: 5000, maxBuffer: 1024 * 1024,
      }, (error, stdout) => { if (error) reject(fail('local files-only getent lookup failed')); else resolve(stdout) })
    })
    if (record !== `${matches[0].line}\n`) throw fail('getent record does not exactly match the requested local service account')
    const issuerUid = uid(matches[0].uid, 'issuer UID')
    uid(matches[0].gid, 'primary hub GID')
    const temporaryPath = `${path}.setup-${randomBytes(16).toString('hex')}`
    const handle = await open(temporaryPath, constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL | constants.O_NOFOLLOW, 0o600)
    try {
      temporary = { path: temporaryPath, stat: await handle.stat() }
      trusted(temporary.stat, false)
      await handle.writeFile(`${JSON.stringify({ version: 1, issuerUid })}\n`)
      await handle.sync()
    } finally { await handle.close() }
    await rename(temporaryPath, path)
    temporary = undefined
    const parent = await open(dirname(path), constants.O_RDONLY | constants.O_DIRECTORY | constants.O_NOFOLLOW)
    try { await parent.sync() } finally { await parent.close() }
  } finally {
    try { if (temporary) await removeOwnFile(temporary.path, temporary.stat) }
    finally { await removeOwnFile(lockPath, lockStat) }
  }
}
// The separate owner profile contains only the configured issuer UID. The
// strict original phone.json and its ciphertext remain byte-for-byte unchanged.
export async function resolveRootPhonePairHub(options: RootPhonePairHubOptions): Promise<{ hubUid: number; hubGid: number }> {
  rootOnly()
  let hubUid = options.hubUid === undefined ? undefined : uid(options.hubUid, 'hub UID')
  const explicitGid = options.hubGid === undefined ? undefined : uid(options.hubGid, 'hub GID')
  if (hubUid === undefined) {
    const path = options.operatorConfigPath ?? '/etc/agentic-remote/phone-pair-operator.json'
    try { await lstat(path) } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
      await firstRunProfile(path, options)
    }
    let profile: unknown
    try {
      profile = JSON.parse((await trustedFile(path, 4096, true)).toString('utf8'))
    } catch (error) {
      if (error instanceof RootPhonePairError) throw error
      throw fail(`${JSON.stringify(path)}: hub settings unavailable; restore the trusted settings file or choose the hub account again`)
    }
    if (!profile || typeof profile !== 'object' || Array.isArray(profile) ||
      Object.keys(profile).sort().join(',') !== 'issuerUid,version' || (profile as { version?: unknown }).version !== 1) {
      throw fail('invalid owner operator profile')
    }
    hubUid = uid((profile as { issuerUid?: unknown }).issuerUid, 'issuer UID')
  }
  if (explicitGid !== undefined) return { hubUid, hubGid: explicitGid }
  const matches = (await localAccounts(options.accountDatabasePath ?? '/etc/passwd'))
    .filter(account => account.uid === hubUid).map(account => uid(account.gid, 'primary hub GID'))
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
export function phonePairFailureMessage(error: unknown): string {
  const code = error instanceof Error && 'code' in error ? error.code : undefined
  const message = error instanceof Error ? error.message : ''
  return code === 'PHONE_POLICY_PERSISTED' ? `${phonePairPolicySavedMessage}\n` :
    code === 'PHONE_ENROLLMENT_DECLINED' ? 'Nothing was changed.\n' :
    code === 'PHONE_ENROLLMENT_EXPIRED' ? 'Pairing code expired. Nothing was changed. Run agentic-remote-phone-pair again.\n' :
    code === 'PHONE_ROOT_TRUST_FAILED' ? `${message}\nCheck the named file using trusted system tools, then retry.\n` :
    code === 'PHONE_ENROLLMENT_FAILED' ? `${message}\n` :
    'Phone pairing did not finish. Check /etc/agentic-remote/phone.json and /etc/agentic-remote/phone-devices.json ownership and permissions, then retry from a local root terminal.\n'
}
if (typeof __PHONE_PAIR_PACKAGED_ROOT_ENTRY__ !== 'undefined' ? __PHONE_PAIR_PACKAGED_ROOT_ENTRY__ : directlyLaunched) {
  runRootPhonePair(process.argv.slice(2)).catch(error => {
    process.stderr.write(phonePairFailureMessage(error))
    process.exitCode = 1
  })
}
