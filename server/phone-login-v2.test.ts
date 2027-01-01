import { Aes256Gcm, CipherSuite, DhkemP256HkdfSha256, HkdfSha256 } from '@hpke/core'
import { createHash, generateKeyPairSync, randomBytes } from 'node:crypto'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { createInterface } from 'node:readline'
import Fastify from 'fastify'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PhoneGrantLedger } from './phone-login-ledger.js'
import { registerPhoneLoginV2 } from './phone-login-v2.js'
import { registerPhoneLogin } from './phone-login.js'
import { encodePhoneStart } from './phone-login-compact.js'
import type { PhoneLoginIssuer, PhoneLoginTrace } from './phone-login-issuer.js'
import type { PhoneDeviceAuthority } from './phone-login-policy.js'

const suite = new CipherSuite({ kem: new DhkemP256HkdfSha256(), kdf: new HkdfSha256(), aead: new Aes256Gcm() })
const encoder = new TextEncoder()
const origin = 'https://synthetic-4318.usw2.devtunnels.ms'
const base = '/api/phone-login/v2'
const fresh = () => randomBytes(32).toString('base64url')
const hash = (value: string) => createHash('sha256').update(value).digest('hex')
const host = generateKeyPairSync('ec', { namedCurve: 'prime256v1' })
const device = generateKeyPairSync('ec', { namedCurve: 'prime256v1' })
function point(key: typeof host.publicKey) {
  const { x, y } = key.export({ format: 'jwk' })
  return Buffer.concat([Buffer.from([4]), Buffer.from(x!, 'base64url'), Buffer.from(y!, 'base64url')]).toString('base64url')
}
const deviceKey = point(device.publicKey)
const deviceID = hash(deviceKey)
const issuerID = hash(point(host.publicKey))
const info = (purpose: string, state: string, nonce = '') =>
  encoder.encode(`AgenticRemote.phone.v2|${purpose}|${origin}|${deviceID}|${issuerID}|${state}|${nonce}`)
let directory: string
let app: ReturnType<typeof Fastify>
let authority: PhoneDeviceAuthority | undefined
let ledger: PhoneGrantLedger
let minted: number
let clock: number
let failAtMint: boolean
let failure: Parameters<PhoneLoginTrace>
let issuer: PhoneLoginIssuer

async function proof(purpose: string, state: string, nonce: string, body: unknown) {
  const sender = await suite.createSenderContext({
    recipientPublicKey: await suite.kem.importKey('jwk', host.publicKey.export({ format: 'jwk' }), true),
    senderKey: await suite.kem.importKey('jwk', device.privateKey.export({ format: 'jwk' }), false),
    info: info(purpose, state, nonce),
  })
  return Buffer.concat([Buffer.from(sender.enc), Buffer.from(await sender.seal(encoder.encode(JSON.stringify(body))))]).toString('base64url')
}
async function opened(purpose: string, state: string, nonce: string, value: string) {
  const box = Buffer.from(value, 'base64url')
  const recipient = await suite.createRecipientContext({
    recipientKey: await suite.kem.importKey('jwk', device.privateKey.export({ format: 'jwk' }), false),
    senderPublicKey: await suite.kem.importKey('jwk', host.publicKey.export({ format: 'jwk' }), true),
    enc: box.subarray(0, 65), info: info(purpose, state, nonce),
  })
  return JSON.parse(Buffer.from(await recipient.open(box.subarray(65))).toString('utf8'))
}

beforeEach(async () => {
  directory = await mkdtemp(join(tmpdir(), 'phone-v2-'))
  ledger = new PhoneGrantLedger(directory)
  clock = Date.now()
  minted = 0
  failAtMint = false
  failure = ['account', 1, 'mismatch']
  authority = { id: deviceID, key: deviceKey, epoch: fresh(), renewal: true,
    binding: hash('synthetic binding'), revision: hash('root revision') }
  await ledger.record(authority.binding, clock + 86_400_000)
  issuer = {
    origin, deviceKey, issuerKey: host.privateKey, prepare: () => { throw new Error('Never use legacy here') },
    v2: {
      device: async id => id === deviceID ? authority : undefined,
      devices: async () => authority ? [authority] : [],
      ledger,
      inspect: async () => 'owner-login',
      ownerLoginCommand: '/usr/local/bin/devtunnel user login -d',
      prepare: (_device, trace, pending) => ({
        issue: async current => {
          expect(pending()).toBe(true)
          expect(await current()).toBe('ok')
          minted += 1
          if (failAtMint) {
            trace(...failure)
            throw new Error('private CLI output must not reach the client')
          }
          await ledger.record(_device.binding, clock + 86_400_000)
          return { token: 'synthetic.fixture.only', expires: clock + 86_400_000 }
        },
      }),
    },
  }
  app = Fastify()
  await registerPhoneLoginV2(app, issuer, () => clock)
})
afterEach(async () => {
  await app.close()
  await rm(directory, { recursive: true, force: true })
})

async function challenge(state = fresh()) {
  const result = await app.inject(`${base}/challenge?device=${deviceID}&state=${state}`)
  expect(result.statusCode).toBe(200)
  return { state, body: await opened('challenge', state, '', result.json().sealed) }
}

describe('versioned private phone exchange', () => {
  it.runIf(process.env.APPLE_PHONE_CHECKS === '1')('interoperates with native CryptoKit, saves rotation and never retries an uncertain renewal', async () => {
    await app.close()
    const child = spawn('apple/.build/debug/LoginChecks', ['--phone-v2-pipe', origin, point(host.publicKey)],
      { stdio: ['pipe', 'pipe', 'inherit'], timeout: 30_000 })
    const exit = once(child, 'close')
    let enrolled = false
    let renewals = 0
    let browserRounds = 0
    let challengeReads = 0
    try {
      for await (const line of createInterface({ input: child.stdout })) {
        if (!enrolled) {
          const key = line
          expect(key).toMatch(/^B[A-Za-z0-9_-]{86}$/)
          const id = hash(key)
          const selected: PhoneDeviceAuthority = {
            id, key, epoch: fresh(), binding: hash('native fixture binding'), revision: hash('root native revision'), renewal: true,
          }
          await ledger.record(selected.binding, clock + 86_400_000)
          app = Fastify()
          app.get('/api/computers', async () => ({ computers: [] }))
          const nativeIssuer: PhoneLoginIssuer = {
            origin, deviceKey: key, issuerKey: host.privateKey, prepare: () => { throw new Error('Unexpected legacy flow') },
            v2: {
              ledger, device: async candidate => candidate === id ? selected : undefined, devices: async () => [selected],
              inspect: async () => minted >= 2 ? 'owner-login' : 'ok', ownerLoginCommand: '/usr/local/bin/devtunnel user login -d',
              prepare: (_device, trace) => ({ issue: async () => {
                minted += 1
                if (minted === 3) { trace('account', 1, 'mismatch'); throw new Error('Synthetic owner login expired') }
                const expires = clock + (minted === 1 ? 120_000 : 86_400_000)
                await ledger.record(selected.binding, expires)
                return { token: 'synthetic.fixture.only', expires }
              } }),
            },
          }
          const nativeStart = await registerPhoneLoginV2(app, nativeIssuer, () => clock)
          await registerPhoneLogin(app, nativeIssuer, undefined, nativeStart?.start)
          enrolled = true
          continue
        }
        const request = JSON.parse(line) as { url: string; method: string; headers?: Record<string, string>; body?: string }
        const url = new URL(request.url)
        expect(url.origin).toBe(origin)
        if (request.method === 'BROWSER') {
          browserRounds += 1
          const page = await app.inject(url.pathname + url.search)
          expect(page.statusCode).toBe(200)
          const approval = /name="approval" value="([A-Za-z0-9_-]{43})"/.exec(page.body)![1]
          const result = await app.inject({ method: 'POST', url: `${base}/approve`,
            headers: { 'content-type': 'application/x-www-form-urlencoded' }, payload: `approval=${approval}` })
          expect(result.statusCode).toBe(303)
          child.stdin.write(`${result.headers.location}\n`)
        } else {
          expect(request.headers?.['X-Tunnel-Authorization']).toBe('tunnel synthetic.fixture.only')
          expect(request.headers?.Origin).toBe(origin)
          expect(request.headers?.Cookie).toBeUndefined()
          if (url.pathname === `${base}/challenge` && ++challengeReads === 4) {
            child.stdin.write(JSON.stringify({ status: 503, body: 'Synthetic pre-submit outage' }) + '\n')
            continue
          }
          if (url.pathname === `${base}/renew`) renewals += 1
          const result = await app.inject({
            method: request.method as 'GET' | 'POST', url: url.pathname + url.search,
            headers: request.headers, ...(request.body ? { payload: request.body } : {}),
          })
          expect([200, 503], `${request.method} ${url.pathname}: ${result.body}`).toContain(result.statusCode)
          child.stdin.write(JSON.stringify({ status: result.statusCode, body: result.body }) + '\n')
        }
      }
      expect((await exit)[0]).toBe(0)
      expect(browserRounds).toBe(1)
      expect(renewals).toBe(2)
      expect(minted).toBe(3)
    } finally {
      child.stdin.end()
    }
  }, 35_000)

  it('disables maintenance for the original legacy phone without falsely reporting a revoked grant', async () => {
    authority = undefined
    const state = randomBytes(32).toString('base64url')
    expect((await app.inject({ url: `${base}/challenge?device=${deviceID}&state=${state}` })).statusCode).toBe(404)
    expect((await app.inject({ url: `${base}/challenge?device=${'b'.repeat(64)}&state=${state}` })).statusCode).toBe(403)
    expect(minted).toBe(0)
  })

  it('warns about owner sign-in while the current grant still works, without minting', async () => {
    const { state, body } = await challenge()
    const result = await app.inject({ method: 'POST', url: `${base}/status`, payload: {
      device: deviceID, state, proof: await proof('status-proof', state, body.nonce, { nonce: body.nonce }),
    } })
    expect(result.statusCode).toBe(200)
    const status = await opened('status', state, body.nonce, result.json().sealed)
    expect(status).toEqual({ code: 'owner-login', command: '/usr/local/bin/devtunnel user login -d' })
    expect(minted).toBe(0)
  })
  it('never mints on a GET and renews only once with the sealed device proof', async () => {
    const { state, body } = await challenge()
    expect(minted).toBe(0)
    const request = { device: deviceID, state, proof: await proof('renew-proof', state, body.nonce, { nonce: body.nonce }) }
    const result = await app.inject({ method: 'POST', url: `${base}/renew`, payload: request })
    expect(result.statusCode).toBe(200)
    expect(result.body).not.toContain('synthetic.fixture.only')
    expect((await opened('complete', state, body.nonce, result.json().sealed)).token).toBe('synthetic.fixture.only')
    expect(minted).toBe(1)
    expect((await app.inject({ method: 'POST', url: `${base}/renew`, payload: request })).statusCode).toBe(409)
    expect(minted).toBe(1)
  })

  it('consumes the challenge floor before renewal and recovers a lost reply with a fresh sequence', async () => {
    const first = await challenge()
    expect(first.body.sequence).toBe(0)
    const renew = async (attempt: Awaited<ReturnType<typeof challenge>>) => app.inject({
      method: 'POST', url: `${base}/renew`, payload: {
        device: deviceID, state: attempt.state,
        proof: await proof('renew-proof', attempt.state, attempt.body.nonce, { nonce: attempt.body.nonce }),
      },
    })
    expect((await renew(first)).statusCode).toBe(200)
    expect((await ledger.snapshot(authority!.binding))?.sequence).toBe(1)
    const stale = await challenge()
    await ledger.consume(authority!.binding, stale.body.generation, 2)
    expect((await renew(stale)).statusCode).toBe(503)
    expect(minted).toBe(1)
    const freshAttempt = await challenge()
    expect(freshAttempt.body.sequence).toBe(2)
    expect((await renew(freshAttempt)).statusCode).toBe(200)
    expect((await ledger.snapshot(authority!.binding))?.sequence).toBe(3)
    expect(minted).toBe(2)
  })

  it.each([2 ** 48 - 1, Number.MAX_SAFE_INTEGER - 1])('refuses exhausted renewal sequence %s before minting', async limit => {
    const stored = (await ledger.snapshot(authority!.binding))!
    await ledger.consume(authority!.binding, stored.generation, limit)
    const { state, body } = await challenge()
    const result = await app.inject({ method: 'POST', url: `${base}/renew`, payload: {
      device: deviceID, state, proof: await proof('renew-proof', state, body.nonce, { nonce: body.nonce }),
    } })
    expect(result.statusCode).toBe(503)
    expect(minted).toBe(0)
  })

  it.each(['permission', 'expiry', 'device'] as const)('refuses %s changes before a renewal mint', async change => {
    const { state, body } = await challenge()
    if (change === 'permission') authority = { ...authority!, renewal: false }
    if (change === 'expiry') clock += 86_400_001
    if (change === 'device') authority = undefined
    const result = await app.inject({ method: 'POST', url: `${base}/renew`, payload: {
      device: deviceID, state, proof: await proof('renew-proof', state, body.nonce, { nonce: body.nonce }),
    } })
    expect(result.statusCode).not.toBe(200)
    expect(minted).toBe(0)
  })

  it('delivers an authenticated fixed owner-login diagnostic, never subprocess output or a second grant', async () => {
    const { state, body } = await challenge()
    failAtMint = true
    const result = await app.inject({ method: 'POST', url: `${base}/renew`, payload: {
      device: deviceID, state, proof: await proof('renew-proof', state, body.nonce, { nonce: body.nonce }),
    } })
    expect(result.statusCode).toBe(503)
    expect(result.body).not.toContain('private CLI')
    expect((await opened('failure', state, body.nonce, result.json().sealed)).code).toBe('owner-login')
    expect(minted).toBe(1)
  })

  it.each([
    [['recheck-account', 1, 'signed-out'], 'owner-login'],
    [['account', 1, 'timeout'], 'unavailable'],
    [['tunnel', 1, 'mismatch'], 'tunnel-policy'],
    [['tunnel', 1, 'exit'], 'unavailable'],
  ] as const)('names what the owner must do only as far as it is known (%j)', async (failed, code) => {
    failure = [...failed]
    failAtMint = true
    const { state, body } = await challenge()
    const result = await app.inject({ method: 'POST', url: `${base}/renew`, payload: {
      device: deviceID, state, proof: await proof('renew-proof', state, body.nonce, { nonce: body.nonce }),
    } })
    const problem = await opened('failure', state, body.nonce, result.json().sealed)
    expect(problem.code).toBe(code)
    expect(problem.command).toBe(code === 'owner-login' ? '/usr/local/bin/devtunnel user login -d' : undefined)
  })

  it('authenticates a deterministic expiry refusal as not attempted, without minting', async () => {
    const { state, body } = await challenge()
    clock += 60_001
    const result = await app.inject({ method: 'POST', url: `${base}/renew`, payload: {
      device: deviceID, state, proof: await proof('renew-proof', state, body.nonce, { nonce: body.nonce }),
    } })
    expect(result.statusCode).toBe(503)
    expect(await opened('failure', state, body.nonce, result.json().sealed))
      .toEqual({ code: 'sign-in-needed', attempted: false })
    expect(minted).toBe(0)
  })

  it('does not let one phone reserve the entire shared attempt pool', async () => {
    for (let index = 0; index < 4; index++) await challenge()
    const extra = await app.inject(`${base}/challenge?device=${deviceID}&state=${fresh()}`)
    expect(extra.statusCode).toBe(429)
    expect(minted).toBe(0)
  })

  it('dispatches a compact start through the single legacy entry and consumes only on POST', async () => {
    await app.close()
    app = Fastify()
    const shortened = await registerPhoneLoginV2(app, issuer, () => clock)
    await registerPhoneLogin(app, issuer, undefined, shortened?.start)
    const stored = (await ledger.snapshot(authority!.binding))!
    const state = encodePhoneStart({
      origin, device: deviceKey, issuer: point(host.publicKey), epoch: authority!.epoch, generation: stored.generation,
    }, device.privateKey, 1, Math.floor(clock / 1000))
    const result = await app.inject(`/api/phone-login/start?state=${state}`)
    expect(result.statusCode).toBe(200)
    expect(result.body).toContain('requestSubmit')
    expect(result.headers['referrer-policy']).toBe('same-origin')
    expect((await ledger.snapshot(authority!.binding))?.sequence).toBe(0)
    expect(minted).toBe(0)
    const approval = /name="approval" value="([A-Za-z0-9_-]{43})"/.exec(result.body)![1]
    const approved = await app.inject({ method: 'POST', url: `${base}/approve`,
      headers: { 'content-type': 'application/x-www-form-urlencoded' }, payload: `approval=${approval}` })
    expect(approved.statusCode).toBe(303)
    const grant = await opened('complete', state, '', String(approved.headers.location).split('#')[1])
    expect(grant).toMatchObject({ token: 'synthetic.fixture.only', generation: stored.generation, epoch: authority!.epoch, sequence: 1 })
    expect((await ledger.snapshot(authority!.binding))?.sequence).toBe(1)
    expect(minted).toBe(1)
    const replay = await app.inject(`/api/phone-login/start?state=${state}`)
    expect(replay.statusCode).toBe(303)
    expect(await opened('failure', state, '', String(replay.headers.location).split('#')[1]))
      .toMatchObject({ code: 'sign-in-incomplete', attempted: true, generation: stored.generation, epoch: authority!.epoch, sequence: 1 })
    expect(minted).toBe(1)
  })

  it('keeps a claimed compact request ambiguous during fsync even if the clock check fails', async () => {
    await app.close()
    app = Fastify()
    const shortened = await registerPhoneLoginV2(app, issuer, () => clock)
    await registerPhoneLogin(app, issuer, undefined, shortened?.start)
    const stored = (await ledger.snapshot(authority!.binding))!
    const state = encodePhoneStart({
      origin, device: deviceKey, issuer: point(host.publicKey), epoch: authority!.epoch, generation: stored.generation,
    }, device.privateKey, 1, Math.floor(clock / 1000))
    const page = await app.inject(`/api/phone-login/start?state=${state}`)
    const approval = /name="approval" value="([A-Za-z0-9_-]{43})"/.exec(page.body)![1]
    let release!: () => void
    let arrived!: () => void
    const waiting = new Promise<void>(resolve => { release = resolve })
    const started = new Promise<void>(resolve => { arrived = resolve })
    const consume = ledger.consume.bind(ledger)
    vi.spyOn(ledger, 'consume').mockImplementation(async (...args) => {
      arrived()
      await waiting
      return consume(...args)
    })
    const originalClock = clock
    const pending = app.inject({ method: 'POST', url: `${base}/approve`,
      headers: { 'content-type': 'application/x-www-form-urlencoded' }, payload: `approval=${approval}` })
    try {
      await started
      clock += 125_000
      const duplicate = await app.inject(`/api/phone-login/start?state=${state}`)
      expect(duplicate.statusCode).toBe(303)
      expect(await opened('failure', state, '', String(duplicate.headers.location).split('#')[1]))
        .toMatchObject({ code: 'sign-in-incomplete', attempted: true, sequence: 0 })
      expect(minted).toBe(0)
    } finally {
      clock = originalClock
      release()
      expect((await pending).statusCode).toBe(303)
    }
    expect(minted).toBe(1)
  })

  it('bootstraps a root-enrolled nonlegacy phone with a sealed same-state challenge', async () => {
    await app.close()
    app = Fastify()
    issuer.deviceKey = point(generateKeyPairSync('ec', { namedCurve: 'prime256v1' }).publicKey)
    const shortened = await registerPhoneLoginV2(app, issuer, () => clock)
    await registerPhoneLogin(app, issuer, undefined, shortened?.start)
    await rm(join(directory, `${authority!.binding}.json`))
    const state = encodePhoneStart({
      origin, device: deviceKey, issuer: point(host.publicKey), epoch: authority!.epoch, generation: fresh(),
    }, device.privateKey, 1, Math.floor(clock / 1000))
    const result = await app.inject(`/api/phone-login/start?state=${state}`)
    expect(result.statusCode).toBe(302)
    expect(result.headers.location).toMatch(/^agenticremote-login:\/\/phone\/v2-challenge#/)
    const value = await opened('challenge', state, '', String(result.headers.location).split('#')[1])
    expect(value).toMatchObject({ generation: null, sequence: 0, epoch: authority!.epoch })
    expect(await ledger.snapshot(authority!.binding)).toBeUndefined()
    const confirmed = await app.inject({ url: `${base}/confirm?device=${deviceID}&state=${state}`,
      headers: { 'x-agentic-phone-proof': await proof('confirm-proof', state, value.nonce, { nonce: value.nonce }) } })
    expect(confirmed.statusCode).toBe(200)
    expect(minted).toBe(0)
    const approval = /name="approval" value="([A-Za-z0-9_-]{43})"/.exec(confirmed.body)![1]
    const approved = await app.inject({ method: 'POST', url: `${base}/approve`,
      headers: { 'content-type': 'application/x-www-form-urlencoded' }, payload: `approval=${approval}` })
    expect(approved.statusCode).toBe(303)
    expect((await opened('complete', state, value.nonce, String(approved.headers.location).split('#')[1])).generation).toMatch(/^[A-Za-z0-9_-]{43}$/)
    expect(minted).toBe(1)
  })

  it('uses one browser round with a progress page, consuming durable sequence on POST only', async () => {
    const state = fresh()
    const before = (await ledger.snapshot(authority!.binding))!
    const box = await proof('browser-proof', state, '', {
      generation: before.generation, sequence: 1, issued: clock, expires: clock + 120_000, request: fresh(),
    })
    const result = await app.inject(`${base}/browser?device=${deviceID}&state=${state}&request=${box}`)
    expect(result.statusCode).toBe(200)
    expect(result.body).toContain('requestSubmit')
    expect(result.body).toContain('Connecting')
    expect(result.headers['referrer-policy']).toBe('same-origin')
    expect((await ledger.snapshot(authority!.binding))?.sequence).toBe(0)
    expect(minted).toBe(0)
    const approval = /name="approval" value="([A-Za-z0-9_-]{43})"/.exec(result.body)![1]
    const approved = await app.inject({ method: 'POST', url: `${base}/approve`,
      headers: { 'content-type': 'application/x-www-form-urlencoded' }, payload: `approval=${approval}` })
    expect(approved.statusCode).toBe(303)
    const location = String(approved.headers.location)
    expect(location).not.toContain('synthetic.fixture.only')
    expect((await opened('complete', state, '', location.split('#')[1])).token).toBe('synthetic.fixture.only')
    expect((await ledger.snapshot(authority!.binding))?.sequence).toBe(1)
    expect(minted).toBe(1)
    const replay = await app.inject(`${base}/browser?device=${deviceID}&state=${fresh()}&request=${box}`)
    expect(replay.statusCode).not.toBe(200)
    expect(minted).toBe(1)
  })

  it('returns a sealed clock fallback only for an unspent sequence before any mint', async () => {
    const state = fresh()
    const before = (await ledger.snapshot(authority!.binding))!
    await ledger.consume(authority!.binding, before.generation, 6)
    const box = await proof('browser-proof', state, '', {
      generation: before.generation, sequence: 7, issued: clock + 600_000, expires: clock + 720_000, request: fresh(),
    })
    const result = await app.inject(`${base}/browser?device=${deviceID}&state=${state}&request=${box}`)
    expect(result.statusCode).toBe(302)
    const fallback = await opened('fallback', state, '', String(result.headers.location).split('#')[1])
    expect(fallback).toMatchObject({ code: 'legacy', sequence: 6, generation: before.generation })
    expect(minted).toBe(0)
  })
})
