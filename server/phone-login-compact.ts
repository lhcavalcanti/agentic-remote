import { createHash, createHmac, createPublicKey, diffieHellman, ECDH, hkdfSync, timingSafeEqual, type KeyObject } from 'node:crypto'

export type PhoneStartContext = { origin: string; device: string; issuer: string; epoch: string; generation: string }
const label = 'AgenticRemote.phone.compact-start.v1'
export const maximumPhoneSequence = 2 ** 48 - 1
const hash = (value: string) => createHash('sha256').update(value).digest()
const invalid = () => new Error('Invalid compact phone start')
function field(value: Buffer) {
  if (value.length > 65535) throw invalid()
  const size = Buffer.alloc(2)
  size.writeUInt16BE(value.length)
  return Buffer.concat([size, value])
}
function point(value: string) {
  const bytes = Buffer.from(value, 'base64url')
  if (bytes.length !== 65 || bytes[0] !== 4 || bytes.toString('base64url') !== value ||
    !ECDH.convertKey(bytes, 'prime256v1').equals(bytes)) throw invalid()
  return createPublicKey({ format: 'jwk', key: {
    kty: 'EC', crv: 'P-256', x: bytes.subarray(1, 33).toString('base64url'), y: bytes.subarray(33).toString('base64url'),
  } })
}
function publicPoint(key: KeyObject) {
  const { x, y } = createPublicKey(key).export({ format: 'jwk' })
  if (!x || !y) throw invalid()
  return Buffer.concat([Buffer.from([4]), Buffer.from(x, 'base64url'), Buffer.from(y, 'base64url')]).toString('base64url')
}
function tag(context: PhoneStartContext, key: KeyObject, deviceSide: boolean, prefix: Buffer) {
  if (prefix.length !== 14 || !/^[A-Za-z0-9_-]{43}$/.test(context.epoch) ||
    !/^[A-Za-z0-9_-]{43}$/.test(context.generation) ||
    publicPoint(key) !== (deviceSide ? context.device : context.issuer)) throw invalid()
  const origin = Buffer.from(context.origin, 'utf8')
  const issuer = hash(context.issuer), device = hash(context.device)
  const info = Buffer.concat([issuer, device, Buffer.from(context.epoch), Buffer.from(context.generation), origin].map(field))
  const secret = diffieHellman({ privateKey: key, publicKey: point(deviceSide ? context.issuer : context.device) })
  let derived: Buffer | undefined
  try {
    if (secret.length !== 32 || !secret.some(byte => byte !== 0)) throw invalid()
    derived = Buffer.from(hkdfSync('sha256', secret, Buffer.from(label), info, 32))
    return createHmac('sha256', derived)
      .update(Buffer.concat([Buffer.from([1]), field(origin), issuer, device, prefix])).digest().subarray(0, 18)
  } finally {
    secret.fill(0)
    derived?.fill(0)
  }
}

export function encodePhoneStart(context: PhoneStartContext, deviceKey: KeyObject, sequence: number, issued: number) {
  if (!Number.isSafeInteger(sequence) || sequence < 1 || sequence > maximumPhoneSequence ||
    !Number.isInteger(issued) || issued < 0 || issued > 0xffffffff) throw invalid()
  const bytes = Buffer.alloc(32)
  hash(context.device).copy(bytes, 0, 0, 4)
  bytes.writeUIntBE(sequence, 4, 6)
  bytes.writeUInt32BE(issued, 10)
  tag(context, deviceKey, true, bytes.subarray(0, 14)).copy(bytes, 14)
  return bytes.toString('base64url')
}

export function decodePhoneStart(state: string) {
  if (!/^[A-Za-z0-9_-]{43}$/.test(state)) return undefined
  const bytes = Buffer.from(state, 'base64url')
  if (bytes.length !== 32 || bytes.toString('base64url') !== state) return undefined
  const sequence = bytes.readUIntBE(4, 6)
  if (!sequence) return undefined
  return { prefix: bytes.subarray(0, 4).toString('hex'), sequence, issued: bytes.readUInt32BE(10) }
}

export function verifyPhoneStart(context: PhoneStartContext, issuerKey: KeyObject, state: string, now: number, accepted: number) {
  const value = decodePhoneStart(state)
  if (!value || !Number.isFinite(now) || value.prefix !== hash(context.device).subarray(0, 4).toString('hex') ||
    value.sequence <= accepted || value.issued * 1000 > now + 30_000 || (value.issued + 120) * 1000 <= now) return false
  return authenticatePhoneStart(context, issuerKey, state)
}

export function authenticatePhoneStart(context: PhoneStartContext, issuerKey: KeyObject, state: string) {
  const value = decodePhoneStart(state)
  if (!value || value.prefix !== hash(context.device).subarray(0, 4).toString('hex')) return false
  try {
    const bytes = Buffer.from(state, 'base64url')
    return timingSafeEqual(bytes.subarray(14), tag(context, issuerKey, false, bytes.subarray(0, 14)))
  } catch {
    return false
  }
}
