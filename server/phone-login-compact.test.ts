import { createHash, generateKeyPairSync, randomBytes } from 'node:crypto'
import Fastify from 'fastify'
import { describe, expect, it } from 'vitest'
import { encodePhoneStart, decodePhoneStart, verifyPhoneStart } from './phone-login-compact.js'
import { registerPhoneLogin } from './phone-login.js'

const host = generateKeyPairSync('ec', { namedCurve: 'prime256v1' })
const device = generateKeyPairSync('ec', { namedCurve: 'prime256v1' })
function point(key: typeof host.publicKey) {
  const { x, y } = key.export({ format: 'jwk' })
  return Buffer.concat([Buffer.from([4]), Buffer.from(x!, 'base64url'), Buffer.from(y!, 'base64url')]).toString('base64url')
}
const fresh = () => randomBytes(32).toString('base64url')
const origin = 'https://synthetic-4318.usw2.devtunnels.ms'
const context = { origin, device: point(device.publicKey), issuer: point(host.publicKey), epoch: fresh(), generation: fresh() }
const issued = Math.floor(Date.now() / 1000)

describe('compact adaptive private phone start', () => {
  it('uses static agreement symmetrically and preserves the exact legacy 43-character shape', () => {
    const state = encodePhoneStart(context, device.privateKey, 7, issued)
    expect(state).toMatch(/^[A-Za-z0-9_-]{43}$/)
    expect(decodePhoneStart(state)).toEqual({
      prefix: createHash('sha256').update(context.device).digest('hex').slice(0, 8), sequence: 7, issued,
    })
    expect(verifyPhoneStart(context, host.privateKey, state, issued * 1000, 6)).toBe(true)
    expect(verifyPhoneStart(context, host.privateKey, state, issued * 1000, 7)).toBe(false)
  })

  it.each(['origin', 'device', 'issuer', 'epoch', 'generation'] as const)('rejects a different %s without weakening legacy fallback', field => {
    const state = encodePhoneStart(context, device.privateKey, 1, issued)
    const changed = { ...context, [field]: field === 'origin' ? 'https://other-4318.usw2.devtunnels.ms' :
      field === 'issuer' || field === 'device' ? point(generateKeyPairSync('ec', { namedCurve: 'prime256v1' }).publicKey) : fresh() }
    expect(verifyPhoneStart(changed, host.privateKey, state, issued * 1000, 0)).toBe(false)
  })

  it('rejects changed bytes, noncanonical states, expiry and excessive future skew', () => {
    const state = encodePhoneStart(context, device.privateKey, 1, issued)
    const changed = Buffer.from(state, 'base64url')
    changed[31] ^= 1
    expect(verifyPhoneStart(context, host.privateKey, changed.toString('base64url'), issued * 1000, 0)).toBe(false)
    expect(verifyPhoneStart(context, host.privateKey, state, (issued + 120) * 1000, 0)).toBe(false)
    expect(verifyPhoneStart(context, host.privateKey, state, (issued - 31) * 1000, 0)).toBe(false)
    expect(decodePhoneStart(state + '=')).toBeUndefined()
    expect(decodePhoneStart('_'.repeat(43))).toBeUndefined()
  })

  it('accepts the maximum sequence and refuses wrapping or invalid Unix seconds', () => {
    const state = encodePhoneStart(context, device.privateKey, 2 ** 48 - 1, issued)
    expect(decodePhoneStart(state)?.sequence).toBe(2 ** 48 - 1)
    for (const sequence of [0, -1, 1.5, 2 ** 48]) {
      expect(() => encodePhoneStart(context, device.privateKey, sequence, issued)).toThrow()
    }
    expect(() => encodePhoneStart(context, device.privateKey, 1, 2 ** 32)).toThrow()
  })

  it('is accepted by the real unchanged legacy start handler, not a compatibility mock', async () => {
    const app = Fastify()
    try {
      await registerPhoneLogin(app, {
        origin, deviceKey: context.device, issuerKey: host.privateKey,
        prepare: () => { throw new Error('A start GET must never prepare a grant') },
      })
      const state = encodePhoneStart(context, device.privateKey, 7, issued)
      const result = await app.inject(`/api/phone-login/start?state=${state}`)
      expect(result.statusCode).toBe(302)
      expect(result.headers.location).toMatch(/^agenticremote-login:\/\/phone\/challenge#/)
      expect((await app.inject(`/api/phone-login/start?state=${state}&version=2`)).statusCode).toBe(400)
    } finally {
      await app.close()
    }
  })
})
