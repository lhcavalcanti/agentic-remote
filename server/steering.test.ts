import { EventEmitter } from 'node:events'
import Fastify from 'fastify'
import websocket from '@fastify/websocket'
import { expect, it, vi } from 'vitest'
import type { SteerMessageInput } from '../shared/contracts.js'
import { ComputerManager } from './computer-manager.js'
import type { ComputerRegistry } from './computer-registry.js'
import { registerHubRoutes } from './hub-routes.js'
import type { KnowledgeStore } from './knowledge-store.js'
import type { NodeIdentityStore } from './node-identity.js'
import { registerNodeRoutes } from './node-routes.js'
import { ProviderSessionService } from './provider-session-service.js'
import { RemoteNodeClient } from './remote-node-client.js'
import type { SessionService } from './session-service.js'
import type { TranscriptionService } from './transcription-service.js'

it('routes guarded steering through the paired owner only, without downgrading to messages', async () => {
  const hub = Fastify()
  const node = Fastify()
  const session = { id: 'chat', status: 'running', messages: [] }
  const sent: SteerMessageInput[] = []
  const legacy = Object.assign(new EventEmitter(), {
    providers: () => [], hasSession: () => true, sendMessage: vi.fn(),
  })
  const owner = Object.assign(new EventEmitter(), {
    providers: () => [], hasSession: (id: string) => id === session.id,
    steerMessage: async (_id: string, input: SteerMessageInput) => { sent.push(input); return session },
  })
  const service = new ProviderSessionService(owner as unknown as SessionService, legacy as unknown as SessionService)
  const worker = { id: 'worker', name: 'Worker', baseUrl: 'http://worker.test', token: 'test', lifecycleGeneration: 'paired' }
  const manager = new ComputerManager(legacy as unknown as SessionService,
    { info: { id: 'local' } } as NodeIdentityStore, { list: () => [worker] } as unknown as ComputerRegistry)
  manager['clients'].set(worker.id, new RemoteNodeClient(worker))
  vi.stubEnv('AGENTIC_REMOTE_ALLOWED_ORIGINS', '')
  const fetch = vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, init) => {
    const reply = await node.inject({
      method: 'POST', url: new URL(String(url)).pathname, headers: Object.fromEntries(new Headers(init?.headers).entries()),
      payload: String(init?.body),
    })
    return new Response(reply.body, { status: reply.statusCode })
  })
  try {
    await node.register(websocket)
    await registerNodeRoutes(node, service, { info: worker, token: worker.token } as unknown as NodeIdentityStore,
      {} as TranscriptionService)
    await registerHubRoutes(hub, manager, {} as KnowledgeStore)
    const catalog = await hub.inject({ url: '/api/computers', headers: { host: 'localhost' } })
    expect(catalog.json().computers).toContainEqual(expect.objectContaining({ id: 'worker', supportsSteerRoute: true }))
    const payload = { content: 'Guide', expectedForegroundTurnId: 'first' }
    const steer = (body: object, generation = 'paired', id = 'chat') => hub.inject({
      method: 'POST', url: `/api/computers/worker/sessions/${id}/steer`, payload: body,
      headers: { host: 'localhost', 'x-agentic-remote-pairing-generation': generation },
    })
    expect((await steer(payload, 'retired')).statusCode).toBe(409)
    expect((await steer({ content: 'Missing guard' })).statusCode).toBeGreaterThanOrEqual(400)
    expect((await steer({ ...payload, enqueue: true })).statusCode).toBeGreaterThanOrEqual(400)
    const missingGuard = await node.inject({
      method: 'POST', url: '/node-api/sessions/chat/steer', payload: { content: 'No fallback' },
      headers: { authorization: 'Bearer test' },
    })
    expect(missingGuard.statusCode).toBeGreaterThanOrEqual(400)
    expect(fetch).not.toHaveBeenCalled()
    expect((await steer(payload)).statusCode).toBe(202)
    expect(sent).toEqual([payload])
    expect((await steer(payload, 'paired', 'unsupported')).statusCode).toBe(409)
    fetch.mockResolvedValueOnce(new Response('{}', { status: 404 }))
    expect((await steer(payload)).statusCode).toBe(404)
    expect(fetch).toHaveBeenCalledTimes(3)
    expect(legacy.sendMessage).not.toHaveBeenCalled()
    expect(sent).toEqual([payload])
  } finally {
    fetch.mockRestore()
    vi.unstubAllEnvs()
    manager.stop()
    await hub.close()
    await node.close()
  }
})

// A Stop's hold reaches the paired node, from the composer and from a card's reply (#1170).
it('passes a Stop\'s hold through the paired node', async () => {
  const hub = Fastify()
  const node = Fastify()
  const legacy = Object.assign(new EventEmitter(), { providers: () => [], hasSession: () => false })
  const cancel = vi.fn(async () => undefined)
  const replyPermission = vi.fn(async (sessionId: string) => ({ id: sessionId }))
  const owner = Object.assign(new EventEmitter(), {
    providers: () => [], hasSession: (id: string) => id === 'chat', cancel, replyPermission,
  })
  const service = new ProviderSessionService(owner as unknown as SessionService, legacy as unknown as SessionService)
  const worker = { id: 'worker', name: 'Worker', baseUrl: 'http://worker.test', token: 'test', lifecycleGeneration: 'paired' }
  const manager = new ComputerManager(legacy as unknown as SessionService,
    { info: { id: 'local' } } as NodeIdentityStore, { list: () => [worker] } as unknown as ComputerRegistry)
  manager['clients'].set(worker.id, new RemoteNodeClient(worker))
  vi.stubEnv('AGENTIC_REMOTE_ALLOWED_ORIGINS', '')
  const fetch = vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, init) => {
    const reply = await node.inject({
      method: 'POST', url: new URL(String(url)).pathname, headers: Object.fromEntries(new Headers(init?.headers).entries()),
      payload: String(init?.body),
    })
    return new Response(reply.body, { status: reply.statusCode })
  })
  try {
    await node.register(websocket)
    await registerNodeRoutes(node, service, { info: worker, token: worker.token } as unknown as NodeIdentityStore,
      {} as TranscriptionService)
    await registerHubRoutes(hub, manager, {} as KnowledgeStore)
    const stop = (payload: object) => hub.inject({
      method: 'POST', url: '/api/computers/worker/sessions/chat/cancel', payload, headers: { host: 'localhost' },
    })
    expect((await stop({ hold: true })).statusCode).toBe(202)
    expect(cancel.mock.calls).toEqual([['chat', { hold: true }]])
    const reply = (payload: object) => hub.inject({
      method: 'POST', url: '/api/computers/worker/sessions/chat/permissions/fixture-card', payload, headers: { host: 'localhost' },
    })
    expect((await reply({ optionId: 'terminal:stop', hold: true })).statusCode).toBe(200)
    expect((await reply({ optionId: 'terminal:allow' })).statusCode).toBe(200)
    expect(replyPermission.mock.calls).toEqual([
      ['chat', 'fixture-card', 'terminal:stop', { hold: true }],
      ['chat', 'fixture-card', 'terminal:allow'],
    ])
  } finally {
    fetch.mockRestore()
    vi.unstubAllEnvs()
    manager.stop()
    await hub.close()
    await node.close()
  }
})
