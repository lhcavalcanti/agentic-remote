import type { ExecFileOptions } from 'node:child_process'
import { createHash, createPrivateKey, generateKeyPairSync, randomUUID, type KeyObject } from 'node:crypto'
import { writeFileSync } from 'node:fs'
import { mkdtemp, rm, unlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, resolve } from 'node:path'
import { spawn } from 'node:child_process'
import { createInterface } from 'node:readline'
import { once } from 'node:events'
import Fastify from 'fastify'
import { registerPhoneLogin } from './phone-login.js'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  checkPhoneCredentials, loadPhoneLoginIssuer, phoneLoginCategories, phoneLoginProblem, phoneLoginSteps, precheckPhoneGrant, preflightPhoneLogin,
  provisionPhoneLoginKey, verifiedPhoneGrant, verifiedPhoneGrantDetails, type PhoneGrantProfile, type PhoneLoginTrace,
  type PhoneLoginV2Issuer,
} from './phone-login-issuer.js'

// Exercise real child processes, but never use a system Dev Tunnels installation,
// systemd, account, or profile. Only the synthetic shell program goes to disk.
const fixture = vi.hoisted(() => ({
  config: '/etc/agentic-remote/phone.json',
  cli: '',
  json: '',
  devices: '/etc/agentic-remote/phone-devices.v2.json',
  defaultDevices: '/etc/agentic-remote/phone-devices.json',
  defaultMissing: true,
  devicesJSON: '',
  stateDirectory: '',
  platform: 'linux',
  calls: [] as string[][],
  running: 0,
  overlapped: false,
  permissions: new Map<string, { mode?: number; uid?: number; link?: boolean }>(),
  credential: vi.fn(),
}))

vi.mock('node:os', async (load) => ({
  ...await load<typeof import('node:os')>(),
  platform: () => fixture.platform,
  userInfo: () => ({ uid: 1977, homedir: '/home/fixture' }),
}))
vi.mock('node:fs/promises', async (load) => ({
  ...await load<typeof import('node:fs/promises')>(),
  lstat: async (path: string) => {
    if (path === fixture.defaultDevices && fixture.defaultMissing) {
      throw Object.assign(new Error('Synthetic absent sidecar'), { code: 'ENOENT' })
    }
    const file = [fixture.config, fixture.devices, fixture.defaultDevices, fixture.cli, '/usr/bin/systemd-creds'].includes(path)
    const override = fixture.permissions.get(path)
    return {
      uid: 0, mode: [fixture.config, fixture.devices, fixture.defaultDevices].includes(path) ? 0o640 : 0o755, size: 4096, ...override,
      isFile: () => file && !override?.link, isDirectory: () => !file && !override?.link,
    }
  },
  readFile: async (path: string) => {
    if (path === fixture.config) return fixture.json
    if (path === fixture.devices || path === fixture.defaultDevices) return fixture.devicesJSON
    throw new Error('Unexpected read')
  },
}))
vi.mock('node:child_process', async (load) => {
  const real = await load<typeof import('node:child_process')>()
  const { PassThrough } = await import('node:stream')
  return {
    ...real,
    execFile: (file: string, args: string[], options: ExecFileOptions, callback: (...args: unknown[]) => void) => {
      if (file === '/usr/bin/systemd-creds') {
        if ('input' in options) throw new Error('Secret in process launch options')
        const stdin = new PassThrough()
        stdin.on('data', (input) => {
          const { status, stdout, stderr } = fixture.credential(file, args, { ...options, input })
          callback(status === 0 ? null : new Error('Credential denied'), stdout, Buffer.from(stderr || ''))
        })
        return { stdin }
      }
      if (file !== fixture.cli) throw new Error('Unexpected executable')
      // The fast worker inserts its tmux shim at spawn. Check the issuer's
      // exact PATH here and record failures even when the test expects rejection.
      expect.soft(options.env?.PATH).toBe('/usr/bin:/bin')
      const minted = fixture.calls.some(([command]) => command === 'token')
      fixture.calls.push(args)
      if (fixture.running++) fixture.overlapped = true
      const env = { ...options.env, TEST_MINTED: String(minted) }
      return Reflect.apply(real.execFile, real, [file, args, { ...options, env }, (...result: unknown[]) => {
        fixture.running -= 1
        callback(...result)
      }])
    },
    spawnSync: () => { throw new Error('Do not include key material in process launch options') },
  }
})

const origin = 'https://test-work-4317.usw2.devtunnels.ms'
const account = { username: 'fixture', provider: 'GitHub' }
const checks = [
  ['user', 'show', '--json'],
  ['show', 'test-work.usw2', '--json'],
  ['access', 'list', 'test-work.usw2', '--json'],
  ['access', 'list', 'test-work.usw2', '--port-number', '4317', '--json'],
]
const grant = ['token', 'test-work.usw2', '--scopes', 'connect', '--json']
const port = { portNumber: 4317, protocol: 'http', clusterId: 'usw2', tunnelId: 'test-work' }
const details = { tunnelId: 'test-work.usw2', ports: [port] }
const user = { status: 'Logged in', ...account }
const acl = { accessControlEntries: [{ type: 'Anonymous', isDeny: true }] }
const marker = 'synthetic.fixture.only'
const credentialEnvelope = (id: string) => Buffer.concat([Buffer.from(id, 'hex'), Buffer.alloc(256)]).toString('base64')
const ciphertext = credentialEnvelope('55b9ed1d38594d43a8319d2ebb332ac6')

function point(key: KeyObject) {
  const { x, y } = key.export({ format: 'jwk' })
  return Buffer.concat([Buffer.from([4]), Buffer.from(x!, 'base64url'), Buffer.from(y!, 'base64url')]).toString('base64url')
}

function reply(value: unknown) {
  return `printf '%s\\n' '${JSON.stringify(value)}'`
}

async function fakeCli(overrides: Partial<Record<'account' | 'show' | 'acl' | 'port' | 'token', string>> = {}): Promise<PhoneGrantProfile> {
  fixture.cli = resolve(tmpdir(), `phone-login-issuer-${randomUUID()}.sh`)
  const script = `#!/bin/sh
set -eu
test "$HOME" = /home/fixture
test "$PWD" = /
test -z "\${AGENTIC_REMOTE_PHONE_LOGIN_CONFIG-}\${DOTNET_STARTUP_HOOKS-}"
case "$*" in
  'user show --json') ${overrides.account ?? reply(user)} ;;
  'show test-work.usw2 --json') ${overrides.show ?? reply({ tunnel: details })} ;;
  'access list test-work.usw2 --json') ${overrides.acl ?? reply(acl)} ;;
  'access list test-work.usw2 --port-number 4317 --json') ${overrides.port ?? reply({ accessControlEntries: [] })} ;;
  'token test-work.usw2 --scopes connect --json') ${overrides.token ?? `printf '{"token":"%s.%s","scope":"connect"}' synthetic fixture.only`} ;;
  *) exit 42 ;;
esac
`
  await writeFile(fixture.cli, script, { mode: 0o700, flag: 'wx' })
  const cliSha256 = createHash('sha256').update(script).digest('hex')
  return { origin, ...account, cliPath: fixture.cli, cliSha256 }
}

beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  fixture.defaultMissing = true
  fixture.platform = 'linux'
  fixture.calls.length = 0
  fixture.running = 0
  fixture.overlapped = false
  fixture.permissions.clear()
  fixture.credential.mockReset().mockImplementation(() => { throw new Error('Unexpected credential helper') })
  vi.stubEnv('AGENTIC_REMOTE_PHONE_LOGIN_CONFIG', fixture.config)
  vi.stubEnv('AGENTIC_REMOTE_ALLOWED_ORIGINS', `http://localhost:4317, ${origin}`)
  vi.stubEnv('AGENTIC_REMOTE_DEVTUNNEL_ID', 'test-work.usw2')
  vi.stubEnv('PORT', '4317')
  vi.stubEnv('DOTNET_STARTUP_HOOKS', 'not-inherited')
})
afterEach(async () => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
  if (fixture.cli) await unlink(fixture.cli)
  fixture.cli = ''
  fixture.json = ''
  fixture.devicesJSON = ''
  if (fixture.stateDirectory) await rm(fixture.stateDirectory, { recursive: true, force: true })
  fixture.stateDirectory = ''
  fixture.credential.mockReset()
})

describe('trusted Dev Tunnels CLI', () => {
  describe('absolute provider deadlines for renewal', () => {
    const now = Date.now()
    const jwtExpiry = now + 86_400_000
    const cliExpiry = now + 43_200_000
    const jwt = (exp: unknown) => `synthetic.${Buffer.from(JSON.stringify({ exp })).toString('base64url')}.signature`

    it('retains the earlier absolute CLI expiry without extending it by lifetime', async () => {
      const profile = await fakeCli({ token: reply({
        token: jwt(jwtExpiry / 1000), expiration: new Date(cliExpiry).toISOString(), lifeTime: '1.00:00:00',
      }) })
      const minted = await verifiedPhoneGrantDetails(profile)
      expect(minted.expires).toBe(cliExpiry)
      expect(fixture.calls).toEqual([...checks, grant, ...checks])
    })

    it('retains an earlier JWT expiry', async () => {
      const profile = await fakeCli({ token: reply({
        token: jwt(cliExpiry / 1000), expiration: new Date(jwtExpiry).toISOString(),
      }) })
      expect((await verifiedPhoneGrantDetails(profile)).expires).toBe(cliExpiry)
    })

    it('accepts the documented CLI UTC format for an opaque token', async () => {
      const expiry = Math.floor(cliExpiry / 1000) * 1000
      const expiration = new Date(expiry).toISOString().replace('T', ' ').replace('.000Z', ' UTC')
      const profile = await fakeCli({ token: reply({ token: marker, expiration }) })
      expect((await verifiedPhoneGrantDetails(profile)).expires).toBe(expiry)
    })

    it.each([
      { token: marker, lifeTime: '1.00:00:00' },
      { token: jwt('tomorrow') },
      { token: jwt(jwtExpiry / 1000), expiration: 'not a date' },
      { token: jwt(jwtExpiry / 1000), expiration: '2027-02-30 12:00:00 UTC' },
      { token: jwt((now - 1000) / 1000) },
      { token: jwt((now + 8 * 86_400_000) / 1000) },
    ])('keeps legacy issuance but disables renewal without a sane absolute deadline: %j', async (body) => {
      const profile = await fakeCli({ token: reply(body) })
      const minted = await verifiedPhoneGrantDetails(profile)
      expect(minted.token).toBe(body.token)
      expect(minted.expires).toBeUndefined()
      expect(fixture.calls).toEqual([...checks, grant, ...checks])
    })
  })

  it('uses only the pinned account, qualified tunnel, exact port and connect scope, checking both sides of issuance', async () => {
    const profile = await fakeCli({ account: `${reply(user)} >&2` })
    await expect(verifiedPhoneGrant(profile)).resolves.toBe(marker)
    expect(fixture.calls).toEqual([...checks, grant, ...checks])
  })

  it('does not mint when approval expires during the preflight checks', async () => {
    const profile = await fakeCli()
    await expect(verifiedPhoneGrant(profile, async () => fixture.calls.length === 0 ? 'ok' : 'deadline')).rejects.toThrow()
    expect(fixture.calls).toEqual(checks)
  })

  it.each([
    ['Linux CLI 1.0.2214 empty array', []],
    ['deny-only array', [{ type: 'Anonymous', isDeny: true }]],
    ['empty entries object', { entries: [] }],
    ['deny-only entries object', { entries: [{ type: 'Anonymous', isDeny: true }] }],
  ])('accepts %s metadata in preflight and grant checks', async (_label, accessControl) => {
    const profile = await fakeCli({
      show: reply({ tunnel: { ...details, accessControl, ports: [{ ...port, accessControl }] } }),
    })
    fixture.json = JSON.stringify(profile)
    await expect(preflightPhoneLogin()).resolves.toBeUndefined()
    expect(fixture.calls).toEqual(checks)
    fixture.calls.length = 0
    await expect(verifiedPhoneGrant(profile)).resolves.toBe(marker)
    expect(fixture.calls).toEqual([...checks, grant, ...checks])
  })

  describe.each(['tunnel', 'port'] as const)('%s metadata ACL', (location) => {
    it.each([
      ['allow entry', [{ isDeny: false }]],
      ['mixed deny and allow entries', [{ isDeny: true }, { isDeny: false }]],
      ['missing deny flag', [{}]],
      ['nonboolean deny flag', [{ isDeny: 'true' }]],
      ['null entry', [null]],
      ['nonobject entry', [true]],
      ['null ACL', null],
      ['missing object entries', {}],
      ['malformed object entries', { entries: null }],
      ['object allow entry', { entries: [{ isDeny: false }] }],
    ])('refuses %s without minting', async (_label, accessControl) => {
      const tunnel = location === 'tunnel'
        ? { ...details, accessControl }
        : { ...details, ports: [{ ...port, accessControl }] }
      const profile = await fakeCli({ show: reply({ tunnel }) })
      fixture.json = JSON.stringify(profile)
      await expect(preflightPhoneLogin()).rejects.toThrow(/^Phone login unavailable$/)
      await expect(verifiedPhoneGrant(profile)).rejects.toThrow(/^Phone login unavailable$/)
      expect(fixture.calls).toEqual([...checks.slice(0, 2), ...checks.slice(0, 2)])
    })
  })

  describe.each(['acl', 'port'] as const)('independent %s check with empty metadata ACLs', (field) => {
    it.each([
      ['allow entry', { accessControlEntries: [{ isDeny: false }] }],
      ['missing mandatory entries', { accessControl: [] }],
      ['malformed mandatory entries', { accessControlEntries: null }],
    ])('still refuses %s without minting', async (_label, response) => {
      const profile = await fakeCli({
        show: reply({ tunnel: { ...details, accessControl: [], ports: [{ ...port, accessControl: [] }] } }),
        [field]: reply(response),
      })
      fixture.json = JSON.stringify(profile)
      const attempted = checks.slice(0, field === 'acl' ? 3 : 4)
      await expect(preflightPhoneLogin()).rejects.toThrow(/^Phone login unavailable$/)
      expect(fixture.calls).toEqual(attempted)
      fixture.calls.length = 0
      await expect(verifiedPhoneGrant(profile)).rejects.toThrow(/^Phone login unavailable$/)
      expect(fixture.calls).toEqual(attempted)
    })
  })

  it.each([
    ['account', reply({ ...user, username: 'other' })],
    ['account', reply({ ...user, provider: 'aad' })],
    ['account', reply({ ...user, status: 'Expired' })],
    ['account', reply({ provider: 'GitHub', status: 'Logged in' })],
    ['show', reply({ tunnel: { ...details, tunnelId: 'test-work.euw' } })],
    ['show', reply({ tunnel: { ...details, ports: [port, port] } })],
    ['show', reply({ tunnel: { ...details, ports: [{ ...port, portNumber: 443 }] } })],
    ['show', reply({ tunnel: { ...details, ports: [{ ...port, protocol: 'ssh' }] } })],
    ['show', reply({ tunnel: { ...details, ports: [{ ...port, clusterId: 'euw' }] } })],
    ['show', reply({ tunnel: { ...details, accessControl: { entries: [{ isDeny: false }] } } })],
    ['show', reply({ tunnel: { ...details, isPublic: true } })],
    ['acl', reply({ accessControlEntries: [{ isDeny: true }, { isDeny: false }] })],
    ['acl', reply({ accessControlEntries: [], portNumber: 4317 })],
    ['port', reply({ accessControlEntries: [{ isDeny: 'true' }] })],
    ['port', reply({ accessControlEntries: [{ isDeny: false }] })],
    ['port', 'echo malformed'],
    ['port', 'echo sensitive-diagnostic >&2; exit 2'],
    ['account', `printf '%300000s' ' '; ${reply(user)}`],
  ] as const)('does not mint on failed %s validation (%#)', async (field, body) => {
    const profile = await fakeCli({ [field]: body })
    await expect(verifiedPhoneGrant(profile)).rejects.toThrow(/^Phone login unavailable$/)
    expect(fixture.calls).not.toContainEqual(grant)
  })

  it.each([
    { token: 'fixture', scope: 'host' },
    { token: 'fixture', scope: 'connect', scopes: ['connect', 'manage'] },
    { token: 'unsafe\r\nHeader: x' },
    { token: '' },
    { token: 'bad', scopes: null },
  ])('rejects unsafe or expanded grants (%#)', async (result) => {
    await expect(verifiedPhoneGrant(await fakeCli({ token: reply(result) }))).rejects.toThrow(/^Phone login unavailable$/)
    expect(fixture.calls).toContainEqual(grant)
  })

  describe('Dev Tunnel CLI 1.0.2214 token responses', () => {
    // As `devtunnel token <id> --scopes connect --json` prints it, field spelling included.
    const full = {
      tunneldId: 'test-work.usw2', ports: [], scope: 'connect',
      lifeTime: '1.00:00:00', expiration: '2025-04-17 20:35:16 UTC', token: marker,
    }
    async function attempt(body: string) {
      const steps: unknown[][] = []
      const result = verifiedPhoneGrant(await fakeCli({ token: body }), () => 'ok', {
        trace: (...line) => { steps.push(line) },
      })
      return { result, steps }
    }

    it.each([
      full,
      { ...full, ports: [4317] },
      { ...full, ports: ['4317'] },
      { ...full, scope: undefined, scopes: ['connect'] },
      { token: marker, scope: 'connect' },
    ])('accepts a connect token for the configured tunnel and port (%#)', async (response) => {
      const { result, steps } = await attempt(reply(response))
      await expect(result).resolves.toBe(marker)
      expect(fixture.calls).toEqual([...checks, grant, ...checks])
      expect(steps.filter(([name]) => name === 'token')).toEqual([['token', expect.any(Number), 'ok']])
    })

    it.each([
      ['another tunnel', reply({ ...full, tunneldId: 'other-work.usw2' }), 'mismatch'],
      ['the unqualified tunnel', reply({ ...full, tunneldId: 'test-work' }), 'mismatch'],
      ['another cluster', reply({ ...full, tunneldId: 'test-work.euw' }), 'mismatch'],
      ['another port', reply({ ...full, ports: [4318] }), 'mismatch'],
      ['an extra port', reply({ ...full, ports: [4317, 4318] }), 'mismatch'],
      ['a repeated port', reply({ ...full, ports: [4317, '4317'] }), 'mismatch'],
      ['a port object', reply({ ...full, ports: [{ portNumber: 4317 }] }), 'mismatch'],
      ['a manage scope', reply({ ...full, scope: 'manage' }), 'mismatch'],
      ['scopes beyond connect', reply({ ...full, scope: undefined, scopes: ['connect', 'manage'] }), 'mismatch'],
      ['a malformed token', reply({ ...full, token: `${marker} x` }), 'mismatch'],
      ['an unbounded lifetime', reply({ ...full, lifeTime: '1'.repeat(65) }), 'mismatch'],
      ['a numeric expiration', reply({ ...full, expiration: 1 }), 'mismatch'],
      ['an unknown field', reply({ ...full, tunnelId: 'test-work.usw2' }), 'mismatch'],
      ['an error body on a zero exit', reply({ error: `Tunnel not found ${marker}` }), 'mismatch'],
      ['a non-zero exit', `${reply(full)}; echo "error ${marker}" >&2; exit 1`, 'exit'],
    ])('rejects %s without a grant or its output in the trace', async (_case, body, category) => {
      const { result, steps } = await attempt(body)
      await expect(result).rejects.toThrow(/^Phone login unavailable$/)
      expect(fixture.calls).toEqual([...checks, grant])
      expect(steps.at(-1)).toEqual(['token', expect.any(Number), category])
      // Only a fixed step name, a duration and a fixed outcome per line; a
      // pattern over the whole trace could match digits of a duration.
      for (const line of steps) {
        expect(line).toEqual([expect.any(String), expect.any(Number), expect.any(String)])
        expect(phoneLoginSteps).toContain(line[0])
        expect(Number.isFinite(line[1])).toBe(true)
        expect(['ok', ...phoneLoginCategories]).toContain(line[2])
      }
      const trace = JSON.stringify(steps)
      for (const output of [marker, full.tunneldId, full.lifeTime, full.expiration, 'Tunnel not found']) {
        expect(trace).not.toContain(output)
      }
    })
  })

  it('discards the result if access changes while minting', async () => {
    const profile = await fakeCli({
      port: `if "$TEST_MINTED"; then ${reply({ accessControlEntries: [{ isDeny: false }] })}; else ${reply(acl)}; fi`,
    })
    await expect(verifiedPhoneGrant(profile)).rejects.toThrow(/^Phone login unavailable$/)
    expect(fixture.calls).toEqual([...checks, grant, ...checks])
  })

  it('rejects a mismatched digest, a symlink, a writable ancestor or a non-root CLI before launch', async () => {
    const profile = await fakeCli()
    await expect(verifiedPhoneGrant({ ...profile, cliSha256: '0'.repeat(64) })).rejects.toThrow()
    for (const [path, metadata] of [
      [fixture.cli, { uid: 1977 }], [fixture.cli, { link: true }], [fixture.cli, { mode: 0o775 }],
      [dirname(fixture.cli), { mode: 0o777 }], [dirname(fixture.cli), { uid: 1977 }],
    ] as const) {
      fixture.permissions.clear()
      fixture.permissions.set(path, metadata)
      await expect(verifiedPhoneGrant(profile)).rejects.toThrow()
    }
    expect(fixture.calls).toHaveLength(0)
  })
})

describe('issuer step tracing and pre-checks', () => {
  function recorder() {
    const steps: [string, string][] = []
    const trace: PhoneLoginTrace = (step, ms, outcome) => {
      expect(ms).toBeGreaterThanOrEqual(0)
      steps.push([step, outcome])
    }
    return { steps, trace }
  }
  const ok = (names: string[]) => names.map(name => [name, 'ok'])
  const prechecks = ['cli', 'account', 'tunnel', 'acl', 'port-acl']
  const rechecks = ['recheck-account', 'recheck-tunnel', 'recheck-acl', 'recheck-port-acl', 'recheck-cli']

  it('traces every step of an unprepared grant with its outcome', async () => {
    const { steps, trace } = recorder()
    await expect(verifiedPhoneGrant(await fakeCli(), () => 'ok', { trace })).resolves.toBe(marker)
    expect(steps).toEqual(ok([...prechecks, 'liveness', 'token', ...rechecks]))
  })

  it('after a passed pre-check runs only token and the full re-checks, re-pinning the CLI first', async () => {
    const profile = await fakeCli()
    const { steps, trace } = recorder()
    const prechecked = precheckPhoneGrant(profile, trace)
    await prechecked
    expect(fixture.calls).toEqual(checks)
    fixture.calls.length = 0
    await expect(verifiedPhoneGrant(profile, () => 'ok', { trace, prechecked })).resolves.toBe(marker)
    expect(fixture.calls).toEqual([grant, ...checks])
    expect(steps).toEqual(ok([...prechecks, 'precheck-wait', 'issue-cli', 'liveness', 'token', ...rechecks]))
  })

  it('waits for a pre-check still running and never mints when it fails', async () => {
    const profile = await fakeCli({ port: 'echo sensitive-diagnostic >&2; exit 2' })
    const { steps, trace } = recorder()
    const prechecked = precheckPhoneGrant(profile, trace)
    prechecked.catch(() => {})
    await expect(verifiedPhoneGrant(profile, () => 'ok', { trace, prechecked })).rejects.toThrow(/^Phone login unavailable$/)
    expect(fixture.calls).toEqual(checks)
    expect(steps).toEqual([...ok(prechecks.slice(0, 4)), ['port-acl', 'exit'], ['precheck-wait', 'exit']])
  })

  it.each([
    ['account', reply({ ...user, username: 'other' }), 'mismatch'],
    // What CLI 1.0.2214 prints without a sign-in, and once it can't renew one.
    ['account', reply({ status: 'Not logged in' }), 'signed-out'],
    ['account', reply({ ...user, status: 'Login token expired' }), 'signed-out'],
    ['account', 'exit 3', 'exit'],
    // An answer the hub doesn't know says nothing about whose account it is.
    ['account', reply({ ...user, status: 'Renewing' }), 'output'],
    ['account', reply({ status: 'Logged in', provider: 'GitHub' }), 'output'],
    ['tunnel', reply({ tunnel: { ...details, isPublic: true } }), 'mismatch'],
    ['acl', 'echo malformed', 'output'],
    ['port-acl', 'exit 3', 'exit'],
    ['port-acl', 'kill -TERM $$', 'exit'],
  ] as const)('reports a failed %s check with a fixed category (%#)', async (step, body, category) => {
    const field = { account: 'account', tunnel: 'show', acl: 'acl', 'port-acl': 'port' }[step]
    const { steps, trace } = recorder()
    await expect(verifiedPhoneGrant(await fakeCli({ [field]: body }), () => 'ok', { trace })).rejects.toThrow()
    expect(steps.at(-1)).toEqual([step, category])
    expect(fixture.calls).not.toContainEqual(grant)
  })

  it.each([
    ['account', 'signed-out', 'owner-login'],
    ['recheck-account', 'signed-out', 'owner-login'],
    // Signed in as someone else: the same command puts it right.
    ['account', 'mismatch', 'owner-login'],
    // Nothing known about the sign-in, so the owner isn't sent to repeat it.
    ['account', 'timeout', 'unavailable'],
    ['account', 'exit', 'unavailable'],
    ['account', 'output', 'unavailable'],
    ['tunnel', 'mismatch', 'tunnel-policy'],
    ['recheck-port-acl', 'mismatch', 'tunnel-policy'],
    ['tunnel', 'exit', 'unavailable'],
    ['acl', 'timeout', 'unavailable'],
    ['cli', 'mismatch', 'executable'],
    ['recheck-cli', 'io', 'executable'],
    ['issue-state', 'internal', 'state'],
    ['token', 'exit', 'unavailable'],
    // The attempt ran out while a check waited its turn.
    ['account', 'deadline', 'sign-in-needed'],
    ['tunnel', 'deadline', 'sign-in-needed'],
  ] as const)('names a failed %s step (%s) as %s', (step, category, problem) => {
    expect(phoneLoginProblem({ step, category })).toBe(problem)
  })

  it.each(['deadline', 'closed'] as const)('stops before the token when the approval is %s', async (state) => {
    const { steps, trace } = recorder()
    await expect(verifiedPhoneGrant(await fakeCli(), () => state, { trace })).rejects.toThrow()
    expect(steps.at(-1)).toEqual(['liveness', state])
    expect(fixture.calls).toEqual(checks)
  })

  it('stops a pre-check whose attempt is no longer pending before its next CLI call', async () => {
    const profile = await fakeCli()
    const { steps, trace } = recorder()
    let pending = true
    const busy = precheckPhoneGrant(profile, undefined, () => {
      // The queued pre-check's attempt expires while this one still runs.
      if (fixture.calls.length === 2) pending = false
      return true
    })
    const queued = precheckPhoneGrant(profile, trace, () => pending)
    await busy
    await expect(queued).rejects.toThrow(/^Phone login unavailable$/)
    expect(fixture.calls).toEqual(checks)
    expect(steps).toEqual([['cli', 'deadline']])
    fixture.calls.length = 0
    let calls = 0
    const { steps: partial, trace: partialTrace } = recorder()
    await expect(precheckPhoneGrant(profile, partialTrace, () => calls++ < 2)).rejects.toThrow()
    expect(fixture.calls).toEqual(checks.slice(0, 1))
    expect(partial).toEqual([...ok(prechecks.slice(0, 2)), ['tunnel', 'deadline']])
  })

  it('runs a submitted approval ahead of the pre-checks of a dismissed confirmation', async () => {
    const profile = await fakeCli()
    const order: string[] = []
    const label = (name: string): PhoneLoginTrace => (step, _ms, outcome) => { order.push(`${name}:${step}:${outcome}`) }
    // A confirmation the user dismissed: still unexpired, never approved.
    const dismissed = precheckPhoneGrant(profile, label('dismissed'), () => true, () => false)
    let claimed = false
    const prechecked = precheckPhoneGrant(profile, label('retry'), () => true, () => claimed)
    claimed = true
    await expect(verifiedPhoneGrant(profile, () => 'ok', { trace: label('retry'), prechecked })).resolves.toBe(marker)
    await dismissed
    const named = (name: string, steps: string[]) => steps.map(step => `${name}:${step}:ok`)
    expect(order).toEqual([
      ...named('dismissed', ['cli']),
      ...named('retry', [...prechecks, 'precheck-wait', 'issue-cli', 'liveness', 'token', ...rechecks]),
      ...named('dismissed', prechecks.slice(1)),
    ])
    expect(fixture.calls).toEqual([...checks, grant, ...checks, ...checks])
    expect(fixture.overlapped).toBe(false)
  })

  it('never runs two CLI commands at once across concurrent attempts', async () => {
    const profile = await fakeCli({
      account: `sleep 0.05; ${reply(user)}`,
      token: `sleep 0.05; printf '{"token":"%s.%s","scope":"connect"}' synthetic fixture.only`,
    })
    const prechecked = precheckPhoneGrant(profile)
    const results = await Promise.all([
      verifiedPhoneGrant(profile, () => 'ok', { prechecked }),
      precheckPhoneGrant(profile),
      verifiedPhoneGrant(profile, () => 'ok'),
    ])
    expect(results).toEqual([marker, undefined, marker])
    expect(fixture.calls).toHaveLength(4 + 5 + 4 + 9)
    expect(fixture.overlapped).toBe(false)
  })
})

describe('operator profile and host credentials', () => {
  const issuer = generateKeyPairSync('ec', { namedCurve: 'prime256v1' })
  const deviceKey = point(generateKeyPairSync('ec', { namedCurve: 'prime256v1' }).publicKey)

  async function configure() {
    const config = { ...await fakeCli(), deviceKey, issuerPublicKey: point(issuer.publicKey), issuerCredential: ciphertext }
    fixture.json = JSON.stringify(config)
    fixture.credential.mockImplementation(() => ({
      status: 0, stdout: issuer.privateKey.export({ format: 'der', type: 'pkcs8' }),
    }))
    return config
  }

  async function configureV2(renewal = false) {
    const config = await configure()
    fixture.devicesJSON = JSON.stringify({
      version: 2, origin, ...account, issuerPublicKey: config.issuerPublicKey,
      devices: [{ key: deviceKey, epoch: 'a'.repeat(43), renewal }],
    })
    fixture.stateDirectory = await mkdtemp(resolve(tmpdir(), 'phone-issuer-state-'))
    vi.stubEnv('AGENTIC_REMOTE_PHONE_DEVICES_CONFIG', fixture.devices)
    vi.stubEnv('AGENTIC_REMOTE_DATA_DIR', fixture.stateDirectory)
    return loadPhoneLoginIssuer()
  }

  it('discovers root policy added at the default path without restarting or editing environment', async () => {
    const config = await configure()
    fixture.stateDirectory = await mkdtemp(resolve(tmpdir(), 'phone-default-policy-'))
    vi.stubEnv('AGENTIC_REMOTE_DATA_DIR', fixture.stateDirectory)
    const loaded = (await loadPhoneLoginIssuer())!
    expect(loaded.v2).toBeDefined()
    expect(await loaded.v2!.devices!()).toEqual([])
    await expect(loaded.prepare(() => {}, () => true).issue(() => 'ok')).resolves.toBe(marker)
    fixture.devicesJSON = JSON.stringify({
      version: 2, origin, ...account, issuerPublicKey: config.issuerPublicKey,
      devices: [{ key: deviceKey, epoch: 'a'.repeat(43), renewal: true }],
    })
    fixture.defaultMissing = false
    const id = createHash('sha256').update(deviceKey).digest('hex')
    expect((await loaded.v2!.device(id))?.renewal).toBe(true)
    await loaded.prepare(() => {}, () => true).issue(() => 'ok')
    fixture.defaultMissing = true
    expect(await loaded.v2!.device(id)).toBeUndefined()
    expect(await loaded.v2!.devices!()).toEqual([])
  })

  it('reuses QR enrollment prechecks so only token and postchecks remain after confirmation', async () => {
    const loaded = (await configureV2())!
    const selected = (await loaded.v2!.devices!())[0]
    const prechecked = loaded.v2!.precheck!(() => {}, () => true, () => false)
    await prechecked
    expect(fixture.calls).toEqual(checks)
    const prepared = loaded.v2!.prepare(selected, () => {}, () => true, false, prechecked)
    const issued = await prepared.issue(() => 'ok')
    expect(issued.token).toBe(marker)
    expect(fixture.calls).toEqual([...checks, grant, ...checks])
    expect(fixture.overlapped).toBe(false)
  })

  it('reports the actual pinned executable in owner-login diagnostics', async () => {
    const loaded = (await configureV2())!
    expect(loaded.v2!.ownerLoginCommand).toBe(`${fixture.cli} user login -d -g`)
  })

  it.each([
    [reply({ status: 'Login token expired' }), 'owner-login'],
    [reply({ status: 'Not logged in' }), 'owner-login'],
    ['exit 3', 'unavailable'],
  ])('tells a phone whose grant still works about the owner sign-in only when that is known to be the problem (%#)', async (body, code) => {
    const loaded = (await configureV2())!
    const selected = (await loaded.v2!.devices!())[0]
    expect(await loaded.v2!.inspect(selected)).toBe('ok')
    await unlink(fixture.cli)
    const config = { ...JSON.parse(fixture.json), ...await fakeCli({ account: body }) }
    fixture.json = JSON.stringify(config)
    const reloaded = (await loadPhoneLoginIssuer())!
    expect(await reloaded.v2!.inspect(selected)).toBe(code)
    expect(fixture.calls).not.toContainEqual(grant)
  })

  it('disables new authority but preserves startup and legacy sign-in with malformed or unsafe sidecar', async () => {
    await configure()
    fixture.defaultMissing = false
    fixture.devicesJSON = 'private malformed fixture contents'
    const loaded = (await loadPhoneLoginIssuer())!
    expect(await loaded.v2!.devices!()).toEqual([])
    await expect(loaded.prepare(() => {}, () => true).issue(() => 'ok')).resolves.toBe(marker)
    expect(console.warn).toHaveBeenCalled()
    expect(JSON.stringify(vi.mocked(console.warn).mock.calls)).not.toContain(fixture.devicesJSON)
    fixture.permissions.set(fixture.defaultDevices, { mode: 0o644 })
    await expect(loadPhoneLoginIssuer()).resolves.toBeDefined()
    expect(await loaded.v2!.devices!()).toEqual([])
  })

  it('records legacy mints for the paired device without changing legacy delivery', async () => {
    const loaded = (await configureV2())!
    expect(loaded.v2).toBeDefined()
    const authority = await loaded.v2!.device(createHash('sha256').update(deviceKey).digest('hex'))
    expect(authority?.renewal).toBe(false)
    await expect(loaded.prepare(() => {}, () => true).issue(() => 'ok')).resolves.toBe(marker)
    const state = await loaded.v2!.ledger.snapshot(authority!.binding)
    expect(state?.sequence).toBe(0)
    expect(state?.generation).toHaveLength(43)
    expect(state?.deadline).toBeUndefined()
    expect(fixture.calls).toEqual([...checks, grant, ...checks])
  })

  it('keeps the original phone signing in without renewal when a valid sidecar does not list it', async () => {
    await configureV2()
    fixture.devicesJSON = fixture.devicesJSON.replace(deviceKey, point(generateKeyPairSync('ec', { namedCurve: 'prime256v1' }).publicKey))
    const loaded = (await loadPhoneLoginIssuer())!
    const id = createHash('sha256').update(deviceKey).digest('hex')
    expect(await loaded.v2!.device(id)).toBeUndefined()
    await expect(loaded.prepare(() => {}, () => true).issue(() => 'ok')).resolves.toBe(marker)
    expect(await loaded.v2!.device(id)).toBeUndefined()
    expect(fixture.calls).toEqual([...checks, grant, ...checks])
  })

  it('refuses unavailable replay storage before invoking the mint command', async () => {
    await configureV2()
    const loaded = (await loadPhoneLoginIssuer())!
    const authority = (await loaded.v2!.device(createHash('sha256').update(deviceKey).digest('hex')))!
    vi.spyOn(loaded.v2!.ledger, 'assertReady').mockRejectedValue(new Error('Synthetic storage refusal'))
    const prepared = loaded.v2!.prepare(authority, () => {}, () => true, false)
    await expect(prepared.issue(() => 'ok')).rejects.toThrow('Phone login unavailable')
    expect(fixture.calls.some(args => args[0] === 'token')).toBe(false)
    expect(prepared.attempted?.()).toBe(false)
  })

  it('refuses renewal without root permission and without a recorded current deadline', async () => {
    const loaded = (await configureV2())!
    const authority = (await loaded.v2!.device(createHash('sha256').update(deviceKey).digest('hex')))!
    await loaded.v2!.ledger.record(authority.binding, Date.now() + 60_000)
    await expect(loaded.v2!.prepare(authority, () => {}, () => true, true).issue(() => 'ok')).rejects.toThrow()
    fixture.devicesJSON = fixture.devicesJSON.replace('"renewal":false', '"renewal":true')
    const permitted = (await loaded.v2!.device(authority.id))!
    await loaded.v2!.ledger.record(authority.binding, undefined)
    await expect(loaded.v2!.prepare(permitted, () => {}, () => true, true).issue(() => 'ok')).rejects.toThrow()
    expect(fixture.calls).toHaveLength(0)
  })

  it('discards an in-flight renewal when root removes the device after minting', async () => {
    const loaded = (await configureV2(true))!
    const authority = (await loaded.v2!.device(createHash('sha256').update(deviceKey).digest('hex')))!
    const before = await loaded.v2!.ledger.record(authority.binding, Date.now() + 60_000)
    const prepared = loaded.v2!.prepare(authority, (step) => {
      if (step === 'token') fixture.devicesJSON = fixture.devicesJSON.replace(/"devices":\[.*\]/, '"devices":[]')
    }, () => true, true)
    await expect(prepared.issue(() => 'ok')).rejects.toThrow(/^Phone login unavailable$/)
    expect(await loaded.v2!.ledger.snapshot(authority.binding)).toEqual(before)
    expect(fixture.calls).toEqual([...checks, grant, ...checks])
  })

  it('refuses hub-user-owned renewal authority without taking legacy sign-in down', async () => {
    await configureV2()
    fixture.credential.mockClear()
    fixture.permissions.set(fixture.devices, { uid: 1977 })
    const loaded = (await loadPhoneLoginIssuer())!
    expect(await loaded.v2!.devices!()).toEqual([])
    await expect(loaded.prepare(() => {}, () => true).issue(() => 'ok')).resolves.toBe(marker)
  })

  it('stays inert by default and rejects a relative or worker-controlled configuration', async () => {
    vi.stubEnv('AGENTIC_REMOTE_PHONE_LOGIN_CONFIG', undefined)
    await expect(loadPhoneLoginIssuer()).resolves.toBeUndefined()
    vi.stubEnv('AGENTIC_REMOTE_PHONE_LOGIN_CONFIG', 'phone.json')
    await expect(loadPhoneLoginIssuer()).rejects.toThrow(/^Phone login unavailable$/)
    vi.stubEnv('AGENTIC_REMOTE_PHONE_LOGIN_CONFIG', fixture.config)
    await configure()
    for (const [path, metadata] of [
      [fixture.config, { uid: 1977 }], [fixture.config, { mode: 0o660 }], [fixture.config, { link: true }],
      ['/etc/agentic-remote', { uid: 1977 }], ['/usr/bin/systemd-creds', { mode: 0o777 }],
    ] as const) {
      fixture.permissions.clear()
      fixture.permissions.set(path, metadata)
      await expect(loadPhoneLoginIssuer()).rejects.toThrow(/^Phone login unavailable$/)
    }
    expect(fixture.credential).not.toHaveBeenCalled()
    expect(fixture.calls).toHaveLength(0)
  })

  it('rejects noncanonical origins, wrong ports, unlisted tunnels, unapproved key encodings and unknown profile fields', async () => {
    const config = await configure()
    for (const change of [
      { origin: `${origin}/` }, { origin: `${origin}:443` }, { origin: origin.toUpperCase() },
      { origin: `${origin}.other` }, { origin: origin.replace('4317', '443') }, { origin: origin.replace('usw2', 'euw') },
      { origin: origin.replace('https:', 'http:') }, { deviceKey: `${deviceKey}=` },
      { deviceKey: config.issuerPublicKey },
      { deviceKey: Buffer.concat([Buffer.from([4]), Buffer.alloc(64)]).toString('base64url') },
      { provider: 'unknown' }, { username: '' }, { command: 'custom' }, { issuerCredential: 'unsealed' },
    ]) {
      fixture.json = JSON.stringify({ ...config, ...change })
      vi.stubEnv('AGENTIC_REMOTE_ALLOWED_ORIGINS', change.origin ?? origin)
      await expect(loadPhoneLoginIssuer()).rejects.toThrow(/^Phone login unavailable$/)
    }
    fixture.json = JSON.stringify(config)
    vi.stubEnv('AGENTIC_REMOTE_ALLOWED_ORIGINS', 'http://localhost:4317')
    await expect(loadPhoneLoginIssuer()).rejects.toThrow()
    expect(fixture.credential).not.toHaveBeenCalled()
  })

  it('refuses activation outside Linux before accessing the profile or credential', async () => {
    fixture.platform = 'darwin'
    await configure()
    await expect(loadPhoneLoginIssuer()).rejects.toThrow(/^Phone login unavailable$/)
    expect(fixture.credential).not.toHaveBeenCalled()
  })

  it('checks management access to an existing Windows-hosted tunnel from Linux without hosting or minting', async () => {
    const config = await configure()
    vi.stubEnv('AGENTIC_REMOTE_ALLOWED_ORIGINS', `http://localhost,${origin}`)
    fixture.json = JSON.stringify({ origin, ...account, cliPath: config.cliPath, cliSha256: config.cliSha256 })
    await preflightPhoneLogin()
    expect(fixture.calls).toEqual(checks)
    expect(fixture.credential).not.toHaveBeenCalled()
    fixture.json = JSON.stringify({ ...config, username: 'different-owner' })
    await expect(preflightPhoneLogin()).rejects.toThrow()
    expect(fixture.calls).toEqual([...checks, checks[0]])
    fixture.json = JSON.stringify({ ...config, cliPath: '/mnt/c/Tools/devtunnel.exe' })
    await expect(preflightPhoneLogin()).rejects.toThrow()
    expect(fixture.calls).toEqual([...checks, checks[0]])
    vi.stubEnv('AGENTIC_REMOTE_PHONE_LOGIN_CONFIG', '')
    await expect(preflightPhoneLogin()).rejects.toThrow()
  })

  it.each([
    ['host', ciphertext],
    ['host plus TPM', credentialEnvelope('ef4ac13679a9480ea7db68897f9f165d')],
    ['host plus TPM with policy', credentialEnvelope('adbc4ca3efb64201ba881b6f2e4095ea')],
  ])('probes scoped %s encryption and loads the corresponding operator profile', async (_mode, envelope) => {
    const config = await configure()
    fixture.credential.mockReturnValueOnce({ status: 1, stdout: Buffer.alloc(0), stderr: 'unsupported --user' })
    await expect(checkPhoneCredentials()).rejects.toThrow(/^Phone login unavailable$/)
    let probe = Buffer.alloc(0)
    fixture.credential.mockImplementation((_tool, args: string[], options) => {
      if (args.includes('encrypt')) {
        probe = options.input
        return { status: 0, stdout: Buffer.from(envelope) }
      }
      expect(args).toContain('decrypt')
      expect(options.input.toString()).toBe(envelope)
      return { status: 0, stdout: probe }
    })
    await checkPhoneCredentials()
    expect(probe.toString()).toBe('agentic-remote phone login probe')
    fixture.json = JSON.stringify({ ...config, issuerCredential: envelope })
    fixture.credential.mockReturnValueOnce({ status: 0, stdout: issuer.privateKey.export({ type: 'pkcs8', format: 'der' }) })
    expect((await loadPhoneLoginIssuer())?.issuerKey.equals(issuer.privateKey)).toBe(true)
    expect(fixture.calls).toHaveLength(0)
  })

  it('rejects system-wide host, unscoped TPM, null and unknown envelopes before decryption', async () => {
    const config = await configure()
    for (const id of ['5a1c6a86df9d4096b1d5a65e0862f19a', '93a894094874449090caf2fc93cab553',
      '058469daf6f54324800549da0f8ea2fb', '00000000000000000000000000000000']) {
      fixture.json = JSON.stringify({ ...config, issuerCredential: credentialEnvelope(id) })
      await expect(loadPhoneLoginIssuer()).rejects.toThrow()
    }
    expect(fixture.credential).not.toHaveBeenCalled()
  })

  it('decrypts only through a named systemd user credential, then honors operator revocation', async () => {
    const config = await configure()
    const loaded = await loadPhoneLoginIssuer()
    expect(loaded?.origin).toBe(origin)
    expect(loaded?.deviceKey).toBe(deviceKey)
    expect(loaded?.issuerKey.equals(issuer.privateKey)).toBe(true)
    const [tool, args, options] = fixture.credential.mock.calls[0]
    expect(tool).toBe('/usr/bin/systemd-creds')
    expect(args).toEqual(['--user', '--name=agentic-remote.phone-login', 'decrypt', '-', '-'])
    expect(options.input.toString()).toBe(ciphertext)
    expect(fixture.calls).toHaveLength(0)
    const prepared = loaded!.prepare(() => {}, () => true)
    await expect(prepared.issue(() => 'ok')).resolves.toBe(marker)
    await expect(prepared.issue(() => 'ok')).rejects.toThrow(/^Phone login unavailable$/)
    fixture.json = JSON.stringify({ ...config, deviceKey: point(issuer.publicKey) })
    await expect(loaded!.prepare(() => {}, () => true).issue(() => 'ok')).rejects.toThrow(/^Phone login unavailable$/)
    expect(fixture.calls).toEqual([...checks, grant, ...checks])
  })

  it('gives a submitted approval priority over the pre-checks of an earlier, dismissed confirmation', async () => {
    await configure()
    const loaded = await loadPhoneLoginIssuer()
    const order: string[] = []
    const label = (name: string): PhoneLoginTrace => (step) => { order.push(`${name}:${step}`) }
    loaded!.prepare(label('dismissed'), () => true)
    const retry = loaded!.prepare(label('retry'), () => true)
    await expect(retry.issue(() => 'ok')).resolves.toBe(marker)
    await vi.waitFor(() => expect(order).toContain('dismissed:port-acl'))
    expect(order.indexOf('retry:recheck-cli')).toBeLessThan(order.indexOf('dismissed:account'))
    expect(fixture.overlapped).toBe(false)
  })

  it('rejects wrong issuer keys, untrusted credential outputs and utility diagnostics', async () => {
    await configure()
    for (const namedCurve of ['secp384r1', 'prime256v1']) {
      const { privateKey } = generateKeyPairSync('ec', { namedCurve })
      fixture.credential.mockReturnValueOnce({ status: 0, stdout: privateKey.export({ type: 'pkcs8', format: 'der' }) })
      await expect(loadPhoneLoginIssuer()).rejects.toThrow(/^Phone login unavailable$/)
    }
    fixture.credential.mockReturnValueOnce({ status: 1, stdout: Buffer.alloc(0), stderr: 'sensitive-diagnostic' })
    await expect(loadPhoneLoginIssuer()).rejects.toThrow(/^Phone login unavailable$/)
  })

  it('provisions a new issuer with only ciphertext and its public point returned, and wipes the private input', async () => {
    let key: KeyObject | undefined
    fixture.credential.mockImplementation((_tool, _args, options) => {
      key = createPrivateKey({ key: options.input, type: 'pkcs8', format: 'der' })
      return { status: 0, stdout: Buffer.from(`${ciphertext}\n`) }
    })
    const result = await provisionPhoneLoginKey()
    const [tool, args, options] = fixture.credential.mock.calls[0]
    expect(tool).toBe('/usr/bin/systemd-creds')
    expect(args).toEqual(['--user', '--name=agentic-remote.phone-login', '--with-key=host', 'encrypt', '-', '-'])
    expect(options.input.every((byte: number) => byte === 0)).toBe(true)
    expect(key?.asymmetricKeyDetails?.namedCurve).toBe('prime256v1')
    expect(result).toEqual({ issuerCredential: ciphertext, issuerPublicKey: point(key!) })
  })
})

// Explicit Mac-only integration target. Neither a Swift toolchain nor a built
// client is required by the hub's regular Linux test run.
it.runIf(process.env.APPLE_PHONE_CHECKS === '1')('returns from the paired CLI flow into the native Swift roster, also after the owner had to sign in', async () => {
  const profile = await fakeCli({ account: 'cat "$0.account"' })
  const signIn = [{ status: 'Not logged in' }, user, { ...user, status: 'Login token expired' }, user,
    { status: 'Not logged in' }, { status: 'Not logged in' }]
  const issuer = generateKeyPairSync('ec', { namedCurve: 'prime256v1' })
  const app = Fastify()
  const phone = spawn(resolve('apple/.build/debug/PhoneChecks'), ['paired', point(issuer.publicKey)], {
    stdio: ['pipe', 'pipe', 'inherit'], timeout: 20_000,
  })
  const exit = once(phone, 'close')
  try {
    const lines = createInterface({ input: phone.stdout })
    let enrolled = false
    for await (const line of lines) {
      if (!enrolled) {
        expect(line).toMatch(/^B[A-Za-z0-9_-]{86}$/)
        await registerPhoneLogin(app, {
          origin, deviceKey: line, issuerKey: issuer.privateKey,
          v2: { ownerLoginCommand: '/usr/local/bin/devtunnel user login -d' } as PhoneLoginV2Issuer,
          prepare: (trace) => {
            writeFileSync(`${fixture.cli}.account`, JSON.stringify(signIn.shift()))
            const prechecked = precheckPhoneGrant(profile, trace)
            prechecked.catch(() => {})
            return { issue: current => verifiedPhoneGrant(profile, current, { trace, prechecked }) }
          },
        })
        enrolled = true
        continue
      }
      const { url, headers } = JSON.parse(line) as { url: string; headers: Record<string, string> }
      const request = new URL(url)
      expect(request.origin).toBe(origin)
      const result = await app.inject({
        url: request.pathname + request.search, headers,
      })
      if (!headers['X-Agentic-Phone-Proof']) {
        expect(result.statusCode).toBe(302)
        phone.stdin.write(`${result.headers.location}\n`)
        continue
      }
      expect(result.statusCode).toBe(200)
      const approval = /name="approval" value="([A-Za-z0-9_-]{43})"/.exec(result.body)?.[1]
      expect(approval).toBeDefined()
      const confirmed = await app.inject({
        method: 'POST', url: '/api/phone-login/approve', payload: `approval=${approval}`,
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
      })
      expect(confirmed.statusCode).toBe(303)
      phone.stdin.write(`${confirmed.headers.location}\n`)
    }
    expect((await exit)[0]).toBe(0)
    expect(fixture.calls).toEqual([checks[0], ...checks, grant, ...checks, checks[0], ...checks, grant, ...checks,
      checks[0], checks[0]])
  } finally {
    phone.stdin.end()
    await app.close()
    await rm(`${fixture.cli}.account`, { force: true })
  }
}, 25_000)
