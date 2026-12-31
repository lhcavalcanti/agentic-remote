import { createHash, ECDH } from 'node:crypto'
import { z } from 'zod'

export const phoneDeviceMetadataFields = {
  name: z.string().trim().min(1).max(64)
    .refine(value => Array.from(value).every(character => character.charCodeAt(0) >= 32 && character.charCodeAt(0) !== 127)).optional(),
  pairedAt: z.string().datetime().optional(),
}

const policy = z.strictObject({
  version: z.literal(2),
  origin: z.string().max(128),
  username: z.string().min(1).max(320),
  provider: z.string().min(1).max(64),
  issuerPublicKey: z.string().length(87),
  devices: z.array(z.strictObject({
    key: z.string().length(87),
    epoch: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
    renewal: z.boolean().default(false),
    ...phoneDeviceMetadataFields,
  })).max(32),
})
type Identity = Pick<z.infer<typeof policy>, 'origin' | 'username' | 'provider' | 'issuerPublicKey'>
export type PhoneDeviceAuthority = {
  id: string; key: string; epoch: string; renewal: boolean; binding: string; revision: string
}
export const phoneDeviceID = (key: string) => createHash('sha256').update(key).digest('hex')

// Call only with bytes read from the root-trusted operator file. Parsing a
// hub-user document, query or ledger never grants enrollment or renewal.
export function phoneDeviceAuthorities(source: string, expected: Identity): PhoneDeviceAuthority[] {
  try {
    if (source.length > 16384) throw new Error()
    const parsed = policy.parse(JSON.parse(source))
    if (parsed.origin !== expected.origin || parsed.username !== expected.username ||
      parsed.provider !== expected.provider || parsed.issuerPublicKey !== expected.issuerPublicKey) throw new Error()
    const seen = new Set<string>()
    const prefixes = new Set<string>()
    for (const device of parsed.devices) {
      const point = Buffer.from(device.key, 'base64url')
      const prefix = phoneDeviceID(device.key).slice(0, 8)
      if (seen.has(device.key) || prefixes.has(prefix) || device.key === parsed.issuerPublicKey || point.length !== 65 || point[0] !== 4 ||
        point.toString('base64url') !== device.key || !ECDH.convertKey(point, 'prime256v1').equals(point)) throw new Error()
      seen.add(device.key)
      prefixes.add(prefix)
    }
    return parsed.devices.map(device => {
      const binding = phoneDeviceID(JSON.stringify([
        parsed.origin, parsed.username, parsed.provider, parsed.issuerPublicKey, device.key, device.epoch,
      ]))
      return { id: phoneDeviceID(device.key), key: device.key, epoch: device.epoch, renewal: device.renewal, binding,
        revision: phoneDeviceID(JSON.stringify([binding, device.renewal])) }
    })
  } catch {
    throw new Error('Phone device policy unavailable')
  }
}

export function phoneDeviceAuthority(source: string, expected: Identity, id: string): PhoneDeviceAuthority | undefined {
  if (!/^[0-9a-f]{64}$/.test(id)) throw new Error('Phone device policy unavailable')
  return phoneDeviceAuthorities(source, expected).find(device => device.id === id)
}
