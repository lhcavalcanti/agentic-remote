import { Aes256Gcm, CipherSuite, DhkemP256HkdfSha256, HkdfSha256 } from '@hpke/core'
import { generateKeyPairSync, createHash, randomBytes } from 'node:crypto'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { createInterface } from 'node:readline'
import { expect, it } from 'vitest'
import { phonePairingProposal } from './phone-enrollment.js'
import { decodePhoneStart } from './phone-login-compact.js'

it.runIf(process.env.APPLE_PHONE_CHECKS === '1')('native enrollment saves fresh device proofs and refuses issuer substitution without changing pending state', async () => {
  const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' })
  const { x, y } = publicKey.export({ format: 'jwk' })
  const issuer = Buffer.concat([Buffer.from([4]), Buffer.from(x!, 'base64url'), Buffer.from(y!, 'base64url')]).toString('base64url')
  const invitation = {
    version: 2, id: randomBytes(32).toString('base64url'), origin: 'https://fixture-4318.usw2.devtunnels.ms',
    issuer, issued: Date.now(), expires: Date.now() + 299_000, secret: randomBytes(32).toString('base64url'),
  }
  const qr = 'agenticremote-pair://invite#' + Buffer.from(JSON.stringify(invitation)).toString('base64url')
  const child = spawn('apple/.build/debug/LoginChecks', ['--phone-pair-request'], { stdio: ['pipe', 'pipe', 'pipe'], timeout: 20_000 })
  const exit = once(child, 'close')
  let output = '', diagnostic = ''
  child.stdout.on('data', data => { output += data.toString() })
  child.stderr.on('data', data => { diagnostic += data.toString() })
  child.stdin.end([{ qr }, { qr }, { qr, issuer: 'changed-issuer' }, { normal: true }]
    .map(value => JSON.stringify(value)).join('\n') + '\n')
  expect((await exit)[0], diagnostic).toBe(0)
  const [first, second, refused, normal] = output.trim().split('\n').map(line => JSON.parse(line))
  expect(first.request, 'native enrollment must create a protected device proof').toBeDefined()
  expect(first.saved).toBe(1)
  expect(second.saved).toBe(2)
  expect(refused.saved).toBe(2)
  expect(refused.error).toBe('issuer-changed')
  expect(first.uncertain).toBe(true)
  expect(first.request.sequence).toBe(1)
  expect(second.request.sequence).toBe(2)
  expect(second.request.state).not.toBe(first.request.state)
  expect(normal.normalState, 'ordinary Connect must advance beyond a possibly submitted enrollment').toBeDefined()
  expect(decodePhoneStart(normal.normalState)?.sequence).toBe(3)
  const suite = new CipherSuite({ kem: new DhkemP256HkdfSha256(), kdf: new HkdfSha256(), aead: new Aes256Gcm() })
  for (const value of [first, second]) {
    const request = value.request
    const url = new URL(request.url)
    const segments = url.pathname.split('/')
    expect(segments.slice(0, 4)).toEqual(['', 'api', 'phone-login', 'pair'])
    expect(segments[6]).toBe('start')
    expect([...url.searchParams.keys()]).toEqual(['state'])
    expect(url.searchParams.get('state')).toBe(request.state)
    expect(request.state).toMatch(/^[A-Za-z0-9_-]{43}$/)
    const proposal = JSON.parse(Buffer.from(segments[4], 'base64url').toString())
    expect(proposal).toEqual(phonePairingProposal(qr, proposal.deviceKey))
    expect(url.toString()).not.toContain(invitation.secret)
    const box = Buffer.from(segments[5], 'base64url')
    const digest = (text: string) => createHash('sha256').update(text).digest('hex')
    const info = new TextEncoder().encode(`AgenticRemote.phone.v2|pair-start|${invitation.origin}|${digest(proposal.deviceKey)}|${digest(issuer)}|${request.state}|${invitation.id}`)
    const receiver = await suite.createRecipientContext({
      recipientKey: await suite.kem.importKey('jwk', privateKey.export({ format: 'jwk' }), false),
      senderPublicKey: await suite.kem.importKey('raw', Uint8Array.from(Buffer.from(proposal.deviceKey, 'base64url')).buffer),
      enc: box.subarray(0, 65), info,
    })
    const proof = JSON.parse(Buffer.from(await receiver.open(box.subarray(65))).toString())
    expect(proof.sequence).toBe(request.sequence)
    expect(proof.issued).toBeGreaterThanOrEqual(invitation.issued)
    const transcript = [proposal.version, proposal.id, proposal.origin, proposal.issuer, proposal.deviceKey, proposal.mac, proposal.comparison]
    expect(proof.proposal).toBe(digest(JSON.stringify(transcript)))
  }
}, 25_000)

it.runIf(process.env.APPLE_PHONE_CHECKS === '1')('native enrollment accepts only its exact sealed callback and never reuses a received attempt', async () => {
  const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' })
  const { x, y } = publicKey.export({ format: 'jwk' })
  const issuer = Buffer.concat([Buffer.from([4]), Buffer.from(x!, 'base64url'), Buffer.from(y!, 'base64url')]).toString('base64url')
  const invitation = {
    version: 2, id: randomBytes(32).toString('base64url'), origin: 'https://fixture-4318.usw2.devtunnels.ms',
    issuer, issued: Date.now(), expires: Date.now() + 299_000, secret: randomBytes(32).toString('base64url'),
  }
  const qr = 'agenticremote-pair://invite#' + Buffer.from(JSON.stringify(invitation)).toString('base64url')
  const child = spawn('apple/.build/debug/LoginChecks', ['--phone-pair-request'], { stdio: ['pipe', 'pipe', 'pipe'], timeout: 20_000 })
  const exit = once(child, 'close')
  const lines = createInterface({ input: child.stdout })[Symbol.asyncIterator]()
  child.stdin.write(JSON.stringify({ qr }) + '\n')
  const request = JSON.parse((await lines.next()).value!).request
  const proposal = request.proposal
  const suite = new CipherSuite({ kem: new DhkemP256HkdfSha256(), kdf: new HkdfSha256(), aead: new Aes256Gcm() })
  const digest = (text: string) => createHash('sha256').update(text).digest('hex')
  async function callback(nonce: string) {
    const info = new TextEncoder().encode(`AgenticRemote.phone.v2|complete|${invitation.origin}|${digest(proposal.deviceKey)}|${digest(issuer)}|${request.state}|${nonce}`)
    const sender = await suite.createSenderContext({
      senderKey: await suite.kem.importKey('jwk', privateKey.export({ format: 'jwk' }), false),
      recipientPublicKey: await suite.kem.importKey('raw', Uint8Array.from(Buffer.from(proposal.deviceKey, 'base64url')).buffer), info,
    })
    const grant = { token: 'synthetic-connect-grant', expires: Date.now() + 86_400_000,
      generation: randomBytes(32).toString('base64url'), epoch: randomBytes(32).toString('base64url'), sequence: 1 }
    const box = Buffer.concat([Buffer.from(sender.enc), Buffer.from(await sender.seal(new TextEncoder().encode(JSON.stringify(grant))))]).toString('base64url')
    return `agenticremote-login://phone/v2-complete#${box}`
  }
  try {
    child.stdin.write(JSON.stringify({ reply: await callback('another-invitation') }) + '\n')
    const wrong = JSON.parse((await lines.next()).value!)
    expect(wrong.data).toBeUndefined()
    expect(wrong.error, 'a callback from another invitation must fail authentication').toBeDefined()
    const valid = await callback(invitation.id)
    child.stdin.write(JSON.stringify({ reply: valid }) + '\n')
    const result = JSON.parse((await lines.next()).value!)
    expect(result.data, 'the exact authenticated pairing callback must return its grant').toBeDefined()
    expect(JSON.parse(Buffer.from(result.data, 'base64').toString()).token).toBe('synthetic-connect-grant')
    expect(result.uncertain).toBe(true)
    child.stdin.write(JSON.stringify({ reply: valid }) + '\n')
    expect(JSON.parse((await lines.next()).value!).error).toBe('incomplete')
  } finally { child.stdin.end(); await exit }
}, 25_000)
