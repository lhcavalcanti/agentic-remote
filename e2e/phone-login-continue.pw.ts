import { expect, test } from '@playwright/test'
import Fastify from 'fastify'
import { generateKeyPairSync, randomBytes, type KeyObject } from 'node:crypto'
import type { AddressInfo } from 'node:net'
import { Aes256Gcm, CipherSuite, DhkemP256HkdfSha256, HkdfSha256 } from '@hpke/core'
import { registerPhoneLogin } from '../server/phone-login'

const origin = 'https://example-4317.usw2.devtunnels.ms'
const suite = new CipherSuite({ kem: new DhkemP256HkdfSha256(), kdf: new HkdfSha256(), aead: new Aes256Gcm() })
const point = (key: KeyObject) => {
  const { x, y } = key.export({ format: 'jwk' })
  return Buffer.concat([Buffer.of(4), Buffer.from(x!, 'base64url'), Buffer.from(y!, 'base64url')])
}
const keyPair = () => generateKeyPairSync('ec', { namedCurve: 'prime256v1' })

// The Continue page a paired iPhone opens, as the hub serves it.
test('Continue shows progress at once and sends the approval only once', async ({ page }) => {
  const server = Fastify()
  const issuerKey = keyPair()
  const device = keyPair()
  let approvals = 0
  await registerPhoneLogin(server, {
    origin, issuerKey: issuerKey.privateKey, deviceKey: point(device.publicKey).toString('base64url'),
    prepare: () => ({ issue: async () => 'synthetic.fixture.only' }),
  })
  await server.listen({ host: '127.0.0.1', port: 0 })
  try {
    const state = randomBytes(32).toString('base64url')
    const info = (purpose: string, nonce = '') =>
      Buffer.from(`AgenticRemote.phone.v1|${purpose}|${origin}|${state}|${nonce}`)
    const senderPublicKey = await suite.kem.importKey('raw', Uint8Array.from(point(issuerKey.publicKey)).buffer)
    const recipientKey = await suite.kem.importKey('jwk', device.privateKey.export({ format: 'jwk' }), false)
    const started = await server.inject({ url: `/api/phone-login/start?state=${state}` })
    const box = Buffer.from(String(started.headers.location).split('#')[1]!, 'base64url')
    const challenge = await suite.createRecipientContext({
      recipientKey, senderPublicKey, enc: box.subarray(0, 65), info: info('challenge'),
    })
    const nonce = Buffer.from(await challenge.open(box.subarray(65))).toString()
    const sender = await suite.createSenderContext({
      senderKey: recipientKey, recipientPublicKey: senderPublicKey, info: info('proof', nonce),
    })
    const proof = Buffer.concat([Buffer.from(sender.enc), Buffer.from(await sender.seal(Buffer.from('connect')))])

    const errors: string[] = []
    page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()) })
    await page.setExtraHTTPHeaders({ 'x-agentic-phone-proof': proof.toString('base64url') })
    const { port } = server.server.address() as AddressInfo
    await page.goto(`http://127.0.0.1:${port}/api/phone-login/confirm?state=${state}`)

    // Count each Continue POST and answer 204, which leaves this page on screen
    // with nothing pending, so only the page itself can stop a second POST.
    await page.route('**/api/phone-login/approve', async (route) => {
      approvals += 1
      await route.fulfill({ status: 204 })
    })
    const button = page.getByRole('button', { name: 'Continue to Agentic Remote' })
    const status = page.getByRole('status')
    await expect(status).toBeHidden()
    await button.click()
    await expect(button).toBeDisabled()
    await expect(status).toHaveText('Connecting… Keep this page open; this can take a few seconds.')
    await expect.poll(() => approvals).toBe(1)

    // A second tap, and a submission that bypasses the disabled button.
    await button.click({ force: true })
    await page.evaluate(() => document.querySelector('form')!.requestSubmit())
    await page.waitForTimeout(500)
    expect(approvals).toBe(1)
    expect(errors).toEqual([])
  } finally {
    await server.close()
  }
})
