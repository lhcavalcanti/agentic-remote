import Fastify from 'fastify'
import { Aes256Gcm, CipherSuite, DhkemP256HkdfSha256, HkdfSha256 } from '@hpke/core'
import { generateKeyPairSync, randomBytes } from 'node:crypto'
import { mkdir, rm } from 'node:fs/promises'
import { resolve } from 'node:path'
import { expect, it } from 'vitest'
import { PhoneGrantLedger } from './phone-login-ledger.js'
import { phoneDeviceAuthorities, phoneDeviceID } from './phone-login-policy.js'
import { phonePairingProposal, phonePairingProposalDigest } from './phone-enrollment.js'
import { registerPhoneEnrollment } from './phone-enrollment-routes.js'
import type { PhoneLoginIssuer } from './phone-login-issuer.js'
import { registerHubOriginPolicy } from './hub-routes.js'

const origin = 'https://fixture-4318.usw2.devtunnels.ms'
const allowedOrigins = [origin, 'http://localhost', 'http://localhost:4318']
const cases = [
  ...[...allowedOrigins, 'https://localhost', 'https://localhost:4318', 'http://localhost:4319', 'https://localhost:4319']
    .flatMap(browserOrigin => (['finish', 'continue'] as const).map(completionRoute => ({ mode: 'normal' as const, browserOrigin, completionRoute }))),
  ...(['last-moment', 'late', 'proposal-changed', 'epoch-changed', 'declined', 'expired',
    'owner-signed-out', 'check-timed-out'] as const)
    .map(mode => ({ mode, browserOrigin: origin, completionRoute: 'finish' as const })),
]
it.each(cases)('root confirmation $mode ($browserOrigin; $completionRoute): bounded completion and durable no-replay', async ({ mode, browserOrigin, completionRoute }) => {
  const directory = resolve(`.phone-enrollment-routes-test-${randomBytes(8).toString('hex')}`)
  await mkdir(directory, { mode: 0o700 })
  const issuer = generateKeyPairSync('ec', { namedCurve: 'prime256v1' })
  const device = generateKeyPairSync('ec', { namedCurve: 'prime256v1' })
  const point = (key: typeof issuer.publicKey) => {
    const { x, y } = key.export({ format: 'jwk' })
    return Buffer.concat([Buffer.from([4]), Buffer.from(x!, 'base64url'), Buffer.from(y!, 'base64url')]).toString('base64url')
  }
  const issuerKey = point(issuer.publicKey), deviceKey = point(device.publicKey)
  let clock = Date.now()
  const invitation = { version: 2 as const, id: randomBytes(32).toString('base64url'), origin, issuer: issuerKey,
    issued: clock, expires: clock + 300_000 }
  const secret = randomBytes(32).toString('base64url')
  const proposal = phonePairingProposal('agenticremote-pair://invite#' +
    Buffer.from(JSON.stringify({ ...invitation, secret })).toString('base64url'), deviceKey)
  const selected = phoneDeviceAuthorities(JSON.stringify({
    version: 2, origin, username: 'fixture', provider: 'github', issuerPublicKey: issuerKey,
    devices: [{ key: deviceKey, epoch: randomBytes(32).toString('base64url'), renewal: false }],
  }), { origin, username: 'fixture', provider: 'github', issuerPublicKey: issuerKey })[0]
  const ledger = new PhoneGrantLedger(directory)
  let confirmedAt: number | undefined, proposed = 0, minted = 0, checked = 0
  const grantDeadline = Date.now() + 86_400_000
  let extraInvite: typeof invitation | undefined
  const store = {
    readInvite: async (id: string) => id === invitation.id ? invitation : extraInvite!,
    propose: async () => { proposed++ },
    status: async () => mode === 'declined' ? { status: 'declined' as const } : mode === 'expired' ? { status: 'expired' as const } :
      confirmedAt === undefined ? { status: 'pending' as const } : { status: 'paired' as const, confirmedAt,
        proposal: mode === 'proposal-changed' ? 'f'.repeat(64) : phonePairingProposalDigest(proposal),
        epoch: mode === 'epoch-changed' ? 'a'.repeat(43) : selected.epoch },
  }
  const fixture: PhoneLoginIssuer = {
    origin, issuerKey: issuer.privateKey, deviceKey, prepare: () => { throw new Error('legacy forbidden') },
    v2: {
      ledger, device: async id => confirmedAt !== undefined && id === selected.id ? selected : undefined,
      ownerLoginCommand: '/usr/local/bin/devtunnel user login -d', inspect: async () => 'ok',
      prepare: (_authority, _trace, _pending, _renewal, prechecked) => ({
        issue: async current => {
          await prechecked
          expect(await current()).toBe('ok')
          expect((await ledger.snapshot(selected.binding))?.sequence).toBe(1)
          minted++
          await ledger.record(selected.binding, grantDeadline)
          return { token: 'synthetic-connect-grant', expires: grantDeadline }
        },
      }),
    },
  }
  // Read-only enrollment checks run while the operator considers confirmation.
  const failedCheck = mode === 'owner-signed-out' ? 'signed-out' : mode === 'check-timed-out' ? 'timeout' : undefined
  fixture.v2!.precheck = async trace => {
    checked++
    if (!failedCheck) return
    trace('account', 1, failedCheck)
    throw new Error('private-cli-output')
  }
  const suite = new CipherSuite({ kem: new DhkemP256HkdfSha256(), kdf: new HkdfSha256(), aead: new Aes256Gcm() })
  const state = randomBytes(32).toString('base64url')
  const info = (purpose: string) => new TextEncoder().encode(
    `AgenticRemote.phone.v2|${purpose}|${origin}|${phoneDeviceID(deviceKey)}|${phoneDeviceID(issuerKey)}|${state}|${invitation.id}`)
  const sender = await suite.createSenderContext({
    senderKey: await suite.kem.importKey('jwk', device.privateKey.export({ format: 'jwk' }), false),
    recipientPublicKey: await suite.kem.importKey('jwk', issuer.publicKey.export({ format: 'jwk' })),
    info: info('pair-start'),
  })
  const proof = Buffer.concat([Buffer.from(sender.enc), Buffer.from(await sender.seal(new TextEncoder().encode(JSON.stringify({
    sequence: 1, issued: Date.now(), proposal: phonePairingProposalDigest(proposal),
  }))))]).toString('base64url')
  const path = `/api/phone-login/pair/${Buffer.from(JSON.stringify(proposal)).toString('base64url')}/${proof}/start?state=${state}`
  const apps: ReturnType<typeof Fastify>[] = []
  async function start() {
    const app = Fastify()
    apps.push(app)
    registerHubOriginPolicy(app, { origins: new Set(allowedOrigins), allowLoopback: false })
    await registerPhoneEnrollment(app, fixture, store, () => clock)
    expect((await app.inject({ method: 'HEAD', url: path, headers: { host: new URL(origin).host } })).statusCode).toBe(404)
    const page = await app.inject({ url: path, headers: { host: new URL(origin).host } })
    expect(page.statusCode, 'pairing entry must not be missing').toBe(200)
    expect(page.body).toContain('Confirm on your computer')
    expect(page.body).not.toContain(secret)
    const approval = /name="approval" value="([A-Za-z0-9_-]{43})"/.exec(page.body)![1]
    return { app, approval }
  }
  try {
    const { app, approval } = await start()
    expect(await ledger.snapshot(selected.binding)).toBeUndefined()
    const headers = { origin: browserOrigin, host: new URL(origin).host }
    if (!allowedOrigins.includes(browserOrigin)) {
      for (const route of ['prepare', 'finish', 'continue']) {
        const response = await app.inject({ method: 'POST', url: `/api/phone-login/pair/${route}`, headers, payload: { approval } })
        expect(response.statusCode).toBe(403)
        expect(response.json()).toEqual({ error: 'Origin is not allowed' })
      }
      expect(proposed).toBe(0)
      expect(minted).toBe(0)
      expect(await ledger.snapshot(selected.binding)).toBeUndefined()
      return
    }
    expect((await app.inject({ url: path + '&extra=1', headers })).statusCode).toBe(400)
    const substituted = { ...proposal, comparison: 'AAAA-BBBB-CCCC' }
    const forgedPath = `/api/phone-login/pair/${Buffer.from(JSON.stringify(substituted)).toString('base64url')}/${proof}/start?state=${state}`
    expect((await app.inject({ url: forgedPath, headers })).statusCode).toBe(403)
    for (const route of ['prepare', 'finish', 'continue']) {
      for (const rejected of ['https://another.example.com', 'null', 'https://localhost', 'https://localhost:4318']) {
        const response = await app.inject({ method: 'POST', url: `/api/phone-login/pair/${route}`,
          headers: { ...headers, origin: rejected }, payload: { approval } })
        expect(response.statusCode).toBe(403)
        expect(response.json()).toEqual({ error: 'Origin is not allowed' })
      }
      const wrongHost = await app.inject({ method: 'POST', url: `/api/phone-login/pair/${route}`,
        headers: { ...headers, host: 'another.example.com' }, payload: { approval } })
      expect(wrongHost.statusCode).toBe(403)
      expect(wrongHost.json()).toEqual({ error: 'Origin is not allowed' })
      expect((await app.inject({ method: 'POST', url: `/api/phone-login/pair/${route}`, headers,
        payload: { approval: randomBytes(32).toString('base64url') } })).statusCode).toBe(403)
      const missingApproval = await app.inject({ method: 'POST', url: `/api/phone-login/pair/${route}`, headers, payload: {} })
      expect(missingApproval.statusCode).toBeGreaterThanOrEqual(400)
      expect(missingApproval.statusCode).toBeLessThan(500)
    }
    expect(proposed).toBe(0)
    expect(minted).toBe(0)
    expect((await app.inject({ method: 'POST', url: '/api/phone-login/pair/finish', headers, payload: { approval } })).statusCode).toBe(403)
    expect((await app.inject({ method: 'POST', url: '/api/phone-login/pair/prepare', headers, payload: { approval } })).statusCode).toBe(200)
    expect(proposed).toBe(1)
    expect(checked).toBe(1)
    const waiting = await app.inject({ url: `/api/phone-login/pair/status?approval=${approval}`, headers })
    if (mode === 'declined' || mode === 'expired') {
      expect(waiting.json().status).toBe(mode)
      expect(minted).toBe(0)
      const outcome = await app.inject({ method: 'POST', url: '/api/phone-login/pair/continue', headers, payload: { approval } })
      expect(outcome.body).toContain(mode === 'declined' ? 'Declined on your computer' : 'Pairing code expired')
      expect(minted).toBe(0)
      return
    }
    expect(waiting.json().status).toBe('pending')
    expect(minted).toBe(0)
    confirmedAt = mode === 'normal' || failedCheck ? clock : invitation.expires + (mode === 'late' ? 1 : -100)
    if (mode !== 'normal' && !failedCheck) clock = invitation.expires + 500
    if (mode === 'last-moment') {
      extraInvite = { ...invitation, id: randomBytes(32).toString('base64url'), issued: clock, expires: clock + 300_000 }
      const next = phonePairingProposal('agenticremote-pair://invite#' +
        Buffer.from(JSON.stringify({ ...extraInvite, secret })).toString('base64url'), deviceKey)
      const state = randomBytes(32).toString('base64url')
      const sender = await suite.createSenderContext({
        senderKey: await suite.kem.importKey('jwk', device.privateKey.export({ format: 'jwk' }), false),
        recipientPublicKey: await suite.kem.importKey('jwk', issuer.publicKey.export({ format: 'jwk' })),
        info: new TextEncoder().encode(`AgenticRemote.phone.v2|pair-start|${origin}|${phoneDeviceID(deviceKey)}|${phoneDeviceID(issuerKey)}|${state}|${next.id}`),
      })
      const box = Buffer.concat([Buffer.from(sender.enc), Buffer.from(await sender.seal(new TextEncoder().encode(JSON.stringify({
        sequence: 2, issued: clock, proposal: phonePairingProposalDigest(next),
      }))))]).toString('base64url')
      const nextPath = `/api/phone-login/pair/${Buffer.from(JSON.stringify(next)).toString('base64url')}/${box}/start?state=${state}`
      expect((await app.inject({ url: nextPath, headers })).statusCode).toBe(200)
    }
    if (mode === 'late' || mode === 'proposal-changed' || mode === 'epoch-changed') {
      expect((await app.inject({ url: `/api/phone-login/pair/status?approval=${approval}`, headers })).statusCode).toBe(403)
      expect(minted).toBe(0)
      return
    }
    expect((await app.inject({ url: `/api/phone-login/pair/status?approval=${approval}`, headers })).json().status).toBe('paired')
    const result = await app.inject({ method: 'POST', url: `/api/phone-login/pair/${completionRoute}`, headers, payload: { approval } })
    expect(result.statusCode).toBe(302)
    const callback = new URL(result.headers.location!)
    expect(callback.hostname + callback.pathname).toBe(failedCheck ? 'phone/v2-failure' : 'phone/v2-complete')
    const box = Buffer.from(callback.hash.slice(1), 'base64url')
    const receiver = await suite.createRecipientContext({
      recipientKey: await suite.kem.importKey('jwk', device.privateKey.export({ format: 'jwk' }), false),
      senderPublicKey: await suite.kem.importKey('jwk', issuer.publicKey.export({ format: 'jwk' })),
      enc: box.subarray(0, 65), info: info(failedCheck ? 'failure' : 'complete'),
    })
    const received = JSON.parse(Buffer.from(await receiver.open(box.subarray(65))).toString())
    if (failedCheck) {
      // The phone is paired now. It hears what the hub needs, or else only that this try didn't finish.
      expect(received).toMatchObject({ sequence: 1, epoch: selected.epoch, ...(failedCheck === 'signed-out'
        ? { code: 'owner-login', command: '/usr/local/bin/devtunnel user login -d' } : { code: 'sign-in-incomplete', attempted: true }) })
      expect('command' in received).toBe(failedCheck === 'signed-out')
      expect(minted).toBe(0)
      return
    }
    expect(received).toMatchObject({ token: 'synthetic-connect-grant', sequence: 1, epoch: selected.epoch })
    expect(minted).toBe(1)
    expect((await app.inject({ method: 'POST', url: `/api/phone-login/pair/${completionRoute}`, headers, payload: { approval } })).statusCode).toBe(403)
    if (mode === 'last-moment') {
      expect((await app.inject({ url: path, headers })).statusCode).toBe(403)
      expect(minted).toBe(1)
      return
    }
    await app.close()
    const restarted = await start()
    await restarted.app.inject({ method: 'POST', url: '/api/phone-login/pair/prepare', headers, payload: { approval: restarted.approval } })
    await restarted.app.inject({ url: `/api/phone-login/pair/status?approval=${restarted.approval}`, headers })
    const replay = await restarted.app.inject({ method: 'POST', url: '/api/phone-login/pair/finish', headers, payload: { approval: restarted.approval } })
    expect(replay.headers.location).toContain('phone/v2-failure#')
    expect(minted).toBe(1)
    expect((await ledger.snapshot(selected.binding))?.deadline, 'a refused replay must preserve the working grant renewal deadline').toBe(grantDeadline)
  } finally {
    await Promise.all(apps.map(app => app.close()))
    await rm(directory, { recursive: true, force: true })
  }
})
