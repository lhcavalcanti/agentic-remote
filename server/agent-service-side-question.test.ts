import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { SessionMetadata } from '@github/copilot-sdk'
import { AgentService } from './agent-service.js'
import type { CopilotClientLike, CopilotSessionLike } from './agent-service.js'
import { markPartialSessionEventRead } from './event-log.js'
import { SessionStore } from './session-store.js'
import { SIDE_QUESTION_CONTEXT_BUDGET, sideQuestionSize } from './side-question.js'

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
  let creations = 0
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
    created: [] as ReturnType<typeof forkSession>[],
    createSession: vi.fn(async (config: Record<string, unknown>) => {
      creations += 1
      const id = typeof config.sessionId === 'string' ? config.sessionId : `ask-${creations}`
      const session = forkSession(id, (question) => {
        asked.push(question)
        return answer(question)
      })
      client.created.push(session)
      return session
    }),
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

/** Completed synthetic turns, each with one large tool output. */
function longHistory(turns: number, output: number): FixtureEvent[] {
  return Array.from({ length: turns }, (_, index) => [
    { id: `u${index}`, type: 'user.message', data: { content: `prompt ${index}` } },
    {
      id: `c${index}`,
      type: 'assistant.message',
      data: { content: '', toolRequests: [{ toolCallId: `t${index}`, name: 'synthetic_read', arguments: {} }] },
    },
    {
      id: `r${index}`,
      type: 'tool.execution_complete',
      data: { toolCallId: `t${index}`, success: true, result: { content: 'o'.repeat(output) } },
    },
    { id: `a${index}`, type: 'assistant.message', data: { content: `reply ${index}` } },
    { id: `e${index}`, type: 'assistant.turn_end' },
  ]).flat()
}

/**
 * Two runs that each end on a tool request, proven over only by the idle
 * prompt after them, then a third run under way. The copy cut before that
 * third prompt no longer holds the proof that the second run ended.
 */
function provenOnlyByLaterPrompts() {
  const toolTurn = (index: number) => [
    { id: `u${index}`, type: 'user.message', data: { content: index === 1 ? 'first run' : 'second run', delivery: 'idle' } },
    { id: `t${index}`, type: 'assistant.turn_start', data: { turnId: `${index}` } },
    {
      id: `a${index}`,
      type: 'assistant.message',
      data: { content: '', toolRequests: [{ toolCallId: `call${index}`, name: 'synthetic_read', arguments: {} }] },
    },
    { id: `e${index}`, type: 'assistant.turn_end', data: { turnId: `${index}` } },
  ]
  const copy = [...toolTurn(1), ...toolTurn(2)]
  return {
    copy,
    source: [
      ...copy,
      { id: 'u3', type: 'user.message', data: { content: 'third run', delivery: 'idle' } },
      { id: 't3', type: 'assistant.turn_start', data: { turnId: '3' } },
    ],
  }
}

const services: AgentService[] = []
const directories: string[] = []

afterEach(async () => {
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
  options: { partial?: boolean } = {},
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
    async (sessionId: string) => {
      if (sessionId !== 'source') return (forkEvents.get(sessionId) || []) as never
      const read = [...events]
      if (options.partial) markPartialSessionEventRead(read)
      return read as never
    },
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

  it('trusts the cut of runs whose ends only later idle prompts prove, without checking the copy again', async () => {
    const proven = provenOnlyByLaterPrompts()
    const { client, service, directory } = await fixture(proven.source, {}, new Map([['fork-1', proven.copy]]))
    vi.spyOn(service, 'validateSessionDirectory').mockResolvedValue(directory)

    const child = await service.forkManagedSession('source', { workspace: 'same-folder' })

    expect(client.forkRequests).toEqual([{ sessionId: 'source', toEventId: 'u3', name: 'Source session (fork)' }])
    expect(child.id).toBe('fork-1')
    expect(child.messages.filter(({ role }) => role === 'user').map(({ content }) => content))
      .toEqual(['first run', 'second run'])
    expect(client.deleted).toEqual([])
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

  it('keeps a parent run waiting on ask-user out of the fork', async () => {
    const inherited = [...completed.slice(0, 2), {
      id: 'parent-ask', type: 'assistant.message',
      data: { content: '', toolRequests: [{ toolCallId: 'parent-call', name: 'ask_user', arguments: {} }] },
    }, {
      id: 'parent-question', type: 'tool.execution_start',
      data: {
        toolCallId: 'parent-call', toolName: 'ask_user', arguments: { question: 'A question for the parent' },
      },
    }].map((event, index) => ({ timestamp: `2026-10-12T00:00:0${index}.000Z`, ...event }))
    const { client, service, store, directory } = await fixture(inherited, {}, new Map([['fork-1', inherited.slice(0, 1)]]))
    vi.spyOn(service, 'validateSessionDirectory').mockResolvedValue(directory)
    const child = await service.forkManagedSession('source', { workspace: 'same-folder' })
    expect(client.forkRequests[0]).toMatchObject({ sessionId: 'source', toEventId: 'u1' })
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

  it('keeps the latest completed turn of a running session in a fork cut before its run', async () => {
    const completedTurn = [
      { id: 'u1', type: 'user.message' },
      { id: 'e1', type: 'assistant.turn_end' },
    ]
    const { client, service, store } = await fixture([
      ...completedTurn,
      { id: 'u2', type: 'user.message' },
      { id: 't2', type: 'assistant.turn_start' },
    ], {}, new Map([['fork-1', completedTurn]]))
    await store.update('source', (session) => { session.status = 'running' })

    await service.askSession('source', 'Status?')

    expect(client.forkRequests).toEqual([{ sessionId: 'source', toEventId: 'u2' }])
  })

  const asksForTools = { content: '', toolRequests: [{ toolCallId: 'call', name: 'synthetic_read', arguments: {} }] }

  it('leaves out a run the read shows going on past an intermediate turn end', async () => {
    const { client, service } = await fixture([
      { id: 'u1', type: 'user.message', data: { content: 'done', delivery: 'idle' } },
      { id: 'a1', type: 'assistant.message', data: { content: 'reply' } },
      { id: 'e1', type: 'assistant.turn_end' },
      { id: 'u2', type: 'user.message', data: { content: 'running', delivery: 'idle' } },
      { id: 'a2', type: 'assistant.message', data: asksForTools },
      { id: 'e2', type: 'assistant.turn_end' },
      { id: 'c2', type: 'session.usage_checkpoint' },
    ])

    await service.askSession('source', 'Status?')

    expect(client.forkRequests).toEqual([{ sessionId: 'source', toEventId: 'u2' }])
  })

  it.each([
    ['ends at an intermediate turn end', [
      { id: 'f-a2', type: 'assistant.message', data: asksForTools },
      { id: 'f-e2', type: 'assistant.turn_end' },
    ]],
    ['ends as the run starts', [{ id: 'f-t2', type: 'assistant.turn_start' }]],
  ])('forks again before a run that started after the read, when the copy %s', async (_name, run) => {
    const done = [
      { id: 'u1', type: 'user.message' },
      { id: 'a1', type: 'assistant.message', data: { content: 'reply' } },
      { id: 'e1', type: 'assistant.turn_end' },
    ]
    const { client, service } = await fixture(done, {}, new Map([['fork-1', [
      ...done.map((event) => ({ ...event, id: `f-${event.id}` })),
      { id: 'f-u2', type: 'user.message' },
      ...run,
      { id: 'f-info', type: 'session.info' },
    ]]]))

    await service.askSession('source', 'Status?')

    expect(client.forkRequests).toEqual([
      { sessionId: 'source' },
      { sessionId: 'fork-1', toEventId: 'f-u2' },
    ])
    expect(client.deleted).toEqual(['fork-1', 'fork-2'])
  })

  it('leaves out a run that a steering message after an intermediate turn end shows is unfinished', async () => {
    const { client, service } = await fixture([
      { id: 'u1', type: 'user.message', data: { content: 'done', delivery: 'idle' } },
      { id: 'e1', type: 'assistant.turn_end' },
      { id: 'u2', type: 'user.message', data: { content: 'running', delivery: 'idle' } },
      { id: 'a2', type: 'assistant.message', data: asksForTools },
      { id: 'e2', type: 'assistant.turn_end' },
      { id: 's2', type: 'user.message', data: { content: 'steer', delivery: 'steering' } },
    ])

    await service.askSession('source', 'Status?')

    expect(client.forkRequests).toEqual([{ sessionId: 'source', toEventId: 'u2' }])
  })

  it('asks over a text record rather than replay native attachments in a fork', async () => {
    const { client, service } = await fixture([
      {
        id: 'u1',
        type: 'user.message',
        data: { content: 'look', attachments: [{ type: 'blob', mimeType: 'image/png', data: 'AAAA', displayName: 'x.png' }] },
      },
      { id: 'a1', type: 'assistant.message', data: { content: 'seen' } },
      { id: 'e1', type: 'assistant.turn_end' },
    ])

    await expect(service.askSession('source', 'What was it?'))
      .resolves.toEqual({ answer: expect.stringContaining('Answer to'), contextTrimmed: true })
    expect(client.forkRequests).toEqual([])
    expect(client.asked[0]).toContain('(1 attachment left out)')
    expect(client.asked[0]).not.toContain('AAAA')
    expect(client.deleted).toEqual([client.createSession.mock.calls[0][0].sessionId])
  })

  it('asks over a text record when the replay would crowd the model window, though under the character budget', async () => {
    const { client, service, store } = await fixture(longHistory(2, 30_000))
    await store.update('source', (session) => {
      session.runtime = { ...session.runtime, contextTokenLimit: 20_000 }
    })

    await expect(service.askSession('source', 'Window?'))
      .resolves.toEqual({ answer: expect.stringContaining('Answer to'), contextTrimmed: true })
    expect(client.forkRequests).toEqual([])
    expect(client.asked[0]).toContain('reply 1')
  })

  it('does not refuse a long thread of plain text that the model window holds', async () => {
    const { client, service, store } = await fixture()
    await store.update('source', (session) => {
      session.runtime = { ...session.runtime, contextTokenLimit: 128_000 }
    })
    const earlier = Array.from({ length: 6 }, (_, index) => ({ question: `Q${index}?`, answer: 'a'.repeat(16_000) }))

    await expect(service.askSession('source', 'And now?', earlier))
      .resolves.toMatchObject({ answer: expect.stringContaining('Answer to') })
    expect(client.asked).toHaveLength(1)
  })

  it('deletes the fork when the question fails', async () => {
    const { client, service } = await fixture()
    client.answerWith(async () => { throw new Error('Model unavailable') })

    await expect(service.askSession('source', 'Why?')).rejects.toThrow('Model unavailable')

    expect(client.resumed[0].disconnect).toHaveBeenCalledOnce()
    expect(client.deleted).toEqual(['fork-1'])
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

  it('resolves stop only once the runtime a question released during it has stopped', async () => {
    const { client, service } = await fixture()
    let release!: (value: { answer: string }) => void
    client.answerWith(() => new Promise((resolve) => { release = resolve }))
    let stopped!: (errors: never[]) => void
    client.stop.mockImplementation(() => new Promise((resolve) => { stopped = resolve }))
    const asking = service.askSession('source', 'Before shutdown?')
    await vi.waitFor(() => expect(client.asked).toEqual(['Before shutdown?']))

    let resolved = false
    const stopping = service.stop().then(() => { resolved = true })
    release({ answer: 'Done.' })
    await asking
    await vi.waitFor(() => expect(client.stop).toHaveBeenCalledOnce())
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(resolved).toBe(false)
    stopped([])
    await stopping
    expect(resolved).toBe(true)
  })

  it('asks over the cut of runs whose ends only later idle prompts prove, without checking the copy again', async () => {
    const proven = provenOnlyByLaterPrompts()
    const { client, service } = await fixture(proven.source, {}, new Map([['fork-1', proven.copy]]))

    await expect(service.askSession('source', 'Both runs?')).resolves.toEqual({ answer: 'Answer to Both runs?' })

    expect(client.forkRequests).toEqual([{ sessionId: 'source', toEventId: 'u3' }])
    expect(client.resumeSession).toHaveBeenCalledExactlyOnceWith('fork-1', expect.anything())
    expect(client.deleted).toEqual(['fork-1'])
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
    // Shutdown waits for the runtime that never started, within this bound.
    ;(stalledStart.service as unknown as { sideQuestionCleanupMs: number }).sideQuestionCleanupMs = 20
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

  it('keeps the runtime through shutdown until the last question\'s late fork lands and is deleted', async () => {
    const { client, service } = await fixture()
    ;(service as unknown as { sideQuestionTimeoutMs: number }).sideQuestionTimeoutMs = 30
    const order: string[] = []
    client.stop.mockImplementation(async () => { order.push('stop'); return [] })
    client.deleteWith = async (sessionId) => {
      if (order.includes('stop')) throw new Error('Runtime stopped')
      order.push(`delete ${sessionId}`)
    }
    let land: ((value: { sessionId: string }) => void) | undefined
    let stopping: Promise<void> | undefined
    client.forkWith = () => {
      stopping = service.stop()
      return new Promise((resolve) => { land = resolve })
    }
    const errors = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    try {
      await expect(service.askSession('source', 'Last?')).rejects.toMatchObject({ statusCode: 504 })
      expect(order).toEqual([])
      land?.({ sessionId: 'late-fork' })
      await stopping
      expect(order).toEqual(['delete late-fork', 'stop'])
    } finally {
      errors.mockRestore()
    }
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

  it('asks a temporary session over the latest turns when the history is too long to fork', async () => {
    const { client, service, directory, store } = await fixture([
      ...longHistory(8, 200_000),
      { id: 'running', type: 'user.message', data: { content: 'unfinished prompt' } },
    ])
    await store.update('source', (session) => {
      session.runtime = { ...session.runtime, model: 'synthetic-model' }
    })

    await expect(service.askSession('source', 'What changed?', [{ question: 'Before?', answer: 'Yes.' }]))
      .resolves.toEqual({ answer: expect.stringContaining('Answer to'), contextTrimmed: true })

    expect(client.forkRequests).toEqual([])
    expect(client.createSession).toHaveBeenCalledOnce()
    const config = client.createSession.mock.calls[0][0]
    expect(config).toMatchObject({
      workingDirectory: directory, model: 'synthetic-model', availableTools: [], streaming: false,
    })
    expect(config).not.toHaveProperty('enableConfigDiscovery')
    expect(config).not.toHaveProperty('enableFileHooks')
    expect(await (config.onPermissionRequest as () => Promise<unknown>)()).toEqual({ kind: 'user-not-available' })
    const [asked] = client.asked
    expect(asked.length).toBeLessThanOrEqual(SIDE_QUESTION_CONTEXT_BUDGET)
    // Shortened tool output leaves room for every completed turn.
    expect(asked).toContain('prompt 0')
    expect(asked).toContain('reply 7')
    expect(asked).toMatch(/characters left out/)
    expect(asked).not.toContain('unfinished prompt')
    expect(asked).toContain('Question: Before?\nAnswer: Yes.')
    expect(asked.endsWith('Follow-up question: What changed?')).toBe(true)
    expect(config.sessionId).toEqual(expect.stringMatching(/^[A-Za-z0-9_-]+$/))
    expect(client.created[0].disconnect).toHaveBeenCalledOnce()
    expect(client.deleted).toEqual([config.sessionId])
    expect(service.listSessions().map((session) => session.id)).toEqual(['source'])
  })

  it('deletes the temporary session when a shortened question fails', async () => {
    const { client, service } = await fixture(longHistory(8, 200_000))
    client.answerWith(async () => { throw new Error('Model unavailable') })

    await expect(service.askSession('source', 'Why?')).rejects.toThrow('Model unavailable')

    expect(client.created[0].disconnect).toHaveBeenCalledOnce()
    expect(client.deleted).toEqual([client.created[0].sessionId])
  })

  it('deletes a temporary session that is created after the question gave up', async () => {
    const { client, service } = await fixture(longHistory(8, 200_000))
    ;(service as unknown as { sideQuestionTimeoutMs: number }).sideQuestionTimeoutMs = 20
    let land!: () => void
    const landed = new Promise<void>((resolve) => { land = resolve })
    const create = client.createSession.getMockImplementation()!
    client.createSession.mockImplementationOnce(async (config) => {
      await landed
      return create(config)
    })

    await expect(service.askSession('source', 'Late?')).rejects.toMatchObject({ statusCode: 504 })
    land()
    await vi.waitFor(() => expect(client.deleted).toEqual([client.createSession.mock.calls[0][0].sessionId]))
    expect(client.created[0].disconnect).toHaveBeenCalledOnce()
    expect(client.asked).toEqual([])
  })

  it('retires a temporary session that may still be created after cleanup gives up', async () => {
    const { client, service, store } = await fixture(longHistory(8, 200_000))
    const internals = service as unknown as {
      sideQuestionTimeoutMs: number
      sideQuestionCleanupMs: number
      deletedSessionIds: Set<string>
    }
    internals.sideQuestionTimeoutMs = 20
    internals.sideQuestionCleanupMs = 20
    client.createSession.mockImplementationOnce(() => new Promise(() => {}))

    await expect(service.askSession('source', 'Stuck?')).rejects.toMatchObject({ statusCode: 504 })
    const reserved = client.createSession.mock.calls[0][0].sessionId as string
    expect(internals.deletedSessionIds.has(reserved)).toBe(true)
    await vi.waitFor(() => expect(store.isRetiredSession(reserved)).toBe(true))
    await vi.waitFor(() => expect(client.stop).toHaveBeenCalledOnce())
  })

  it('deletes a temporary session created after cleanup gave up while another question kept the runtime', async () => {
    const { client, service, store } = await fixture(longHistory(8, 200_000))
    const internals = service as unknown as { sideQuestionTimeoutMs: number; sideQuestionCleanupMs: number }
    internals.sideQuestionTimeoutMs = 20
    internals.sideQuestionCleanupMs = 20
    let land!: () => void
    const landed = new Promise<void>((resolve) => { land = resolve })
    const create = client.createSession.getMockImplementation()!
    let disconnected!: () => void
    client.createSession.mockImplementationOnce(async (config) => {
      await landed
      const late = await create(config)
      late.disconnect.mockImplementation(() => new Promise<void>((resolve) => { disconnected = resolve }))
      return late
    })
    await expect(service.askSession('source', 'Stuck?')).rejects.toMatchObject({ statusCode: 504 })
    const reserved = client.createSession.mock.calls[0][0].sessionId as string

    internals.sideQuestionTimeoutMs = 5_000
    internals.sideQuestionCleanupMs = 5_000
    let answer!: () => void
    client.answerWith(() => new Promise((resolve) => { answer = () => resolve({ answer: 'Other answer' }) }))
    const other = service.askSession('source', 'Other?')
    await vi.waitFor(() => expect(client.asked).toHaveLength(1))
    await vi.waitFor(() => expect(store.isRetiredSession(reserved)).toBe(true))
    expect(client.stop).not.toHaveBeenCalled()

    land()
    await vi.waitFor(() => expect(client.created.at(-1)?.disconnect).toHaveBeenCalled())
    // The last other question finishing must not stop the runtime mid-cleanup.
    answer()
    await expect(other).resolves.toEqual({ answer: 'Other answer', contextTrimmed: true })
    await new Promise((resolve) => setTimeout(resolve, 10))
    expect(client.stop).not.toHaveBeenCalled()
    disconnected()
    await vi.waitFor(() => expect(client.stop).toHaveBeenCalledOnce())
    expect(client.deleted).toContain(reserved)
    expect(client.deleteSession.mock.invocationCallOrder.at(-1)!).toBeLessThan(client.stop.mock.invocationCallOrder[0])
  })

  it('deletes a fork that lands after cleanup gave up while another question kept the runtime', async () => {
    const { client, service } = await fixture()
    const internals = service as unknown as { sideQuestionTimeoutMs: number; sideQuestionCleanupMs: number }
    internals.sideQuestionTimeoutMs = 20
    internals.sideQuestionCleanupMs = 20
    let land: ((value: { sessionId: string }) => void) | undefined
    client.forkWith = () => new Promise((resolve) => { land = resolve })
    await expect(service.askSession('source', 'Stuck?')).rejects.toMatchObject({ statusCode: 504 })

    client.forkWith = undefined
    internals.sideQuestionTimeoutMs = 5_000
    internals.sideQuestionCleanupMs = 5_000
    let answer!: () => void
    client.answerWith(() => new Promise((resolve) => { answer = () => resolve({ answer: 'Other answer' }) }))
    const other = service.askSession('source', 'Other?')
    await vi.waitFor(() => expect(client.asked).toHaveLength(1))
    await new Promise((resolve) => setTimeout(resolve, 60))
    expect(client.stop).not.toHaveBeenCalled()

    let deleted!: () => void
    client.deleteWith = async (sessionId) => {
      if (sessionId === 'late-fork') await new Promise<void>((resolve) => { deleted = resolve })
      client.deleted.push(sessionId)
    }
    land?.({ sessionId: 'late-fork' })
    await vi.waitFor(() => expect(client.deleteSession).toHaveBeenCalledWith('late-fork'))
    // The last other question finishing must not stop the runtime mid-delete.
    answer()
    await expect(other).resolves.toEqual({ answer: 'Other answer' })
    await new Promise((resolve) => setTimeout(resolve, 10))
    expect(client.stop).not.toHaveBeenCalled()
    deleted()
    await vi.waitFor(() => expect(client.stop).toHaveBeenCalledOnce())
    expect(client.deleted).toContain('late-fork')
  })

  it('asks over the latest turns when the read may have left out where the replay starts', async () => {
    const { client, service } = await fixture(longHistory(2, 10), {}, new Map(), 'sdk', { partial: true })

    await expect(service.askSession('source', 'Partial?'))
      .resolves.toEqual({ answer: expect.stringContaining('Answer to'), contextTrimmed: true })
    expect(client.forkRequests).toEqual([])
    expect(client.asked[0]).toContain('reply 1')
  })

  it.each([
    ['nothing', []],
    ['steering', [{ id: 's1', type: 'user.message', data: { content: 'steer', delivery: 'steering' } }]],
  ])('refuses with 422 when a long log holds no run end, only part of a run followed by %s', async (_name, after) => {
    const { client, service } = await fixture([
      { id: 'r1', type: 'assistant.message', data: { content: 'unfinished reply', toolRequests: [{ toolCallId: 'c' }] } },
      { id: 'e1', type: 'assistant.turn_end' },
      ...after,
    ], {}, new Map(), 'sdk', { partial: true })

    await expect(service.askSession('source', 'Now?')).rejects.toMatchObject({ statusCode: 422 })
    expect(client.forkRequests).toEqual([])
    expect(client.createSession).not.toHaveBeenCalled()
  })

  it('asks about a run whose prompt it left out once its run end shows the run finished', async () => {
    const { client, service } = await fixture([
      { id: 't1', type: 'assistant.turn_start' },
      { id: 'r1', type: 'assistant.message', data: { content: 'finished reply' } },
      { id: 'e1', type: 'assistant.turn_end' },
      { id: 'u2', type: 'user.message', data: { content: 'newer prompt', delivery: 'idle' } },
    ], {}, new Map(), 'sdk', { partial: true })

    await expect(service.askSession('source', 'Then?'))
      .resolves.toEqual({ answer: expect.stringContaining('Answer to'), contextTrimmed: true })
    expect(client.asked[0]).toContain('finished reply')
    expect(client.asked[0]).not.toContain('newer prompt')
  })

  it('refuses with 413, opening nothing, when earlier Ask answers alone overflow the model window', async () => {
    const { client, service, store } = await fixture([], {}, new Map(), 'sdk', { partial: true })
    await store.update('source', (session) => {
      session.runtime = { ...session.runtime, contextTokenLimit: 20_000 }
    })

    await expect(service.askSession('source', 'And?', [
      { question: 'Before?', answer: 'a'.repeat(30_000) },
    ])).rejects.toMatchObject({
      statusCode: 413,
      message: 'This Ask thread is too long for the model. Choose Clear to start a new one, or ask in the session itself.',
    })
    expect(client.createSession).not.toHaveBeenCalled()
  })

  it('refuses a lone question too long for the model without naming a thread to clear', async () => {
    const { client, service, store } = await fixture([], {}, new Map(), 'sdk', { partial: true })
    await store.update('source', (session) => {
      session.runtime = { ...session.runtime, contextTokenLimit: 10 }
    })

    await expect(service.askSession('source', 'And?')).rejects.toMatchObject({
      statusCode: 413,
      message: 'This question is too long for the model. Ask in the session itself.',
    })
    expect(client.createSession).not.toHaveBeenCalled()
  })

  it('refuses with 413 before forking when earlier Ask answers overflow the model window', async () => {
    const { client, service, store } = await fixture()
    await store.update('source', (session) => {
      session.runtime = { ...session.runtime, contextTokenLimit: 20_000 }
    })

    await expect(service.askSession('source', 'And?', [
      { question: 'Before?', answer: 'a'.repeat(30_000) },
    ])).rejects.toMatchObject({ statusCode: 413 })
    expect(client.forkRequests).toEqual([])
    expect(client.createSession).not.toHaveBeenCalled()
  })

  it('asks over the latest turns when a long turn finished before the fork copied it', async () => {
    const { client, service } = await fixture(
      longHistory(1, 10),
      {},
      new Map([['fork-1', longHistory(8, 200_000)]]),
    )

    await expect(service.askSession('source', 'Grew?'))
      .resolves.toEqual({ answer: expect.stringContaining('Answer to'), contextTrimmed: true })
    expect(client.resumeSession).not.toHaveBeenCalled()
    expect(client.deleted[0]).toBe('fork-1')
    expect(client.createSession).toHaveBeenCalledOnce()
    expect(client.asked[0].length).toBeLessThanOrEqual(SIDE_QUESTION_CONTEXT_BUDGET)
    expect(client.asked[0]).toContain('reply 7')
  })

  it('fits the shortened record to the model window', async () => {
    const { client, service, store } = await fixture(longHistory(40, 200_000))
    await store.update('source', (session) => {
      session.runtime = { ...session.runtime, contextTokenLimit: 10_000 }
    })

    await expect(service.askSession('source', 'Window?'))
      .resolves.toEqual({ answer: expect.stringContaining('Answer to'), contextTrimmed: true })
    // Within three quarters of the window in estimated tokens.
    expect(sideQuestionSize(client.asked[0]).tokens).toBeLessThanOrEqual(7_500)
    expect(client.asked[0]).toContain('reply 39')
    expect(client.asked[0]).not.toContain('prompt 0\n')
  })

  it('points to Clear when earlier Ask answers crowd out a latest turn that fits alone', async () => {
    const { client, service, store } = await fixture([
      { id: 'u1', type: 'user.message', data: { content: 'x'.repeat(16_000) } },
      { id: 'e1', type: 'assistant.turn_end' },
    ])
    await store.update('source', (session) => {
      session.runtime = { ...session.runtime, contextTokenLimit: 20_000 }
    })

    await expect(service.askSession('source', 'And?', [{ question: 'Before?', answer: 'a'.repeat(8_000) }]))
      .rejects.toMatchObject({
        statusCode: 413,
        message: 'This Ask thread is too long for the model. Choose Clear to start a new one, or ask in the session itself.',
      })
    expect(client.forkRequests).toEqual([])
    expect(client.createSession).not.toHaveBeenCalled()
    // Without the earlier answers, the same latest turn is asked about.
    await expect(service.askSession('source', 'And?'))
      .resolves.toEqual({ answer: expect.stringContaining('Answer to'), contextTrimmed: true })
  })

  it('refuses with 422, opening nothing, when the latest turn alone is too long to ask about', async () => {
    const { client, service } = await fixture([
      { id: 'u1', type: 'user.message', data: { content: 'x'.repeat(SIDE_QUESTION_CONTEXT_BUDGET) } },
      { id: 'e1', type: 'assistant.turn_end' },
    ])

    await expect(service.askSession('source', 'Why?')).rejects.toMatchObject({
      statusCode: 422,
      message: "This session's latest turn is too large for Ask. Ask in the session itself, or start a new session.",
    })
    expect(client.forkRequests).toEqual([])
    expect(client.createSession).not.toHaveBeenCalled()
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
