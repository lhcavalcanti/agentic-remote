import { access, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import type {
  ModelInfo,
  Options,
  Query,
  SDKMessage,
} from '@anthropic-ai/claude-agent-sdk'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { UserInputFieldValue } from '../shared/contracts.js'
import {
  ClaudeAgentService,
  type ClaudeSdk,
} from './claude-agent-service.js'
import { SessionStore } from './session-store.js'

const directories: string[] = []
const services = new Set<ClaudeAgentService>()

async function cleanupFixtures(): Promise<void> {
  const stopped = await Promise.allSettled([...services].map(async (service) => {
    await service.stop()
    services.delete(service)
  }))
  const failures = stopped.flatMap((result) => result.status === 'rejected' ? [result.reason] : [])
  if (failures.length) throw new AggregateError(failures, 'Claude fixture shutdown failed; directories were retained')
  await Promise.all(
    directories.splice(0).map((directory) =>
      rm(directory, { recursive: true, force: true }),
    ),
  )
}

afterEach(async () => {
  try {
    await cleanupFixtures()
  } finally {
    vi.restoreAllMocks()
    vi.unstubAllEnvs()
  }
})

// Sessions are confined to the home directory; these fixtures run in tmpdir.
beforeEach(() => {
  vi.stubEnv('AGENTIC_REMOTE_ALLOWED_ROOTS', tmpdir())
})

function models(): ModelInfo[] {
  return [
    {
      value: 'provider-model',
      resolvedModel: 'resolved-provider-model',
      displayName: 'Provider Model',
      description: 'Efficient for routine tasks',
      supportsEffort: true,
      supportedEffortLevels: ['low', 'medium', 'high'],
    },
  ]
}

function queryHandle(
  messages: () => AsyncGenerator<SDKMessage>,
  availableModels: () => ModelInfo[] = models,
): Query {
  const generator = messages()
  return Object.assign(generator, {
    supportedModels: async () => availableModels(),
  }) as unknown as Query
}

async function fixture(
  run: (options: Options) => AsyncGenerator<SDKMessage>,
  availableModels: () => ModelInfo[] = models,
) {
  const directory = await mkdtemp(path.join(tmpdir(), 'claude-service-test-'))
  directories.push(directory)
  const queryCalls: Options[] = []
  let runCount = 0
  const deleteSession = vi.fn(async () => undefined)
  const getSessionInfo = vi.fn(async (sessionId: string) =>
    runCount > 0
      ? {
          sessionId,
          summary: 'Claude session',
          lastModified: Date.now(),
        }
      : undefined,
  )
  const renameSession = vi.fn(async () => undefined)
  const queryMock = vi.fn(
    ({ prompt, options = {} }: { prompt: unknown; options?: Options }) => {
      queryCalls.push(options)
      if (typeof prompt === 'string') {
        runCount += 1
        return queryHandle(() => run(options), availableModels)
      }
      return queryHandle(async function* () {}, availableModels)
    },
  )
  const sdk: ClaudeSdk = {
    query: queryMock as ClaudeSdk['query'],
    deleteSession,
    getSessionInfo,
    renameSession,
  }
  const service = new ClaudeAgentService(
    new SessionStore(path.join(directory, 'state')),
    '/bin/true',
    sdk,
    async () => ({ loggedIn: true }),
  )
  services.add(service)
  await service.start()
  return {
    deleteSession,
    directory,
    getSessionInfo,
    queryCalls,
    renameSession,
    sdk,
    service,
  }
}

function textResult(sessionId: string): SDKMessage[] {
  return [
    {
      type: 'stream_event',
      event: {
        type: 'content_block_delta',
        index: 0,
        delta: { type: 'text_delta', text: 'Hello from Claude' },
      },
      parent_tool_use_id: null,
      uuid: '11111111-1111-4111-8111-111111111111',
      session_id: sessionId,
    } as unknown as SDKMessage,
    {
      type: 'result',
      subtype: 'success',
      modelUsage: {},
      session_id: sessionId,
    } as unknown as SDKMessage,
  ]
}

async function waitForIdle(
  service: ClaudeAgentService,
  sessionId: string,
): Promise<void> {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    if (service.getSession(sessionId)?.status === 'idle') {
      return
    }
    await new Promise((resolve) => setTimeout(resolve, 10))
  }
  throw new Error('Claude session did not become idle')
}

describe('ClaudeAgentService', () => {
  it.each([false, true])('continues a restarted FIFO only after explicit input, including expired callbacks (%s)', async (withQuestion) => {
    let id = ''
    const f = await fixture(async function* () {
      for (const message of textResult(id)) yield message
    })
    const created = await f.service.createSession(f.directory)
    id = created.id
    await f.service.store.update(id, (session) => {
      session.status = withQuestion ? 'waiting' : 'running'
      session.queuedPrompts = ['first', 'second'].map((content) => ({
        id: content, content, createdAt: '2026-10-18T00:00:00Z',
      }))
      if (withQuestion) session.pendingUserInput = {
        requestId: 'expired', question: 'Review changes?', choices: [], allowFreeform: true,
      }
    })
    await f.service.stop()
    const restarted = new ClaudeAgentService(
      new SessionStore(path.join(f.directory, 'state')), '/bin/true', f.sdk,
      async () => ({ loggedIn: true }),
    )
    services.add(restarted)
    await restarted.start()
    expect(restarted.getSession(id)?.interruption).toMatchObject({ cause: 'restart' })
    const queries = f.queryCalls.length
    await restarted.activateSession(id)
    expect(f.queryCalls).toHaveLength(queries)
    expect(restarted.getSession(id)?.queuedPrompts).toHaveLength(2)
    if (withQuestion) expect(restarted.getSession(id)?.pendingUserInput).toMatchObject({ stale: true })
    await restarted.sendMessage(id, 'Explicit continuation')
    await vi.waitFor(() => {
      expect(restarted.getSession(id)?.queuedPrompts).toEqual([])
      expect(restarted.getSession(id)?.status).toBe('idle')
    })
    expect(restarted.getSession(id)?.messages.filter((message) => message.role === 'user').map((message) => message.content))
      .toEqual(['first', 'second', 'Explicit continuation'])
  })

  it('drains a reopened FIFO in order exactly once when the explicit continuation is queued', async () => {
    let id = ''
    const f = await fixture(async function* () {
      for (const message of textResult(id)) yield message
    })
    const created = await f.service.createSession(f.directory)
    id = created.id
    await f.service.store.update(id, (session) => {
      session.status = 'running'
      session.queuedPrompts = ['first', 'second'].map((content) => ({
        id: content, content, createdAt: '2026-10-18T00:00:00Z',
      }))
    })
    await f.service.stop()
    const restarted = new ClaudeAgentService(
      new SessionStore(path.join(f.directory, 'state')), '/bin/true', f.sdk,
      async () => ({ loggedIn: true }),
    )
    services.add(restarted)
    await restarted.start()
    await restarted.activateSession(id)
    expect(restarted.getSession(id)?.status).toBe('error')
    await restarted.sendMessage(id, 'Queued continuation', true)
    await vi.waitFor(() => {
      expect(restarted.getSession(id)?.queuedPrompts).toEqual([])
      expect(restarted.getSession(id)?.status).toBe('idle')
    })
    expect(restarted.getSession(id)?.messages.filter((message) => message.role === 'user').map((message) => message.content))
      .toEqual(['first', 'second', 'Queued continuation'])
  })

  it('does not archive a session while an admitted send is still in flight', async () => {
    const f = await fixture(async function* () {})
    const created = await f.service.createSession(f.directory)
    await f.service.configureRetention(created.id, { pinned: false, idleDays: 7 })
    await f.service.store.update(created.id, (session) => {
      session.updatedAt = '2026-01-01T00:00:00Z'
    })
    let release = () => {}
    const held = new Promise<void>((resolve) => { release = resolve })
    const admission = f.service['admissions'].run(created.id, () => held)
    await f.service['refreshRetention']()
    release()
    await admission
    expect(f.service.getSession(created.id)).toMatchObject({ isOpen: true })
    expect(f.service.getSession(created.id)?.archivedAt).toBeUndefined()
  })

  it('rejects a queued recovery on an interrupted session without consuming its token', async () => {
    const f = await fixture(async function* () {})
    const created = await f.service.createSession(f.directory)
    await f.service.store.update(created.id, (session) => {
      session.status = 'error'
      session.failedPrompt = { content: 'Lost', failedAt: 'token-1' }
    })
    await f.service.store.markInterrupted(created.id, 'restart')
    await expect(f.service.sendMessage(created.id, 'Lost', true, 'token-1')).rejects.toMatchObject({ statusCode: 409 })
    await expect(f.service.sendMessage(created.id, 'Queued', true)).rejects.toMatchObject({ statusCode: 409 })
    expect(f.service.store.get(created.id)?.failedPrompt).toEqual({ content: 'Lost', failedAt: 'token-1' })
    expect(f.service.store.get(created.id)?.queuedPrompts ?? []).toEqual([])
  })

  it.each(['restart', 'clear'] as const)('refuses to %s an archived session until it is reopened', async (action) => {
    const f = await fixture(async function* () {})
    const created = await f.service.createSession(f.directory)
    await f.service.store.update(created.id, (session) => {
      session.isOpen = false
      session.archivedAt = '2026-10-19T00:00:00Z'
    })
    const act = {
      restart: () => f.service.restartSession(created.id),
      clear: () => f.service.clearConversation(created.id),
    }[action]
    await expect(act()).rejects.toMatchObject({ statusCode: 409 })
    expect(f.service.store.get(created.id)).toMatchObject({ isOpen: false, archivedAt: '2026-10-19T00:00:00Z' })
  })

  it.each(['archived', 'interrupted'] as const)('refuses runtime changes on an %s session until it is reopened', async (state) => {
    const f = await fixture(async function* () {})
    const created = await f.service.createSession(f.directory)
    await f.service.store.update(created.id, (session) => {
      if (state === 'archived') {
        session.isOpen = false
        session.archivedAt = '2026-10-19T00:00:00Z'
      }
    })
    if (state === 'interrupted') await f.service.store.markInterrupted(created.id, 'restart')
    const before = f.service.store.get(created.id)?.runtime
    await expect(f.service.configureRuntime(created.id, {
      model: 'provider-model', reasoningEffort: 'low', contextTier: 'default', mode: 'plan',
    } as never)).rejects.toMatchObject({ statusCode: 409, message: expect.stringMatching(/Reopen/) })
    expect(f.service.store.get(created.id)?.runtime).toEqual(before)
  })

  it('serializes runtime changes with archival so a change in flight is never applied to an archived record', async () => {
    const f = await fixture(async function* () {})
    const created = await f.service.createSession(f.directory)
    await f.service.configureRetention(created.id, { pinned: false, idleDays: 7 })
    await f.service.store.update(created.id, (session) => {
      session.updatedAt = '2026-01-01T00:00:00Z'
    })
    let entered = () => {}
    const reading = new Promise<void>((resolve) => { entered = resolve })
    let release = () => {}
    const held = new Promise<void>((resolve) => { release = resolve })
    const options = f.service.providerRuntimeOptions.bind(f.service)
    vi.spyOn(f.service, 'providerRuntimeOptions').mockImplementationOnce(async (...args) => {
      entered()
      await held
      return options(...args)
    })
    const change = f.service.configureRuntime(created.id, {
      model: 'provider-model', reasoningEffort: 'low', contextTier: 'default', mode: 'plan',
    } as never)
    await reading
    await f.service['refreshRetention']()
    expect(f.service.store.get(created.id)?.archivedAt).toBeUndefined()
    release()
    await expect(change).resolves.toMatchObject({ runtime: expect.objectContaining({ mode: 'plan' }) })
    expect(f.service.store.get(created.id)?.archivedAt).toBeUndefined()
  })

  it('keeps a runtime change asked for while Claude works for the queue to apply', async () => {
    const f = await fixture(async function* () {})
    expect(f.service.providers()).toEqual([expect.objectContaining({ supportsQueuedRuntimeChange: true })])
    const created = await f.service.createSession(f.directory, false, true, 'claude')
    await f.service.store.update(created.id, (session) => {
      session.status = 'running'
    })
    const runtime = f.service.store.get(created.id)?.runtime

    await f.service.configureRuntime(created.id, {
      model: 'provider-model', reasoningEffort: 'low', contextTier: 'default',
    })
    const replaced = await f.service.configureRuntime(created.id, {
      model: 'provider-model', reasoningEffort: 'high', contextTier: 'default', mode: 'plan',
    })

    expect(replaced.pendingRuntime).toEqual({
      model: 'provider-model', reasoningEffort: 'high', contextTier: 'default', mode: 'plan',
      requestedAt: expect.any(String),
    })
    expect(f.service.store.get(created.id)?.runtime).toEqual(runtime)
    expect(f.service['drainRequested'].has(created.id)).toBe(true)
    await expect(f.service.configureRuntime(created.id, {
      model: 'missing-model', contextTier: 'default',
    })).rejects.toThrow('Selected Claude model is not available')

    const cancelled = await f.service.cancelPendingRuntime(created.id)
    expect(cancelled).not.toHaveProperty('pendingRuntime')
    expect(f.service.store.get(created.id)).not.toHaveProperty('pendingRuntime')
    await expect(f.service.cancelPendingRuntime(created.id)).resolves.not.toHaveProperty('pendingRuntime')
    await expect(f.service.applyPendingRuntimeNow(created.id))
      .rejects.toMatchObject({ statusCode: 409, message: 'This runtime change does not wait for a restart' })
  })

  async function workingClaudeSession(availableModels: () => ModelInfo[] = models) {
    let id = ''
    let release = () => {}
    const held = new Promise<void>((resolve) => { release = resolve })
    let runs = 0
    const f = await fixture(async function* () {
      runs += 1
      if (runs === 1) await held
      for (const message of textResult(id)) yield message
    }, availableModels)
    const created = await f.service.createSession(f.directory, false, true, 'claude')
    id = created.id
    await f.service.sendMessage(id, 'Keep working')
    await vi.waitFor(() => expect(f.service.getSession(id)?.status).toBe('running'))
    return { ...f, id, release }
  }

  it('applies a queued runtime change once Claude goes idle with nothing queued', async () => {
    const f = await workingClaudeSession()
    await f.service.configureRuntime(f.id, {
      model: 'provider-model', reasoningEffort: 'high', contextTier: 'default', mode: 'plan',
    })

    f.release()

    await vi.waitFor(() => expect(f.service.store.get(f.id)).not.toHaveProperty('pendingRuntime'))
    expect(f.service.store.get(f.id)?.runtime).toMatchObject({
      model: 'provider-model', reasoningEffort: 'high', contextTier: 'default', mode: 'plan',
    })
  })

  it('applies a queued runtime change before Claude runs the next queued prompt', async () => {
    const f = await workingClaudeSession()
    await f.service.sendMessage(f.id, 'Next', true)
    await f.service.configureRuntime(f.id, {
      model: 'provider-model', reasoningEffort: 'high', contextTier: 'default', mode: 'plan',
    })

    f.release()

    await vi.waitFor(() => {
      expect(f.service.getSession(f.id)?.queuedPrompts ?? []).toEqual([])
      expect(f.service.getSession(f.id)?.status).toBe('idle')
    })
    expect(f.queryCalls.at(-1)).toMatchObject({ model: 'provider-model', effort: 'high', permissionMode: 'plan' })
    expect(f.service.store.get(f.id)).not.toHaveProperty('pendingRuntime')
  })

  it('posts a notice and still runs the queue when a queued Claude model left the catalog', async () => {
    let catalog = models()
    const f = await workingClaudeSession(() => catalog)
    await f.service.sendMessage(f.id, 'Next', true)
    await f.service.configureRuntime(f.id, { model: 'provider-model', reasoningEffort: 'high', contextTier: 'default' })
    catalog = [{ ...models()[0]!, value: 'other-model', displayName: 'Other Model' }]

    f.release()

    await vi.waitFor(() => {
      expect(f.service.getSession(f.id)?.queuedPrompts ?? []).toEqual([])
      expect(f.service.getSession(f.id)?.status).toBe('idle')
    })
    const stored = f.service.store.get(f.id)
    expect(stored).not.toHaveProperty('pendingRuntime')
    expect(stored?.runtime?.model).toBeUndefined()
    expect(stored?.messages.filter(({ role }) => role === 'notice').map(({ content }) => content)).toEqual([
      "Couldn't switch to Provider Model: that model is no longer available. Still on the default model.",
    ])
    expect(stored?.messages.filter(({ role }) => role === 'user').map(({ content }) => content))
      .toEqual(['Keep working', 'Next'])
  })

  it.each([
    ['cannot be read', () => { throw new Error('Catalog offline') }],
    ['is empty', () => []],
  ])('keeps a queued Claude runtime change while the model catalog %s, and still runs the queue', async (_case, broken) => {
    let catalog: () => ModelInfo[] = models
    const f = await workingClaudeSession(() => catalog())
    await f.service.sendMessage(f.id, 'Next', true)
    await f.service.configureRuntime(f.id, { model: 'provider-model', reasoningEffort: 'high', contextTier: 'default' })
    catalog = broken

    f.release()

    await vi.waitFor(() => {
      expect(f.service.getSession(f.id)?.queuedPrompts ?? []).toEqual([])
      expect(f.service.getSession(f.id)?.status).toBe('idle')
    })
    const stored = f.service.store.get(f.id)
    expect(stored?.pendingRuntime).toMatchObject({ model: 'provider-model', reasoningEffort: 'high' })
    expect(stored?.runtime?.model).toBeUndefined()
    expect(stored?.messages.filter(({ role }) => role === 'notice')).toEqual([])
    expect(stored?.messages.filter(({ role }) => role === 'user').map(({ content }) => content))
      .toEqual(['Keep working', 'Next'])
  })

  it('sends no queued Claude prompt while a change asked for as the turn ended is still checked', async () => {
    const f = await workingClaudeSession()
    await f.service.sendMessage(f.id, 'Next', true)
    let releaseCatalog!: () => void
    const catalogHeld = new Promise<void>((resolve) => { releaseCatalog = resolve })
    const catalog = f.service.providerRuntimeOptions.bind(f.service)
    const refresh = vi.spyOn(f.service, 'providerRuntimeOptions').mockImplementationOnce(async (provider) => {
      await catalogHeld
      return catalog(provider)
    })
    const configured = f.service.configureRuntime(f.id, {
      model: 'provider-model', reasoningEffort: 'high', contextTier: 'default', mode: 'plan',
    })
    await vi.waitFor(() => expect(refresh).toHaveBeenCalled())

    f.release()
    await vi.waitFor(() => expect(f.service.getSession(f.id)?.status).toBe('idle'))
    releaseCatalog()
    await configured

    await vi.waitFor(() => {
      expect(f.service.getSession(f.id)?.queuedPrompts ?? []).toEqual([])
      expect(f.service.getSession(f.id)?.status).toBe('idle')
    })
    expect(f.queryCalls.at(-1)).toMatchObject({ model: 'provider-model', effort: 'high', permissionMode: 'plan' })
  })

  it('keeps a queued Claude change for the next drain when a turn starts during the catalog read', async () => {
    let id = ''
    const holds = [0, 1].map(() => {
      let resolve!: () => void
      const promise = new Promise<void>((done) => { resolve = done })
      return { promise, resolve }
    })
    let runs = 0
    const f = await fixture(async function* () {
      runs += 1
      await holds[runs - 1]?.promise
      for (const message of textResult(id)) yield message
    })
    id = (await f.service.createSession(f.directory, false, true, 'claude')).id
    await f.service.sendMessage(id, 'Keep working')
    await vi.waitFor(() => expect(f.service.getSession(id)?.status).toBe('running'))
    await f.service.configureRuntime(id, { model: 'provider-model', reasoningEffort: 'high', contextTier: 'default' })
    let releaseCatalog!: () => void
    const catalogHeld = new Promise<void>((resolve) => { releaseCatalog = resolve })
    const catalog = f.service.providerRuntimeOptions.bind(f.service)
    const refresh = vi.spyOn(f.service, 'providerRuntimeOptions').mockImplementationOnce(async (provider) => {
      await catalogHeld
      return catalog(provider)
    })

    holds[0]!.resolve()
    await vi.waitFor(() => expect(refresh).toHaveBeenCalled())
    await f.service.sendMessage(id, 'Interject')
    await vi.waitFor(() => expect(f.service.getSession(id)?.status).toBe('running'))
    releaseCatalog()
    await vi.waitFor(() => expect(f.service['lifecycleLocks'].has(id)).toBe(false))

    expect(f.service.store.get(id)?.pendingRuntime).toMatchObject({ model: 'provider-model', reasoningEffort: 'high' })
    expect(f.service.store.get(id)?.runtime?.model).toBeUndefined()
    holds[1]!.resolve()
    await vi.waitFor(() => expect(f.service.store.get(id)).not.toHaveProperty('pendingRuntime'))
    expect(f.service.store.get(id)?.runtime).toMatchObject({ model: 'provider-model', reasoningEffort: 'high' })
  })

  it('keeps a direct Claude runtime change made before the drain applies the queued one', async () => {
    const f = await workingClaudeSession()
    await f.service.configureRuntime(f.id, {
      model: 'provider-model', reasoningEffort: 'high', contextTier: 'default', mode: 'plan',
    })
    let release!: () => void
    const held = new Promise<void>((resolve) => { release = resolve })
    const lifecycle = f.service['serializeLifecycle'](f.id, () => held)
    let direct: ReturnType<typeof f.service.configureRuntime> | undefined
    try {
      f.release()
      await vi.waitFor(() => expect(f.service.store.get(f.id)?.status).toBe('idle'))
      direct = f.service.configureRuntime(f.id, {
        model: 'provider-model', reasoningEffort: 'low', contextTier: 'default',
      })
    } finally {
      release()
      await lifecycle
    }

    await expect(direct).resolves.not.toHaveProperty('pendingRuntime')
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(f.service.store.get(f.id)).not.toHaveProperty('pendingRuntime')
    expect(f.service.store.get(f.id)?.runtime).toMatchObject({ reasoningEffort: 'low', mode: 'interactive' })
  })

  it.each(['cancel', 'direct'] as const)(
    'still runs the Claude queue when lifecycle work the drain backed off for clears the queued change (%s)',
    async (clearing) => {
      const f = await workingClaudeSession()
      await f.service.sendMessage(f.id, 'Next', true)
      await f.service.configureRuntime(f.id, {
        model: 'provider-model', reasoningEffort: 'high', contextTier: 'default', mode: 'plan',
      })
      let release!: () => void
      const held = new Promise<void>((resolve) => { release = resolve })
      const lifecycle = f.service['serializeLifecycle'](f.id, () => held)
      let cleared: Promise<unknown> | undefined
      try {
        f.release()
        await vi.waitFor(() => expect(f.service.store.get(f.id)?.status).toBe('idle'))
        if (clearing === 'cancel') {
          // The cancel outlasts the drain's first re-wake.
          const updateIf = f.service.store.updateIf.bind(f.service.store)
          vi.spyOn(f.service.store, 'updateIf').mockImplementationOnce(async (...args) => {
            await new Promise((resolve) => setTimeout(resolve, 20))
            return updateIf(...args)
          })
        }
        cleared = clearing === 'cancel'
          ? f.service.cancelPendingRuntime(f.id)
          : f.service.configureRuntime(f.id, { model: 'provider-model', reasoningEffort: 'low', contextTier: 'default' })
      } finally {
        release()
        await lifecycle
      }
      await cleared

      await vi.waitFor(() => {
        expect(f.service.getSession(f.id)?.queuedPrompts ?? []).toEqual([])
        expect(f.service.getSession(f.id)?.status).toBe('idle')
      })
      expect(f.service.store.get(f.id)?.messages.filter(({ role }) => role === 'user').map(({ content }) => content))
        .toEqual(['Keep working', 'Next'])
      expect(f.service.store.get(f.id)).not.toHaveProperty('pendingRuntime')
    },
  )

  it('applies a pending Claude runtime change on an idle session when the hub restarts', async () => {
    const f = await fixture(async function* () {})
    const created = await f.service.createSession(f.directory, false, true, 'claude')
    await f.service.store.update(created.id, (session) => {
      session.pendingRuntime = {
        model: 'provider-model', reasoningEffort: 'high', contextTier: 'default', mode: 'plan',
        requestedAt: new Date().toISOString(),
      }
    })
    await f.service.stop()
    const restarted = new ClaudeAgentService(
      new SessionStore(path.join(f.directory, 'state')), '/bin/true', f.sdk,
      async () => ({ loggedIn: true }),
    )
    services.add(restarted)

    await restarted.start()

    await vi.waitFor(() => expect(restarted.store.get(created.id)).not.toHaveProperty('pendingRuntime'))
    expect(restarted.store.get(created.id)?.runtime).toMatchObject({
      model: 'provider-model', reasoningEffort: 'high', mode: 'plan',
    })
  })

  it('wakes the queue for a runtime change stored just after Claude went idle', async () => {
    const f = await fixture(async function* () {})
    const created = await f.service.createSession(f.directory, false, true, 'claude')
    await f.service.store.update(created.id, (session) => {
      session.status = 'running'
    })
    let release!: () => void
    const held = new Promise<void>((resolve) => { release = resolve })
    const catalog = f.service.providerRuntimeOptions.bind(f.service)
    const refresh = vi.spyOn(f.service, 'providerRuntimeOptions').mockImplementation(async (provider) => {
      await held
      return catalog(provider)
    })
    const wake = vi.spyOn(f.service as unknown as { wakeQueue: (id: string) => void }, 'wakeQueue')

    const configured = f.service.configureRuntime(created.id, {
      model: 'provider-model', reasoningEffort: 'high', contextTier: 'default',
    })
    await vi.waitFor(() => expect(refresh).toHaveBeenCalled())
    await f.service.store.updateStatus(created.id, 'idle')
    await f.service['drainQueue'](created.id)
    wake.mockClear()
    release()

    await expect(configured).resolves.toMatchObject({
      pendingRuntime: { model: 'provider-model', reasoningEffort: 'high' },
    })
    expect(wake).toHaveBeenCalledWith(created.id)
  })

  it('refuses to rewrite, discard, reorder or dispatch the queue of an interrupted session', async () => {
    const f = await fixture(async function* () {})
    const created = await f.service.createSession(f.directory)
    const queued = ['first', 'second'].map((content) => ({
      id: content, content, createdAt: '2026-10-18T00:00:00Z',
    }))
    await f.service.store.update(created.id, (session) => {
      session.queuedPrompts = queued
      session.queuedCount = 2
    })
    await f.service.store.markInterrupted(created.id, 'restart')
    const queries = f.queryCalls.length
    const attempts = [
      () => f.service.updateQueuedPrompt(created.id, 'first', 'Rewritten'),
      () => f.service.removeQueuedPrompt(created.id, 'second'),
      () => f.service.reorderQueuedPrompts(created.id, ['second', 'first']),
      () => f.service.dispatchQueuedPrompt(created.id, 'first', 'Dispatched'),
    ]
    for (const attempt of attempts) {
      await expect(attempt()).rejects.toMatchObject({ statusCode: 409, message: expect.stringMatching(/Reopen/) })
    }
    expect(f.service.store.get(created.id)?.queuedPrompts).toEqual(queued)
    expect(f.queryCalls).toHaveLength(queries)
  })

  it('checks retention every minute and stops the cleanup timer before shutdown', async () => {
    vi.useFakeTimers()
    try {
      const f = await fixture(async function* () {})
      const refresh = vi.spyOn(f.service.store, 'syncOpen')
      await vi.advanceTimersByTimeAsync(60_000)
      expect(refresh).toHaveBeenCalledOnce()
      await f.service.stop()
      await vi.advanceTimersByTimeAsync(60_000)
      expect(refresh).toHaveBeenCalledOnce()
    } finally {
      vi.useRealTimers()
    }
  })

  it('archives opted-in inactive records without deleting provider history', async () => {
    const f = await fixture(async function* () {})
    const created = await f.service.createSession(f.directory)
    await f.service.configureRetention(created.id, { pinned: false, idleDays: 7 })
    await f.service.store.update(created.id, (session) => {
      session.updatedAt = '2026-01-01T00:00:00Z'
    })
    await f.service['refreshRetention']()
    expect(f.service.listSessions()).toEqual([])
    expect(f.service.listHistory()).toContainEqual(expect.objectContaining({ id: created.id, isOpen: false }))
    expect(f.deleteSession).not.toHaveBeenCalled()
  })

  it('waits for all fixture services to close before removing any directory', async () => {
    const first = await fixture(async function* () {})
    const second = await fixture(async function* () {})
    let releaseClose = () => {}
    const closing = new Promise<void>((resolve) => { releaseClose = resolve })
    const close = first.service.store.close.bind(first.service.store)
    const firstClose = vi.spyOn(first.service.store, 'close').mockImplementationOnce(async () => {
      await closing
      await close()
    })
    const secondClose = vi.spyOn(second.service.store, 'close')
    const cleanup = cleanupFixtures()
    try {
      await vi.waitFor(() => expect(firstClose).toHaveBeenCalledOnce())
      await vi.waitFor(() => expect(secondClose).toHaveBeenCalledOnce())
      await expect(access(first.directory)).resolves.toBeUndefined()
      await expect(access(second.directory)).resolves.toBeUndefined()
      releaseClose()
      await cleanup
      await expect(access(first.directory)).rejects.toMatchObject({ code: 'ENOENT' })
      await expect(access(second.directory)).rejects.toMatchObject({ code: 'ENOENT' })
    } finally {
      releaseClose()
      await cleanup
      await Promise.all([first.service.stop(), second.service.stop()])
      firstClose.mockRestore()
      secondClose.mockRestore()
    }
  })

  it('retains fixture directories and surfaces a rejected service shutdown', async () => {
    const first = await fixture(async function* () {})
    const second = await fixture(async function* () {})
    const failure = new Error('Synthetic shutdown failure')
    const stop = vi.spyOn(first.service, 'stop').mockRejectedValueOnce(failure)
    const otherStop = vi.spyOn(second.service, 'stop')
    try {
      await expect(cleanupFixtures()).rejects.toMatchObject({
        name: 'AggregateError', errors: [failure],
      })
      expect(otherStop).toHaveBeenCalledOnce()
      await expect(access(first.directory)).resolves.toBeUndefined()
      await expect(access(second.directory)).resolves.toBeUndefined()
    } finally {
      stop.mockRestore()
    }
  })

  it('waits for an aborted fixture query to settle before deleting its directory', async () => {
    let aborted = false
    let releaseTurn = () => {}
    const finishing = new Promise<void>((resolve) => { releaseTurn = resolve })
    const { directory, service } = await fixture(async function* (options) {
      yield textResult('fixture-session')[0]
      const signal = options.abortController!.signal
      await new Promise<void>((resolve) => {
        if (signal.aborted) resolve()
        else signal.addEventListener('abort', () => resolve(), { once: true })
      })
      aborted = true
      await finishing
    })
    const session = await service.createSession(directory, false, true, 'claude')
    await service.sendMessage(session.id, 'Synthetic active fixture query')
    const close = vi.spyOn(service.store, 'close')
    const cleanup = cleanupFixtures()
    try {
      await vi.waitFor(() => expect(aborted).toBe(true))
      expect(close).not.toHaveBeenCalled()
      await expect(access(directory)).resolves.toBeUndefined()
      releaseTurn()
      await cleanup
      expect(close).toHaveBeenCalledOnce()
      await expect(access(directory)).rejects.toMatchObject({ code: 'ENOENT' })
    } finally {
      releaseTurn()
      await cleanup
      await service.stop()
    }
  })

  it('persists streamed text after an aborted turn settles and before closing', async () => {
    let sessionId = ''
    let finishTurn = () => {}
    const finishing = new Promise<void>((resolve) => { finishTurn = resolve })
    let allowStream = () => {}
    const streaming = new Promise<void>((resolve) => { allowStream = resolve })
    let runs = 0
    const { directory, service } = await fixture(async function* (options) {
      runs += 1
      await streaming
      yield textResult(sessionId)[0]
      await new Promise<void>((resolve) => {
        options.abortController?.signal.addEventListener('abort', () => resolve(), { once: true })
      })
      await finishing
    })
    const created = await service.createSession(directory, false, true, 'claude')
    sessionId = created.id
    await service.sendMessage(sessionId, 'Keep the streamed answer')
    await service.store.enqueuePrompt(sessionId, {
      id: 'waiting', content: 'Do not start during shutdown',
      createdAt: '2026-09-05T00:00:00.000Z',
    })
    allowStream()
    await vi.waitFor(() =>
      expect(service.getSession(sessionId)?.messages.at(-1)?.content).toBe('Hello from Claude'),
    )
    const close = vi.spyOn(service.store, 'close')
    const stopped = service.stop()
    try {
      await Promise.resolve()
      expect(close).not.toHaveBeenCalled()
      await expect(service.sendMessage(sessionId, 'Not admitted during shutdown'))
        .rejects.toThrow('The session service is stopping')
    } finally {
      finishTurn()
      await stopped
    }
    const reloaded = new SessionStore(path.join(directory, 'state'))
    await reloaded.initialize()
    expect(reloaded.get(sessionId)?.messages.at(-1)).toMatchObject({
      content: 'Hello from Claude', streaming: false,
    })
    expect(reloaded.get(sessionId)?.queuedPrompts?.map((prompt) => prompt.id)).toEqual(['waiting'])
    expect(runs).toBe(1)
  })

  it('settles a starting turn without launching the provider after shutdown begins', async () => {
    let runs = 0
    const { directory, service, getSessionInfo } = await fixture(async function* () {
      runs += 1
      yield* []
    })
    const created = await service.createSession(directory, false, true, 'claude')
    let finishLookup = () => {}
    getSessionInfo.mockImplementationOnce(() =>
      new Promise((resolve) => { finishLookup = () => resolve(undefined) }),
    )
    const sending = expect(service.sendMessage(created.id, 'Pending startup'))
      .rejects.toThrow('The session service stopped before provider dispatch; the prompt was retained')
    await vi.waitFor(() => expect(getSessionInfo).toHaveBeenCalled())
    const close = vi.spyOn(service.store, 'close')
    const stopped = service.stop()
    try {
      await Promise.resolve()
      expect(close).not.toHaveBeenCalled()
    } finally {
      finishLookup()
      await Promise.all([sending, stopped])
    }
    expect(runs).toBe(0)
    const reloaded = new SessionStore(path.join(directory, 'state'))
    await reloaded.initialize()
    expect(reloaded.get(created.id)?.messages.every((message) => !message.streaming)).toBe(true)
  })

  it('creates, streams, resumes, configures, and deletes Claude sessions', async () => {
    let sessionId = ''
    const fixtureResult = await fixture(async function* () {
      yield* textResult(sessionId)
    })
    const { deleteSession, directory, queryCalls, service } = fixtureResult

    expect(service.providers()).toEqual([
      expect.objectContaining({
        id: 'claude',
        available: true,
        terminalBacked: false,
      }),
    ])
    const created = await service.createSession(
      directory,
      false,
      true,
      'claude',
    )
    sessionId = created.id
    expect(created).toMatchObject({
      provider: 'claude',
      status: 'idle',
      runtime: { contextTier: 'default' },
    })
    expect(created.runtime?.model).toBeUndefined()
    expect(created.runtime?.reasoningEffort).toBeUndefined()

    await service.sendMessage(sessionId, 'hello')
    await waitForIdle(service, sessionId)
    expect(service.getSession(sessionId)?.messages.find((message) => message.role === 'user'))
      .toMatchObject({ content: 'hello', deliveryConfirmed: true })
    expect(service.getSession(sessionId)?.messages.at(-1)).toMatchObject({
      role: 'assistant',
      content: 'Hello from Claude',
      streaming: false,
    })
    expect(queryCalls.at(-1)).toMatchObject({
      cwd: directory,
      sessionId,
      permissionMode: 'bypassPermissions',
    })
    expect(queryCalls.at(-1)?.model).toBeUndefined()
    expect(queryCalls.at(-1)?.effort).toBeUndefined()

    await service.sendMessage(sessionId, 'follow up')
    await waitForIdle(service, sessionId)
    expect(queryCalls.at(-1)).toMatchObject({ resume: sessionId })

    const configured = await service.configureRuntime(sessionId, {
      model: 'provider-model',
      reasoningEffort: 'low',
      contextTier: 'default',
      mode: 'plan',
    })
    expect(configured.runtime).toMatchObject({
      model: 'provider-model',
      reasoningEffort: 'low',
      mode: 'plan',
    })

    await service.deleteSession(sessionId)
    expect(deleteSession).toHaveBeenCalledWith(sessionId, { dir: directory })
    expect(service.getSession(sessionId)).toBeUndefined()
  })

  it('starts a new Claude session in the requested agent mode', async () => {
    let sessionId = ''
    const { directory, queryCalls, service } = await fixture(async function* () {
      yield* textResult(sessionId)
    })
    const created = await service.createSession(
      directory, false, true, 'claude', undefined, undefined, undefined, 'autopilot',
    )
    sessionId = created.id
    expect(created.runtime?.mode).toBe('autopilot')

    await service.sendMessage(sessionId, 'hello')
    await waitForIdle(service, sessionId)
    expect(queryCalls.at(-1)).toMatchObject({ sessionId, permissionMode: 'auto' })
  })

  it('uses requested Claude runtime defaults for a new session', async () => {
    const { directory, service } = await fixture(async function* () {})

    const created = await service.createSession(
      directory,
      false,
      true,
      'claude',
      'provider-model',
      'low',
      'default',
    )

    expect(created.runtime).toMatchObject({
      model: 'provider-model',
      reasoningEffort: 'low',
      contextTier: 'default',
    })
    await expect(service.providerRuntimeOptions('claude')).resolves.toEqual({
      models: [
        expect.objectContaining({
          id: 'provider-model',
          description: 'Efficient for routine tasks',
          reasoningEfforts: ['low', 'medium', 'high'],
        }),
      ],
    })
  })

  it('retries model discovery after a transient startup failure', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'claude-retry-test-'))
    directories.push(directory)
    let discoveryAttempts = 0
    const queryMock = vi.fn(() => {
      const handle = queryHandle(async function* () {})
      handle.supportedModels = async () => {
        discoveryAttempts += 1
        if (discoveryAttempts === 1) {
          throw new Error('Temporary discovery failure')
        }
        return models()
      }
      return handle
    })
    const authStatus = vi.fn(async () => ({ loggedIn: true }))
    const service = new ClaudeAgentService(
      new SessionStore(path.join(directory, 'state')),
      '/bin/true',
      {
        query: queryMock as ClaudeSdk['query'],
        deleteSession: vi.fn(async () => undefined),
        getSessionInfo: vi.fn(async () => undefined),
        renameSession: vi.fn(async () => undefined),
      },
      authStatus,
    )
    services.add(service)

    await service.start()
    expect(service.providers()).toEqual([
      expect.objectContaining({ id: 'claude', available: false }),
    ])

    await expect(service.providerRuntimeOptions('claude')).resolves.toEqual({
      models: [expect.objectContaining({ id: 'provider-model' })],
    })
    expect(authStatus).toHaveBeenCalledTimes(2)
    expect(service.providers()).toEqual([
      expect.objectContaining({ id: 'claude', available: true }),
    ])
  })

  it('discovers fresh Claude catalogs and recovers from a failed refresh', async () => {
    let availableModels = models()
    let discoveryError: Error | undefined
    const { directory, service } = await fixture(
      async function* () {},
      () => {
        if (discoveryError) {
          throw discoveryError
        }
        return availableModels
      },
    )

    try {
      const created = await service.createSession(directory, false, false, 'claude')
      const originalRuntime = { ...created.runtime }
      availableModels = [{
        ...models()[0],
        value: 'new-provider-model',
        displayName: 'New Provider Model',
      }]
      const refreshed = {
        models: [expect.objectContaining({ id: 'new-provider-model' })],
      }
      await expect(service.providerRuntimeOptions('claude')).resolves.toMatchObject(
        refreshed,
      )
      await expect(service.runtimeOptions(created.id)).resolves.toMatchObject(
        refreshed,
      )
      expect(service.getSession(created.id)?.runtime).toEqual(originalRuntime)

      discoveryError = new Error('Catalog refresh failed')
      await expect(service.runtimeOptions(created.id)).rejects.toThrow(
        'Catalog refresh failed',
      )
      discoveryError = undefined
      await expect(service.runtimeOptions(created.id)).resolves.toMatchObject(
        refreshed,
      )
    } finally {
      await service.stop()
    }
  })

  it.each([
    { tool: 'Bash', input: { command: 'git status', description: 'Inspect repository status' }, title: 'Bash: Inspect repository status' },
    { tool: 'Write', input: { file_path: 'preview.txt', content: 'Synthetic preview' }, title: 'Use Write' },
    { tool: 'Read', input: { file_path: 'preview.txt' }, title: 'Use Read' },
    { tool: 'mcp__preview_index__list_entries', input: { folder: 'samples' }, title: 'Use mcp__preview_index__list_entries' },
    { tool: 'WebFetch', input: { url: 'https://example.test/preview', prompt: 'Summarize the sample' }, title: 'Use WebFetch' },
    { tool: 'Memory', input: { fact: 'The preview index is read-only.' }, title: 'Use Memory' },
    { tool: 'check_preview', input: { name: 'synthetic preview' }, title: 'Use check_preview' },
  ])('round-trips a prompted Claude SDK $tool tool without persisting Allow once', async ({ tool, input, title }) => {
    let sessionId = ''
    const decisions: unknown[] = []
    const steps = (['allow-once', 'deny'] as const).map((choice, index) => {
      let advance = () => {}
      const hold = new Promise<void>((resolve) => { advance = resolve })
      return { choice, index, hold, advance }
    })
    const { directory, service } = await fixture(async function* (options) {
      for (const { index, hold } of steps) {
        decisions.push(await options.canUseTool!(tool, input, {
          signal: new AbortController().signal,
          toolUseID: `tool-${index}`,
          requestId: `permission-${index}`,
          suggestions: [{ type: 'addRules', rules: [{ toolName: tool }], behavior: 'allow', destination: 'session' }],
        }))
        await hold
      }
      yield* textResult(sessionId)
    })
    sessionId = (await service.createSession(directory, false, false, 'claude')).id
    await service.sendMessage(sessionId, 'Check the synthetic preview.')

    let previousId: string | undefined
    try {
      for (const { choice, advance } of steps) {
        const card = await vi.waitFor(() => {
          const pending = service.getSession(sessionId)?.pendingPermission
          expect(pending).toBeDefined()
          expect(pending!.requestId).not.toBe(previousId)
          return pending!
        })
        expect(card).toMatchObject({
          kind: tool, title,
          options: [
            { optionId: 'allow-once', kind: 'allow_once' },
            { optionId: 'deny', kind: 'reject_once' },
          ],
        })
        previousId = card.requestId
        const updated = await service.replyPermission(sessionId, card.requestId, choice)
        expect(updated).toMatchObject({ pendingPermission: undefined, status: 'running' })
        expect(service.getSession(sessionId)?.pendingPermission).toBeUndefined()
        advance()
      }
    } finally {
      for (const { advance } of steps) advance()
    }
    await waitForIdle(service, sessionId)
    expect(decisions).toEqual([
      { behavior: 'allow', updatedInput: input },
      { behavior: 'deny', message: 'User denied this tool request' },
    ])
    expect(service.getSession(sessionId)).toMatchObject({
      pendingPermission: undefined, runtime: { allowAllPermissions: false },
    })
  })

  it.each(['approve', 'request changes', 'provider abort', 'missing plan', 'image-only plan'] as const)(
    'settles a Claude ExitPlanMode callback with %s without granting tool permissions',
    async (action) => {
      let sessionId = ''
      const abort = new AbortController()
      const native = vi.fn()
      const plan = '# Review the release index\n\nKeep archived notes read-only.'
      let askQuestion: (() => Promise<unknown>) | undefined
      const input = {
        ...(action === 'missing plan' ? {} : { plan: action === 'image-only plan' ? '![](https://example.test/blank.png)' : plan }),
        allowedPrompts: [{ tool: 'Bash', prompt: 'Run commands without asking' }],
      }
      const { directory, service } = await fixture(async function* (options) {
        askQuestion = async () => options.canUseTool!('AskUserQuestion', {
          questions: [{ question: 'Other prompt', header: 'Fixture', multiSelect: false,
            options: [{ label: 'One', description: 'First' }, { label: 'Two', description: 'Second' }] }],
        }, { signal: abort.signal, toolUseID: 'other', requestId: 'other' })
        native(await options.canUseTool!('ExitPlanMode', input, {
          signal: abort.signal, toolUseID: 'plan-tool', requestId: 'native-plan',
        }))
        yield* textResult(sessionId)
      })
      sessionId = (await service.createSession(directory, false, true, 'claude')).id
      await service.sendMessage(sessionId, 'Review the index.')
      if (action === 'missing plan' || action === 'image-only plan') {
        await vi.waitFor(() => expect(native).toHaveBeenCalledWith(expect.objectContaining({ behavior: 'deny' })))
        expect(service.getSession(sessionId)?.pendingUserInput).toBeUndefined()
        await vi.waitFor(() => expect(service.getSession(sessionId)?.messages).toContainEqual(
          expect.objectContaining({ role: 'notice', content: expect.stringMatching(/no reviewable plan/i) }),
        ))
      } else {
        const card = await vi.waitFor(() => {
          const current = service.getSession(sessionId)?.pendingUserInput
          expect(current?.planApproval).toEqual({ provider: 'claude', markdown: plan, actions: ['approve_plan'] })
          return current!
        })
        expect(service.getSession(sessionId)?.pendingPermission).toBeUndefined()
        if (action === 'approve') {
          const answered = vi.fn()
          void askQuestion!().then(answered)
          await vi.waitFor(() => {
            expect(answered.mock.calls.length > 0 ||
              service.getSession(sessionId)?.pendingUserInput?.requestId !== card.requestId).toBe(true)
          })
          expect(answered).toHaveBeenCalledWith(expect.objectContaining({ behavior: 'deny' }))
          expect(service.getSession(sessionId)?.pendingUserInput).toEqual(card)
        }
        if (action === 'provider abort') abort.abort()
        else await service.replyUserInput(sessionId, card.requestId, action === 'approve'
          ? { action: 'accept', answer: '', wasFreeform: false, planAction: 'approve_plan' }
          : { action: 'decline', answer: 'Keep archives read-only.', wasFreeform: false })
        await vi.waitFor(() => expect(native).toHaveBeenCalledExactlyOnceWith(action === 'approve'
          ? { behavior: 'allow', updatedInput: { plan } }
          : action === 'request changes' ? { behavior: 'deny', message: 'Keep archives read-only.' }
            : expect.objectContaining({ behavior: 'deny' })))
        await vi.waitFor(() => expect(service.getSession(sessionId)?.pendingUserInput).toBeUndefined())
      }
      expect(service.getSession(sessionId)?.runtime?.allowAllPermissions).toBe(true)
    },
  )

  it('denies a Claude plan without waiting for its conversation notice to be saved', async () => {
    let id = ''
    let release = () => {}
    const blocked = new Promise<void>((resolve) => { release = resolve })
    const native = vi.fn()
    const { directory, service } = await fixture(async function* (options) {
      const update = service.store.updateIf.bind(service.store)
      vi.spyOn(service.store, 'updateIf').mockImplementationOnce(async (...args) => {
        await blocked
        return update(...args)
      })
      native(await options.canUseTool!('ExitPlanMode', {}, {
        signal: new AbortController().signal, requestId: 'native-plan', toolUseID: 'plan',
      }))
      yield* textResult(id)
    })
    id = (await service.createSession(directory, false, false, 'claude')).id
    vi.spyOn(service.store, 'confirmPromptDelivery').mockResolvedValue(undefined)
    try {
      await service.sendMessage(id, 'Review the preview.')
      await vi.waitFor(() => expect(native).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ behavior: 'deny' })))
    } finally {
      release()
    }
    await vi.waitFor(() => expect(service.getSession(id)?.messages).toContainEqual(
      expect.objectContaining({ role: 'notice', content: expect.stringMatching(/no reviewable plan/i) }),
    ))
  })

  const claudeOptionPrefix = 'Keep the archived preview index read-only while reviewing the synthetic sample. '.repeat(5)
  it.each([
    { scenario: 'offered choice', choices: ['PostgreSQL', 'SQLite'], answer: 'PostgreSQL', wasFreeform: false },
    { scenario: 'free text', choices: ['PostgreSQL', 'SQLite'], answer: 'Use a synthetic snapshot instead.', wasFreeform: true },
    {
      scenario: 'long offered choice',
      choices: [`${claudeOptionPrefix}Report only missing entries.`, `${claudeOptionPrefix}Report only stale entries.`],
      answer: `${claudeOptionPrefix}Report only stale entries.`,
      wasFreeform: false,
    },
  ])('round-trips a Claude SDK ask-user $scenario without changing the answer', async ({ choices, answer, wasFreeform }) => {
    let sessionId = ''
    const question = 'Which database?'
    const input = {
      questions: [{
        question, header: 'Database', multiSelect: false,
        options: choices.map((label) => ({ label, description: 'Synthetic option' })),
      }],
    }
    let decision: unknown
    let finish = () => {}
    const holdTurn = new Promise<void>((resolve) => { finish = resolve })
    const { directory, service } = await fixture(async function* (options) {
      decision = await options.canUseTool!('AskUserQuestion', input, {
        signal: new AbortController().signal, toolUseID: 'tool-question', requestId: 'permission-question',
      })
      await holdTurn
      yield* textResult(sessionId)
    })
    sessionId = (await service.createSession(directory, false, true, 'claude')).id
    await service.sendMessage(sessionId, 'Choose a database.')
    try {
      await vi.waitFor(() => expect(service.getSession(sessionId)?.pendingUserInput).toMatchObject({
        question, choices, allowFreeform: true,
      }))
      const card = service.getSession(sessionId)!.pendingUserInput!
      if (!wasFreeform) {
        await expect(service.replyUserInput(sessionId, card.requestId, {
          answer: 'Not an offered option',
          wasFreeform: false,
        })).rejects.toMatchObject({ statusCode: 400, message: expect.stringContaining('Unknown option') })
        expect(service.getSession(sessionId)?.pendingUserInput?.requestId).toBe(card.requestId)
      }
      const updated = await service.replyUserInput(sessionId, card.requestId, { answer, wasFreeform })
      expect(updated).toMatchObject({ pendingUserInput: undefined, status: 'running' })
      expect(service.getSession(sessionId)?.pendingUserInput).toBeUndefined()
    } finally {
      finish()
    }
    await waitForIdle(service, sessionId)
    expect(decision).toEqual({
      behavior: 'allow',
      updatedInput: { ...input, answers: { [question]: answer } },
    })
    expect(service.getSession(sessionId)?.pendingUserInput).toBeUndefined()
  })

  it.each(['Bash', 'AskUserQuestion'] as const)(
    'clears a provider-aborted %s card before the turn ends',
    async (tool) => {
      const request = new AbortController()
      let sessionId = ''
      let decision: unknown
      let finish!: () => void
      const holdTurn = new Promise<void>((resolve) => { finish = resolve })
      const { directory, service } = await fixture(async function* (options) {
        decision = await options.canUseTool?.(tool, tool === 'Bash'
          ? { command: 'git status' }
          : { questions: [
              { question: 'Which folder?', options: [{ label: 'Docs' }] },
              { question: 'Which format?', options: [{ label: 'Text' }] },
            ] }, {
          signal: request.signal, toolUseID: 'tool-prompt', requestId: 'native-prompt',
        })
        await holdTurn
        yield* textResult(sessionId)
      })
      const { id } = await service.createSession(directory, false, false, 'claude')
      sessionId = id
      const key = tool === 'Bash' ? 'pendingPermission' : 'pendingUserInput'
      try {
        await service.sendMessage(id, 'Check the notes')
        await vi.waitFor(() => expect(service.getSession(id)?.[key]).toBeDefined())
        if (tool === 'AskUserQuestion') {
          const first = service.getSession(id)!.pendingUserInput!
          const next = await service.replyUserInput(id, first.requestId, { answer: 'Docs', wasFreeform: false })
          expect(next.pendingUserInput?.question).toBe('Which format?')
        }
        const promptId = service.getSession(id)![key]!.requestId
        vi.spyOn(service.store, 'updateIf').mockRejectedValueOnce(new Error('Fixture storage unavailable'))
        request.abort()
        await vi.waitFor(() => {
          expect(decision).toMatchObject({ behavior: 'deny' })
          expect(service.getSession(id)?.[key]).toBeUndefined()
        })
        expect(service.getSession(id)?.status).toBe('running')
        const reply = tool === 'Bash'
          ? service.replyPermission(id, promptId, 'allow-once')
          : service.replyUserInput(id, promptId, { answer: 'Text', wasFreeform: false })
        await expect(reply).rejects.toThrow('no longer pending')
      } finally {
        finish()
      }
      await waitForIdle(service, id)
    },
  )

  const mcpFormRequest = {
    serverName: 'preview-index',
    mode: 'form' as const,
    message: 'Which preview should I read?',
    requestedSchema: {
      type: 'object',
      properties: {
        target: { type: 'string', title: 'Preview', enum: ['Graphite', 'Light'] },
        includeNotes: { type: 'boolean', title: 'Include notes' },
        label: { type: 'string', title: 'Short label', minLength: 1, maxLength: 1 },
      },
      required: ['target', 'includeNotes', 'label'],
    },
  }

  const minimumBodySchema = (tail: number, copies: Record<string, unknown>) => {
    const notes = Array.from({ length: 52 }, (_, i) => `note${i}`)
    return {
      type: 'object',
      required: [...notes, 'tail', 'copies'],
      properties: {
        ...Object.fromEntries(notes.map((name) => [name, { type: 'string', minLength: 20_000 }])),
        tail: { type: 'string', minLength: tail },
        copies,
      },
    }
  }

  it.each(['accept', 'decline', 'cancel', 'provider abort', 'Stop', 'timeout', 'shutdown', 'failed clear'] as const)(
    'settles a Claude MCP form through %s without answering a different request',
    async (action) => {
      const request = new AbortController()
      let sessionId = ''
      let finishTurn = () => {}
      const held = new Promise<void>((resolve) => { finishTurn = resolve })
      const native = vi.fn()
      const { directory, service } = await fixture(async function* (options) {
        native(await (options.onElicitation?.(mcpFormRequest, {
          signal: request.signal, requestId: 'native-form',
        }) ?? { action: 'decline' }))
        await held
        yield* textResult(sessionId)
      })
      sessionId = (await service.createSession(directory, false, false, 'claude')).id
      const other = (await service.createSession(directory, false, false, 'claude')).id
      try {
        if (action === 'timeout') vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
        await service.sendMessage(sessionId, 'Review the sample.')
        const card = await vi.waitFor(() => {
          const current = service.getSession(sessionId)
          expect(current?.pendingUserInput).toMatchObject({
            question: mcpFormRequest.message, allowFreeform: false, mcpServerName: 'preview-index',
            form: { fields: [
              { name: 'target', required: true, options: [{ value: 'Graphite' }, { value: 'Light' }] },
              { name: 'includeNotes', required: true, type: 'boolean' },
              { name: 'label', required: true, type: 'string', maxLength: 1 },
            ] },
          })
          expect(current?.status).toBe('waiting')
          return current!.pendingUserInput!
        })
        expect(service.listSessions().find(({ id }) => id === sessionId)?.pendingUserInput).toEqual(card)
        expect(service.getSession(sessionId)?.messages.find(({ role }) => role === 'user')?.deliveryConfirmed).toBe(true)
        const reply = { answer: '', wasFreeform: false, values: { target: 'Light', includeNotes: false, label: '🙂' } }
        await expect(service.replyUserInput(other, card.requestId, reply)).rejects.toMatchObject({ statusCode: 409 })
        await expect(service.replyUserInput(sessionId, 'native-form', reply)).rejects.toThrow('no longer pending')
        expect(native).not.toHaveBeenCalled()
        expect(service.getSession(sessionId)?.pendingUserInput).toEqual(card)
        if (action === 'accept') {
          await expect(service.replyUserInput(sessionId, card.requestId, {
            ...reply, values: { target: 'Unlisted' },
          })).rejects.toMatchObject({ statusCode: 400 })
          expect(service.getSession(sessionId)?.pendingUserInput).toEqual(card)
        }

        let stopping: Promise<void> | undefined
        if (action === 'provider abort') request.abort()
        else if (action === 'Stop') await service.cancel(sessionId)
        else if (action === 'timeout') await vi.advanceTimersByTimeAsync(300_000)
        else if (action === 'shutdown') stopping = service.stop()
        else if (action === 'failed clear') {
          vi.spyOn(service.store, 'updateIf').mockRejectedValueOnce(new Error('Fixture storage unavailable'))
          await expect(service.replyUserInput(sessionId, card.requestId, reply)).rejects.toThrow('Fixture storage unavailable')
        }
        else {
          const updated = await service.replyUserInput(sessionId, card.requestId, { ...reply, action })
          expect(updated.pendingUserInput).toBeUndefined()
        }
        await vi.waitFor(() => expect(native).toHaveBeenCalledExactlyOnceWith(
          action === 'accept' ? { action: 'accept', content: reply.values } : { action: 'decline' },
        ))
        if (action === 'shutdown') {
          finishTurn()
          await stopping
          const reopened = new SessionStore(path.join(directory, 'state'))
          await reopened.initialize()
          try {
            expect(reopened.get(sessionId)?.pendingUserInput).toBeUndefined()
          } finally {
            await reopened.close()
          }
        } else {
          await vi.waitFor(() => expect(service.getSession(sessionId)?.pendingUserInput).toBeUndefined())
          await expect(service.replyUserInput(sessionId, card.requestId, reply)).rejects.toThrow('no longer pending')
        }
      } finally {
        finishTurn()
        vi.useRealTimers()
      }
    },
  )

  it.each([
    ['URL elicitation', { ...mcpFormRequest, mode: 'url' as const, url: 'https://example.test/authorize' }],
    ['a nested schema', { ...mcpFormRequest, requestedSchema: { properties: { external: { type: 'object' } } } }],
    ['a field rule the card cannot enforce', { ...mcpFormRequest, requestedSchema: {
      type: 'object', properties: { target: { type: 'string', pattern: '^preview-' } },
    } }],
    ['a date-time without a time-zone control', { ...mcpFormRequest, requestedSchema: {
      type: 'object', properties: { start: { type: 'string', format: 'date-time' } },
    } }],
    ['a checklist without offered choices', { ...mcpFormRequest, requestedSchema: {
      type: 'object', properties: { targets: { type: 'array', items: { type: 'string' } } },
    } }],
    ['a checklist exceeding the reply API limit', { ...mcpFormRequest, requestedSchema: {
      type: 'object', required: ['targets'], properties: {
        targets: { type: 'array', minItems: 33, items: { type: 'string', enum: Array.from({ length: 33 }, (_, i) => `Preview ${i}`) } },
      },
    } }],
    ['an empty field key', { ...mcpFormRequest, requestedSchema: {
      type: 'object', required: [''], properties: { '': { type: 'string', title: 'Unnamed' } },
    } }],
    ['a required zero-length string', { ...mcpFormRequest, requestedSchema: {
      type: 'object', required: ['label'], properties: { label: { type: 'string', maxLength: 0 } },
    } }],
    ['a required string minimum above the reply limit', { ...mcpFormRequest, requestedSchema: {
      type: 'object', required: ['label'], properties: { label: { type: 'string', minLength: 20_001 } },
    } }],
    ['a required string choice above the reply limit', { ...mcpFormRequest, requestedSchema: {
      type: 'object', required: ['label'], properties: {
        label: { type: 'string', enum: ['🙂'.repeat(10_001)] },
      },
    } }],
    ['a required checklist choice above the reply limit', { ...mcpFormRequest, requestedSchema: {
      type: 'object', required: ['labels'], properties: {
        labels: { type: 'array', minItems: 2, items: { type: 'string', enum: ['Preview', '🙂'.repeat(10_001)] } },
      },
    } }],
    ['a required choice with no value within its character limits', { ...mcpFormRequest, requestedSchema: {
      type: 'object', required: ['label'], properties: {
        label: { type: 'string', minLength: 2, maxLength: 3, enum: ['🙂', 'Long'] },
      },
    } }],
    ['a minimum reply exceeding the JSON body limit', { ...mcpFormRequest, requestedSchema: {
      type: 'object',
      required: Array.from({ length: 53 }, (_, i) => `note${i}`),
      properties: Object.fromEntries(Array.from({ length: 53 }, (_, i) => [`note${i}`, {
        type: 'string', minLength: 20_000,
      }])),
    } }],
    ['a minimum reply one byte over the limit with a bounded integer', {
      ...mcpFormRequest, requestedSchema: minimumBodySchema(7893, {
        type: 'integer', minimum: 123_450, maximum: 123_499,
      }),
    }],
  ])('explicitly declines unsupported Claude MCP %s without publishing a card', async (_label, input) => {
    let sessionId = ''
    const native = vi.fn()
    const { directory, service } = await fixture(async function* (options) {
      native(await options.onElicitation?.(input, { signal: new AbortController().signal, requestId: 'native-form' }))
      yield* textResult(sessionId)
    })
    sessionId = (await service.createSession(directory, false, false, 'claude')).id
    const events: unknown[] = []
    service.on('event', (event) => events.push(event))
    await service.sendMessage(sessionId, 'Read the preview.')
    await vi.waitFor(() => {
      expect(Boolean(service.getSession(sessionId)?.pendingUserInput) || native.mock.calls.length > 0).toBe(true)
    })
    expect(Boolean(service.getSession(sessionId)?.pendingUserInput)).toBe(false)
    await waitForIdle(service, sessionId)
    expect(native).toHaveBeenCalledExactlyOnceWith({ action: 'decline' })
    expect(events).toContainEqual(expect.objectContaining({ type: 'error', sessionId, message: expect.stringMatching(/unsupported/i) }))
    expect(events).not.toContainEqual(expect.objectContaining({
      type: 'session.upserted', session: expect.objectContaining({ pendingUserInput: expect.anything() }),
    }))
  })

  it('lets a Claude MCP form be answered after omitting oversized choices and defaults', async () => {
    let sessionId = ''
    const native = vi.fn()
    const oversized = '🙂'.repeat(10_001)
    const { directory, service } = await fixture(async function* (options) {
      native(await options.onElicitation!({
        ...mcpFormRequest,
        requestedSchema: {
          type: 'object', required: ['note', 'labels', 'target'], properties: {
            note: { type: 'string', default: oversized },
            labels: { type: 'array', default: [oversized], items: { type: 'string', enum: [oversized, 'Preview'] } },
            target: { type: 'string', minLength: 2, maxLength: 7, default: oversized,
              enum: [oversized, 'S', 'Summary', 'Full report'] },
            format: { type: 'string', default: 'short' },
          },
        },
      }, { signal: new AbortController().signal, requestId: 'native-form' }))
      yield* textResult(sessionId)
    })
    sessionId = (await service.createSession(directory, false, false, 'claude')).id
    await service.sendMessage(sessionId, 'Read the preview.')
    await vi.waitFor(() => {
      expect(Boolean(service.getSession(sessionId)?.pendingUserInput) || native.mock.calls.length > 0).toBe(true)
    })
    const card = service.getSession(sessionId)?.pendingUserInput
    expect(card?.form?.fields).toMatchObject([
      { name: 'note', required: true },
      { name: 'labels', required: true, options: [{ value: 'Preview' }] },
      { name: 'target', required: true, options: [{ value: 'Summary' }] },
      { name: 'format', default: 'short' },
    ])
    for (const field of card!.form!.fields.slice(0, 3)) expect(field).not.toHaveProperty('default')
    const values = { note: 'Review the summary', labels: ['Preview'], target: 'Summary', format: 'short' }
    await service.replyUserInput(sessionId, card!.requestId, { answer: '', wasFreeform: false, values })
    await vi.waitFor(() => expect(native).toHaveBeenCalledExactlyOnceWith({ action: 'accept', content: values }))
  })

  it.each<[string, Record<string, unknown>, Record<string, UserInputFieldValue>]>([
    ['a hidden checklist default', {
      labels: { type: 'array', maxItems: 1, default: [' Retired '], items: { type: 'string', enum: ['Preview'] } },
    }, { labels: ['Preview'] }],
    ['an invalid date default', {
      start: { type: 'string', format: 'date', default: '2025-02-29' },
      end: { type: 'string', format: 'date', default: '2024-02-29' },
    }, { end: '2024-02-29' }],
    ['a hidden multiline default', {
      note: { type: 'string', default: 'First line\r\nSecond line' },
    }, {}],
  ])('does not send %s that the Claude MCP control cannot display', async (_label, properties, values) => {
    let sessionId = ''
    const native = vi.fn()
    const { directory, service } = await fixture(async function* (options) {
      native(await options.onElicitation!({
        ...mcpFormRequest,
        requestedSchema: { type: 'object', properties },
      }, { signal: new AbortController().signal, requestId: 'native-form' }))
      yield* textResult(sessionId)
    })
    sessionId = (await service.createSession(directory, false, false, 'claude')).id
    await service.sendMessage(sessionId, 'Read the preview.')
    const card = await vi.waitFor(() => {
      const current = service.getSession(sessionId)?.pendingUserInput
      expect(current?.form?.fields).toHaveLength(Object.keys(properties).length)
      return current!
    })
    expect(card.form!.fields[0]).not.toHaveProperty('default')
    if ('end' in properties) expect(card.form!.fields[1]).toMatchObject({ default: '2024-02-29' })
    await service.replyUserInput(sessionId, card.requestId, { answer: '', wasFreeform: false, values })
    await vi.waitFor(() => expect(native).toHaveBeenCalledExactlyOnceWith({ action: 'accept', content: values }))
  })

  it.each([
    ['date', '2025-02-29', '2024-02-29'],
    ['email', 'not-an-email', 'preview@example.test'],
    ['email', 'preview@[127.0.0.1]', 'preview@example.test'],
    ['uri', 'relative/preview', 'urn:preview:summary'],
    ['uri', 'https://example.test/%ZZ', 'https://example.test/a%20b'],
    ['uri', 'https:example.test/preview', 'https://example.test/preview'],
  ])('rejects a malformed Claude MCP %s reply without clearing the card', async (format, invalid, valid) => {
    let sessionId = ''
    const native = vi.fn()
    const { directory, service } = await fixture(async function* (options) {
      native(await options.onElicitation!({
        ...mcpFormRequest,
        requestedSchema: {
          type: 'object', required: ['value'], properties: { value: { type: 'string', format } },
        },
      }, { signal: new AbortController().signal, requestId: 'native-form' }))
      yield* textResult(sessionId)
    })
    sessionId = (await service.createSession(directory, false, false, 'claude')).id
    await service.sendMessage(sessionId, 'Read the preview.')
    const card = await vi.waitFor(() => {
      const current = service.getSession(sessionId)?.pendingUserInput
      expect(current?.form?.fields).toMatchObject([{ name: 'value', format }])
      return current!
    })
    const input = { answer: '', wasFreeform: false }
    await expect(service.replyUserInput(sessionId, card.requestId, {
      ...input, values: { value: invalid },
    })).rejects.toMatchObject({ statusCode: 400 })
    expect(service.getSession(sessionId)?.pendingUserInput).toEqual(card)
    await service.replyUserInput(sessionId, card.requestId, { ...input, values: { value: valid } })
    await vi.waitFor(() => expect(native).toHaveBeenCalledExactlyOnceWith({ action: 'accept', content: { value: valid } }))
  })

  it.each<[string, Record<string, unknown>, unknown, Record<string, UserInputFieldValue> | undefined]>([
    ['the tightest numeric reply fits the JSON body limit', minimumBodySchema(7895, {
      type: 'number', minimum: 0.112345678901, maximum: 0.25,
    }), undefined, undefined],
    ['all choices on an optional field are unusable', {
      type: 'object', required: ['note'], properties: {
        note: { type: 'string' },
        tone: { type: 'string', minLength: 2, enum: ['a'] },
      },
    }, [{ name: 'note' }], undefined],
    ['optional text fields have impossible length limits', {
      type: 'object', required: ['note'], properties: {
        note: { type: 'string' },
        details: { type: 'string', minLength: 20_001 },
        start: { type: 'string', format: 'date', minLength: 11 },
        end: { type: 'string', format: 'date', maxLength: 9 },
      },
    }, [{ name: 'note' }], undefined],
    ['an optional text field has a valid empty default', {
      type: 'object', properties: { note: { type: 'string', maxLength: 0, default: '' } },
    }, [{ name: 'note', maxLength: 0, default: '' }], { note: '' }],
    ['an email choice has a quoted local part', {
      type: 'object', required: ['email'], properties: {
        email: { type: 'string', format: 'email', enum: ['"a b"@example.test', 'preview@example.test'] },
      },
    }, [{ name: 'email', options: [{ value: '"a b"@example.test' }, { value: 'preview@example.test' }] }],
    { email: '"a b"@example.test' }],
    ['the only valid email choice has an IPv4 domain literal', {
      type: 'object', required: ['email'], properties: {
        email: { type: 'string', format: 'email', enum: ['user@[127.0.0.1]', 'user@[300.0.0.1]'] },
      },
    }, [{ name: 'email', options: [{ value: 'user@[127.0.0.1]' }] }], { email: 'user@[127.0.0.1]' }],
    ['a quoted email choice has an IPv6 domain literal', {
      type: 'object', required: ['email'], properties: {
        email: { type: 'string', format: 'email', enum: [
          '"a b"@[IPv6:2001:db8::1]', '"a b"@[IPv6:2001::db8::1]', '"a b"@[IPv6:fe80::1%test]',
        ] },
      },
    }, [{ name: 'email', options: [{ value: '"a b"@[IPv6:2001:db8::1]' }] }], { email: '"a b"@[IPv6:2001:db8::1]' }],
  ])('publishes a Claude MCP form when %s', async (_label, requestedSchema, fields, values) => {
    let sessionId = ''
    const native = vi.fn()
    const { directory, service } = await fixture(async function* (options) {
      native(await options.onElicitation!({ ...mcpFormRequest, requestedSchema }, {
        signal: new AbortController().signal, requestId: 'native-form',
      }))
      yield* textResult(sessionId)
    })
    sessionId = (await service.createSession(directory, false, false, 'claude')).id
    await service.sendMessage(sessionId, 'Read the preview.')
    await vi.waitFor(() => {
      expect(Boolean(service.getSession(sessionId)?.pendingUserInput) || native.mock.calls.length > 0).toBe(true)
    })
    const card = service.getSession(sessionId)?.pendingUserInput
    expect(card).toBeDefined()
    if (fields) expect(card!.form!.fields).toMatchObject(fields)
    if (values) {
      await service.replyUserInput(sessionId, card!.requestId, { answer: '', wasFreeform: false, values })
      await vi.waitFor(() => expect(native).toHaveBeenCalledExactlyOnceWith({ action: 'accept', content: values }))
    }
  })

  it.each(['provider cancellation', 'duplicate reply'] as const)('settles a saved Claude MCP form correctly when it races a %s', async (race) => {
    const request = new AbortController()
    let sessionId = ''
    let finishTurn = () => {}
    let finishWrite = () => {}
    const held = new Promise<void>((resolve) => { finishTurn = resolve })
    const saveReceipt = new Promise<void>((resolve) => { finishWrite = resolve })
    const native = vi.fn()
    const { directory, service } = await fixture(async function* (options) {
      native(await options.onElicitation!(mcpFormRequest, { signal: request.signal, requestId: 'native-form' }))
      await held
      yield* textResult(sessionId)
    })
    sessionId = (await service.createSession(directory, false, false, 'claude')).id
    try {
      await service.sendMessage(sessionId, 'Review the sample.')
      await vi.waitFor(() => expect(service.getSession(sessionId)?.pendingUserInput).toBeDefined())
      const card = service.getSession(sessionId)!.pendingUserInput!
      const updates: Array<string | undefined> = []
      service.on('event', (event) => {
        if (event.type === 'session.upserted' && event.session.id === sessionId) {
          updates.push(event.session.pendingUserInput?.requestId)
        }
      })
      const write = service.store.updateIf.bind(service.store)
      vi.spyOn(service.store, 'updateIf').mockImplementationOnce(async (...args) => {
        const updated = await write(...args)
        await saveReceipt
        return updated
      })
      const input = {
        answer: '', wasFreeform: false, values: { target: 'Light', includeNotes: false, label: 'x' },
      }
      const reply = service.replyUserInput(sessionId, card.requestId, input).catch((error: unknown) => error)
      await vi.waitFor(() => expect(service.getSession(sessionId)?.pendingUserInput).toBeUndefined())
      if (race === 'provider cancellation') request.abort()
      else {
        await expect(service.replyUserInput(sessionId, card.requestId, input)).rejects.toMatchObject({ statusCode: 409 })
        expect(native).not.toHaveBeenCalled()
      }
      finishWrite()
      if (race === 'provider cancellation') {
        expect(await reply).toMatchObject({ statusCode: 409 })
        expect(native).toHaveBeenCalledExactlyOnceWith({ action: 'decline' })
      } else {
        expect(await reply).toMatchObject({ id: sessionId, pendingUserInput: undefined })
        expect(native).toHaveBeenCalledExactlyOnceWith({ action: 'accept', content: input.values })
      }
      await vi.waitFor(() => expect(updates).toContain(undefined))
      expect(updates).not.toContain(card.requestId)
    } finally {
      finishWrite()
      finishTurn()
    }
  })

  it('publishes the next Claude MCP form after an aborted card clears', async () => {
    const first = new AbortController()
    let sessionId = ''
    let finishWrite = () => {}
    const held = new Promise<void>((resolve) => { finishWrite = resolve })
    const replies = vi.fn()
    const next = vi.fn()
    const { directory, service } = await fixture(async function* (options) {
      replies(await options.onElicitation!(mcpFormRequest, { signal: first.signal, requestId: 'native-form' }))
      next()
      replies(await options.onElicitation!({ ...mcpFormRequest, message: 'Select the next preview.' }, {
        signal: new AbortController().signal, requestId: 'another-native-form',
      }))
      yield* textResult(sessionId)
    })
    sessionId = (await service.createSession(directory, false, false, 'claude')).id
    try {
      await service.sendMessage(sessionId, 'Review the samples.')
      await vi.waitFor(() => expect(service.getSession(sessionId)?.pendingUserInput).toBeDefined())
      const oldId = service.getSession(sessionId)!.pendingUserInput!.requestId
      const update = service.store.updateIf.bind(service.store)
      vi.spyOn(service.store, 'updateIf').mockImplementationOnce(async (...args) => {
        await held
        return update(...args)
      })
      first.abort()
      await vi.waitFor(() => expect(next).toHaveBeenCalledOnce())
      expect(service.getSession(sessionId)?.pendingUserInput?.requestId).toBe(oldId)
      expect(replies.mock.calls).toEqual([[{ action: 'decline' }]])
      finishWrite()
      await vi.waitFor(() => expect(service.getSession(sessionId)?.pendingUserInput?.question).toBe('Select the next preview.'))
      const requestId = service.getSession(sessionId)!.pendingUserInput!.requestId
      expect(requestId).not.toBe(oldId)
      await service.replyUserInput(sessionId, requestId, { action: 'decline', answer: '', wasFreeform: false })
      await waitForIdle(service, sessionId)
      expect(replies.mock.calls).toEqual([[{ action: 'decline' }], [{ action: 'decline' }]])
    } finally {
      finishWrite()
    }
  })

  it('handles rename, clear, and delete before Claude creates a transcript', async () => {
    const fixtureResult = await fixture(async function* () {})
    const {
      deleteSession,
      directory,
      renameSession,
      service,
    } = fixtureResult
    const created = await service.createSession(
      directory,
      false,
      true,
      'claude',
    )

    renameSession.mockRejectedValueOnce(
      new Error('Session not found in any project directory'),
    )
    const renamed = await service.renameSession(created.id, 'Fresh Claude')
    expect(renamed.title).toBe('Fresh Claude')

    const removals: unknown[] = []
    service.on('event', (event) => {
      if (event.type === 'session.removed') {
        removals.push(event)
      }
    })

    deleteSession.mockRejectedValueOnce(new Error('Session not found'))
    const cleared = await service.clearConversation(created.id)
    expect(cleared.id).not.toBe(created.id)
    expect(cleared.messages).toEqual([])
    // Clearing replaces a session here as it does for Copilot, so every
    // client can move its state across rather than discard it.
    expect(removals).toEqual([
      { type: 'session.removed', sessionId: created.id, replacedBy: cleared.id },
    ])

    deleteSession.mockRejectedValueOnce(new Error('Session not found'))
    await service.deleteSession(cleared.id)
    expect(service.getSession(cleared.id)).toBeUndefined()
  })

  it('starts a new provider session after a failed first turn', async () => {
    let sessionId = ''
    let turn = 0
    const fixtureResult = await fixture(async function* () {
      turn += 1
      if (turn === 1) {
        yield {
          type: 'result',
          subtype: 'error_during_execution',
          is_error: true,
          errors: ['First turn failed'],
          modelUsage: {},
          session_id: sessionId,
        } as unknown as SDKMessage
        return
      }
      yield* textResult(sessionId)
    })
    const { directory, getSessionInfo, queryCalls, service } = fixtureResult
    getSessionInfo.mockResolvedValue(undefined)
    const created = await service.createSession(
      directory,
      false,
      true,
      'claude',
    )
    sessionId = created.id

    await service.sendMessage(sessionId, 'first')
    await vi.waitFor(() =>
      expect(service.getSession(sessionId)?.status).toBe('error'),
    )
    expect(service.getSession(sessionId)?.messages.find((message) => message.content === 'first')?.deliveryConfirmed)
      .toBeUndefined()
    await service.sendMessage(sessionId, 'retry')
    await waitForIdle(service, sessionId)
    expect(service.getSession(sessionId)?.messages.find((message) => message.content === 'retry')?.deliveryConfirmed)
      .toBe(true)

    const runOptions = queryCalls.filter(
      (options) => options.sessionId || options.resume,
    )
    expect(runOptions).toHaveLength(2)
    expect(runOptions[0]).toMatchObject({ sessionId })
    expect(runOptions[0].resume).toBeUndefined()
    expect(runOptions[1]).toMatchObject({ sessionId })
    expect(runOptions[1].resume).toBeUndefined()
  })

  it('treats the real SDK missing-transcript message as already deleted', async () => {
    const { deleteSession, directory, service } = await fixture(
      async function* () {},
    )
    const created = await service.createSession(directory, false, true, 'claude')
    // The exact message @anthropic-ai/claude-agent-sdk throws for a session
    // that never wrote a transcript.
    deleteSession.mockRejectedValue(
      new Error(
        `Session ${created.id} not found in project directory for ${directory}`,
      ),
    )

    const cleared = await service.clearConversation(created.id)
    expect(cleared.messages).toEqual([])
    await expect(service.deleteSession(cleared.id)).resolves.toBeUndefined()
    expect(service.getSession(cleared.id)).toBeUndefined()
  })

  it('still reports unexpected provider errors when deleting a session', async () => {
    const { deleteSession, directory, service } = await fixture(
      async function* () {},
    )
    const created = await service.createSession(directory, false, true, 'claude')
    deleteSession.mockRejectedValue(new Error('disk exploded'))

    await expect(service.deleteSession(created.id)).rejects.toThrow(
      'disk exploded',
    )
    expect(service.getSession(created.id)).toBeUndefined()
  })

  it('collects multi-select answers as a comma-separated string', async () => {
    let sessionId = ''
    const fixtureResult = await fixture(async function* (options) {
      const decision = await options.canUseTool?.(
        'AskUserQuestion',
        {
          questions: [
            {
              question: 'Which features?',
              header: 'Features',
              options: [
                { label: 'Search', description: 'Full text search' },
                { label: 'Export', description: 'CSV export' },
                { label: 'Webhooks', description: 'Outbound webhooks' },
              ],
              multiSelect: true,
            },
          ],
        },
        {
          signal: new AbortController().signal,
          toolUseID: 'tool-multi',
          requestId: 'permission-multi',
        },
      )
      expect(decision).toMatchObject({
        behavior: 'allow',
        updatedInput: {
          answers: { 'Which features?': 'Search, Webhooks' },
        },
      })
      yield* textResult(sessionId)
    })
    const { directory, service } = fixtureResult
    const created = await service.createSession(directory, false, true, 'claude')
    sessionId = created.id

    await service.sendMessage(sessionId, 'pick features')
    await vi.waitFor(() =>
      expect(service.getSession(sessionId)?.pendingUserInput).toBeDefined(),
    )
    const request = service.getSession(sessionId)?.pendingUserInput
    expect(request).toMatchObject({
      question: 'Which features?',
      multiSelect: true,
    })

    await service.replyUserInput(sessionId, request?.requestId || '', {
      answer: 'Search, Webhooks',
      wasFreeform: false,
      answers: ['Search', 'Webhooks'],
    })
    await waitForIdle(service, sessionId)
  })

  it('rejects multi-select answers that are not offered options', async () => {
    let sessionId = ''
    const fixtureResult = await fixture(async function* (options) {
      await options.canUseTool?.(
        'AskUserQuestion',
        {
          questions: [
            {
              question: 'Which features?',
              header: 'Features',
              options: [
                { label: 'Search', description: 'Full text search' },
                { label: 'Export', description: 'CSV export' },
              ],
              multiSelect: true,
            },
          ],
        },
        {
          signal: new AbortController().signal,
          toolUseID: 'tool-multi-invalid',
          requestId: 'permission-multi-invalid',
        },
      )
      yield* textResult(sessionId)
    })
    const { directory, service } = fixtureResult
    const created = await service.createSession(directory, false, true, 'claude')
    sessionId = created.id

    await service.sendMessage(sessionId, 'pick features')
    await vi.waitFor(() =>
      expect(service.getSession(sessionId)?.pendingUserInput).toBeDefined(),
    )
    const request = service.getSession(sessionId)?.pendingUserInput

    await expect(
      service.replyUserInput(sessionId, request?.requestId || '', {
        answer: 'Search, Telemetry',
        wasFreeform: false,
        answers: ['Search', 'Telemetry'],
      }),
    ).rejects.toThrow('Unknown option: Telemetry')
  })

  it('refuses a send during a running turn as definite, so a caller can queue it instead', async () => {
    let finish = () => {}
    const finishing = new Promise<void>((resolve) => { finish = resolve })
    const { directory, service } = await fixture(async function* () {
      yield textResult('fixture-session')[0]
      await finishing
    })
    const session = await service.createSession(directory, false, true, 'claude')
    try {
      await service.sendMessage(session.id, 'First turn')
      await vi.waitFor(() => expect(service.getSession(session.id)?.status).toBe('running'))
      await expect(service.sendMessage(session.id, 'A steer', false))
        .rejects.toMatchObject({ statusCode: 409, uncertainDelivery: false })
      expect(service.getSession(session.id)?.queuedPrompts ?? []).toEqual([])
    } finally {
      finish()
      await service.stop()
    }
  })

  it('refuses to rewrite a queued message into a command', async () => {
    // Claude has no commands of its own, and the store marks slash-prefixed
    // text as one. Stored that way it reaches a drain that refuses every
    // command and puts it straight back, so nothing behind it ever moves
    // again -- and a restart reads the same queue and stops there too.
    const { directory, service } = await fixture(async function* () {})
    const session = await service.createSession(directory, false, true, 'claude')
    await service.store.enqueuePrompt(session.id, {
      id: 'waiting-1',
      content: 'the one that was waiting',
      createdAt: '2026-09-02T00:00:00.000Z',
    })

    await expect(
      service.updateQueuedPrompt(session.id, 'waiting-1', '/plan the work'),
    ).rejects.toMatchObject({ statusCode: 409 })

    const queued = service.getSession(session.id)?.queuedPrompts
    expect(queued?.map((prompt) => prompt.id)).toEqual(['waiting-1'])
    expect(queued?.[0].content).toBe('the one that was waiting')
    expect(queued?.[0].command).toBeUndefined()
  })

  it('restarts a queue left standing by a drain that failed', async () => {
    const { directory, service } = await fixture(async function* () {
      yield* textResult('fixture-session')
    })
    const session = await service.createSession(directory, false, true, 'claude')
    // A queue left standing: the prompt is back on it and the session is idle,
    // with no query running to take it off again.
    await service.store.enqueuePrompt(session.id, {
      id: 'waiting-1',
      content: 'the one that was waiting',
      createdAt: '2026-09-02T00:00:00.000Z',
    })

    await service.sendMessage(session.id, 'written afterwards')

    await vi.waitFor(() => {
      expect(
        service.getSession(session.id)?.queuedPrompts?.map(
          (prompt) => prompt.id,
        ),
      ).not.toContain('waiting-1')
    })
    await vi.waitFor(() => {
      expect(service.getSession(session.id)?.status).toBe('idle')
    })
  })

  it('drains a standing queue once however many sends arrive', async () => {
    const { directory, service } = await fixture(async function* () {
      yield* textResult('fixture-session')
    })
    const session = await service.createSession(directory, false, true, 'claude')
    await service.store.enqueuePrompt(session.id, {
      id: 'waiting-1',
      content: 'the one that was waiting',
      createdAt: '2026-09-02T00:00:00.000Z',
    })

    // Two sends reaching an idle session with a prompt already waiting each
    // took a different head off the queue before either marked the session
    // running, and started concurrent turns.
    await Promise.all([
      service.sendMessage(session.id, 'first afterwards'),
      service.sendMessage(session.id, 'second afterwards'),
    ])

    await vi.waitFor(() => {
      expect(service.getSession(session.id)?.status).toBe('idle')
    })
    const messages = service.getSession(session.id)?.messages || []
    const asked = messages
      .filter((message) => message.role === 'user')
      .map((message) => message.content)
    // Whatever ran, nothing ran twice.
    expect(new Set(asked).size).toBe(asked.length)
  })

  it('refuses a send while the session is being deleted', async () => {
    const { directory, service } = await fixture(async function* () {})
    const session = await service.createSession(directory, false, true, 'claude')

    // Deleting takes several awaits, and a send starting inside any of them
    // ran a turn against a conversation on its way out.
    const deleting = service as unknown as { deletingSessions: Set<string> }
    deleting.deletingSessions.add(session.id)

    await expect(
      service.sendMessage(session.id, 'lost to a deletion'),
    ).rejects.toThrow(/not found/)
    deleting.deletingSessions.delete(session.id)
  })

  it('refuses a restart as a conflict while a session is working', async () => {
    const { directory, service } = await fixture(async function* () {})
    const session = await service.createSession(directory, false, true, 'claude')
    await service.store.updateStatus(session.id, 'running')

    // A refusal the reader can act on, not a generic server error.
    await expect(service.restartSession(session.id)).rejects.toMatchObject({
      message: 'Session must be idle',
      statusCode: 409,
    })
  })


})

describe('ClaudeAgentService recoverable close', () => {
  it('stops a running turn but keeps the session and its Claude transcript to reopen', async () => {
    let sessionId = ''
    let aborted = false
    const f = await fixture(async function* (options) {
      yield textResult(sessionId)[0]
      await new Promise<void>((resolve) => {
        const signal = options.abortController!.signal
        if (signal.aborted) resolve()
        else signal.addEventListener('abort', () => resolve(), { once: true })
      })
      aborted = true
    })
    const created = await f.service.createSession(f.directory, false, true, 'claude')
    sessionId = created.id
    const events: unknown[] = []
    f.service.on('event', (event) => events.push(event))
    await f.service.sendMessage(sessionId, 'Summarize the open issues')
    await vi.waitFor(() =>
      expect(f.service.getSession(sessionId)?.messages.at(-1)?.content).toBe('Hello from Claude'))

    const closed = await f.service.closeSession(sessionId)

    expect(aborted).toBe(true)
    expect(f.deleteSession).not.toHaveBeenCalled()
    expect(closed).toMatchObject({
      isOpen: false,
      status: 'idle',
      closedAt: expect.any(String),
      closedContext: { prompts: ['Summarize the open issues'], reply: 'Hello from Claude' },
    })
    expect(f.service.listSessions()).toEqual([])
    expect(f.service.listClosedSessions()).toEqual([expect.objectContaining({ id: sessionId })])
    expect(events).toContainEqual({ type: 'session.removed', sessionId, closed: true })
    await expect(f.service.sendMessage(sessionId, 'Late follow-up'))
      .rejects.toMatchObject({ statusCode: 409, message: expect.stringMatching(/Reopen the closed session/) })

    const queries = f.queryCalls.length
    const reopened = await f.service.activateSession(sessionId)

    expect(reopened).toMatchObject({ isOpen: true })
    expect(reopened.closedAt).toBeUndefined()
    expect(f.queryCalls).toHaveLength(queries)
  })

  it('deletes a closed session for good only after its retention ends', async () => {
    const f = await fixture(async function* () {})
    const created = await f.service.createSession(f.directory, false, true, 'claude')
    const closed = await f.service.closeSession(created.id)
    const closedAt = Date.parse(closed.closedAt!)

    await expect(f.service.deleteExpiredClosedSession(created.id, closedAt - 1)).resolves.toBe(false)
    await expect(f.service.deleteExpiredClosedSession(created.id, closedAt)).resolves.toBe(true)

    expect(f.deleteSession).toHaveBeenCalledWith(created.id, { dir: f.directory })
    expect(f.service.getSession(created.id)).toBeUndefined()
  })

  it('keeps an expired session closed when Claude cannot delete it, so the next sweep retries', async () => {
    const f = await fixture(async function* () {})
    const created = await f.service.createSession(f.directory, false, true, 'claude')
    const closed = await f.service.closeSession(created.id)
    const closedAt = Date.parse(closed.closedAt!)
    f.deleteSession.mockRejectedValueOnce(new Error('transcript is locked'))

    await expect(f.service.deleteExpiredClosedSession(created.id, closedAt)).rejects.toThrow('transcript is locked')
    expect(f.service.listClosedSessions()).toEqual([expect.objectContaining({ id: created.id })])
    await expect(f.service.deleteExpiredClosedSession(created.id, closedAt)).resolves.toBe(true)

    expect(f.deleteSession).toHaveBeenCalledTimes(2)
    expect(f.service.getSession(created.id)).toBeUndefined()
  })
})
