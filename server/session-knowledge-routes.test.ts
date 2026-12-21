import { randomUUID } from 'node:crypto'
import { EventEmitter } from 'node:events'
import { access, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type {
  ComputerSummary, HubEvent, ManagedSession, ServerEvent, SessionDetail, SessionKnowledgeBinding,
} from '../shared/contracts.js'
import { buildApp, type ServerRole } from './app.js'
import type { ComputerManager, SessionMetadataLookup } from './computer-manager.js'
import { KnowledgeStore } from './knowledge-store.js'
import type { NodeIdentityStore } from './node-identity.js'
import type { PushNotificationService } from './push-notification-service.js'
import type { SessionService } from './session-service.js'
import { SessionKnowledgeStore } from './session-knowledge-store.js'

vi.mock('node:fs/promises', async (importOriginal) => {
  const fs = await importOriginal<typeof import('node:fs/promises')>()
  return { ...fs, writeFile: vi.fn(fs.writeFile), rename: vi.fn(fs.rename) }
})

const disk = await vi.importActual<typeof import('node:fs/promises')>('node:fs/promises')
const fixtures: { directory: string; runtime: Awaited<ReturnType<typeof buildApp>> }[] = []
const releases: (() => void)[] = []
const trusted = { host: 'hub.example.test', origin: 'https://hub.example.test' }

function session(computerId: string, id: string, replacedSessionIds?: string[]): ManagedSession {
  return {
    id, computerId, computerName: computerId, title: 'Same title', cwd: '/projects/current',
    updatedAt: '2026-09-05T00:00:00.000Z', status: 'idle', isOpen: true,
    messages: [], replacedSessionIds,
  }
}

class FakeManager extends EventEmitter<{ event: [HubEvent] }> {
  computers: ComputerSummary[] = [
    { id: 'hub', name: 'Hub', isLocal: true, online: true },
    { id: 'worker', name: 'Worker', isLocal: false, online: true },
    { id: 'library', name: 'Library', isLocal: false, online: true },
  ]
  sessions = [session('hub', 'one'), session('hub', 'two'), session('worker', 'one')]
  history: ManagedSession[] = []
  removedSessions = new Set<string>()
  answeredComputerIds = ['hub', 'worker', 'library']
  historyAuthoritative: boolean | undefined
  registrations = new Map(this.computers.map((computer) => [computer.id, Symbol()]))
  legacyClear = false
  initialize = vi.fn(async () => undefined)
  stop = vi.fn()
  listComputers = vi.fn(() => structuredClone(this.computers))
  retireUnregisteredKnowledgeRoutes = vi.fn(async (): Promise<string[]> => [])
  knowledgePairingIsCurrent = (computerId: string, generation?: string) =>
    this.computers.some((computer) => computer.id === computerId &&
      (generation === undefined || computer.lifecycleGeneration === generation))
  listSessionsWithAuthority = vi.fn(async () => ({
    sessions: structuredClone(this.sessions),
    answeredComputerIds: [...this.answeredComputerIds],
  }))
  listHistory = vi.fn(async () => structuredClone(this.history))
  lookupSessionMetadata = vi.fn(async (computerId: string, sessionId: string): Promise<SessionMetadataLookup> => {
    const active = this.sessions.filter((entry) => entry.computerId === computerId)
    const history = this.history.filter((entry) => entry.computerId === computerId)
    return {
      session: active.find((entry) => entry.id === sessionId) ?? history.find((entry) => entry.id === sessionId),
      relatedSessions: structuredClone([...active, ...history].filter(
        (entry) => entry.id === sessionId || entry.replacedSessionIds?.includes(sessionId),
      )),
      activeAuthoritative: this.answeredComputerIds.includes(computerId),
      historyAuthoritative: this.historyAuthoritative ?? this.answeredComputerIds.includes(computerId),
    }
  })
  getSession = vi.fn(async () => { throw new Error('Metadata routes must not open a session') })
  activateSession = vi.fn()
  validateKnowledgeRoot = vi.fn(async (
    _computerId: string,
    rootPath: string,
  ) => rootPath)
  ensureSessionKnowledgeBase = vi.fn(async (
    _computerId: string,
    _sessionId: string,
    relativePath: string,
  ) => ({
    path: `/projects/current/${relativePath}`,
    confinementPath: '/projects/current',
  }))
  captureComputerRegistration = vi.fn((computerId: string) => {
    const registration = this.registrations.get(computerId)
    if (!registration) throw new Error('Computer not found')
    return () => this.registrations.get(computerId) === registration
  })
  listKnowledge = vi.fn(async (
    _computerId: string,
    _root: string,
    requestedPath = '.',
  ) => ({ path: requestedPath, entries: [] }))
  retainForDeletion(computerId: string, sessionId: string) {
    const active = this.sessions.find((entry) => entry.computerId === computerId && entry.id === sessionId)!
    this.sessions = this.sessions.filter((entry) => entry !== active)
    this.history.push({ ...active, isOpen: false, closedAt: active.updatedAt })
  }

  deleteSession = vi.fn(async (computerId: string, sessionId: string) => {
    if (![...this.sessions, ...this.history].some((entry) => entry.computerId === computerId && entry.id === sessionId)) {
      throw Object.assign(new Error('Session not found'), { statusCode: 404 })
    }
    this.removedSessions.add(JSON.stringify([computerId, sessionId]))
    this.sessions = this.sessions.filter((entry) => entry.computerId !== computerId || entry.id !== sessionId)
    this.history = this.history.filter((entry) => entry.computerId !== computerId || entry.id !== sessionId)
    this.emit('event', { type: 'session.removed', computerId, sessionId })
  })
  deleteRetainedSession = vi.fn(async (computerId: string, sessionId: string, closedAt: string) => {
    if (this.removedSessions.has(JSON.stringify([computerId, sessionId]))) return
    if (!this.history.some((entry) => entry.computerId === computerId && entry.id === sessionId && entry.closedAt === closedAt)) {
      throw Object.assign(new Error('The session is not retained as closed.'), { statusCode: 409 })
    }
    await this.deleteSession(computerId, sessionId)
  })
  removeComputer = vi.fn(async (computerId: string) => {
    this.registrations.delete(computerId)
    this.computers = this.computers.filter((entry) => entry.id !== computerId)
    this.sessions = this.sessions.filter((entry) => entry.computerId !== computerId)
    this.emit('event', { type: 'computer.removed', computerId })
  })
  clearConversation = vi.fn(async (computerId: string, sessionId: string) => {
    const old = this.sessions.find((entry) => entry.computerId === computerId && entry.id === sessionId)
    const replacement = session(
      computerId, `${sessionId}-cleared`,
      this.legacyClear ? undefined : [...(old?.replacedSessionIds ?? []), sessionId],
    )
    this.sessions = this.sessions.filter((entry) => entry.computerId !== computerId ||
      (entry.id !== sessionId && entry.id !== replacement.id))
    this.sessions.push(replacement)
    this.emit('event', {
      type: 'session.removed', computerId, sessionId,
      ...(this.legacyClear ? {} : { replacedBy: replacement.id }),
    })
    if (!this.legacyClear) this.emit('event', { type: 'session.upserted', session: replacement })
    return replacement
  })

  rePair(computerId: string): void {
    this.registrations.set(computerId, Symbol())
    this.emit('event', {
      type: 'computer.updated',
      computer: this.computers.find((computer) => computer.id === computerId)!,
    })
  }
}

async function fixture(options: {
  role?: ServerRole; actualManager?: boolean; directory?: string; manager?: FakeManager
} = {}) {
  const directory = options.directory ?? path.join(process.cwd(), `.session-knowledge-routes-test-${randomUUID()}`)
  const manager = options.manager ?? new FakeManager()
  const service = Object.assign(new EventEmitter<{ event: [ServerEvent] }>(), {
    providers: () => [],
    start: vi.fn(async () => undefined),
    stop: vi.fn(async () => undefined),
    listSessions: vi.fn((): SessionDetail[] => manager.sessions.filter((entry) => entry.computerId === 'hub')),
    listHistory: vi.fn((): SessionDetail[] => manager.history.filter((entry) => entry.computerId === 'hub')),
    listKnowledge: vi.fn(async (_root: string, requestedPath = '.') => ({
      path: requestedPath,
      entries: [],
    })),
    validateKnowledgeRoot: vi.fn(async (rootPath: string) => rootPath),
    getSession: vi.fn(),
    openSession: vi.fn(async () => { throw new Error('Must not hydrate or resume an agent') }),
    activateSession: vi.fn(),
  })
  const knowledge = new KnowledgeStore(directory)
  await knowledge.initialize()
  const root = await knowledge.addRoot({
    computerId: options.actualManager ? 'hub' : 'library',
    computerName: 'Library',
    name: 'Notes',
    path: '/library/notes',
  })
  const secondRoot = await knowledge.addRoot({
    computerId: 'hub', computerName: 'Hub', name: 'Notes', path: '/library/notes',
  })
  const store = new SessionKnowledgeStore(directory, knowledge)
  const initialize = vi.spyOn(store, 'initialize')
  const runtime = await buildApp({
    role: options.role,
    dataDirectory: directory,
    logger: false,
    service: service as unknown as SessionService,
    manager: options.actualManager ? undefined : manager as unknown as ComputerManager,
    identity: {
      initialize: async () => undefined,
      info: { id: 'hub', name: 'Hub', version: 'fixture' },
      token: 'synthetic-node-test-token',
    } as unknown as NodeIdentityStore,
    knowledgeStore: knowledge,
    sessionKnowledgeStore: store,
    pushService: {
      initialize: async () => undefined,
      attach: () => undefined,
      attachOracle: () => undefined,
      setPolicy: () => undefined,
      stop: () => undefined,
      settings: () => ({ mutedSessions: [] }),
    } as unknown as PushNotificationService,
    transcriptionService: {
      initialize: async () => undefined,
      stop: async () => undefined,
      transcribe: vi.fn(),
    },
  })
  fixtures.push({ directory, runtime })
  const route = (computerId = 'hub', sessionId = 'one') =>
    `/api/computers/${encodeURIComponent(computerId)}/sessions/${encodeURIComponent(sessionId)}/knowledge-root`
  const get = (computerId = 'hub', sessionId = 'one') =>
    runtime.app.inject({ url: route(computerId, sessionId), headers: trusted })
  const put = (
    rootId: string | null,
    expectedRevision = 0,
    computerId = 'hub',
    sessionId = 'one',
    rootPath?: string,
  ) =>
    runtime.app.inject({
      method: 'PUT', url: route(computerId, sessionId), headers: trusted,
      payload: { rootId, expectedRevision, ...(rootPath ? { rootPath } : {}) },
    })
  const putPath = (
    knowledgeBasePath: string,
    expectedRevision = 0,
    computerId = 'hub',
    sessionId = 'one',
    create = true,
  ) =>
    runtime.app.inject({
      method: 'PUT', url: route(computerId, sessionId), headers: trusted,
      payload: { knowledgeBasePath, expectedRevision, create },
    })
  const updates: SessionKnowledgeBinding[] = []
  const errors: Extract<HubEvent, { type: 'error' }>[] = []
  manager.on('event', (event) => {
    if (event.type === 'session.knowledge.updated') updates.push(event.binding)
    if (event.type === 'error') errors.push(event)
  })
  return {
    directory, runtime, app: runtime.app, service, manager, knowledge, root,
    secondRoot, store, initialize, route, get, put, putPath, updates, errors,
  }
}

function workerPairing(generation: string): FakeManager {
  const manager = new FakeManager()
  manager.computers = manager.computers.map((computer) => computer.id === 'worker'
    ? { ...computer, lifecycleGeneration: generation }
    : computer)
  return manager
}

it('restarts the hub after a session saves a pinned remote Knowledge root', async () => {
  const first = await fixture({ manager: workerPairing('worker-pairing') })
  const saved = await first.putPath('notes', 0, 'worker')
  expect(saved.statusCode).toBe(200)
  const rootId = saved.json().binding.rootId
  await first.app.close()

  const file = path.join(first.directory, 'session-knowledge.json')
  const state = JSON.parse(await readFile(file, 'utf8'))
  expect(state.bindings[0].root).not.toHaveProperty('lifecycleGeneration')
  expect(state.bindings[0]).not.toHaveProperty('ownerGeneration')
  // Keep the new writer rollback-readable and accept the old buggy snapshot.
  state.bindings[0].root.lifecycleGeneration = 'worker-pairing'
  await writeFile(file, JSON.stringify(state))
  const restarted = await fixture({ directory: first.directory, manager: workerPairing('worker-pairing') })
  const response = await restarted.get('worker')
  expect(response.statusCode).toBe(200)
  expect(response.json().binding).toMatchObject({ rootId, revision: 1, available: true })
})

it('does not inherit a session Knowledge link after the owner pairing changes without cleanup', async () => {
  const first = await fixture({ manager: workerPairing('old-pairing') })
  expect((await first.put(first.secondRoot.id, 0, 'worker')).statusCode).toBe(200)
  expect((await first.put(first.secondRoot.id)).statusCode).toBe(200)
  await first.app.close()

  const restarted = await fixture({ directory: first.directory, manager: workerPairing('new-pairing') })
  expect((await restarted.get('worker')).json().binding).toMatchObject({ rootId: null, revision: 0 })
  expect((await restarted.get()).json().binding).toMatchObject({ rootId: first.secondRoot.id, revision: 1 })

  restarted.manager.sessions.push(session('worker', 'successor', ['one']))
  const successor = await restarted.get('worker', 'successor')
  expect(successor.statusCode).toBe(200)
  expect(successor.json().binding).toMatchObject({ rootId: null, revision: 0 })
  const fresh = await restarted.put(first.secondRoot.id, 0, 'worker', 'successor')
  expect(fresh.statusCode).toBe(200)
  expect(fresh.json().binding).toMatchObject({ rootId: first.secondRoot.id, available: true })
})

it('does not link a root to a same-ID session that replaced its owner during root validation', async () => {
  const ctx = await fixture({ manager: workerPairing('old-pairing') })
  const held = gate()
  ctx.manager.listKnowledge.mockImplementationOnce(async (_computer, _path, requested = '.') => {
    held.start()
    await held.wait
    return { path: requested, entries: [] }
  })
  const saving = ctx.put(ctx.secondRoot.id, 0, 'worker').then((response) => response)
  try {
    await held.started
    ctx.manager.computers = ctx.manager.computers.map((computer) => computer.id === 'worker'
      ? { ...computer, lifecycleGeneration: 'new-pairing' }
      : computer)
    ctx.manager.rePair('worker')
    held.finish()
    const response = await saving
    expect(response.statusCode).toBe(409)
    expect(ctx.store.get('worker', 'one')).toMatchObject({ rootId: null, revision: 0 })
  } finally {
    held.finish()
    await saving
  }
})

it.each([false, true])('keeps post-replacement confinement after interrupted finalization (late cleanup: %s)', async (lateCleanup) => {
  const first = await fixture({ manager: workerPairing('old-pairing') })
  expect((await first.put(first.secondRoot.id, 0, 'worker')).statusCode).toBe(200)
  await first.app.close()

  const next = await fixture({ directory: first.directory, manager: workerPairing('new-pairing') })
  const unconfined = await next.knowledge.addRoot({
    computerId: 'worker', computerName: 'Worker', lifecycleGeneration: 'new-pairing',
    name: 'Notes', path: '/projects/current/notes',
  })
  const reserve = next.knowledge.reserveRoot.bind(next.knowledge)
  vi.spyOn(next.knowledge, 'reserveRoot').mockImplementationOnce(async (...args) => {
    const reservation = await reserve(...args)
    if (lateCleanup) await next.store.removeComputer('worker', true)
    return {
      ...reservation,
      async finalize() { throw new Error('Simulated stop before confinement finalization') },
    }
  })
  const pending = await next.putPath('notes', 0, 'worker')
  expect(pending.statusCode).toBe(503)
  expect(pending.json().binding).toMatchObject({ rootId: unconfined.id, revision: 2 })
  await next.app.close()

  const restarted = await fixture({ directory: first.directory, manager: workerPairing('new-pairing') })
  expect(restarted.knowledge.getRootConfinement(unconfined.id)).toBe('/projects/current')
  expect((await restarted.get('worker')).json().binding).toMatchObject({ rootId: unconfined.id, revision: 2, available: true })
})

function gate() {
  let start!: () => void
  let finish!: () => void
  const started = new Promise<void>((resolve) => { start = resolve })
  const wait = new Promise<void>((resolve) => { finish = resolve })
  releases.push(finish)
  return { started, wait, start, finish }
}

function holdWrite() {
  const held = gate()
  vi.mocked(writeFile).mockImplementationOnce(async (...args) => {
    held.start()
    await held.wait
    return disk.writeFile(...args)
  })
  return held
}

beforeEach(() => {
  vi.stubEnv('AGENTIC_REMOTE_FEATURE_SCHEDULER', 'off')
  vi.stubEnv('AGENTIC_REMOTE_FEATURE_NOTIFICATION_CENTER', 'off')
  vi.stubEnv('AGENTIC_REMOTE_ALLOWED_ORIGINS', 'https://hub.example.test')
  vi.stubEnv('AGENTIC_REMOTE_TRANSCRIPTION_COMPUTER', '')
  vi.mocked(writeFile).mockReset().mockImplementation(disk.writeFile)
  vi.mocked(rename).mockReset().mockImplementation(disk.rename)
})

afterEach(async () => {
  releases.splice(0).forEach((release) => release())
  await Promise.all(fixtures.splice(0).map(async ({ directory, runtime }) => {
    await runtime.app.close()
    await rm(directory, { recursive: true, force: true })
  }))
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

describe('session Knowledge routes', () => {
  it('wires a hub-only store and returns an absent binding without seeding metadata', async () => {
    const { runtime, store, directory, get, initialize, manager } = await fixture()
    expect(runtime.sessionKnowledgeStore).toBe(store)
    expect(initialize).toHaveBeenCalledOnce()
    const before = await readdir(directory)
    const response = await get()
    expect(response.statusCode).toBe(200)
    expect(response.headers['cache-control']).toBe('no-store')
    expect(response.json()).toEqual({
      binding: {
        computerId: 'hub',
        sessionId: 'one',
        rootId: null,
        rootPath: '.',
        knowledgeBasePath: null,
        revision: 0,
        available: false,
      },
    })
    expect(await readdir(directory)).toEqual(before)
    expect(store.listBindings()).toEqual([])
    expect(manager.getSession).not.toHaveBeenCalled()
    expect(manager.activateSession).not.toHaveBeenCalled()
    expect(manager.listKnowledge).not.toHaveBeenCalled()
  })

  it('does not initialize or expose the hub metadata on a node', async () => {
    const { runtime, get, initialize, directory } = await fixture({ role: 'node' })
    expect(runtime.sessionKnowledgeStore).toBeUndefined()
    expect(initialize).not.toHaveBeenCalled()
    expect((await get()).statusCode).toBe(404)
    await expect(access(path.join(directory, 'session-knowledge.json')))
      .rejects.toMatchObject({ code: 'ENOENT' })
  })

  it('uses actual manager metadata listings for active and historical sessions without opening agents', async () => {
    const { get, put, root, service, manager } = await fixture({ actualManager: true })
    manager.history.push({ ...session('hub', 'closed'), isOpen: false })
    expect((await get()).statusCode).toBe(200)
    expect((await get('hub', 'closed')).statusCode).toBe(200)
    expect((await put(root.id, 0, 'hub', 'closed')).statusCode).toBe(200)
    expect(service.openSession).not.toHaveBeenCalled()
    expect(service.activateSession).not.toHaveBeenCalled()
    expect(service.start).not.toHaveBeenCalled()
    expect(service.listHistory).toHaveBeenCalled()
  })

  it('supports independent and shared choices, across computers with identical session IDs', async () => {
    const { put, get, root, secondRoot, manager } = await fixture()
    const before = structuredClone(manager.sessions)
    expect((await put(root.id, 0, 'hub', 'one', 'projects/agentic-remote')).json().binding).toMatchObject({
      computerId: 'hub', sessionId: 'one', rootId: root.id,
      rootPath: 'projects/agentic-remote', root, available: true, revision: 1,
    })
    expect((await put(root.id, 0, 'hub', 'two')).statusCode).toBe(200)
    expect((await put(secondRoot.id, 0, 'worker', 'one')).statusCode).toBe(200)
    expect((await get()).json().binding.rootId).toBe(root.id)
    expect((await get('hub', 'two')).json().binding.rootId).toBe(root.id)
    expect((await get('worker', 'one')).json().binding.rootId).toBe(secondRoot.id)
    expect(manager.sessions).toEqual(before)
    expect(manager.listKnowledge).toHaveBeenCalledWith(
      root.computerId,
      root.path,
      'projects/agentic-remote',
      undefined,
    )
    expect(manager.getSession).not.toHaveBeenCalled()
  })

  it('creates or reuses a dedicated path on the session owner without changing cwd', async () => {
    const { putPath, manager, knowledge, service } = await fixture()
    const before = structuredClone(manager.sessions)

    const first = await putPath('knowledge')
    expect(first.statusCode, first.body).toBe(200)
    expect(first.json().binding).toMatchObject({
      computerId: 'hub',
      sessionId: 'one',
      rootPath: '.',
      knowledgeBasePath: '/projects/current/knowledge',
      revision: 1,
      available: true,
      root: {
        computerId: 'hub',
        path: '/projects/current/knowledge',
        name: 'knowledge',
      },
    })
    expect(manager.ensureSessionKnowledgeBase).toHaveBeenCalledWith(
      'hub',
      'one',
      'knowledge',
      true,
    )
    expect(manager.sessions).toEqual(before)
    expect(service.openSession).not.toHaveBeenCalled()
    expect(service.activateSession).not.toHaveBeenCalled()
    expect(knowledge.listRoots().filter(
      (entry) => entry.path === '/projects/current/knowledge',
    )).toHaveLength(1)

    const repeated = await putPath('knowledge', 1)
    expect(repeated.statusCode, repeated.body).toBe(200)
    expect(repeated.json().binding.revision).toBe(1)
    expect(knowledge.listRoots().filter(
      (entry) => entry.path === '/projects/current/knowledge',
    )).toHaveLength(1)
  })

  it('applies the session cwd confinement whenever a path-created root is read', async () => {
    const { app, putPath, manager } = await fixture()
    const created = await putPath('knowledge')
    const rootId = created.json().binding.rootId

    const listing = await app.inject({
      url: `/api/knowledge/roots/${rootId}/entries?path=.`,
      headers: trusted,
    })

    expect(listing.statusCode, listing.body).toBe(200)
    expect(manager.listKnowledge).toHaveBeenLastCalledWith(
      'hub',
      '/projects/current/knowledge',
      '.',
      '/projects/current',
    )
  })

  it('keeps the confinement when selecting a nested path in that root', async () => {
    const { putPath, put, manager } = await fixture()
    const created = await putPath('knowledge')
    const rootId = created.json().binding.rootId

    const nested = await put(rootId, 1, 'hub', 'one', 'docs')

    expect(nested.statusCode, nested.body).toBe(200)
    expect(manager.listKnowledge).toHaveBeenLastCalledWith(
      'hub',
      '/projects/current/knowledge',
      'docs',
      '/projects/current',
    )
  })

  it('persists the canonical root path for root-ID aliases', async () => {
    const { put, root, manager } = await fixture()
    manager.validateKnowledgeRoot.mockResolvedValueOnce('/canonical/notes')

    const response = await put(root.id)

    expect(response.statusCode, response.body).toBe(200)
    expect(response.json().binding).toMatchObject({
      knowledgeBasePath: '/canonical/notes',
      root: { id: root.id, path: '/canonical/notes' },
    })
  })

  it('uses the legacy unconfined listing path on older paired nodes', async () => {
    const { put, root, manager } = await fixture()
    manager.validateKnowledgeRoot.mockRejectedValueOnce(
      Object.assign(new Error('Validation endpoint not found'), {
        statusCode: 404,
      }),
    )

    const response = await put(root.id)

    expect(response.statusCode, response.body).toBe(200)
    expect(manager.listKnowledge).toHaveBeenLastCalledWith(
      root.computerId,
      root.path,
      '.',
      undefined,
    )
    expect(response.json().binding).toMatchObject({
      rootId: root.id,
      rootPath: '.',
      knowledgeBasePath: root.path,
    })
  })

  it('keeps the capability refusal for confined roots on older paired nodes', async () => {
    const { put, putPath, manager } = await fixture()
    const created = await putPath('knowledge')
    const rootId = created.json().binding.rootId
    manager.validateKnowledgeRoot.mockRejectedValueOnce(
      Object.assign(new Error('Validation endpoint not found'), {
        statusCode: 404,
      }),
    )
    manager.listKnowledge.mockRejectedValueOnce(
      Object.assign(new Error('Update this runtime for confined reads'), {
        statusCode: 409,
      }),
    )

    const response = await put(rootId, 1, 'hub', 'one', 'docs')

    expect(response.statusCode, response.body).toBe(409)
    expect(manager.listKnowledge).toHaveBeenLastCalledWith(
      'hub',
      '/projects/current/knowledge',
      'docs',
      '/projects/current',
    )
  })

  it('persists the canonical listed path for an in-root symlink alias', async () => {
    const { put, root, manager } = await fixture()
    manager.listKnowledge.mockResolvedValueOnce({
      path: 'docs/canonical',
      entries: [],
    })

    const response = await put(root.id, 0, 'hub', 'one', 'docs/alias')

    expect(response.statusCode, response.body).toBe(200)
    expect(response.json().binding).toMatchObject({
      rootId: root.id,
      rootPath: 'docs/canonical',
      knowledgeBasePath: `${root.path}/docs/canonical`,
    })
  })

  it('commits confinement when path mode converts the current catalog binding', async () => {
    const { put, putPath, knowledge } = await fixture()
    const existing = await knowledge.addRoot({
      computerId: 'hub',
      computerName: 'Hub',
      path: '/projects/current/knowledge',
      name: 'knowledge',
    })
    expect((await put(existing.id)).json().binding.revision).toBe(1)

    const converted = await putPath('knowledge', 1)
    expect(converted.statusCode, converted.body).toBe(200)
    expect(converted.json().binding.revision).toBe(2)

    const repeated = await putPath('knowledge', 2)
    expect(repeated.statusCode, repeated.body).toBe(200)
    expect(repeated.json().binding.revision).toBe(2)
  })

  it('supports historical sessions without opening them', async () => {
    const { putPath, manager, service } = await fixture()
    manager.history.push({ ...session('hub', 'closed'), isOpen: false })

    expect((await putPath('knowledge', 0, 'hub', 'closed')).statusCode).toBe(200)
    expect(service.openSession).not.toHaveBeenCalled()
    expect(service.activateSession).not.toHaveBeenCalled()
  })

  it('refuses path mode when the owner cannot provide the session cwd', async () => {
    const { put, putPath, root, manager } = await fixture()
    expect((await put(root.id)).statusCode).toBe(200)
    manager.sessions = []
    manager.answeredComputerIds = ['worker', 'library']

    const response = await putPath('knowledge', 1)

    expect(response.statusCode, response.body).toBe(503)
    expect(manager.ensureSessionKnowledgeBase).not.toHaveBeenCalled()
  })

  it('rolls back a newly reserved path root when the binding revision is stale', async () => {
    const { put, putPath, root, knowledge } = await fixture()
    expect((await put(root.id)).statusCode).toBe(200)
    const before = knowledge.listRoots()

    const stale = await putPath('private-notes', 0)
    expect(stale.statusCode).toBe(409)
    expect(stale.json().binding).toMatchObject({ rootId: root.id, revision: 1 })
    expect(knowledge.listRoots()).toEqual(before)
  })

  it('returns the committed binding when catalog finalization needs recovery', async () => {
    const { directory, putPath, get, store } = await fixture()
    let confinedRenames = 0
    vi.mocked(rename).mockImplementation(async (...args) => {
      if (
        String(args[1]).endsWith('/knowledge-confined.json') &&
        ++confinedRenames === 2
      ) {
        throw new Error('PRIVATE_FINALIZATION_IO')
      }
      return disk.rename(...args)
    })

    const failed = await putPath('knowledge')
    expect(failed.statusCode, failed.body).toBe(503)
    expect(failed.headers['cache-control']).toBe('no-store')
    expect(failed.json()).toMatchObject({
      error: expect.not.stringContaining('PRIVATE_FINALIZATION_IO'),
      binding: {
        revision: 1,
        knowledgeBasePath: '/projects/current/knowledge',
      },
    })
    expect((await get()).json().binding).toEqual(failed.json().binding)
    expect(JSON.parse(
      await readFile(path.join(directory, 'knowledge-confined.json'), 'utf8'),
    ).provisionalRootIds).toEqual([failed.json().binding.rootId])

    vi.mocked(rename).mockImplementation(disk.rename)
    const recovered = await putPath(
      'knowledge',
      failed.json().binding.revision,
    )
    expect(recovered.statusCode, recovered.body).toBe(200)
    expect(recovered.json().binding).toEqual(failed.json().binding)
    expect(JSON.parse(
      await readFile(path.join(directory, 'knowledge-confined.json'), 'utf8'),
    ).provisionalRootIds).toEqual([])

    const restarted = new KnowledgeStore(directory)
    await restarted.initialize()
    await restarted.recoverProvisionalRoots(store.listBindings())
    expect(restarted.getRootConfinement(recovered.json().binding.rootId)).toBe(
      '/projects/current',
    )
  })

  it('finalizes a committed path root before a later clear advances the binding', async () => {
    const { directory, put, putPath, store } = await fixture()
    let confinedRenames = 0
    vi.mocked(rename).mockImplementation(async (...args) => {
      if (
        String(args[1]).endsWith('/knowledge-confined.json') &&
        ++confinedRenames === 2
      ) {
        throw new Error('PRIVATE_FINALIZATION_IO')
      }
      return disk.rename(...args)
    })

    const failed = await putPath('knowledge')
    expect(failed.statusCode, failed.body).toBe(503)
    const rootId = failed.json().binding.rootId

    vi.mocked(rename).mockImplementation(disk.rename)
    const cleared = await put(null, failed.json().binding.revision)
    expect(cleared.statusCode, cleared.body).toBe(200)
    expect(cleared.json().binding).toMatchObject({
      rootId: null,
      revision: 2,
    })

    const restarted = new KnowledgeStore(directory)
    await restarted.initialize()
    await restarted.recoverProvisionalRoots(store.listBindings())
    expect(restarted.getRoot(rootId)).toBeDefined()
    expect(restarted.getRootConfinement(rootId)).toBe('/projects/current')
  })

  it('finalizes a committed path root before replacement moves its binding', async () => {
    const { app, directory, putPath, store } = await fixture()
    let confinedRenames = 0
    vi.mocked(rename).mockImplementation(async (...args) => {
      if (
        String(args[1]).endsWith('/knowledge-confined.json') &&
        ++confinedRenames === 2
      ) {
        throw new Error('PRIVATE_FINALIZATION_IO')
      }
      return disk.rename(...args)
    })

    const failed = await putPath('knowledge')
    expect(failed.statusCode, failed.body).toBe(503)
    const rootId = failed.json().binding.rootId

    vi.mocked(rename).mockImplementation(disk.rename)
    const cleared = await app.inject({
      method: 'POST',
      url: '/api/computers/hub/sessions/one/clear',
      headers: trusted,
    })
    expect(cleared.statusCode, cleared.body).toBe(200)
    expect(store.get('hub', 'one-cleared')).toMatchObject({
      rootId,
      revision: 1,
    })

    const restarted = new KnowledgeStore(directory)
    await restarted.initialize()
    await restarted.recoverProvisionalRoots(store.listBindings())
    expect(restarted.getRoot(rootId)).toBeDefined()
    expect(restarted.getRootConfinement(rootId)).toBe('/projects/current')
  })

  it('finalizes a committed path root before deletion removes its binding', async () => {
    const { app, directory, putPath, store } = await fixture()
    let confinedRenames = 0
    vi.mocked(rename).mockImplementation(async (...args) => {
      if (
        String(args[1]).endsWith('/knowledge-confined.json') &&
        ++confinedRenames === 2
      ) {
        throw new Error('PRIVATE_FINALIZATION_IO')
      }
      return disk.rename(...args)
    })

    const failed = await putPath('knowledge')
    expect(failed.statusCode, failed.body).toBe(503)
    const rootId = failed.json().binding.rootId

    vi.mocked(rename).mockImplementation(disk.rename)
    const deleted = await app.inject({
      method: 'DELETE',
      url: '/api/computers/hub/sessions/one',
      headers: trusted,
    })
    expect(deleted.statusCode, deleted.body).toBe(204)
    expect(store.get('hub', 'one').revision).toBe(0)

    const restarted = new KnowledgeStore(directory)
    await restarted.initialize()
    await restarted.recoverProvisionalRoots(store.listBindings())
    expect(restarted.getRoot(rootId)).toBeDefined()
    expect(restarted.getRootConfinement(rootId)).toBe('/projects/current')
  })

  it('maps catalog reservation persistence failures to a retryable response', async () => {
    const { putPath, store } = await fixture()
    vi.mocked(rename).mockImplementationOnce(async (...args) => {
      if (String(args[1]).endsWith('/knowledge-confined.json')) {
        throw new Error('PRIVATE_RESERVATION_IO')
      }
      return disk.rename(...args)
    })

    const failed = await putPath('knowledge')

    expect(failed.statusCode, failed.body).toBe(503)
    expect(failed.json().error).not.toContain('PRIVATE_RESERVATION_IO')
    expect(store.get('hub', 'one').revision).toBe(0)
  })

  it('maps conflict rollback persistence failure to a recoverable response', async () => {
    const { directory, knowledge, put, putPath, root, store } = await fixture()
    expect((await put(root.id)).statusCode).toBe(200)
    let confinedRenames = 0
    vi.mocked(rename).mockImplementation(async (...args) => {
      if (
        String(args[1]).endsWith('/knowledge-confined.json') &&
        ++confinedRenames === 2
      ) {
        throw new Error('PRIVATE_ROLLBACK_IO')
      }
      return disk.rename(...args)
    })

    const failed = await putPath('private-notes', 0)

    expect(failed.statusCode, failed.body).toBe(503)
    expect(failed.json().error).not.toContain('PRIVATE_ROLLBACK_IO')
    expect(store.get('hub', 'one')).toMatchObject({
      rootId: root.id,
      revision: 1,
    })

    vi.mocked(rename).mockImplementation(disk.rename)
    const restarted = new KnowledgeStore(directory)
    await restarted.initialize()
    await restarted.recoverProvisionalRoots(store.listBindings())
    expect(restarted.listRoots()).toEqual(knowledge.listRoots().filter(
      (entry) => entry.path !== '/projects/current/private-notes',
    ))
  })

  it('maps binding and rollback persistence failures to a recoverable response', async () => {
    const { directory, knowledge, putPath, store } = await fixture()
    const bindingPath = path.join(directory, 'session-knowledge.json')
    let confinedRenames = 0
    let bindingRenames = 0
    vi.mocked(rename).mockImplementation(async (...args) => {
      const destination = String(args[1])
      if (destination === bindingPath && ++bindingRenames === 1) {
        throw new Error('PRIVATE_BINDING_IO')
      }
      if (
        destination.endsWith('/knowledge-confined.json') &&
        ++confinedRenames === 2
      ) {
        throw new Error('PRIVATE_ROLLBACK_IO')
      }
      return disk.rename(...args)
    })

    const failed = await putPath('private-notes')

    expect(failed.statusCode, failed.body).toBe(503)
    expect(confinedRenames).toBe(2)
    expect(failed.json().error).not.toMatch(
      /PRIVATE_(?:BINDING|ROLLBACK)_IO/,
    )
    expect(store.get('hub', 'one').revision).toBe(0)

    vi.mocked(rename).mockImplementation(disk.rename)
    const restarted = new KnowledgeStore(directory)
    await restarted.initialize()
    await restarted.recoverProvisionalRoots(store.listBindings())
    expect(restarted.listRoots()).toEqual(knowledge.listRoots().filter(
      (entry) => entry.path !== '/projects/current/private-notes',
    ))
  })

  it('serializes simultaneous path updates and keeps only the winning root', async () => {
    const { putPath, knowledge } = await fixture()
    const responses = await Promise.all([
      putPath('knowledge-a'),
      putPath('knowledge-b'),
    ])
    expect(responses.map((response) => response.statusCode).sort())
      .toEqual([200, 409])
    const winner = responses.find((response) => response.statusCode === 200)!
      .json().binding
    expect(responses.find((response) => response.statusCode === 409)!
      .json().binding).toEqual(winner)
    expect(knowledge.listRoots().filter((entry) =>
      entry.path.startsWith('/projects/current/knowledge-'))).toHaveLength(1)
  })

  it('rejects a pairing change while the owner resolves the path', async () => {
    const { putPath, manager, knowledge } = await fixture()
    const held = gate()
    manager.ensureSessionKnowledgeBase.mockImplementationOnce(async (
      _computerId,
      _sessionId,
      relativePath,
    ) => {
      held.start()
      await held.wait
      return {
        path: `/projects/current/${relativePath}`,
        confinementPath: '/projects/current',
      }
    })
    const saving = putPath('knowledge')
    await held.started
    manager.rePair('hub')
    held.finish()

    expect((await saving).statusCode).toBe(409)
    expect(knowledge.listRoots().some(
      (entry) => entry.path === '/projects/current/knowledge',
    )).toBe(false)
  })

  it.each([
    { knowledgeBasePath: 'knowledge', expectedRevision: 0, rootId: null },
    { knowledgeBasePath: 'knowledge', expectedRevision: 0, rootPath: '.' },
    { knowledgeBasePath: 'knowledge', expectedRevision: 0, create: 'yes' },
    { knowledgeBasePath: '', expectedRevision: 0 },
  ])('rejects malformed path mode %#', async (payload) => {
    const { app, route, store, manager } = await fixture()
    const response = await app.inject({
      method: 'PUT', url: route(), headers: trusted, payload,
    })
    expect(response.statusCode).toBe(400)
    expect(store.listBindings()).toEqual([])
    expect(manager.ensureSessionKnowledgeBase).not.toHaveBeenCalled()
  })

  it('preserves an explicit unlink and returns the newest binding with a stale-write conflict', async () => {
    const { put, get, root, updates } = await fixture()
    await put(root.id)
    const unlinked = await put(null, 1)
    expect(unlinked.statusCode).toBe(200)
    expect(unlinked.json().binding).toMatchObject({ rootId: null, revision: 2, available: false })
    const stale = await put(root.id, 0)
    expect(stale.statusCode).toBe(409)
    expect(stale.json()).toEqual({
      error: expect.stringContaining('Reload'),
      binding: unlinked.json().binding,
    })
    expect((await get()).json()).toEqual(unlinked.json())
    expect(updates.map((binding) => binding.revision)).toEqual([1, 2])
  })

  it('allows only one simultaneous save using the same expected revision', async () => {
    const { put, root, secondRoot, updates } = await fixture()
    const responses = await Promise.all([put(root.id), put(secondRoot.id)])
    expect(responses.map((response) => response.statusCode).sort()).toEqual([200, 409])
    const saved = responses.find((response) => response.statusCode === 200)!.json().binding
    expect(responses.find((response) => response.statusCode === 409)!.json().binding).toEqual(saved)
    expect(updates).toEqual([saved])
  })

  it.each([
    {},
    { rootId: null },
    { expectedRevision: 0 },
    { rootId: null, expectedRevision: -1 },
    { rootId: null, expectedRevision: 0.5 },
    { rootId: null, expectedRevision: '0' },
    { rootId: null, rootPath: 'projects', expectedRevision: 0 },
    { rootId: null, expectedRevision: 0, cwd: '/must-not-change' },
  ])('rejects malformed or unrelated writes %#', async (payload) => {
    const { app, route, store } = await fixture()
    const response = await app.inject({ method: 'PUT', url: route(), headers: trusted, payload })
    expect(response.statusCode).toBe(400)
    expect(store.listBindings()).toEqual([])
  })

  it('rejects a nested path that escapes an existing root', async () => {
    const { app, route, root, store } = await fixture()
    const response = await app.inject({
      method: 'PUT',
      url: route(),
      headers: trusted,
      payload: {
        rootId: root.id,
        rootPath: '../private',
        expectedRevision: 0,
      },
    })
    expect(response.statusCode).toBe(400)
    expect(store.listBindings()).toEqual([])
  })

  it('validates root, session, and registered computer identities independently', async () => {
    const { put, get, root, store, manager, knowledge } = await fixture()
    expect((await put('not-a-root')).statusCode).toBe(404)
    expect((await get('unknown', 'one')).statusCode).toBe(404)
    expect((await put(root.id, 0, 'unknown', 'one')).statusCode).toBe(404)
    expect((await get('hub', 'not-a-session')).statusCode).toBe(404)
    expect((await put(root.id, 0, 'hub', 'not-a-session')).statusCode).toBe(404)
    manager.sessions.push(session('unknown', 'one'))
    expect((await get('unknown', 'one')).statusCode).toBe(404)
    const orphan = await knowledge.addRoot({
      computerId: 'unregistered-root-owner', computerName: 'Old library', path: '/notes', name: 'Old notes',
    })
    expect((await put(orphan.id)).statusCode).toBe(404)
    expect(store.listBindings()).toEqual([])
    expect(manager.getSession).not.toHaveBeenCalled()
  })

  it.each(['/api', '/%61pi', '/a%70i'])('preserves Host and Origin policy through %s', async (prefix) => {
    const { app, root, store } = await fixture()
    for (const headers of [
      { host: 'attacker.example.test' },
      { host: 'hub.example.test', origin: 'https://attacker.example.test' },
    ]) {
      for (const method of ['GET', 'PUT'] as const) {
        const response = await app.inject({
          method,
          url: `${prefix}/computers/hub/sessions/one/knowledge-root`,
          headers,
          ...(method === 'PUT' ? { payload: { rootId: root.id, expectedRevision: 0 } } : {}),
        })
        expect(response.statusCode).toBe(403)
      }
    }
    expect(store.listBindings()).toEqual([])
  })

  it('keeps root availability separate from either computer being offline', async () => {
    const { manager, put, get, root, store } = await fixture()
    manager.computers.forEach((computer) => { computer.online = false })
    expect((await put(root.id, 0, 'worker', 'one')).json().binding.available).toBe(true)
    manager.sessions = []
    manager.answeredComputerIds = ['hub']
    expect((await get('worker', 'one')).json().binding).toEqual(store.get('worker', 'one'))
    expect((await get('worker', 'unverified')).statusCode).toBe(503)
    expect(store.get('worker', 'one').available).toBe(true)
  })

  it('does not delete associations because a non-authoritative snapshot omitted them', async () => {
    const { put, get, manager, store, root } = await fixture()
    await put(root.id, 0, 'worker', 'one')
    manager.sessions = []
    manager.answeredComputerIds = ['hub']
    expect((await get('worker', 'one')).statusCode).toBe(200)
    expect(store.get('worker', 'one').rootId).toBe(root.id)
    manager.answeredComputerIds.push('worker')
    expect((await get('worker', 'one')).statusCode).toBe(404)
    expect(store.get('worker', 'one').rootId).toBe(root.id)
  })

  it.each(['hub', 'library'])('rejects pairing changes to %s during identity validation', async (computerId) => {
    const { manager, put, root, store, updates } = await fixture()
    const held = gate()
    const lookup = manager.lookupSessionMetadata.getMockImplementation()!
    manager.lookupSessionMetadata.mockImplementationOnce(async (...args) => {
      const result = await lookup(...args)
      held.start()
      await held.wait
      return result
    })
    const pending = put(root.id).then((response) => response)
    await held.started
    manager.rePair(computerId)
    held.finish()
    expect((await pending).statusCode).toBe(409)
    expect(store.get('hub', 'one').revision).toBe(0)
    expect(updates).toEqual([])
  })

  it.each(['hub', 'library'])('rechecks %s registration before committing a held write', async (computerId) => {
    const { manager, put, root, store, updates } = await fixture()
    const held = holdWrite()
    const pending = put(root.id).then((response) => response)
    await held.started
    manager.rePair(computerId)
    held.finish()
    expect((await pending).statusCode).toBe(409)
    expect(store.get('hub', 'one').revision).toBe(0)
    expect(updates).toEqual([])
  })

  it.each(['hub', 'library'])('restores memory and disk when %s re-pairing overtakes rename', async (computerId) => {
    const { manager, put, root, secondRoot, updates, store, directory, knowledge } = await fixture()
    await put(secondRoot.id)
    const before = store.get('hub', 'one')
    const statePath = path.join(directory, 'session-knowledge.json')
    const persisted = await readFile(statePath, 'utf8')
    updates.length = 0
    const held = gate()
    vi.mocked(rename).mockImplementation(async (...args) => {
      await disk.rename(...args)
      if (String(args[1]) === statePath) {
        vi.mocked(rename).mockImplementation(disk.rename)
        held.start()
        await held.wait
      }
    })
    const pending = put(root.id, 1).then((response) => response)
    await held.started
    manager.rePair(computerId)
    held.finish()
    expect((await pending).statusCode).toBe(409)
    expect(updates).toEqual([])
    expect(store.get('hub', 'one')).toEqual(before)
    expect(await readFile(statePath, 'utf8')).toBe(persisted)
    const reloaded = new SessionKnowledgeStore(directory, knowledge)
    await reloaded.initialize()
    expect(reloaded.get('hub', 'one')).toEqual(before)
  })

  it('does not accept a lookup snapshot overtaken by a session removal', async () => {
    const { manager, put, root, store } = await fixture()
    const held = gate()
    const lookup = manager.lookupSessionMetadata.getMockImplementation()!
    manager.lookupSessionMetadata.mockImplementationOnce(async (...args) => {
      const result = await lookup(...args)
      held.start()
      await held.wait
      return result
    })
    const pending = put(root.id).then((response) => response)
    await held.started
    await manager.deleteSession('hub', 'one')
    held.finish()
    expect((await pending).statusCode).toBe(409)
    expect(store.get('hub', 'one').revision).toBe(0)
  })

  it('restores the previous binding in memory and on disk when the chosen root is deleted during rename', async () => {
    const { put, root, secondRoot, knowledge, store, directory, updates } = await fixture()
    await put(secondRoot.id)
    const before = store.get('hub', 'one')
    const statePath = path.join(directory, 'session-knowledge.json')
    const persisted = await readFile(statePath, 'utf8')
    const held = gate()
    vi.mocked(rename).mockImplementation(async (...args) => {
      await disk.rename(...args)
      if (String(args[1]) === statePath) {
        vi.mocked(rename).mockImplementation(disk.rename)
        held.start()
        await held.wait
      }
    })
    updates.length = 0
    const pending = put(root.id, 1).then((response) => response)
    await held.started
    await knowledge.removeRoot(root.id)
    held.finish()
    expect((await pending).statusCode).toBe(404)
    expect(store.get('hub', 'one')).toEqual(before)
    expect(await readFile(statePath, 'utf8')).toBe(persisted)
    expect(updates).toEqual([])
  })

  it('rolls a rejected choice back before clear transfers the prior binding to its replacement', async () => {
    const { app, manager, put, root, secondRoot, store, directory, get, updates } = await fixture()
    await put(root.id)
    const statePath = path.join(directory, 'session-knowledge.json')
    const held = gate()
    vi.mocked(rename).mockImplementation(async (...args) => {
      await disk.rename(...args)
      if (String(args[1]) === statePath) {
        vi.mocked(rename).mockImplementation(disk.rename)
        held.start()
        await held.wait
      }
    })
    updates.length = 0
    const changing = put(secondRoot.id, 1).then((response) => response)
    await held.started
    const removed = new Promise<void>((resolve) => {
      manager.once('event', (event) => {
        expect(event.type).toBe('session.removed')
        resolve()
      })
    })
    const clearing = app.inject({
      method: 'POST', url: '/api/computers/hub/sessions/one/clear', headers: trusted,
    }).then((response) => response)
    await removed
    held.finish()
    expect((await changing).statusCode).toBe(409)
    expect((await clearing).statusCode).toBe(200)
    expect((await get('hub', 'one-cleared')).json().binding.rootId).toBe(root.id)
    expect(store.get('hub', 'one').revision).toBe(0)
    const persisted = JSON.parse(await readFile(path.join(directory, 'session-knowledge.json'), 'utf8'))
    expect(persisted.bindings).toEqual([expect.objectContaining({ sessionId: 'one-cleared', rootId: root.id, revision: 1 })])
    expect(updates.every((binding) => binding.rootId === root.id)).toBe(true)
  })

  it('discards old-generation queued lineage when the same computer ID is re-registered', async () => {
    const { manager, put, get, root, secondRoot, store, directory } = await fixture()
    await put(root.id, 0, 'worker', 'one')
    const held = holdWrite()
    const blocker = put(secondRoot.id, 0, 'hub', 'two').then((response) => response)
    await held.started
    manager.emit('event', {
      type: 'session.removed', computerId: 'worker', sessionId: 'one', replacedBy: 'successor',
    })
    manager.rePair('worker')
    manager.sessions = [session('hub', 'two'), session('worker', 'one'), session('worker', 'successor')]
    held.finish()
    expect((await blocker).statusCode).toBe(200)
    expect((await get('worker', 'one')).statusCode).toBe(200)
    expect((await get('worker', 'successor')).json().binding.revision).toBe(0)
    expect(store.get('worker', 'one').rootId).toBe(root.id)
    const persisted = JSON.parse(await readFile(path.join(directory, 'session-knowledge.json'), 'utf8'))
    expect(persisted.bindings.some((binding: SessionKnowledgeBinding) => binding.sessionId === 'successor')).toBe(false)
    expect((await put(secondRoot.id, 1, 'worker', 'one')).statusCode).toBe(200)
    expect((await put(root.id, 0, 'worker', 'successor')).statusCode).toBe(200)
  })

  it('does not let an old clear response install lineage in a new registration', async () => {
    const { app, runtime, manager, put, get, root, store, errors } = await fixture()
    await put(root.id, 0, 'worker', 'one')
    vi.spyOn(runtime.pushService!, 'settings').mockReturnValue({ mutedSessions: ['worker:one'] })
    const setSessionMuted = vi.fn()
    Object.assign(runtime.pushService!, { setSessionMuted })
    const held = gate()
    manager.clearConversation.mockImplementationOnce(async () => {
      held.start()
      await held.wait
      return session('worker', 'successor', ['one'])
    })
    const clearing = app.inject({
      method: 'POST', url: '/api/computers/worker/sessions/one/clear', headers: trusted,
    }).then((response) => response)
    await held.started
    manager.rePair('worker')
    manager.sessions = [session('worker', 'one'), session('worker', 'successor')]
    held.finish()
    expect((await clearing).statusCode).toBe(409)
    expect((await get('worker', 'one')).statusCode).toBe(200)
    expect((await get('worker', 'successor')).json().binding.revision).toBe(0)
    expect(store.get('worker', 'one').rootId).toBe(root.id)
    expect(setSessionMuted).not.toHaveBeenCalled()
    expect(errors).toEqual([])
  })

  it('rejects an obsolete clear result if pairing changes during ancillary persistence', async () => {
    const { app, manager, put, get, root, store, errors } = await fixture()
    await put(root.id, 0, 'worker', 'one')
    manager.legacyClear = true
    const held = holdWrite()
    const clearing = app.inject({
      method: 'POST', url: '/api/computers/worker/sessions/one/clear', headers: trusted,
    }).then((response) => response)
    await held.started
    manager.rePair('worker')
    manager.sessions = [session('worker', 'one'), session('worker', 'one-cleared')]
    held.finish()
    expect((await clearing).statusCode).toBe(409)
    expect(manager.clearConversation).toHaveBeenCalledOnce()
    expect(store.get('worker', 'one').rootId).toBe(root.id)
    expect((await get('worker', 'one-cleared')).json().binding.revision).toBe(0)
    expect(errors).toEqual([])
  })

  it('retains lineage across ordinary online/offline updates of the same registration', async () => {
    const { app, manager, put, get, root } = await fixture()
    await put(root.id, 0, 'worker', 'one')
    expect((await app.inject({
      method: 'POST', url: '/api/computers/worker/sessions/one/clear', headers: trusted,
    })).statusCode).toBe(200)
    manager.sessions.push(session('worker', 'one'))
    for (const online of [false, true]) {
      const computer = manager.computers.find((entry) => entry.id === 'worker')!
      computer.online = online
      manager.emit('event', { type: 'computer.updated', computer })
      expect((await get('worker', 'one')).statusCode).toBe(404)
      expect((await get('worker', 'one-cleared')).json().binding.rootId).toBe(root.id)
    }
  })

  it('does not call fleet-wide inventories when an unrelated node is hung', async () => {
    const { manager, get, put, root } = await fixture()
    manager.listSessionsWithAuthority.mockImplementation(() => new Promise(() => {}))
    manager.listHistory.mockImplementation(() => new Promise(() => {}))
    expect((await get()).statusCode).toBe(200)
    expect((await put(root.id)).statusCode).toBe(200)
    expect(manager.listSessionsWithAuthority).not.toHaveBeenCalled()
    expect(manager.listHistory).not.toHaveBeenCalled()
  })

  it('returns retryable 503, not absence, when active metadata succeeds but history fails', async () => {
    const { get, put, root, service } = await fixture({ actualManager: true })
    service.listHistory.mockImplementation(() => { throw new Error('history unavailable') })
    expect((await get('hub', 'historical')).statusCode).toBe(503)
    expect((await put(root.id, 0, 'hub', 'historical')).statusCode).toBe(503)
    expect(service.openSession).not.toHaveBeenCalled()
    expect(service.activateSession).not.toHaveBeenCalled()
  })

  it('keeps failed persistence visible, emits no update, and permits retry', async () => {
    const { put, get, root, secondRoot, store, updates } = await fixture()
    await put(root.id)
    const before = store.get('hub', 'one')
    updates.length = 0
    vi.mocked(rename).mockRejectedValueOnce(new Error('disk full'))
    const failed = await put(secondRoot.id, 1)
    expect(failed.statusCode).toBe(503)
    expect(failed.json().error).toContain('Try again')
    expect((await get()).json().binding).toEqual(before)
    expect(updates).toEqual([])
    expect((await put(secondRoot.id, 1)).json().binding).toMatchObject({ rootId: secondRoot.id, revision: 2 })
    expect(updates).toHaveLength(1)
  })

  it('broadcasts a hub-only event after persistence, never before it', async () => {
    const { app, put, root, store, updates, service, directory } = await fixture()
    const providerEvents: ServerEvent[] = []
    service.on('event', (event) => providerEvents.push(event))
    await app.ready()
    const socket = await app.injectWS('/api/events', { headers: trusted })
    try {
      const received = new Promise<HubEvent>((resolve) => {
        socket.once('message', (data) => resolve(JSON.parse(data.toString()) as HubEvent))
      })
      const held = holdWrite()
      const pending = put(root.id).then((response) => response)
      await held.started
      expect(updates).toEqual([])
      expect(store.get('hub', 'one').revision).toBe(0)
      await expect(access(path.join(directory, 'session-knowledge.json'))).rejects.toMatchObject({ code: 'ENOENT' })
      held.finish()
      const response = await pending
      const event = await received
      expect(event).toEqual({
        type: 'session.knowledge.updated', computerId: 'hub', sessionId: 'one',
        binding: response.json().binding,
      })
      expect(JSON.parse(await readFile(path.join(directory, 'session-knowledge.json'), 'utf8')).bindings[0].rootId)
        .toBe(root.id)
      expect(providerEvents).toEqual([])
    } finally {
      socket.terminate()
    }
  })

  it('retains root metadata and broadcasts unavailability after shared-root removal', async () => {
    const { app, put, get, root, store, updates } = await fixture()
    await put(root.id)
    const before = store.get('hub', 'one')
    updates.length = 0
    const response = await app.inject({
      method: 'DELETE', url: `/api/knowledge/roots/${root.id}`, headers: trusted,
    })
    expect(response.statusCode).toBe(204)
    expect((await get()).json().binding).toEqual({ ...before, available: false })
    expect(updates).toEqual([{ ...before, available: false }])
    expect(store.get('hub', 'one').root).toEqual(root)
  })

  it.each([false, true])('carries clear/replacement bindings (legacy plain removal: %s)', async (legacy) => {
    const { app, manager, put, get, root, store, updates } = await fixture()
    await put(root.id)
    manager.legacyClear = legacy
    updates.length = 0
    const cleared = await app.inject({
      method: 'POST', url: '/api/computers/hub/sessions/one/clear', headers: trusted,
    })
    expect(cleared.statusCode).toBe(200)
    expect(cleared.json().session.id).toBe('one-cleared')
    expect((await get('hub', 'one-cleared')).json().binding).toMatchObject({ rootId: root.id, revision: 1 })
    expect(store.get('hub', 'one').revision).toBe(0)
    expect((await get('hub', 'one')).statusCode).toBe(404)
    expect(updates).toEqual([expect.objectContaining({ sessionId: 'one-cleared', rootId: root.id })])
  })

  it('keeps a plain removal link until the actual replacement is known', async () => {
    const { manager, put, root, store, get } = await fixture()
    await put(root.id)
    manager.sessions = manager.sessions.filter((entry) => entry.computerId !== 'hub' || entry.id !== 'one')
    manager.emit('event', { type: 'session.removed', computerId: 'hub', sessionId: 'one' })
    await store.flush()
    expect(store.get('hub', 'one').rootId).toBe(root.id)
    const replacement = session('hub', 'third', ['one', 'second'])
    manager.sessions.push(replacement)
    manager.emit('event', { type: 'session.upserted', session: replacement })
    expect((await get('hub', 'third')).json().binding.rootId).toBe(root.id)
    expect(store.get('hub', 'one').revision).toBe(0)
    manager.emit('event', {
      type: 'session.removed', computerId: 'hub', sessionId: 'one', replacedBy: 'second',
    })
    await store.flush()
    expect(store.get('hub', 'third').rootId).toBe(root.id)
    expect(store.get('hub', 'second').revision).toBe(0)
  })

  it('uses persisted ancestry on a metadata read after missing every replacement event', async () => {
    const { manager, put, root, get, directory, knowledge } = await fixture()
    await put(root.id)
    manager.sessions = [session('hub', 'current', ['one', 'intermediate'])]
    const response = await get('hub', 'current')
    expect(response.statusCode).toBe(200)
    expect(response.json().binding).toMatchObject({ rootId: root.id, revision: 1 })
    const restored = new SessionKnowledgeStore(directory, knowledge)
    await restored.initialize()
    expect(restored.get('hub', 'current').rootId).toBe(root.id)
    expect(restored.get('hub', 'one').revision).toBe(0)
  })

  it('keeps the nearest saved predecessor when replacement events arrive late after a failed transfer', async () => {
    const { manager, put, root, secondRoot, store, get } = await fixture()
    manager.sessions.push(session('hub', 'second'))
    await put(root.id)
    await put(secondRoot.id, 0, 'hub', 'second')
    manager.sessions = [session('hub', 'current')]
    vi.mocked(rename).mockRejectedValueOnce(new Error('disk full'))
    manager.emit('event', {
      type: 'session.removed', computerId: 'hub', sessionId: 'second', replacedBy: 'current',
    })
    await store.flush()
    expect(store.get('hub', 'second').rootId).toBe(secondRoot.id)
    manager.emit('event', {
      type: 'session.removed', computerId: 'hub', sessionId: 'one', replacedBy: 'second',
    })
    expect((await get('hub', 'current')).json().binding.rootId).toBe(secondRoot.id)
    expect(store.get('hub', 'one').revision).toBe(0)
    expect(store.get('hub', 'second').revision).toBe(0)
  })

  it.each(['folder', 'unlink'])('does not overwrite an explicit recipient %s during reconciliation', async (choice) => {
    const { manager, put, root, secondRoot, get, store } = await fixture()
    manager.sessions.push(session('hub', 'current'))
    await put(root.id)
    const recipient = (await put(choice === 'folder' ? secondRoot.id : null, 0, 'hub', 'current')).json().binding
    manager.sessions = [session('hub', 'current', ['one'])]
    expect((await get('hub', 'current')).json().binding).toEqual(recipient)
    expect(store.get('hub', 'one').revision).toBe(0)
  })

  it('preserves a source after failed legacy-clear persistence and retries from its known mapping', async () => {
    const { app, manager, put, root, store, get, errors, directory } = await fixture()
    await put(root.id)
    manager.legacyClear = true
    const logged = vi.spyOn(app.log, 'error')
    // Clearing now carries several kinds of metadata at once, so the failure
    // has to name the Knowledge file rather than the next write to finish.
    const knowledgePath = path.join(directory, 'session-knowledge.json')
    vi.mocked(rename).mockImplementation(async (...args) => {
      if (String(args[1]) === knowledgePath) {
        vi.mocked(rename).mockImplementation(disk.rename)
        throw new Error('disk full')
      }
      return disk.rename(...args)
    })
    const response = await app.inject({
      method: 'POST', url: '/api/computers/hub/sessions/one/clear', headers: trusted,
    })
    expect(response.statusCode).toBe(200)
    expect(response.json().session.id).toBe('one-cleared')
    expect(manager.clearConversation).toHaveBeenCalledExactlyOnceWith('hub', 'one')
    expect(logged).toHaveBeenCalled()
    expect(errors).toEqual([expect.objectContaining({
      computerId: 'hub', sessionId: 'one-cleared',
      message: expect.stringMatching(/cleared.*Knowledge.*retry/i),
    })])
    expect(store.get('hub', 'one').rootId).toBe(root.id)
    expect((await get('hub', 'one-cleared')).json().binding.rootId).toBe(root.id)
    expect(store.get('hub', 'one').revision).toBe(0)
    expect(manager.clearConversation).toHaveBeenCalledOnce()
  })

  it('preserves clear mute handling even if carrying the Knowledge binding fails', async () => {
    const { app, runtime, manager, put, root } = await fixture()
    await put(root.id)
    manager.legacyClear = true
    vi.spyOn(runtime.pushService!, 'settings').mockReturnValue({ mutedSessions: ['hub:one'] })
    const setSessionMuted = vi.fn(async () => ({ mutedSessions: ['hub:one-cleared'] }))
    Object.assign(runtime.pushService!, { setSessionMuted })
    vi.mocked(rename).mockRejectedValueOnce(new Error('disk full'))
    const response = await app.inject({
      method: 'POST', url: '/api/computers/hub/sessions/one/clear', headers: trusted,
    })
    expect(response.statusCode).toBe(200)
    expect(response.json().session.id).toBe('one-cleared')
    expect(setSessionMuted).toHaveBeenCalledExactlyOnceWith('hub', 'one-cleared', true)
  })

  it('returns the replacement and reports a failed mute transfer without repeating clear', async () => {
    const { app, runtime, manager, put, root, get, errors } = await fixture()
    await put(root.id)
    manager.legacyClear = true
    vi.spyOn(runtime.pushService!, 'settings').mockReturnValue({ mutedSessions: ['hub:one'] })
    const setSessionMuted = vi.fn(async () => { throw new Error('Mute storage unavailable') })
    Object.assign(runtime.pushService!, { setSessionMuted })
    const logged = vi.spyOn(app.log, 'error')
    const response = await app.inject({
      method: 'POST', url: '/api/computers/hub/sessions/one/clear', headers: trusted,
    })
    expect(response.statusCode).toBe(200)
    expect(response.json().session.id).toBe('one-cleared')
    expect(manager.clearConversation).toHaveBeenCalledOnce()
    expect(setSessionMuted).toHaveBeenCalledExactlyOnceWith('hub', 'one-cleared', true)
    expect((await get('hub', 'one-cleared')).json().binding.rootId).toBe(root.id)
    expect(logged).toHaveBeenCalled()
    expect(errors).toEqual([expect.objectContaining({
      computerId: 'hub', sessionId: 'one-cleared',
      message: expect.stringMatching(/cleared.*notification.*again/i),
    })])
  })

  it('does not turn a primary clear failure into success or transfer its metadata', async () => {
    const { app, runtime, manager, put, root, store, errors } = await fixture()
    await put(root.id)
    vi.spyOn(runtime.pushService!, 'settings').mockReturnValue({ mutedSessions: ['hub:one'] })
    const setSessionMuted = vi.fn()
    Object.assign(runtime.pushService!, { setSessionMuted })
    manager.clearConversation.mockRejectedValueOnce(Object.assign(new Error('Clear refused'), { statusCode: 409 }))
    const response = await app.inject({
      method: 'POST', url: '/api/computers/hub/sessions/one/clear', headers: trusted,
    })
    expect(response.statusCode).toBe(409)
    expect(response.json()).toMatchObject({ error: 'Clear refused' })
    expect(response.json().session).toBeUndefined()
    expect(store.get('hub', 'one').rootId).toBe(root.id)
    expect(store.get('hub', 'one-cleared').revision).toBe(0)
    expect(setSessionMuted).not.toHaveBeenCalled()
    expect(errors).toEqual([])
  })

  it('cleans only the explicitly deleted session association', async () => {
    const { app, put, root, store, knowledge } = await fixture()
    await put(root.id)
    await put(root.id, 0, 'hub', 'two')
    const response = await app.inject({
      method: 'DELETE', url: '/api/computers/hub/sessions/one', headers: trusted,
    })
    expect(response.statusCode).toBe(204)
    expect(store.get('hub', 'one').revision).toBe(0)
    expect(store.get('hub', 'two').rootId).toBe(root.id)
    expect(knowledge.getRoot(root.id)).toEqual(root)
  })

  it.each([
    [false, false], [false, true], [true, false], [true, true],
  ])('retries Knowledge cleanup after owner deletion (retained: %s, restart: %s)', async (retained, restart) => {
    let context = await fixture()
    const { manager, directory, root } = context
    await context.put(root.id)
    if (retained) manager.retainForDeletion('hub', 'one')
    const closedAt = encodeURIComponent(session('hub', 'one').updatedAt)
    const url = `/api/computers/hub/sessions/one${retained ? `/closed?closedAt=${closedAt}` : ''}`
    vi.mocked(rename).mockRejectedValueOnce(new Error('metadata rename refused'))
    const failed = await context.app.inject({
      method: 'DELETE', url, headers: trusted,
    })
    expect(failed.statusCode).toBe(503)
    expect(manager.deleteSession).toHaveBeenCalledOnce()
    expect(manager.history.some((session) => session.computerId === 'hub' && session.id === 'one')).toBe(false)
    expect(context.store.get('hub', 'one').rootId).toBe(root.id)
    if (restart) {
      await context.app.close()
      fixtures.splice(fixtures.findIndex((entry) => entry.runtime === context.runtime), 1)
      context = await fixture({ directory, manager })
      expect(context.store.get('hub', 'one').rootId).toBe(root.id)
    }
    const retried = await context.app.inject({
      method: 'DELETE', url, headers: trusted,
    })
    expect(retried.statusCode).toBe(204)
    expect(manager.deleteSession).toHaveBeenCalledOnce()
    expect(context.store.get('hub', 'one').revision).toBe(0)
    const reloaded = new SessionKnowledgeStore(directory, context.knowledge)
    await reloaded.initialize()
    expect(reloaded.get('hub', 'one').revision).toBe(0)
  })

  it('does not remove an active session or its binding after the owner refuses', async () => {
    const { app, manager, put, root, store } = await fixture()
    await put(root.id)
    const response = await app.inject({
      method: 'DELETE', url: `/api/computers/hub/sessions/one/closed?closedAt=${encodeURIComponent(session('hub', 'one').updatedAt)}`, headers: trusted,
    })
    expect(response.statusCode).toBe(409)
    expect(manager.sessions).toContainEqual(expect.objectContaining({ id: 'one', computerId: 'hub' }))
    expect(store.get('hub', 'one').rootId).toBe(root.id)
  })

  it.each([false, true])('does not infer legacy delete completion from partial authority (active: %s)', async (active) => {
    const { app, manager, put, root, store } = await fixture()
    await put(root.id)
    manager.sessions = []
    manager.answeredComputerIds = active ? ['hub'] : []
    manager.historyAuthoritative = !active
    const response = await app.inject({
      method: 'DELETE', url: '/api/computers/hub/sessions/one', headers: trusted,
    })
    expect(response.statusCode).toBe(503)
    expect(manager.deleteSession).not.toHaveBeenCalled()
    expect(store.get('hub', 'one').rootId).toBe(root.id)
  })

  it.each([403, 500])('does not swallow an unrelated deletion failure with status %s', async (statusCode) => {
    const { app, manager, put, root, store } = await fixture()
    await put(root.id)
    manager.deleteSession.mockRejectedValueOnce(Object.assign(new Error('Deletion refused'), { statusCode }))
    const response = await app.inject({
      method: 'DELETE', url: '/api/computers/hub/sessions/one', headers: trusted,
    })
    expect(response.statusCode).toBe(statusCode)
    expect(store.get('hub', 'one').rootId).toBe(root.id)
  })

  it('cleans unpaired session owners but retains other sessions’ unavailable root snapshots', async () => {
    const { app, put, root, store, get, manager } = await fixture()
    manager.sessions.push(session('library', 'one'))
    await put(root.id)
    await put(root.id, 0, 'library', 'one')
    const response = await app.inject({
      method: 'DELETE', url: '/api/computers/library', headers: trusted,
    })
    expect(response.statusCode).toBe(204)
    expect(store.get('library', 'one').revision).toBe(0)
    expect((await get()).json().binding).toMatchObject({ rootId: root.id, root, available: false })
    expect((await get('library', 'one')).statusCode).toBe(404)
  })

  it('does not let an old unpair request erase a new pairing binding after catalog cleanup waits', async () => {
    const { app, manager, knowledge, root, secondRoot, put, get, store, directory } = await fixture()
    const owner = manager.computers.find((computer) => computer.id === 'worker')
    if (!owner) throw new Error('The fixture worker is missing')
    await knowledge.addRoot({
      computerId: owner.id, computerName: owner.name, name: 'Worker notes', path: '/worker/notes',
    })
    expect((await put(root.id, 0, 'worker', 'one')).statusCode).toBe(200)
    const cleanup = vi.spyOn(store, 'removeComputer')
    const originalRemoval = knowledge.removeRootsForComputer.bind(knowledge)
    const held = gate()
    vi.spyOn(knowledge, 'removeRootsForComputer').mockImplementationOnce(async (computerId) => {
      held.start()
      await held.wait
      return originalRemoval(computerId)
    })
    const removing = app.inject({
      method: 'DELETE', url: '/api/computers/worker', headers: trusted,
    }).then((response) => response)
    await held.started
    await vi.waitFor(() => expect(store.get('worker', 'one').revision).toBe(0))
    manager.computers.push(owner)
    manager.sessions.push(session('worker', 'one'))
    manager.rePair('worker')
    const created = await put(secondRoot.id, 0, 'worker', 'one')
    expect(created.statusCode).toBe(200)
    expect(created.json().binding).toMatchObject({ rootId: secondRoot.id, revision: 1 })
    held.finish()
    expect((await removing).statusCode).toBe(204)
    expect(cleanup).toHaveBeenCalledTimes(1)
    expect((await get('worker', 'one')).json().binding).toMatchObject({
      rootId: secondRoot.id, revision: 1, available: true,
    })
    const reloaded = new SessionKnowledgeStore(directory, knowledge)
    await reloaded.initialize()
    expect(reloaded.get('worker', 'one')).toMatchObject({
      rootId: secondRoot.id, revision: 1, available: true,
    })
  })

  it('does not resurrect an association when its session owner is unpaired during persistence', async () => {
    const { app, manager, put, root, store, updates } = await fixture()
    const held = holdWrite()
    const pending = put(root.id, 0, 'worker', 'one').then((response) => response)
    await held.started
    const removed = new Promise<void>((resolve) => {
      manager.once('event', (event) => {
        expect(event.type).toBe('computer.removed')
        resolve()
      })
    })
    const removing = app.inject({
      method: 'DELETE', url: '/api/computers/worker', headers: trusted,
    }).then((response) => response)
    await removed
    held.finish()
    expect((await pending).statusCode).toBe(404)
    expect((await removing).statusCode).toBe(204)
    expect(store.get('worker', 'one').revision).toBe(0)
    expect(updates).toEqual([])
  })

  it('settles overlapping unpair cleanups for the same computer independently', async () => {
    const { app } = await fixture()
    const [first, second] = await Promise.all([
      app.inject({ method: 'DELETE', url: '/api/computers/worker', headers: trusted }),
      app.inject({ method: 'DELETE', url: '/api/computers/worker', headers: trusted }),
    ])
    expect(first.statusCode).toBe(204)
    expect(second.statusCode).toBe(204)
  })
})
