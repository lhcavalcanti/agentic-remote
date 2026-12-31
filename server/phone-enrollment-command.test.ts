import { generateKeyPairSync, randomBytes } from 'node:crypto'
import type { PathLike } from 'node:fs'
import * as fs from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { phonePairingProposal } from './phone-enrollment.js'
import { PhoneEnrollmentStore } from './phone-enrollment-store.js'
import { renderPhoneEnrollmentQr, runPhoneEnrollmentCommand, type PhoneEnrollmentIO } from './phone-enrollment-command.js'
import * as rootEntry from './phone-enrollment-root-entry.js'

vi.mock('node:os', () => ({ platform: () => 'linux' }))
vi.mock('node:fs/promises', async importOriginal => ({ ...await importOriginal<typeof fs>() }))
// This source-level library suite cannot execute as an installed root-owned
// data-URL payload. The actual trust boundary is exercised in root-entry tests.
vi.mock('./phone-enrollment-root-entry.js', async original => ({
  ...await original<typeof rootEntry>(), requireRootPhonePairApproval: vi.fn(async () => {}),
}))
function point() {
  const { publicKey } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' })
  const { x, y } = publicKey.export({ format: 'jwk' })
  return Buffer.concat([Buffer.from([4]), Buffer.from(x!, 'base64url'), Buffer.from(y!, 'base64url')]).toString('base64url')
}
const deviceKey = point(), original = point(), issuer = point(), hubUid = 1234, hubGid = 2345
let directory: string, store: PhoneEnrollmentStore, args: string[], configBytes: string
const realOpen = fs.open, realLstat = fs.lstat
beforeEach(async () => {
  vi.mocked(rootEntry.requireRootPhonePairApproval).mockReset().mockResolvedValue(undefined)
  directory = resolve(`.phone-enrollment-command-test-${randomBytes(8).toString('hex')}`)
  await fs.mkdir(directory, { mode: 0o755 })
  const configPath = join(directory, 'phone.json'), devicesPath = join(directory, 'devices.json')
  configBytes = JSON.stringify({
    origin: 'https://synthetic-4318.usw2.devtunnels.ms', username: 'synthetic@example.test', provider: 'microsoft',
    cliPath: '/synthetic/cli', cliSha256: 'a'.repeat(64), deviceKey: original, issuerPublicKey: issuer, issuerCredential: 'opaque',
  })
  await fs.writeFile(configPath, configBytes, { mode: 0o600 })
  vi.spyOn(process, 'getuid').mockReturnValue(0)
  vi.spyOn(process, 'geteuid').mockReturnValue(0)
  vi.spyOn(fs, 'chown').mockResolvedValue(undefined)
  const owner = (path: string) => path.includes('/proposals/') ? hubUid : 0
  const group = (path: string, gid: number) => path.includes('/run/') ? hubGid : gid
  vi.spyOn(fs, 'lstat').mockImplementation((async (path: PathLike) => {
    const stat = await realLstat(path)
    return Object.assign(stat, { uid: owner(String(path)), gid: group(String(path), stat.gid) })
  }) as typeof fs.lstat)
  vi.spyOn(fs, 'open').mockImplementation((async (path: PathLike, flags: string | number, mode?: number) => {
    const handle = await realOpen(path, flags, mode), stat = handle.stat.bind(handle)
    vi.spyOn(handle, 'stat').mockImplementation((async () => {
      const result = await stat()
      return Object.assign(result, { uid: owner(String(path)), gid: group(String(path), result.gid) })
    }) as typeof handle.stat)
    vi.spyOn(handle, 'chown').mockResolvedValue(undefined)
    return handle
  }) as typeof fs.open)
  store = new PhoneEnrollmentStore({ directory: join(directory, 'run'), configPath, devicesPath })
  args = ['--hub-uid', String(hubUid), '--hub-gid', String(hubGid), '--config', configPath, '--devices', devicesPath, '--run-directory', store.directory]
})
afterEach(async () => { vi.restoreAllMocks(); await fs.rm(directory, { recursive: true, force: true }) })
function operator(answers: string[], prompts: string[], output: string[]): PhoneEnrollmentIO {
  return {
    isTTY: true,
    write: text => { output.push(text) },
    ask: async prompt => { prompts.push(prompt); return answers.shift() ?? 'no' },
    renderQr: async qr => {
      const candidate = phonePairingProposal(qr, deviceKey)
      vi.spyOn(process, 'getuid').mockReturnValue(hubUid)
      vi.spyOn(process, 'geteuid').mockReturnValue(hubUid)
      try { await store.propose(candidate) } finally {
        vi.spyOn(process, 'getuid').mockReturnValue(0)
        vi.spyOn(process, 'geteuid').mockReturnValue(0)
      }
    },
  }
}

it('requires explicit computer confirmation and asks renewal separately', async () => {
  const prompts: string[] = [], output: string[] = []
  await runPhoneEnrollmentCommand(args, operator(['yes', 'yes', 'no'], prompts, output))
  expect(prompts).toHaveLength(3)
  expect(prompts[0]).toMatch(/root.*override.*yes\/no/i)
  expect(prompts[1]).toMatch(/comparison.*yes\/no/i)
  expect(prompts[2]).toMatch(/renew.*without.*browser.*yes\/no/i)
  expect(output.join('')).toContain('paired')
  const policy = JSON.parse(await fs.readFile(store.devicesPath, 'utf8'))
  expect(policy.devices[0]).toMatchObject({ key: deviceKey, renewal: false })
  expect(await fs.readFile(store.configPath, 'utf8')).toBe(configBytes)
  const invites = await fs.readdir(join(store.directory, 'invites'))
  const stat = await fs.lstat(join(store.directory, 'invites', invites[0]))
  expect(stat.mode & 0o777).toBe(0o640)
  expect(stat.gid).toBe(hubGid)
})

it('does not create policy bytes when the operator declines or interrupts', async () => {
  const prompts: string[] = [], output: string[] = []
  await expect(runPhoneEnrollmentCommand(args, operator(['yes', 'no'], prompts, output))).rejects.toThrow(/declined/i)
  expect(prompts).toHaveLength(2)
  await expect(fs.readFile(store.devicesPath)).rejects.toMatchObject({ code: 'ENOENT' })
  const io = operator([], [], [])
  io.ask = async () => { throw new Error('synthetic interruption') }
  await expect(runPhoneEnrollmentCommand(args, io)).rejects.toThrow('synthetic interruption')
  await expect(fs.readFile(store.devicesPath)).rejects.toMatchObject({ code: 'ENOENT' })
})

it('lets the original phone renew in one command without QR or replacement keys', async () => {
  const io = operator(['yes'], [], [])
  io.renderQr = async () => { throw new Error('must not show new QR') }
  await runPhoneEnrollmentCommand(['allow-renewal', ...args], io)
  const policy = JSON.parse(await fs.readFile(store.devicesPath, 'utf8'))
  expect(policy.devices[0]).toMatchObject({ key: original, renewal: true })
  expect(await fs.readFile(store.configPath, 'utf8')).toBe(configBytes)
})

it('fails closed on non-root execution, non-TTY input, unavailable operator profile, and unknown flags', async () => {
  const io = operator([], [], [])
  vi.spyOn(process, 'getuid').mockReturnValue(hubUid)
  await expect(runPhoneEnrollmentCommand(args, io)).rejects.toThrow(/root/i)
  vi.spyOn(process, 'getuid').mockReturnValue(0)
  await expect(runPhoneEnrollmentCommand(args, { ...io, isTTY: false })).rejects.toThrow(/terminal/i)
  await expect(runPhoneEnrollmentCommand([...args.slice(2), '--operator-config', join(directory, 'missing.json')], io)).rejects.toThrow()
  await expect(runPhoneEnrollmentCommand([...args, '--hub-gid', '0'], io)).rejects.toThrow()
  await expect(runPhoneEnrollmentCommand([...args, '--allow-all'], io)).rejects.toThrow(/unknown/i)
  await expect(fs.readFile(store.devicesPath)).rejects.toMatchObject({ code: 'ENOENT' })
})

it('uses automatically resolved root-trusted hub identity without requiring owner UID/GID arithmetic', async () => {
  vi.spyOn(rootEntry, 'resolveRootPhonePairHub').mockResolvedValue({ hubUid, hubGid })
  const automatic = args.slice(4)
  await runPhoneEnrollmentCommand(automatic, operator(['yes', 'no'], [], []))
  const invites = await fs.readdir(join(store.directory, 'invites'))
  const metadata = JSON.parse(await fs.readFile(join(store.directory, 'invites', invites[0]), 'utf8'))
  expect(metadata).toMatchObject({ hubUid, hubGid })
  expect(JSON.parse(await fs.readFile(store.devicesPath, 'utf8')).devices[0].key).toBe(deviceKey)
  expect(await fs.readFile(store.configPath, 'utf8')).toBe(configBytes)
})

it('does not display QR or change policy when its root-installed code approval fails', async () => {
  vi.mocked(rootEntry.requireRootPhonePairApproval).mockRejectedValueOnce(new Error('root tool trust refused'))
  let rendered = false
  const io = operator(['yes', 'yes'], [], [])
  io.renderQr = async () => { rendered = true }
  await expect(runPhoneEnrollmentCommand(args, io)).rejects.toThrow('root tool trust refused')
  expect(rendered).toBe(false)
  await expect(fs.readFile(store.devicesPath)).rejects.toMatchObject({ code: 'ENOENT' })
})

it('does not use explicit UID/GID overrides unless the root operator confirms them', async () => {
  let rendered = false
  const io = operator(['no'], [], [])
  io.renderQr = async () => { rendered = true }
  await expect(runPhoneEnrollmentCommand(args, io)).rejects.toThrow(/declined.*override/i)
  expect(rendered).toBe(false)
  await expect(fs.readFile(store.devicesPath)).rejects.toMatchObject({ code: 'ENOENT' })
})

it('renders a private terminal QR with the real local qrcode package', async () => {
  const qr = 'agenticremote-pair://invite#synthetic-private-fixture'
  const output = await renderPhoneEnrollmentQr(qr)
  expect(output).toMatch(/[▀▄█]/)
  expect(output).not.toContain(qr)
})
