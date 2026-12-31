import { createHash, generateKeyPairSync } from 'node:crypto'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PhonePairingInvitation, phonePairingProposal, phonePairingProposalDigest } from './phone-enrollment.js'

vi.mock('node:os', () => ({ platform: () => 'linux' }))
function point() {
  const { publicKey } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' })
  const { x, y } = publicKey.export({ format: 'jwk' })
  return Buffer.concat([Buffer.from([4]), Buffer.from(x!, 'base64url'), Buffer.from(y!, 'base64url')]).toString('base64url')
}
const origin = 'https://synthetic-4318.usw2.devtunnels.ms'
const issuer = point()
const device = point()
beforeEach(() => { vi.spyOn(process, 'getuid').mockReturnValue(0) })
afterEach(() => { vi.restoreAllMocks() })

describe('root-confirmed QR transcript', () => {
  it('authenticates the whole proposed device and keeps renewal off by default', () => {
    const invite = new PhonePairingInvitation(origin, issuer, 1000)
    const qr = invite.qrText()
    const proposal = phonePairingProposal(qr, device)
    expect(invite.confirm(proposal, false, 1001)).toEqual({ deviceKey: device, renewal: false, comparison: proposal.comparison })
    expect(JSON.stringify(proposal)).not.toContain(JSON.parse(
      Buffer.from(qr.split('#')[1], 'base64url').toString()).secret)
    expect(() => invite.confirm(proposal, true, 1002)).toThrow('Phone pairing unavailable')
  })

  it.each(['origin', 'issuer', 'deviceKey', 'mac', 'comparison'] as const)('rejects substituted %s and spends an unclear confirmation', field => {
    const invite = new PhonePairingInvitation(origin, issuer, 1000)
    const proposal = phonePairingProposal(invite.qrText(), device)
    const changed = { ...proposal, [field]: field === 'deviceKey' || field === 'issuer' ? point() : 'different' }
    expect(() => invite.confirm(changed, true, 1001)).toThrow('Phone pairing unavailable')
    expect(() => invite.confirm(proposal, true, 1002)).toThrow('Phone pairing unavailable')
  })

  it('requires root, expires after five minutes, and rejects root clock rollback', () => {
    vi.spyOn(process, 'getuid').mockReturnValue(501)
    expect(() => new PhonePairingInvitation(origin, issuer, 1000)).toThrow('Phone pairing unavailable')
    vi.spyOn(process, 'getuid').mockReturnValue(0)
    for (const now of [999, 301000]) {
      const invite = new PhonePairingInvitation(origin, issuer, 1000)
      const proposal = phonePairingProposal(invite.qrText(), device)
      expect(() => invite.confirm(proposal, true, now)).toThrow('Phone pairing unavailable')
    }
  })

  it('returns the computed comparison after authenticating the full transcript without pretending the operator typed it', () => {
    const invite = new PhonePairingInvitation(origin, issuer, 1000)
    const proposal = phonePairingProposal(invite.qrText(), device)
    expect(proposal.comparison).toMatch(/^[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}$/)
    expect(invite.confirm(proposal, true, 1001)).toEqual({ deviceKey: device, renewal: true, comparison: proposal.comparison })
    const cancelled = new PhonePairingInvitation(origin, issuer, 1000)
    const pending = phonePairingProposal(cancelled.qrText(), device)
    cancelled.cancel()
    expect(() => cancelled.confirm(pending, false, 1001)).toThrow('Phone pairing unavailable')
  })

  it('defines the native-compatible public proposal digest as exactly seven fixed array elements', () => {
    const invite = new PhonePairingInvitation(origin, issuer, 1000)
    const candidate = phonePairingProposal(invite.qrText(), device)
    const canonical = [candidate.version, candidate.id, candidate.origin, candidate.issuer, candidate.deviceKey, candidate.mac, candidate.comparison]
    const expected = createHash('sha256').update(JSON.stringify(canonical)).digest('hex')
    expect(phonePairingProposalDigest(candidate)).toBe(expected)
    expect(phonePairingProposalDigest(Object.fromEntries(Object.entries(candidate).reverse()) as typeof candidate)).toBe(expected)
    for (const field of ['id', 'origin', 'issuer', 'deviceKey', 'mac', 'comparison'] as const) {
      const replacement = field === 'issuer' || field === 'deviceKey' ? point() : field === 'origin' ?
        'https://other-4318.usw2.devtunnels.ms' : field === 'comparison' ? 'AAAA-BBBB-CCCC' : 'a'.repeat(43)
      expect(phonePairingProposalDigest({ ...candidate, [field]: replacement })).not.toBe(expected)
    }
    expect(() => phonePairingProposalDigest({ ...candidate, issued: 1000 } as typeof candidate)).toThrow()
    invite.cancel()
  })
})
