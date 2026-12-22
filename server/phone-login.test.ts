import Fastify from 'fastify'
import { generateKeyPairSync, randomBytes, type KeyObject } from 'node:crypto'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Aes256Gcm, CipherSuite, DhkemP256HkdfSha256, HkdfSha256 } from '@hpke/core'
import { registerPhoneLogin, tracePhoneLoginApprovals } from './phone-login.js'

const origin = 'https://example-4317.usw2.devtunnels.ms'
const suite = new CipherSuite({ kem: new DhkemP256HkdfSha256(), kdf: new HkdfSha256(), aead: new Aes256Gcm() })
const point = (key: KeyObject) => {
  const { x, y } = key.export({ format: 'jwk' })
  return Buffer.concat([Buffer.of(4), Buffer.from(x!, 'base64url'), Buffer.from(y!, 'base64url')])
}
const keyPair = () => generateKeyPairSync('ec', { namedCurve: 'prime256v1' })
let server: ReturnType<typeof Fastify>
afterEach(async () => { await server.close() })

async function fixture(lines?: string[]) {
  server = Fastify({
    logger: lines ? { level: 'info', stream: { write: (line: string) => lines.push(line) } } : false,
  })
  let now = 1_000_000
  const issuer = keyPair()
  const device = keyPair()
  const issue = vi.fn(async () => 'synthetic.fixture.only')
  // As the hub does, ahead of its origin policy.
  tracePhoneLoginApprovals(server)
  await registerPhoneLogin(server, {
    origin, issuerKey: issuer.privateKey, deviceKey: point(device.publicKey).toString('base64url'), issue,
  }, () => now)
  const state = randomBytes(32).toString('base64url')
  const start = () => server.inject({ url: `/api/phone-login/start?state=${state}` })
  const confirm = (proof: string) => server.inject({
    url: `/api/phone-login/confirm?state=${state}`, headers: { 'x-agentic-phone-proof': proof },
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
  async function consent(envelope: string) {
    const page = await confirm(envelope)
    expect(page.statusCode).toBe(200)
    expect(page.headers['content-security-policy']).toContain("frame-ancestors 'none'")
    expect(page.body).not.toContain(envelope)
    expect(page.body).toContain(origin)
    return /name="approval" value="([A-Za-z0-9_-]{43})"/.exec(page.body)![1]!
  }
  return { start, confirm, approve, challenge, proof, consent, open, issue, state,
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
})
