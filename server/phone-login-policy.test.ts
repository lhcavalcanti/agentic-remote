import { createHash, generateKeyPairSync } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { phoneDeviceAuthority } from './phone-login-policy.js'

function point() {
  const { publicKey } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' })
  const { x, y } = publicKey.export({ format: 'jwk' })
  return Buffer.concat([Buffer.from([4]), Buffer.from(x!, 'base64url'), Buffer.from(y!, 'base64url')]).toString('base64url')
}
const issuerPublicKey = point()
const deviceKey = point()
const id = createHash('sha256').update(deviceKey).digest('hex')
const profile = { origin: 'https://fixture-4318.usw2.devtunnels.ms', issuerPublicKey, username: 'synthetic', provider: 'GitHub' }
const epoch = 'a'.repeat(43)
const policy = { version: 2, ...profile, devices: [{ key: deviceKey, epoch }] }

describe('root phone device policy', () => {
  it('keeps renewal off unless this exact device is explicitly permitted', () => {
    expect(phoneDeviceAuthority(JSON.stringify(policy), profile, id)?.renewal).toBe(false)
    const permitted = { ...policy, devices: [{ key: deviceKey, epoch, renewal: true }] }
    expect(phoneDeviceAuthority(JSON.stringify(permitted), profile, id)?.renewal).toBe(true)
    expect(phoneDeviceAuthority(JSON.stringify(permitted), profile, 'b'.repeat(64))).toBeUndefined()
  })

  it('accepts phone names and pairing dates without changing sign-in permissions or identity', () => {
    const original = phoneDeviceAuthority(JSON.stringify(policy), profile, id)
    const named = { ...policy, devices: [{ key: deviceKey, epoch, name: 'Work iPhone',
      pairedAt: '2026-12-31T14:00:00.000Z' }] }
    expect(phoneDeviceAuthority(JSON.stringify(named), profile, id)).toEqual(original)
    named.devices[0].name = 'Travel iPhone'
    named.devices[0].pairedAt = '2026-12-30T14:00:00.000Z'
    expect(phoneDeviceAuthority(JSON.stringify(named), profile, id)).toEqual(original)
  })

  it.each([
    { name: '' }, { name: 'x'.repeat(65) }, { name: 'Bad\nname' },
    { pairedAt: 'not-a-date' }, { pairedAt: '2026-12-31T14:00:00+01:00' },
  ])('refuses invalid phone display metadata: %j', metadata => {
    expect(() => phoneDeviceAuthority(JSON.stringify({ ...policy,
      devices: [{ key: deviceKey, epoch, ...metadata }] }), profile, id))
      .toThrow('Phone device policy unavailable')
  })

  it.each([
    { origin: 'https://other-4318.usw2.devtunnels.ms' },
    { username: 'another-owner' },
    { provider: 'Microsoft' },
    { issuerPublicKey: point() },
    { devices: [{ key: issuerPublicKey, renewal: true }] },
    { devices: [{ key: deviceKey }, { key: deviceKey }] },
    { devices: [{ key: '_'.repeat(87) }] },
    { devices: [{ key: deviceKey, renewal: 'true' }] },
    { devices: [{ key: deviceKey, permission: true }] },
  ])('refuses mismatched or ambiguous authority: %j', change => {
    expect(() => phoneDeviceAuthority(JSON.stringify({ ...policy, ...change }), profile, id))
      .toThrow('Phone device policy unavailable')
  })

  it('changes the binding for a different device or issuer and the revision for permission removal', () => {
    const allowed = JSON.stringify({ ...policy, devices: [{ key: deviceKey, epoch, renewal: true }] })
    const first = phoneDeviceAuthority(allowed, profile, id)!
    const disabled = phoneDeviceAuthority(JSON.stringify(policy), profile, id)!
    expect(first.binding).toBe(disabled.binding)
    expect(first.revision).not.toBe(disabled.revision)
    const secondKey = point()
    const second = phoneDeviceAuthority(JSON.stringify({ ...policy, devices: [{ key: secondKey, epoch }] }),
      profile, createHash('sha256').update(secondKey).digest('hex'))!
    expect(second.binding).not.toBe(first.binding)
    const otherIssuer = point()
    const rebound = phoneDeviceAuthority(JSON.stringify({ ...policy, issuerPublicKey: otherIssuer }),
      { ...profile, issuerPublicKey: otherIssuer }, id)!
    expect(rebound.binding).not.toBe(first.binding)
  })

  it('does not invalidate one phone when another phone is added or changed', () => {
    const first = phoneDeviceAuthority(JSON.stringify(policy), profile, id)!
    const other = { key: point(), epoch, renewal: true }
    const extended = { ...policy, devices: [other, ...policy.devices] }
    expect(phoneDeviceAuthority(JSON.stringify(extended), profile, id)).toEqual(first)
    other.renewal = false
    expect(phoneDeviceAuthority(JSON.stringify(extended), profile, id)).toEqual(first)
  })

  it('invalidates an old enrollment even when the same public key is added again', () => {
    const enrolled = { ...policy, devices: [{ key: deviceKey, epoch: 'a'.repeat(43), renewal: true }] }
    const first = phoneDeviceAuthority(JSON.stringify(enrolled), profile, id)!
    const removed = { ...policy, devices: [] }
    expect(phoneDeviceAuthority(JSON.stringify(removed), profile, id)).toBeUndefined()
    enrolled.devices[0].epoch = 'b'.repeat(43)
    const replacement = phoneDeviceAuthority(JSON.stringify(enrolled), profile, id)!
    expect(replacement.binding).not.toBe(first.binding)
    expect(replacement.revision).not.toBe(first.revision)
  })
})
