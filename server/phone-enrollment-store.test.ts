import { generateKeyPairSync, randomBytes } from 'node:crypto'
import Fastify from 'fastify'
import { Aes256Gcm, CipherSuite, DhkemP256HkdfSha256, HkdfSha256 } from '@hpke/core'
import type { PathLike } from 'node:fs'
import * as fs from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PhonePairingInvitation, phonePairingProposal, phonePairingProposalDigest } from './phone-enrollment.js'
import { PhoneEnrollmentStore } from './phone-enrollment-store.js'
import { registerPhoneEnrollment } from './phone-enrollment-routes.js'
import { PhoneGrantLedger } from './phone-login-ledger.js'
import { phoneDeviceAuthorities, phoneDeviceID } from './phone-login-policy.js'
import type { PhoneLoginIssuer } from './phone-login-issuer.js'

vi.mock('node:os', () => ({ platform: () => 'linux' }))
vi.mock('node:fs/promises', async importOriginal => ({ ...await importOriginal<typeof fs>() }))
function point(publicKey = generateKeyPairSync('ec', { namedCurve: 'prime256v1' }).publicKey) {
  const { x, y } = publicKey.export({ format: 'jwk' })
  return Buffer.concat([Buffer.from([4]), Buffer.from(x!, 'base64url'), Buffer.from(y!, 'base64url')]).toString('base64url')
}
const origin = 'https://synthetic-4318.usw2.devtunnels.ms'
const issuerPair = generateKeyPairSync('ec', { namedCurve: 'prime256v1' })
const devicePair = generateKeyPairSync('ec', { namedCurve: 'prime256v1' })
const issuer = point(issuerPair.publicKey), original = point(), device = point(devicePair.publicKey), hubUid = 1234, hubGid = 2345
let directory: string, configPath: string, devicesPath: string, store: PhoneEnrollmentStore
let configBytes: string
const realOpen = fs.open
const realLstat = fs.lstat
beforeEach(async () => {
  directory = resolve(`.phone-enrollment-test-${randomBytes(8).toString('hex')}`)
  await fs.mkdir(directory, { mode: 0o755 })
  configPath = join(directory, 'phone.json')
  devicesPath = join(directory, 'devices.json')
  configBytes = JSON.stringify({
    origin, username: 'synthetic@example.test', provider: 'microsoft', cliPath: '/synthetic/cli',
    cliSha256: 'a'.repeat(64), deviceKey: original, issuerPublicKey: issuer, issuerCredential: 'opaque ciphertext',
  }, null, 2) + '\n'
  await fs.writeFile(configPath, configBytes, { mode: 0o600 })
  vi.spyOn(process, 'getuid').mockReturnValue(0)
  vi.spyOn(process, 'geteuid').mockReturnValue(0)
  vi.spyOn(fs, 'chown').mockResolvedValue(undefined)
  const owner = (path: string) => path.includes('/proposals/') || path.includes('/ledger') ? hubUid : 0
  const group = (path: string, gid: number) => path.includes('/run/') || path.startsWith(devicesPath) ? hubGid : gid
  // Ancestors outside this synthetic root are not part of its trust model.
  // Keep real modes within it so writable-path refusal tests stay meaningful.
  const modeFor = (path: PathLike, mode: number) => String(path) === directory || String(path).startsWith(`${directory}/`) ? mode : mode & ~0o022
  vi.spyOn(fs, 'lstat').mockImplementation((async (path: PathLike) => {
    const stat = await realLstat(path)
    return Object.assign(stat, { uid: owner(String(path)), gid: group(String(path), stat.gid), mode: modeFor(path, stat.mode) })
  }) as typeof fs.lstat)
  vi.spyOn(fs, 'open').mockImplementation((async (path: PathLike, flags: string | number, mode?: number) => {
    const handle = await realOpen(path, flags, mode)
    const stat = handle.stat.bind(handle)
    vi.spyOn(handle, 'stat').mockImplementation((async () => {
      const result = await stat()
      return Object.assign(result, { uid: owner(String(path)), gid: group(String(path), result.gid), mode: modeFor(path, result.mode) })
    }) as typeof handle.stat)
    vi.spyOn(handle, 'chown').mockResolvedValue(undefined)
    return handle
  }) as typeof fs.open)
  store = new PhoneEnrollmentStore({ directory: join(directory, 'run'), configPath, devicesPath })
})
afterEach(async () => {
  vi.restoreAllMocks()
  await fs.rm(directory, { recursive: true, force: true })
})
async function invitation() {
  const invite = new PhonePairingInvitation(origin, issuer)
  await store.publishInvite(invite.metadata, hubUid, hubGid)
  return invite
}
async function propose(invite: PhonePairingInvitation, key = device) {
  const candidate = phonePairingProposal(invite.qrText(), key)
  vi.spyOn(process, 'getuid').mockReturnValue(hubUid)
  vi.spyOn(process, 'geteuid').mockReturnValue(hubUid)
  await store.propose(candidate)
  vi.spyOn(process, 'getuid').mockReturnValue(0)
  vi.spyOn(process, 'geteuid').mockReturnValue(0)
  return candidate
}
const approve = async () => ({ confirmed: true, renewal: false })

describe('trusted local phone enrollment storage', () => {
  it('records a safe name and UTC pairing date without changing completion binding', async () => {
    const invite = await invitation(), candidate = await propose(invite)
    await store.confirm(invite, candidate, async () => ({ confirmed: true, renewal: true, name: 'Work iPhone' }))
    const record = JSON.parse(await fs.readFile(devicesPath, 'utf8')).devices[0]
    expect(record).toMatchObject({ key: device, name: 'Work iPhone' })
    expect(new Date(record.pairedAt).toISOString()).toBe(record.pairedAt)
    const completion = await store.status(invite.metadata.id, device, { completion: true })
    expect(completion).toMatchObject({ status: 'paired', proposal: phonePairingProposalDigest(candidate), epoch: record.epoch })
    await store.allowOriginalRenewal(hubGid)
    expect(JSON.parse(await fs.readFile(devicesPath, 'utf8')).devices[0]).toEqual(record)
    expect(await store.list()).toEqual(expect.arrayContaining([expect.objectContaining({ number: 1, name: 'Work iPhone', pairedAt: record.pairedAt })]))
  })

  it('resolves phone numbers and unique names, rejecting duplicate names before a write', async () => {
    const invite = await invitation(), candidate = await propose(invite)
    await store.confirm(invite, candidate, async () => ({ confirmed: true, renewal: false, name: 'Work iPhone' }))
    await store.allowOriginalRenewal(hubGid)
    expect((await store.list())[1]).toMatchObject({ number: 2, name: 'iPhone', pairedAt: undefined })
    await store.remove('2', hubGid)
    await store.remove('Work iPhone', hubGid)
    expect((await store.list()).every(record => record.original && !record.v2)).toBe(true)
    await store.allowOriginalRenewal(hubGid)
    const next = await invitation(), nextCandidate = await propose(next)
    await store.confirm(next, nextCandidate, async () => ({ confirmed: true, renewal: false, name: 'iPhone' }))
    const before = await fs.readFile(devicesPath, 'utf8')
    await expect(store.remove('iPhone', hubGid)).rejects.toThrow(/ambiguous|more than one/i)
    expect(await fs.readFile(devicesPath, 'utf8')).toBe(before)
  })

  it('matches a full device ID before a different phone with that same name', async () => {
    const originalID = phoneDeviceID(original), invite = await invitation(), candidate = await propose(invite)
    await store.confirm(invite, candidate, async () => ({ confirmed: true, renewal: false, name: originalID }))
    await store.allowOriginalRenewal(hubGid)
    expect((await store.findDevice(originalID)).key).toBe(original)
    await store.remove('1', hubGid)
    expect((await store.list()).some(record => record.key === device)).toBe(false)
  })

  it.each(['bad\nname', '\x1b[2J', '\u202Ename', 'x'.repeat(65)])('rejects unsafe phone name %j before saving permissions', async name => {
    const invite = await invitation(), candidate = await propose(invite)
    await expect(store.confirm(invite, candidate, async () => ({ confirmed: true, renewal: false, name }))).rejects.toThrow(/name/i)
    await expect(fs.readFile(devicesPath)).rejects.toMatchObject({ code: 'ENOENT' })
  })

  it.each([{ name: 'bad\u007fname' }, { pairedAt: 'not-a-date' }, { pairedAt: '2026-12-31T10:00:00+01:00' }])('rejects malformed stored metadata %j without a rewrite', async metadata => {
    await store.allowOriginalRenewal(hubGid)
    const policy = JSON.parse(await fs.readFile(devicesPath, 'utf8'))
    Object.assign(policy.devices[0], metadata)
    const bytes = JSON.stringify(policy)
    await fs.writeFile(devicesPath, bytes)
    await expect(store.list()).rejects.toThrow()
    await expect(store.allowOriginalRenewal(hubGid)).rejects.toThrow()
    expect(await fs.readFile(devicesPath, 'utf8')).toBe(bytes)
  })
  it('keeps pre-outcome-directory invitations readable without relaxing existing path trust', async () => {
    const invite = await invitation()
    await fs.rmdir(join(store.directory, 'outcomes'))
    expect(await store.readInvite(invite.metadata.id)).toMatchObject(invite.metadata)
    expect(await store.status(invite.metadata.id, device, { completion: true })).toEqual({ status: 'pending' })
  })
  it('publishes root-owned declined and expired outcomes without granting authority', async () => {
    const declined = await invitation(), candidate = await propose(declined)
    await expect(store.confirm(declined, candidate, async () => ({ confirmed: false, renewal: false }))).rejects.toThrow(/declined/i)
    expect(await store.status(declined.metadata.id, device, { completion: true })).toEqual({ status: 'declined' })
    await expect(store.readInvite(declined.metadata.id)).rejects.toThrow(/declined/i)
    const expired = await invitation()
    vi.spyOn(Date, 'now').mockReturnValue(expired.metadata.expires + 1)
    await store.expire(expired)
    expect(await store.status(expired.metadata.id, device, { completion: true })).toEqual({ status: 'expired' })
    const outcome = join(store.directory, 'outcomes', `${expired.metadata.id}.json`)
    expect((await fs.stat(outcome)).mode & 0o777).toBe(0o640)
    await expect(fs.readFile(devicesPath)).rejects.toMatchObject({ code: 'ENOENT' })
    expect(await fs.readFile(configPath, 'utf8')).toBe(configBytes)
  })

  it('lists and removes v2 devices while explicitly preserving original legacy authorization', async () => {
    const invite = await invitation(), candidate = await propose(invite)
    await store.confirm(invite, candidate, approve)
    await store.allowOriginalRenewal(hubGid)
    expect(await store.list()).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: phoneDeviceID(device), key: device, original: false, v2: true }),
      expect.objectContaining({ id: phoneDeviceID(original), original: true, renewal: true, v2: true }),
    ]))
    await store.remove(phoneDeviceID(device), hubGid)
    expect((await store.list()).some(entry => entry.key === device)).toBe(false)
    expect(await store.status(invite.metadata.id, device, { completion: true })).toEqual({ status: 'pending' })
    expect(await store.remove('original', hubGid)).toEqual({ legacyRemains: true })
    expect(await store.list()).toEqual([expect.objectContaining({ original: true, v2: false, renewal: false })])
    expect(await fs.readFile(configPath, 'utf8')).toBe(configBytes)
    await expect(store.remove('0'.repeat(64), hubGid)).rejects.toThrow()
  })

  it('connects the actual broker, root confirmation, policy and sealed browser completion', async () => {
    const invite = await invitation()
    const candidate = phonePairingProposal(invite.qrText(), device)
    const ledger = new PhoneGrantLedger(join(directory, 'ledger'))
    const authority = async () => phoneDeviceAuthorities(await fs.readFile(devicesPath, 'utf8'),
      { origin, username: 'synthetic@example.test', provider: 'microsoft', issuerPublicKey: issuer })[0]
    let minted = 0, prechecked = 0
    const login: PhoneLoginIssuer = {
      origin, issuerKey: issuerPair.privateKey, deviceKey: original,
      prepare: () => { throw new Error('legacy forbidden') },
      v2: {
        ledger, device: async id => { const selected = await authority(); return selected.id === id ? selected : undefined },
        inspect: async () => 'ok', ownerLoginCommand: '/synthetic/cli user login -d',
        prepare: selected => ({
          issue: async current => {
            expect(await current()).toBe('ok')
            expect((await ledger.snapshot(selected.binding))?.sequence).toBe(1)
            minted++
            const expires = Date.now() + 86_400_000
            await ledger.record(selected.binding, expires)
            return { token: 'synthetic-connect-grant', expires }
          },
        }),
      },
    }
    Object.assign(login.v2!, { precheck: async () => { prechecked++ } })
    const suite = new CipherSuite({ kem: new DhkemP256HkdfSha256(), kdf: new HkdfSha256(), aead: new Aes256Gcm() })
    const state = randomBytes(32).toString('base64url')
    const info = (purpose: string) => new TextEncoder().encode(
      `AgenticRemote.phone.v2|${purpose}|${origin}|${phoneDeviceID(device)}|${phoneDeviceID(issuer)}|${state}|${invite.metadata.id}`)
    const sender = await suite.createSenderContext({
      senderKey: await suite.kem.importKey('jwk', devicePair.privateKey.export({ format: 'jwk' }), false),
      recipientPublicKey: await suite.kem.importKey('jwk', issuerPair.publicKey.export({ format: 'jwk' })),
      info: info('pair-start'),
    })
    const proof = Buffer.concat([Buffer.from(sender.enc), Buffer.from(await sender.seal(new TextEncoder().encode(JSON.stringify({
      sequence: 1, issued: Date.now(), proposal: phonePairingProposalDigest(candidate),
    }))))]).toString('base64url')
    const app = Fastify()
    await registerPhoneEnrollment(app, login, {
      readInvite: id => store.readInvite(id), propose: proposal => store.propose(proposal),
      status: (id, key, options) => store.status(id, key, options),
    })
    try {
      vi.spyOn(process, 'getuid').mockReturnValue(hubUid)
      vi.spyOn(process, 'geteuid').mockReturnValue(hubUid)
      const page = await app.inject({ url: `/api/phone-login/pair/${Buffer.from(JSON.stringify(candidate)).toString('base64url')}/${proof}/start?state=${state}` })
      expect(page.statusCode).toBe(200)
      const approval = /name="approval" value="([A-Za-z0-9_-]{43})"/.exec(page.body)![1]
      const headers = { origin }
      expect((await app.inject({ method: 'POST', url: '/api/phone-login/pair/prepare', headers, payload: { approval } })).statusCode).toBe(200)
      expect(prechecked).toBe(1)
      expect((await app.inject({ url: `/api/phone-login/pair/status?approval=${approval}` })).json().status).toBe('pending')
      expect(minted).toBe(0)
      vi.spyOn(process, 'getuid').mockReturnValue(0)
      vi.spyOn(process, 'geteuid').mockReturnValue(0)
      expect(await store.readProposal(invite.metadata.id)).toEqual(candidate)
      await store.confirm(invite, candidate, approve)
      vi.spyOn(process, 'getuid').mockReturnValue(hubUid)
      vi.spyOn(process, 'geteuid').mockReturnValue(hubUid)
      expect((await app.inject({ url: `/api/phone-login/pair/status?approval=${approval}` })).json().status).toBe('paired')
      const result = await app.inject({ method: 'POST', url: '/api/phone-login/pair/finish', headers, payload: { approval } })
      expect(result.statusCode).toBe(302)
      const callback = new URL(result.headers.location!)
      expect(callback.hostname + callback.pathname).toBe('phone/v2-complete')
      const box = Buffer.from(callback.hash.slice(1), 'base64url')
      const receiver = await suite.createRecipientContext({
        recipientKey: await suite.kem.importKey('jwk', devicePair.privateKey.export({ format: 'jwk' }), false),
        senderPublicKey: await suite.kem.importKey('jwk', issuerPair.publicKey.export({ format: 'jwk' })),
        enc: box.subarray(0, 65), info: info('complete'),
      })
      expect(JSON.parse(Buffer.from(await receiver.open(box.subarray(65))).toString())).toMatchObject({
        token: 'synthetic-connect-grant', sequence: 1, epoch: (await authority()).epoch,
      })
      expect(minted).toBe(1)
      expect((await app.inject({ method: 'POST', url: '/api/phone-login/pair/finish', headers, payload: { approval } })).statusCode).toBe(403)
    } finally {
      await app.close()
    }
  })

  it('publishes only public metadata and grants nothing until root confirmation', async () => {
    const invite = await invitation()
    const candidate = await propose(invite)
    expect(await store.readInvite(invite.metadata.id)).toEqual({ ...invite.metadata, hubUid, hubGid })
    const bytes = await fs.readFile(join(directory, 'run', 'invites', `${invite.metadata.id}.json`), 'utf8')
    expect(bytes).not.toContain('secret')
    expect(await store.status(invite.metadata.id, device)).toBe('pending')
    expect(await store.readProposal(invite.metadata.id)).toEqual(candidate)
    await store.confirm(invite, candidate, async comparison => {
      expect(comparison).toBe(candidate.comparison)
      expect(await store.status(invite.metadata.id, device)).toBe('pending')
      return { confirmed: true, renewal: true }
    })
    expect(await store.status(invite.metadata.id, device)).toBe('paired')
    expect(await store.readInvite(invite.metadata.id)).toEqual({ ...invite.metadata, hubUid, hubGid })
    const policy = JSON.parse(await fs.readFile(devicesPath, 'utf8'))
    expect(policy.devices).toEqual([{ key: device, epoch: expect.stringMatching(/^[\w-]{43}$/), renewal: true,
      name: 'iPhone', pairedAt: expect.any(String) }])
    expect(await fs.readFile(configPath, 'utf8')).toBe(configBytes)
  })

  it('preserves other devices and gives re-enrollment a fresh epoch', async () => {
    const first = await invitation(), candidate = await propose(first)
    await store.confirm(first, candidate, approve)
    const prior = JSON.parse(await fs.readFile(devicesPath, 'utf8'))
    await store.allowOriginalRenewal(hubGid)
    const next = await invitation(), repeated = await propose(next)
    expect(await store.status(next.metadata.id, device)).toBe('pending')
    await store.confirm(next, repeated, approve)
    const policy = JSON.parse(await fs.readFile(devicesPath, 'utf8'))
    expect(policy.devices.find((entry: { key: string }) => entry.key === device).epoch).not.toBe(prior.devices[0].epoch)
    expect(policy.devices.find((entry: { key: string }) => entry.key === original).renewal).toBe(true)
    expect(await fs.readFile(configPath, 'utf8')).toBe(configBytes)
  })

  it('binds paired status to this root confirmation, the full proposal, and the current device epoch', async () => {
    const invite = await invitation(), candidate = await propose(invite)
    await store.confirm(invite, candidate, approve)
    const confirmation = JSON.parse(await fs.readFile(join(directory, 'run', 'confirmations', `${invite.metadata.id}.json`), 'utf8'))
    expect(confirmation).toMatchObject({
      version: 2, id: invite.metadata.id, deviceKey: device,
      proposalDigest: expect.stringMatching(/^[0-9a-f]{64}$/), epoch: expect.stringMatching(/^[\w-]{43}$/),
      confirmedAt: expect.any(Number),
    })
    expect(confirmation.proposalDigest).toBe(phonePairingProposalDigest(candidate))
    vi.spyOn(process, 'getuid').mockReturnValue(hubUid)
    vi.spyOn(process, 'geteuid').mockReturnValue(hubUid)
    expect(await store.status(invite.metadata.id, device)).toBe('paired')
    expect(await store.status(invite.metadata.id, original)).toBe('pending')
    const path = join(directory, 'run', 'proposals', invite.metadata.id, 'proposal.json')
    await fs.writeFile(path, JSON.stringify({ ...candidate, mac: 'a'.repeat(43) }))
    expect(await store.status(invite.metadata.id, device)).toBe('pending')
    await fs.writeFile(path, JSON.stringify(candidate))
    const policy = JSON.parse(await fs.readFile(devicesPath, 'utf8'))
    policy.devices[0].epoch = randomBytes(32).toString('base64url')
    await fs.writeFile(devicesPath, JSON.stringify(policy))
    expect(await store.status(invite.metadata.id, device)).toBe('pending')
  })

  it('restricts invitation IDs and confirmation records to the explicitly configured hub group', async () => {
    const invite = await invitation(), candidate = await propose(invite)
    await store.confirm(invite, candidate, approve)
    for (const area of ['invites', 'proposals', 'confirmations']) {
      const stat = await fs.lstat(join(directory, 'run', area))
      expect(stat.uid).toBe(0)
      expect(stat.gid).toBe(hubGid)
      expect(stat.mode & 0o777).toBe(0o750)
    }
    for (const area of ['invites', 'confirmations']) {
      const stat = await fs.lstat(join(directory, 'run', area, `${invite.metadata.id}.json`))
      expect(stat.uid).toBe(0)
      expect(stat.gid).toBe(hubGid)
      expect(stat.mode & 0o777).toBe(0o640)
    }
  })

  it('allows late completion only for an already confirmed exact proposal/current epoch', async () => {
    vi.spyOn(performance, 'now').mockReturnValue(10)
    const invite = await invitation(), candidate = await propose(invite)
    const confirmedAt = invite.metadata.expires - 100
    vi.spyOn(Date, 'now').mockReturnValue(confirmedAt)
    await store.confirm(invite, candidate, approve)
    const record = JSON.parse(await fs.readFile(join(directory, 'run', 'confirmations', `${invite.metadata.id}.json`), 'utf8'))
    expect(record.confirmedAt).toBe(confirmedAt)
    vi.spyOn(Date, 'now').mockReturnValue(invite.metadata.expires + 900)
    await expect(store.readInvite(invite.metadata.id)).rejects.toThrow(/expired/i)
    await expect(store.readProposal(invite.metadata.id)).rejects.toThrow(/expired/i)
    await expect(store.propose(candidate)).rejects.toThrow(/expired/i)
    await expect(store.status(invite.metadata.id, device)).rejects.toThrow(/expired/i)
    const expected = { status: 'paired', confirmedAt, proposal: phonePairingProposalDigest(candidate), epoch: record.epoch }
    expect(await store.status(invite.metadata.id, device, { completion: true })).toEqual(expected)
    expect(await store.status(invite.metadata.id, original, { completion: true })).toEqual({ status: 'pending' })
    vi.spyOn(Date, 'now').mockReturnValue(confirmedAt + 120_000)
    expect(await store.status(invite.metadata.id, device, { completion: true })).toEqual(expected)
    vi.spyOn(Date, 'now').mockReturnValue(confirmedAt + 120_001)
    await expect(store.status(invite.metadata.id, device, { completion: true })).rejects.toThrow(/expired/i)
  })

  it('does not create a completion grace period for an unconfirmed or changed proposal', async () => {
    vi.spyOn(performance, 'now').mockReturnValue(10)
    const unconfirmed = await invitation()
    await propose(unconfirmed)
    vi.spyOn(Date, 'now').mockReturnValue(unconfirmed.metadata.expires)
    await expect(store.status(unconfirmed.metadata.id, device, { completion: true })).rejects.toThrow(/expired/i)
    vi.mocked(Date.now).mockRestore()
    const invite = await invitation(), candidate = await propose(invite)
    vi.spyOn(Date, 'now').mockReturnValue(invite.metadata.expires - 1)
    await store.confirm(invite, candidate, approve)
    vi.spyOn(Date, 'now').mockReturnValue(invite.metadata.expires + 1)
    const path = join(directory, 'run', 'proposals', invite.metadata.id, 'proposal.json')
    await fs.writeFile(path, JSON.stringify({ ...candidate, mac: 'a'.repeat(43) }))
    expect(await store.status(invite.metadata.id, device, { completion: true })).toEqual({ status: 'pending' })
    await fs.writeFile(path, JSON.stringify(candidate))
    const policy = JSON.parse(await fs.readFile(devicesPath, 'utf8'))
    policy.devices[0].epoch = randomBytes(32).toString('base64url')
    await fs.writeFile(devicesPath, JSON.stringify(policy))
    expect(await store.status(invite.metadata.id, device, { completion: true })).toEqual({ status: 'pending' })
  })

  it.each(['future', 'before-issued', 'at-expiry', 'missing'])('rejects invalid root confirmedAt: %s', async kind => {
    const invite = await invitation(), candidate = await propose(invite)
    await store.confirm(invite, candidate, approve)
    const path = join(directory, 'run', 'confirmations', `${invite.metadata.id}.json`)
    const record = JSON.parse(await fs.readFile(path, 'utf8'))
    if (kind === 'missing') delete record.confirmedAt
    else record.confirmedAt = kind === 'future' ? Date.now() + 1000 : kind === 'before-issued' ? invite.metadata.issued - 1 : invite.metadata.expires
    await fs.writeFile(path, JSON.stringify(record))
    await expect(store.status(invite.metadata.id, device, { completion: true })).rejects.toThrow()
  })

  it('fails explicitly if policy succeeded but root confirmation publication failed', async () => {
    const invite = await invitation(), candidate = await propose(invite)
    const rename = fs.rename
    vi.spyOn(fs, 'rename').mockImplementation(async (from, to) => {
      if (String(to).includes('/confirmations/')) throw new Error('synthetic confirmation publication failure')
      return rename(from, to)
    })
    await expect(store.confirm(invite, candidate, approve)).rejects.toMatchObject({ code: 'PHONE_POLICY_PERSISTED' })
    const policy = JSON.parse(await fs.readFile(devicesPath, 'utf8'))
    expect(policy.devices[0]).toMatchObject({ key: device, renewal: false })
    expect(await store.status(invite.metadata.id, device)).toBe('pending')
    await expect(store.confirm(invite, candidate, approve)).rejects.toThrow()
    expect(await fs.readFile(configPath, 'utf8')).toBe(configBytes)
  })

  it('permission-only uses the original configured key and preserves its existing epoch', async () => {
    await store.allowOriginalRenewal(hubGid)
    const prior = await fs.readFile(devicesPath, 'utf8')
    await store.allowOriginalRenewal(hubGid)
    expect(await fs.readFile(devicesPath, 'utf8')).toBe(prior)
    expect(JSON.parse(prior).devices[0]).toMatchObject({ key: original, renewal: true })
    expect(await fs.readFile(configPath, 'utf8')).toBe(configBytes)
  })

  it('refuses non-root mutation, wrong proposal UID, duplicates and unknown IDs', async () => {
    const invite = await invitation(), candidate = phonePairingProposal(invite.qrText(), device)
    vi.spyOn(process, 'getuid').mockReturnValue(777)
    await expect(store.propose(candidate)).rejects.toThrow()
    await expect(store.allowOriginalRenewal(hubGid)).rejects.toThrow()
    await expect(store.publishInvite(invite.metadata, hubUid, hubGid)).rejects.toThrow()
    vi.spyOn(process, 'getuid').mockReturnValue(0)
    await propose(invite)
    vi.spyOn(process, 'getuid').mockReturnValue(hubUid)
    await expect(store.propose(candidate)).rejects.toThrow()
    await expect(store.readInvite('x'.repeat(43))).rejects.toThrow()
    for (const id of ['../phone.json', 'https://example.test', 'a'.repeat(42), 'a'.repeat(44)]) {
      await expect(store.readInvite(id)).rejects.toThrow()
      await expect(store.status(id, device)).rejects.toThrow()
    }
  })

  it('rejects invalid HMAC before showing a comparison, and spends a refused confirmation', async () => {
    const invite = await invitation(), candidate = await propose(invite)
    let shown = false
    await expect(store.confirm(invite, { ...candidate, mac: 'a'.repeat(43) }, async () => {
      shown = true
      return { confirmed: true, renewal: true }
    })).rejects.toThrow()
    expect(shown).toBe(false)
    const refused = await invitation(), pending = await propose(refused)
    await expect(store.confirm(refused, pending, async () => ({ confirmed: false, renewal: true }))).rejects.toThrow()
    await expect(store.confirm(refused, pending, approve)).rejects.toThrow()
    await expect(fs.readFile(devicesPath)).rejects.toMatchObject({ code: 'ENOENT' })
  })

  it('fails explicitly on expiry including while the operator is deciding', async () => {
    const invite = await invitation(), candidate = await propose(invite)
    vi.spyOn(Date, 'now').mockReturnValue(invite.metadata.expires)
    await expect(store.readInvite(invite.metadata.id)).rejects.toThrow(/expired/i)
    await expect(store.confirm(invite, candidate, approve)).rejects.toThrow()
  })

  it('does not persist a confirmation that expired while prompting', async () => {
    const invite = await invitation(), candidate = await propose(invite)
    await expect(store.confirm(invite, candidate, async () => {
      vi.spyOn(Date, 'now').mockReturnValue(invite.metadata.expires)
      return { confirmed: true, renewal: true }
    })).rejects.toThrow(/expired/i)
    await expect(fs.readFile(devicesPath)).rejects.toMatchObject({ code: 'ENOENT' })
  })

  it('keeps the five-minute monotonic deadline through the operator prompts', async () => {
    vi.spyOn(performance, 'now').mockReturnValue(10)
    const invite = await invitation(), candidate = await propose(invite)
    await expect(store.confirm(invite, candidate, async () => {
      vi.spyOn(performance, 'now').mockReturnValue(300_010)
      return { confirmed: true, renewal: true }
    })).rejects.toThrow(/expired/i)
    await expect(fs.readFile(devicesPath)).rejects.toMatchObject({ code: 'ENOENT' })
  })

  it.each(['symlink', 'hardlink', 'wrong-id'])('rejects an unsafe root confirmation: %s', async kind => {
    const invite = await invitation(), candidate = await propose(invite)
    await store.confirm(invite, candidate, approve)
    const path = join(directory, 'run', 'confirmations', `${invite.metadata.id}.json`)
    if (kind === 'wrong-id') {
      const record = JSON.parse(await fs.readFile(path, 'utf8'))
      record.id = 'a'.repeat(43)
      await fs.writeFile(path, JSON.stringify(record))
    } else {
      const target = join(directory, 'record.json')
      await fs.rename(path, target)
      if (kind === 'symlink') await fs.symlink(target, path)
      else await fs.link(target, path)
    }
    await expect(store.status(invite.metadata.id, device)).rejects.toThrow()
  })

  it.each(['unknown-fields', 'duplicate-keys', 'wrong-identity', 'wrong-owner', 'group-writable', 'full-policy'])(
    'validates the whole existing root policy before writing: %s', async kind => {
      await store.allowOriginalRenewal(hubGid)
      const next = JSON.parse(await fs.readFile(devicesPath, 'utf8'))
      if (kind === 'unknown-fields') next.extra = true
      if (kind === 'duplicate-keys') next.devices.push(next.devices[0])
      if (kind === 'wrong-identity') next.username = 'another@example.test'
      if (kind === 'full-policy') {
        next.devices = Array.from({ length: 32 }, () => ({ key: point(), epoch: randomBytes(32).toString('base64url'), renewal: false }))
      }
      await fs.writeFile(devicesPath, JSON.stringify(next))
      if (kind === 'group-writable') await fs.chmod(devicesPath, 0o664)
      if (kind === 'wrong-owner') {
        const open = vi.mocked(fs.open).getMockImplementation()!
        vi.spyOn(fs, 'open').mockImplementation((async (...args: Parameters<typeof fs.open>) => {
          const handle = await open(...args)
          if (String(args[0]) === devicesPath) {
            const stat = vi.mocked(handle.stat).getMockImplementation()!
            vi.spyOn(handle, 'stat').mockImplementation((async () => Object.assign(await stat(), { uid: hubUid })) as typeof handle.stat)
          }
          return handle
        }) as typeof fs.open)
      }
      const prior = await fs.readFile(devicesPath, 'utf8')
      await expect(store.allowOriginalRenewal(hubGid)).rejects.toThrow()
      expect(await fs.readFile(devicesPath, 'utf8')).toBe(prior)
    })

  it('bounds and strictly validates proposal JSON without trusting hub readable data', async () => {
    const invite = await invitation(), candidate = await propose(invite)
    const path = join(directory, 'run', 'proposals', invite.metadata.id, 'proposal.json')
    await fs.writeFile(path, JSON.stringify({ ...candidate, renewal: true }))
    await expect(store.readProposal(invite.metadata.id)).rejects.toThrow()
    await fs.writeFile(path, JSON.stringify(candidate))
    await fs.chmod(path, 0o640)
    await expect(store.readProposal(invite.metadata.id)).rejects.toThrow()
    await expect(store.publishInvite({ ...invite.metadata, secret: 'a'.repeat(43) } as typeof invite.metadata, hubUid, hubGid)).rejects.toThrow()
  })

  it('rejects executable trusted config files and set-id public metadata', async () => {
    await fs.chmod(configPath, 0o700)
    await expect(store.allowOriginalRenewal(hubGid)).rejects.toThrow()
    await fs.chmod(configPath, 0o600)
    const invite = await invitation()
    await fs.chmod(join(directory, 'run', 'invites', `${invite.metadata.id}.json`), 0o4644)
    await expect(store.readInvite(invite.metadata.id)).rejects.toThrow()
  })

  it.each(['config-symlink', 'config-hardlink', 'policy-symlink', 'policy-hardlink', 'parent-symlink', 'parent-writable'])(
    'rejects unsafe trusted filesystem: %s', async kind => {
      if (kind.startsWith('config')) {
        await fs.rename(configPath, join(directory, 'original.json'))
        if (kind.endsWith('symlink')) await fs.symlink(join(directory, 'original.json'), configPath)
        else await fs.link(join(directory, 'original.json'), configPath)
      } else if (kind.startsWith('policy')) {
        await store.allowOriginalRenewal(hubGid)
        await fs.rename(devicesPath, join(directory, 'old-policy.json'))
        if (kind.endsWith('symlink')) await fs.symlink(join(directory, 'old-policy.json'), devicesPath)
        else await fs.link(join(directory, 'old-policy.json'), devicesPath)
      } else if (kind === 'parent-symlink') {
        await fs.mkdir(join(directory, 'target'), { mode: 0o755 })
        await fs.symlink(join(directory, 'target'), join(directory, 'alias'))
        store = new PhoneEnrollmentStore({ directory: join(directory, 'alias', 'run'), configPath, devicesPath })
        await expect(store.publishInvite(new PhonePairingInvitation(origin, issuer).metadata, hubUid, hubGid)).rejects.toThrow()
        return
      } else {
        await fs.chmod(directory, 0o777)
      }
      await expect(store.allowOriginalRenewal(hubGid)).rejects.toThrow()
    })

  it('rejects proposal hardlinks, symlinks, excess bytes, and substituted file owners', async () => {
    const invite = await invitation()
    const candidate = await propose(invite)
    const path = join(directory, 'run', 'proposals', invite.metadata.id, 'proposal.json')
    const extra = join(directory, 'copy.json')
    await fs.link(path, extra)
    await expect(store.readProposal(invite.metadata.id)).rejects.toThrow()
    await fs.unlink(extra)
    await fs.rename(path, extra)
    await fs.symlink(extra, path)
    await expect(store.readProposal(invite.metadata.id)).rejects.toThrow()
    await fs.unlink(path)
    await fs.writeFile(path, 'x'.repeat(4097), { mode: 0o600 })
    await expect(store.readProposal(invite.metadata.id)).rejects.toThrow()
    await fs.writeFile(path, JSON.stringify(candidate))
    const open = vi.mocked(fs.open).getMockImplementation()!
    vi.spyOn(fs, 'open').mockImplementation((async (...args: Parameters<typeof fs.open>) => {
      const handle = await open(...args)
      if (String(args[0]) === path) {
        const stat = vi.mocked(handle.stat).getMockImplementation()!
        vi.spyOn(handle, 'stat').mockImplementation((async () => Object.assign(await stat(), { uid: 777 })) as typeof handle.stat)
      }
      return handle
    }) as typeof fs.open)
    await expect(store.readProposal(invite.metadata.id)).rejects.toThrow()
  })

  it('keeps policy bytes on rename failure and refuses stale or concurrent root locks', async () => {
    await store.allowOriginalRenewal(hubGid)
    const prior = await fs.readFile(devicesPath, 'utf8')
    const invite = await invitation(), candidate = await propose(invite)
    vi.spyOn(fs, 'rename').mockRejectedValueOnce(new Error('synthetic rename failure'))
    await expect(store.confirm(invite, candidate, approve)).rejects.toThrow('synthetic rename failure')
    expect(await fs.readFile(devicesPath, 'utf8')).toBe(prior)
    await fs.writeFile(`${devicesPath}.lock`, '{"pid":1}', { mode: 0o600 })
    await expect(store.allowOriginalRenewal(hubGid)).rejects.toThrow(/owner recovery/i)
    expect(await fs.readFile(`${devicesPath}.lock`, 'utf8')).toBe('{"pid":1}')
    expect(await fs.readdir(dirname(devicesPath))).not.toContain('devices.json.tmp')
  })

  it('does not report success when fsync fails, or silently clear an active root lock', async () => {
    await store.allowOriginalRenewal(hubGid)
    const prior = await fs.readFile(devicesPath, 'utf8')
    const open = vi.mocked(fs.open).getMockImplementation()!
    vi.spyOn(fs, 'open').mockImplementation((async (...args: Parameters<typeof fs.open>) => {
      const handle = await open(...args)
      if (String(args[0]).endsWith('.tmp')) vi.spyOn(handle, 'sync').mockRejectedValue(new Error('synthetic fsync failure'))
      return handle
    }) as typeof fs.open)
    await expect(store.allowOriginalRenewal(hubGid)).rejects.toThrow('synthetic fsync failure')
    expect(await fs.readFile(devicesPath, 'utf8')).toBe(prior)
    let release!: () => void
    let locked!: () => void
    const acquired = new Promise<void>(resolve => { locked = resolve })
    const hold = new Promise<void>(resolve => { release = resolve })
    vi.spyOn(fs, 'open').mockImplementation((async (...args: Parameters<typeof fs.open>) => {
      const handle = await open(...args)
      if (String(args[0]) === `${devicesPath}.lock`) {
        const sync = handle.sync.bind(handle)
        vi.spyOn(handle, 'sync').mockImplementation(async () => { await sync(); locked(); await hold })
      }
      return handle
    }) as typeof fs.open)
    const first = store.allowOriginalRenewal(hubGid)
    await acquired
    try { await expect(store.allowOriginalRenewal(hubGid)).rejects.toThrow(/owner recovery/i) } finally { release() }
    await first
    expect(await fs.readFile(devicesPath, 'utf8')).toBe(prior)
    expect(await fs.readdir(directory)).not.toEqual(expect.arrayContaining([expect.stringMatching(/\.tmp$|\.lock$/)]))
  })
})
