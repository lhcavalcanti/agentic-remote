import { Aes256Gcm, CipherSuite, DhkemP256HkdfSha256, HkdfSha256 } from '@hpke/core'
import { createHash, createPublicKey, randomBytes } from 'node:crypto'
import type { FastifyInstance, FastifyReply } from 'fastify'
import { z } from 'zod'
import {
  phoneLoginProblem, type PhoneLoginFailedStep, type PhoneLoginIssuer, type PhoneLoginTrace,
} from './phone-login-issuer.js'
import type { PhoneDeviceAuthority } from './phone-login-policy.js'
import { phoneDeviceID } from './phone-login-policy.js'
import { phonePairingProposalDigest, phonePairingProposalSchema, type PhonePairingProposal } from './phone-enrollment.js'

export type PhoneEnrollmentBroker = {
  readInvite: (id: string) => Promise<{ id: string; origin: string; issuer: string; issued: number; expires: number }>
  propose: (proposal: PhonePairingProposal) => Promise<unknown>
  status: (id: string, device: string, options: { completion: true }) =>
    Promise<{ status: 'pending' | 'declined' | 'expired' } |
      { status: 'paired'; confirmedAt: number; proposal: string; epoch: string }>
}
type Attempt = {
  proposal: PhonePairingProposal; state: string; sequence: number; approval: string
  deadline: number; elapsedDeadline: number; invitationExpires: number
  prechecked?: Promise<void>; preparing?: Promise<void>; proposed?: boolean; claimed?: boolean; device?: PhoneDeviceAuthority
  failure?: PhoneLoginFailedStep
}
const base = '/api/phone-login/pair'
const identifier = z.string().regex(/^[A-Za-z0-9_-]{43}$/)
const approvalBody = z.strictObject({ approval: identifier })
const query = z.strictObject({ state: identifier })
const proofSchema = z.strictObject({
  issued: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
  sequence: z.number().int().min(1).max(2 ** 48 - 1), proposal: z.string().regex(/^[0-9a-f]{64}$/),
})
const suite = new CipherSuite({ kem: new DhkemP256HkdfSha256(), kdf: new HkdfSha256(), aead: new Aes256Gcm() })
const text = new TextEncoder()
const script = `var form=document.querySelector('form'),approval=form.elements.approval.value,statusElement=document.getElementById('status');
async function run(){
 if(form.dataset.prepared!=='true'){
  var prepared=await fetch('${base}/prepare',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({approval:approval})});
  if(!prepared.ok)throw Error('prepare');
 }
 for(;;){
  var response=await fetch('${base}/status?approval='+approval,{cache:'no-store'});
  if(!response.ok)throw Error('status');
  var result=await response.json();
  if(result.status==='declined'){statusElement.textContent='Declined on your computer. Ask its owner to run the pairing command again, then scan the new code.';return;}
  if(result.status==='expired'){statusElement.textContent='Pairing code expired. Ask its owner to run the pairing command again, then scan the new code.';return;}
  if(result.status==='paired'){statusElement.textContent='Connecting\\u2026 Checking this private tunnel may take about 15 seconds. Keep this page open.';form.requestSubmit();return;}
  statusElement.textContent='Confirm on your computer. Keep this page open while its owner confirms the code.';
  await new Promise(function(resolve){setTimeout(resolve,1000);});
 }
}
run().catch(function(){statusElement.textContent="Pairing didn't finish. Return to the app and tap Connect for a new sign-in. This attempt will not be repeated.";});`
const scriptHash = createHash('sha256').update(script).digest('base64')
const refuse = (reply: FastifyReply, status: number) => reply.code(status).type('text/plain').send(
  'Pairing could not be confirmed. Return to the app and start a fresh sign-in; never repeat an unclear attempt.')

export async function registerPhoneEnrollment(
  app: FastifyInstance, issuer: PhoneLoginIssuer, store: PhoneEnrollmentBroker, now = () => Date.now(),
) {
  const v2 = issuer.v2
  if (!v2?.precheck) return
  const host = await suite.kem.importKey('jwk', issuer.issuerKey.export({ format: 'jwk' }), false)
  const { x, y } = createPublicKey(issuer.issuerKey).export({ format: 'jwk' })
  if (!x || !y) throw new Error('Phone enrollment issuer unavailable')
  const publicKey = Buffer.concat([Buffer.from([4]), Buffer.from(x, 'base64url'), Buffer.from(y, 'base64url')]).toString('base64url')
  const attempts = new Map<string, Attempt>()
  let issuance: Promise<void> = Promise.resolve()
  const live = (attempt: Attempt) => now() < attempt.deadline && performance.now() < attempt.elapsedDeadline
  const info = (candidate: PhonePairingProposal, state: string, purpose: string) =>
    text.encode(`AgenticRemote.phone.v2|${purpose}|${issuer.origin}|${phoneDeviceID(candidate.deviceKey)}|${phoneDeviceID(publicKey)}|${state}|${candidate.id}`)
  async function peer(candidate: PhonePairingProposal) {
    return suite.kem.importKey('raw', Uint8Array.from(Buffer.from(candidate.deviceKey, 'base64url')).buffer)
  }
  async function callback(attempt: Attempt, reply: FastifyReply, purpose: 'complete' | 'failure', value: unknown) {
    const sender = await suite.createSenderContext({
      senderKey: host, recipientPublicKey: await peer(attempt.proposal), info: info(attempt.proposal, attempt.state, purpose),
    })
    const box = Buffer.concat([Buffer.from(sender.enc), Buffer.from(await sender.seal(text.encode(JSON.stringify(value))))]).toString('base64url')
    return reply.code(302).header('location', `agenticremote-login://phone/v2-${purpose}#${box}`).send()
  }
  async function unchanged(attempt: Attempt) {
    if (!attempt.device) return false
    const current = await v2!.device(attempt.device.id)
    return current?.binding === attempt.device.binding && current.revision === attempt.device.revision &&
      current.key === attempt.proposal.deviceKey
  }
  function page(attempt: Attempt, reply: FastifyReply, outcome: 'pending' | 'declined' | 'expired' = 'pending') {
    const message = outcome === 'declined' ? 'Declined on your computer.' :
      outcome === 'expired' ? 'Pairing code expired.' : "Waiting for this computer's owner. This code lasts five minutes."
    return reply.type('text/html; charset=utf-8').send(`<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width"><title>Confirm pairing</title>
<h1>Confirm on your computer</h1><p>Phone comparison: <strong>${attempt.proposal.comparison}</strong></p>
<p id="status" role="status">${message}</p>${outcome === 'pending' ? `
<form method="post" action="${base}/finish" data-prepared="${attempt.proposed === true}"><input type="hidden" name="approval" value="${attempt.approval}">
<button type="submit" formaction="${base}/continue">Continue pairing</button></form>
<noscript>Confirm on your computer, then tap Continue pairing. No grant is issued before confirmation.</noscript>
<script>${script}</script>` :
      '<p>Ask the computer owner to run the pairing command again, then return to the app and scan the new code.</p>'}</html>`)
  }
  const traced = (attempt: Attempt): PhoneLoginTrace => (step, _ms, outcome) => {
    if (outcome !== 'ok') attempt.failure ??= { step, category: outcome }
  }
  async function prepare(attempt: Attempt) {
    attempt.preparing ??= (async () => {
      attempt.proposed = true
      await store.propose(attempt.proposal)
      attempt.prechecked = v2!.precheck!(traced(attempt), () => live(attempt), () => attempt.claimed === true)
      // Retain the rejection for issue() while the owner reads the comparison.
      attempt.prechecked.catch(() => {})
    })()
    await attempt.preparing
  }
  async function status(attempt: Attempt) {
    if (!attempt.proposed || attempt.claimed) return undefined
    if (attempt.device) return !live(attempt) ? 'expired' : await unchanged(attempt) ? 'paired' : undefined
    const result = await store.status(attempt.proposal.id, attempt.proposal.deviceKey, { completion: true })
    if (result.status !== 'paired') return result.status === 'pending' && !live(attempt) ? 'expired' : result.status
    if (!Number.isSafeInteger(result.confirmedAt) || result.confirmedAt > now() ||
      result.confirmedAt >= attempt.invitationExpires ||
      result.proposal !== phonePairingProposalDigest(attempt.proposal)) return undefined
    if (now() >= result.confirmedAt + 120_000) return 'expired'
    const device = await v2!.device(phoneDeviceID(attempt.proposal.deviceKey))
    if (!device || device.key !== attempt.proposal.deviceKey || device.epoch !== result.epoch) return undefined
    attempt.device = device
    attempt.deadline = result.confirmedAt + 120_000
    attempt.elapsedDeadline = Math.min(attempt.elapsedDeadline + 120_000, performance.now() + attempt.deadline - now())
    return 'paired'
  }
  async function finish(attempt: Attempt, reply: FastifyReply) {
    const device = attempt.device
    if (!device || !attempt.proposed || attempt.claimed || !live(attempt)) return refuse(reply, 403)
    attempt.claimed = true
    const previous = issuance
    let release: () => void = () => {}
    issuance = new Promise<void>(resolve => { release = resolve })
    let consumed = false
    try {
      await previous
      if (!live(attempt) || !await unchanged(attempt)) throw new Error('Phone pairing changed')
      const record = await v2!.ledger.ensure(device.binding)
      await v2!.ledger.consume(device.binding, record.generation, attempt.sequence)
      consumed = true
      const prepared = v2!.prepare(device, traced(attempt), () => live(attempt), false, attempt.prechecked)
      const grant = await prepared.issue(async () => reply.raw.destroyed ? 'closed' :
        !live(attempt) ? 'deadline' : await unchanged(attempt) ? 'ok' : 'mismatch')
      if (!live(attempt) || reply.raw.destroyed || !await unchanged(attempt)) throw new Error('Phone pairing changed')
      const current = await v2!.ledger.snapshot(device.binding)
      return await callback(attempt, reply, 'complete', { ...grant, generation: current?.generation,
        sequence: current?.sequence, epoch: device.epoch })
    } catch {
      const record = await v2!.ledger.snapshot(device.binding)
      // Only the owner can put these right, so trying again from the phone would not help.
      const problem = attempt.failure && phoneLoginProblem(attempt.failure)
      const code = problem === 'owner-login' || problem === 'executable' || problem === 'tunnel-policy' ? problem : 'sign-in-incomplete'
      return await callback(attempt, reply, 'failure', { code,
        ...(code === 'owner-login' ? { command: v2!.ownerLoginCommand } : {}),
        attempted: consumed || (record?.sequence ?? 0) >= attempt.sequence, generation: record?.generation,
        sequence: record?.sequence, epoch: device.epoch })
    } finally { release() }
  }
  await app.register(async routes => {
    routes.addHook('onRequest', async (_request, reply) => {
      reply.header('cache-control', 'no-store').header('pragma', 'no-cache').header('referrer-policy', 'same-origin')
        .header('x-content-type-options', 'nosniff').header('content-security-policy',
          `default-src 'none'; script-src 'sha256-${scriptHash}'; connect-src 'self'; form-action 'self' agenticremote-login:; base-uri 'none'; frame-ancestors 'none'`)
    })
    routes.setErrorHandler((_error, request, reply) => {
      request.log.warn({ event: 'phone-enrollment.refused' }, 'Phone enrollment could not be confirmed')
      refuse(reply, 400)
    })
    routes.addContentTypeParser('application/x-www-form-urlencoded', { parseAs: 'string' }, (_request, body, done) => {
      const match = /^approval=([A-Za-z0-9_-]{43})$/.exec(String(body))
      done(null, match ? { approval: match[1] } : {})
    })
    routes.get(`${base}/*`, { exposeHeadRoute: false, logLevel: 'silent' }, async (request, reply) => {
      const wildcard = z.strictObject({ '*': z.string().max(4110) }).parse(request.params)['*']
      const segments = /^([A-Za-z0-9_-]{1,2048})\/([A-Za-z0-9_-]{110,2048})\/start$/.exec(wildcard)
      if (!segments) return refuse(reply, 400)
      const parameters = { proposal: segments[1], proof: segments[2] }
      const { state } = query.parse(request.query)
      const path = `${base}/${parameters.proposal}/${parameters.proof}/start?state=${state}`
      if (request.url !== path) return refuse(reply, 400)
      const bytes = Buffer.from(parameters.proposal, 'base64url')
      if (bytes.toString('base64url') !== parameters.proposal) return refuse(reply, 400)
      const candidate = phonePairingProposalSchema.parse(JSON.parse(bytes.toString('utf8')))
      if (candidate.origin !== issuer.origin || candidate.issuer !== publicKey) return refuse(reply, 403)
      const invitation = await store.readInvite(candidate.id)
      if (invitation.origin !== issuer.origin || invitation.issuer !== publicKey || invitation.id !== candidate.id ||
        invitation.issued > now() || invitation.expires <= now() || invitation.expires - invitation.issued > 300_000) return refuse(reply, 403)
      const box = Buffer.from(parameters.proof, 'base64url')
      if (box.toString('base64url') !== parameters.proof || box.length <= 81) return refuse(reply, 400)
      const receiver = await suite.createRecipientContext({
        recipientKey: host, senderPublicKey: await peer(candidate), enc: box.subarray(0, 65), info: info(candidate, state, 'pair-start'),
      })
      const proof = proofSchema.parse(JSON.parse(Buffer.from(await receiver.open(box.subarray(65))).toString('utf8')))
      if (proof.proposal !== phonePairingProposalDigest(candidate) || proof.issued > now() + 60_000 ||
        proof.issued < now() - 300_000) return refuse(reply, 403)
      for (const [id, item] of attempts) if (!live(item)) {
        if (item.proposed && !item.claimed) {
          try { if (await status(item) === 'paired') continue }
          catch {
            request.log.warn({ event: 'phone-enrollment.status-unavailable' }, 'Phone enrollment confirmation could not be read')
          }
        }
        attempts.delete(id)
      }
      if (attempts.size >= 32 || [...attempts.values()].some(item =>
        item.proposal.deviceKey === candidate.deviceKey && (item.state === state || item.sequence === proof.sequence)) ||
        [...attempts.values()].filter(item => item.proposal.deviceKey === candidate.deviceKey).length >= 4) return refuse(reply, 429)
      const deadline = Math.min(invitation.expires, now() + 300_000)
      const approval = randomBytes(32).toString('base64url')
      const attempt: Attempt = { proposal: candidate, state, sequence: proof.sequence, approval, deadline,
        elapsedDeadline: performance.now() + deadline - now(), invitationExpires: invitation.expires }
      attempts.set(approval, attempt)
      return page(attempt, reply)
    })
    routes.post(`${base}/prepare`, { logLevel: 'silent' }, async (request, reply) => {
      const { approval } = approvalBody.parse(request.body)
      const attempt = attempts.get(approval)
      if (!attempt || !live(attempt) || attempt.proposed || attempt.claimed) return refuse(reply, 403)
      await prepare(attempt)
      return { status: 'pending' }
    })
    routes.get(`${base}/status`, { logLevel: 'silent' }, async (request, reply) => {
      const { approval } = approvalBody.parse(request.query)
      if (request.url !== `${base}/status?approval=${approval}`) return refuse(reply, 400)
      const attempt = attempts.get(approval)
      if (!attempt) return refuse(reply, 403)
      const result = await status(attempt)
      return result ? { status: result } : refuse(reply, 403)
    })
    routes.post(`${base}/finish`, { logLevel: 'silent' }, async (request, reply) => {
      const { approval } = approvalBody.parse(request.body)
      const attempt = attempts.get(approval)
      return attempt ? finish(attempt, reply) : refuse(reply, 403)
    })
    routes.post(`${base}/continue`, { logLevel: 'silent' }, async (request, reply) => {
      const { approval } = approvalBody.parse(request.body)
      const attempt = attempts.get(approval)
      if (!attempt || attempt.claimed) return refuse(reply, 403)
      if (!attempt.proposed) {
        if (!live(attempt)) return page(attempt, reply, 'expired')
        await prepare(attempt)
      } else await attempt.preparing
      const result = await status(attempt)
      if (!result) return refuse(reply, 403)
      return result === 'paired' ? finish(attempt, reply) : page(attempt, reply, result)
    })
  })
}
