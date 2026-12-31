import { generateKeyPairSync, randomBytes } from 'node:crypto'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { it, expect } from 'vitest'
import { phonePairingProposal } from './phone-enrollment.js'

it.runIf(process.env.APPLE_PHONE_CHECKS === '1')('native scanning authenticates the full invitation transcript and rejects unsafe codes', async () => {
  const { publicKey } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' })
  const { x, y } = publicKey.export({ format: 'jwk' })
  const issuer = Buffer.concat([Buffer.from([4]), Buffer.from(x!, 'base64url'), Buffer.from(y!, 'base64url')]).toString('base64url')
  const now = Date.now()
  const invitation = {
    version: 2, id: randomBytes(32).toString('base64url'), origin: 'https://fixture-4318.usw2.devtunnels.ms',
    issuer, issued: now, expires: now + 300_000, secret: randomBytes(32).toString('base64url'),
  }
  const qr = (value: unknown) => 'agenticremote-pair://invite#' + Buffer.from(JSON.stringify(value)).toString('base64url')
  const valid = qr(invitation)
  const child = spawn('apple/.build/debug/LoginChecks', ['--phone-pair'], { stdio: ['pipe', 'pipe', 'pipe'], timeout: 20_000 })
  const exit = once(child, 'close')
  let output = '', diagnostic = ''
  child.stdout.on('data', data => { output += data.toString() })
  child.stderr.on('data', data => { diagnostic += data.toString() })
  child.stdin.end([
    valid, qr({ ...invitation, origin: 'https://fixture.example.com' }),
    qr({ ...invitation, expires: now + 300_001 }),
    qr({ ...invitation, issued: now - 400_000, expires: now - 100_000 }),
    valid + '=', qr({ ...invitation, secret: 'bad' }),
  ].join('\n') + '\n')
  expect((await exit)[0], diagnostic).toBe(0)
  const lines = output.trim().split('\n')
  expect(lines[0], 'native scanning must produce a proposal, not ordinary login-check output').toMatch(/^\{/)
  const candidate = JSON.parse(lines[0])
  expect(candidate).toMatchObject({ version: 2, id: invitation.id, origin: invitation.origin, issuer })
  expect(candidate).toEqual(phonePairingProposal(valid, candidate.deviceKey))
  expect(lines.slice(1).map(line => JSON.parse(line).error)).toEqual([
    'invalid-qr', 'invalid-qr', 'expired-qr', 'invalid-qr', 'invalid-qr',
  ])
}, 25_000)
