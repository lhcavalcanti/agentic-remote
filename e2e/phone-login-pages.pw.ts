import { expect, test } from '@playwright/test'
import Fastify from 'fastify'
import { generateKeyPairSync, randomBytes } from 'node:crypto'
import { mkdir, rm } from 'node:fs/promises'
import { resolve } from 'node:path'
import { Aes256Gcm, CipherSuite, DhkemP256HkdfSha256, HkdfSha256 } from '@hpke/core'
import { PhoneGrantLedger } from '../server/phone-login-ledger'
import { phoneDeviceAuthorities, phoneDeviceID } from '../server/phone-login-policy'
import { encodePhoneStart } from '../server/phone-login-compact'
import { phonePairingProposal, phonePairingProposalDigest } from '../server/phone-enrollment'
import { registerPhoneEnrollment } from '../server/phone-enrollment-routes'
import { registerPhoneLoginV2 } from '../server/phone-login-v2'
import { registerPhoneLogin } from '../server/phone-login'
import type { PhoneLoginIssuer } from '../server/phone-login-issuer'
import { registerHubOriginPolicy } from '../server/hub-routes'

for (const pairing of [false, true]) for (const scripts of [true, false])
for (const outcome of pairing ? ['paired', 'declined', 'expired'] as const : ['paired'] as const) {
  test(`${pairing ? 'QR pairing' : 'One-step sign-in'} ${outcome} ${scripts ? 'continues automatically' : 'has a working script-blocked fallback'}`,
    async ({ page }) => {
      const directory = resolve(`.phone-browser-test-${randomBytes(8).toString('hex')}`)
      await mkdir(directory, { mode: 0o700 })
      const app = Fastify(), ledger = new PhoneGrantLedger(directory)
      const origin = 'https://browser-4318.usw2.devtunnels.ms'
      registerHubOriginPolicy(app, {
        origins: new Set([origin, 'http://localhost', 'http://localhost:4318']), allowLoopback: false,
      })
      const host = generateKeyPairSync('ec', { namedCurve: 'prime256v1' })
      const phone = generateKeyPairSync('ec', { namedCurve: 'prime256v1' })
      const point = (key: typeof host.publicKey) => {
        const { x, y } = key.export({ format: 'jwk' })
        return Buffer.concat([Buffer.from([4]), Buffer.from(x!, 'base64url'), Buffer.from(y!, 'base64url')]).toString('base64url')
      }
      const issuerKey = point(host.publicKey), deviceKey = point(phone.publicKey)
      const selected = phoneDeviceAuthorities(JSON.stringify({
        version: 2, origin, username: 'fixture', provider: 'github', issuerPublicKey: issuerKey,
        devices: [{ key: deviceKey, epoch: randomBytes(32).toString('base64url'), renewal: true }],
      }), { origin, username: 'fixture', provider: 'github', issuerPublicKey: issuerKey })[0]
      const stored = await ledger.record(selected.binding, Date.now() + 86400000)
      let confirmed = !pairing, proposed = 0, checks = 0, minted = 0, completed = 0, forwarded = 0
      const issuer: PhoneLoginIssuer = {
        origin, issuerKey: host.privateKey, deviceKey, prepare: () => { throw new Error('Unexpected legacy flow') },
        v2: {
          ledger, device: async id => confirmed && id === selected.id ? selected : undefined,
          devices: async () => confirmed ? [selected] : [], inspect: async () => 'ok',
          ownerLoginCommand: '/usr/local/bin/devtunnel user login -d',
          precheck: async () => { checks++ },
          prepare: (_device, _trace, _pending, _renewal, prechecked) => ({
            issue: async () => {
              await prechecked
              minted++
              await ledger.record(selected.binding, Date.now() + 86400000)
              return { token: 'synthetic.browser.only', expires: Date.now() + 86400000 }
            },
          }),
        },
      }
      let path: string
      if (pairing) {
        const invitation = {
          version: 2 as const, origin, issuer: issuerKey, id: randomBytes(32).toString('base64url'),
          issued: Date.now(), expires: Date.now() + 300000, secret: randomBytes(32).toString('base64url'),
        }
        const proposal = phonePairingProposal('agenticremote-pair://invite#' +
          Buffer.from(JSON.stringify(invitation)).toString('base64url'), deviceKey)
        await registerPhoneEnrollment(app, issuer, {
          readInvite: async () => invitation,
          propose: async () => { proposed++ },
          status: async () => !confirmed ? { status: 'pending' } : outcome === 'paired' ?
            { status: 'paired', confirmedAt: Date.now(), proposal: phonePairingProposalDigest(proposal), epoch: selected.epoch } :
            { status: outcome },
        })
        const state = randomBytes(32).toString('base64url')
        const suite = new CipherSuite({ kem: new DhkemP256HkdfSha256(), kdf: new HkdfSha256(), aead: new Aes256Gcm() })
        const sender = await suite.createSenderContext({
          senderKey: await suite.kem.importKey('jwk', phone.privateKey.export({ format: 'jwk' }), false),
          recipientPublicKey: await suite.kem.importKey('jwk', host.publicKey.export({ format: 'jwk' })),
          info: Buffer.from(`AgenticRemote.phone.v2|pair-start|${origin}|${phoneDeviceID(deviceKey)}|${phoneDeviceID(issuerKey)}|${state}|${invitation.id}`),
        })
        const proof = Buffer.concat([Buffer.from(sender.enc), Buffer.from(await sender.seal(Buffer.from(JSON.stringify({
          sequence: 1, issued: Date.now(), proposal: phonePairingProposalDigest(proposal),
        }))))]).toString('base64url')
        path = `/api/phone-login/pair/${Buffer.from(JSON.stringify(proposal)).toString('base64url')}/${proof}/start?state=${state}`
      } else {
        const start = await registerPhoneLoginV2(app, issuer)
        await registerPhoneLogin(app, issuer, undefined, start?.start)
        path = '/api/phone-login/start?state=' + encodePhoneStart({
          origin, device: deviceKey, issuer: issuerKey, epoch: selected.epoch, generation: stored.generation,
        }, phone.privateKey, 1, Math.floor(Date.now() / 1000))
      }
      try {
        // Every private-origin request is intercepted locally; no live tunnel or account.
        await page.route(origin + '/**', async route => {
          const request = route.request(), url = new URL(request.url())
          const headers: Record<string, string> = { ...request.headers(), host: url.host }
          if (headers.origin) {
            expect(headers.origin).toBe(origin)
            headers.origin = 'http://localhost:4318'
            forwarded++
          }
          if (request.method() === 'POST') {
            const before = { proposed, minted }
            const denied = await app.inject({
              method: 'POST', url: url.pathname + url.search,
              headers: { ...headers, origin: 'https://localhost' },
              ...(request.postData() ? { payload: request.postData()! } : {}),
            })
            expect(denied.statusCode).toBe(403)
            expect(denied.json()).toEqual({ error: 'Origin is not allowed' })
            expect({ proposed, minted }).toEqual(before)
          }
          const result = await app.inject({
            method: request.method() as 'GET' | 'POST', url: url.pathname + url.search,
            headers, ...(request.postData() ? { payload: request.postData()! } : {}),
          })
          if (result.statusCode === 302 || result.statusCode === 303) {
            expect(String(result.headers.location)).toContain('agenticremote-login://phone/v2-complete#')
            completed++
            await route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: '<p>Connected</p>' })
            return
          }
          const responseHeaders = Object.fromEntries(Object.entries(result.headers).map(([key, value]) => [key, String(value)]))
          if (!scripts && responseHeaders['content-security-policy']) {
            responseHeaders['content-security-policy'] = responseHeaders['content-security-policy'].replace(/script-src [^;]+/, "script-src 'none'")
          }
          await route.fulfill({ status: result.statusCode, headers: responseHeaders, body: result.body })
        })
        await page.goto(origin + path)
        if (pairing) {
          if (!scripts) await page.getByRole('button', { name: 'Continue pairing' }).click()
          await expect.poll(() => proposed).toBe(1)
          await expect.poll(() => checks).toBe(1)
          expect(minted).toBe(0)
          confirmed = true
          if (!scripts) await page.getByRole('button', { name: 'Continue pairing' }).click()
        } else if (!scripts) {
          await page.getByRole('button', { name: 'Connect if this page does not continue' }).click()
        }
        if (outcome !== 'paired') {
          await expect(page.getByRole('status')).toContainText(outcome === 'declined' ? 'Declined on your computer' : 'Pairing code expired')
          expect(minted).toBe(0)
          expect(completed).toBe(0)
          expect(forwarded).toBeGreaterThan(0)
          return
        }
        await expect.poll(() => completed).toBe(1)
        expect(minted).toBe(1)
        expect(forwarded).toBeGreaterThan(0)
      } finally {
        await app.close()
        await rm(directory, { recursive: true, force: true })
      }
    })
}
