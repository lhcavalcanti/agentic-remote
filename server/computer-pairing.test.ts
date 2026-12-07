import { EventEmitter } from 'node:events'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { NodeInfo } from '../shared/contracts.js'
import { buildApp } from './app.js'
import { ComputerManager } from './computer-manager.js'
import { ComputerRegistry } from './computer-registry.js'
import { KnowledgeStore } from './knowledge-store.js'
import { NodeIdentityStore } from './node-identity.js'
import { RemoteNodeClient } from './remote-node-client.js'
import type { SessionService } from './session-service.js'

const directories: string[] = []

afterEach(async () => {
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
  await Promise.all(directories.splice(0).map((directory) =>
    rm(directory, { recursive: true, force: true }),
  ))
})

describe('computer pairing lifecycle', () => {
  it('only routes requests for a managed binding after verifying its peer identity', async () => {
    let nodeId = 'peer-a'
    const fetch = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) =>
      new URL(String(input)).pathname === '/node-api/info'
        ? Response.json({ id: nodeId, name: 'Synthetic peer', version: 'test' })
        : Response.json({ sessions: [] }))
    const mismatch = vi.fn(() => client.stop())
    const client: RemoteNodeClient = new RemoteNodeClient({
      id: 'peer-a', name: 'Peer A', baseUrl: 'http://peer-a.test', token: 'synthetic-only',
    }, mismatch)
    // No event socket has opened. HTTP should verify the peer before handing
    // it any other request, including requests from the scheduler.
    await expect(Promise.all([client.listSessions(), client.listSessions()])).resolves.toEqual([[], []])
    expect(fetch.mock.calls.map(([url]) => new URL(String(url)).pathname)).toEqual([
      '/node-api/info', '/node-api/sessions', '/node-api/sessions',
    ])
    nodeId = 'other-peer'
    await expect(client.getInfo()).rejects.toMatchObject({ statusCode: 409 })
    fetch.mockClear()
    await expect(client.listSessions()).rejects.toMatchObject({ statusCode: 503 })
    expect(mismatch).toHaveBeenCalledOnce()
    expect(fetch).not.toHaveBeenCalled()
    client.stop()
  })

  it('reports a failed peer check as definite non-delivery before creating a session', async () => {
    const fetch = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new DOMException('Synthetic timeout', 'TimeoutError'))
    const client = new RemoteNodeClient({
      id: 'peer-a', name: 'Peer A', baseUrl: 'http://peer-a.test', token: 'synthetic-only',
    }, vi.fn())
    await expect(client.createSession({ cwd: '/synthetic' })).rejects.toMatchObject({
      statusCode: 503, uncertainDelivery: false,
    })
    expect(fetch.mock.calls.map(([url]) => new URL(String(url)).pathname)).toEqual(['/node-api/info'])
    client.stop()
  })

  it('stops waiting at a caller abort without cancelling the shared peer check', async () => {
    let provideInfo!: (response: Response) => void
    const held = new Promise<Response>((resolve) => { provideInfo = resolve })
    const fetch = vi.spyOn(globalThis, 'fetch').mockReturnValueOnce(held)
      .mockImplementation(async () => Response.json({ sessions: [] }))
    const client = new RemoteNodeClient({
      id: 'peer-a', name: 'Peer A', baseUrl: 'http://peer-a.test', token: 'synthetic-only',
    }, vi.fn())
    const controller = new AbortController()
    let refused: unknown
    const cancelled = client.listHistory(controller.signal).catch((error: unknown) => { refused = error })
    const remaining = client.listSessions()
    const matchingPeer = () => Response.json({ id: 'peer-a', name: 'Peer A', version: 'test' })
    try {
      controller.abort()
      await vi.waitFor(() => expect(refused).toMatchObject({ uncertainDelivery: false }), { timeout: 500 })
      expect(fetch.mock.calls.map(([url]) => new URL(String(url)).pathname)).toEqual(['/node-api/info'])
      provideInfo(matchingPeer())
      await expect(remaining).resolves.toEqual([])
      expect(fetch.mock.calls.map(([url]) => new URL(String(url)).pathname)).toEqual([
        '/node-api/info', '/node-api/sessions',
      ])
    } finally {
      provideInfo(matchingPeer())
      await Promise.allSettled([cancelled, remaining])
      client.stop()
    }
  })

  it.each([401, 403])('preserves a %i credential refusal before dispatching a queued prompt', async (statusCode) => {
    const fetch = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      Response.json({ error: 'Pairing credential refused', uncertainDelivery: true }, { status: statusCode }),
    )
    const client = new RemoteNodeClient({
      id: 'peer-a', name: 'Peer A', baseUrl: 'http://peer-a.test', token: 'synthetic-only',
    }, vi.fn())
    await expect(client.dispatchQueuedPrompt('session', 'queued', 'Continue')).rejects.toMatchObject({
      statusCode, message: 'Pairing credential refused', uncertainDelivery: false,
    })
    expect(fetch.mock.calls.map(([url]) => new URL(String(url)).pathname)).toEqual(['/node-api/info'])
    client.stop()
  })

  it('keeps final-URL guidance when the peer check is redirected', async () => {
    const fetch = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(null, { status: 308, headers: { location: 'https://other.invalid' } }),
    )
    const client = new RemoteNodeClient({
      id: 'peer-a', name: 'Peer A', baseUrl: 'http://peer-a.test', token: 'synthetic-only',
    }, vi.fn())
    await expect(client.createSession({ cwd: '/synthetic' })).rejects.toMatchObject({
      statusCode: 502, message: expect.stringContaining('Configure the final node URL'), uncertainDelivery: false,
    })
    await expect(client.dispatchQueuedPrompt('session', 'queued', 'Continue')).rejects.toMatchObject({
      name: 'RemoteNodeRedirectError', statusCode: 502, uncertainDelivery: false,
    })
    expect(fetch.mock.calls.map(([url]) => new URL(String(url)).pathname)).toEqual(['/node-api/info', '/node-api/info'])
    client.stop()
  })

  it.each(['listSkills', 'listMcpServers'] as const)('keeps final-URL guidance in %s when verification redirects', async (read) => {
    const fetch = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(null, { status: 308, headers: { location: 'https://other.invalid' } }),
    )
    const client = new RemoteNodeClient({
      id: 'peer-a', name: 'Peer A', baseUrl: 'http://peer-a.test', token: 'synthetic-only',
    }, vi.fn())
    await expect(client[read]('session', 'copilot')).rejects.toMatchObject({
      name: 'RemoteNodeRedirectError', statusCode: 502,
      message: expect.stringContaining('Configure the final node URL'),
    })
    expect(fetch.mock.calls.map(([url]) => new URL(String(url)).pathname)).toEqual(['/node-api/info'])
    client.stop()
  })

  it('distinguishes a missing identity endpoint from a missing session', async () => {
    const fetch = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      Response.json({ error: 'Identity endpoint not found' }, { status: 404 }),
    )
    const client = new RemoteNodeClient({
      id: 'peer-a', name: 'Peer A', baseUrl: 'http://peer-a.test', token: 'synthetic-only',
    }, vi.fn())
    await expect(client.getSession('session')).rejects.toMatchObject({ statusCode: 503, uncertainDelivery: false })
    expect(fetch.mock.calls.map(([url]) => new URL(String(url)).pathname)).toEqual(['/node-api/info'])

    fetch.mockResolvedValueOnce(Response.json({ id: 'peer-a', name: 'Peer A', version: 'test' }))
      .mockResolvedValueOnce(Response.json({ error: 'Session not found' }, { status: 404 }))
    await expect(client.getSession('session')).rejects.toMatchObject({ statusCode: 404, message: 'Session not found' })
    client.stop()
  })

  it('does not make queued delivery uncertain when the identity check sends no dispatch', async () => {
    const fetch = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      Response.json({ error: 'Identity endpoint not found' }, { status: 404 }),
    )
    const client = new RemoteNodeClient({
      id: 'peer-a', name: 'Peer A', baseUrl: 'http://peer-a.test', token: 'synthetic-only',
    }, vi.fn())
    await expect(client.dispatchQueuedPrompt('session', 'queued', 'Continue')).rejects.toMatchObject({
      statusCode: 503, uncertainDelivery: false,
    })
    expect(fetch.mock.calls.map(([url]) => new URL(String(url)).pathname)).toEqual(['/node-api/info'])
    const receipt = { outcome: 'sent', promptId: 'queued', attemptId: '12345678-0000-4000-8000-012345678900' }
    fetch.mockResolvedValueOnce(Response.json({ id: 'peer-a', name: 'Peer A', version: 'test' }))
      .mockResolvedValueOnce(Response.json(receipt))
    await expect(client.dispatchQueuedPrompt('session', 'queued', 'Continue')).resolves.toEqual(receipt)
    client.stop()
  })

  it('gives node Stop its full transport budget after peer verification', async () => {
    const timeout = vi.spyOn(AbortSignal, 'timeout')
    let provideInfo!: (response: Response) => void
    const held = new Promise<Response>((resolve) => { provideInfo = resolve })
    const stopAck = { sessionId: 'session', outcome: 'stopped', checkedAt: '2026-12-06T17:00:00Z', scope: 'provider-owned' }
    const fetch = vi.spyOn(globalThis, 'fetch').mockReturnValueOnce(held)
      .mockImplementation(async () => Response.json(stopAck))
    const client = new RemoteNodeClient({
      id: 'peer-a', name: 'Peer A', baseUrl: 'http://peer-a.test', token: 'synthetic-only',
    }, vi.fn())
    const stopping = client.cancelWithAck('session', 10_000)
    const matchingPeer = () => Response.json({ id: 'peer-a', name: 'Peer A', version: 'test' })
    try {
      expect(fetch).toHaveBeenCalledOnce()
      expect(timeout.mock.calls).toEqual([[15_000]])
      provideInfo(matchingPeer())
      await expect(stopping).resolves.toEqual(stopAck)
      expect(timeout.mock.calls).toEqual([[15_000], [15_000]])
    } finally {
      provideInfo(matchingPeer())
      await Promise.allSettled([stopping])
      client.stop()
    }
  })

  it('refuses old same-ID Knowledge roots during failed cleanup and after restart', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'computer-pairing-test-'))
    directories.push(directory)
    vi.stubEnv('AGENTIC_REMOTE_ALLOWED_ORIGINS', '')
    vi.stubEnv('AGENTIC_REMOTE_FEATURE_SCHEDULER', 'off')
    vi.stubEnv('AGENTIC_REMOTE_TRANSCRIPTION_COMPUTER', '')
    vi.spyOn(RemoteNodeClient.prototype, 'connect').mockImplementation(() => undefined)
    vi.spyOn(RemoteNodeClient.prototype, 'getInfo').mockResolvedValue({ id: 'peer-a', name: 'Peer A', version: 'test' })
    const list = vi.spyOn(RemoteNodeClient.prototype, 'listKnowledge')
      .mockResolvedValue({ path: '.', entries: [] })
    const read = vi.spyOn(RemoteNodeClient.prototype, 'readKnowledgeFile')
      .mockRejectedValue(new Error('Synthetic stale route was contacted'))
    const boot = (knowledgeStore: KnowledgeStore) => buildApp({
      dataDirectory: directory, knowledgeStore, logger: false, managerAgent: false,
      transcriptionService: { initialize: async () => {}, stop: async () => {}, transcribe: vi.fn() },
    })
    const catalog = new KnowledgeStore(directory)
    const runtime = await boot(catalog)
    const headers = { host: 'localhost', origin: 'http://localhost' }
    let rejectCleanup: ((error: Error) => void) | undefined
    try {
      await runtime.manager!.registerComputer({ baseUrl: 'http://peer-a.test', token: 'synthetic-old' })
      const root = await catalog.addRoot({
        computerId: 'peer-a', computerName: 'Peer A', path: '/synthetic/folder', name: 'Old root',
      })
      const url = `/api/knowledge/roots/${root.id}`
      expect((await runtime.app.inject({ url: `${url}/entries`, headers })).statusCode).toBe(200)
      list.mockClear()
      vi.spyOn(catalog, 'removeRootsForComputer').mockImplementationOnce(() =>
        new Promise((_resolve, reject) => { rejectCleanup = reject }))
      const replacement = runtime.app.inject({
        method: 'POST', url: '/api/computers/peer-a/replace', headers,
        payload: { baseUrl: 'http://peer-b.test', token: 'synthetic-new', confirm: true },
      }).then((response) => response)
      await vi.waitFor(() => expect(rejectCleanup).toBeDefined())
      expect((await runtime.app.inject({ url: `${url}/entries`, headers })).statusCode).toBe(404)
      expect((await runtime.app.inject({ url: `${url}/file?path=note.md`, headers })).statusCode).toBe(404)
      rejectCleanup?.(new Error('Synthetic catalog write failure'))
      expect((await replacement).statusCode).toBe(200)
      expect(list).not.toHaveBeenCalled()
      expect(read).not.toHaveBeenCalled()
      await runtime.app.close()
      const restarted = await boot(new KnowledgeStore(directory))
      try {
        expect((await restarted.app.inject({ url: `${url}/entries`, headers })).statusCode).toBe(404)
        expect((await restarted.app.inject({ url: '/api/knowledge/roots', headers })).json().roots).toEqual([])
        expect(list).not.toHaveBeenCalled()
      } finally {
        await restarted.app.close()
      }
    } finally {
      rejectCleanup?.(new Error('Synthetic catalog cleanup cancelled'))
      await runtime.app.close()
    }
  })

  it('keeps Add non-destructive, rejects reconnect substitution, and rotates Replace generation', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'computer-pairing-test-'))
    directories.push(directory)
    const peers: Record<string, NodeInfo> = {
      'http://peer-a.test': { id: 'peer-a', name: 'Peer A', version: 'test' },
      'http://peer-b.test': { id: 'peer-b', name: 'Peer B', version: 'test' },
      'http://peer-c.test': { id: 'peer-b', name: 'Peer B replacement', version: 'test' },
    }
    vi.spyOn(RemoteNodeClient.prototype, 'getInfo').mockImplementation(async function (this: RemoteNodeClient) {
      const info = peers[this.computer.baseUrl]
      if (!info) throw new Error('Unknown synthetic peer')
      return info
    })
    vi.spyOn(RemoteNodeClient.prototype, 'connect').mockImplementation(() => undefined)
    const transfers = vi.spyOn(RemoteNodeClient.prototype, 'listKnowledge')
      .mockRejectedValue(new Error('Synthetic stale route was contacted'))
    const registry = new ComputerRegistry(directory)
    const service = Object.assign(new EventEmitter(), { providers: () => [] }) as unknown as SessionService
    const identity = {
      info: { id: 'hub', name: 'Hub', version: 'test' },
      lifecycleGeneration: 'hub-generation',
    } as unknown as NodeIdentityStore
    const manager = new ComputerManager(service, identity, registry)
    await manager.initialize()

    const added = await manager.addComputer({ baseUrl: 'http://peer-a.test', token: 'token-a', name: 'Build peer' })
      .catch((error: unknown) => { throw error })
    const firstGeneration = added.lifecycleGeneration
    const firstClient = manager['clients'].get('peer-a')
    await expect(manager.addComputer({ baseUrl: 'http://peer-a.test', token: 'token-a', name: 'Changed name' }))
      .rejects.toMatchObject({ statusCode: 409 })
    expect(manager['clients'].get('peer-a')).toBe(firstClient)
    expect(manager.listComputers().find((computer) => computer.id === 'peer-a')).toMatchObject({
      name: 'Build peer', lifecycleGeneration: firstGeneration,
    })

    peers['http://peer-a.test'] = peers['http://peer-b.test']
    await expect(manager.reconnectComputer('peer-a')).rejects.toMatchObject({ statusCode: 409 })
    expect(manager.listComputers().find((computer) => computer.id === 'peer-a')).toMatchObject({
      online: false, lifecycleGeneration: firstGeneration,
    })
    expect(registry.get('peer-a')).toMatchObject({ baseUrl: 'http://peer-a.test', lifecycleGeneration: firstGeneration })
    await expect(manager.listKnowledge('peer-a', '/synthetic')).rejects.toThrow()
    expect(transfers).not.toHaveBeenCalled()

    const replaced = await manager.replaceComputer('peer-a', { baseUrl: 'http://peer-b.test', token: 'token-b', confirm: true })
    expect(replaced.id).toBe('peer-b')
    expect(replaced.lifecycleGeneration).not.toBe(firstGeneration)
    expect(registry.list().map((computer) => computer.id)).toEqual(['peer-b'])

    const currentClient = manager['clients'].get('peer-b')!
    manager['sessionCache'].set('peer-b', [])
    manager['metadataClients'].set('peer-b', currentClient)
    const events: Array<{ type: string; computerId?: string }> = []
    manager.on('event', (event) => {
      if (event.type === 'computer.removed') events.push(event)
    })
    await manager.replaceComputer('peer-b', {
      baseUrl: 'http://peer-c.test', token: 'token-c', confirm: true,
    })
    expect(manager['sessionCache'].has('peer-b')).toBe(false)
    expect(manager['metadataClients'].has('peer-b')).toBe(false)
    expect(events).toContainEqual({ type: 'computer.removed', computerId: 'peer-b' })
    manager.stop()
  })
})
