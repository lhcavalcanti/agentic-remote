import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { SessionMetadata } from '@github/copilot-sdk'
import { AgentService } from './agent-service.js'
import type { CopilotClientLike, CopilotSessionLike } from './agent-service.js'
import { SessionStore } from './session-store.js'

// The log's first prompt, as the scan of its head finds it.
const logHead = vi.hoisted(() => ({
  scan: 'finds' as 'finds' | 'reads' | 'hangs' | 'fails' | 'none',
  started: false,
  aborted: false,
}))
vi.mock('./event-log.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./event-log.js')>()
  return {
    ...actual,
    findFirstSessionEvent: (...args: Parameters<typeof actual.findFirstSessionEvent>) => {
      logHead.started = true
      args[2]?.addEventListener('abort', () => { logHead.aborted = true })
      return logHead.scan === 'finds' ? Promise.resolve({ id: 'u1', type: 'user.message' })
        : logHead.scan === 'hangs' ? new Promise<never>((_resolve, reject) =>
          args[2]?.addEventListener('abort', () => reject(args[2]!.reason)))
        : logHead.scan === 'fails' ? Promise.reject(Object.assign(new Error('EIO'), { code: 'EIO' }))
        : logHead.scan === 'none' ? Promise.resolve(undefined)
        : actual.findFirstSessionEvent(...args)
    },
  }
})

type ForkRequest = { sessionId: string; toEventId?: string; name?: string }
type FixtureEvent = { id?: string; type: string; timestamp?: string; data?: unknown }

function forkSession(id: string, ask: (question: string) => Promise<{ answer: string }>) {
  return {
    sessionId: id,
    disconnect: vi.fn(async () => undefined),
    on: () => () => undefined,
    sendAndWait: async () => undefined,
    getEvents: async () => [],
    abort: async () => undefined,
    rpc: {
      ui: { ephemeralQuery: vi.fn(({ question }: { question: string }) => ask(question)) },
      mode: { set: vi.fn(async () => undefined) },
    },
  } as unknown as CopilotSessionLike & {
    disconnect: ReturnType<typeof vi.fn>
    rpc: { ui: { ephemeralQuery: ReturnType<typeof vi.fn> } }
  }
}

function fakeClient(options: { fork?: boolean } = {}) {
  let forks = 0
  const asked: string[] = []
  let answer: (question: string) => Promise<{ answer: string }> =
    async (question) => ({ answer: `Answer to ${question}` })
  const resumed: ReturnType<typeof forkSession>[] = []
  const client = {
    forkWith: undefined as undefined | ((request: ForkRequest) => Promise<{ sessionId: string }>),
    deleteWith: undefined as undefined | ((sessionId: string) => Promise<void>),
    disconnectWith: undefined as undefined | (() => Promise<void>),
    startWith: undefined as undefined | (() => Promise<void>),
    forkRequests: [] as ForkRequest[],
    deleted: [] as string[],
    listed: [] as SessionMetadata[],
    asked,
    resumed,
    answerWith(next: typeof answer) {
      answer = next
    },
    start: vi.fn(() => client.startWith ? client.startWith() : Promise.resolve()),
    stop: vi.fn(async () => []),
    createSession: vi.fn(async () => { throw new Error('No SDK sessions in this fixture') }),
    resumeSession: vi.fn(async (sessionId: string) => {
      const session = forkSession(sessionId, (question) => {
        asked.push(question)
        return answer(question)
      })
      if (client.disconnectWith) session.disconnect.mockImplementation(client.disconnectWith)
      resumed.push(session)
      return session
    }),
    listSessions: async () => client.listed,
    deleteSession: vi.fn(async (sessionId: string) => {
      if (client.deleteWith) return client.deleteWith(sessionId)
      client.deleted.push(sessionId)
    }),
    rpc: {
      commands: { list: async () => ({ commands: [] }) },
      models: { list: async () => ({ models: [] }) },
      ...(options.fork === false
        ? {}
        : {
            sessions: {
              fork: vi.fn(async (request: ForkRequest) => {
                client.forkRequests.push(request)
                if (client.forkWith) return client.forkWith(request)
                return { sessionId: `fork-${++forks}` }
              }),
            },
          }),
    },
  }
  return client
}

const services: AgentService[] = []
const directories: string[] = []

afterEach(async () => {
  logHead.scan = 'finds'
  logHead.started = false
  logHead.aborted = false
  vi.unstubAllEnvs()
  for (const service of services.splice(0)) await service.stop()
  for (const directory of directories.splice(0)) {
    await rm(directory, { recursive: true, force: true })
  }
})

async function fixture(
  events: FixtureEvent[] = [],
  clientOptions: { fork?: boolean } = {},
  forkEvents = new Map<string, FixtureEvent[]>(),
  backend: 'sdk' | 'terminal' = 'sdk',
) {
  const directory = await mkdtemp(path.join(tmpdir(), 'side-question-'))
  directories.push(directory)
  const store = new SessionStore(path.join(directory, 'state'))
  await store.initialize()
  await store.create(
    {
      id: 'source',
      cwd: directory,
      title: 'Source session',
      updatedAt: '2026-10-12T00:00:00.000Z',
      status: 'idle',
      isOpen: true,
      messages: [],
      runtime: { allowAllPermissions: false },
    },
    { managedOpen: true },
  )
  // The service's own runtime has no fork: side questions use their own.
  const main = fakeClient({ fork: false })
  const client = fakeClient(clientOptions)
  const factory = vi.fn(() => client as unknown as CopilotClientLike)
  const terminal = { has: async () => false, reopen: vi.fn(async () => undefined) }
  const service = new AgentService(
    store,
    main as unknown as CopilotClientLike,
    async () => [],
    async () => undefined,
    async (sessionId: string) =>
      (sessionId === 'source' ? [...events] : forkEvents.get(sessionId) || []) as never,
    undefined,
    terminal as never,
    undefined,
    undefined,
    factory,
  )
  services.push(service)
  await service.start()
  if (backend === 'terminal') await store.setBackend('source', 'terminal')
  return { client, main, factory, service, store, directory, terminal }
}

describe('AgentService managed forks', () => {
  const completed = [
    { id: 'start', type: 'session.start', data: {} },
    { id: 'u1', type: 'user.message', data: { content: 'First question' } },
    { id: 'e1', type: 'assistant.turn_end', data: {} },
  ]
  const unfinished = { id: 'u2', type: 'user.message', data: { content: 'Still running' } }

  it.each(['sdk', 'terminal'] as const)('resumes the retained fork on the %s backend without changing its parent', async (backend) => {
    const { client, main, service, store, directory, terminal } = await fixture(
      [...completed, unfinished], {}, new Map([['fork-1', completed]]), backend,
    )
    vi.spyOn(service, 'validateSessionDirectory').mockResolvedValue(directory)
    await store.update('source', (session) => {
      session.status = 'running'
      session.runtime = { model: 'gpt-5.4', reasoningEffort: 'high', allowAllPermissions: false }
    })
    const before = store.get('source')

    const child = await service.forkManagedSession('source', { workspace: 'same-folder' })

    expect(client.forkRequests).toEqual([{ sessionId: 'source', toEventId: 'u2', name: 'Source session (fork)' }])
    expect(child).toMatchObject({
      id: 'fork-1', title: 'Source session (fork)', status: 'idle', isOpen: true, cwd: directory,
      forkedFrom: { sessionId: 'source', title: 'Source session', forkedAt: expect.any(String) },
      runtime: { allowAllPermissions: false, model: 'gpt-5.4', reasoningEffort: 'high' },
    })
    expect(store.get('source')).toEqual(before)
    expect(store.get('fork-1')?.forkedFrom).toEqual(child.forkedFrom)
    expect(store.backend('fork-1')).toBe(backend)
    expect(client.deleted).toEqual([])
    expect(client.asked).toEqual([])
    expect(child.messages.filter(({ role }) => role === 'user').map(({ content }) => content)).toEqual(['First question'])
    if (backend === 'sdk') {
      expect(main.resumeSession).toHaveBeenCalledWith('fork-1', expect.objectContaining({
        continuePendingWork: false, workingDirectory: directory, model: 'gpt-5.4', reasoningEffort: 'high',
      }))
      expect(terminal.reopen).not.toHaveBeenCalled()
    } else {
      expect(terminal.reopen).toHaveBeenCalledWith(
        'fork-1', directory, 'Source session (fork)', false, expect.objectContaining({ model: 'gpt-5.4' }),
      )
      expect(main.resumeSession).not.toHaveBeenCalled()
    }
  })

  it('leaves a runtime change waiting on its parent out of the fork', async () => {
    const { service, store, directory } = await fixture(completed, {}, new Map([['fork-1', completed]]))
    vi.spyOn(service, 'validateSessionDirectory').mockResolvedValue(directory)
    const pendingRuntime = {
      model: 'gpt-5.4', contextTier: 'default' as const, mode: 'interactive' as const,
      requestedAt: '2026-12-24T00:00:00.000Z',
    }
    await store.update('source', (session) => {
      session.status = 'running'
      session.pendingRuntime = pendingRuntime
    })

    const child = await service.forkManagedSession('source', { workspace: 'same-folder' })

    expect(child).not.toHaveProperty('pendingRuntime')
    expect(store.get('fork-1')).not.toHaveProperty('pendingRuntime')
    expect(store.get('source')?.pendingRuntime).toEqual(pendingRuntime)
  })

  function offerModels(main: ReturnType<typeof fakeClient>, longContext: boolean) {
    main.rpc.models.list = async () => ({
      models: [{
        id: 'gpt-5.4', name: 'GPT-5.4', supportedReasoningEfforts: ['high'],
        capabilities: { limits: { max_prompt_tokens: 1_000_000 } },
        billing: { tokenPrices: { maxPromptTokens: 200_000, ...(longContext ? { longContext: { maxPromptTokens: 1_000_000 } } : {}) } },
      }],
    }) as never
  }

  it('advertises a fork context size', async () => {
    const { service } = await fixture()
    expect(service.providers()[0]).toMatchObject({ supportsForkContextTier: true })
  })

  it.each(['sdk', 'terminal'] as const)('starts a %s fork with the requested context size', async (backend) => {
    const { main, service, store, directory, terminal } = await fixture(completed, {}, new Map([['fork-1', completed]]), backend)
    vi.spyOn(service, 'validateSessionDirectory').mockResolvedValue(directory)
    offerModels(main, true)
    await store.update('source', (session) => {
      session.runtime = { model: 'gpt-5.4', reasoningEffort: 'high', contextTier: 'default', allowAllPermissions: false }
    })

    const child = await service.forkManagedSession('source', { workspace: 'same-folder', contextTier: 'long_context' })

    expect(child.runtime).toMatchObject({ model: 'gpt-5.4', reasoningEffort: 'high', contextTier: 'long_context' })
    if (backend === 'sdk') {
      expect(main.resumeSession).toHaveBeenCalledWith('fork-1', expect.objectContaining({
        model: 'gpt-5.4', reasoningEffort: 'high', contextTier: 'long_context',
      }))
    } else {
      expect(terminal.reopen).toHaveBeenCalledWith('fork-1', directory, 'Source session (fork)', false,
        expect.objectContaining({ model: 'gpt-5.4', contextTier: 'long_context' }))
    }
    expect(store.get('source')?.runtime?.contextTier).toBe('default')
  })

  it('refuses a context size the model does not offer before copying anything', async () => {
    const { client, main, service, store, directory } = await fixture(completed, {}, new Map([['fork-1', completed]]))
    vi.spyOn(service, 'validateSessionDirectory').mockResolvedValue(directory)
    offerModels(main, false)
    await store.update('source', (session) => {
      session.runtime = { model: 'gpt-5.4', allowAllPermissions: false }
    })

    const refused = service.forkManagedSession('source', { workspace: 'same-folder', contextTier: 'long_context' })

    await expect(refused).rejects.toMatchObject({
      statusCode: 400, message: 'GPT-5.4 does not offer the long context size. Choose 200k tokens or another model.',
    })
    expect(client.forkRequests).toEqual([])
    expect(main.resumeSession).not.toHaveBeenCalled()
  })

  it('names the one size it offers by its limit when it reports that limit for the size it lacks too', async () => {
    const { main, service, store, directory } = await fixture(completed, {}, new Map([['fork-1', completed]]))
    vi.spyOn(service, 'validateSessionDirectory').mockResolvedValue(directory)
    main.rpc.models.list = async () => ({
      models: [{
        id: 'gpt-5.4', name: 'GPT-5.4', supportedReasoningEfforts: ['high'],
        capabilities: { limits: { max_prompt_tokens: 1_000_000 } },
      }],
    }) as never
    await store.update('source', (session) => {
      session.runtime = { model: 'gpt-5.4', allowAllPermissions: false }
    })

    await expect(service.forkManagedSession('source', { workspace: 'same-folder', contextTier: 'long_context' }))
      .rejects.toMatchObject({
        statusCode: 400,
        message: 'GPT-5.4 does not offer the long context size. Choose 1.0m tokens or another model.',
      })
  })

  it('leaves the effort to Copilot when only the context size is chosen and the parent has none', async () => {
    const { main, service, store, directory } = await fixture(completed, {}, new Map([['fork-1', completed]]))
    vi.spyOn(service, 'validateSessionDirectory').mockResolvedValue(directory)
    offerModels(main, true)
    await store.update('source', (session) => {
      session.runtime = { model: 'gpt-5.4', allowAllPermissions: false }
    })

    const child = await service.forkManagedSession('source', { workspace: 'same-folder', contextTier: 'long_context' })

    expect(child.runtime?.reasoningEffort).toBeUndefined()
    expect(main.resumeSession).toHaveBeenCalledWith('fork-1', expect.objectContaining({ model: 'gpt-5.4', contextTier: 'long_context' }))
    expect((vi.mocked(main.resumeSession).mock.calls[0] as unknown[])[1]).not.toHaveProperty('reasoningEffort')
  })

  it('chooses only a context size for a parent whose recorded effort its model no longer offers', async () => {
    const { main, service, store, directory } = await fixture(completed, {}, new Map([['fork-1', completed]]))
    vi.spyOn(service, 'validateSessionDirectory').mockResolvedValue(directory)
    offerModels(main, true)
    await store.update('source', (session) => {
      session.runtime = { model: 'gpt-5.4', reasoningEffort: 'xhigh', contextTier: 'default', allowAllPermissions: false }
    })

    const child = await service.forkManagedSession('source', { workspace: 'same-folder', contextTier: 'long_context' })

    expect(child.runtime).toMatchObject({ model: 'gpt-5.4', contextTier: 'long_context' })
    expect(child.runtime?.reasoningEffort).toBeUndefined()
    expect((vi.mocked(main.resumeSession).mock.calls[0] as unknown[])[1]).not.toHaveProperty('reasoningEffort')
  })

  it.each([
    ['alone', {}],
    ['with a context size', { contextTier: 'long_context' as const }],
  ])('still refuses a parent’s effort its model no longer offers when the request names that model %s', async (_case, size) => {
    const { client, main, service, store, directory } = await fixture(completed, {}, new Map([['fork-1', completed]]))
    vi.spyOn(service, 'validateSessionDirectory').mockResolvedValue(directory)
    offerModels(main, true)
    await store.update('source', (session) => {
      session.runtime = { model: 'gpt-5.4', reasoningEffort: 'xhigh', allowAllPermissions: false }
    })

    await expect(service.forkManagedSession('source', { workspace: 'same-folder', model: 'gpt-5.4', ...size }))
      .rejects.toMatchObject({ statusCode: 400 })
    expect(client.forkRequests).toEqual([])
  })

  it('still refuses an effort the model does not offer when one is chosen with a context size', async () => {
    const { client, main, service, store, directory } = await fixture(completed, {}, new Map([['fork-1', completed]]))
    vi.spyOn(service, 'validateSessionDirectory').mockResolvedValue(directory)
    offerModels(main, true)
    await store.update('source', (session) => {
      session.runtime = { model: 'gpt-5.4', reasoningEffort: 'high', allowAllPermissions: false }
    })

    await expect(service.forkManagedSession('source', {
      workspace: 'same-folder', reasoningEffort: 'xhigh', contextTier: 'long_context',
    })).rejects.toMatchObject({ statusCode: 400 })
    expect(client.forkRequests).toEqual([])
  })

  it('reads the model catalog once to check a chosen context size', async () => {
    const { main, service, store, directory } = await fixture(completed, {}, new Map([['fork-1', completed]]))
    vi.spyOn(service, 'validateSessionDirectory').mockResolvedValue(directory)
    offerModels(main, true)
    const catalog = vi.spyOn(main.rpc.models, 'list')
    await store.update('source', (session) => {
      session.runtime = { model: 'gpt-5.4', reasoningEffort: 'high', allowAllPermissions: false }
    })

    await service.forkManagedSession('source', { workspace: 'same-folder', contextTier: 'long_context' })

    expect(catalog).toHaveBeenCalledOnce()
  })

  it('trims a new unfinished turn from the copy and retires only the provisional identity', async () => {
    const { client, service, store, directory } = await fixture(completed, {}, new Map([
      ['fork-1', [...completed, unfinished]], ['fork-2', completed],
    ]))
    vi.spyOn(service, 'validateSessionDirectory').mockResolvedValue(directory)
    const child = await service.forkManagedSession('source', { workspace: 'same-folder', title: 'Fresh direction' })
    expect(client.forkRequests).toEqual([
      { sessionId: 'source', name: 'Fresh direction' },
      { sessionId: 'fork-1', toEventId: 'u2', name: 'Fresh direction' },
    ])
    expect(child.id).toBe('fork-2')
    expect(client.deleted).toEqual(['fork-1'])
    expect(store.get('fork-1')).toBeUndefined()
  })

  it('never deletes or resumes the parent if Copilot returns its identity as the fork', async () => {
    const { client, main, service, store, directory } = await fixture(completed)
    vi.spyOn(service, 'validateSessionDirectory').mockResolvedValue(directory)
    client.forkWith = async () => ({ sessionId: 'source' })
    await expect(service.forkManagedSession('source', { workspace: 'same-folder' })).rejects.toThrow()
    expect(client.deleted).toEqual([])
    expect(main.resumeSession).not.toHaveBeenCalled()
    expect(store.get('source')).toMatchObject({ title: 'Source session', isOpen: true })
  })

  it('does not adopt the parent folder or allow-all setting from copied metadata', async () => {
    const { service, store, directory } = await fixture(completed, {}, new Map([['fork-1', completed]]))
    vi.spyOn(service, 'validateSessionDirectory').mockResolvedValue(directory)
    const child = await service.forkManagedSession('source', { workspace: 'same-folder' })
    await store.replaceTranscript(child.id, child.messages, 'idle', undefined, { allowAllPermissions: true }, '/old-parent-folder')
    await store.syncWorkspaceMetadata(child.id, { cwd: '/old-parent-folder' })
    expect(store.get(child.id)).toMatchObject({ cwd: directory, runtime: { allowAllPermissions: false } })
  })

  it.each(['sdk', 'terminal'] as const)('replays copied messages, but applies only live %s runtime metadata', async (backend) => {
    const inherited = [...completed, {
      id: 'parent-model', type: 'session.model_change',
      data: { newModel: 'historical-model', reasoningEffort: 'low' },
    }]
    const copies = new Map<string, FixtureEvent[]>([['fork-1', inherited]])
    const { service, store, directory } = await fixture(inherited, {}, copies, backend)
    vi.spyOn(service, 'validateSessionDirectory').mockResolvedValue(directory)
    await store.update('source', (session) => {
      session.runtime = { model: 'current-model', reasoningEffort: 'high' }
    })
    const child = await service.forkManagedSession('source', { workspace: 'same-folder' })
    copies.set(child.id, [...inherited, {
      id: 'new-cwd', type: 'session.context_changed', data: { cwd: `${directory}/notes` },
    }])
    await service['takeInTranscript'](child.id, store.observeTranscript(child.id), 'fork-log-1', {})
    expect(store.get(child.id)).toMatchObject({
      cwd: `${directory}/notes`, runtime: { model: 'current-model', reasoningEffort: 'high', allowAllPermissions: false },
      messages: expect.arrayContaining([expect.objectContaining({ content: 'First question' })]),
    })
  })

  it.each(['sdk', 'terminal'] as const)('estimates copied context until the %s fork reports its own usage', async (backend) => {
    const inherited = [...completed, {
      id: 'parent-usage', type: 'session.usage_info', data: { currentTokens: 900, tokenLimit: 1000 },
    }].map((event, index) => ({ ...event, timestamp: `2026-10-12T00:00:0${index}.000Z` }))
    const copies = new Map<string, FixtureEvent[]>([['fork-1', inherited]])
    const { service, store, directory } = await fixture(inherited, {}, copies, backend)
    vi.spyOn(service, 'validateSessionDirectory').mockResolvedValue(directory)
    const child = await service.forkManagedSession('source', { workspace: 'same-folder' })
    const live = [...inherited, {
      id: 'child-prompt', type: 'user.message', timestamp: '2026-10-12T00:00:04.000Z', data: { content: 'Next step!' },
    }]
    copies.set(child.id, live)
    await service['takeInTranscript'](child.id, store.observeTranscript(child.id), 'fork-log-1', {})
    expect(store.get(child.id)?.runtime).toMatchObject({ contextTokens: 6, contextEstimated: true })
    expect(store.get(child.id)?.runtime?.contextTokenLimit).toBeUndefined()
    expect(child.runtime).toMatchObject({ contextTokens: 4, contextEstimated: true })

    copies.set(child.id, [...live, {
      id: 'child-usage', type: 'session.usage_info', timestamp: '2026-10-12T00:00:05.000Z',
      data: { currentTokens: 25, tokenLimit: 200 },
    }])
    await service['takeInTranscript'](child.id, store.observeTranscript(child.id), 'fork-log-2', {})
    expect(store.get(child.id)?.runtime).toMatchObject({ contextTokens: 25, contextTokenLimit: 200, contextEstimated: false })
  })

  it('does not recover a copied ask-user request after a fork refresh', async () => {
    const inherited = [...completed, {
      id: 'parent-question', type: 'tool.execution_start',
      data: {
        toolCallId: 'parent-call', toolName: 'ask_user', arguments: { question: 'A question for the parent' },
      },
    }].map((event, index) => ({ timestamp: `2026-10-12T00:00:0${index}.000Z`, ...event }))
    const { service, store, directory } = await fixture(inherited, {}, new Map([['fork-1', inherited]]))
    vi.spyOn(service, 'validateSessionDirectory').mockResolvedValue(directory)
    const child = await service.forkManagedSession('source', { workspace: 'same-folder' })
    await service['takeInTranscript'](child.id, store.observeTranscript(child.id), 'fork-log-1', {})
    await service['recoverHiddenUserInput'](child.id)
    expect(store.get(child.id)?.pendingUserInput).toBeUndefined()
    expect(store.get(child.id)?.status).toBe('idle')
  })
})

describe('AgentService side questions', () => {
  it('advertises side questions for Copilot', async () => {
    const { service } = await fixture()
    expect(service.providers()[0]).toMatchObject({ id: 'copilot', supportsSideQuestions: true })
  })

  it('answers from a fork of the whole history and deletes the fork', async () => {
    const { client, service } = await fixture([
      { id: 'u1', type: 'user.message' },
      { id: 'e1', type: 'assistant.turn_end' },
    ])

    await expect(service.askSession('source', '  What did we decide?  '))
      .resolves.toEqual({ answer: 'Answer to What did we decide?' })

    expect(client.forkRequests).toEqual([{ sessionId: 'source' }])
    expect(client.resumeSession).toHaveBeenCalledWith('fork-1', expect.objectContaining({ streaming: false }))
    expect(client.asked).toEqual(['What did we decide?'])
    expect(client.resumed[0].disconnect).toHaveBeenCalledOnce()
    expect(client.deleted).toEqual(['fork-1'])
    expect(service.listSessions().map((session) => session.id)).toEqual(['source'])
  })

  it('asks a follow-up with the earlier side answers', async () => {
    const { client, service } = await fixture()

    await service.askSession('source', 'And the second?', [
      { question: 'Which options?', answer: 'SQLite and Postgres.' },
    ])

    expect(client.asked).toEqual([[
      'Earlier side questions about this conversation, with your answers:',
      'Question: Which options?\nAnswer: SQLite and Postgres.',
      'Follow-up question: And the second?',
    ].join('\n\n')])
  })

  it('leaves a turn that is still running out of the fork', async () => {
    const { client, service } = await fixture([
      { id: 'u1', type: 'user.message' },
      { id: 'e1', type: 'assistant.turn_end' },
      { id: 'u2', type: 'user.message' },
      { id: 't2', type: 'assistant.turn_start' },
    ])

    await service.askSession('source', 'Status?')

    expect(client.forkRequests).toEqual([{ sessionId: 'source', toEventId: 'u2' }])
  })

  it('deletes the fork when the question fails', async () => {
    const { client, service } = await fixture()
    client.answerWith(async () => { throw new Error('Model unavailable') })

    await expect(service.askSession('source', 'Why?')).rejects.toThrow('Model unavailable')

    expect(client.resumed[0].disconnect).toHaveBeenCalledOnce()
    expect(client.deleted).toEqual(['fork-1'])
  })

  describe('when the conversation is too long for the query', () => {
    const tooLong = () => Object.assign(new Error('Request body too large'), { code: 413 })
    const long = (size = 200_000) => [
      { id: 's1', type: 'session.start', data: {} },
      { id: 'u1', type: 'user.message', data: { content: `Old prompt ${'a'.repeat(size)}` } },
      { id: 'm1', type: 'assistant.message', data: { content: 'Old reply' } },
      { id: 'e1', type: 'assistant.turn_end', data: {} },
      { id: 'u2', type: 'user.message', data: { content: `New prompt ${'b'.repeat(size)}` } },
      { id: 'm2', type: 'assistant.message', data: { content: 'New reply' } },
      { id: 'e2', type: 'assistant.turn_end', data: {} },
    ]
    const rejectFirst = (client: ReturnType<typeof fakeClient>) => {
      let calls = 0
      client.answerWith(async (question) => {
        calls += 1
        if (calls === 1) throw tooLong()
        return { answer: `From the record (${question.length})` }
      })
    }

    it('asks once more over a written record of the latest messages', async () => {
      const { client, service } = await fixture(long())
      rejectFirst(client)
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)

      await expect(service.askSession('source', 'What changed?', [{ question: 'Before?', answer: 'Yes.' }]))
        .resolves.toEqual({ answer: expect.stringMatching(/^From the record/), contextTrimmed: true })

      expect(client.forkRequests).toEqual([{ sessionId: 'source' }, { sessionId: 'source', toEventId: 'u1' }])
      expect(client.asked).toHaveLength(2)
      const record = client.asked[1]
      expect(record.startsWith('This is the recent part of a longer conversation')).toBe(true)
      expect(record.length).toBeLessThan(310_000)
      expect(record).toContain('New reply')
      // The old prompt is where the budget runs out: its start is cut.
      expect(record).toContain('[…]aaaa')
      expect(record).not.toContain('Old prompt')
      expect(record.endsWith('Follow-up question: What changed?')).toBe(true)
      expect(client.resumed.map((session) => session.disconnect.mock.calls.length)).toEqual([1, 1])
      expect(client.deleted).toEqual(['fork-1', 'fork-2'])
      expect(service.listSessions().map((session) => session.id)).toEqual(['source'])
      expect(warn).toHaveBeenCalledOnce()
      expect(String(warn.mock.calls[0])).not.toMatch(/prompt|reply|What changed/)
      warn.mockRestore()
    })

    it('fits the record to three quarters of the model context window', async () => {
      const { client, service, store } = await fixture(long(60_000))
      await store.update('source', (session) => {
        session.runtime = { ...session.runtime, contextTokenLimit: 40_000 }
      })
      rejectFirst(client)
      vi.spyOn(console, 'warn').mockImplementation(() => undefined)

      await expect(service.askSession('source', 'Why?')).resolves.toMatchObject({ contextTrimmed: true })

      expect(client.asked[1].length).toBeLessThan(30_000 + 500)
      vi.mocked(console.warn).mockRestore()
    })

    it('sizes the conversation as it is once refused, not as it was before the fork', async () => {
      const events = long(10)
      const { client, service } = await fixture(events)
      let forks = 0
      client.forkWith = async () => {
        // A long turn finishes between reading the history and copying it.
        if (!forks) {
          events.push(
            { id: 'u3', type: 'user.message', data: { content: `Late prompt ${'c'.repeat(400_000)}` } },
            { id: 'm3', type: 'assistant.message', data: { content: 'Late reply' } },
            { id: 'e3', type: 'assistant.turn_end', data: {} },
          )
        }
        return { sessionId: `fork-${++forks}` }
      }
      rejectFirst(client)
      vi.spyOn(console, 'warn').mockImplementation(() => undefined)

      await expect(service.askSession('source', 'Why?')).resolves.toMatchObject({ contextTrimmed: true })

      expect(client.asked[1]).toContain('Late reply')
      expect(client.deleted).toEqual(['fork-1', 'fork-2'])
      vi.mocked(console.warn).mockRestore()
    })

    it('keeps the error of a short conversation, asked once', async () => {
      const { client, service } = await fixture([
        { id: 'u1', type: 'user.message', data: { content: 'Short' } },
        { id: 'e1', type: 'assistant.turn_end', data: {} },
      ])
      client.answerWith(async () => { throw tooLong() })

      await expect(service.askSession('source', 'Why?')).rejects.toThrow('Request body too large')
      expect(client.asked).toHaveLength(1)
      expect(client.deleted).toEqual(['fork-1'])
    })

    it('does not ask again after its own timeout', async () => {
      const { client, service } = await fixture(long())
      ;(service as unknown as { sideQuestionTimeoutMs: number }).sideQuestionTimeoutMs = 20
      client.answerWith(() => new Promise(() => {}))

      await expect(service.askSession('source', 'Still there?')).rejects.toMatchObject({ statusCode: 504 })
      expect(client.asked).toHaveLength(1)
      expect(client.forkRequests).toHaveLength(1)
    })

    it('returns the second error when the record is refused too, and deletes both forks', async () => {
      const { client, service } = await fixture(long())
      let calls = 0
      client.answerWith(async () => {
        calls += 1
        throw calls === 1 ? tooLong() : new Error('Model unavailable')
      })
      vi.spyOn(console, 'warn').mockImplementation(() => undefined)

      await expect(service.askSession('source', 'Why?')).rejects.toThrow('Model unavailable')
      expect(client.asked).toHaveLength(2)
      expect(client.deleted).toEqual(['fork-1', 'fork-2'])
      vi.mocked(console.warn).mockRestore()
    })

    it('does not ask again once the service stops or the deadline passes during cleanup', async () => {
      const stopping = await fixture(long())
      rejectFirst(stopping.client)
      stopping.client.deleteWith = async (forkId) => {
        stopping.client.deleted.push(forkId)
        ;(stopping.service as unknown as { stopped: boolean }).stopped = true
      }
      await expect(stopping.service.askSession('source', 'Why?')).rejects.toThrow('Request body too large')
      expect(stopping.client.forkRequests).toHaveLength(1)
      ;(stopping.service as unknown as { stopped: boolean }).stopped = false

      const late = await fixture(long())
      ;(late.service as unknown as { sideQuestionTimeoutMs: number }).sideQuestionTimeoutMs = 200
      rejectFirst(late.client)
      late.client.deleteWith = async (forkId) => {
        await new Promise((resolve) => setTimeout(resolve, 300))
        late.client.deleted.push(forkId)
      }
      await expect(late.service.askSession('source', 'Why?')).rejects.toThrow('Request body too large')
      expect(late.client.forkRequests).toHaveLength(1)
    })

    it('keeps the error when tool output leaves no prompt or reply to record', async () => {
      const { client, service, directory } = await fixture([
        { id: 't1', type: 'tool.execution_complete', data: { result: { content: 'o'.repeat(400_000) } } },
        { id: 'e1', type: 'assistant.turn_end', data: {} },
      ])
      // The prompts are in the log, before the window that was read.
      vi.stubEnv('COPILOT_HOME', directory)
      await mkdir(path.join(directory, 'session-state', 'source'), { recursive: true })
      await writeFile(path.join(directory, 'session-state', 'source', 'events.jsonl'), [
        { id: 's1', type: 'session.start', data: {} },
        { id: 'u1', type: 'user.message', data: { content: 'Long ago' } },
      ].map((event) => `${JSON.stringify(event)}\n`).join(''))
      rejectFirst(client)

      await expect(service.askSession('source', 'Why?')).rejects.toThrow('Request body too large')
      expect(client.asked).toHaveLength(1)
    })

    it.each([
      ['runs out of time', 'hangs'],
      ['fails', 'fails'],
      ['finds no prompt', 'none'],
    ] as const)('keeps the refusal when the scan for the first prompt %s', async (_, scan) => {
      const { client, service } = await fixture(long())
      ;(service as unknown as { sideQuestionTimeoutMs: number }).sideQuestionTimeoutMs = 200
      rejectFirst(client)
      logHead.scan = scan
      await expect(service.askSession('source', 'Why?')).rejects.toThrow('Request body too large')
      expect(client.asked).toHaveLength(1)
      expect(client.forkRequests).toHaveLength(1)
      // The scan stops reading once the question is over.
      expect(logHead.aborted).toBe(true)
    })

    it('starts no scan when the service stops while the history is read again', async () => {
      const { client, service } = await fixture(long())
      rejectFirst(client)
      const internals = service as unknown as {
        stopped: boolean
        sessionEventReader: (id: string) => Promise<unknown>
      }
      const read = internals.sessionEventReader
      let reads = 0
      internals.sessionEventReader = async (id) => {
        if (id === 'source' && (reads += 1) === 2) internals.stopped = true
        return read(id)
      }

      await expect(service.askSession('source', 'Why?')).rejects.toThrow('Request body too large')

      expect(reads).toBe(2)
      expect(logHead.started).toBe(false)
      expect(client.asked).toHaveLength(1)
      internals.stopped = false
    })

    it('stops the scan for the first prompt when the service stops, keeping the refusal', async () => {
      const { client, service } = await fixture(long())
      rejectFirst(client)
      logHead.scan = 'hangs'
      const asking = service.askSession('source', 'Why?')
      await vi.waitFor(() => expect(logHead.started).toBe(true))
      const stopping = service.stop()
      await expect(asking).rejects.toThrow('Request body too large')
      await stopping
      expect(logHead.aborted).toBe(true)
      expect(client.asked).toHaveLength(1)
      expect(client.forkRequests).toHaveLength(1)
    })

    it.each([
      ['the second fork is made', 'fork'],
      ['the second fork is resumed', 'resume'],
    ] as const)('does not ask again when shutdown begins while %s', async (_, step) => {
      const { client, service } = await fixture(long())
      rejectFirst(client)
      const stop = () => { (service as unknown as { stopped: boolean }).stopped = true }
      if (step === 'fork') {
        client.forkWith = async (request) => {
          if (request.toEventId === 'u1') stop()
          return { sessionId: `fork-${client.forkRequests.length}` }
        }
      } else {
        const resume = client.resumeSession.getMockImplementation()!
        client.resumeSession.mockImplementation(async (sessionId: string) => {
          if (sessionId === 'fork-2') stop()
          return resume(sessionId)
        })
      }
      vi.spyOn(console, 'warn').mockImplementation(() => undefined)

      await expect(service.askSession('source', 'Why?')).rejects.toThrow('Request body too large')
      expect(client.asked).toHaveLength(1)
      expect(client.forkRequests).toHaveLength(2)
      expect(client.deleted).toEqual(['fork-1', 'fork-2'])
      ;(service as unknown as { stopped: boolean }).stopped = false
      vi.mocked(console.warn).mockRestore()
    })

    it.each([
      ['the second fork', 'fork'],
      ['resuming the second fork', 'resume'],
    ] as const)('keeps the refusal when %s runs out of time, and deletes both forks', async (_, step) => {
      const { client, service } = await fixture(long())
      ;(service as unknown as { sideQuestionTimeoutMs: number }).sideQuestionTimeoutMs = 1_000
      rejectFirst(client)
      if (step === 'fork') {
        // The fork lands after the deadline and is deleted then.
        client.forkWith = async (request) => {
          const sessionId = `fork-${client.forkRequests.length}`
          if (request.toEventId === 'u1') await new Promise((resolve) => setTimeout(resolve, 1_300))
          return { sessionId }
        }
      } else {
        const resume = client.resumeSession.getMockImplementation()!
        client.resumeSession.mockImplementation((sessionId: string) =>
          sessionId === 'fork-2' ? new Promise(() => {}) : resume(sessionId))
      }
      vi.spyOn(console, 'warn').mockImplementation(() => undefined)

      await expect(service.askSession('source', 'Why?')).rejects.toThrow('Request body too large')
      expect(client.asked).toHaveLength(1)
      expect(client.forkRequests).toHaveLength(2)
      await vi.waitFor(() => expect(client.deleted).toEqual(['fork-1', 'fork-2']), { timeout: 2_000 })
      vi.mocked(console.warn).mockRestore()
    })

    it('returns the timeout of a second query that was sent', async () => {
      const { client, service } = await fixture(long())
      ;(service as unknown as { sideQuestionTimeoutMs: number }).sideQuestionTimeoutMs = 1_000
      let calls = 0
      client.answerWith(async () => {
        calls += 1
        if (calls === 1) throw tooLong()
        return new Promise(() => {})
      })
      vi.spyOn(console, 'warn').mockImplementation(() => undefined)

      await expect(service.askSession('source', 'Why?')).rejects.toMatchObject({ statusCode: 504 })
      expect(client.asked).toHaveLength(2)
      expect(client.deleted).toEqual(['fork-1', 'fork-2'])
      vi.mocked(console.warn).mockRestore()
    })

    it('does not ask again when forking fails', async () => {
      const { client, service } = await fixture(long())
      client.forkWith = async () => { throw tooLong() }

      await expect(service.askSession('source', 'Why?')).rejects.toThrow('Request body too large')
      expect(client.forkRequests).toHaveLength(1)
    })
  })

  it('abandons a question that is not answered in time', async () => {
    const { client, service } = await fixture()
    ;(service as unknown as { sideQuestionTimeoutMs: number }).sideQuestionTimeoutMs = 20
    client.answerWith(() => new Promise(() => {}))

    await expect(service.askSession('source', 'Still there?')).rejects.toMatchObject({
      statusCode: 504,
    })
    expect(client.deleted).toEqual(['fork-1'])
  })

  it('keeps a fork listed during the question out of the session list', async () => {
    const { client, main, service, directory } = await fixture()
    let release!: (value: { answer: string }) => void
    client.answerWith(() => new Promise((resolve) => { release = resolve }))
    const asking = service.askSession('source', 'Anything?')
    await vi.waitFor(() => expect(client.asked).toEqual(['Anything?']))
    main.listed = [{
      sessionId: 'fork-1',
      startTime: new Date(),
      modifiedTime: new Date(),
      summary: 'Forked conversation',
      isRemote: false,
      context: { workingDirectory: directory },
    } as SessionMetadata]
    const discovery = service.refreshDiscovery()

    release({ answer: 'Nothing new.' })
    await expect(asking).resolves.toEqual({ answer: 'Nothing new.' })
    await discovery
    await service.refreshDiscovery()

    expect(service.listSessions().map((session) => session.id)).toEqual(['source'])
    expect(service.listHistory().map((session) => session.id)).not.toContain('fork-1')
  })

  it('forks through its own runtime, started once and stopped when idle', async () => {
    const { client, main, factory, service } = await fixture()
    ;(service as unknown as { sideQuestionIdleMs: number }).sideQuestionIdleMs = 30

    await service.askSession('source', 'First?')
    await service.askSession('source', 'Second?')

    expect(factory).toHaveBeenCalledOnce()
    expect(client.start).toHaveBeenCalledOnce()
    expect(main.resumeSession).not.toHaveBeenCalled()
    expect(main.deleteSession).not.toHaveBeenCalled()
    expect(client.deleted).toEqual(['fork-1', 'fork-2'])
    await vi.waitFor(() => expect(client.stop).toHaveBeenCalledOnce())

    await service.askSession('source', 'Third?')
    expect(factory).toHaveBeenCalledTimes(2)
  })

  it('finishes a question in flight and stops its runtime when the service stops', async () => {
    const { client, service } = await fixture()
    let release!: (value: { answer: string }) => void
    client.answerWith(() => new Promise((resolve) => { release = resolve }))
    const asking = service.askSession('source', 'Before shutdown?')
    await vi.waitFor(() => expect(client.asked).toEqual(['Before shutdown?']))

    const stopping = service.stop()
    expect(client.stop).not.toHaveBeenCalled()
    release({ answer: 'Done.' })
    await expect(asking).resolves.toEqual({ answer: 'Done.' })
    await stopping

    expect(client.deleted).toEqual(['fork-1'])
    expect(client.stop).toHaveBeenCalledOnce()
    await expect(service.askSession('source', 'After?')).rejects.toMatchObject({ statusCode: 503 })
  })

  it('forks again before a turn that started after the history was read', async () => {
    const { client, service } = await fixture(
      [{ id: 'u1', type: 'user.message' }, { id: 'e1', type: 'assistant.turn_end' }],
      {},
      new Map([['fork-1', [
        { id: 'f-u1', type: 'user.message' },
        { id: 'f-e1', type: 'assistant.turn_end' },
        { id: 'f-u2', type: 'user.message' },
      ]]]),
    )

    await expect(service.askSession('source', 'Still right?')).resolves.toEqual({ answer: 'Answer to Still right?' })

    expect(client.forkRequests).toEqual([
      { sessionId: 'source' },
      { sessionId: 'fork-1', toEventId: 'f-u2' },
    ])
    expect(client.resumeSession).toHaveBeenCalledExactlyOnceWith('fork-2', expect.anything())
    expect(client.deleted).toEqual(['fork-1', 'fork-2'])
  })

  it('holds every step to one deadline', async () => {
    const stalledFork = await fixture()
    const forkTiming = stalledFork.service as unknown as {
      sideQuestionTimeoutMs: number
      sideQuestionCleanupMs: number
    }
    forkTiming.sideQuestionTimeoutMs = 30
    // The test covers the request deadline, not the production teardown wait.
    forkTiming.sideQuestionCleanupMs = 20
    stalledFork.client.forkWith = () => new Promise(() => {})
    await expect(stalledFork.service.askSession('source', 'Hello?')).rejects.toMatchObject({ statusCode: 504 })
    expect(stalledFork.client.resumeSession).not.toHaveBeenCalled()

    const stalledStart = await fixture()
    ;(stalledStart.service as unknown as { sideQuestionTimeoutMs: number }).sideQuestionTimeoutMs = 30
    stalledStart.client.startWith = () => new Promise(() => {})
    await expect(stalledStart.service.askSession('source', 'Hello?')).rejects.toMatchObject({ statusCode: 504 })
    expect(stalledStart.client.forkRequests).toEqual([])
    stalledStart.client.startWith = undefined
    ;(stalledStart.service as unknown as { sideQuestionTimeoutMs: number }).sideQuestionTimeoutMs = 5_000
    await expect(stalledStart.service.askSession('source', 'Again?')).resolves.toEqual({ answer: 'Answer to Again?' })
    expect(stalledStart.factory).toHaveBeenCalledTimes(2)
  })

  it('holds discovery until a fork that lands after the deadline is deleted', async () => {
    const { client, service } = await fixture()
    const internals = service as unknown as {
      sideQuestionTimeoutMs: number
      sessionCreations: Set<Promise<void>>
      deletedSessionIds: Set<string>
    }
    internals.sideQuestionTimeoutMs = 20
    let land: ((value: { sessionId: string }) => void) | undefined
    client.forkWith = () => new Promise((resolve) => { land = resolve })
    await expect(service.askSession('source', 'Late?')).rejects.toMatchObject({ statusCode: 504 })
    expect(internals.sessionCreations.size).toBe(1)
    expect(client.deleted).toEqual([])

    land?.({ sessionId: 'late-fork' })
    await vi.waitFor(() => expect(internals.sessionCreations.size).toBe(0))
    expect(client.deleted).toEqual(['late-fork'])
    expect(internals.deletedSessionIds.has('late-fork')).toBe(true)
  })

  it('deletes a fork that lands late while the service is stopping', async () => {
    const { client, service } = await fixture()
    const internals = service as unknown as { sideQuestionTimeoutMs: number }
    internals.sideQuestionTimeoutMs = 30
    let land: ((value: { sessionId: string }) => void) | undefined
    let stopping: Promise<void> | undefined
    client.forkWith = () => {
      stopping = service.stop()
      return new Promise((resolve) => { land = resolve })
    }
    const asked = service.askSession('source', 'During shutdown?').catch((error: unknown) => error)
    expect(await asked).toMatchObject({ statusCode: 504 })
    expect(stopping).toBeDefined()
    land?.({ sessionId: 'late-fork' })
    await stopping
    expect(client.deleted).toEqual(['late-fork'])
  })

  it('stops a runtime that never returns a fork', async () => {
    const { client, service } = await fixture()
    const internals = service as unknown as {
      sideQuestionTimeoutMs: number
      sideQuestionCleanupMs: number
      sessionCreations: Set<Promise<void>>
    }
    internals.sideQuestionTimeoutMs = 20
    internals.sideQuestionCleanupMs = 20
    client.forkWith = () => new Promise(() => {})
    await expect(service.askSession('source', 'Stuck?')).rejects.toMatchObject({ statusCode: 504 })
    await vi.waitFor(() => expect(client.stop).toHaveBeenCalledOnce())
    await vi.waitFor(() => expect(internals.sessionCreations.size).toBe(0))

    client.forkWith = undefined
    internals.sideQuestionTimeoutMs = 5_000
    await expect(service.askSession('source', 'Fresh?')).resolves.toEqual({ answer: 'Answer to Fresh?' })
  })

  it('retires a fork it could not delete so a restart never discovers it', async () => {
    const { client, service, store } = await fixture()
    ;(service as unknown as { sideQuestionCleanupMs: number }).sideQuestionCleanupMs = 20
    client.deleteWith = async () => { throw new Error('Provider unavailable') }
    const errors = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    try {
      await expect(service.askSession('source', 'Kept?')).resolves.toEqual({ answer: 'Answer to Kept?' })
      expect(store.isRetiredSession('fork-1')).toBe(true)

      client.deleteWith = () => new Promise(() => {})
      await expect(service.askSession('source', 'Hung?')).resolves.toEqual({ answer: 'Answer to Hung?' })
      expect(store.isRetiredSession('fork-2')).toBe(true)
    } finally {
      errors.mockRestore()
    }
  })

  it('stops promptly when cleanup of a question hangs', async () => {
    const { client, service } = await fixture()
    ;(service as unknown as { sideQuestionCleanupMs: number }).sideQuestionCleanupMs = 20
    client.disconnectWith = () => new Promise(() => {})
    await expect(service.askSession('source', 'Then?')).resolves.toEqual({ answer: 'Answer to Then?' })
    client.stop.mockImplementation(() => new Promise(() => {}))
    const started = performance.now()
    await service.stop()
    expect(performance.now() - started).toBeLessThan(2_000)
  })

  it('refuses empty, oversized, unknown and unsupported questions', async () => {
    const { client, service } = await fixture()
    await expect(service.askSession('source', '   ')).rejects.toMatchObject({ statusCode: 400 })
    await expect(service.askSession('source', 'x'.repeat(4_001))).rejects.toMatchObject({ statusCode: 400 })
    await expect(service.askSession('missing', 'Hello?')).rejects.toMatchObject({ statusCode: 404 })
    expect(client.forkRequests).toEqual([])

    const legacy = await fixture([], { fork: false })
    await expect(legacy.service.askSession('source', 'Hello?')).rejects.toMatchObject({ statusCode: 501 })
  })
})
