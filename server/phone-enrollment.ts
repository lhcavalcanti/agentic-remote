import { createHash, createHmac, ECDH, randomBytes, timingSafeEqual } from 'node:crypto'
import { platform } from 'node:os'
import { z } from 'zod'

const failure = () => new Error('Phone pairing unavailable')
const identifier = z.string().regex(/^[A-Za-z0-9_-]{43}$/)
const point = z.string().length(87)
const origin = z.string().max(128).regex(/^https:\/\/[a-z0-9-]+\.[a-z0-9]+\.devtunnels\.ms$/)
const invitation = z.strictObject({
  version: z.literal(2), id: identifier, origin, issuer: point,
  issued: z.number().finite(), expires: z.number().finite(), secret: identifier,
})
const proposal = z.strictObject({
  version: z.literal(2), id: identifier, origin, issuer: point, deviceKey: point, mac: identifier,
  comparison: z.string().regex(/^[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}$/),
})
export const phonePairingProposalSchema = proposal
export type PhonePairingProposal = z.infer<typeof proposal>
type PublicInvitation = Omit<z.infer<typeof invitation>, 'secret'>
const prefix = 'agenticremote-pair://invite#'

// Public wire digest shared with the native client; invitation timestamps are
// bound separately and never added to the seven-field proposal wire shape.
export function phonePairingProposalDigest(value: PhonePairingProposal): string {
  const candidate = proposal.parse(value)
  return createHash('sha256').update(JSON.stringify([
    candidate.version, candidate.id, candidate.origin, candidate.issuer, candidate.deviceKey, candidate.mac, candidate.comparison,
  ])).digest('hex')
}

function root() {
  if (platform() !== 'linux' || process.getuid?.() !== 0) throw failure()
}
function checkedPoint(value: string) {
  const bytes = Buffer.from(value, 'base64url')
  if (bytes.length !== 65 || bytes[0] !== 4 || bytes.toString('base64url') !== value ||
    !ECDH.convertKey(bytes, 'prime256v1').equals(bytes)) throw failure()
}
function transcript(invite: PublicInvitation, deviceKey: string) {
  return JSON.stringify([invite.version, invite.id, invite.origin, invite.issuer, deviceKey, invite.issued, invite.expires])
}
function authenticate(secret: Buffer, purpose: 'proposal' | 'comparison', value: string) {
  return createHmac('sha256', secret).update(`AgenticRemote.phone.pair.v2|${purpose}|${value}`).digest()
}
function comparison(secret: Buffer, value: string) {
  const hex = authenticate(secret, 'comparison', value).subarray(0, 6).toString('hex').toUpperCase()
  return `${hex.slice(0, 4)}-${hex.slice(4, 8)}-${hex.slice(8, 12)}`
}

// The returned proposal is untrusted until the root operator verifies it with
// the invitation secret and confirms the matching full-transcript comparison.
export function phonePairingProposal(qr: string, deviceKey: string): PhonePairingProposal {
  try {
    if (!qr.startsWith(prefix) || qr.length > 4096) throw failure()
    const encoded = qr.slice(prefix.length)
    const bytes = Buffer.from(encoded, 'base64url')
    if (bytes.toString('base64url') !== encoded) throw failure()
    const invite = invitation.parse(JSON.parse(bytes.toString('utf8')))
    if (invite.expires <= invite.issued || invite.expires - invite.issued > 300_000 || deviceKey === invite.issuer) throw failure()
    checkedPoint(invite.issuer)
    checkedPoint(deviceKey)
    const secret = Buffer.from(invite.secret, 'base64url')
    if (secret.length !== 32 || secret.toString('base64url') !== invite.secret) throw failure()
    const value = transcript(invite, deviceKey)
    try {
      return {
        version: 2, id: invite.id, origin: invite.origin, issuer: invite.issuer, deviceKey,
        mac: authenticate(secret, 'proposal', value).toString('base64url'), comparison: comparison(secret, value),
      }
    } finally {
      secret.fill(0)
    }
  } catch {
    throw failure()
  }
}

export class PhonePairingInvitation {
  #secret = randomBytes(32)
  #spent = false
  #elapsed = performance.now() + 300_000
  #invite: PublicInvitation

  constructor(address: string, issuer: string, now = Date.now()) {
    root()
    try {
      checkedPoint(issuer)
      this.#invite = invitation.omit({ secret: true }).parse({
        version: 2, id: randomBytes(32).toString('base64url'), origin: address, issuer, issued: now, expires: now + 300_000,
      })
    } catch {
      this.#secret.fill(0)
      throw failure()
    }
  }

  // Show only in the operator's trusted local terminal, never in hub logs or a
  // hub-user pending file. Private fields do not stringify the secret.
  qrText() {
    root()
    if (this.#spent) throw failure()
    return prefix + Buffer.from(JSON.stringify({
      ...this.#invite, secret: this.#secret.toString('base64url'),
    })).toString('base64url')
  }

  get metadata(): PublicInvitation { return { ...this.#invite } }

  // Single-use transcript authentication, not operator consent. The root
  // command displays this computed comparison and then asks explicit yes/no.
  confirm(value: unknown, renewal = false, now = Date.now()) {
    root()
    if (this.#spent) throw failure()
    this.#spent = true
    try {
      const candidate = proposal.parse(value)
      if (typeof renewal !== 'boolean' || now < this.#invite.issued || now >= this.#invite.expires ||
        performance.now() >= this.#elapsed || candidate.id !== this.#invite.id || candidate.origin !== this.#invite.origin ||
        candidate.issuer !== this.#invite.issuer || candidate.deviceKey === candidate.issuer) throw failure()
      checkedPoint(candidate.deviceKey)
      const content = transcript(this.#invite, candidate.deviceKey)
      const mac = Buffer.from(candidate.mac, 'base64url')
      if (mac.length !== 32 || mac.toString('base64url') !== candidate.mac ||
        !timingSafeEqual(mac, authenticate(this.#secret, 'proposal', content))) throw failure()
      const expected = comparison(this.#secret, content)
      if (candidate.comparison !== expected) throw failure()
      return { deviceKey: candidate.deviceKey, renewal, comparison: expected }
    } catch {
      throw failure()
    } finally {
      this.#secret.fill(0)
    }
  }

  cancel() {
    root()
    this.#spent = true
    this.#secret.fill(0)
  }
}
