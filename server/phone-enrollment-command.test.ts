import { generateKeyPairSync, randomBytes } from 'node:crypto'
import { execFile } from 'node:child_process'
import type { PathLike } from 'node:fs'
import * as fs from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { PhonePairingInvitation, phonePairingProposal, phonePairingQrInvitation } from './phone-enrollment.js'
import { stripVTControlCharacters } from 'node:util'
import { PhoneEnrollmentStore } from './phone-enrollment-store.js'
import { displayPhoneEnrollmentQr, renderPhoneEnrollmentQr, runPhoneEnrollmentCommand, type PhoneEnrollmentIO } from './phone-enrollment-command.js'
import * as rootEntry from './phone-enrollment-root-entry.js'

vi.mock('node:os', () => ({ platform: () => 'linux' }))
vi.mock('node:fs/promises', async importOriginal => ({ ...await importOriginal<typeof fs>() }))
vi.mock('node:child_process', () => ({ execFile: vi.fn() }))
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
  const syntheticGetent = join(directory, 'synthetic-getent')
  await fs.writeFile(syntheticGetent, 'synthetic OS executable; never executed', { mode: 0o555 })
  const systemPath = (path: PathLike) => String(path) === '/usr/bin/getent' ? syntheticGetent :
    ['/usr', '/usr/bin'].includes(String(path)) ? directory : path
  vi.spyOn(process, 'getuid').mockReturnValue(0)
  vi.spyOn(process, 'geteuid').mockReturnValue(0)
  vi.spyOn(fs, 'chown').mockResolvedValue(undefined)
  const owner = (path: string) => path.includes('/proposals/') ? hubUid : 0
  const group = (path: string, gid: number) => path.includes('/run/') || path.startsWith(devicesPath) ? hubGid : gid
  // Only external ancestors are synthetic; intentional fixture modes are real.
  const modeFor = (path: PathLike, mode: number) => String(systemPath(path)) === directory || String(systemPath(path)).startsWith(`${directory}/`) ? mode : mode & ~0o022
  vi.spyOn(fs, 'lstat').mockImplementation((async (path: PathLike) => {
    const stat = await realLstat(systemPath(path))
    return Object.assign(stat, { uid: owner(String(path)), gid: group(String(path), stat.gid), mode: modeFor(path, stat.mode) })
  }) as typeof fs.lstat)
  vi.spyOn(fs, 'open').mockImplementation((async (path: PathLike, flags: string | number, mode?: number) => {
    const handle = await realOpen(systemPath(path), flags, mode), stat = handle.stat.bind(handle)
    vi.spyOn(handle, 'stat').mockImplementation((async () => {
      const result = await stat()
      return Object.assign(result, { uid: owner(String(path)), gid: group(String(path), result.gid), mode: modeFor(path, result.mode) })
    }) as typeof handle.stat)
    vi.spyOn(handle, 'chown').mockResolvedValue(undefined)
    return handle
  }) as typeof fs.open)
  vi.mocked(execFile).mockImplementation(((file: string, argv: string[], _options: unknown, callback: Function) => {
    if (file !== '/usr/bin/getent' || JSON.stringify(argv) !== '["-s","files","--","passwd","hub"]') {
      throw new Error('Unexpected OS account lookup')
    }
    callback(null, 'hub:x:1234:2345:Hub:/home/hub:/bin/sh\n', '')
  }) as unknown as typeof execFile)
  store = new PhoneEnrollmentStore({ directory: join(directory, 'run'), configPath, devicesPath })
  args = ['--hub-uid', String(hubUid), '--hub-gid', String(hubGid), '--config', configPath, '--devices', devicesPath, '--run-directory', store.directory]
})
afterEach(async () => { vi.restoreAllMocks(); vi.unstubAllEnvs(); await fs.rm(directory, { recursive: true, force: true }) })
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
  await runPhoneEnrollmentCommand(args, operator(['yes', 'yes', '', 'no'], prompts, output))
  expect(prompts).toHaveLength(4)
  expect(prompts[0]).toMatch(/root.*override.*yes\/no/i)
  expect(prompts[1]).toMatch(/Does it match.*yes\/no/i)
  expect(prompts[3]).toMatch(/renew.*without.*browser.*yes\/no/i)
  expect(output.join('')).toContain('Paired')
  const policy = JSON.parse(await fs.readFile(store.devicesPath, 'utf8'))
  expect(policy.devices[0]).toMatchObject({ key: deviceKey, renewal: false })
  expect(await fs.readFile(store.configPath, 'utf8')).toBe(configBytes)
  const invites = await fs.readdir(join(store.directory, 'invites'))
  const stat = await fs.lstat(join(store.directory, 'invites', invites[0]))
  expect(stat.mode & 0o777).toBe(0o640)
  expect(stat.gid).toBe(hubGid)
})

it('uses human pairing prompts and records the name chosen by the owner', async () => {
  const prompts: string[] = [], output: string[] = []
  await runPhoneEnrollmentCommand(args, operator(['yes', 'yes', 'Work iPhone', 'yes'], prompts, output))
  expect(prompts[1]).toMatch(/^Your phone should show [\da-f-]+\. Does it match\?/i)
  expect(prompts[2]).toContain('[iPhone]')
  expect(prompts[3]).toContain('Let this phone renew its sign-in by itself, without opening a browser?')
  expect(output.join('')).toContain("Paired. Your phone should open Sessions in a few seconds. If it doesn't, start a new sign-in on the phone.")
  const record = JSON.parse(await fs.readFile(store.devicesPath, 'utf8')).devices[0]
  expect(record).toMatchObject({ name: 'Work iPhone', renewal: true })
  expect(new Date(record.pairedAt).toISOString()).toBe(record.pairedAt)
  const listed: string[] = []
  await runPhoneEnrollmentCommand(['list', ...args], operator(['yes'], [], listed))
  expect(listed.join('')).toMatch(/1.*Work iPhone.*\d{4}-.*Silent renewal on/)
  const removal: string[] = []
  await runPhoneEnrollmentCommand(['remove', 'Work iPhone', ...args], operator(['yes', 'no'], removal, []))
  expect(removal[1]).toContain("Remove Work iPhone? It can't sign in here any more. Access it already has can last up to about a day.")
  expect(JSON.parse(await fs.readFile(store.devicesPath, 'utf8')).devices).toHaveLength(1)
})

it('uses SUDO_USER only as an explicitly chosen suggestion, still checking trusted local account records', async () => {
  vi.stubEnv('SUDO_USER', 'hub')
  const profile = join(directory, 'operator.json'), accounts = join(directory, 'passwd')
  await fs.writeFile(accounts, 'hub:x:1234:2345:Hub:/home/hub:/bin/sh\n', { mode: 0o644 })
  const resolveIdentity = rootEntry.resolveRootPhonePairHub
  vi.spyOn(rootEntry, 'resolveRootPhonePairHub').mockImplementation(options =>
    resolveIdentity({ ...options, accountDatabasePath: accounts }))
  const prompts: string[] = []
  await runPhoneEnrollmentCommand(['allow-renewal', ...args.slice(4), '--operator-config', profile], operator(['', 'yes'], prompts, []))
  expect(prompts[0]).toContain('Which Linux user runs the hub? [hub]')
  expect(JSON.parse(await fs.readFile(profile, 'utf8'))).toEqual({ version: 1, issuerUid: hubUid })
  vi.unstubAllEnvs()
})

it('escapes stored directional characters and removes the exact phone confirmed before a list reorder', async () => {
  await runPhoneEnrollmentCommand(args, operator(['yes', 'yes', 'Work iPhone', 'yes'], [], []))
  await store.allowOriginalRenewal(hubGid)
  const policy = JSON.parse(await fs.readFile(store.devicesPath, 'utf8'))
  policy.devices[0].name = 'Work\u202eiPhone'
  await fs.writeFile(store.devicesPath, JSON.stringify(policy))
  const output: string[] = []
  await runPhoneEnrollmentCommand(['list', ...args], operator(['yes'], [], output))
  expect(output.join('')).toContain('Work\\u{202e}iPhone')
  expect(output.join('')).not.toContain('\u202e')
  const io = operator([], [], [])
  io.ask = async prompt => {
    if (prompt.startsWith('Remove ')) {
      const changed = JSON.parse(await fs.readFile(store.devicesPath, 'utf8'))
      changed.devices.reverse()
      await fs.writeFile(store.devicesPath, JSON.stringify(changed))
    }
    return 'yes'
  }
  await runPhoneEnrollmentCommand(['remove', '1', ...args], io)
  expect(JSON.parse(await fs.readFile(store.devicesPath, 'utf8')).devices.map((record: { key: string }) => record.key)).toEqual([original])
})

it('cannot use an environment suggestion to authorize the root account or bypass the root terminal', async () => {
  vi.stubEnv('SUDO_USER', 'root')
  const profile = join(directory, 'operator.json'), accounts = join(directory, 'passwd')
  await fs.writeFile(accounts, 'root:x:0:0:root:/root:/bin/sh\n', { mode: 0o644 })
  vi.mocked(execFile).mockImplementation(((_file: unknown, _args: unknown, _options: unknown,
    callback: (error: Error | null, stdout: string, stderr: string) => void) => {
    callback(null, 'root:x:0:0:root:/root:/bin/sh\n', '')
  }) as unknown as typeof execFile)
  const resolveIdentity = rootEntry.resolveRootPhonePairHub
  vi.spyOn(rootEntry, 'resolveRootPhonePairHub').mockImplementation(options =>
    resolveIdentity({ ...options, accountDatabasePath: accounts }))
  const setup = ['allow-renewal', ...args.slice(4), '--operator-config', profile]
  await expect(runPhoneEnrollmentCommand(setup, operator(['', 'yes'], [], []))).rejects.toThrow(/non-root|service account/i)
  await expect(fs.readFile(profile)).rejects.toMatchObject({ code: 'ENOENT' })
  await expect(runPhoneEnrollmentCommand(setup, { ...operator([], [], []), isTTY: false })).rejects.toThrow(/terminal/i)
  await expect(fs.readFile(store.devicesPath)).rejects.toMatchObject({ code: 'ENOENT' })
  vi.unstubAllEnvs()
})

it('does not create policy bytes when the operator declines or interrupts', async () => {
  const prompts: string[] = [], output: string[] = []
  await runPhoneEnrollmentCommand(args, operator(['yes', 'no'], prompts, output))
  expect(stripVTControlCharacters(output.join(''))).toBe('Nothing was changed.\n')
  expect(prompts).toHaveLength(2)
  await expect(fs.readFile(store.devicesPath)).rejects.toMatchObject({ code: 'ENOENT' })
  const io = operator([], [], [])
  io.ask = async () => { throw new Error('synthetic interruption') }
  await expect(runPhoneEnrollmentCommand(args, io)).rejects.toThrow('synthetic interruption')
  await expect(fs.readFile(store.devicesPath)).rejects.toMatchObject({ code: 'ENOENT' })
})

it('lets the original phone renew in one command without QR or replacement keys', async () => {
  const io = operator(['yes', 'yes'], [], [])
  io.renderQr = async () => { throw new Error('must not show new QR') }
  await runPhoneEnrollmentCommand(['allow-renewal', ...args], io)
  const policy = JSON.parse(await fs.readFile(store.devicesPath, 'utf8'))
  expect(policy.devices[0]).toMatchObject({ key: original, renewal: true })
  expect(await fs.readFile(store.configPath, 'utf8')).toBe(configBytes)
})

it('sets up a missing owner profile before allowing the already-paired phone to renew', async () => {
  const profile = join(directory, 'operator.json'), accounts = join(directory, 'passwd')
  await fs.writeFile(accounts, 'hub:x:1234:2345:Hub:/home/hub:/bin/sh\n', { mode: 0o644 })
  const resolveIdentity = rootEntry.resolveRootPhonePairHub
  vi.spyOn(rootEntry, 'resolveRootPhonePairHub').mockImplementation(options =>
    resolveIdentity({ ...options, accountDatabasePath: accounts }))
  const prompts: string[] = []
  const io = operator(['hub', 'yes'], prompts, [])
  io.renderQr = async () => { throw new Error('must not pair again') }
  await runPhoneEnrollmentCommand(['allow-renewal', ...args.slice(4), '--operator-config', profile], io)
  expect(prompts[0]).toMatch(/Which Linux user runs the hub/i)
  expect(JSON.parse(await fs.readFile(profile, 'utf8'))).toEqual({ version: 1, issuerUid: hubUid })
  expect(JSON.parse(await fs.readFile(store.devicesPath, 'utf8')).devices[0]).toMatchObject({ key: original, renewal: true })
  expect(await fs.readFile(store.configPath, 'utf8')).toBe(configBytes)
})

it('fails closed on non-root execution, non-TTY input, unavailable operator profile, and unknown flags', async () => {
  const io = operator([], [], [])
  vi.spyOn(process, 'getuid').mockReturnValue(hubUid)
  await expect(runPhoneEnrollmentCommand(args, io)).rejects.toThrow(/root/i)
  vi.spyOn(process, 'getuid').mockReturnValue(0)
  await expect(runPhoneEnrollmentCommand(args, { ...io, isTTY: false })).rejects.toThrow(/terminal/i)
  await expect(runPhoneEnrollmentCommand([...args.slice(2), '--operator-config', join(directory, 'missing.json')], {
    ...io, ask: async () => { throw new Error('synthetic setup interruption') },
  })).rejects.toThrow()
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
  await runPhoneEnrollmentCommand(args, io)
  expect(rendered).toBe(false)
  await expect(fs.readFile(store.devicesPath)).rejects.toMatchObject({ code: 'ENOENT' })
})

it('lists and removes configured phones with an explicit older sign-in warning', async () => {
  await store.allowOriginalRenewal(hubGid)
  const output: string[] = []
  await runPhoneEnrollmentCommand(['list', ...args], operator(['yes'], [], output))
  expect(output.join('')).toMatch(/iPhone.*date unavailable.*Silent renewal on/i)
  await runPhoneEnrollmentCommand(['remove', 'original', ...args], operator(['yes', 'yes'], [], output))
  expect(output.join('')).toMatch(/older two-step sign-in.*AGENTIC_REMOTE_PHONE_LOGIN_CONFIG/i)
  expect(JSON.parse(await fs.readFile(store.devicesPath, 'utf8')).devices).toEqual([])
  expect(await fs.readFile(store.configPath, 'utf8')).toBe(configBytes)
})

it('shows the missing phone lookup reason once instead of blaming permissions', async () => {
  await store.allowOriginalRenewal(hubGid)
  const output: string[] = []
  await expect(runPhoneEnrollmentCommand(['remove', 'Missing iPhone', ...args], operator(['yes'], [], output))
    .catch(error => { output.push(rootEntry.phonePairFailureMessage(error)); throw error }))
    .rejects.toThrow(/not configured/i)
  expect(output.join('')).toMatch(/not configured/i)
  expect(output.join('')).not.toContain('ownership and permissions')
})

it('names an existing lock once so the owner can find the blocked permissions file', async () => {
  await store.allowOriginalRenewal(hubGid)
  const lock = `${store.devicesPath}.lock`, output: string[] = []
  await fs.writeFile(lock, '', { mode: 0o600 })
  await expect(runPhoneEnrollmentCommand(['allow-renewal', ...args], operator(['yes', 'yes'], [], output))
    .catch(error => { output.push(rootEntry.phonePairFailureMessage(error)); throw error }))
    .rejects.toThrow(/lock/i)
  expect(output.join('').split(lock)).toHaveLength(2)
})

it('publishes an expired outcome when the operator attempt times out', async () => {
  let id = ''
  const output: string[] = []
  const io = operator(['yes'], [], output)
  io.renderQr = async qr => {
    const invite = phonePairingQrInvitation(qr); id = invite.id
    vi.spyOn(Date, 'now').mockReturnValue(invite.expires + 1)
  }
  await expect(runPhoneEnrollmentCommand(args, io)).rejects.toMatchObject({ code: 'PHONE_ENROLLMENT_EXPIRED' })
  expect(output.join('')).not.toContain('Pairing code expired')
  expect(await store.status(id, deviceKey, { completion: true })).toEqual({ status: 'expired' })
  await expect(fs.readFile(store.devicesPath)).rejects.toMatchObject({ code: 'ENOENT' })
})

it('leaves saved-policy error reporting to the root launcher when confirmation publication fails', async () => {
  const rename = fs.rename
  vi.spyOn(fs, 'rename').mockImplementation(async (from, to) => {
    if (String(to).includes('/confirmations/')) throw new Error('synthetic publication failure')
    return rename(from, to)
  })

  const output: string[] = []
  await expect(runPhoneEnrollmentCommand(args, operator(['yes', 'yes', 'yes'], [], output)))
    .rejects.toMatchObject({ code: 'PHONE_POLICY_PERSISTED' })
  expect(output.join('')).not.toMatch(/policy.*saved/i)
  expect(JSON.parse(await fs.readFile(store.devicesPath, 'utf8')).devices[0].key).toBe(deviceKey)
})

it('renders a private terminal QR with the real local qrcode package', async () => {
  const qr = 'agenticremote-pair://invite#synthetic-private-fixture'
  const output = await renderPhoneEnrollmentQr(qr)
  expect(output).toMatch(/[▀▄█]/)
  expect(output).not.toContain(qr)
})

it('fits the measured maximum compact invitation into 80 columns and 30 rows including its instruction', async () => {
  const invite = new PhonePairingInvitation(`https://${'a'.repeat(57)}-65535.${'a'.repeat(15)}.devtunnels.ms`, issuer)
  const output: string[] = []
  await displayPhoneEnrollmentQr({
    isTTY: true, size: () => ({ columns: 80, rows: 30 }),
    write: text => { output.push(text) }, ask: async () => { throw new Error('must not prompt') },
  }, invite.qrText(), new AbortController().signal)
  const text = stripVTControlCharacters(output.join(''))
  const rows = text.split('\n')
  expect(rows).toHaveLength(30)
  expect(Math.max(...rows.map(row => [...row].length))).toBe(57)
  expect(text).toMatch(/[▀▄█]/)
  invite.cancel()
})

it('waits for a resize without printing a broken private QR', async () => {
  let size = { columns: 40, rows: 20 }
  const output: string[] = []
  const invite = new PhonePairingInvitation('https://synthetic-4318.usw2.devtunnels.ms', issuer)
  const controller = new AbortController()
  const pending = displayPhoneEnrollmentQr({
    isTTY: true, size: () => size,
    write: text => { output.push(text) }, ask: async () => { throw new Error('must not prompt') },
  }, invite.qrText(), controller.signal)
  await new Promise(resolve => setTimeout(resolve, 30))
  expect(output.join('')).toMatch(/resize.*waiting/i)
  expect(output.join('')).not.toMatch(/[▀▄█]/)
  size = { columns: 80, rows: 30 }
  await pending
  expect(output.join('')).toMatch(/[▀▄█]/)
  invite.cancel()
})
