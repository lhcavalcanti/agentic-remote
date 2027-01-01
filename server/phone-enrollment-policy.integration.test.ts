import { execFile } from 'node:child_process'
import { createHash, generateKeyPairSync, randomBytes } from 'node:crypto'
import type { PathLike } from 'node:fs'
import * as fs from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { PassThrough } from 'node:stream'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { PhoneEnrollmentStore } from './phone-enrollment-store.js'
import { phonePairingProposal } from './phone-enrollment.js'
import { loadPhoneLoginIssuer } from './phone-login-issuer.js'

vi.mock('node:os', () => ({ platform: () => 'linux', userInfo: () => ({ uid: 1234, homedir: '/home/synthetic' }) }))
vi.mock('node:fs/promises', async load => ({ ...await load<typeof fs>() }))
vi.mock('node:child_process', () => ({ execFile: vi.fn() }))

const hubUid = 1234, hubGid = 2345, origin = 'https://synthetic-4318.usw2.devtunnels.ms'
const issuer = generateKeyPairSync('ec', { namedCurve: 'prime256v1' })
function point(key = generateKeyPairSync('ec', { namedCurve: 'prime256v1' }).publicKey) {
  const { x, y } = key.export({ format: 'jwk' })
  return Buffer.concat([Buffer.from([4]), Buffer.from(x!, 'base64url'), Buffer.from(y!, 'base64url')]).toString('base64url')
}
const original = point(), newPhone = point()
let directory: string, config: string, devices: string, configBytes: string, store: PhoneEnrollmentStore
const realOpen = fs.open, realLstat = fs.lstat, realRead = fs.readFile, realRename = fs.rename

beforeEach(async () => {
  directory = resolve(`.phone-policy-integration-${randomBytes(8).toString('hex')}`)
  await fs.mkdir(directory, { mode: 0o755 })
  config = join(directory, 'phone.json'); devices = join(directory, 'devices.json')
  const cli = join(directory, 'synthetic-cli'), creds = join(directory, 'synthetic-creds')
  await fs.writeFile(cli, 'synthetic pinned CLI; never executed', { mode: 0o555 })
  await fs.writeFile(creds, 'synthetic credential executable; never executed', { mode: 0o555 })
  configBytes = JSON.stringify({
    origin, username: 'synthetic@example.test', provider: 'microsoft', deviceKey: original,
    cliPath: cli, cliSha256: createHash('sha256').update(await realRead(cli)).digest('hex'),
    issuerPublicKey: point(issuer.publicKey),
    issuerCredential: Buffer.concat([Buffer.from('55b9ed1d38594d43a8319d2ebb332ac6', 'hex'), Buffer.alloc(256)]).toString('base64'),
  })
  await fs.writeFile(config, configBytes, { mode: 0o600 })
  // Only privileged ownership and /etc path boundaries are synthetic. Both
  // layers read the same actual policy bytes and actual filesystem mode.
  const owners = new Map<string, { uid: number; gid: number }>()
  const actual = (path: PathLike) => {
    const name = String(path)
    if (name === '/etc/phone-policy-fixture/phone.json') return config
    if (name === '/etc/phone-policy-fixture/devices.json') return devices
    if (name === '/etc' || name === '/etc/phone-policy-fixture') return directory
    if (name === '/usr/bin/systemd-creds') return creds
    return path
  }
  const ownership = (path: PathLike) => owners.get(String(actual(path))) ??
    { uid: String(path).includes('/proposals/') ? hubUid : 0, gid: hubGid }
  // Policy bytes/modes remain real; only ancestors outside its fixture are synthetic.
  const modeFor = (path: PathLike, mode: number) => String(actual(path)) === directory || String(actual(path)).startsWith(`${directory}/`) ? mode : mode & ~0o022
  vi.spyOn(process, 'getuid').mockReturnValue(0)
  vi.spyOn(process, 'geteuid').mockReturnValue(0)
  vi.spyOn(fs, 'lstat').mockImplementation((async (path: PathLike) => {
    const stat = await realLstat(actual(path))
    return Object.assign(stat, ownership(path), { mode: modeFor(path, stat.mode) })
  }) as typeof fs.lstat)
  vi.spyOn(fs, 'readFile').mockImplementation(((path: PathLike, ...args: unknown[]) =>
    Reflect.apply(realRead, fs, [actual(path), ...args])) as typeof fs.readFile)
  vi.spyOn(fs, 'chown').mockImplementation(async (path, uid, gid) => { owners.set(String(path), { uid, gid }) })
  vi.spyOn(fs, 'rename').mockImplementation(async (from, to) => {
    await realRename(from, to)
    const owner = owners.get(String(from))
    if (owner) { owners.set(String(to), owner); owners.delete(String(from)) }
  })
  vi.spyOn(fs, 'open').mockImplementation((async (path: PathLike, flags: string | number, mode?: number) => {
    const handle = await realOpen(actual(path), flags, mode), stat = handle.stat.bind(handle)
    vi.spyOn(handle, 'stat').mockImplementation((async () => {
      const result = await stat()
      return Object.assign(result, ownership(path), { mode: modeFor(path, result.mode) })
    }) as typeof handle.stat)
    vi.spyOn(handle, 'chown').mockImplementation(async (uid, gid) => { owners.set(String(path), { uid, gid }) })
    return handle
  }) as typeof fs.open)
  vi.mocked(execFile).mockImplementation(((file: string, _args: unknown, _options: unknown, callback: Function) => {
    if (file !== '/usr/bin/systemd-creds') throw new Error('Real CLI/account execution forbidden')
    const stdin = new PassThrough()
    stdin.on('finish', () => callback(null, Buffer.from(issuer.privateKey.export({ format: 'der', type: 'pkcs8' })), Buffer.alloc(0)))
    return { stdin }
  }) as unknown as typeof execFile)
  vi.stubEnv('AGENTIC_REMOTE_PHONE_LOGIN_CONFIG', '/etc/phone-policy-fixture/phone.json')
  vi.stubEnv('AGENTIC_REMOTE_PHONE_DEVICES_CONFIG', '/etc/phone-policy-fixture/devices.json')
  vi.stubEnv('AGENTIC_REMOTE_DATA_DIR', join(directory, 'ledger'))
  vi.stubEnv('AGENTIC_REMOTE_ALLOWED_ORIGINS', origin)
  vi.stubEnv('AGENTIC_REMOTE_DEVTUNNEL_ID', '')
  vi.stubEnv('PORT', '4318')
  store = new PhoneEnrollmentStore({ directory: join(directory, 'run'), configPath: config, devicesPath: devices })
})
afterEach(async () => {
  vi.restoreAllMocks(); vi.unstubAllEnvs()
  await fs.rm(directory, { recursive: true, force: true })
})

it.each(['original renewal', 'QR enrollment'])('writes a policy the real issuer can authorize after %s', async kind => {
  const key = kind === 'original renewal' ? original : newPhone
  if (kind === 'original renewal') await store.allowOriginalRenewal(hubGid)
  else {
    const invitation = await store.createInvitation(hubUid, hubGid)
    const proposal = phonePairingProposal(invitation.qrText(), key)
    vi.spyOn(process, 'getuid').mockReturnValue(hubUid)
    vi.spyOn(process, 'geteuid').mockReturnValue(hubUid)
    await store.propose(proposal)
    vi.spyOn(process, 'getuid').mockReturnValue(0)
    vi.spyOn(process, 'geteuid').mockReturnValue(0)
    await store.confirm(invitation, proposal, async () => ({ confirmed: true, renewal: true }))
  }
  expect((await fs.stat(devices)).mode & 0o777).toBe(0o640)
  expect((await fs.lstat(devices)).gid).toBe(hubGid)
  vi.spyOn(process, 'getuid').mockReturnValue(hubUid)
  vi.spyOn(process, 'geteuid').mockReturnValue(hubUid)
  const login = await loadPhoneLoginIssuer()
  expect(await login?.v2?.devices?.()).toEqual([expect.objectContaining({ key, renewal: true })])
  expect(login?.deviceKey).toBe(original)
  expect(await realRead(config, 'utf8')).toBe(configBytes)
})

it.each([0, -1, NaN])('refuses renewal without a valid non-root service GID: %s', async gid => {
  await expect(store.allowOriginalRenewal(gid)).rejects.toThrow()
  await expect(fs.readFile(devices)).rejects.toMatchObject({ code: 'ENOENT' })
})
