import { createHash, ECDH, randomBytes } from 'node:crypto'
import { constants, type Stats } from 'node:fs'
import { chown, lstat, mkdir, open, rename, unlink, type FileHandle } from 'node:fs/promises'
import { platform } from 'node:os'
import { dirname, isAbsolute, join, parse, resolve } from 'node:path'
import { z } from 'zod'
import { PhonePairingInvitation, phonePairingProposalDigest, phonePairingProposalSchema as proposal, type PhonePairingProposal } from './phone-enrollment.js'
import { phoneDeviceAuthorities } from './phone-login-policy.js'

const id = z.string().regex(/^[A-Za-z0-9_-]{43}$/)
const point = z.string().length(87)
const publicInvite = z.strictObject({
  version: z.literal(2), id,
  origin: z.string().max(128).regex(/^https:\/\/[a-z0-9-]+\.[a-z0-9]+\.devtunnels\.ms$/),
  issuer: point, issued: z.number().finite(), expires: z.number().finite(),
  hubUid: z.number().int().positive().max(2147483647),
  hubGid: z.number().int().positive().max(2147483647),
})
const digest = z.string().regex(/^[0-9a-f]{64}$/)
const confirmation = z.strictObject({
  version: z.literal(2), id, invitationDigest: digest, proposalDigest: digest, deviceKey: point, epoch: id,
  confirmedAt: z.number().finite(),
})
const statusOptions = z.strictObject({ completion: z.boolean().optional() })
const originalConfig = z.strictObject({
  origin: publicInvite.shape.origin,
  username: z.string().min(1).max(320).regex(/^[^\s\p{Cc}]+$/u),
  provider: z.string().regex(/^(github|aad|entra|microsoft|microsoft entra id|azure active directory)$/i),
  cliPath: z.string().max(4096), cliSha256: z.string().regex(/^[0-9a-f]{64}$/),
  deviceKey: point, issuerPublicKey: point, issuerCredential: z.string().max(8192),
})
export type PublicPhoneInvitation = z.infer<typeof publicInvite>
export type PhoneEnrollmentDecision = { confirmed: boolean; renewal: boolean }
export type PhoneEnrollmentPaths = { directory: string; configPath: string; devicesPath: string }
export type PhoneEnrollmentStatusOptions = z.infer<typeof statusOptions>
export type PhoneEnrollmentCompletionStatus = { status: 'pending' } | { status: 'paired'; confirmedAt: number }
const missing = (error: unknown) => (error as NodeJS.ErrnoException)?.code === 'ENOENT'
export class PhoneEnrollmentError extends Error {}
const failure = (reason: string) => new PhoneEnrollmentError(`Phone enrollment unavailable: ${reason}`)
const hash = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex')
const invitationDigest = (invite: PublicPhoneInvitation) => hash([
  invite.version, invite.id, invite.origin, invite.issuer, invite.issued, invite.expires, invite.hubUid, invite.hubGid,
])

export function requirePhoneEnrollmentRoot() {
  if (platform() !== 'linux' || process.getuid?.() !== 0 || process.geteuid?.() !== 0) {
    throw failure('only a local Linux root operator may change phone permissions')
  }
}
function checkedPoint(key: string) {
  try {
    const bytes = Buffer.from(key, 'base64url')
    if (bytes.length !== 65 || bytes[0] !== 4 || bytes.toString('base64url') !== key ||
      !ECDH.convertKey(bytes, 'prime256v1').equals(bytes)) throw failure('invalid public key')
  } catch { throw failure('invalid public key') }
}
function checkedDirectory(stat: Stats, uid = 0, writable = false) {
  if (!stat.isDirectory() || stat.uid !== uid || stat.mode & 0o6000 ||
    (writable ? (stat.mode & 0o077) !== 0 : (stat.mode & 0o022) !== 0)) {
    throw failure('unsafe directory ownership or permissions')
  }
}
function sameFile(a: Stats, b: Stats) { return a.dev === b.dev && a.ino === b.ino }

// Every component, including the filesystem root, must be trusted. A hub-owned
// proposal directory is opened only after validating its root-owned parent.
async function trustedDirectory(path: string, create = false): Promise<FileHandle> {
  const root = parse(path).root
  const components = [root]
  for (const component of path.slice(root.length).split('/').filter(Boolean)) {
    components.push(join(components[components.length - 1], component))
  }
  let retained: FileHandle | undefined
  try {
    for (const component of components) {
      if (create) {
        try { await mkdir(component, { mode: 0o755 }) } catch (error) {
          if ((error as NodeJS.ErrnoException)?.code !== 'EEXIST') throw error
        }
      }
      const before = await lstat(component)
      checkedDirectory(before)
      const handle = await open(component, constants.O_RDONLY | constants.O_DIRECTORY | constants.O_NOFOLLOW)
      try {
        const after = await handle.stat()
        checkedDirectory(after)
        if (!sameFile(before, after)) throw failure('directory changed during open')
      } catch (error) { await handle.close(); throw error }
      await retained?.close()
      retained = handle
    }
    return retained!
  } catch (error) { await retained?.close(); throw error }
}
function checkedGroupDirectory(stat: Stats, gid: number) {
  checkedDirectory(stat)
  if (stat.gid !== gid || (stat.mode & 0o777) !== 0o750) throw failure('unsafe invitation directory group or mode')
}
async function groupDirectory(path: string, gid: number, create = false) {
  const directory = await trustedDirectory(path, create)
  try {
    if (create) {
      await directory.chown(0, gid)
      await directory.chmod(0o750)
      await directory.sync()
    }
    checkedGroupDirectory(await directory.stat(), gid)
    return directory
  } catch (error) { await directory.close(); throw error }
}
function checkedFile(stat: Stats, uid: number, max: number, privateFile: boolean | 'owner') {
  if (!stat.isFile() || stat.nlink !== 1 || stat.uid !== uid || stat.size > max ||
    stat.mode & (privateFile === 'owner' ? 0o7177 : privateFile ? 0o7137 : 0o7133)) {
    throw failure('unsafe file ownership, links, size or permissions')
  }
}
type ExpectedGroup = number | ((bytes: string) => number)
async function readBounded(path: string, uid: number, max: number, privateFile: boolean | 'owner' = false,
  optional = false, expectedGroup?: ExpectedGroup) {
  let handle: FileHandle
  try { handle = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK) } catch (error) {
    if (optional && missing(error)) return undefined
    throw error
  }
  try {
    const before = await handle.stat()
    checkedFile(before, uid, max, privateFile)
    const bytes = Buffer.alloc(max + 1)
    let length = 0
    while (length < bytes.length) {
      const { bytesRead } = await handle.read(bytes, length, bytes.length - length, length)
      if (!bytesRead) break
      length += bytesRead
    }
    const after = await handle.stat()
    checkedFile(after, uid, max, privateFile)
    if (length > max || length !== after.size || before.size !== after.size ||
      before.ctimeMs !== after.ctimeMs || before.mtimeMs !== after.mtimeMs) throw failure('file changed during read')
    const content = bytes.subarray(0, length).toString('utf8')
    if (expectedGroup !== undefined) {
      const gid = typeof expectedGroup === 'number' ? expectedGroup : expectedGroup(content)
      if (before.gid !== gid || after.gid !== gid || (before.mode & 0o777) !== 0o640 || (after.mode & 0o777) !== 0o640) {
        throw failure('unsafe invitation file group or mode')
      }
    }
    return content
  } finally { await handle.close() }
}
async function trustedRead(path: string, max: number, privateFile = false, optional = false, expectedGroup?: ExpectedGroup) {
  const directory = await trustedDirectory(dirname(path))
  try {
    const bytes = await readBounded(path, 0, max, privateFile, optional, expectedGroup)
    if (expectedGroup !== undefined && bytes !== undefined) {
      checkedGroupDirectory(await directory.stat(), typeof expectedGroup === 'number' ? expectedGroup : expectedGroup(bytes))
    }
    return bytes
  } finally { await directory.close() }
}
async function removeOwned(path: string, owned: Stats) {
  try {
    const current = await lstat(path)
    if (!sameFile(owned, current) || current.uid !== owned.uid || !current.isFile() || current.nlink !== 1) {
      throw failure('temporary file changed; local owner recovery required')
    }
    await unlink(path)
  } catch (error) { if (!missing(error)) throw error }
}
async function atomicWrite(path: string, bytes: string, directory: FileHandle, gid?: number) {
  const temporary = `${path}.${randomBytes(16).toString('hex')}.tmp`
  const output = await open(temporary, constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL | constants.O_NOFOLLOW, 0o600)
  const owned = await output.stat()
  checkedFile(owned, 0, 16384, true)
  let closed = false
  try {
    await output.writeFile(bytes)
    if (gid !== undefined) await output.chown(0, gid)
    // IDs are readable only by root and the configured hub group.
    await output.chmod(gid === undefined ? 0o644 : 0o640)
    const prepared = await output.stat()
    checkedFile(prepared, 0, 16384, gid !== undefined)
    if (gid !== undefined && prepared.gid !== gid) throw failure('invitation file group changed')
    await output.sync()
    await output.close()
    closed = true
    await rename(temporary, path)
    await directory.sync()
  } finally {
    try { if (!closed) await output.close() } finally { await removeOwned(temporary, owned) }
  }
}

export class PhoneEnrollmentStore {
  readonly directory: string
  readonly configPath: string
  readonly devicesPath: string

  constructor(paths: PhoneEnrollmentPaths) {
    for (const path of Object.values(paths)) {
      if (!isAbsolute(path) || path.includes('\0') || resolve(path) !== path) throw failure('absolute normalized local paths required')
    }
    if (paths.configPath === paths.devicesPath) throw failure('original config and sidecar must be separate')
    this.directory = paths.directory
    this.configPath = paths.configPath
    this.devicesPath = paths.devicesPath
  }

  private invitePath(value: string) { return join(this.directory, 'invites', `${id.parse(value)}.json`) }
  private confirmationPath(value: string) { return join(this.directory, 'confirmations', `${id.parse(value)}.json`) }
  private proposalDirectory(value: string) { return join(this.directory, 'proposals', id.parse(value)) }
  private validInvitation(value: PublicPhoneInvitation) {
    if (value.expires <= value.issued || value.expires - value.issued > 300_000) {
      throw failure('invitation expired or invalid')
    }
    checkedPoint(value.issuer)
    return value
  }
  private active(value: PublicPhoneInvitation) {
    this.validInvitation(value)
    const now = Date.now()
    if (!Number.isFinite(now) || now < value.issued || now >= value.expires) throw failure('invitation expired or invalid')
    return value
  }
  private checkedConfirmedAt(invite: PublicPhoneInvitation, confirmedAt: number) {
    const now = Date.now()
    if (!Number.isFinite(confirmedAt) || !Number.isFinite(now) ||
      confirmedAt < invite.issued || confirmedAt >= invite.expires || confirmedAt > now) {
      throw failure('invalid or future root confirmation timestamp')
    }
  }
  private async config() {
    const config = originalConfig.parse(JSON.parse((await trustedRead(this.configPath, 16384, true))!))
    checkedPoint(config.issuerPublicKey)
    checkedPoint(config.deviceKey)
    if (config.deviceKey === config.issuerPublicKey) throw failure('device and issuer keys must differ')
    return config
  }

  async createInvitation(hubUid: number, hubGid: number): Promise<PhonePairingInvitation> {
    requirePhoneEnrollmentRoot()
    const config = await this.config()
    const invitation = new PhonePairingInvitation(config.origin, config.issuerPublicKey)
    try {
      await this.publishInvite(invitation.metadata, hubUid, hubGid)
      return invitation
    } catch (error) { invitation.cancel(); throw error }
  }

  async publishInvite(metadata: PhonePairingInvitation['metadata'], hubUid: number, hubGid: number): Promise<void> {
    requirePhoneEnrollmentRoot()
    const value = this.active(publicInvite.parse({ ...metadata, hubUid, hubGid }))
    const config = await this.config()
    if (value.origin !== config.origin || value.issuer !== config.issuerPublicKey) throw failure('invitation identity mismatch')
    const invitations = await groupDirectory(join(this.directory, 'invites'), hubGid, true)
    try {
      if (await readBounded(this.invitePath(value.id), 0, 4096, true, true, hubGid) !== undefined) throw failure('invitation already published')
      const proposals = await groupDirectory(join(this.directory, 'proposals'), hubGid, true)
      try {
        const path = this.proposalDirectory(value.id)
        await mkdir(path, { mode: 0o700 })
        await chown(path, hubUid, hubGid)
        const child = await open(path, constants.O_RDONLY | constants.O_DIRECTORY | constants.O_NOFOLLOW)
        try {
          checkedDirectory(await child.stat(), hubUid, true)
          await child.sync()
        } finally { await child.close() }
        await proposals.sync()
      } finally { await proposals.close() }
      const confirmations = await groupDirectory(join(this.directory, 'confirmations'), hubGid, true)
      try { await confirmations.sync() } finally { await confirmations.close() }
      await atomicWrite(this.invitePath(value.id), JSON.stringify(value), invitations, hubGid)
    } finally { await invitations.close() }
  }

  private async inviteSnapshot(value: string): Promise<PublicPhoneInvitation> {
    let bytes: string | undefined
    try { bytes = await trustedRead(this.invitePath(value), 4096, true, true,
      content => publicInvite.parse(JSON.parse(content)).hubGid) } catch (error) {
      if (missing(error)) throw failure('unknown invitation')
      throw error
    }
    if (bytes === undefined) throw failure('unknown invitation')
    const invite = this.validInvitation(publicInvite.parse(JSON.parse(bytes)))
    if (invite.id !== value) throw failure('invitation identifier mismatch')
    return invite
  }
  async readInvite(value: string): Promise<PublicPhoneInvitation> {
    return this.active(await this.inviteSnapshot(value))
  }

  private async proposalHandle(invite: PublicPhoneInvitation) {
    const parent = await groupDirectory(join(this.directory, 'proposals'), invite.hubGid)
    try {
      const path = this.proposalDirectory(invite.id)
      const before = await lstat(path)
      checkedDirectory(before, invite.hubUid, true)
      const handle = await open(path, constants.O_RDONLY | constants.O_DIRECTORY | constants.O_NOFOLLOW)
      try {
        const after = await handle.stat()
        checkedDirectory(after, invite.hubUid, true)
        if (!sameFile(before, after)) throw failure('proposal directory changed')
        return handle
      } catch (error) { await handle.close(); throw error }
    } finally { await parent.close() }
  }

  private checkedProposal(value: unknown, invite: PublicPhoneInvitation) {
    const candidate = proposal.parse(value)
    checkedPoint(candidate.deviceKey)
    if (candidate.id !== invite.id || candidate.origin !== invite.origin || candidate.issuer !== invite.issuer ||
      candidate.deviceKey === candidate.issuer) throw failure('proposal identity mismatch')
    return candidate
  }

  async propose(value: unknown): Promise<void> {
    const candidate = proposal.parse(value)
    const invite = await this.readInvite(candidate.id)
    this.checkedProposal(candidate, invite)
    if (process.getuid?.() !== invite.hubUid || process.geteuid?.() !== invite.hubUid) throw failure('unexpected hub UID')
    const directory = await this.proposalHandle(invite)
    const path = join(this.proposalDirectory(invite.id), 'proposal.json')
    const temporary = `${path}.${randomBytes(16).toString('hex')}.tmp`
    let output: FileHandle | undefined, owned: Stats | undefined
    try {
      // A fixed exclusive marker bounds this API to one proposal. Hub-owned
      // bytes (including this marker) never authorize a root policy update.
      const marker = await open(join(this.proposalDirectory(invite.id), 'submitted'),
        constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL | constants.O_NOFOLLOW, 0o600)
      await marker.close()
      output = await open(temporary, constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL | constants.O_NOFOLLOW, 0o600)
      owned = await output.stat()
      checkedFile(owned, invite.hubUid, 4096, 'owner')
      await output.writeFile(JSON.stringify(candidate))
      await output.sync()
      await output.close()
      output = undefined
      await rename(temporary, path)
      await directory.sync()
    } finally {
      try { await output?.close() } finally {
        try { if (owned) await removeOwned(temporary, owned) } finally { await directory.close() }
      }
    }
  }

  private async proposalSnapshot(invite: PublicPhoneInvitation): Promise<PhonePairingProposal | undefined> {
    const directory = await this.proposalHandle(invite)
    try {
      const bytes = await readBounded(join(this.proposalDirectory(invite.id), 'proposal.json'), invite.hubUid, 4096, 'owner', true)
      return bytes === undefined ? undefined : this.checkedProposal(JSON.parse(bytes), invite)
    } finally { await directory.close() }
  }

  async readProposal(value: string): Promise<PhonePairingProposal | undefined> {
    requirePhoneEnrollmentRoot()
    return this.proposalSnapshot(await this.readInvite(value))
  }

  status(value: string, deviceKey: string, options: { completion: true }): Promise<PhoneEnrollmentCompletionStatus>
  status(value: string, deviceKey: string, options?: { completion?: false }): Promise<'pending' | 'paired'>
  status(value: string, deviceKey: string, options: PhoneEnrollmentStatusOptions): Promise<'pending' | 'paired' | PhoneEnrollmentCompletionStatus>
  async status(value: string, deviceKey: string,
    options: PhoneEnrollmentStatusOptions = {}): Promise<'pending' | 'paired' | PhoneEnrollmentCompletionStatus> {
    const { completion } = statusOptions.parse(options)
    const pending = (): 'pending' | { status: 'pending' } => completion ? { status: 'pending' } : 'pending'
    checkedPoint(deviceKey)
    const invite = await this.inviteSnapshot(value)
    if (!completion) this.active(invite)
    const config = await this.config()
    if (invite.origin !== config.origin || invite.issuer !== config.issuerPublicKey) throw failure('invitation identity mismatch')
    const committed = await trustedRead(this.confirmationPath(value), 4096, true, true, invite.hubGid)
    if (committed === undefined) { this.active(invite); return pending() }
    const record = confirmation.parse(JSON.parse(committed))
    if (record.id !== value || record.invitationDigest !== invitationDigest(invite)) throw failure('root confirmation invitation mismatch')
    this.checkedConfirmedAt(invite, record.confirmedAt)
    if (completion && Date.now() - record.confirmedAt > 120_000) throw failure('confirmation completion window expired')
    if (record.deviceKey !== deviceKey) return pending()
    const candidate = await this.proposalSnapshot(invite)
    if (!candidate || candidate.deviceKey !== deviceKey || record.proposalDigest !== phonePairingProposalDigest(candidate)) return pending()
    const bytes = await trustedRead(this.devicesPath, 16384, false, true)
    this.checkedConfirmedAt(invite, record.confirmedAt)
    if (completion && Date.now() - record.confirmedAt > 120_000) throw failure('confirmation completion window expired')
    const paired = bytes !== undefined && phoneDeviceAuthorities(bytes, config).some(device =>
      device.key === deviceKey && device.epoch === record.epoch)
    if (!paired) return pending()
    return completion ? { status: 'paired', confirmedAt: record.confirmedAt } : 'paired'
  }

  private async update(deviceKey: string, renewal: boolean, preserveEpoch: boolean,
    expected?: PublicPhoneInvitation, publishConfirmation?: (epoch: string) => Promise<void>, deadline?: number): Promise<void> {
    requirePhoneEnrollmentRoot()
    checkedPoint(deviceKey)
    if (typeof renewal !== 'boolean') throw failure('explicit renewal choice required')
    const directory = await trustedDirectory(dirname(this.devicesPath))
    const lockPath = `${this.devicesPath}.lock`
    let lock: FileHandle | undefined, owned: Stats | undefined
    try {
      try {
        lock = await open(lockPath, constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL | constants.O_NOFOLLOW, 0o600)
      } catch (error) {
        if ((error as NodeJS.ErrnoException)?.code === 'EEXIST') throw failure(`policy lock exists; explicit local owner recovery required: ${lockPath}`)
        throw error
      }
      owned = await lock.stat()
      checkedFile(owned, 0, 128, true)
      await lock.writeFile(JSON.stringify({ version: 1, pid: process.pid }))
      await lock.sync()
      await directory.sync()
      const config = await this.config()
      if (expected) {
        this.active(expected)
        if (deadline === undefined || performance.now() >= deadline) throw failure('invitation expired while confirming')
        if (config.origin !== expected.origin || config.issuerPublicKey !== expected.issuer) throw failure('identity changed')
      } else if (deviceKey !== config.deviceKey) throw failure('original device changed')
      const prior = await readBounded(this.devicesPath, 0, 16384, false, true)
      const devices = prior === undefined ? [] : phoneDeviceAuthorities(prior, config).map(({ key, epoch, renewal }) => ({ key, epoch, renewal }))
      const found = devices.find(device => device.key === deviceKey)
      const entry = { key: deviceKey, epoch: preserveEpoch && found ? found.epoch : randomBytes(32).toString('base64url'), renewal }
      const next = {
        version: 2, origin: config.origin, username: config.username, provider: config.provider, issuerPublicKey: config.issuerPublicKey,
        devices: [...devices.filter(device => device.key !== deviceKey), entry],
      }
      const bytes = JSON.stringify(next)
      phoneDeviceAuthorities(bytes, config)
      await atomicWrite(this.devicesPath, bytes, directory)
      if (publishConfirmation) {
        try { await publishConfirmation(entry.epoch) } catch {
          throw failure('policy persisted but confirmation publication failed; ordinary Connect can still use the stored phone key')
        }
      }
    } finally {
      try { await lock?.close() } finally {
        try {
          if (owned) { await removeOwned(lockPath, owned); await directory.sync() }
        } finally { await directory.close() }
      }
    }
  }

  async confirm(invitation: PhonePairingInvitation, value: unknown,
    decide: (comparison: string) => Promise<PhoneEnrollmentDecision>): Promise<void> {
    requirePhoneEnrollmentRoot()
    try {
      const invite = await this.readInvite(invitation.metadata.id)
      const deadline = performance.now() + invite.expires - Date.now()
      if (invitationDigest(invite) !== invitationDigest({ ...invitation.metadata, hubUid: invite.hubUid, hubGid: invite.hubGid })) {
        throw failure('invitation changed')
      }
      const stored = await this.readProposal(invite.id)
      const candidate = this.checkedProposal(value, invite)
      if (!stored || phonePairingProposalDigest(stored) !== phonePairingProposalDigest(candidate)) throw failure('proposal changed')
      let verified: { deviceKey: string; renewal: boolean; comparison: string }
      try { verified = invitation.confirm(candidate, false) } catch {
        throw failure('invalid, expired or spent confirmation')
      }
      const decision = await decide(verified.comparison)
      if (decision.confirmed !== true || typeof decision.renewal !== 'boolean') throw failure('operator declined or invalid confirmation')
      this.active(invite)
      const confirmedAt = Date.now()
      this.checkedConfirmedAt(invite, confirmedAt)
      if (performance.now() >= deadline) throw failure('invitation expired while confirming')
      await this.update(verified.deviceKey, decision.renewal, false, invite, async epoch => {
        const directory = await groupDirectory(join(this.directory, 'confirmations'), invite.hubGid)
        try {
          const path = this.confirmationPath(invite.id)
          if (await readBounded(path, 0, 4096, true, true, invite.hubGid) !== undefined) throw failure('invitation already confirmed')
          this.checkedConfirmedAt(invite, confirmedAt)
          const record = confirmation.parse({
            version: 2, id: invite.id, invitationDigest: invitationDigest(invite), proposalDigest: phonePairingProposalDigest(candidate),
            deviceKey: verified.deviceKey, epoch, confirmedAt,
          })
          await atomicWrite(path, JSON.stringify(record), directory, invite.hubGid)
        } finally { await directory.close() }
      }, deadline)
    } finally { invitation.cancel() }
  }

  async allowOriginalRenewal(): Promise<void> {
    requirePhoneEnrollmentRoot()
    await this.update((await this.config()).deviceKey, true, true)
  }
}
