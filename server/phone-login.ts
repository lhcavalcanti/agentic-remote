import { createHash, randomBytes } from 'node:crypto'
import type { FastifyInstance, FastifyReply } from 'fastify'
import { Aes256Gcm, CipherSuite, DhkemP256HkdfSha256, HkdfSha256 } from '@hpke/core'
import {
  phoneLoginCategories, phoneLoginProblem, phoneLoginSteps, type PhoneLoginFailedStep, type PhoneLoginIssuer,
  type PhoneLoginProblem, type PreparedPhoneGrant,
} from './phone-login-issuer.js'

const suite = new CipherSuite({ kem: new DhkemP256HkdfSha256(), kdf: new HkdfSha256(), aead: new Aes256Gcm() })
const base = '/api/phone-login'
const id = () => randomBytes(32).toString('base64url')
const statePattern = /^[A-Za-z0-9_-]{43}$/
const callback = 'agenticremote-login://phone/'
const text = new TextEncoder()
const lifetime = 120_000
const maxAttempts = 32
// `log` is a random id that only tags this attempt's log lines; the client never sees it.
type Attempt = {
  nonce: string; deadline: number; log: string; approval?: string; prepared?: PreparedPhoneGrant
  failure?: PhoneLoginFailedStep; claimed?: boolean
  // The app said it can read a sealed reason, so its browser need not stay open on this page.
  readsFailure?: boolean
}
const event = 'phone-login.approval'
// The attempt an approval request resolved to, for its response and close lines.
const attemptOf = new WeakMap<object, string>()
const tagged = (reply: FastifyReply) => {
  const attempt = attemptOf.get(reply.raw)
  return attempt ? { attempt } : {}
}
const knownSteps = new Set<string>(phoneLoginSteps)
const knownCategories = new Set<string>(phoneLoginCategories)

// The only script the Continue page may run, allowed by its hash. Without it
// the form still submits once; with it a second tap cannot cancel the first.
const continueScript = `document.querySelector('form').addEventListener('submit', function (event) {
  var button = this.querySelector('button')
  if (button.disabled) { event.preventDefault(); return }
  button.disabled = true
  document.getElementById('status').textContent = 'Connecting… Keep this page open; this can take a few seconds.'
})`
const continueScriptHash = createHash('sha256').update(continueScript).digest('base64')

function unavailable(reply: FastifyReply, status: number) {
  return reply.code(status).type('text/plain').send(status === 404
    ? 'Native phone login is not enabled on this hub. Ask the owner to enable pairing or use Open web.'
    : 'Native login could not be confirmed. Close this page and start a new login from the paired phone.')
}

const problems: Record<PhoneLoginProblem, string> = {
  'owner-login': 'The hub computer is no longer signed in to Dev Tunnels as the owner of this tunnel.',
  executable: 'The trusted Dev Tunnels program on the hub computer changed. Ask the hub’s owner to check the setup.',
  'tunnel-policy': 'The private tunnel or its port settings changed. Ask the hub’s owner to check them.',
  state: 'The hub’s sign-in records need repair. Ask the hub’s owner to check the hub.',
  'sign-in-needed': 'This sign-in ran out of time. Start a new one in the app.',
  unavailable: 'The hub couldn’t check its Dev Tunnels sign-in and tunnel. Try again in a moment. ' +
    'If it keeps happening, ask the hub’s owner to check the hub.',
}
const escaped = (value: string) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

// Nothing on this page leads anywhere: Safari has its own sign-in, which the app opens.
function failurePage(reply: FastifyReply, problem: PhoneLoginProblem, command: string) {
  const owner = problem === 'owner-login'
  return reply.code(503).type('text/html; charset=utf-8').send(`<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Agentic Remote</title></head>
<body><main><h1>${owner ? 'This hub needs its owner to sign in' : 'The hub couldn’t finish this sign-in'}</h1>
<p>${problems[problem]}</p>${owner ? `
<p>On that computer, run:</p><p><code>${escaped(command)}</code></p>
<p>Then start a new sign-in in the app.</p>` : ''}
<p>This iPhone is still paired.${problem === 'sign-in-needed' ? '' :
    ' Meanwhile, you can close this page and choose Open web in the app. It may be under More options.'}</p></main></body></html>`)
}

/**
 * Records that a phone approval arrived, before anything can refuse it. The
 * hub registers this ahead of its origin policy, whose refusal would otherwise
 * leave only the response in the log. Nothing from the request is logged.
 */
export function tracePhoneLoginApprovals(app: FastifyInstance) {
  app.addHook('onRequest', async (request, reply) => {
    if (request.method === 'POST' && request.routeOptions.url === `${base}/approve`) {
      app.log.info({ event, stage: 'received' })
      // Attached before the body is read, so an early disconnect is traced too.
      // A connection that ends without a complete response gets no response line.
      reply.raw.once('close', () => {
        if (!reply.raw.writableFinished) {
          app.log.info({
            event, stage: 'connection-closed', ...tagged(reply), ms: Math.round(reply.elapsedTime), responded: reply.raw.headersSent,
          })
        }
      })
    }
  })
}

// Only the operator supplies the parties and origin. The browser is an
// untrusted courier; it receives neither a plaintext grant nor a private key.
export async function registerPhoneLogin(app: FastifyInstance, issuer?: PhoneLoginIssuer, now = () => performance.now(),
  shortenedStart?: (state: string, reply: FastifyReply) => Promise<boolean>) {
  await app.register(async routes => {
    routes.addHook('onRequest', async (_request, reply) => {
      reply.headers({
        'cache-control': 'private, no-store',
        'referrer-policy': 'same-origin',
        'x-content-type-options': 'nosniff',
        'content-security-policy': `default-src 'none'; script-src 'sha256-${continueScriptHash}'; ` +
          "base-uri 'none'; frame-ancestors 'none'; form-action 'self' agenticremote-login:",
      })
    })
    routes.setErrorHandler((_error, _request, reply) => unavailable(reply, 400))
    const getOptions = { exposeHeadRoute: false, logLevel: 'silent' } as const
    if (!issuer) {
      routes.get(`${base}/start`, getOptions, (_request, reply) => unavailable(reply, 404))
      return
    }
    const { origin } = issuer
    const ownerLoginCommand = issuer.v2?.ownerLoginCommand ?? '/usr/local/bin/devtunnel user login -d'
    if (!/^https:\/\/[a-z0-9-]+\.[a-z0-9]+\.devtunnels\.ms$/.test(origin)) throw new Error('Invalid phone login origin')
    const recipient = await suite.kem.importKey('raw', Uint8Array.from(Buffer.from(issuer.deviceKey, 'base64url')).buffer)
    const host = await suite.kem.importKey('jwk', issuer.issuerKey.export({ format: 'jwk' }), false)
    const attempts = new Map<string, Attempt>()
    let issuing = false
    const info = (purpose: string, state: string, nonce = '') =>
      text.encode(`AgenticRemote.phone.v1|${purpose}|${origin}|${state}|${nonce}`)
    async function seal(purpose: string, state: string, nonce: string, value: string) {
      const sender = await suite.createSenderContext({
        senderKey: host, recipientPublicKey: recipient, info: info(purpose, state, nonce),
      })
      const encrypted = await sender.seal(text.encode(value))
      return callback + purpose + '#' + Buffer.concat([Buffer.from(sender.enc), Buffer.from(encrypted)]).toString('base64url')
    }

    routes.get<{ Querystring: { state?: string } }>(`${base}/start`, getOptions, async (request, reply) => {
      const { state } = request.query
      if (typeof state !== 'string' || !statePattern.test(state) || request.url !== `${base}/start?state=${state}`) {
        return unavailable(reply, 400)
      }
      if (await shortenedStart?.(state, reply)) return reply
      for (const [key, attempt] of attempts) if (now() >= attempt.deadline) attempts.delete(key)
      if (attempts.has(state)) return unavailable(reply, 429)
      if (attempts.size >= maxAttempts) {
        // Abandoned challenges cannot reserve space or displace device-confirmed consent.
        const abandoned = [...attempts].find(([, attempt]) => !attempt.approval)
        if (!abandoned) return unavailable(reply, 429)
        attempts.delete(abandoned[0])
      }
      const attempt = { nonce: id(), deadline: now() + lifetime, log: randomBytes(8).toString('hex') }
      attempts.set(state, attempt)
      return reply.code(302).header('location', await seal('challenge', state, '', attempt.nonce)).send()
    })

    routes.get<{ Querystring: { state?: string } }>(`${base}/confirm`, getOptions, async (request, reply) => {
      const { state } = request.query
      const proof = request.headers['x-agentic-phone-proof']
      if (typeof state !== 'string' || request.url !== `${base}/confirm?state=${state}` ||
          typeof proof !== 'string' || !/^[A-Za-z0-9_-]{118}$/.test(proof)) return unavailable(reply, 400)
      const attempt = attempts.get(state)
      if (!attempt || attempt.approval || now() >= attempt.deadline) return unavailable(reply, 403)
      const box = Buffer.from(proof, 'base64url')
      if (box.toString('base64url') !== proof) return unavailable(reply, 400)
      try {
        const receiver = await suite.createRecipientContext({
          recipientKey: host, senderPublicKey: recipient, enc: box.subarray(0, 65),
          info: info('proof', state, attempt.nonce),
        })
        const message = await receiver.open(box.subarray(65))
        if (!Buffer.from(message).equals(Buffer.from('connect'))) return unavailable(reply, 403)
      } catch {
        return unavailable(reply, 403)
      }
      if (attempts.get(state) !== attempt || attempt.approval || now() >= attempt.deadline) return unavailable(reply, 403)
      attempt.approval = id()
      attempt.readsFailure = request.headers['x-agentic-phone-failure'] === '1'
      // Only names from fixed lists reach the log; anything else is reduced to them.
      attempt.prepared = issuer.prepare((step, ms, outcome) => {
        const known = {
          step: knownSteps.has(step) ? step : 'unknown' as const,
          outcome: outcome === 'ok' || knownCategories.has(outcome) ? outcome : 'internal' as const,
        }
        app.log.info({ event, stage: 'issuer-step', attempt: attempt.log, ...known, ms: Math.round(Number(ms) || 0) })
        if (known.outcome !== 'ok') attempt.failure ??= { step: known.step, category: known.outcome }
      }, () => now() < attempt.deadline && (attempts.get(state) === attempt || attempt.claimed === true))
      return reply.type('text/html').send(`<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Agentic Remote</title></head>
<body><main><h1>Connect your paired iPhone?</h1><p>${origin}</p>
<p>Continue only if you just started Login on the phone you paired with this hub.</p>
<form method="post" action="${base}/approve"><input type="hidden" name="approval" value="${attempt.approval}">
<button type="submit">Continue to Agentic Remote</button></form>
<p id="status" role="status"></p>
<script>${continueScript}</script></main></body></html>`)
    })

    routes.addContentTypeParser('application/x-www-form-urlencoded', { parseAs: 'string' },
      (_request, body, done) => done(null, body))
    routes.post(`${base}/approve`, {
      bodyLimit: 128,
      logLevel: 'silent',
      // Use the app logger without turning on request logging for this route.
      onResponse: async (_request, reply) => {
        app.log.info({ event, stage: 'response', ...tagged(reply), status: reply.statusCode })
      },
    }, async (request, reply) => {
      if (request.url !== `${base}/approve` || typeof request.body !== 'string' ||
          request.headers['content-type']?.split(';')[0] !== 'application/x-www-form-urlencoded' ||
          !/^approval=[A-Za-z0-9_-]{43}$/.test(request.body)) return unavailable(reply, 400)
      const approval = request.body.slice('approval='.length)
      const entry = [...attempts].find(([, attempt]) => attempt.approval === approval)
      if (!entry) {
        // Spent, expired or never issued. The origin policy refuses before this, without this line.
        app.log.info({ event, stage: 'refused', reason: 'unknown-approval' })
        return unavailable(reply, 403)
      }
      const [state, attempt] = entry
      attemptOf.set(reply.raw, attempt.log)
      // Consume before the first await, including when the CLI fails or the
      // browser closes. A replay must never issue a second grant.
      attempts.delete(state)
      const { prepared } = attempt
      attempt.prepared = undefined
      if (now() >= attempt.deadline || issuing || !prepared) return unavailable(reply, 409)
      // Its pre-checks keep running for this approval only.
      attempt.claimed = true
      issuing = true
      let phase: 'issuer' | 'callback' = 'issuer'
      try {
        app.log.info({ event, stage: 'issuer-started', attempt: attempt.log })
        const grant = await prepared.issue(() =>
          reply.raw.destroyed ? 'closed' : now() >= attempt.deadline ? 'deadline' : 'ok')
        phase = 'callback'
        const location = await seal('complete', state, attempt.nonce, grant)
        if (now() >= attempt.deadline) return unavailable(reply, 409)
        return reply.code(303).header('location', location).send()
      } catch {
        const { step, category } = phase === 'callback'
          ? { step: 'seal', category: 'internal' }
          : attempt.failure ?? { step: 'unknown', category: 'internal' }
        app.log.info({ event, stage: 'failed', attempt: attempt.log, phase, step, category })
        const problem = phase === 'issuer' && attempt.failure ? phoneLoginProblem(attempt.failure) : 'unavailable'
        if (!attempt.readsFailure) return failurePage(reply, problem, ownerLoginCommand)
        return reply.code(303).header('location', await seal('failure', state, attempt.nonce, JSON.stringify({
          code: problem, ...(problem === 'owner-login' ? { command: ownerLoginCommand } : {}),
        }))).send()
      } finally {
        issuing = false
      }
    })
  })
}
