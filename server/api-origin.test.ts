import { generateKeyPairSync } from 'node:crypto'
import { mkdtemp, rm } from 'node:fs/promises'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { buildApp } from './app.js'
import type { SessionDetail } from '../shared/contracts.js'
import { HostTelemetryService } from './host-telemetry/service.js'
import { HostTelemetrySampler } from './host-telemetry/sampler.js'
import { readingFixture } from './host-telemetry/test-fixtures.js'
import { SkillSettingsService } from './skill-settings.js'

const prefixes = ['/api', '/%61pi', '/a%70i', '/ap%69', '/%61%70%69']
const trusted = { host: 'hub.example.test', origin: 'https://hub.example.test' }
const untrusted = [
  { host: 'hub.example.test', origin: 'https://attacker.example.test' },
  { host: 'attacker.example.test' },
  { host: 'attacker.example.test', origin: 'https://hub.example.test' },
]
const session: SessionDetail = {
  id: 'review-session', cwd: '/', title: 'Synthetic review session',
  updatedAt: '2026-09-04T00:00:00.000Z', status: 'idle', isOpen: true, messages: [],
}
let directory: string
let runtime: Awaited<ReturnType<typeof buildApp>>

beforeEach(async () => {
  vi.stubEnv('AGENTIC_REMOTE_ALLOWED_ORIGINS', 'https://hub.example.test')
  vi.stubEnv('AGENTIC_REMOTE_TRANSCRIPTION_COMPUTER', '')
  vi.stubEnv('AGENTIC_REMOTE_FEATURE_NOTIFICATION_CENTER', 'on')
  vi.stubEnv('AGENTIC_REMOTE_FEATURE_HOST_MONITOR', 'on')
  vi.stubEnv('AGENTIC_REMOTE_FEATURE_SCHEDULER', 'on')
  directory = await mkdtemp(path.join(process.cwd(), '.agentic-origin-review-'))
  // Services are never started; no provider process or inference is needed.
  runtime = await buildApp(hubOptions(directory))
  vi.spyOn(runtime.service, 'sendMessage').mockResolvedValue(session)
})

function hubOptions(directory: string): Parameters<typeof buildApp>[0] {
  return {
    dataDirectory: directory,
    logger: false,
    skillSettings: new SkillSettingsService({
      home: path.join(directory, 'synthetic-home'),
      copilotHome: path.join(directory, 'synthetic-home', '.copilot'),
      env: {},
      folders: () => [],
    }),
    hostTelemetryFactory: (dataDirectory, context) => new HostTelemetryService(
      new HostTelemetrySampler({ dataDirectory, reader: async () => readingFixture() }), context,
    ),
    transcriptionService: {
      initialize: async () => undefined,
      stop: async () => undefined,
      transcribe: vi.fn(),
    },
  }
}

afterEach(async () => {
  await runtime?.app.close()
  if (directory) await rm(directory, { recursive: true, force: true })
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

describe('canonical API origin enforcement', () => {
  it('keeps phone login off by default and behind the same origin policy', async () => {
    const url = '/api/phone-login/start'
    for (const headers of untrusted) {
      expect((await runtime.app.inject({ url, headers })).statusCode).toBe(403)
    }
    const result = await runtime.app.inject({ url, headers: trusted })
    expect(result.statusCode).toBe(404)
    expect(result.body).toContain('not enabled')
    expect(result.headers['cache-control']).toContain('no-store')
    expect(result.headers.location).toBeUndefined()
  })
  it('records a phone approval the origin policy refuses, before refusing it', async () => {
    const lines: string[] = []
    const key = () => generateKeyPairSync('ec', { namedCurve: 'prime256v1' })
    const issuer = key()
    const device = key().publicKey.export({ format: 'jwk' })
    const point = Buffer.concat([Buffer.of(4), Buffer.from(device.x!, 'base64url'), Buffer.from(device.y!, 'base64url')])
    const hub = await buildApp({
      ...hubOptions(path.join(directory, 'phone')),
      logger: { level: 'info', stream: { write: (line: string) => { lines.push(line) } } },
      phoneLogin: {
        origin: 'https://synthetic.usw2.devtunnels.ms', issuerKey: issuer.privateKey,
        deviceKey: point.toString('base64url'), prepare: vi.fn(() => ({ issue: async () => 'synthetic.grant.only' })),
      },
    })
    try {
      const refused = await hub.app.inject({
        method: 'POST', url: '/api/phone-login/approve',
        headers: { ...untrusted[1], 'content-type': 'application/x-www-form-urlencoded' },
        payload: 'approval=synthetic-refused-approval',
      })
      expect(refused.statusCode).toBe(403)
      const events = lines.map((line) => JSON.parse(line)).filter((entry) => entry.event === 'phone-login.approval')
      expect(events).toMatchObject([{ stage: 'received' }, { stage: 'response', status: 403 }])
      expect(lines.join('')).not.toContain('synthetic-refused-approval')
    } finally {
      await hub.app.close()
    }
  })

  it('identifies a hub-generated read failure without changing the response body', async () => {
    vi.spyOn(runtime.manager!, 'listSessionsWithAuthority').mockRejectedValue(
      Object.assign(new Error('The paired computer is unavailable.'), { statusCode: 503 }),
    )
    const response = await runtime.app.inject({ url: '/api/sessions', headers: trusted })
    expect(response.statusCode).toBe(503)
    expect(response.headers['x-agentic-remote-hub-error']).toBe('1')
    expect(response.json()).toEqual({ error: 'The paired computer is unavailable.' })
  })

  it.each(prefixes)('guards skill discovery and confirmed mutations through %s', async (prefix) => {
    const url = `${prefix}/computers/${runtime.identity.info.id}/skills`
    for (const headers of untrusted) {
      expect((await runtime.app.inject({ url, headers })).statusCode).toBe(403)
      expect((await runtime.app.inject({ method: 'PATCH', url, headers, payload: {} })).statusCode).toBe(403)
    }
    const listed = await runtime.app.inject({ url, headers: trusted })
    expect(listed.statusCode).toBe(200)
    expect(listed.json().skills).toEqual([])
    expect((await runtime.app.inject({ method: 'PATCH', url, headers: trusted, payload: {
      name: 'sample', enabled: false, confirmed: false, revision: listed.json().revision,
    } })).statusCode).toBe(400)
  })
  it.each(prefixes)('guards read-only health diagnostics through %s', async (prefix) => {
    for (const headers of untrusted) {
      expect((await runtime.app.inject({ url: `${prefix}/diagnostics/health`, headers })).statusCode).toBe(403)
    }
    const result = await runtime.app.inject({ url: `${prefix}/diagnostics/health`, headers: trusted })
    expect(result.statusCode).toBe(200)
    expect(result.headers['cache-control']).toBe('no-store')
    expect(result.json()).toMatchObject({ hub: { role: 'hub' }, startup: [], hubFlags: { hostMonitor: true } })
  })
  it.each(prefixes)('guards host reads and live subscriptions through %s', async (prefix) => {
    const base = `${prefix}/computers/${runtime.identity.info.id}/host`
    for (const headers of untrusted) {
      for (const suffix of ['', '/history?range=24h', '/processes', '/live']) {
        expect((await runtime.app.inject({ url: base + suffix, headers })).statusCode).toBe(403)
      }
      await expect(runtime.app.injectWS(`${base}/live`, { headers })).rejects.toThrow('403')
    }
    expect(runtime.hostTelemetry!.sampler.status().viewers).toBe(0)
    expect((await runtime.app.inject({ url: base, headers: trusted })).statusCode).toBe(200)
    expect((await runtime.app.inject({ url: `${base}/history?range=24h`, headers: trusted })).statusCode).toBe(200)
    const socket = await runtime.app.injectWS(`${base}/live`, { headers: trusted })
    expect(runtime.hostTelemetry!.sampler.status().viewers).toBe(1)
    socket.terminate()
  })

  it.each(prefixes)('guards every schedule and run route through %s', async (prefix) => {
    for (const [method, suffix] of [
      ['GET', ''], ['POST', ''], ['GET', '/example'], ['PATCH', '/example'], ['DELETE', '/example'],
      ['POST', '/example/enabled'], ['POST', '/example/archived'], ['POST', '/example/run'],
      ['GET', '/example/runs'], ['GET', '/runs'], ['GET', '/runs/run-id'], ['POST', '/runs/run-id/stop'],
    ] as const) {
      for (const headers of untrusted) {
        expect((await runtime.app.inject({ method, url: `${prefix}/schedules${suffix}`, headers })).statusCode).toBe(403)
      }
    }
    const listed = await runtime.app.inject({ url: `${prefix}/schedules`, headers: trusted })
    expect(listed.statusCode).toBe(200)
    expect(listed.json()).toEqual({ schedules: [] })
  })
  it.each(prefixes)('guards notification reads and every mutation through %s', async (prefix) => {
    for (const [method, suffix] of [
      ['GET', ''], ['GET', '/unread-count'], ['POST', '/read-all'], ['POST', '/bulk'],
      ['POST', `/${'a'.repeat(64)}/read`], ['POST', `/${'a'.repeat(64)}/dismiss`],
    ] as const) {
      for (const headers of untrusted) {
        expect((await runtime.app.inject({ method, url: `${prefix}/notifications${suffix}`, headers })).statusCode).toBe(403)
      }
    }
    const listed = await runtime.app.inject({ url: `${prefix}/notifications`, headers: trusted })
    expect(listed.statusCode).toBe(200)
    expect(listed.json()).toEqual({ notifications: [] })
    expect(await runtime.notificationCenter!.store.unreadCount()).toBe(0)
  })
  it.each(prefixes)('rejects untrusted reads and mutations through %s', async (prefix) => {
    for (const headers of untrusted) {
      const read = await runtime.app.inject({
        url: `${prefix}/computers`, headers,
      })
      expect(read.statusCode).toBe(403)
      const write = await runtime.app.inject({
        method: 'POST',
        url: `${prefix}/computers/${runtime.identity.info.id}/sessions/${session.id}/messages`,
        headers,
        payload: { content: 'Synthetic message, never dispatched' },
      })
      expect(write.statusCode).toBe(403)
    }
    expect(runtime.service.sendMessage).not.toHaveBeenCalled()
  })

  it.each(prefixes)('rejects an untrusted event WebSocket through %s', async (prefix) => {
    await runtime.app.ready()
    for (const headers of untrusted) {
      await expect(
        runtime.app.injectWS(`${prefix}/events`, { headers }).then((socket) => {
          socket.terminate()
          throw new Error('The untrusted WebSocket was accepted')
        }),
      ).rejects.toThrow(/403/)
    }
  })

  it.each(prefixes)('guards launch reconciliation and acknowledged cancellation through %s', async (prefix) => {
    for (const headers of untrusted) {
      expect((await runtime.app.inject({
        url: `${prefix}/computers/${runtime.identity.info.id}/launches/launch-identity`, headers,
      })).statusCode).toBe(403)
      expect((await runtime.app.inject({
        method: 'POST', url: `${prefix}/computers/${runtime.identity.info.id}/sessions/${session.id}/cancel-with-ack`,
        headers, payload: {},
      })).statusCode).toBe(403)
    }
  })

  it('guards separately registered APIs before parsing their payloads', async () => {
    for (const [method, route] of [
      ['GET', '/version'],
      ['GET', '/push/settings'],
      ['POST', '/push/subscriptions'],
      ['POST', '/transcriptions'],
      ['POST', `/computers/${runtime.identity.info.id}/sessions/${session.id}/files`],
      ['GET', `/computers/${runtime.identity.info.id}/launches/launch-identity`],
      ['POST', `/computers/${runtime.identity.info.id}/sessions/${session.id}/cancel-with-ack`],
    ] as const) {
      const response = await runtime.app.inject({
        method, url: `/%61pi${route}`, headers: untrusted[0],
      })
      expect(response.statusCode, route).toBe(403)
    }
  })

  it.each(prefixes)('guards the settings profile through %s and serves it to the trusted origin', async (prefix) => {
    for (const headers of untrusted) {
      const read = await runtime.app.inject({ url: `${prefix}/settings`, headers })
      expect(read.statusCode).toBe(403)
      const write = await runtime.app.inject({
        method: 'PATCH',
        url: `${prefix}/settings`,
        headers,
        payload: { changes: { accent: { value: 'rose', baseRevision: 0 } } },
      })
      expect(write.statusCode).toBe(403)
    }
    expect(runtime.settingsProfileStore?.snapshot().revision).toBe(0)
    const trustedRead = await runtime.app.inject({ url: `${prefix}/settings`, headers: trusted })
    expect(trustedRead.statusCode).toBe(200)
    expect(trustedRead.json().settings).toMatchObject({ revision: 0, values: {} })
  })

  it.each(prefixes)('guards the last-opened session through %s and keeps it for the trusted origin', async (prefix) => {
    const url = `${prefix}/last-opened-session`
    const payload = { computerId: runtime.identity.info.id, sessionId: session.id }
    for (const headers of untrusted) {
      expect((await runtime.app.inject({ url, headers })).statusCode).toBe(403)
      expect((await runtime.app.inject({ method: 'PUT', url, headers, payload })).statusCode).toBe(403)
    }
    expect(runtime.lastOpenedSessionStore?.current()).toBeNull()
    const saved = await runtime.app.inject({ method: 'PUT', url, headers: trusted, payload })
    expect(saved.statusCode).toBe(200)
    expect(saved.json().lastOpened).toMatchObject(payload)
    const read = await runtime.app.inject({ url, headers: trusted })
    expect(read.json()).toEqual(saved.json())
  })

  it.each(prefixes)('guards effective feature flags through %s', async (prefix) => {
    for (const headers of untrusted) {
      expect((await runtime.app.inject({ url: `${prefix}/features`, headers })).statusCode).toBe(403)
    }
    const response = await runtime.app.inject({ url: `${prefix}/features`, headers: trusted })
    expect(response.statusCode).toBe(200)
    expect(response.json()).toMatchObject({
      hubFlags: { notificationCenter: expect.any(Boolean), hostMonitor: expect.any(Boolean), scheduler: expect.any(Boolean) },
    })
  })

  it('allows trusted encoded HTTP routes and event upgrades', async () => {
    const response = await runtime.app.inject({
      url: '/%61pi/computers', headers: trusted,
    })
    expect(response.statusCode).toBe(200)
    const socket = await runtime.app.injectWS('/%61pi/events', { headers: trusted })
    try {
      const received = new Promise<string>((resolve) => {
        socket.on('message', function readSessionEvent(data) {
          const message = JSON.parse(data.toString())
          if (message.type !== 'session.upserted' || message.session?.id !== session.id) return
          socket.off('message', readSessionEvent)
          resolve(data.toString())
        })
      })
      runtime.manager?.emit('event', {
        type: 'session.upserted',
        session: {
          ...session, computerId: runtime.identity.info.id, computerName: 'Review hub',
        },
      })
      expect(JSON.parse(await received)).toMatchObject({
        type: 'session.upserted', session: { id: session.id },
      })
    } finally {
      socket.terminate()
    }
  })

  it('preserves node-token protection and non-API health access', async () => {
    const unknownApi = await runtime.app.inject({
      url: '/api/not-registered', headers: untrusted[0],
    })
    expect(unknownApi.statusCode).toBe(403)
    const node = await runtime.app.inject({
      url: '/%6eode-api/info', headers: untrusted[0],
    })
    expect(node.statusCode).toBe(401)
    const health = await runtime.app.inject({
      url: '/health', headers: untrusted[0],
    })
    expect(health.statusCode).toBe(200)
  })
})
