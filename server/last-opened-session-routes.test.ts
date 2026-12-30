import { EventEmitter } from 'node:events'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import Fastify from 'fastify'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ComputerManager } from './computer-manager.js'
import type { KnowledgeStore } from './knowledge-store.js'
import { registerHubRoutes } from './hub-routes.js'
import { LastOpenedSessionStore } from './last-opened-session-store.js'

const directories: string[] = []
const local = { host: 'localhost' }

afterEach(async () => {
  vi.unstubAllEnvs()
  await Promise.all(
    directories.splice(0).map((directory) => rm(directory, { recursive: true, force: true })),
  )
})

async function lastOpenedStore(): Promise<LastOpenedSessionStore> {
  const directory = await mkdtemp(path.join(tmpdir(), 'hub-last-opened-session-'))
  directories.push(directory)
  const store = new LastOpenedSessionStore(directory, { now: () => Date.parse('2026-12-05T12:00:00.000Z') })
  await store.initialize()
  return store
}

function fakeManager() {
  return Object.assign(new EventEmitter(), {
    captureComputerRegistration: () => () => true,
    listSessions: async () => [],
  }) as unknown as ComputerManager & EventEmitter
}

async function hub(store: LastOpenedSessionStore) {
  const app = Fastify()
  await registerHubRoutes(
    app, fakeManager(), {} as KnowledgeStore, undefined, undefined, undefined, undefined, undefined,
    undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, store,
  )
  return app
}

describe('hub last-opened session routes', () => {
  beforeEach(() => {
    vi.stubEnv('AGENTIC_REMOTE_ALLOWED_ORIGINS', '')
  })

  it('answers that no session has been opened yet', async () => {
    const app = await hub(await lastOpenedStore())

    const response = await app.inject({ method: 'GET', url: '/api/last-opened-session', headers: local })
    expect(response.statusCode).toBe(200)
    expect(response.headers['cache-control']).toBe('no-store')
    expect(response.json()).toEqual({ lastOpened: null })
    await app.close()
  })

  it('records an open and answers it to every browser', async () => {
    const store = await lastOpenedStore()
    const app = await hub(store)
    const lastOpened = { computerId: 'node-1', sessionId: 'session-b', openedAt: '2026-12-05T12:00:00.000Z', open: { browser: 'home', count: 3 } }

    const saved = await app.inject({
      method: 'PUT',
      url: '/api/last-opened-session',
      headers: local,
      payload: { computerId: 'node-1', sessionId: 'session-b', open: lastOpened.open },
    })
    expect(saved.statusCode).toBe(200)
    expect(saved.json()).toEqual({ lastOpened })

    const read = await app.inject({ method: 'GET', url: '/api/last-opened-session', headers: local })
    expect(read.json()).toEqual({ lastOpened })
    expect(store.current()).toEqual(lastOpened)
    await app.close()
  })

  it.each([
    ['no session', { computerId: 'node-1' }],
    ['an empty computer', { computerId: '', sessionId: 'session-b' }],
    ['an empty session', { computerId: 'node-1', sessionId: '' }],
    ['an overlong session', { computerId: 'node-1', sessionId: 's'.repeat(201) }],
    ['a browser without a name', { computerId: 'node-1', sessionId: 'session-b', open: { browser: '', count: 1 } }],
    ['ids that are not text', { computerId: 1, sessionId: ['session-b'] }],
  ])('refuses an open with %s', async (_problem, payload) => {
    const store = await lastOpenedStore()
    const app = await hub(store)

    const response = await app.inject({
      method: 'PUT', url: '/api/last-opened-session', headers: local, payload,
    })
    expect(response.statusCode).toBe(400)
    expect(store.current()).toBeNull()
    await app.close()
  })
})
