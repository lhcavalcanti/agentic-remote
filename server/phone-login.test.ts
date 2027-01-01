import Fastify from 'fastify'
import { createHash, generateKeyPairSync, randomBytes, type KeyObject } from 'node:crypto'
import { request } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Aes256Gcm, CipherSuite, DhkemP256HkdfSha256, HkdfSha256 } from '@hpke/core'
import { registerPhoneLogin, tracePhoneLoginApprovals } from './phone-login.js'
import type { PhoneLoginLiveness, PhoneLoginTrace, PhoneLoginV2Issuer } from './phone-login-issuer.js'

const origin = 'https://example-4317.usw2.devtunnels.ms'
const suite = new CipherSuite({ kem: new DhkemP256HkdfSha256(), kdf: new HkdfSha256(), aead: new Aes256Gcm() })
const point = (key: KeyObject) => {
  const { x, y } = key.export({ format: 'jwk' })
  return Buffer.concat([Buffer.of(4), Buffer.from(x!, 'base64url'), Buffer.from(y!, 'base64url')])
}
const keyPair = () => generateKeyPairSync('ec', { namedCurve: 'prime256v1' })
let server: ReturnType<typeof Fastify>
afterEach(async () => { await server.close() })

async function fixture(lines?: string[], ownerLoginCommand = '/usr/local/bin/devtunnel user login -d') {
  server = Fastify({
    logger: lines ? { level: 'info', stream: { write: (line: string) => lines.push(line) } } : false,
  })
  let now = 1_000_000
  const issuer = keyPair()
  const device = keyPair()
  const issue = vi.fn(async (_current: () => Promise<PhoneLoginLiveness> | PhoneLoginLiveness,
    _trace: PhoneLoginTrace) => 'synthetic.fixture.only')
  const prepare = vi.fn((trace: PhoneLoginTrace, _pending: () => boolean) => ({ issue: (current: () => Promise<PhoneLoginLiveness> | PhoneLoginLiveness) => issue(current, trace) }))
  // As the hub does, ahead of its origin policy.
  tracePhoneLoginApprovals(server)
  await registerPhoneLogin(server, {
    origin, issuerKey: issuer.privateKey, deviceKey: point(device.publicKey).toString('base64url'), prepare,
    v2: { ownerLoginCommand } as PhoneLoginV2Issuer,
  }, () => now)
  let state = randomBytes(32).toString('base64url')
  const start = () => server.inject({ url: `/api/phone-login/start?state=${state}` })
  const confirm = (proof: string, headers = {}) => server.inject({
    url: `/api/phone-login/confirm?state=${state}`, headers: { 'x-agentic-phone-proof': proof, ...headers },
  })
  const approve = (approval: string) => server.inject({
    method: 'POST', url: '/api/phone-login/approve',
    headers: { 'content-type': 'application/x-www-form-urlencoded' }, payload: `approval=${approval}`,
  })
  const info = (purpose: string, nonce = '') =>
    Buffer.from(`AgenticRemote.phone.v1|${purpose}|${origin}|${state}|${nonce}`)
  const senderPublicKey = await suite.kem.importKey('raw', Uint8Array.from(point(issuer.publicKey)).buffer)
  const recipientKey = await suite.kem.importKey('jwk', device.privateKey.export({ format: 'jwk' }), false)
  async function open(location: string, purpose: string, nonce = '') {
    const prefix = `agenticremote-login://phone/${purpose}#`
    expect(location.startsWith(prefix)).toBe(true)
    const box = Buffer.from(location.slice(prefix.length), 'base64url')
    const context = await suite.createRecipientContext({
      recipientKey, senderPublicKey, enc: box.subarray(0, 65), info: info(purpose, nonce),
    })
    return Buffer.from(await context.open(box.subarray(65))).toString()
  }
  const challenge = async () => {
    const result = await start()
    expect(result.statusCode).toBe(302)
    expect(result.headers['cache-control']).toContain('no-store')
    return open(String(result.headers.location), 'challenge')
  }
  async function proof(nonce: string, key = recipientKey) {
    const context = await suite.createSenderContext({
      senderKey: key, recipientPublicKey: senderPublicKey, info: info('proof', nonce),
    })
    return Buffer.concat([Buffer.from(context.enc), Buffer.from(await context.seal(Buffer.from('connect')))]).toString('base64url')
  }
  async function consent(envelope: string, headers = {}) {
    const page = await confirm(envelope, headers)
    expect(page.statusCode).toBe(200)
    expect(page.headers['content-security-policy']).toContain("frame-ancestors 'none'")
    expect(page.body).not.toContain(envelope)
    expect(page.body).toContain(origin)
    return /name="approval" value="([A-Za-z0-9_-]{43})"/.exec(page.body)![1]!
  }
  return { start, confirm, approve, challenge, proof, consent, open, issue, prepare,
    get state() { return state },
    // Begins another attempt from the same paired phone.
    restart: () => { state = randomBytes(32).toString('base64url') },
    expire: () => { now += 121_000 } }
}

describe('paired phone login', () => {
  function approvalEvents(lines: string[]) {
    return lines.map(line => JSON.parse(line)).filter(entry => entry.event === 'phone-login.approval')
  }

  async function abandonStarts(count: number) {
    for (let index = 0; index < count; index += 1) {
      const state = randomBytes(32).toString('base64url')
      expect((await server.inject({ url: `/api/phone-login/start?state=${state}` })).statusCode).toBe(302)
    }
  }

  it('admits the paired phone after abandoned starts reached capacity', async () => {
    const f = await fixture()
    await abandonStarts(32)
    const approval = await f.consent(await f.proof(await f.challenge()))
    expect(f.issue).not.toHaveBeenCalled()
    expect((await f.approve(approval)).statusCode).toBe(303)
    expect(f.issue).toHaveBeenCalledOnce()
  })

  it('keeps a device-confirmed approval while abandoned starts rotate', async () => {
    const f = await fixture()
    const approval = await f.consent(await f.proof(await f.challenge()))
    await abandonStarts(40)
    expect((await f.approve(approval)).statusCode).toBe(303)
    expect(f.issue).toHaveBeenCalledOnce()
  })

  it('does not issue on GET, consumes approval once and returns only a device-bound encrypted result', async () => {
    const f = await fixture()
    const nonce = await f.challenge()
    const proof = await f.proof(nonce)
    const approval = await f.consent(proof)
    expect(f.issue).not.toHaveBeenCalled()
    expect((await f.confirm(proof)).statusCode).toBeGreaterThanOrEqual(400)
    const replies = await Promise.all([f.approve(approval), f.approve(approval)])
    expect(replies.filter(r => r.statusCode === 303)).toHaveLength(1)
    expect(f.issue).toHaveBeenCalledOnce()
    const result = replies.find(r => r.statusCode === 303)!
    expect(result.payload + JSON.stringify(result.headers)).not.toContain('synthetic.fixture.only')
    expect(await f.open(String(result.headers.location), 'complete', nonce)).toBe('synthetic.fixture.only')
    await expect(f.open(String(result.headers.location), 'complete', 'other')).rejects.toThrow()
  })

  it('records approval progress without exposing login data', async () => {
    const lines: string[] = []
    const f = await fixture(lines)
    const proof = await f.proof(await f.challenge())
    const approval = await f.consent(proof)
    const result = await f.approve(approval)
    expect(result.statusCode).toBe(303)
    expect(approvalEvents(lines)).toMatchObject([
      { stage: 'received' },
      { stage: 'issuer-started' },
      { stage: 'response', status: 303 },
    ])
    const log = lines.join('')
    for (const secret of [f.state, proof, approval, 'synthetic.fixture.only', 'agenticremote-login:']) {
      expect(log).not.toContain(secret)
    }
  })

  it('keeps a refused approval request out of the log', async () => {
    const lines: string[] = []
    await fixture(lines)
    const refused = await server.inject({
      method: 'POST', url: '/api/phone-login/approve?trace=synthetic-query-secret',
      headers: { 'content-type': 'application/x-www-form-urlencoded' }, payload: 'approval=synthetic-body-secret',
    })
    expect(refused.statusCode).toBe(400)
    expect(approvalEvents(lines)).toMatchObject([{ stage: 'received' }, { stage: 'response', status: 400 }])
    const log = lines.join('')
    expect(log).not.toContain('synthetic-query-secret')
    expect(log).not.toContain('synthetic-body-secret')
  })

  it('reports a grant that cannot be sealed as a callback failure', async () => {
    const lines: string[] = []
    const f = await fixture(lines)
    const approval = await f.consent(await f.proof(await f.challenge()))
    f.issue.mockImplementationOnce(async () => Symbol('unsealable') as unknown as string)
    expect((await f.approve(approval)).statusCode).toBe(503)
    expect(approvalEvents(lines)).toMatchObject([
      { stage: 'received' },
      { stage: 'issuer-started' },
      { stage: 'failed', phase: 'callback' },
      { stage: 'response', status: 503 },
    ])
  })

  it('rejects arbitrary targets, unenrolled devices, missing proof and stale attempts before issuance', async () => {
    const f = await fixture()
    const bad = await server.inject({ url: `/api/phone-login/start?state=${f.state}&redirect=elsewhere` })
    expect(bad.statusCode).toBeGreaterThanOrEqual(400)
    const nonce = await f.challenge()
    const other = await suite.kem.generateKeyPair()
    expect((await f.confirm(await f.proof(nonce, other.privateKey))).statusCode).toBeGreaterThanOrEqual(400)
    expect((await f.confirm('')).statusCode).toBeGreaterThanOrEqual(400)
    expect((await f.approve(f.state)).statusCode).toBeGreaterThanOrEqual(400)
    f.expire()
    expect((await f.confirm(await f.proof(nonce))).statusCode).toBeGreaterThanOrEqual(400)
    expect(f.issue).not.toHaveBeenCalled()
  })

  it('expires a confirmed page without issuing and never exposes issuer errors or retries', async () => {
    const lines: string[] = []
    const f = await fixture(lines)
    const approval = await f.consent(await f.proof(await f.challenge()))
    f.expire()
    expect((await f.approve(approval)).statusCode).toBeGreaterThanOrEqual(400)
    expect(f.issue).not.toHaveBeenCalled()
    const fresh = await f.consent(await f.proof(await f.challenge()))
    f.issue.mockRejectedValueOnce(new Error('private-issuer-error'))
    const failed = await f.approve(fresh)
    expect(failed.statusCode).toBeGreaterThanOrEqual(400)
    expect(failed.payload).not.toContain('private-issuer-error')
    expect(approvalEvents(lines)).toMatchObject([
      { stage: 'received' },
      { stage: 'response', status: 409 },
      { stage: 'received' },
      { stage: 'issuer-started' },
      { stage: 'failed', phase: 'issuer' },
      { stage: 'response', status: 503 },
    ])
    expect(lines.join('')).not.toContain('private-issuer-error')
    expect((await f.approve(fresh)).statusCode).toBeGreaterThanOrEqual(400)
    expect(f.issue).toHaveBeenCalledOnce()
  })

  describe('when the hub cannot finish an approved sign-in', () => {
    const fails = (...failure: Parameters<PhoneLoginTrace>) =>
      async (_current: unknown, trace: PhoneLoginTrace): Promise<string> => {
        trace(...failure)
        throw new Error('private-cli-output')
      }

    it('tells the owner what to run, and the phone that it is still paired', async () => {
      const f = await fixture(undefined, "'/opt/dev <tools>/devtunnel' user login -d")
      const approval = await f.consent(await f.proof(await f.challenge()))
      f.issue.mockImplementationOnce(fails('account', 1, 'signed-out'))
      const failed = await f.approve(approval)
      expect(failed.statusCode).toBe(503)
      expect(failed.headers['content-type']).toContain('text/html')
      expect(failed.body).toContain('needs its owner to sign in')
      expect(failed.body).toContain("<code>'/opt/dev &lt;tools&gt;/devtunnel' user login -d</code>")
      expect(failed.body).toContain('still paired')
      // Safari has its own sign-in, so this page doesn't lead there: the app does.
      // Some versions of the app keep it under More options.
      expect(failed.body).toContain('Open web in the app')
      expect(failed.body).toContain('More options')
      expect(failed.body).not.toMatch(/<a |<form|<script|private-cli-output/)
    })

    it('does not send anyone to sign in when it only could not check', async () => {
      const f = await fixture()
      const approval = await f.consent(await f.proof(await f.challenge()))
      f.issue.mockImplementationOnce(fails('account', 6000, 'timeout'))
      const failed = await f.approve(approval)
      expect(failed.statusCode).toBe(503)
      expect(failed.body).not.toContain('user login')
      expect(failed.body).toContain('still paired')
      expect(failed.body).toContain('Open web in the app')
    })

    it('only asks for a new sign-in when this one ran out of time', async () => {
      const f = await fixture()
      const approval = await f.consent(await f.proof(await f.challenge()))
      f.issue.mockImplementationOnce(fails('account', 1, 'deadline'))
      const failed = await f.approve(approval)
      expect(failed.statusCode).toBe(503)
      expect(failed.body).toContain('Start a new one in the app')
      expect(failed.body).toContain('still paired')
      expect(failed.body).not.toContain('Open web')
    })

    it('gives an app that can read it the sealed reason, once', async () => {
      const f = await fixture()
      const nonce = await f.challenge()
      const approval = await f.consent(await f.proof(nonce), { 'x-agentic-phone-failure': '1' })
      f.issue.mockImplementationOnce(fails('recheck-account', 1, 'signed-out'))
      const failed = await f.approve(approval)
      expect(failed.statusCode).toBe(303)
      const location = String(failed.headers.location)
      expect(JSON.parse(await f.open(location, 'failure', nonce))).toEqual({
        code: 'owner-login', command: '/usr/local/bin/devtunnel user login -d',
      })
      expect(location).not.toContain('owner-login')
      expect((await f.approve(approval)).statusCode).toBe(403)
      expect(f.issue).toHaveBeenCalledOnce()
    })
  })

  it('starts the read-only pre-checks once the device proof verifies, and issues once per approval', async () => {
    const f = await fixture()
    const nonce = await f.challenge()
    const other = await suite.kem.generateKeyPair()
    expect((await f.confirm(await f.proof(nonce, other.privateKey))).statusCode).toBe(403)
    expect(f.prepare).not.toHaveBeenCalled()
    const approval = await f.consent(await f.proof(nonce))
    expect(f.prepare).toHaveBeenCalledOnce()
    expect(f.issue).not.toHaveBeenCalled()
    const replies = await Promise.all([f.approve(approval), f.approve(approval)])
    expect(replies.map(r => r.statusCode).sort()).toEqual([303, 403])
    expect((await f.approve(approval)).statusCode).toBe(403)
    expect(f.prepare).toHaveBeenCalledOnce()
    expect(f.issue).toHaveBeenCalledOnce()
  })

  it('lets pre-checks run only while their attempt can still be approved', async () => {
    const f = await fixture()
    const approval = await f.consent(await f.proof(await f.challenge()))
    const pending = f.prepare.mock.calls[0]![1]
    expect(pending()).toBe(true)
    f.issue.mockImplementationOnce(async () => {
      expect(pending()).toBe(true)
      return 'synthetic.fixture.only'
    })
    expect((await f.approve(approval)).statusCode).toBe(303)
    const late = await fixture()
    await late.consent(await late.proof(await late.challenge()))
    const stale = late.prepare.mock.calls[0]![1]
    late.expire()
    expect(stale()).toBe(false)
  })

  it('tells the issuer when the approval deadline has passed', async () => {
    const f = await fixture()
    const approval = await f.consent(await f.proof(await f.challenge()))
    const seen: PhoneLoginLiveness[] = []
    f.issue.mockImplementationOnce(async (current) => {
      seen.push(await current())
      f.expire()
      seen.push(await current())
      throw new Error('stale')
    })
    expect((await f.approve(approval)).statusCode).toBe(503)
    expect(seen).toEqual(['ok', 'deadline'])
  })

  it('logs issuer steps with fixed names and outcomes, and fails with the first failing step', async () => {
    const lines: string[] = []
    const f = await fixture(lines)
    const proof = await f.proof(await f.challenge())
    const approval = await f.consent(proof)
    f.issue.mockImplementationOnce(async (_current, trace) => {
      trace('cli', 12.4, 'ok')
      trace('account', 1400.6, 'exit')
      trace('precheck-wait', 3, 'exit')
      trace('private-step' as never, 1, 'private-outcome' as never)
      throw new Error('private-cli-output')
    })
    expect((await f.approve(approval)).statusCode).toBe(503)
    expect(approvalEvents(lines)).toEqual([
      expect.objectContaining({ stage: 'received' }),
      expect.objectContaining({ stage: 'issuer-started' }),
      expect.objectContaining({ stage: 'issuer-step', step: 'cli', ms: 12, outcome: 'ok' }),
      expect.objectContaining({ stage: 'issuer-step', step: 'account', ms: 1401, outcome: 'exit' }),
      expect.objectContaining({ stage: 'issuer-step', step: 'precheck-wait', ms: 3, outcome: 'exit' }),
      expect.objectContaining({ stage: 'issuer-step', step: 'unknown', ms: 1, outcome: 'internal' }),
      expect.objectContaining({ stage: 'failed', phase: 'issuer', step: 'account', category: 'exit' }),
      expect.objectContaining({ stage: 'response', status: 503 }),
    ])
    const log = lines.join('')
    for (const secret of [f.state, proof, approval, 'private-step', 'private-outcome', 'private-cli-output']) {
      expect(log).not.toContain(secret)
    }
  })

  it('traces a first connection closed during issuance, refuses the resubmission and keeps secrets out', async () => {
    const lines: string[] = []
    const f = await fixture(lines)
    const proof = await f.proof(await f.challenge())
    const approval = await f.consent(proof)
    // A slow issuer that checks liveness between steps, as the real one does.
    f.issue.mockImplementationOnce(async (current, trace) => {
      const started = performance.now()
      for (;;) {
        const live = await current()
        if (live !== 'ok') {
          trace('liveness', performance.now() - started, live)
          throw new Error('stale')
        }
        await new Promise(resolve => setTimeout(resolve, 10))
      }
    })
    await server.listen({ port: 0, host: '127.0.0.1' })
    const { port } = server.server.address() as AddressInfo
    const first = request({
      host: '127.0.0.1', port, method: 'POST', path: '/api/phone-login/approve',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
    })
    const firstOutcome = new Promise<string>(resolve => {
      first.on('response', response => resolve(`status ${response.statusCode}`))
      first.on('error', () => resolve('closed'))
    })
    first.end(`approval=${approval}`)
    await vi.waitFor(() => expect(approvalEvents(lines).map(e => e.stage)).toContain('issuer-started'))
    first.destroy()
    expect(await firstOutcome).toBe('closed')
    expect((await f.approve(approval)).statusCode).toBe(403)
    await vi.waitFor(() => expect(approvalEvents(lines).map(e => e.stage)).toContain('failed'))
    const events = approvalEvents(lines)
    const closed = events.find(e => e.stage === 'connection-closed')
    expect(closed).toEqual(expect.objectContaining({ responded: false, ms: expect.any(Number) }))
    expect(events.indexOf(closed)).toBeLessThan(events.findIndex(e => e.stage === 'failed'))
    expect(events.find(e => e.stage === 'failed'))
      .toEqual(expect.objectContaining({ phase: 'issuer', step: 'liveness', category: 'closed' }))
    expect(events.filter(e => e.stage === 'response')).toEqual([expect.objectContaining({ status: 403 })])
    expect(f.issue).toHaveBeenCalledOnce()
    const log = lines.join('')
    for (const secret of [f.state, proof, approval, 'synthetic.fixture.only', 'agenticremote-login:']) {
      expect(log).not.toContain(secret)
    }
  })

  it("tags each attempt's lines with a random log-only id that never reaches the client", async () => {
    const lines: string[] = []
    const f = await fixture(lines)
    const firstPage = await f.confirm(await f.proof(await f.challenge()))
    f.restart()
    const secondPage = await f.confirm(await f.proof(await f.challenge()))
    const approval = (page: { body: string }) => /name="approval" value="([A-Za-z0-9_-]{43})"/.exec(page.body)![1]!
    const [first, second] = f.prepare.mock.calls.map(call => call[0])
    // Pre-checks of two overlapping attempts interleave in the log.
    first!('cli', 1, 'ok')
    second!('cli', 2, 'ok')
    first!('account', 3, 'exit')
    second!('account', 4, 'ok')
    const results = [await f.approve(approval(secondPage)), await f.approve(approval(firstPage))]
    expect(results.map(result => result.statusCode)).toEqual([303, 303])
    const events = approvalEvents(lines)
    const steps = events.filter(entry => entry.stage === 'issuer-step')
    const [a, b] = [steps[0].attempt, steps[1].attempt]
    expect(a).toMatch(/^[0-9a-f]{16}$/)
    expect(b).toMatch(/^[0-9a-f]{16}$/)
    expect(a).not.toBe(b)
    expect(steps.map(entry => [entry.step, entry.attempt])).toEqual([['cli', a], ['cli', b], ['account', a], ['account', b]])
    expect(events.filter(entry => entry.stage !== 'issuer-step').map(entry => [entry.stage, entry.attempt])).toEqual([
      ['received', undefined], ['issuer-started', b], ['response', b],
      ['received', undefined], ['issuer-started', a], ['response', a],
    ])
    for (const sent of [firstPage, secondPage, ...results]) {
      expect(sent.body + JSON.stringify(sent.headers)).not.toMatch(new RegExp(`${a}|${b}`))
    }
  })

  it('logs a fixed refusal for an approval it does not hold, which the origin policy never logs', async () => {
    const lines: string[] = []
    const f = await fixture(lines)
    const approval = await f.consent(await f.proof(await f.challenge()))
    expect((await f.approve(approval)).statusCode).toBe(303)
    expect((await f.approve(approval)).statusCode).toBe(403)
    expect(approvalEvents(lines).slice(-3)).toEqual([
      expect.objectContaining({ stage: 'received' }),
      expect.objectContaining({ stage: 'refused', reason: 'unknown-approval' }),
      expect.objectContaining({ stage: 'response', status: 403 }),
    ])
    expect(approvalEvents(lines).at(-1)).not.toHaveProperty('attempt')
  })

  it('traces a connection closed before its approval body arrived', async () => {
    const lines: string[] = []
    const f = await fixture(lines)
    await f.consent(await f.proof(await f.challenge()))
    await server.listen({ port: 0, host: '127.0.0.1' })
    const { port } = server.server.address() as AddressInfo
    const partial = request({
      host: '127.0.0.1', port, method: 'POST', path: '/api/phone-login/approve',
      headers: { 'content-type': 'application/x-www-form-urlencoded', 'content-length': '52' },
    })
    partial.on('error', () => {})
    partial.write('approval=')
    await vi.waitFor(() => expect(approvalEvents(lines).map(e => e.stage)).toContain('received'))
    partial.destroy()
    await vi.waitFor(() => expect(approvalEvents(lines).map(e => e.stage)).toContain('connection-closed'))
    expect(approvalEvents(lines)).toEqual([
      expect.objectContaining({ stage: 'received' }),
      expect.objectContaining({ stage: 'connection-closed', responded: false, ms: expect.any(Number) }),
    ])
    expect(f.issue).not.toHaveBeenCalled()
  })

  it('allows only the served Continue script by hash, and keeps a plain form that works without it', async () => {
    const f = await fixture()
    const page = await f.confirm(await f.proof(await f.challenge()))
    expect(page.statusCode).toBe(200)
    const policy = String(page.headers['content-security-policy'])
    const scripts = [...page.body.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(match => match[1]!)
    expect(scripts).toHaveLength(1)
    const hash = createHash('sha256').update(scripts[0]!).digest('base64')
    expect(policy).toContain(`script-src 'sha256-${hash}'`)
    expect(policy).toContain("default-src 'none'")
    expect(policy).not.toMatch(/unsafe-|strict-dynamic/)
    expect(page.body).toContain('<form method="post" action="/api/phone-login/approve">')
    // Mounted and empty, so the script's text is announced when it appears.
    expect(page.body).toContain('<p id="status" role="status"></p>')
    expect(scripts[0]).toContain('Connecting…')
  })
})
