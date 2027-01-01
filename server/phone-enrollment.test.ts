import { createECDH, createHash, generateKeyPairSync } from 'node:crypto'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PhonePairingInvitation, phonePairingProposal, phonePairingProposalDigest, phonePairingQrInvitation } from './phone-enrollment.js'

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
  it('matches the independent native compact QR, HMAC and canonical proposal-digest vector', () => {
    const qr = 'ARPHONE:380/E9100UP5K.R7WE QETX504E ND7%E43FZ249E4SP42$4L35+E5EQ5X$5746QF60R6J%6%47CG7VR75*7100KB0*M0DY0W016C1PN1:Y1I12$C2BO2UZ2423ND3.O3G 3KJ0M03WVUZQ5J49S*N/:SIYKGTU%J0*EG1XTTFK8HKF$81EJF3'
    const phone = createECDH('prime256v1')
    phone.setPrivateKey(Buffer.from('00'.repeat(31) + '02', 'hex'))
    const invitation = phonePairingQrInvitation(qr)
    expect(invitation).toMatchObject({ origin: 'https://test-work-4317.usw2.devtunnels.ms', issued: 1_800_000_000_000, expires: 1_800_000_300_000 })
    const proposal = phonePairingProposal(qr, phone.getPublicKey().toString('base64url'))
    expect(proposal.mac).toBe('XKN7mmfWsoWYSaCkn4gScH0O4iP6WffKsT_AixpbFPI')
    expect(proposal.comparison).toBe('1426-5289-2928')
    expect(phonePairingProposalDigest(proposal)).toBe('d92521458d2fd86e27172dcbfa4b0c6defdb092e25d691bceedd67f64a6f41bf')
  })
  it('quantizes real root invitations before HMAC and emits a full-strength compact private QR', () => {
    vi.spyOn(Date, 'now').mockReturnValue(1_800_000_000_123)
    const address = `https://${'a'.repeat(57)}-65535.${'a'.repeat(15)}.devtunnels.ms`
    const invite = new PhonePairingInvitation(address, issuer)
    expect(invite.metadata).toMatchObject({ issued: 1_800_000_000_000, expires: 1_800_000_300_000 })
    const qr = invite.qrText()
    expect(qr).toMatch(/^ARPHONE:[0-9A-Z $%*+\-./:]+$/)
    expect(qr.length).toBeLessThanOrEqual(278)
    const decoded = phonePairingQrInvitation(qr)
    expect(decoded).toMatchObject(invite.metadata)
    expect(Buffer.from(decoded.id, 'base64url')).toHaveLength(32)
    expect(Buffer.from(decoded.secret, 'base64url')).toHaveLength(32)
    const candidate = phonePairingProposal(qr, device)
    expect(invite.confirm(candidate, false, 1_800_000_000_124).deviceKey).toBe(device)
  })

  it('retains JSON QR decoding and exact arbitrary-millisecond transcripts', () => {
    const invite = new PhonePairingInvitation(origin, issuer, 1234)
    expect(invite.qrText()).toMatch(/^agenticremote-pair:/)
    const candidate = phonePairingProposal(invite.qrText(), device)
    expect(invite.confirm(candidate, false, 1235).deviceKey).toBe(device)
  })

  it.each(['ARPHONE:0', 'ARPHONE::::', 'ARPHONE:aa', 'ARPHONE:0000', 'ARPHONE:00='])(
    'rejects malformed and noncanonical compact encoding: %s', qr => {
      expect(() => phonePairingProposal(qr, device)).toThrow('Phone pairing unavailable')
    })

  it('authenticates the whole proposed device and keeps renewal off by default', () => {
    const invite = new PhonePairingInvitation(origin, issuer, 1000)
    const qr = invite.qrText()
    const proposal = phonePairingProposal(qr, device)
    expect(invite.confirm(proposal, false, 1001)).toEqual({ deviceKey: device, renewal: false, comparison: proposal.comparison })
    expect(JSON.stringify(proposal)).not.toContain(phonePairingQrInvitation(qr).secret)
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
