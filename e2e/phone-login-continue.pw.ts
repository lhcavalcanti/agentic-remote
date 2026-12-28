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
  let release = () => {}
  const held = new Promise<void>((resolve) => { release = resolve })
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

    let target = { x: 0, y: 0, width: 0, height: 0 }
    // Playwright waits for a pending navigation before querying the page, so
    // the page reports its own state, after the first submit and once more
    // after a second tap and a submission that bypasses the button.
    const reports: { disabled: boolean; status: string | null }[] = []
    let tapped = () => {}
    const secondTap = new Promise<void>((resolve) => { tapped = resolve })
    await page.exposeBinding('reportContinue', async (_source, state: typeof reports[number]) => {
      reports.push(state)
      if (reports.length === 1) {
        await expect.poll(() => approvals).toBe(1)
        await page.mouse.click(target.x + target.width / 2, target.y + target.height / 2)
        tapped()
      }
    })
    await page.addInitScript(() => {
      const report = () => (window as unknown as {
          reportContinue: (state: { disabled: boolean; status: string | null }) => Promise<void>
      }).reportContinue({
        disabled: document.querySelector('button')!.disabled,
        status: document.getElementById('status')!.textContent,
      })
      addEventListener('submit', () => {
        setTimeout(report)
        setTimeout(() => {
          document.querySelector('form')!.requestSubmit()
          void report()
        }, 1000)
      }, { once: true })
    })

    const errors: string[] = []
    // The browser's own first request must end with the answer, not be
    // cancelled by the second tap.
    const outcomes: string[] = []
    page.on('requestfinished', async (request) => {
      if (request.url().endsWith('/api/phone-login/approve')) outcomes.push(`finished ${(await request.response())?.status()}`)
    })
    page.on('requestfailed', (request) => {
      if (request.url().endsWith('/api/phone-login/approve')) outcomes.push(`failed ${request.failure()?.errorText}`)
    })
    page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()) })
    await page.setExtraHTTPHeaders({ 'x-agentic-phone-proof': proof.toString('base64url') })
    const { port } = server.server.address() as AddressInfo
    await page.goto(`http://127.0.0.1:${port}/api/phone-login/confirm?state=${state}`)

    // Hold each Continue POST, as a slow hub does, then send it on to the hub.
    // Chromium aborts a redirect to the app's custom scheme, so the test reads
    // the hub's answer itself and answers the browser's request with a page.
    let answer = (_answer: { status: number; location: string }) => {}
    const answered = new Promise<{ status: number; location: string }>((resolve) => { answer = resolve })
    await page.route('**/api/phone-login/approve', async (route) => {
      approvals += 1
      await held
      const response = await route.fetch({ maxRedirects: 0 })
      answer({ status: response.status(), location: response.headers().location ?? '' })
      await route.fulfill({ status: 200, contentType: 'text/html', body: '' })
    })
    const button = page.getByRole('button', { name: 'Continue to Agentic Remote' })
    await expect(page.getByRole('status')).toHaveText('')
    target = (await button.boundingBox())!
    // A locator click waits for the navigation it starts, which stays held.
    await page.mouse.click(target.x + target.width / 2, target.y + target.height / 2)
    await secondTap
    await expect.poll(() => reports.length).toBe(2)
    const progress = { disabled: true, status: 'Connecting… Keep this page open; this can take a few seconds.' }
    expect(reports).toEqual([progress, progress])
    await new Promise((resolve) => setTimeout(resolve, 500))
    expect(approvals).toBe(1)
    expect(errors).toEqual([])

    // The first POST survived the second tap and carries the device-bound grant.
    release()
    const { status, location } = await answered
    await expect.poll(() => outcomes).toEqual(['finished 200'])
    expect(status).toBe(303)
    const prefix = 'agenticremote-login://phone/complete#'
    expect(location.startsWith(prefix)).toBe(true)
    const sealed = Buffer.from(location.slice(prefix.length), 'base64url')
    const complete = await suite.createRecipientContext({
      recipientKey, senderPublicKey, enc: sealed.subarray(0, 65), info: info('complete', nonce),
    })
    expect(Buffer.from(await complete.open(sealed.subarray(65))).toString()).toBe('synthetic.fixture.only')
    expect(approvals).toBe(1)
  } finally {
    release()
    await server.close()
  }
})
