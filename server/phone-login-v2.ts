import { Aes256Gcm, CipherSuite, DhkemP256HkdfSha256, HkdfSha256 } from '@hpke/core'
import { createHash, createPublicKey, randomBytes } from 'node:crypto'
import type { FastifyInstance, FastifyReply } from 'fastify'
import { z } from 'zod'
import type { PhoneLoginIssuer, PhoneLoginStep, PreparedDetailedPhoneGrant } from './phone-login-issuer.js'
import type { PhoneDeviceAuthority } from './phone-login-policy.js'
import { phoneDeviceID } from './phone-login-policy.js'
import { authenticatePhoneStart, decodePhoneStart, maximumPhoneSequence } from './phone-login-compact.js'
import type { PhoneGrantState } from './phone-login-ledger.js'

const suite = new CipherSuite({ kem: new DhkemP256HkdfSha256(), kdf: new HkdfSha256(), aead: new Aes256Gcm() })
const text = new TextEncoder()
const base = '/api/phone-login/v2'
const random = () => randomBytes(32).toString('base64url')
const identifier = z.string().regex(/^[A-Za-z0-9_-]{43}$/)
const deviceIdentifier = z.string().regex(/^[0-9a-f]{64}$/)
const sequence = z.number().int().min(1).max(maximumPhoneSequence)
const query = z.strictObject({ device: deviceIdentifier, state: identifier })
const browserRequest = z.strictObject({
  generation: identifier, sequence, issued: z.number().finite(), expires: z.number().finite(), request: identifier,
})
type Attempt = {
  device: PhoneDeviceAuthority; state: string; nonce: string; deadline: number; renewal: boolean
  elapsedDeadline: number
  claimed?: boolean; approval?: string; generation?: string; sequence?: number; prepared?: PreparedDetailedPhoneGrant
  failure?: PhoneLoginStep
  browserChallenge?: boolean
}
const script = `var form = document.querySelector('form');
form.addEventListener('submit', function(event) {
  var button = form.querySelector('button');
  if (button.disabled) { event.preventDefault(); return; }
  button.disabled = true;
  document.getElementById('status').textContent = 'Connecting\\u2026 Checking this private tunnel may take about 15 seconds. Keep this page open.';
});
form.requestSubmit();`
const scriptHash = createHash('sha256').update(script).digest('base64')
const refuse = (reply: FastifyReply, code: number) =>
  reply.code(code).type('text/plain').send('Phone sign-in could not be confirmed. Start a new sign-in from the paired phone.')

export async function registerPhoneLoginV2(app: FastifyInstance, issuer?: PhoneLoginIssuer, now = () => Date.now()) {
  const available = issuer?.v2
  if (!issuer || !available) return
  const v2 = available
  const { x, y } = createPublicKey(issuer.issuerKey).export({ format: 'jwk' })
  if (!x || !y) throw new Error('Invalid phone issuer key')
  const issuerID = createHash('sha256').update(
    Buffer.concat([Buffer.from([4]), Buffer.from(x, 'base64url'), Buffer.from(y, 'base64url')]).toString('base64url'),
  ).digest('hex')
  const host = await suite.kem.importKey('jwk', issuer.issuerKey.export({ format: 'jwk' }), false)
  const info = (device: string, purpose: string, state: string, nonce: string) =>
    text.encode(`AgenticRemote.phone.v2|${purpose}|${issuer.origin}|${device}|${issuerID}|${state}|${nonce}`)
  async function peer(device: PhoneDeviceAuthority) {
    return suite.kem.importKey('raw', Uint8Array.from(Buffer.from(device.key, 'base64url')).buffer)
  }
  async function seal(attempt: Attempt, purpose: string, value: unknown, nonce = attempt.nonce) {
    const sender = await suite.createSenderContext({
      senderKey: host, recipientPublicKey: await peer(attempt.device),
      info: info(attempt.device.id, purpose, attempt.state, nonce),
    })
    return Buffer.concat([Buffer.from(sender.enc), Buffer.from(await sender.seal(text.encode(JSON.stringify(value))))]).toString('base64url')
  }
  async function open(attempt: Attempt, purpose: string, value: string): Promise<unknown> {
    if (!/^[A-Za-z0-9_-]{110,16000}$/.test(value)) throw new Error('Invalid sealed phone request')
    const box = Buffer.from(value, 'base64url')
    if (box.toString('base64url') !== value || box.length <= 81) throw new Error('Invalid sealed phone request')
    const receiver = await suite.createRecipientContext({
      recipientKey: host, senderPublicKey: await peer(attempt.device), enc: box.subarray(0, 65),
      info: info(attempt.device.id, purpose, attempt.state, attempt.nonce),
    })
    return JSON.parse(Buffer.from(await receiver.open(box.subarray(65))).toString('utf8'))
  }
  const attempts = new Map<string, Attempt>()
  const claims = new Map<string, Attempt>()
  let issuing = false
  let issuance: Promise<void> = Promise.resolve()
  const key = (device: string, state: string) => `${device}:${state}`
  const live = (attempt: Attempt) => now() < attempt.deadline && performance.now() < attempt.elapsedDeadline
  function duplicate(attempt: Attempt) {
    return [...attempts.values(), ...claims.values()].some(item =>
      item.device.binding === attempt.device.binding &&
      (item.state === attempt.state || (attempt.sequence !== undefined && item.sequence === attempt.sequence &&
        !(attempt.renewal && item.renewal))))
  }
  function reserve(attempt: Attempt) {
    for (const [id, item] of attempts) if (!live(item)) attempts.delete(id)
    const id = key(attempt.device.id, attempt.state)
    const pending = [...attempts.values(), ...claims.values()]
    if (duplicate(attempt) || pending.length >= 32 ||
      pending.filter(item => item.device.id === attempt.device.id).length >= 4) return false
    attempts.set(id, attempt)
    return true
  }
  async function unchanged(attempt: Attempt) {
    const current = await v2.device(attempt.device.id)
    return current?.binding === attempt.device.binding && current.revision === attempt.device.revision &&
      current.key === attempt.device.key && (!attempt.renewal || current.renewal)
  }
  function browserPage(attempt: Attempt, reply: FastifyReply) {
    attempt.approval = random()
    attempt.prepared = v2.prepare(attempt.device, (step, _ms, outcome) => {
      if (outcome !== 'ok') attempt.failure ??= step
    }, () => live(attempt) &&
      (attempt.claimed === true || attempts.get(key(attempt.device.id, attempt.state)) === attempt), false)
    reply.headers({
      'referrer-policy': 'same-origin',
      'content-security-policy': `default-src 'none'; script-src 'sha256-${scriptHash}'; ` +
        "base-uri 'none'; frame-ancestors 'none'; form-action 'self' agenticremote-login:",
    })
    return reply.type('text/html; charset=utf-8').send(`<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Connecting to Agentic Remote</title></head>
<body><main><h1>Connecting to Agentic Remote</h1>
<p id="status" role="status">Checking this private tunnel may take about 15 seconds. Keep this page open.</p>
<form method="post" action="${base}/approve"><input type="hidden" name="approval" value="${attempt.approval}">
<button type="submit">Connect if this page does not continue</button></form>
<script>${script}</script></main></body></html>`)
  }
  async function decline(attempt: Attempt, reply: FastifyReply, code: string, attempted: boolean, stored?: PhoneGrantState) {
    const sealed = await seal(attempt, 'failure', {
      code, attempted, generation: stored?.generation ?? null, epoch: attempt.device.epoch, sequence: stored?.sequence ?? 0,
    }, '')
    return reply.code(303).header('location', `agenticremote-login://phone/v2-failure#${sealed}`).send()
  }

  async function start(state: string, reply: FastifyReply): Promise<boolean> {
    const compact = decodePhoneStart(state)
    if (!compact || !v2.devices) return false
    const candidates = (await v2.devices()).filter(device => device.id.startsWith(compact.prefix))
    if (candidates.length !== 1) return false
    const selected = candidates[0]
    const stored = await v2.ledger.snapshot(selected.binding)
    const authenticated = stored && authenticatePhoneStart({
      origin: issuer!.origin, device: selected.key,
      issuer: Buffer.concat([Buffer.from([4]), Buffer.from(x!, 'base64url'), Buffer.from(y!, 'base64url')]).toString('base64url'),
      epoch: selected.epoch, generation: stored.generation,
    }, issuer!.issuerKey, state)
    const candidate: Attempt = {
      device: selected, state, nonce: '', renewal: false, sequence: compact.sequence,
      deadline: now() + 120_000, elapsedDeadline: performance.now() + 120_000,
    }
    if (authenticated && (compact.sequence <= stored!.sequence || duplicate(candidate))) {
      await decline(candidate, reply, 'sign-in-incomplete', true, stored)
      return true
    }
    const verified = authenticated && compact.issued * 1000 <= now() + 30_000 && (compact.issued + 120) * 1000 > now()
    if (!verified && selected.key === issuer!.deviceKey) return false
    const attempt: Attempt = {
      device: selected, state, nonce: verified ? '' : random(), renewal: false,
      deadline: verified ? Math.min(now() + 120_000, (compact.issued + 120) * 1000) : now() + 120_000,
      elapsedDeadline: performance.now() + 120_000,
      ...(verified ? { generation: stored!.generation, sequence: compact.sequence } : { browserChallenge: true }),
    }
    if (duplicate(attempt)) {
      await decline(attempt, reply, 'sign-in-incomplete', true, stored)
      return true
    }
    if (issuing || !reserve(attempt)) {
      await decline(attempt, reply, 'busy', false, stored)
      return true
    }
    if (verified) browserPage(attempt, reply)
    else {
      const sealed = await seal(attempt, 'challenge', {
        nonce: attempt.nonce, generation: stored?.generation ?? null, epoch: selected.epoch,
        sequence: stored?.sequence ?? 0, renewal: false,
      }, '')
      reply.code(302).header('location', `agenticremote-login://phone/v2-challenge#${sealed}`).send()
    }
    return true
  }

  await app.register(async routes => {
    routes.addHook('onRequest', async (_request, reply) => {
      reply.headers({
        'cache-control': 'private, no-store', 'referrer-policy': 'no-referrer', 'x-content-type-options': 'nosniff',
        'content-security-policy': `default-src 'none'; script-src 'sha256-${scriptHash}'; ` +
          "base-uri 'none'; frame-ancestors 'none'; form-action 'self' agenticremote-login:",
      })
    })
    routes.setErrorHandler((_error, _request, reply) => refuse(reply, 400))
    const get = { exposeHeadRoute: false, logLevel: 'silent' } as const
    routes.get(`${base}/challenge`, get, async (request, reply) => {
      const parsed = query.safeParse(request.query)
      if (!parsed.success) return refuse(reply, 400)
      const { device, state } = parsed.data
      if (request.url !== `${base}/challenge?device=${device}&state=${state}`) return refuse(reply, 400)
      const selected = await v2.device(device)
      if (!selected) return refuse(reply, device === phoneDeviceID(issuer.deviceKey) ? 404 : 403)
      const stored = await v2.ledger.snapshot(selected.binding)
      const attempt: Attempt = {
        device: selected, state, nonce: random(), deadline: now() + 60_000, renewal: true,
        elapsedDeadline: performance.now() + 60_000,
        ...(stored && stored.sequence < maximumPhoneSequence ?
          { generation: stored.generation, sequence: stored.sequence + 1 } : {}),
      }
      if (!reserve(attempt)) return refuse(reply, 429)
      return { sealed: await seal(attempt, 'challenge', {
        nonce: attempt.nonce, generation: stored?.generation ?? null, sequence: stored?.sequence ?? 0,
        epoch: selected.epoch,
        renewal: selected.renewal && stored?.deadline !== undefined && now() < stored.deadline,
      }, '') }
    })

    routes.get(`${base}/browser`, get, async (request, reply) => {
      const parsed = query.extend({ request: z.string().max(16000) }).safeParse(request.query)
      if (!parsed.success) return refuse(reply, 400)
      const { device, state, request: box } = parsed.data
      if (request.url !== `${base}/browser?device=${device}&state=${state}&request=${box}`) return refuse(reply, 400)
      const selected = await v2.device(device)
      if (!selected) return refuse(reply, 403)
      const attempt: Attempt = {
        device: selected, state, nonce: '', deadline: now() + 120_000, renewal: false,
        elapsedDeadline: performance.now() + 120_000,
      }
      const proof = browserRequest.parse(await open(attempt, 'browser-proof', box))
      const stored = await v2.ledger.snapshot(selected.binding)
      attempt.generation = proof.generation
      attempt.sequence = proof.sequence
      if (stored?.generation === proof.generation && (proof.sequence <= stored.sequence || duplicate(attempt))) {
        return decline(attempt, reply, 'sign-in-incomplete', true, stored)
      }
      if (!stored || proof.generation !== stored.generation || proof.sequence <= stored.sequence ||
        proof.issued > now() + 30_000 || proof.expires <= now() || proof.expires <= proof.issued ||
        proof.expires - proof.issued > 120_000) {
        const sealed = await seal(attempt, 'fallback', {
          code: 'legacy', generation: stored?.generation ?? null, sequence: stored?.sequence ?? 0,
        })
        return reply.code(302).header('location', `agenticremote-login://phone/v2-fallback#${sealed}`).send()
      }
      attempt.deadline = Math.min(attempt.deadline, proof.expires)
      if (issuing || !reserve(attempt)) return decline(attempt, reply, 'busy', false, stored)
      return browserPage(attempt, reply)
    })

    routes.get(`${base}/confirm`, get, async (request, reply) => {
      const parsed = query.safeParse(request.query)
      const proof = request.headers['x-agentic-phone-proof']
      if (!parsed.success || typeof proof !== 'string' || proof.length > 16000) return refuse(reply, 400)
      const { device, state } = parsed.data
      if (request.url !== `${base}/confirm?device=${device}&state=${state}`) return refuse(reply, 400)
      const attempt = attempts.get(key(device, state))
      if (!attempt?.browserChallenge || attempt.approval || !live(attempt)) return refuse(reply, 403)
      const value = z.strictObject({ nonce: identifier }).parse(await open(attempt, 'confirm-proof', proof))
      if (value.nonce !== attempt.nonce || !await unchanged(attempt) || attempt.approval ||
        !live(attempt) || attempts.get(key(device, state)) !== attempt) return refuse(reply, 403)
      return browserPage(attempt, reply)
    })

    async function issue(attempt: Attempt, reply: FastifyReply, proof?: string) {
      let authenticated = !attempt.renewal
      let failure = 'unavailable'
      let ownsIssuer = false
      let releaseIssuer: (() => void) | undefined
      let usedPrepared: PreparedDetailedPhoneGrant | undefined
      try {
        if (attempt.renewal) {
          const opened = z.strictObject({ nonce: identifier }).parse(await open(attempt, 'renew-proof', proof!))
          if (opened.nonce !== attempt.nonce) return refuse(reply, 403)
          authenticated = true
        }
        const previous = issuance
        issuance = new Promise<void>(resolve => { releaseIssuer = resolve })
        await previous
        issuing = true
        ownsIssuer = true
        if (!live(attempt)) {
          failure = 'sign-in-needed'
          throw new Error('Phone attempt expired')
        }
        if (!await unchanged(attempt)) {
          failure = 'pairing-changed'
          throw new Error('Phone authority changed')
        }
        if (attempt.renewal) {
          const stored = await v2.ledger.snapshot(attempt.device.binding)
          if (!stored?.deadline || now() >= stored.deadline || !attempt.device.renewal) {
            failure = 'sign-in-needed'
            throw new Error('Phone renewal no longer permitted')
          }
          if (!attempt.generation || attempt.sequence === undefined) {
            failure = 'state'
            throw new Error('Phone renewal sequence unavailable')
          }
          await v2.ledger.consume(attempt.device.binding, attempt.generation, attempt.sequence)
        } else if (attempt.sequence !== undefined) {
          // Attempt is already consumed in memory. This durable write must
          // finish before any token command, including across hub restarts.
          await v2.ledger.consume(attempt.device.binding, attempt.generation!, attempt.sequence!)
        } else if (!attempt.browserChallenge) {
          throw new Error('Unconfirmed phone browser attempt')
        }
        const prepared = attempt.prepared ?? v2.prepare(attempt.device, (step, _ms, outcome) => {
          if (outcome !== 'ok') attempt.failure ??= step
        }, () => live(attempt) && attempt.claimed === true, true)
        usedPrepared = prepared
        const grant = await prepared.issue(() => reply.raw.destroyed ? 'closed' : live(attempt) ? 'ok' : 'deadline')
        const stored = await v2.ledger.snapshot(attempt.device.binding)
        const sealed = await seal(attempt, 'complete', {
          ...grant, generation: stored?.generation ?? null, sequence: stored?.sequence ?? 0, epoch: attempt.device.epoch,
        })
        if (!live(attempt) || !await unchanged(attempt)) return refuse(reply, 403)
        return attempt.renewal ? { sealed } :
          reply.code(303).header('location', `agenticremote-login://phone/v2-complete#${sealed}`).send()
      } catch {
        if (!authenticated) return refuse(reply, 403)
        const failed = attempt.failure
        const code = failed === 'account' || failed === 'recheck-account' ? 'owner-login' :
          failed === 'cli' || failed === 'issue-cli' || failed === 'recheck-cli' ? 'executable' :
          failed === 'acl' || failed === 'port-acl' || failed === 'tunnel' || failed === 'recheck-acl' ||
            failed === 'recheck-port-acl' || failed === 'recheck-tunnel' ? 'tunnel-policy' :
            failed === 'issue-state' ? 'state' : failure
        const sealed = await seal(attempt, 'failure', {
          code, attempted: usedPrepared ? usedPrepared.attempted?.() ?? true : false,
          ...(code === 'owner-login' ? { command: v2.ownerLoginCommand } : {}),
        })
        return attempt.renewal ? reply.code(503).send({ sealed }) :
          reply.code(303).header('location', `agenticremote-login://phone/v2-failure#${sealed}`).send()
      } finally {
        if (ownsIssuer) issuing = false
        releaseIssuer?.()
        claims.delete(key(attempt.device.id, attempt.state))
      }
    }

    routes.post(`${base}/status`, { bodyLimit: 18000, logLevel: 'silent' }, async (request, reply) => {
      const parsed = query.extend({ proof: z.string().max(16000) }).safeParse(request.body)
      if (!parsed.success || request.url !== `${base}/status`) return refuse(reply, 400)
      const { device, state, proof } = parsed.data
      const id = key(device, state)
      const attempt = attempts.get(id)
      if (!attempt?.renewal) return refuse(reply, 409)
      attempts.delete(id)
      if (!live(attempt)) return refuse(reply, 409)
      const value = z.strictObject({ nonce: identifier }).parse(await open(attempt, 'status-proof', proof))
      if (value.nonce !== attempt.nonce) return refuse(reply, 403)
      const current = await v2.device(device)
      if (current?.revision !== attempt.device.revision || current.binding !== attempt.device.binding) return refuse(reply, 403)
      const code = await v2.inspect(current)
      if (!live(attempt)) return refuse(reply, 409)
      return { sealed: await seal(attempt, 'status', {
        code, ...(code === 'owner-login' ? { command: v2.ownerLoginCommand } : {}),
      }) }
    })

    routes.post(`${base}/renew`, { bodyLimit: 18000, logLevel: 'silent' }, async (request, reply) => {
      const parsed = query.extend({ proof: z.string().max(16000) }).safeParse(request.body)
      if (!parsed.success || request.url !== `${base}/renew`) return refuse(reply, 400)
      const { device, state, proof } = parsed.data
      const id = key(device, state)
      const attempt = attempts.get(id)
      if (!attempt?.renewal) return refuse(reply, 409)
      attempts.delete(id)
      attempt.claimed = true
      claims.set(id, attempt)
      return issue(attempt, reply, proof)
    })

    routes.addContentTypeParser('application/x-www-form-urlencoded', { parseAs: 'string' },
      (_request, body, done) => done(null, body))
    routes.post(`${base}/approve`, { bodyLimit: 128, logLevel: 'silent' }, async (request, reply) => {
      if (request.url !== `${base}/approve` || typeof request.body !== 'string' ||
        request.headers['content-type']?.split(';')[0] !== 'application/x-www-form-urlencoded' ||
        !/^approval=[A-Za-z0-9_-]{43}$/.test(request.body)) return refuse(reply, 400)
      const approval = request.body.slice('approval='.length)
      const entry = [...attempts].find(([, attempt]) => attempt.approval === approval)
      if (!entry) return refuse(reply, 409)
      const [id, attempt] = entry
      attempts.delete(id)
      attempt.claimed = true
      claims.set(id, attempt)
      return issue(attempt, reply)
    })
  })
  return { start }
}
