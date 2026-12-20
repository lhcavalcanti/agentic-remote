import Fastify from 'fastify'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { z } from 'zod'
import { afterEach, describe, expect, it } from 'vitest'
import { PushNotificationService } from './push-notification-service.js'
import { registerPushRoutes } from './push-routes.js'

const directories: string[] = []
const subscription = {
  endpoint: 'https://push.example.test/device-one',
  expirationTime: null,
  keys: { p256dh: 'public-key-value', auth: 'auth-key-value' },
}

afterEach(async () => {
  await Promise.all(
    directories.splice(0).map((directory) =>
      rm(directory, { recursive: true, force: true }),
    ),
  )
})

describe('push device routes', () => {
  it.each([
    '/api/push/session-mute', '/api/push/session-mute/confirmed',
  ])('guards %s against a pairing change before the write', async (url) => {
    const directory = await mkdtemp(path.join(tmpdir(), 'push-mute-pairing-'))
    directories.push(directory)
    const push = new PushNotificationService(directory)
    await push.initialize()
    const app = Fastify({ logger: false })
    let generation = 'selected'
    const manager = {
      computerPairingGeneration: (computerId: string) => computerId === 'worker' ? generation : undefined,
      withComputerPairingExclusive: async <T>(computerId: string, operation: () => Promise<T>) => {
        expect(computerId).toBe('worker')
        generation = 'replacement'
        return operation()
      },
    }
    try {
      await registerPushRoutes(app, push, manager)
      const mute = (expected?: string, muted = true) => app.inject({
        method: 'PUT', url,
        headers: expected ? { 'x-agentic-remote-pairing-generation': expected } : undefined,
        payload: { computerId: 'worker', sessionId: 'session', muted },
      })
      expect((await mute('selected')).statusCode).toBe(409)
      expect(push.settings().mutedSessions).toEqual([])
      expect((await mute('replacement')).json().mutedSessions).toEqual(['worker:session'])
      if (url.endsWith('/confirmed')) {
        expect((await mute(undefined, false)).statusCode).toBe(409)
        expect(push.settings().mutedSessions).toEqual(['worker:session'])
        expect((await mute('replacement', false)).json().mutedSessions).toEqual([])
      } else {
        expect((await mute(undefined, false)).json().mutedSessions).toEqual([])
      }
    } finally {
      await app.close()
    }
  })

  it('returns redacted inventory and keeps revoke idempotent against stale refresh', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'push-routes-test-'))
    directories.push(directory)
    const push = new PushNotificationService(directory)
    await push.initialize()
    const app = Fastify({ logger: false })
    app.setErrorHandler((error, _request, reply) => {
      const status = error instanceof z.ZodError
        ? 400
        : (error as { statusCode?: number }).statusCode ?? 500
      return reply.code(status).send({
        error: error instanceof Error ? error.message : String(error),
      })
    })
    await registerPushRoutes(app, push)

    const enrollment = await app.inject({
      method: 'POST',
      url: '/api/push/devices',
      payload: { subscription, label: '  Desk browser  ' },
    })
    expect(enrollment.statusCode).toBe(201)
    let credentials = enrollment.json() as { managementId: string; grant: string }
    expect(credentials.managementId).toMatch(/^[a-f0-9-]{36}$/)
    expect(credentials.grant).toMatch(/^[A-Za-z0-9_-]{43}$/)
    expect(enrollment.json()).toMatchObject({ created: true })

    const reEnrollment = await app.inject({
      method: 'POST',
      url: '/api/push/devices',
      payload: { subscription, label: 'Unchanged on re-enrollment' },
    })
    expect(reEnrollment.statusCode).toBe(200)
    expect(reEnrollment.json()).toMatchObject({
      managementId: credentials.managementId, grant: credentials.grant, created: false,
    })

    const claim = await app.inject({
      method: 'POST',
      url: '/api/push/devices/claim',
      payload: { subscription },
    })
    expect(claim.statusCode).toBe(200)
    const claimed = claim.json().enrollment as { managementId: string; grant: string }
    expect(claimed.managementId).toBe(credentials.managementId)
    expect(claimed.grant).toBe(credentials.grant)
    credentials = claimed
    const concurrentClaims = await Promise.all([
      app.inject({
        method: 'POST',
        url: '/api/push/devices/claim',
        payload: { subscription },
      }),
      app.inject({
        method: 'POST',
        url: '/api/push/devices/claim',
        payload: { subscription },
      }),
    ])
    expect(concurrentClaims.map((response) =>
      response.json().enrollment.grant,
    )).toEqual([credentials.grant, credentials.grant])

    const inventory = await app.inject({
      method: 'GET',
      url: '/api/push/devices',
    })
    expect(inventory.statusCode).toBe(200)
    expect(inventory.json()).toEqual({
      devices: [{
        managementId: credentials.managementId,
        label: 'Desk browser',
        generic: false,
      }],
    })
    expect(inventory.body).not.toContain(subscription.endpoint)
    expect(inventory.body).not.toContain(subscription.keys.p256dh)
    expect(inventory.body).not.toContain(subscription.keys.auth)
    expect(inventory.body).not.toContain(credentials.grant)

    expect((await app.inject({
      method: 'PATCH',
      url: `/api/push/devices/${credentials.managementId}`,
      payload: { label: 'Phone', generic: true },
    })).statusCode).toBe(204)
    expect((await app.inject({
      method: 'PATCH',
      url: `/api/push/devices/${credentials.managementId}`,
      payload: { label: '   ' },
    })).statusCode).toBe(400)

    for (let attempt = 0; attempt < 2; attempt += 1) {
      expect((await app.inject({
        method: 'DELETE',
        url: `/api/push/devices/${credentials.managementId}`,
      })).statusCode).toBe(204)
    }

    expect((await app.inject({
      method: 'POST',
      url: `/api/push/devices/${credentials.managementId}/refresh`,
      payload: { grant: credentials.grant, subscription },
    })).statusCode).toBe(410)
    expect((await app.inject({
      method: 'POST',
      url: '/api/push/subscriptions',
      payload: subscription,
    })).statusCode).toBe(410)
    expect((await app.inject({
      method: 'POST',
      url: '/api/push/devices/claim',
      payload: { subscription },
    })).json()).toEqual({ enrollment: null })
    expect((await app.inject({
      method: 'GET',
      url: '/api/push/devices',
    })).json()).toEqual({ devices: [] })
    await app.close()
  })
})
