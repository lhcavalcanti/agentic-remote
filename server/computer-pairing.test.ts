import { EventEmitter } from 'node:events'
import { mkdtemp, rename, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { audioOwnerBinding } from '../shared/audio-owners.js'
import type { HubEvent, NodeInfo, SessionDetail, WorkspaceFile, WorkspaceListing } from '../shared/contracts.js'
import type { LaunchReconciliation, PromptAcceptanceReceipt } from '../shared/launch-identity.js'
import type { Schedule, ScheduleRun } from '../shared/schedules.js'
import { buildApp } from './app.js'
import { ComputerManager } from './computer-manager.js'
import { ComputerRegistry } from './computer-registry.js'
import { KnowledgeStore } from './knowledge-store.js'
import { ManagerStore } from './manager-store.js'
import { NodeIdentityStore } from './node-identity.js'
import { RemoteNodeClient } from './remote-node-client.js'
import { SessionOrderStore } from './session-order-store.js'
import { SessionKnowledgeStore } from './session-knowledge-store.js'
import type { SessionService } from './session-service.js'

const disk = await vi.importActual<typeof import('node:fs/promises')>('node:fs/promises')
vi.mock('node:fs/promises', async (importOriginal) => {
  const fs = await importOriginal<typeof import('node:fs/promises')>()
  return { ...fs, rename: vi.fn(fs.rename) }
})

const directories: string[] = []

afterEach(async () => {
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
  vi.mocked(rename).mockReset().mockImplementation(disk.rename)
  await Promise.all(directories.splice(0).map((directory) =>
    rm(directory, { recursive: true, force: true }),
  ))
})

describe('computer pairing lifecycle', () => {
  it.each([
    ['a different identity', 'other-peer', 409],
    ['a missing identity', undefined, 502],
  ] as const)('stops routing a managed binding that rechecks as %s', async (_name, invalidId, statusCode) => {
    let nodeId: string | undefined = 'peer-a'
    const fetch = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) =>
      new URL(String(input)).pathname === '/node-api/info'
        ? Response.json({ id: nodeId, name: 'Synthetic peer', version: 'test' })
        : Response.json({ sessions: [] }))
    const mismatch = vi.fn(() => client.stop())
    const client: RemoteNodeClient = new RemoteNodeClient({
      id: 'hub-routing-alias', nodeId: 'peer-a', name: 'Peer A', baseUrl: 'http://peer-a.test', token: 'synthetic-only',
    }, mismatch)
    // No event socket has opened. HTTP should verify the peer before handing
    // it any other request, including requests from the scheduler.
    await expect(Promise.all([client.listSessions(), client.listSessions()])).resolves.toEqual([[], []])
    expect(fetch.mock.calls.map(([url]) => new URL(String(url)).pathname)).toEqual([
      '/node-api/info', '/node-api/sessions', '/node-api/sessions',
    ])
    nodeId = invalidId
    await expect(client.getInfo()).rejects.toMatchObject({ statusCode })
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

  it('refuses an operation when the binding retires after verification but before dispatch', async () => {
    const fetch = vi.spyOn(globalThis, 'fetch').mockImplementation(async () =>
      Response.json({ id: 'peer-a', name: 'Peer A', version: 'test' }),
    )
    const client = new RemoteNodeClient({
      id: 'peer-a', name: 'Peer A', baseUrl: 'http://peer-a.test', token: 'synthetic-only',
    }, vi.fn())
    const verify = client['verifyIdentity'].bind(client)
    vi.spyOn(client as unknown as { verifyIdentity: typeof verify }, 'verifyIdentity')
      .mockImplementation(async (signal) => { await verify(signal); client.stop() })

    const outcome = await client.createSession({ cwd: '/synthetic' }).catch((error: unknown) => error)
    expect(fetch.mock.calls.map(([url]) => new URL(String(url)).pathname)).toEqual(['/node-api/info'])
    expect(outcome).toMatchObject({ statusCode: 503, uncertainDelivery: false })
  })

  it('aborts in-flight HTTP for a retired registration', async () => {
    let releaseResponse!: (response: Response) => void
    const response = new Promise<Response>((resolve) => { releaseResponse = resolve })
    const fetch = vi.spyOn(globalThis, 'fetch').mockReturnValue(response)
    const client = new RemoteNodeClient({
      id: 'peer-a', name: 'Peer A', baseUrl: 'http://peer-a.test', token: 'synthetic-only',
    }, vi.fn(), { id: 'peer-a', name: 'Peer A', version: 'test' })
    const read = client.listSessions()
    try {
      await vi.waitFor(() => expect(fetch).toHaveBeenCalledOnce())
      client.stop()
      expect(fetch.mock.calls[0]?.[1]?.signal?.aborted).toBe(true)
      releaseResponse(Response.json({ sessions: [] }))
      await expect(read).rejects.toThrow()
    } finally {
      releaseResponse(Response.json({ sessions: [] }))
      await Promise.allSettled([read])
      client.stop()
    }
  })

  it.each(['send', 'approve trust', 'create'] as const)('checks Stop again before remote %s leaves peer verification', async (operation) => {
    let provideInfo!: (response: Response) => void
    const identity = new Promise<Response>((resolve) => { provideInfo = resolve })
    const fetch = vi.spyOn(globalThis, 'fetch').mockReturnValueOnce(identity)
      .mockImplementation(async () => Response.json({}))
    const client = new RemoteNodeClient({
      id: 'peer-a', name: 'Peer A', baseUrl: 'http://peer-a.test', token: 'synthetic-only',
    }, vi.fn())
    let stopping = false
    const assertActive = () => { if (stopping) throw new Error('Synthetic stop intent') }
    const perform = {
      send: () => client.sendMessage('session', { content: 'Do not dispatch' }, assertActive),
      'approve trust': () => client.replyPermission('session', 'trust', { optionId: 'terminal:allow' }, assertActive),
      create: () => client.createSession({ cwd: '/synthetic' }, assertActive),
    }
    const result = perform[operation]().catch((error: unknown) => error)
    const matchingPeer = () => Response.json({ id: 'peer-a', name: 'Peer A', version: 'test' })
    try {
      await vi.waitFor(() => expect(fetch).toHaveBeenCalledOnce())
      stopping = true
      provideInfo(matchingPeer())
      const outcome = await result
      expect(fetch.mock.calls.map(([url]) => new URL(String(url)).pathname)).toEqual(['/node-api/info'])
      expect(outcome).toMatchObject({ message: 'Synthetic stop intent' })
    } finally {
      provideInfo(matchingPeer())
      await result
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

  it.each(['replace', 'remove'] as const)('retires old Knowledge roots before %s and on a generation-blind rollback', async (action) => {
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
    const boot = (knowledgeStore: KnowledgeStore, dataDirectory = directory) => buildApp({
      dataDirectory, knowledgeStore, logger: false, managerAgent: false,
      transcriptionService: { initialize: async () => {}, stop: async () => {}, transcribe: vi.fn() },
    })
    const catalog = new KnowledgeStore(directory)
    const runtime = await boot(catalog)
    const headers = { host: 'localhost', origin: 'http://localhost' }
    let releaseList!: (value: WorkspaceListing) => void
    let releaseFile!: (value: WorkspaceFile) => void
    const listing = { path: '.', entries: [] }
    const file = {
      name: 'note.md', path: 'note.md', kind: 'markdown' as const, size: 10,
      mimeType: 'text/markdown', content: 'Old folder',
    }
    try {
      const peer = await runtime.manager!.registerComputer({ baseUrl: 'http://peer-a.test', token: 'synthetic-old' })
      const root = await catalog.addRoot({
        computerId: 'peer-a', computerName: 'Peer A', path: '/synthetic/folder', name: 'Old root',
        lifecycleGeneration: peer.lifecycleGeneration,
      })
      const url = `/api/knowledge/roots/${root.id}`
      expect((await runtime.app.inject({ url: `${url}/entries`, headers })).statusCode).toBe(200)
      list.mockClear()
      list.mockReturnValueOnce(new Promise((resolve) => { releaseList = resolve }))
      read.mockReturnValueOnce(new Promise((resolve) => { releaseFile = resolve }))
      const pendingList = runtime.app.inject({ url: `${url}/entries`, headers }).then((response) => response)
      const pendingFile = runtime.app.inject({ url: `${url}/file?path=note.md`, headers }).then((response) => response)
      await vi.waitFor(() => {
        expect(list).toHaveBeenCalledOnce()
        expect(read).toHaveBeenCalledOnce()
      })
      const retire = () => action === 'replace'
        ? runtime.app.inject({
          method: 'POST', url: '/api/computers/peer-a/replace', headers,
          payload: {
            baseUrl: 'http://peer-b.test', token: 'synthetic-new', confirm: true,
            expectedLifecycleGeneration: peer.lifecycleGeneration,
          },
        })
        : runtime.app.inject({ method: 'DELETE', url: '/api/computers/peer-a', headers })
      vi.spyOn(catalog, 'removeRootsForComputer').mockRejectedValueOnce(new Error('Synthetic catalog write failure'))
      expect((await retire()).statusCode).toBeGreaterThanOrEqual(400)
      expect(runtime.manager!.computerPairingGeneration(peer.id)).toBe(peer.lifecycleGeneration)
      expect(catalog.getRoot(root.id)?.id).toBe(root.id)
      const registryFile = path.join(directory, 'computers.json')
      vi.mocked(rename).mockImplementation(async (source, destination) => {
        if (destination === registryFile) throw new Error('Synthetic registry rename failure')
        return disk.rename(source, destination)
      })
      expect((await retire()).statusCode).toBeGreaterThanOrEqual(400)
      expect(runtime.manager!.computerPairingGeneration(peer.id)).toBe(peer.lifecycleGeneration)
      expect(catalog.getRoot(root.id)?.id).toBe(root.id)
      const persistedCatalog = new KnowledgeStore(directory)
      await persistedCatalog.initialize()
      expect(persistedCatalog.getRoot(root.id)?.id).toBe(root.id)
      const beforePublish = await mkdtemp(path.join(tmpdir(), 'knowledge-before-publish-'))
      const afterPublish = await mkdtemp(path.join(tmpdir(), 'knowledge-after-publish-'))
      directories.push(beforePublish, afterPublish)
      const captureDisk = async (target: string) => {
        for (const file of ['computers.json', 'knowledge.json', 'knowledge-confined.json', 'knowledge-retirement.json']) {
          await disk.copyFile(path.join(directory, file), path.join(target, file)).catch((error: NodeJS.ErrnoException) => {
            if (error.code !== 'ENOENT') throw error
          })
        }
      }
      vi.mocked(rename).mockImplementation(async (source, destination) => {
        if (destination === registryFile) await captureDisk(beforePublish)
        await disk.rename(source, destination)
        if (destination === registryFile) await captureDisk(afterPublish)
      })
      const retired = await retire()
      expect(retired.statusCode).toBe(action === 'replace' ? 200 : 204)
      vi.mocked(rename).mockImplementation(disk.rename)
      for (const [image, expectedRoots] of [[beforePublish, [root.id]], [afterPublish, []]] as const) {
        const crashStore = new KnowledgeStore(image)
        const restarted = await boot(crashStore, image)
        try {
          expect(crashStore.listRoots().map(({ id }) => id)).toEqual(expectedRoots)
        } finally {
          await restarted.app.close()
        }
      }
      expect(runtime.manager!.listComputers().some(({ id }) => id === peer.id)).toBe(false)
      expect((await runtime.app.inject({ url: `${url}/entries`, headers })).statusCode).toBe(404)
      expect((await runtime.app.inject({ url: `${url}/file?path=note.md`, headers })).statusCode).toBe(404)
      releaseList(listing)
      releaseFile(file)
      expect((await pendingList).statusCode).toBe(404)
      expect((await pendingFile).statusCode).toBe(404)
      expect(list).toHaveBeenCalledOnce()
      expect(read).toHaveBeenCalledOnce()
      list.mockClear()
      await runtime.app.close()
      const generationBlindCatalog = new KnowledgeStore(directory)
      await generationBlindCatalog.initialize()
      expect(generationBlindCatalog.listRoots()).toEqual([])
      const restarted = await boot(new KnowledgeStore(directory))
      try {
        expect((await restarted.app.inject({ url: `${url}/entries`, headers })).statusCode).toBe(404)
        expect((await restarted.app.inject({ url: '/api/knowledge/roots', headers })).json().roots).toEqual([])
        expect(list).not.toHaveBeenCalled()
      } finally {
        await restarted.app.close()
      }
    } finally {
      releaseList?.(listing)
      releaseFile?.(file)
      await runtime.app.close()
    }
  })

  it('keeps Add non-destructive, authenticates Reconnect, and never reuses a replaced routing ID', async () => {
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
    await expect(manager.registerComputer({ baseUrl: 'http://peer-a.test', token: 'substitute-token', name: 'Changed name' }))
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

    const replaced = await manager.replaceComputer('peer-a', {
      baseUrl: 'http://peer-b.test', token: 'token-b', confirm: true, expectedLifecycleGeneration: firstGeneration!,
    })
    expect(replaced.id).not.toBe('peer-a')
    expect(replaced.id).not.toBe('peer-b')
    expect(replaced.lifecycleGeneration).not.toBe(firstGeneration)
    expect(manager.knowledgePairingIsCurrent(replaced.id)).toBe(true)
    expect(manager.knowledgePairingIsCurrent(replaced.id, firstGeneration)).toBe(false)
    expect(manager.knowledgePairingIsCurrent('peer-a')).toBe(false)
    expect(registry.list().map((computer) => computer.id)).toEqual([replaced.id])
    expect(registry.get(replaced.id)).toMatchObject({ nodeId: 'peer-b' })
    await expect(manager.reconnectComputer(replaced.id)).resolves.toMatchObject({ id: replaced.id })
    await expect(manager.addComputer({ baseUrl: 'http://peer-b.test', token: 'token-b' }))
      .rejects.toMatchObject({ statusCode: 409 })

    const currentClient = manager['clients'].get(replaced.id)!
    manager['sessionCache'].set(replaced.id, [])
    manager['metadataClients'].set(replaced.id, currentClient)
    const events: Array<{ type: string; computerId?: string }> = []
    manager.on('event', (event) => {
      if (event.type === 'computer.removed') events.push(event)
    })
    const next = await manager.replaceComputer(replaced.id, {
      baseUrl: 'http://peer-c.test', token: 'token-c', confirm: true,
      expectedLifecycleGeneration: replaced.lifecycleGeneration!,
      name: replaced.id,
    })
    expect(next.id).not.toBe(replaced.id)
    expect(manager.findComputer(replaced.id)).toBeUndefined()
    expect(manager.findComputer(replaced.id.toUpperCase())).toBeUndefined()
    expect(manager['sessionCache'].has(replaced.id)).toBe(false)
    expect(manager['metadataClients'].has(replaced.id)).toBe(false)
    expect(events).toContainEqual({
      type: 'computer.removed', computerId: replaced.id, lifecycleGeneration: replaced.lifecycleGeneration,
    })
    vi.mocked(RemoteNodeClient.prototype.getInfo).mockClear()
    await expect(manager.replaceComputer(replaced.id, {
      baseUrl: 'http://peer-b.test', token: 'token-b', confirm: true,
      expectedLifecycleGeneration: replaced.lifecycleGeneration!,
    })).rejects.toMatchObject({ statusCode: 404 })
    expect(RemoteNodeClient.prototype.getInfo).not.toHaveBeenCalled()
    expect(registry.get(next.id)?.baseUrl).toBe('http://peer-c.test')
    peers['http://peer-a.test'] = { id: 'peer-a', name: 'Peer A', version: 'test' }
    const readded = await manager.addComputer({ baseUrl: 'http://peer-a.test', token: 'fresh-token-a' })
    expect(readded.id).not.toBe('peer-a')
    expect(registry.get(readded.id)).toMatchObject({ nodeId: 'peer-a' })
    peers['http://different-case.test'] = { id: 'PEER-A', name: 'Different peer', version: 'test' }
    const differentPeer = await manager.addComputer({ baseUrl: 'http://different-case.test', token: 'different-synthetic-token' })
    expect(differentPeer.id).toBe('PEER-A')
    expect(manager.findComputer('PEER-A')?.id).toBe('PEER-A')
    expect(manager.findComputer('peer-a')).toBeUndefined()
    await manager.removeComputer(differentPeer.id)
    const repaired = await manager.addComputer({ baseUrl: 'http://different-case.test', token: 'new-synthetic-token' })
    expect(repaired.id).not.toBe(differentPeer.id)
    expect(registry.isRetired(differentPeer.id)).toBe(true)
    expect(registry.get(repaired.id)?.nodeId).toBe(differentPeer.id)
    await expect(manager.removeComputer(differentPeer.id, differentPeer.lifecycleGeneration))
      .rejects.toMatchObject({ statusCode: 409 })
    expect(registry.get(repaired.id)?.lifecycleGeneration).toBe(repaired.lifecycleGeneration)
    manager.stop()
  })

  it.each(['catalog root', 'session link'] as const)('does not reissue a pre-upgrade orphan route recorded only by a %s', async (owner) => {
    const directory = await mkdtemp(path.join(tmpdir(), 'knowledge-orphan-route-'))
    directories.push(directory)
    vi.stubEnv('AGENTIC_REMOTE_FEATURE_SCHEDULER', 'off')
    vi.stubEnv('AGENTIC_REMOTE_TRANSCRIPTION_COMPUTER', '')
    vi.spyOn(RemoteNodeClient.prototype, 'connect').mockImplementation(() => undefined)
    vi.spyOn(RemoteNodeClient.prototype, 'listSessions').mockResolvedValue([])
    vi.spyOn(RemoteNodeClient.prototype, 'getInfo').mockResolvedValue({
      id: 'legacy-route', name: 'Fictional node', version: 'test',
    })
    const identity = new NodeIdentityStore(directory)
    await identity.initialize()
    const knowledgeStore = new KnowledgeStore(directory)
    await knowledgeStore.initialize()
    const root = await knowledgeStore.addRoot({
      computerId: owner === 'catalog root' ? 'legacy-route' : identity.info.id,
      computerName: 'Fictional owner', path: '/synthetic/notes', name: 'Old root',
    })
    const bindings = new SessionKnowledgeStore(directory, knowledgeStore)
    await bindings.initialize()
    if (owner === 'session link') {
      await bindings.update('legacy-route', 'same-session', { rootId: root.id, rootPath: '.', expectedRevision: 0 })
    }

    const hub = await buildApp({
      dataDirectory: directory, identity,
      logger: false, managerAgent: false,
      transcriptionService: { initialize: async () => {}, stop: async () => {}, transcribe: vi.fn() },
    })
    try {
      const current = await hub.manager!.addComputer({ baseUrl: 'http://fixture.invalid', token: 'fixture-only' })
      expect(current.id).not.toBe('legacy-route')
      expect(hub.sessionKnowledgeStore!.get(current.id, 'same-session').rootId).toBeNull()
      expect(hub.knowledgeStore!.getRoot(root.id)?.id).toBe(owner === 'catalog root' ? undefined : root.id)

      // A rolled-back catalog has no pairing filter.
      const unfilteredCatalog = new KnowledgeStore(directory)
      await unfilteredCatalog.initialize()
      expect(unfilteredCatalog.getRoot(root.id)?.id).toBe(owner === 'catalog root' ? undefined : root.id)
      const unfilteredLinks = new SessionKnowledgeStore(directory, unfilteredCatalog)
      await unfilteredLinks.initialize()
      expect(unfilteredLinks.get('legacy-route', 'same-session').rootId).toBeNull()
    } finally { await hub.app.close() }
  })

  it('keeps the previous pairing when the replacement reports malformed providers', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'computer-pairing-test-'))
    directories.push(directory)
    vi.spyOn(RemoteNodeClient.prototype, 'connect').mockImplementation(() => undefined)
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) =>
      new URL(String(input)).hostname === 'peer-a.test'
        ? Response.json({ id: 'peer-a', name: 'Peer A', version: 'test' })
        : Response.json({ id: 'peer-b', name: 'Peer B', version: 'test', providers: {} }))
    const registry = new ComputerRegistry(directory)
    const service = Object.assign(new EventEmitter(), { providers: () => [] }) as unknown as SessionService
    const identity = {
      info: { id: 'hub', name: 'Hub', version: 'test' }, lifecycleGeneration: 'hub-generation',
    } as unknown as NodeIdentityStore
    const manager = new ComputerManager(service, identity, registry)
    try {
      await manager.initialize()
      const original = await manager.addComputer({ baseUrl: 'http://peer-a.test', token: 'synthetic-old' })
      await expect(manager.replaceComputer(original.id, {
        baseUrl: 'http://peer-b.test', token: 'synthetic-new', confirm: true,
        expectedLifecycleGeneration: original.lifecycleGeneration!,
      })).rejects.toMatchObject({ statusCode: 502 })
      expect(manager.listComputers().map(({ id }) => id)).toEqual(['hub', original.id])
      expect(registry.isRetired(original.id)).toBe(false)
    } finally {
      manager.stop()
    }
  })

  it.each(['replace', 'reconnect'] as const)('preserves the stored registration when %s receives node info without an identity', async (operation) => {
    const directory = await mkdtemp(path.join(tmpdir(), 'computer-pairing-test-'))
    directories.push(directory)
    vi.spyOn(RemoteNodeClient.prototype, 'connect').mockImplementation(() => undefined)
    const fetch = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) =>
      new URL(String(input)).hostname === 'peer-a.test'
        ? Response.json({ id: 'peer-a', name: 'Peer A', version: 'test' })
        : Response.json({ name: 'Incomplete node info', version: 'test' }))
    const registry = new ComputerRegistry(directory)
    const service = Object.assign(new EventEmitter(), { providers: () => [] }) as unknown as SessionService
    const identity = {
      info: { id: 'hub', name: 'Hub', version: 'test' }, lifecycleGeneration: 'hub-generation',
    } as unknown as NodeIdentityStore
    const manager = new ComputerManager(service, identity, registry)
    await manager.initialize()
    try {
      const peer = await manager.addComputer({ baseUrl: 'http://peer-a.test', token: 'token-a' })
      const original = manager['clients'].get(peer.id)
      if (operation === 'replace') {
        await expect(manager.replaceComputer(peer.id, {
          baseUrl: 'http://peer-b.test', token: 'token-b', confirm: true,
          expectedLifecycleGeneration: peer.lifecycleGeneration!,
        })).rejects.toMatchObject({ statusCode: 502, message: expect.stringMatching(/computer ID/i) })
      } else {
        fetch.mockResolvedValueOnce(Response.json({ name: 'Incomplete node info', version: 'test' }))
        await expect(manager.reconnectComputer(peer.id)).rejects.toMatchObject({ statusCode: 502 })
      }
      expect(registry.list()).toEqual([expect.objectContaining({
        id: peer.id, baseUrl: 'http://peer-a.test', lifecycleGeneration: peer.lifecycleGeneration,
      })])
      expect(manager['clients'].get(peer.id)).toBe(operation === 'replace' ? original : undefined)
    } finally {
      manager.stop()
    }
  })

  it('does not report a prior Replace cleanup failure as a failure to Remove', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'computer-pairing-test-'))
    directories.push(directory)
    vi.stubEnv('AGENTIC_REMOTE_ALLOWED_ORIGINS', '')
    vi.stubEnv('AGENTIC_REMOTE_FEATURE_SCHEDULER', 'off')
    vi.stubEnv('AGENTIC_REMOTE_TRANSCRIPTION_COMPUTER', '')
    vi.spyOn(RemoteNodeClient.prototype, 'connect').mockImplementation(() => undefined)
    vi.spyOn(RemoteNodeClient.prototype, 'getInfo').mockResolvedValue({ id: 'peer', name: 'Peer', version: 'test' })
    const runtime = await buildApp({
      dataDirectory: directory, logger: false, managerAgent: false,
      transcriptionService: { initialize: async () => {}, stop: async () => {}, transcribe: vi.fn() },
    })
    const headers = { host: 'localhost', origin: 'http://localhost' }
    try {
      const peer = await runtime.manager!.addComputer({ baseUrl: 'http://old.test', token: 'old-fixture' })
      const cleanup = vi.spyOn(runtime.sessionKnowledgeStore!, 'removeComputer')
        .mockRejectedValueOnce(new Error('Synthetic Replace cleanup failure'))
      const replacement = await runtime.app.inject({
        method: 'POST', url: '/api/computers/peer/replace', headers,
        payload: {
          baseUrl: 'http://new.test', token: 'new-fixture', confirm: true,
          expectedLifecycleGeneration: peer.lifecycleGeneration,
        },
      })
      expect(replacement.statusCode).toBe(200)
      const removed = await runtime.app.inject({ method: 'DELETE', url: '/api/computers/peer', headers })
      expect(removed.statusCode).toBe(204)
      expect(cleanup).toHaveBeenCalledTimes(2)
      expect(runtime.manager!.listComputers().some(({ id }) => id === 'peer')).toBe(false)
    } finally {
      await runtime.app.close()
    }
  })

  it.each(['owner response', 'provenance', 'order'] as const)(
    'does not publish or return an old session if Replace commits during create %s', async (phase) => {
      const directory = await mkdtemp(path.join(tmpdir(), 'computer-pairing-test-'))
      directories.push(directory)
      vi.stubEnv('AGENTIC_REMOTE_ALLOWED_ORIGINS', '')
      vi.stubEnv('AGENTIC_REMOTE_FEATURE_SCHEDULER', 'off')
      vi.stubEnv('AGENTIC_REMOTE_TRANSCRIPTION_COMPUTER', '')
      vi.spyOn(RemoteNodeClient.prototype, 'connect').mockImplementation(() => undefined)
      const providers: NodeInfo['providers'] = [
        { id: 'copilot', name: 'Copilot', available: true, terminalBacked: true },
      ]
      vi.spyOn(RemoteNodeClient.prototype, 'getInfo').mockResolvedValue({ id: 'peer', name: 'Peer', version: 'test', providers })
      const runtime = await buildApp({
        dataDirectory: directory, logger: false, managerAgent: false,
        transcriptionService: { initialize: async () => {}, stop: async () => {}, transcribe: vi.fn() },
      })
      const manager = runtime.manager!
      const headers = { host: 'localhost', origin: 'http://localhost' }
      const session: SessionDetail = {
        id: 'old-pairing-session', cwd: '/synthetic', title: 'Old pairing session', status: 'idle',
        updatedAt: '2026-12-07T00:00:00.000Z', messages: [],
      }
      let release!: () => void
      const held = new Promise<void>((resolve) => { release = resolve })
      let markHeld!: () => void
      const entered = new Promise<void>((resolve) => { markHeld = resolve })
      const waitAt = async (step: typeof phase) => {
        if (phase !== step) return
        markHeld()
        await held
      }
      vi.spyOn(RemoteNodeClient.prototype, 'createSession').mockImplementation(async (_input, assertActive) => {
        assertActive?.()
        await waitAt('owner response')
        return session
      })
      const record = ManagerStore.prototype.recordUserSession
      const provenance = vi.spyOn(ManagerStore.prototype, 'recordUserSession').mockImplementation(async function (this: ManagerStore, ...args) {
        await waitAt('provenance')
        return record.apply(this, args)
      })
      const append = SessionOrderStore.prototype.appendSession
      vi.spyOn(SessionOrderStore.prototype, 'appendSession').mockImplementation(async function (this: SessionOrderStore, ...args) {
        if (args[1] === session.id) await waitAt('order')
        return append.apply(this, args)
      })
      let replaced = false
      const staleUpsert = vi.fn()
      manager.on('event', (event) => {
        if (event.type === 'computer.removed' && event.computerId === 'peer') replaced = true
        if (replaced && event.type === 'session.upserted' && event.session.id === session.id) staleUpsert()
      })
      try {
        const peer = await manager.addComputer({ baseUrl: 'http://old.test', token: 'old-fixture' })
        const createHeaders = phase === 'owner response'
          ? headers : { ...headers, 'x-agentic-remote-pairing-generation': peer.lifecycleGeneration! }
        const creating = runtime.app.inject({
          method: 'POST', url: '/api/computers/peer/sessions', headers: createHeaders, payload: { cwd: session.cwd },
        })
        try {
          await entered
          await manager.replaceComputer('peer', {
            baseUrl: 'http://new.test', token: 'new-fixture', confirm: true,
            expectedLifecycleGeneration: peer.lifecycleGeneration!,
          })
        } finally { release() }
        const response = await creating
        expect(response.statusCode).toBe(409)
        expect(response.json()).toMatchObject({ uncertainDelivery: true })
        expect(response.json()).not.toHaveProperty('session')
        expect(staleUpsert).not.toHaveBeenCalled()
        if (phase === 'owner response') expect(provenance).not.toHaveBeenCalled()
        if (phase !== 'order') {
          const reopened = new ManagerStore(path.join(directory, 'manager'))
          await reopened.initializeSessionRegistry()
          expect(reopened.sessionOrigin('peer', session.id)).toBeUndefined()
        }
      } finally {
        release()
        await runtime.app.close()
      }
    },
  )

  it('does not publish queued session frames from a retired pairing after notification admission', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'computer-pairing-test-'))
    directories.push(directory)
    vi.stubEnv('AGENTIC_REMOTE_ALLOWED_ORIGINS', '')
    vi.stubEnv('AGENTIC_REMOTE_FEATURE_NOTIFICATION_CENTER', 'on')
    vi.stubEnv('AGENTIC_REMOTE_FEATURE_SCHEDULER', 'off')
    vi.stubEnv('AGENTIC_REMOTE_TRANSCRIPTION_COMPUTER', '')
    vi.spyOn(RemoteNodeClient.prototype, 'connect').mockImplementation(() => undefined)
    vi.spyOn(RemoteNodeClient.prototype, 'listSessions').mockResolvedValue([])
    const providers: NodeInfo['providers'] = [
      { id: 'copilot', name: 'Copilot', available: true, terminalBacked: true },
    ]
    vi.spyOn(RemoteNodeClient.prototype, 'getInfo').mockResolvedValue({ id: 'peer', name: 'Peer', version: 'test', providers })
    const runtime = await buildApp({
      dataDirectory: directory, logger: false, managerAgent: false,
      transcriptionService: { initialize: async () => {}, stop: async () => {}, transcribe: vi.fn() },
    })
    const manager = runtime.manager!
    const headers = { host: 'localhost', origin: 'http://localhost' }
    const oldSession: SessionDetail = {
      id: 'same-session-id', cwd: '/synthetic', title: 'Retired create', status: 'idle',
      updatedAt: '2026-12-07T00:00:00.000Z', messages: [],
    }
    const currentSession = { ...oldSession, title: 'Current create' }
    vi.spyOn(RemoteNodeClient.prototype, 'createSession').mockImplementationOnce(async function (this: RemoteNodeClient) {
      this.emit('event', { type: 'session.upserted', session: oldSession })
      return oldSession
    }).mockResolvedValueOnce(currentSession)
    let release!: () => void
    const held = new Promise<void>((resolve) => { release = resolve })
    const center = runtime.notificationCenter!
    let delayed = 0
    vi.spyOn(center, 'admission').mockImplementation((event) => {
      if ((event.type === 'session.upserted' && event.session.title === oldSession.title) ||
        (event.type === 'session.tasks.updated' && event.sessionId === oldSession.id) ||
        (event.type === 'error' && event.failedPrompt === 'Retired prompt')) {
        delayed += 1
        return held
      }
      return undefined
    })
    await runtime.app.ready()
    const socket = await runtime.app.injectWS('/api/events', { headers })
    const received: HubEvent[] = []
    socket.on('message', (message) => received.push(JSON.parse(message.toString())))
    const create = (computer: { id: string; lifecycleGeneration?: string }) => runtime.app.inject({
      method: 'POST', url: `/api/computers/${computer.id}/sessions`,
      headers: { ...headers, 'x-agentic-remote-pairing-generation': computer.lifecycleGeneration! }, payload: { cwd: oldSession.cwd },
    })
    try {
      const peer = await manager.addComputer({ baseUrl: 'http://old.test', token: 'old-fixture' })
      expect((await create(peer)).statusCode).toBe(201)
      const original = manager['clients'].get('peer')!
      original.emit('event', {
        type: 'session.tasks.updated', sessionId: oldSession.id, tasks: [], runningCount: 0, supported: true,
      })
      original.emit('event', {
        type: 'error', sessionId: oldSession.id, message: 'Retired failure', failedPrompt: 'Retired prompt',
      })
      expect(delayed).toBeGreaterThanOrEqual(4)
      const replacement = await manager.replaceComputer('peer', {
        baseUrl: 'http://new.test', token: 'new-fixture', confirm: true,
        expectedLifecycleGeneration: peer.lifecycleGeneration!,
      })
      release()
      expect((await create(replacement)).statusCode).toBe(201)
      const titles = () => received.flatMap((event) => event.type === 'session.upserted' && event.session.id === oldSession.id
        ? [event.session.title] : [])
      await vi.waitFor(() => expect(titles()).toContain(currentSession.title))
      expect(titles()).not.toContain(oldSession.title)
      expect(received).toContainEqual(expect.objectContaining({ type: 'computer.removed', computerId: 'peer' }))
      expect(received.some((event) =>
        event.type === 'session.tasks.updated' || (event.type === 'error' && event.failedPrompt === 'Retired prompt'),
      )).toBe(false)
      expect(received).toContainEqual(expect.objectContaining({
        type: 'session.upserted', lifecycleGeneration: replacement.lifecycleGeneration,
        session: expect.objectContaining({ id: currentSession.id, computerId: replacement.id }),
      }))
      manager['clients'].get(replacement.id)!.emit('event', {
        type: 'error', sessionId: currentSession.id, message: 'Current failure', failedPrompt: 'Current prompt',
      })
      await vi.waitFor(() => expect(received).toContainEqual(expect.objectContaining({
        type: 'error', computerId: replacement.id, lifecycleGeneration: replacement.lifecycleGeneration, failedPrompt: 'Current prompt',
      })))
      manager['clients'].get(replacement.id)!.emit('event', { type: 'session.removed', sessionId: currentSession.id })
      await vi.waitFor(() => expect(received).toContainEqual(expect.objectContaining({
        type: 'session.removed', computerId: replacement.id, sessionId: currentSession.id, lifecycleGeneration: replacement.lifecycleGeneration,
      })))
    } finally {
      release()
      socket.terminate()
      await runtime.app.close()
    }
  })

  it.each(['offline', 'disabled by mismatch'] as const)('remembers that a modern pairing requires verified events after Reconnect (%s)', async (state) => {
    const directory = await mkdtemp(path.join(tmpdir(), 'computer-pairing-test-'))
    directories.push(directory)
    vi.spyOn(RemoteNodeClient.prototype, 'connect').mockImplementation(() => undefined)
    let nodeId = 'peer'
    const info = { name: 'Peer', version: 'test' }
    let advertised = true
    const fetch = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) =>
      new URL(String(input)).pathname === '/node-api/info'
        ? Response.json({ ...info, id: nodeId, ...(advertised ? { eventSocketIdentity: 1 } : {}) })
        : Response.json({ sessions: [], transcript: 'Synthetic recording', durationSeconds: 1 }))
    const service = Object.assign(new EventEmitter(), { providers: () => [] }) as unknown as SessionService
    const identity = { info: { id: 'hub', name: 'Hub', version: 'test' } } as NodeIdentityStore
    const manager = new ComputerManager(service, identity, new ComputerRegistry(directory))
    await manager.initialize()
    try {
      const original = await manager.addComputer({ baseUrl: 'http://fixture.invalid', token: 'fixture-only' })
      advertised = false
      if (state === 'disabled by mismatch') {
        nodeId = 'unrelated-fixture'
        await expect(manager.reconnectComputer(original.id)).rejects.toMatchObject({ statusCode: 409 })
        nodeId = 'peer'
      }
      await manager.reconnectComputer(original.id)
      fetch.mockClear()
      await expect(manager.transcribeAudio(audioOwnerBinding(original), 'fixture.wav', 'audio/wav', Buffer.from('synthetic-audio')))
        .rejects.toMatchObject({ statusCode: 503 })
      expect(fetch.mock.calls.some(([url]) => new URL(String(url)).pathname === '/node-api/transcriptions')).toBe(false)
    } finally { manager.stop() }
  })

  it('keeps an unresolved Stop fence on stored-credential reconnect but not on Replace', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'computer-pairing-test-'))
    directories.push(directory)
    vi.spyOn(RemoteNodeClient.prototype, 'connect').mockImplementation(() => undefined)
    const providers: NodeInfo['providers'] = [
      { id: 'copilot', name: 'Copilot', available: true, terminalBacked: true, supportsLaunchIdentity: true },
    ]
    const mutations: string[] = []
    const session = { id: 'same-session-id', cwd: '/synthetic', title: 'Synthetic', status: 'idle',
      updatedAt: '2026-12-07T00:00:00.000Z', messages: [] }
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = new URL(String(input))
      if (url.pathname === '/node-api/info') return Response.json({ id: 'peer', name: 'Peer', version: 'test', providers })
      if (url.pathname.endsWith('/cancel-with-ack')) throw new TypeError('Fixture Stop never reached owner')
      if (init?.method === 'POST' && url.pathname.endsWith('/messages')) mutations.push(url.host)
      return Response.json({ session, sessions: [] })
    })
    const registry = new ComputerRegistry(directory)
    const service = Object.assign(new EventEmitter(), { providers: () => [] }) as unknown as SessionService
    const identity = { info: { id: 'hub', name: 'Hub', version: 'test' }, lifecycleGeneration: 'hub-generation' } as unknown as NodeIdentityStore
    const manager = new ComputerManager(service, identity, registry)
    await manager.initialize()
    try {
      const old = await manager.addComputer({ baseUrl: 'http://old.test', token: 'old-fixture' })
      await expect(manager.cancelWithAck('peer', session.id, 100)).resolves.toMatchObject({ outcome: 'unknown' })
      await manager.reconnectComputer('peer')
      await expect(manager.sendMessage('peer', session.id, { content: 'Do not dispatch' })).rejects.toMatchObject({
        statusCode: 409, uncertainDelivery: false,
      })
      expect(mutations).toEqual([])
      const replacement = await manager.replaceComputer('peer', {
        baseUrl: 'http://new.test', token: 'new-fixture', confirm: true,
        expectedLifecycleGeneration: old.lifecycleGeneration!,
      })
      await expect(manager.sendMessage('peer', session.id, { content: 'Old draft' })).rejects.toMatchObject({ statusCode: 404 })
      await manager.sendMessage(replacement.id, session.id, { content: 'Independent new pairing' })
      expect(mutations).toEqual(['new.test'])
    } finally {
      manager.stop()
    }
  })

  it('does not send an identified prompt to the replacement while its old session is being checked', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'computer-pairing-test-'))
    directories.push(directory)
    vi.spyOn(RemoteNodeClient.prototype, 'connect').mockImplementation(() => undefined)
    const providers: NodeInfo['providers'] = [
      { id: 'copilot', name: 'Copilot', available: true, terminalBacked: true, supportsLaunchIdentity: true },
    ]
    vi.spyOn(RemoteNodeClient.prototype, 'getInfo').mockResolvedValue({
      id: 'peer', name: 'Peer', version: 'test', providers,
    })
    const registry = new ComputerRegistry(directory)
    const service = Object.assign(new EventEmitter(), { providers: () => [] }) as unknown as SessionService
    const identity = { info: { id: 'hub', name: 'Hub', version: 'test' }, lifecycleGeneration: 'hub-generation' } as unknown as NodeIdentityStore
    const manager = new ComputerManager(service, identity, registry)
    const session = {
      id: 'same-session', computerId: 'peer', computerName: 'Peer', cwd: '/synthetic', title: 'Synthetic',
      status: 'idle' as const, updatedAt: '2026-12-07T00:00:00.000Z', messages: [],
    }
    let provideSession!: (value: typeof session) => void
    const checked = new Promise<typeof session>((resolve) => { provideSession = resolve })
    const read = vi.spyOn(manager, 'readSession').mockReturnValueOnce(checked)
    const fetch = vi.spyOn(globalThis, 'fetch').mockImplementation(async (_input, init) =>
      init?.method === 'POST'
        ? Response.json({ error: 'Unexpected synthetic dispatch' }, { status: 500 })
        : Response.json({ sessions: [] }),
    )
    await manager.initialize()
    try {
      const peer = await manager.addComputer({ baseUrl: 'http://old.test', token: 'old-fixture' })
      const send = manager.sendMessage('peer', session.id, { content: 'Old pairing only', deliveryId: 'synthetic-root' })
      const outcome = send.catch((error: unknown) => error)
      try {
        await vi.waitFor(() => expect(read).toHaveBeenCalledOnce())
        await manager.replaceComputer('peer', {
          baseUrl: 'http://new.test', token: 'new-fixture', confirm: true,
          expectedLifecycleGeneration: peer.lifecycleGeneration!,
        })
        provideSession(session)
        const result = await outcome
        expect(fetch.mock.calls.filter(([, init]) => init?.method === 'POST')).toEqual([])
        expect(result).toMatchObject({ uncertainDelivery: false })
      } finally {
        provideSession(session)
        await outcome
      }
    } finally {
      manager.stop()
    }
  })

  it('sends a saved schedule to the original peer after duplicate Add and to its replacement only after retargeting', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'computer-pairing-test-'))
    directories.push(directory)
    vi.stubEnv('AGENTIC_REMOTE_ALLOWED_ORIGINS', '')
    vi.stubEnv('AGENTIC_REMOTE_FEATURE_SCHEDULER', 'on')
    vi.stubEnv('AGENTIC_REMOTE_FEATURE_NOTIFICATION_CENTER', 'off')
    vi.stubEnv('AGENTIC_REMOTE_TRANSCRIPTION_COMPUTER', '')
    vi.spyOn(RemoteNodeClient.prototype, 'connect').mockImplementation(() => undefined)
    vi.spyOn(RemoteNodeClient.prototype, 'online', 'get').mockReturnValue(true)
    const id = 'same-computer'
    const now = '2026-12-07T00:00:00.000Z'
    const providers: NodeInfo['providers'] = [
      { id: 'copilot', name: 'Copilot', available: true, terminalBacked: true, supportsLaunchIdentity: true },
    ]
    const peers = new Map([
      ['old.test', { token: 'old-fixture', sessions: new Map<string, SessionDetail>() }],
      ['new.test', { token: 'new-fixture', sessions: new Map<string, SessionDetail>() }],
    ])
    const launches: string[] = []
    const delivered: Array<{ host: string; content: string }> = []
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const { host, pathname } = new URL(String(input))
      const peer = peers.get(host)
      if (!peer || new Headers(init?.headers).get('authorization') !== `Bearer ${peer.token}`) {
        return Response.json({ error: 'Unexpected synthetic pairing credential' }, { status: 401 })
      }
      if (pathname === '/node-api/info') return Response.json({ id, name: host, version: 'test', providers })
      if (pathname === '/node-api/directories/validate') return Response.json({ path: '/synthetic/repo' })
      if (pathname === '/node-api/sessions' && init?.method === 'POST') {
        const { launchId, cwd } = JSON.parse(String(init.body)) as { launchId: string; cwd: string }
        launches.push(host)
        const session: SessionDetail = {
          id: `${host}-${peer.sessions.size + 1}`, cwd, launchId, provider: 'copilot', title: 'Scheduled',
          status: 'idle', isOpen: true, updatedAt: now, messages: [],
        }
        peer.sessions.set(session.id, session)
        return Response.json({ session })
      }
      if (pathname === '/node-api/sessions') return Response.json({ sessions: [...peer.sessions.values()] })
      const launchPath = /^\/node-api\/launches\/([^/]+)$/.exec(pathname)
      if (launchPath) {
        const launchId = decodeURIComponent(launchPath[1]!)
        const session = [...peer.sessions.values()].find((candidate) => candidate.launchId === launchId)
        const launch: LaunchReconciliation | null = session ? {
          launchId, sessionId: session.id, receipts: session.promptReceipts ?? [],
        } : null
        return Response.json({ launch })
      }
      const sessionPath = /^\/node-api\/sessions\/([^/]+)(?:\/(messages|tasks))?$/.exec(pathname)
      if (sessionPath) {
        const session = peer.sessions.get(decodeURIComponent(sessionPath[1]!))
        if (!session) return Response.json({ error: 'Synthetic session not found' }, { status: 404 })
        if (sessionPath[2] === 'messages' && init?.method === 'POST') {
          const { deliveryId, content } = JSON.parse(String(init.body)) as { deliveryId: string; content: string }
          const receipt: PromptAcceptanceReceipt = {
            deliveryId, sessionId: session.id, promptId: `${session.id}-root`,
            acceptedAt: now, state: 'delivered', outcome: 'succeeded',
          }
          session.promptReceipts = [receipt]
          delivered.push({ host, content })
        }
        if (sessionPath[2] === 'tasks') return Response.json({ supported: true, runningCount: 0, tasks: [] })
        return Response.json({ session })
      }
      return Response.json({ error: 'Unexpected synthetic route' }, { status: 404 })
    })
    const runtime = await buildApp({
      dataDirectory: directory, logger: false, managerAgent: false,
      transcriptionService: { initialize: async () => {}, stop: async () => {}, transcribe: vi.fn() },
    })
    const headers = { host: 'localhost', origin: 'http://localhost' }
    const original = { baseUrl: 'http://old.test', token: 'old-fixture' }
    const replacement = { baseUrl: 'http://new.test', token: 'new-fixture' }
    try {
      const peer = await runtime.manager!.addComputer(original)
      const saved = await runtime.app.inject({ method: 'POST', url: '/api/schedules', headers, payload: {
        name: 'Synthetic pairing check', prompt: 'Check the synthetic repository',
        target: { computerId: id, folder: '/synthetic/repo', provider: 'copilot' },
        recurrence: { type: 'daily', time: '09:00' }, enabled: false,
      } })
      expect(saved.statusCode).toBe(201)
      const { schedule } = saved.json<{ schedule: Schedule }>()
      expect(schedule.target.lifecycleGeneration).toBe(peer.lifecycleGeneration)
      const run = async () => {
        const response = await runtime.app.inject({ method: 'POST', url: `/api/schedules/${schedule.id}/run`, headers })
        expect(response.statusCode).toBe(202)
        return response.json<{ run: ScheduleRun }>().run
      }

      expect((await runtime.app.inject({
        method: 'POST', url: '/api/computers', headers, payload: replacement,
      })).statusCode).toBe(409)
      const first = await run()
      await vi.waitFor(() => expect(runtime.scheduler!.store.getRun(first.id).status).toBe('succeeded'))
      expect(launches).toEqual(['old.test'])
      expect(delivered).toEqual([{ host: 'old.test', content: schedule.prompt }])
      const oldRoster = await runtime.app.inject({ url: '/api/sessions', headers })
      expect(oldRoster.json().pairingGenerations).toMatchObject({ [id]: peer.lifecycleGeneration })

      const replace = await runtime.app.inject({
        method: 'POST', url: `/api/computers/${id}/replace`, headers,
        payload: { ...replacement, confirm: true, expectedLifecycleGeneration: peer.lifecycleGeneration },
      })
      expect(replace.statusCode).toBe(200)
      const { id: newId, lifecycleGeneration: generation } = replace.json<{ computer: { id: string; lifecycleGeneration: string } }>().computer
      expect(newId).not.toBe(id)
      expect(generation).not.toBe(peer.lifecycleGeneration)
      const newRoster = await runtime.app.inject({ url: '/api/sessions', headers })
      expect(newRoster.json().pairingGenerations).toMatchObject({ [newId]: generation })
      expect(newRoster.json().pairingGenerations).not.toHaveProperty(id)
      expect(newRoster.json().sessions).not.toEqual(expect.arrayContaining([
        expect.objectContaining({ id: 'old.test-1' }),
      ]))
      const staleHeaders = { ...headers, 'x-agentic-remote-pairing-generation': peer.lifecycleGeneration! }
      const staleStart = await runtime.app.inject({
        method: 'POST', url: `/api/computers/${id}/sessions`, headers: staleHeaders,
        payload: { cwd: '/synthetic/repo', provider: 'copilot', terminalBacked: false },
      })
      expect(staleStart.statusCode).toBe(409)
      const staleSend = await runtime.app.inject({
        method: 'POST', url: `/api/computers/${id}/sessions/old.test-1/messages`, headers: staleHeaders,
        payload: { content: 'Do not move this old draft', enqueue: true },
      })
      expect(staleSend.statusCode).toBe(409)
      for (const enqueue of [false, true]) {
        const oldTabSend = await runtime.app.inject({
          method: 'POST', url: `/api/computers/${id}/sessions/old.test-1/messages`, headers,
          payload: { content: 'Old tab without a pairing header', enqueue },
        })
        expect(oldTabSend.statusCode).toBe(404)
      }
      const staleCommand = await runtime.app.inject({
        method: 'POST', url: `/api/computers/${id}/sessions/old.test-1/commands`, headers: staleHeaders,
        payload: { command: '/synthetic', enqueue: true },
      })
      expect(staleCommand.statusCode).toBe(409)
      const fenced = await run()
      expect(fenced.status).toBe('missed')
      expect(fenced.error).toMatch(/pairing changed/i)
      expect(launches).toEqual(['old.test'])
      expect(delivered).toHaveLength(1)

      const retargeted = await runtime.app.inject({
        method: 'PATCH', url: `/api/schedules/${schedule.id}`, headers,
        payload: { revision: schedule.revision, target: { ...schedule.target, computerId: newId, lifecycleGeneration: generation } },
      })
      expect(retargeted.statusCode).toBe(200)
      const last = await run()
      await vi.waitFor(() => expect(runtime.scheduler!.store.getRun(last.id).status).toBe('succeeded'))
      expect(launches).toEqual(['old.test', 'new.test'])
      expect(delivered).toEqual([
        { host: 'old.test', content: schedule.prompt }, { host: 'new.test', content: schedule.prompt },
      ])
      const currentSessionId = runtime.scheduler!.store.getRun(last.id).sessionId
      expect(currentSessionId).toBe('new.test-1')
      const currentSend = await runtime.app.inject({
        method: 'POST', url: `/api/computers/${newId}/sessions/${currentSessionId}/messages`,
        headers: { ...headers, 'x-agentic-remote-pairing-generation': generation },
        payload: { content: 'Work for the current pairing', deliveryId: 'current-pairing-send', enqueue: true },
      })
      expect(currentSend.statusCode).toBe(202)
      expect(delivered.at(-1)).toEqual({ host: 'new.test', content: 'Work for the current pairing' })
    } finally {
      await runtime.app.close()
    }
  })
})
