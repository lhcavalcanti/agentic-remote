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
const compactPrefix = 'ARPHONE:'
const alphabet = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:'
const privateAddress = /^https:\/\/([a-z0-9](?:[a-z0-9-]{0,55}[a-z0-9])?)-([1-9][0-9]{0,4})\.([a-z][a-z0-9]{0,14})\.devtunnels\.ms$/

function base45(bytes: Buffer): string {
  let result = ''
  for (let index = 0; index < bytes.length; index += 2) {
    const pair = index + 1 < bytes.length
    const value = pair ? bytes[index] * 256 + bytes[index + 1] : bytes[index]
    result += alphabet[value % 45] + alphabet[Math.floor(value / 45) % 45]
    if (pair) result += alphabet[Math.floor(value / 2025)]
  }
  return result
}
function unbase45(text: string): Buffer {
  if (!text || text.length % 3 === 1 || text.length > 270) throw failure()
  const bytes: number[] = []
  for (let index = 0; index < text.length; index += 3) {
    const digits = [...text.slice(index, index + 3)].map(character => alphabet.indexOf(character))
    if (digits.some(value => value < 0)) throw failure()
    const value = digits[0] + digits[1] * 45 + (digits[2] ?? 0) * 2025
    if (digits.length === 3) {
      if (value > 65535) throw failure()
      bytes.push(value >> 8, value & 255)
    } else {
      if (value > 255) throw failure()
      bytes.push(value)
    }
  }
  const result = Buffer.from(bytes)
  if (base45(result) !== text) throw failure()
  return result
}
function compact(invite: z.infer<typeof invitation>): string | undefined {
  const match = privateAddress.exec(invite.origin)
  if (!match || !Number.isInteger(invite.issued / 1000) || !Number.isInteger(invite.expires / 1000) ||
    invite.issued < 0 || invite.issued / 1000 > 0xffffffff) return undefined
  const [, id, port, cluster] = match
  const ttl = (invite.expires - invite.issued) / 1000
  if (Number(port) > 65535 || id.length + port.length + 1 > 63 || ttl < 1 || ttl > 300) throw failure()
  const head = Buffer.alloc(10)
  head[0] = 1
  head.writeUInt32BE(invite.issued / 1000, 1)
  head.writeUInt16BE(ttl, 5)
  head.writeUInt16BE(Number(port), 7)
  head[9] = id.length
  const bytes = Buffer.concat([
    head, Buffer.from(id, 'ascii'), Buffer.from([cluster.length]), Buffer.from(cluster, 'ascii'),
    Buffer.from(invite.id, 'base64url'), Buffer.from(invite.secret, 'base64url'),
    ECDH.convertKey(Buffer.from(invite.issuer, 'base64url'), 'prime256v1', undefined, undefined, 'compressed'),
  ])
  try { return compactPrefix + base45(bytes) } finally { bytes.fill(0) }
}
export function phonePairingQrInvitation(qr: string): z.infer<typeof invitation> {
  try {
    if (qr.length > 4096) throw failure()
    let value: unknown
    if (qr.startsWith(compactPrefix)) {
      const bytes = unbase45(qr.slice(compactPrefix.length))
      try {
        let cursor = 0
        const take = (length: number) => {
          if (cursor + length > bytes.length) throw failure()
          const result = bytes.subarray(cursor, cursor + length); cursor += length
          return result
        }
        if (take(1)[0] !== 1) throw failure()
        const issued = take(4).readUInt32BE() * 1000, ttl = take(2).readUInt16BE(), port = take(2).readUInt16BE()
        const idLength = take(1)[0]
        if (idLength < 1 || idLength > 57) throw failure()
        const id = take(idLength).toString('utf8'), clusterLength = take(1)[0]
        if (clusterLength < 1 || clusterLength > 15 || ttl < 1 || ttl > 300 || port < 1) throw failure()
        const cluster = take(clusterLength).toString('utf8')
        const identifier = take(32).toString('base64url'), secret = take(32).toString('base64url'), compressed = take(33)
        if (cursor !== bytes.length || ![2, 3].includes(compressed[0])) throw failure()
        const issuer = ECDH.convertKey(compressed, 'prime256v1')
        if (!ECDH.convertKey(issuer, 'prime256v1', undefined, undefined, 'compressed').equals(compressed)) throw failure()
        const address = `https://${id}-${port}.${cluster}.devtunnels.ms`
        const match = privateAddress.exec(address)
        if (!match || match[1] !== id || match[3] !== cluster || id.length + String(port).length + 1 > 63) throw failure()
        value = { version: 2, id: identifier, origin: address, issuer: issuer.toString('base64url'), secret, issued, expires: issued + ttl * 1000 }
      } finally { bytes.fill(0) }
    } else {
      if (!qr.startsWith(prefix)) throw failure()
      const encoded = qr.slice(prefix.length), bytes = Buffer.from(encoded, 'base64url')
      if (bytes.toString('base64url') !== encoded) throw failure()
      value = JSON.parse(bytes.toString('utf8'))
    }
    const invite = invitation.parse(value)
    if (!Number.isSafeInteger(invite.issued) || invite.issued < 0 || !Number.isSafeInteger(invite.expires) ||
      invite.expires <= invite.issued || invite.expires - invite.issued > 300_000) throw failure()
    for (const key of [invite.id, invite.secret]) {
      const bytes = Buffer.from(key, 'base64url')
      if (bytes.length !== 32 || bytes.toString('base64url') !== key) throw failure()
    }
    checkedPoint(invite.issuer)
    return invite
  } catch { throw failure() }
}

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
    const invite = phonePairingQrInvitation(qr)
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

  constructor(address: string, issuer: string, now?: number) {
    root()
    try {
      checkedPoint(issuer)
      const issued = now ?? Math.floor(Date.now() / 1000) * 1000
      this.#invite = invitation.omit({ secret: true }).parse({
        version: 2, id: randomBytes(32).toString('base64url'), origin: address, issuer, issued, expires: issued + 300_000,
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
    const value = {
      ...this.#invite, secret: this.#secret.toString('base64url'),
    }
    return compact(value) ?? prefix + Buffer.from(JSON.stringify(value)).toString('base64url')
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
