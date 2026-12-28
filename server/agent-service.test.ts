import { randomUUID } from 'node:crypto'
import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import type {
  AssistantMessageEvent,
  GetAuthStatusResponse,
  GetStatusResponse,
  ModelInfo,
  PermissionRequest,
  ResumeSessionConfig,
  SessionConfig,
  SessionEvent,
  SessionMetadata,
} from '@github/copilot-sdk'
import type { ServerEvent, SessionDetail, UserInputForm } from '../shared/contracts.js'
import { hasRunningBackgroundAgent } from '../shared/background-tasks.js'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  AgentService,
  type CopilotClientLike,
  type CopilotSessionLike,
  foregroundTurnOpen,
  SessionEventProjection,
  terminalFormSteps,
} from './agent-service.js'
// Each transcript, pending question, status and runtime is also projected a few
// events at a time and must match the full scan at every prefix.
import {
  checkedMessagesFromHistory as messagesFromHistory,
  checkedPendingUserInput as pendingUserInputFromEvents,
  checkedRuntimeInfoFromEvents as runtimeInfoFromEvents,
  checkedStatusFromEvents as statusFromEvents,
} from './transcript-test-helpers.js'
import {
  MAX_BACKGROUND_TASKS,
  type CopilotTaskInfo,
  type CopilotTaskProgress,
} from './background-task-adapter.js'
import { CARRIED_FROM_BEFORE_WINDOW } from './event-log.js'
import { SessionStore } from './session-store.js'
import { deleteRetainedSession } from './session-service.js'
import { parseTerminalPermission, TerminalFormReplyError, terminalInputReady, TmuxTerminalSessionController, type TerminalCancelOptions } from './terminal-session.js'
import { clippedFolderTrustPane, readyComposer } from './terminal-test-fixtures.js'

// A queued message chooses its key from the last reading and reports when it was pressed.
const queueDeliveryOptions = {
  queueDelivery: { shellEvidence: expect.any(Function) },
  onSubmitted: expect.any(Function),
  confirm: expect.any(Function),
}

class DeferredSession implements CopilotSessionLike {
  readonly sessionId: string
  readonly connection = {}
  planConnectionClosed = false
  _isDisconnected() { return this.planConnectionClosed }

  constructor(sessionId = 'active-session') {
    this.sessionId = sessionId
  }
  readonly backgroundTasks: CopilotTaskInfo[] = []
  readonly taskProgress = new Map<string, CopilotTaskProgress>()
  readonly sentPrompts: string[] = []
  disconnectCount = 0
  disconnectError?: Error
  readonly invokedCommands: string[] = []
  readonly assignedNames: string[] = []
  readonly modeSwitches: string[] = []
  modeSetError?: Error
  readonly runtimeSwitches: Array<{
    modelId: string
    reasoningEffort?: string | null
    contextTier?: string
  }> = []
  currentRuntime: {
    modelId: string
    reasoningEffort?: string
    contextTier?: 'default' | 'long_context'
  } = {
    modelId: 'fixture-default',
    reasoningEffort: 'medium',
    contextTier: 'default' as const,
  }
  private readonly responseWaits: Array<{
    resolve: (value: AssistantMessageEvent | undefined) => void
    reject?: (error: unknown) => void
  }> = []
  private readonly eventHandlers: Array<(event: SessionEvent) => void> = []
  readonly rpc = {
    model: {
      getCurrent: async () => ({ ...this.currentRuntime }),
      switchTo: async (input: {
        modelId: string
        reasoningEffort?: string | null
        contextTier?: string
      }) => {
        this.runtimeSwitches.push(input)
        this.currentRuntime = {
          modelId: input.modelId,
          reasoningEffort:
            input.reasoningEffort || this.currentRuntime.reasoningEffort,
          contextTier:
            input.contextTier === 'long_context' ? 'long_context' : 'default',
        }
        return { modelId: input.modelId }
      },
    },
    name: {
      set: async ({ name }: { name: string }) => {
        this.assignedNames.push(name)
      },
    },
    mode: {
      set: async ({ mode }: { mode: string }) => {
        if (this.modeSetError) {
          throw this.modeSetError
        }
        this.modeSwitches.push(mode)
        return { status: 'applied', modelChanged: false }
      },
    },
    commands: {
      list: async () => ({
        commands: [
          {
            name: 'model',
            description: 'Select model',
            kind: 'builtin' as const,
            allowDuringAgentExecution: false,
          },
          {
            name: 'usage',
            description: 'Show usage',
            kind: 'builtin' as const,
            allowDuringAgentExecution: true,
          },
          {
            name: 'plan',
            description: 'Create a plan',
            kind: 'builtin' as const,
            allowDuringAgentExecution: true,
          },
          {
            name: 'allow-all',
            aliases: ['yolo'],
            description: 'Enable all permissions',
            kind: 'builtin' as const,
            input: { hint: '[on|off|show]' },
            allowDuringAgentExecution: true,
          },
        ],
      }),
      invoke: async ({ name }: { name: string }) => {
        this.invokedCommands.push(name)
        if (name === 'plan') {
          return {
            kind: 'agent-prompt' as const,
            prompt: 'Create the requested plan',
            displayPrompt: '/plan',
          }
        }
        return {
          kind: 'text' as const,
          text: 'command output',
        }
      },
      enqueue: async () => ({ queued: true as const, queueId: 'queued-command' }),
    },
    tasks: {
      list: async () => ({ tasks: this.backgroundTasks }),
      getProgress: async ({ id }: { id: string }) => ({
        progress: this.taskProgress.get(id),
      }),
      cancel: async ({ id }: { id: string }) => {
        const task = this.backgroundTasks.find((entry) => entry.id === id)
        if (!task) {
          return { cancelled: false }
        }
        task.status = 'cancelled'
        task.completedAt = new Date().toISOString()
        return { cancelled: true }
      },
    },
  }

  on(handler: (event: SessionEvent) => void): () => void {
    this.eventHandlers.push(handler)
    return () => {
      const index = this.eventHandlers.indexOf(handler)
      if (index >= 0) {
        this.eventHandlers.splice(index, 1)
      }
    }
  }

  emit(event: SessionEvent): void {
    for (const handler of this.eventHandlers) {
      handler(event)
    }
  }

  sendError?: Error
  sendAndWait(content: string): Promise<AssistantMessageEvent | undefined> {
    this.sentPrompts.push(content)
    if (this.sendError) {
      return Promise.reject(this.sendError)
    }
    return new Promise((resolve, reject) => {
      this.responseWaits.push({ resolve, reject })
    })
  }

  async send({ prompt, mode }: { prompt: string; mode: 'immediate' }): Promise<string> {
    expect(mode).toBe('immediate')
    this.sentPrompts.push(prompt)
    if (this.sendError) throw this.sendError
    this.responseWaits.push({
      resolve: (response) => {
        if (response) this.emit(response)
        this.emit({
          id: randomUUID(), type: 'session.idle', timestamp: new Date().toISOString(),
          parentId: null, data: {},
        } as SessionEvent)
      },
    })
    return randomUUID()
  }

  resolvePrompt(response?: AssistantMessageEvent): void {
    this.responseWaits.shift()?.resolve(response)
  }

  resolveSessionIdle(): void {
    const waits = this.responseWaits.splice(0)
    for (const wait of waits) wait.resolve(undefined)
    this.emit({
      id: randomUUID(),
      type: 'session.idle',
      timestamp: new Date().toISOString(),
      parentId: null,
      data: {},
    } as SessionEvent)
  }

  disconnectPendingWaits(error: Error): {
    resolveLate: () => void
    emitClearedIdle: () => void
  } {
    const waits = this.responseWaits.splice(0)
    const handlers = this.eventHandlers.splice(0)
    for (const wait of waits) wait.reject?.(error)
    const idle = {
      id: randomUUID(),
      type: 'session.idle',
      timestamp: new Date().toISOString(),
      parentId: null,
      data: {},
    } as SessionEvent
    return {
      resolveLate: () => {
        for (const wait of waits) wait.resolve(undefined)
      },
      emitClearedIdle: () => {
        for (const handler of handlers) handler(idle)
      },
    }
  }

  async getEvents(): Promise<SessionEvent[]> {
    return []
  }

  async abort() {}
  async disconnect() {
    this.disconnectCount += 1
    if (this.disconnectError) throw this.disconnectError
  }
}

class FakeCopilotClient implements CopilotClientLike {
  readonly session = new DeferredSession()
  readonly connection = this.session.connection
  readonly cliProcess: { exitCode: number | null; signalCode: string | null } = { exitCode: null, signalCode: null }
  connectionClosed = false
  state = 'connected'
  getStatus?: () => Promise<GetStatusResponse>
  getAuthStatus?: () => Promise<GetAuthStatusResponse>
  nextSessionList?: Promise<SessionMetadata[]>
  resumeError?: Error
  createError?: Error
  listModelsError?: Error
  listModelsCalls = 0
  models: ModelInfo[] = []
  readonly createdConfigs: SessionConfig[] = []
  readonly deletedSessionIds: string[] = []
  readonly resumedConfigs: ResumeSessionConfig[] = []
  readonly resumedSessionIds: string[] = []
  retireMissingSession?: (sessionId: string) => Promise<void>
  deleteError?: Error
  stopErrors: Error[] = []
  readonly rpc = {
    commands: {
      list: async () => this.session.rpc.commands.list(),
    },
    models: {
      list: vi.fn(async () => {
        this.listModelsCalls += 1
        if (this.listModelsError) {
          throw this.listModelsError
        }
        return { models: this.models }
      }),
    },
  }

  async start() {}
  async stop(): Promise<Error[]> {
    return this.stopErrors
  }
  async createSession(config: SessionConfig): Promise<CopilotSessionLike> {
    if (this.createError) {
      throw this.createError
    }
    this.createdConfigs.push(config)
    return this.session
  }
  async resumeSession(
    sessionId: string,
    config: ResumeSessionConfig,
  ): Promise<CopilotSessionLike> {
    this.resumedSessionIds.push(sessionId)
    this.resumedConfigs.push(config)
    if (this.resumeError) {
      throw this.resumeError
    }
    return this.session
  }
  async listSessions(): Promise<SessionMetadata[]> {
    return this.nextSessionList ?? []
  }
  async listModels(): Promise<ModelInfo[]> {
    this.listModelsCalls += 1
    if (this.listModelsError) {
      throw this.listModelsError
    }
    return this.models
  }
  async deleteSession(sessionId: string) {
    this.deletedSessionIds.push(sessionId)
    if (this.deleteError) throw this.deleteError
  }
}

const directories: string[] = []
const services = new Set<AgentService>()
const startService = AgentService.prototype.start
const normalSdkSessionConfiguration = {
  enableConfigDiscovery: true,
  enableSkills: true,
  enableOnDemandInstructionDiscovery: true,
  enableFileHooks: true,
  enableHostGitOperations: true,
  askUserVariant: 'elicitation',
}

function configurableModel(): ModelInfo {
  return {
    id: 'fixture-configurable',
    name: 'Configurable Model',
    capabilities: {
      family: 'fixture-configurable',
      limits: {
        max_prompt_tokens: 100_000,
        max_context_window_tokens: 120_000,
      },
      supports: {
        vision: false,
        reasoningEffort: true,
      },
      tokenizer: 'fixture-tokenizer',
      type: 'chat',
    },
    billing: {
      tokenPrices: {
        inputPrice: 0,
        outputPrice: 0,
        batchSize: 1,
        maxPromptTokens: 50_000,
        longContext: {
          inputPrice: 0,
          outputPrice: 0,
          batchSize: 1,
          maxPromptTokens: 100_000,
        },
      },
    },
    supportedReasoningEfforts: ['medium', 'high'],
    defaultReasoningEffort: 'medium',
  } as ModelInfo
}

afterEach(async () => {
  await Promise.allSettled([...services].map((service) => service.stop()))
  services.clear()
  vi.unstubAllEnvs()
  await Promise.all(
    directories.splice(0).map((directory) =>
      rm(directory, { recursive: true, force: true }),
    ),
  )
  vi.restoreAllMocks()
})

// Sessions are confined to the home directory; these fixtures run in tmpdir.
beforeEach(() => {
  vi.stubEnv('AGENTIC_REMOTE_ALLOWED_ROOTS', tmpdir())
  vi.spyOn(AgentService.prototype, 'start').mockImplementation(function (this: AgentService) {
    services.add(this)
    return startService.call(this)
  })
  // SDK fixtures must never inspect or type into the developer's tmux server.
  // Terminal behavior is exercised with the explicit controllers below.
  vi.spyOn(TmuxTerminalSessionController.prototype, 'has').mockResolvedValue(false)
  vi.spyOn(TmuxTerminalSessionController.prototype, 'send').mockResolvedValue(false)
  vi.spyOn(TmuxTerminalSessionController.prototype, 'capture').mockResolvedValue(undefined)
  vi.spyOn(TmuxTerminalSessionController.prototype, 'cancel').mockResolvedValue(false)
  vi.spyOn(TmuxTerminalSessionController.prototype, 'restart').mockResolvedValue(false)
  vi.spyOn(TmuxTerminalSessionController.prototype, 'ownerStopped').mockResolvedValue(false)
  vi.spyOn(TmuxTerminalSessionController.prototype, 'pendingPermission').mockResolvedValue(undefined)
  vi.spyOn(TmuxTerminalSessionController.prototype, 'pendingUserInput').mockResolvedValue(undefined)
  vi.spyOn(TmuxTerminalSessionController.prototype, 'updateNotice').mockResolvedValue(undefined)
})

describe('AgentService launch identity', () => {
  it.each([false, true])('coalesces owning session creation, including terminal sessions (%s)', async (terminalBacked) => {
    const directory = path.resolve(`.launch-sdk-test-${randomUUID()}`)
    await mkdir(directory, { mode: 0o700 })
    directories.push(directory)
    vi.stubEnv('AGENTIC_REMOTE_ALLOWED_ROOTS', directory)
    const client = new FakeCopilotClient()
    const createTerminal = vi.fn(async () => ({ sessionName: 'synthetic', windowId: '1' }))
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')), client, async () => [], async () => undefined,
      async () => [], undefined,
      { create: createTerminal, has: async () => false, send: async () => false, cancel: async () => false },
    )
    await service.start()
    const create = () => service.createSession(
      directory, terminalBacked, false, 'copilot', undefined, undefined, undefined, undefined, 'run:one',
    )
    const created = await Promise.all([create(), create(), create()])
    expect(created[1].id).toBe(created[0].id)
    expect(created[2].id).toBe(created[0].id)
    expect(client.createdConfigs).toHaveLength(terminalBacked ? 0 : 1)
    expect(createTerminal).toHaveBeenCalledTimes(terminalBacked ? 1 : 0)
    expect(await service.reconcileLaunch('run:one')).toMatchObject({ sessionId: created[0].id, receipts: [] })
  })

  it('accepts one identified SDK prompt and binds its terminal outcome to its root turn', async () => {
    const directory = path.resolve(`.launch-sdk-test-${randomUUID()}`)
    await mkdir(directory, { mode: 0o700 })
    directories.push(directory)
    vi.stubEnv('AGENTIC_REMOTE_ALLOWED_ROOTS', directory)
    const client = new FakeCopilotClient()
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')), client, async () => [], async () => undefined, async () => [],
    )
    await service.start()
    const created = await service.createSession(
      directory, false, false, 'copilot', undefined, undefined, undefined, undefined, 'root-run',
    )
    await service.sendMessage(created.id, 'Exactly once', true, undefined, false, 'root-delivery')
    await service.sendMessage(created.id, 'Exactly once', true, undefined, false, 'root-delivery')
    await vi.waitFor(() => expect(client.session.sentPrompts).toEqual(['Exactly once']))
    expect(service.getSession(created.id)?.foregroundTurnActive).toBe(true)
    expect((await service.reconcileLaunch('root-run'))?.receipts[0]).toMatchObject({
      deliveryId: 'root-delivery', rootTurnId: expect.any(String),
    })
    client.session.resolveSessionIdle()
    await vi.waitFor(async () => expect((await service.reconcileLaunch('root-run'))?.receipts[0])
      .toMatchObject({ state: 'delivered', outcome: 'succeeded' }))
    await vi.waitFor(() => expect(service.getSession(created.id)?.messages.find((message) => message.role === 'user'))
      .toMatchObject({ content: 'Exactly once', deliveryConfirmed: true }))
    await vi.waitFor(() => expect(service.getSession(created.id)?.foregroundTurnActive).toBe(false))
  })
})

describe('AgentService unknown termination', () => {
  it('does not turn a cancellation request and SDK transport failure into a stopped root outcome', async () => {
    const directory = path.resolve(`.launch-sdk-test-${randomUUID()}`)
    await mkdir(directory, { mode: 0o700 })
    directories.push(directory)
    vi.stubEnv('AGENTIC_REMOTE_ALLOWED_ROOTS', directory)
    const client = new FakeCopilotClient()
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')), client, async () => [], async () => undefined, async () => [],
    )
    await service.start()
    const created = await service.createSession(
      directory, false, false, 'copilot', undefined, undefined, undefined, undefined, 'uncertain-run',
    )
    await service.sendMessage(created.id, 'Root', true, undefined, false, 'uncertain-root')
    await vi.waitFor(() => expect(client.session.sentPrompts).toEqual(['Root']))
    const cancellation = service.cancelWithAck(created.id, 100)
    await vi.waitFor(() => expect(service.store.get(created.id)?.launchStopping).toBe(true))
    client.session.disconnectPendingWaits(new Error('Synthetic transport failure without a terminal provider event'))
    expect(await cancellation).toMatchObject({ outcome: 'unknown' })
    await vi.waitFor(async () => expect((await service.reconcileLaunch('uncertain-run'))?.receipts[0])
      .toMatchObject({ outcome: 'unknown' }))
    expect((await service.reconcileLaunch('uncertain-run'))?.termination).toBeUndefined()
  })
})

describe('AgentService startup diagnostics', () => {
  it('logs only sanitized SDK runtime diagnostic fields after startup', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    client.models = [configurableModel()]
    let started = false
    client.start = async () => {
      started = true
    }
    client.getStatus = async () => {
      if (!started) throw new Error('Runtime status requested before startup')
      return {
        version: '1.0.98',
        protocolVersion: 3,
      }
    }
    client.getAuthStatus = async () => {
      if (!started) throw new Error('Auth status requested before startup')
      return {
        isAuthenticated: true,
        authType: 'gh-cli',
        login: 'sensitive-login',
        host: 'https://sensitive.example',
        statusMessage: 'sensitive provider detail',
      }
    }
    const info = vi.spyOn(console, 'info').mockImplementation(() => undefined)
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
    )

    await service.start()

    expect(info).toHaveBeenCalledWith(
      'Copilot SDK runtime: runtimeVersion=1.0.98 protocolVersion=3 authenticated=true authType=gh-cli',
    )
    expect(info.mock.calls.flat().join(' ')).not.toMatch(
      /sensitive-login|sensitive\.example|sensitive provider detail/,
    )
    await service.stop()
  })

  it('warns without exposing a diagnostic provider error', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    client.models = [configurableModel()]
    client.getStatus = async () => {
      throw new Error('secret-token provider detail')
    }
    client.getAuthStatus = async () => ({
      isAuthenticated: true,
      authType: 'gh-cli',
    })
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
    )

    await expect(service.start()).resolves.toBeUndefined()

    expect(warning).toHaveBeenCalledWith(
      'Unable to read Copilot SDK runtime diagnostic',
    )
    expect(warning.mock.calls.flat().join(' ')).not.toContain(
      'secret-token provider detail',
    )
    await service.stop()
  })
})

describe('AgentService deletion', () => {
  it('enables CLI configuration discovery for normal SDK session creation', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()

    await service.createSession(directory, false)

    expect(client.createdConfigs[0]).toMatchObject(normalSdkSessionConfiguration)
    await service.stop()
  })

  it('enables CLI configuration discovery when resuming a persisted SDK session', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const sessionId = '12345678-aaaa-bbbb-cccc-123456789abe'
    const store = new SessionStore(path.join(directory, 'state'))
    await store.initialize()
    await store.create(
      {
        id: sessionId,
        cwd: directory,
        title: 'Persisted SDK session',
        updatedAt: '2026-10-20T00:00:00.000Z',
        status: 'idle',
        isOpen: true,
        messages: [],
      },
      { managedOpen: true, backend: 'sdk' },
    )
    const client = new FakeCopilotClient()
    const service = new AgentService(
      store,
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()

    await service.activateSession(sessionId)

    expect(client.resumedConfigs[0]).toMatchObject(normalSdkSessionConfiguration)
    await service.stop()
  })

  it('deletes an SDK session without detaching it first', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const store = new SessionStore(path.join(directory, 'state'))
    const client = new FakeCopilotClient()
    const detach = Object.assign(
      new Error('Unhandled method session.detach'),
      { code: -32601 },
    )
    client.session.disconnectError = detach
    const service = new AgentService(
      store,
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()
    const created = await service.createSession(directory, false)

    await service.deleteSession(created.id)

    expect(client.session.disconnectCount).toBe(0)
    expect(client.deletedSessionIds).toContain(created.id)
    expect(store.get(created.id)).toBeUndefined()
  })

  it('preserves an SDK session when provider deletion fails', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const store = new SessionStore(path.join(directory, 'state'))
    const client = new FakeCopilotClient()
    const service = new AgentService(
      store,
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()
    const created = await service.createSession(directory, false)
    const failure = new Error('Provider deletion failed')
    client.deleteError = failure
    client.retireMissingSession = vi.fn(async () => {})

    await expect(service.deleteSession(created.id)).rejects.toBe(failure)

    expect(client.retireMissingSession).not.toHaveBeenCalled()
    expect(store.get(created.id)).toBeDefined()
    expect(service['sessions'].get(created.id)).toBe(client.session)
  })

  it('reconciles a follow-up admitted while provider deletion is draining admissions', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const store = new SessionStore(path.join(directory, 'state'))
    const client = new FakeCopilotClient()
    const service = new AgentService(
      store,
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()
    const created = await service.createSession(directory, false, false)
    await service.sendMessage(created.id, 'Start guarded work')
    let acceptFollowUp!: (messageId: string) => void
    client.session.send = vi.fn(async ({ prompt }) => {
      client.session.sentPrompts.push(prompt)
      return new Promise<string>((resolve) => {
        acceptFollowUp = resolve
      })
    })
    const followingUp = service.sendMessage(
      created.id,
      'Follow up while deletion starts',
    )
    await vi.waitFor(() =>
      expect(client.session.sentPrompts).toContain(
        'Follow up while deletion starts',
      ),
    )
    const followUpAssistant = store.get(created.id)?.messages.at(-1)?.id
    const failure = new Error('Provider deletion failed')
    client.deleteError = failure
    const deletionOutcome = service.deleteSession(created.id).then(
      () => undefined,
      (error: unknown) => error,
    )

    await vi.waitFor(() =>
      expect(service['deletingSessions'].has(created.id)).toBe(true),
    )
    acceptFollowUp('follow-up-message')
    await followingUp
    expect(
      service['activePrompts'].get(created.id)?.assistantMessageId,
    ).toBe(followUpAssistant)
    await vi.waitFor(() =>
      expect(client.deletedSessionIds).toContain(created.id),
    )
    client.session.resolveSessionIdle()

    expect(await deletionOutcome).toBe(failure)
    expect(store.get(created.id)).toMatchObject({
      status: 'error',
      activity: undefined,
    })
    expect(
      store.get(created.id)?.messages.find(
        (message) => message.id === followUpAssistant,
      ),
    ).toMatchObject({
      role: 'assistant',
      streaming: false,
    })
    expect(service['activePrompts'].has(created.id)).toBe(false)
    expect(service['sessions'].get(created.id)).toBe(client.session)

    client.deleteError = undefined
    await expect(service.deleteSession(created.id)).resolves.toBeUndefined()
  })

  it('blocks retry until the aborted session-wide SDK wait settles after provider deletion fails', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const store = new SessionStore(path.join(directory, 'state'))
    const client = new FakeCopilotClient()
    const service = new AgentService(
      store,
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()
    const created = await service.createSession(directory, false, false)
    await service.sendMessage(created.id, 'Start guarded work')
    const handler = client.createdConfigs.at(-1)?.onPermissionRequest
    if (!handler) throw new Error('Permission handler was not configured')
    const permission = handler(
      {
        kind: 'shell',
        fullCommandText: 'echo guarded',
        intention: 'Run guarded work',
        commands: [],
        possiblePaths: [],
        possibleUrls: [],
        hasWriteFileRedirection: false,
        canOfferSessionApproval: false,
      },
      { sessionId: created.id },
    )
    await vi.waitFor(() =>
      expect(store.get(created.id)?.status).toBe('waiting'),
    )
    const failure = new Error('Provider deletion failed')
    client.deleteError = failure
    const deletionOutcome = service.deleteSession(created.id).then(
      () => undefined,
      (error: unknown) => error,
    )

    await vi.waitFor(() =>
      expect(client.deletedSessionIds).toContain(created.id),
    )
    await new Promise((resolve) => setImmediate(resolve))
    const retryOutcome = await service
      .sendMessage(created.id, 'Retry before the old idle')
      .then(
        (value) => ({ value }),
        (error: unknown) => ({ error }),
      )
    client.session.resolveSessionIdle()

    expect(await deletionOutcome).toBe(failure)
    await expect(permission).resolves.toEqual({ kind: 'user-not-available' })
    expect(retryOutcome).toMatchObject({
      error: {
        statusCode: 409,
        uncertainDelivery: false,
      },
    })
    const retained = store.get(created.id)
    expect(retained).toMatchObject({
      status: 'error',
      activity: undefined,
      pendingPermission: undefined,
    })
    expect(retained?.messages.at(-1)).toMatchObject({
      role: 'assistant',
      streaming: false,
    })
    expect(service['activePrompts'].has(created.id)).toBe(false)
    expect(service['sessions'].get(created.id)).toBe(client.session)

    client.deleteError = undefined
    await expect(
      service.sendMessage(created.id, 'Retry after failed deletion'),
    ).resolves.toMatchObject({ status: 'running' })
    client.session.resolveSessionIdle()
    await vi.waitFor(() =>
      expect(store.get(created.id)?.status).toBe('idle'),
    )

    await expect(service.deleteSession(created.id)).resolves.toBeUndefined()
    expect(store.get(created.id)).toBeUndefined()
  })

  it('releases failed deletion when SDK disconnect rejects the interrupted wait without stale settlement', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const store = new SessionStore(path.join(directory, 'state'))
    const client = new FakeCopilotClient()
    const service = new AgentService(
      store,
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()
    const created = await service.createSession(directory, false, false)
    await service.sendMessage(created.id, 'Start guarded work')
    const interruptedAssistant = store.get(created.id)?.messages.at(-1)?.id
    const failure = new Error('Provider deletion failed')
    client.deleteError = failure
    let reconciliationStarted = false
    const updateIf = store.updateIf.bind(store)
    vi.spyOn(store, 'updateIf').mockImplementation(async (...args) => {
      reconciliationStarted = true
      return updateIf(...args)
    })
    const deletionOutcome = service.deleteSession(created.id).then(
      () => undefined,
      (error: unknown) => error,
    )

    await vi.waitFor(() =>
      expect(client.deletedSessionIds).toContain(created.id),
    )
    await expect(
      service.sendMessage(created.id, 'Retry before disconnect settles'),
    ).rejects.toMatchObject({
      statusCode: 409,
      uncertainDelivery: false,
    })
    const disconnected = client.session.disconnectPendingWaits(
      new Error('Session disconnected while waiting for a response'),
    )
    await vi.waitFor(() =>
      expect(service['sdkPromptRuns'].has(created.id)).toBe(false),
    )
    await new Promise((resolve) => setImmediate(resolve))
    const releasedWithoutEvent = reconciliationStarted
    if (!releasedWithoutEvent) {
      // Release the old event-only barrier so the RED regression can clean up.
      disconnected.emitClearedIdle()
    }

    expect(await deletionOutcome).toBe(failure)
    expect(releasedWithoutEvent).toBe(true)
    expect(
      store.get(created.id)?.messages.find(
        (message) => message.id === interruptedAssistant,
      ),
    ).toMatchObject({
      role: 'assistant',
      streaming: false,
    })

    client.deleteError = undefined
    await expect(
      service.sendMessage(created.id, 'Retry after disconnect settled'),
    ).resolves.toMatchObject({ status: 'running' })
    const retryAssistant =
      service['activePrompts'].get(created.id)?.assistantMessageId
    disconnected.resolveLate()
    await new Promise((resolve) => setImmediate(resolve))
    expect(service['activePrompts'].get(created.id)?.assistantMessageId).toBe(
      retryAssistant,
    )
    expect(
      store.get(created.id)?.messages.find(
        (message) => message.id === retryAssistant,
      ),
    ).toMatchObject({ content: '', streaming: true })

    client.session.resolveSessionIdle()
    await vi.waitFor(() =>
      expect(store.get(created.id)?.status).toBe('idle'),
    )
    await expect(service.deleteSession(created.id)).resolves.toBeUndefined()
  })

  it('keeps failed deletion exclusive until a tracker-owned follow-up settles', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const store = new SessionStore(path.join(directory, 'state'))
    const client = new FakeCopilotClient()
    const service = new AgentService(
      store,
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()
    const created = await service.createSession(directory, false, false)
    await service.sendMessage(created.id, 'Start guarded work')
    let acceptFollowUp!: (messageId: string) => void
    client.session.send = vi.fn(async ({ prompt }) => {
      client.session.sentPrompts.push(prompt)
      return new Promise<string>((resolve) => {
        acceptFollowUp = resolve
      })
    })
    const followingUp = service.sendMessage(
      created.id,
      'Follow up after the original wait',
    )
    await vi.waitFor(() =>
      expect(client.session.sentPrompts).toContain(
        'Follow up after the original wait',
      ),
    )
    client.session.resolvePrompt({
      id: randomUUID(),
      type: 'assistant.message',
      timestamp: new Date().toISOString(),
      parentId: null,
      data: { messageId: 'original-response', content: 'base answer' },
    } as AssistantMessageEvent)
    acceptFollowUp('follow-up-message')
    await followingUp
    await vi.waitFor(() =>
      expect(service['sdkPromptRuns'].has(created.id)).toBe(false),
    )
    expect(service['sdkFollowUpTrackers'].has(created.id)).toBe(true)
    const followUpAssistant =
      service['activePrompts'].get(created.id)?.assistantMessageId
    const failure = new Error('Provider deletion failed')
    client.deleteError = failure
    let deletionSettled = false
    const deletionOutcome = service.deleteSession(created.id).then(
      () => undefined,
      (error: unknown) => error,
    ).finally(() => {
      deletionSettled = true
    })

    await vi.waitFor(() =>
      expect(client.deletedSessionIds).toContain(created.id),
    )
    await new Promise((resolve) => setImmediate(resolve))
    const releasedBeforeStaleIdle = deletionSettled
    const retryOutcome = await service
      .sendMessage(created.id, 'Retry before the follow-up idle')
      .then(
        (value) => ({ value }),
        (error: unknown) => ({ error }),
      )
    client.session.resolveSessionIdle()

    expect(await deletionOutcome).toBe(failure)
    expect(releasedBeforeStaleIdle).toBe(false)
    expect(retryOutcome).toMatchObject({
      error: {
        statusCode: 409,
        uncertainDelivery: false,
      },
    })
    expect(
      store.get(created.id)?.messages.find(
        (message) => message.id === followUpAssistant,
      ),
    ).toMatchObject({
      role: 'assistant',
      streaming: false,
    })

    client.deleteError = undefined
    await expect(
      service.sendMessage(created.id, 'Retry after the follow-up settled'),
    ).resolves.toMatchObject({ status: 'running' })
    const retryAssistant =
      service['activePrompts'].get(created.id)?.assistantMessageId
    await new Promise((resolve) => setImmediate(resolve))
    expect(service['activePrompts'].get(created.id)?.assistantMessageId).toBe(
      retryAssistant,
    )
    expect(
      store.get(created.id)?.messages.find(
        (message) => message.id === retryAssistant,
      ),
    ).toMatchObject({ content: '', streaming: true })

    client.session.resolveSessionIdle()
    await vi.waitFor(() =>
      expect(store.get(created.id)?.status).toBe('idle'),
    )
    await expect(service.deleteSession(created.id)).resolves.toBeUndefined()
  })

  it.each(['session.error', 'session.shutdown'] as const)(
    'settles failed deletion when a tracker-owned follow-up ends with %s',
    async (type) => {
      const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
      directories.push(directory)
      const store = new SessionStore(path.join(directory, 'state'))
      const client = new FakeCopilotClient()
      const service = new AgentService(
        store,
        client,
        async () => [],
        async () => undefined,
      )
      await service.start()
      const created = await service.createSession(directory, false, false)
      await service.sendMessage(created.id, 'Start guarded work')
      let acceptFollowUp!: (messageId: string) => void
      client.session.send = vi.fn(async ({ prompt }) => {
        client.session.sentPrompts.push(prompt)
        return new Promise<string>((resolve) => {
          acceptFollowUp = resolve
        })
      })
      const followingUp = service.sendMessage(
        created.id,
        'Follow up after the original wait',
      )
      await vi.waitFor(() =>
        expect(client.session.sentPrompts).toContain(
          'Follow up after the original wait',
        ),
      )
      client.session.resolvePrompt({
        id: randomUUID(),
        type: 'assistant.message',
        timestamp: new Date().toISOString(),
        parentId: null,
        data: { messageId: 'original-response', content: 'base answer' },
      } as AssistantMessageEvent)
      acceptFollowUp('follow-up-message')
      await followingUp
      await vi.waitFor(() =>
        expect(service['sdkPromptRuns'].has(created.id)).toBe(false),
      )
      expect(service['sdkFollowUpTrackers'].has(created.id)).toBe(true)
      const failure = new Error('Provider deletion failed')
      client.deleteError = failure
      let deletionSettled = false
      const deletionOutcome = service.deleteSession(created.id).then(
        () => undefined,
        (error: unknown) => error,
      ).finally(() => {
        deletionSettled = true
      })

      await vi.waitFor(() =>
        expect(client.deletedSessionIds).toContain(created.id),
      )
      await new Promise((resolve) => setImmediate(resolve))
      const releasedBeforeTrackerEnded = deletionSettled
      client.session.emit({
        id: randomUUID(),
        type,
        timestamp: new Date().toISOString(),
        parentId: null,
        data: type === 'session.error'
          ? { errorType: 'runtime', message: 'Follow-up disconnected' }
          : {},
      } as SessionEvent)

      expect(await deletionOutcome).toBe(failure)
      expect(releasedBeforeTrackerEnded).toBe(false)
      client.deleteError = undefined
      await expect(service.deleteSession(created.id)).resolves.toBeUndefined()
    },
  )

  it('settles tracker-owned failed deletion when SDK teardown clears handlers without an event', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const stateDirectory = path.join(directory, 'state')
    const store = new SessionStore(stateDirectory)
    const client = new FakeCopilotClient()
    const service = new AgentService(
      store,
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()
    const created = await service.createSession(directory, false, false)
    await service.sendMessage(created.id, 'Start guarded work')
    let acceptFollowUp!: (messageId: string) => void
    client.session.send = vi.fn(async ({ prompt }) => {
      client.session.sentPrompts.push(prompt)
      return new Promise<string>((resolve) => {
        acceptFollowUp = resolve
      })
    })
    const followingUp = service.sendMessage(
      created.id,
      'Follow up before SDK teardown',
    )
    await vi.waitFor(() =>
      expect(client.session.sentPrompts).toContain(
        'Follow up before SDK teardown',
      ),
    )
    client.session.resolvePrompt({
      id: randomUUID(),
      type: 'assistant.message',
      timestamp: new Date().toISOString(),
      parentId: null,
      data: { messageId: 'original-response', content: 'base answer' },
    } as AssistantMessageEvent)
    acceptFollowUp('follow-up-message')
    await followingUp
    await vi.waitFor(() =>
      expect(service['sdkPromptRuns'].has(created.id)).toBe(false),
    )
    expect(service['sdkFollowUpTrackers'].has(created.id)).toBe(true)

    const failure = new Error('Provider deletion failed')
    client.deleteError = failure
    const deletionOutcome = service.deleteSession(created.id).then(
      () => undefined,
      (error: unknown) => error,
    )
    await vi.waitFor(() =>
      expect(client.deletedSessionIds).toContain(created.id),
    )

    let disconnected:
      | ReturnType<DeferredSession['disconnectPendingWaits']>
      | undefined
    client.session.disconnect = vi.fn(async () => {
      client.session.disconnectCount += 1
      disconnected = client.session.disconnectPendingWaits(
        new Error('Session disconnected while waiting for a response'),
      )
    })
    const stopping = service.stop()
    const settledFromTeardown =
      !service['sdkFollowUpTrackers'].has(created.id)
    if (!settledFromTeardown) {
      // Let the RED implementation finish so the regression can report the
      // missing teardown signal instead of wedging its own cleanup.
      client.session.resolveSessionIdle()
    }

    expect(await deletionOutcome).toBe(failure)
    await stopping
    if (!disconnected) {
      throw new Error('The SDK session was not disconnected during teardown')
    }

    const retryClient = new FakeCopilotClient()
    retryClient.nextSessionList = Promise.resolve([
      {
        sessionId: created.id,
        startTime: new Date(),
        modifiedTime: new Date(),
        summary: 'Retained after failed deletion',
        isRemote: false,
        context: { workingDirectory: directory },
      },
    ])
    const retryStore = new SessionStore(stateDirectory)
    const retryService = new AgentService(
      retryStore,
      retryClient,
      async () => [],
      async () => undefined,
    )
    await retryService.start()
    await retryService.activateSession(created.id)
    await expect(
      retryService.sendMessage(created.id, 'Retry after SDK teardown'),
    ).resolves.toMatchObject({ status: 'running' })
    const retryAssistant =
      retryService['activePrompts'].get(created.id)?.assistantMessageId

    disconnected.resolveLate()
    await new Promise((resolve) => setImmediate(resolve))

    expect(settledFromTeardown).toBe(true)
    expect(
      retryService['activePrompts'].get(created.id)?.assistantMessageId,
    ).toBe(retryAssistant)
    expect(
      retryStore.get(created.id)?.messages.find(
        (message) => message.id === retryAssistant,
      ),
    ).toMatchObject({ content: '', streaming: true })

    retryClient.session.resolveSessionIdle()
    await vi.waitFor(() =>
      expect(retryStore.get(created.id)?.status).toBe('idle'),
    )
    await expect(
      retryService.deleteSession(created.id),
    ).resolves.toBeUndefined()
  })

  it('settles a follow-up tracker registered after the initial SDK teardown sweep', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const store = new SessionStore(path.join(directory, 'state'))
    const client = new FakeCopilotClient()
    const service = new AgentService(
      store,
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()
    const created = await service.createSession(directory, false, false)
    await service.sendMessage(created.id, 'Start guarded work')
    let acceptFollowUp!: (messageId: string) => void
    client.session.send = vi.fn(async ({ prompt }) => {
      client.session.sentPrompts.push(prompt)
      return new Promise<string>((resolve) => {
        acceptFollowUp = resolve
      })
    })
    const followingUp = service.sendMessage(
      created.id,
      'Follow up before the post-admission sweep',
    )
    await vi.waitFor(() =>
      expect(client.session.sentPrompts).toContain(
        'Follow up before the post-admission sweep',
      ),
    )
    client.session.resolvePrompt({
      id: randomUUID(),
      type: 'assistant.message',
      timestamp: new Date().toISOString(),
      parentId: null,
      data: { messageId: 'original-response', content: 'base answer' },
    } as AssistantMessageEvent)
    await vi.waitFor(() =>
      expect(
        service['pendingSdkFollowUps'].get(created.id)?.previousCompleted,
      ).toBe(true),
    )
    expect(service['sdkFollowUpTrackers'].has(created.id)).toBe(false)

    const failure = new Error('Provider deletion failed')
    client.deleteError = failure
    const deletionOutcome = service.deleteSession(created.id).then(
      () => undefined,
      (error: unknown) => error,
    )
    await vi.waitFor(() =>
      expect(service['deletingSessions'].has(created.id)).toBe(true),
    )

    const stopping = service.stop()
    expect(service['sdkFollowUpTrackers'].has(created.id)).toBe(false)
    acceptFollowUp('follow-up-message')
    await followingUp
    await vi.waitFor(() =>
      expect(client.deletedSessionIds).toContain(created.id),
    )
    await new Promise((resolve) => setImmediate(resolve))
    const settledAfterAdmissions =
      !service['sdkFollowUpTrackers'].has(created.id)
    if (!settledAfterAdmissions) {
      // Let the RED implementation finish so the regression reports the
      // missing post-admission sweep instead of wedging its own cleanup.
      client.session.resolveSessionIdle()
    }

    expect(await deletionOutcome).toBe(failure)
    await stopping
    expect(settledAfterAdmissions).toBe(true)
    expect(store.get(created.id)).toBeDefined()
  })

  it.each([
    ['provider message', new Error('Session not found: active-session')],
    [
      'provider code',
      Object.assign(new Error('Provider rejected deletion'), {
        code: 'SESSION_NOT_FOUND',
      }),
    ],
  ])('treats a missing SDK identity reported by %s as deleted', async (_label, missing) => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const store = new SessionStore(path.join(directory, 'state'))
    const client = new FakeCopilotClient()
    const service = new AgentService(
      store,
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()
    const created = await service.createSession(directory, false)
    client.deleteError = missing
    client.retireMissingSession = vi.fn(async () => {})

    await service.deleteSession(created.id)

    expect(client.retireMissingSession).toHaveBeenCalledWith(created.id)
    expect(store.get(created.id)).toBeUndefined()
    expect(service['sessions'].has(created.id)).toBe(false)
  })

  it('preserves an SDK session when missing-session retirement fails', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const store = new SessionStore(path.join(directory, 'state'))
    const client = new FakeCopilotClient()
    const service = new AgentService(
      store,
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()
    const created = await service.createSession(directory, false)
    client.deleteError = new Error(`Session not found: ${created.id}`)
    const retirementFailure = new Error('SDK local retirement failed')
    client.retireMissingSession = vi.fn(async () => {
      throw retirementFailure
    })

    await expect(service.deleteSession(created.id)).rejects.toBe(retirementFailure)

    expect(store.get(created.id)).toBeDefined()
    expect(service['sessions'].get(created.id)).toBe(client.session)
  })

  it('does not detach a retired missing SDK identity during shutdown', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const store = new SessionStore(path.join(directory, 'state'))
    const client = new FakeCopilotClient()
    const sdkSessions = new Map<string, CopilotSessionLike>()
    client.retireMissingSession = vi.fn(async (sessionId) => {
      sdkSessions.delete(sessionId)
    })
    client.stop = async () => {
      const results = await Promise.allSettled(
        [...sdkSessions.values()].map((session) => session.disconnect()),
      )
      return results.flatMap((result) =>
        result.status === 'rejected'
          ? [result.reason instanceof Error
              ? result.reason
              : new Error(String(result.reason))]
          : [],
      )
    }
    const service = new AgentService(
      store,
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()
    const created = await service.createSession(directory, false)
    sdkSessions.set(created.id, client.session)
    client.deleteError = new Error(`Session not found: ${created.id}`)

    await service.deleteSession(created.id)
    await service.stop()

    expect(client.retireMissingSession).toHaveBeenCalledWith(created.id)
    expect(client.session.disconnectCount).toBe(0)
  })

  it('preserves an SDK session when session.delete is not supported', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const store = new SessionStore(path.join(directory, 'state'))
    const client = new FakeCopilotClient()
    const service = new AgentService(
      store,
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()
    const created = await service.createSession(directory, false)
    const unsupported = Object.assign(
      new Error('Method not found: session.delete'),
      { code: -32601 },
    )
    client.deleteError = unsupported

    await expect(service.deleteSession(created.id)).rejects.toBe(unsupported)

    expect(store.get(created.id)).toBeDefined()
    expect(service['sessions'].get(created.id)).toBe(client.session)
  })

  it('rejects SDK-to-tmux activation after failed detach without reopening the terminal', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const terminal = {
      has: vi.fn(async () => false),
      send: vi.fn(async () => true),
      cancel: vi.fn(async () => true),
      reopen: vi.fn(async () => ({
        sessionName: 'agentic-remote',
        windowId: '@30',
      })),
    }
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
      async () => [],
      async () => undefined,
      terminal,
    )
    await service.start()
    const created = await service.createSession(directory, false)
    await service.store.setBackend(created.id, 'terminal')
    const failure = new Error('Detach failed')
    client.session.disconnectError = failure

    await expect(service.activateSession(created.id)).rejects.toBe(failure)

    expect(terminal.reopen).not.toHaveBeenCalled()
    expect(service['sessions'].get(created.id)).toBe(client.session)
  })

  it('performs failed creation cleanup without detaching', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()
    const failure = new Error('Mode unavailable')
    client.session.modeSetError = failure
    client.session.disconnectError = new Error('Detach failed')

    await expect(service.createSession(
      directory,
      false,
      true,
      'copilot',
      undefined,
      undefined,
      undefined,
      'plan',
    )).rejects.toBe(failure)

    expect(client.session.disconnectCount).toBe(0)
    expect(client.deletedSessionIds).toContain(client.session.sessionId)
  })

  it('extracts visible prompts while hiding injected context messages', () => {
    const events = JSON.parse(`[
      {
        "type":"user.message",
        "id":"user-1",
        "parentId":null,
        "timestamp":"2026-07-22T00:00:00.000Z",
        "data":{
          "content":"",
          "transformedContent":"<current_datetime>now</current_datetime>\\n\\nVisible prompt\\n\\n<system_reminder>hidden</system_reminder>"
        }
      },
      {
        "type":"user.message",
        "id":"user-2",
        "parentId":"user-1",
        "timestamp":"2026-07-22T00:00:01.000Z",
        "data":{
          "content":"<skill-context name=\\"internal\\">hidden</skill-context>"
        }
      },
      {
        "type":"user.message",
        "id":"user-3",
        "parentId":"user-2",
        "timestamp":"2026-07-22T00:00:02.000Z",
        "data":{"content":"Visible prompt"}
      },
      {
        "type":"user.message",
        "id":"agent-review",
        "parentId":"user-3",
        "timestamp":"2026-07-22T00:00:03.000Z",
        "data":{
          "source":"agent-session-id",
          "content":"Internal review request"
        }
      }
    ]`) as SessionEvent[]

    expect(messagesFromHistory(events)).toEqual([
      expect.objectContaining({ role: 'user', content: 'Visible prompt' }),
    ])
  })

  it('keeps parallel tool states and fails leftovers when a turn aborts', () => {
    const events = JSON.parse(`[
      {
        "type":"tool.execution_start",
        "id":"start-a",
        "parentId":null,
        "timestamp":"2026-07-22T00:00:00.000Z",
        "data":{"toolCallId":"a","toolName":"bash","arguments":{"command":"first"}}
      },
      {
        "type":"tool.execution_start",
        "id":"start-b",
        "parentId":"start-a",
        "timestamp":"2026-07-22T00:00:01.000Z",
        "data":{"toolCallId":"b","toolName":"view","arguments":{"path":"/tmp/file"}}
      },
      {
        "type":"tool.execution_complete",
        "id":"complete-b",
        "parentId":"start-b",
        "timestamp":"2026-07-22T00:00:02.000Z",
        "data":{"toolCallId":"b","success":true}
      },
      {
        "type":"abort",
        "id":"abort",
        "parentId":"complete-b",
        "timestamp":"2026-07-22T00:00:03.000Z",
        "data":{}
      }
    ]`) as SessionEvent[]

    expect(messagesFromHistory(events)).toEqual([
      expect.objectContaining({
        id: 'tool:a',
        activityStatus: 'failed',
      }),
      expect.objectContaining({
        id: 'tool:b',
        activityStatus: 'completed',
      }),
    ])
  })

  it('fails unfinished tools when a session shuts down', () => {
    const events = JSON.parse(`[
      {
        "type":"assistant.turn_start",
        "id":"turn-start",
        "parentId":null,
        "timestamp":"2026-07-22T00:00:00.000Z",
        "data":{"turnId":"turn"}
      },
      {
        "type":"tool.execution_start",
        "id":"tool-start",
        "parentId":"turn-start",
        "timestamp":"2026-07-22T00:00:01.000Z",
        "data":{"toolCallId":"call","toolName":"bash","arguments":{"command":"pnpm build"}}
      },
      {
        "type":"session.shutdown",
        "id":"shutdown",
        "parentId":"tool-start",
        "timestamp":"2026-07-22T00:00:02.000Z",
        "data":{"shutdownType":"routine"}
      }
    ]`) as SessionEvent[]

    expect(messagesFromHistory(events)).toEqual([
      expect.objectContaining({
        id: 'tool:call',
        activityStatus: 'failed',
      }),
    ])
  })

  it('renders successful task completion summaries as agent messages', () => {
    const events = JSON.parse(`[
      {
        "type":"assistant.message",
        "id":"empty-assistant",
        "parentId":null,
        "timestamp":"2026-07-22T00:00:00.000Z",
        "data":{"messageId":"empty-assistant","content":""}
      },
      {
        "type":"tool.execution_start",
        "id":"task-start",
        "parentId":"empty-assistant",
        "timestamp":"2026-07-22T00:00:01.000Z",
        "data":{
          "toolCallId":"task-call",
          "toolName":"task_complete",
          "arguments":{"summary":"**Done.** The requested work is live."}
        }
      },
      {
        "type":"tool.execution_complete",
        "id":"task-end",
        "parentId":"task-start",
        "timestamp":"2026-07-22T00:00:02.000Z",
        "data":{
          "toolCallId":"task-call",
          "success":true,
          "result":{
            "content":"Output too large to read at once. Saved to: /tmp/copilot-tool-output-summary.txt"
          }
        }
      },
      {
        "type":"session.idle",
        "id":"child-idle",
        "parentId":"task-end",
        "timestamp":"2026-07-22T00:00:02.050Z",
        "agentId":"child-agent",
        "data":{}
      },
      {
        "type":"session.task_complete",
        "id":"session-complete",
        "parentId":"child-idle",
        "timestamp":"2026-07-22T00:00:02.100Z",
        "data":{"summary":"**Done.** The complete authoritative summary is rendered."}
      }
    ]`) as SessionEvent[]

    expect(messagesFromHistory(events)).toEqual([
      expect.objectContaining({
        id: 'tool:task-call',
        role: 'assistant',
        content: '**Done.** The complete authoritative summary is rendered.',
        activityStatus: undefined,
        taskCompletion: {
          source: 'root-task-complete',
          toolCallId: 'task-call',
          completedAt: '2026-07-22T00:00:02.000Z',
        },
      }),
    ])
  })

  it('falls back to task completion arguments when the completion event has no summary', () => {
    const events = JSON.parse(`[
      {
        "type":"tool.execution_start",
        "id":"task-start",
        "parentId":null,
        "timestamp":"2026-07-22T00:00:01.000Z",
        "data":{
          "toolCallId":"task-call",
          "toolName":"task_complete",
          "arguments":{"summary":"**Done.** The complete argument summary is rendered."}
        }
      },
      {
        "type":"tool.execution_complete",
        "id":"task-end",
        "parentId":"task-start",
        "timestamp":"2026-07-22T00:00:02.000Z",
        "data":{
          "toolCallId":"task-call",
          "success":true,
          "result":{
            "content":"Output too large to read at once. Saved to: /tmp/copilot-tool-output-summary.txt"
          }
        }
      },
      {
        "type":"session.task_complete",
        "id":"session-complete",
        "parentId":"task-end",
        "timestamp":"2026-07-22T00:00:02.100Z",
        "data":{}
      }
    ]`) as SessionEvent[]

    expect(messagesFromHistory(events)).toEqual([
      expect.objectContaining({
        id: 'tool:task-call',
        role: 'assistant',
        content: '**Done.** The complete argument summary is rendered.',
      }),
    ])
  })

  it('correlates completion event summaries with their task completion result', () => {
    const events = JSON.parse(`[
      {
        "type":"tool.execution_start",
        "id":"task-a-start",
        "parentId":null,
        "timestamp":"2026-07-22T00:00:01.000Z",
        "data":{
          "toolCallId":"task-a",
          "toolName":"task_complete",
          "arguments":{"summary":"Task A argument summary"}
        }
      },
      {
        "type":"tool.execution_complete",
        "id":"task-a-end",
        "parentId":"task-a-start",
        "timestamp":"2026-07-22T00:00:02.000Z",
        "data":{"toolCallId":"task-a","success":true}
      },
      {
        "type":"assistant.turn_end",
        "id":"turn-a-end",
        "parentId":"task-a-end",
        "timestamp":"2026-07-22T00:00:02.100Z",
        "data":{}
      },
      {
        "type":"user.message",
        "id":"user-b",
        "parentId":"turn-a-end",
        "timestamp":"2026-07-22T00:00:03.000Z",
        "data":{"content":"Run task B"}
      },
      {
        "type":"tool.execution_start",
        "id":"task-b-start",
        "parentId":"user-b",
        "timestamp":"2026-07-22T00:00:04.000Z",
        "data":{
          "toolCallId":"task-b",
          "toolName":"task_complete",
          "arguments":{"summary":"Task B argument summary"}
        }
      },
      {
        "type":"tool.execution_complete",
        "id":"task-b-end",
        "parentId":"task-b-start",
        "timestamp":"2026-07-22T00:00:05.000Z",
        "data":{"toolCallId":"task-b","success":true}
      },
      {
        "type":"session.task_complete",
        "id":"task-b-session-complete",
        "parentId":null,
        "timestamp":"2026-07-22T00:00:05.100Z",
        "data":{"summary":"Task B canonical summary"}
      }
    ]`) as SessionEvent[]

    expect(
      messagesFromHistory(events)
        .filter((message) => message.taskCompletion)
        .map((message) => message.content),
    ).toEqual(['Task A argument summary', 'Task B canonical summary'])
  })

  it('uses the completion event summary when task completion arguments are absent', () => {
    const events = JSON.parse(`[
      {
        "type":"tool.execution_start",
        "id":"task-start",
        "parentId":null,
        "timestamp":"2026-07-22T00:00:01.000Z",
        "data":{
          "toolCallId":"task-call",
          "toolName":"task_complete",
          "arguments":{}
        }
      },
      {
        "type":"tool.execution_complete",
        "id":"task-end",
        "parentId":"task-start",
        "timestamp":"2026-07-22T00:00:02.000Z",
        "data":{
          "toolCallId":"task-call",
          "success":true,
          "result":{"content":"Tool result is not the final summary."}
        }
      },
      {
        "type":"session.task_complete",
        "id":"session-complete",
        "parentId":"task-end",
        "timestamp":"2026-07-22T00:00:02.100Z",
        "data":{"summary":"**Done.** The event-only summary is rendered."}
      }
    ]`) as SessionEvent[]

    expect(messagesFromHistory(events)).toEqual([
      expect.objectContaining({
        id: 'tool:task-call',
        role: 'assistant',
        content: '**Done.** The event-only summary is rendered.',
      }),
    ])
  })

  it.each([
    { label: 'success false', data: { success: false } },
    { label: 'continue outcome', data: { outcome: 'continue' } },
    { label: 'blocked outcome', data: { outcome: 'blocked' } },
  ])('does not render a rejected task completion with $label', ({ data }) => {
    const events = JSON.parse(JSON.stringify([
      {
        type: 'tool.execution_start',
        id: 'task-start',
        parentId: null,
        timestamp: '2026-07-22T00:00:01.000Z',
        data: {
          toolCallId: 'task-call',
          toolName: 'task_complete',
          arguments: { summary: 'Task argument summary' },
        },
      },
      {
        type: 'tool.execution_complete',
        id: 'task-end',
        parentId: 'task-start',
        timestamp: '2026-07-22T00:00:02.000Z',
        data: { toolCallId: 'task-call', success: true },
      },
      {
        type: 'session.task_complete',
        id: 'session-complete',
        parentId: 'task-end',
        timestamp: '2026-07-22T00:00:02.100Z',
        data: { ...data, summary: 'Rejected canonical summary' },
      },
    ])) as SessionEvent[]

    const [message] = messagesFromHistory(events)
    expect(message).toMatchObject({
      id: 'tool:task-call',
      role: 'activity',
      activityStatus: 'completed',
    })
    expect(message.taskCompletion).toBeUndefined()
  })

  it('keeps failed task completion calls as failed activity', () => {
    const events = JSON.parse(`[
      {
        "type":"tool.execution_start",
        "id":"task-start",
        "parentId":null,
        "timestamp":"2026-07-22T00:00:00.000Z",
        "data":{
          "toolCallId":"task-call",
          "toolName":"task_complete",
          "arguments":{"summary":"This should not be presented as complete."}
        }
      },
      {
        "type":"tool.execution_complete",
        "id":"task-end",
        "parentId":"task-start",
        "timestamp":"2026-07-22T00:00:01.000Z",
        "data":{"toolCallId":"task-call","success":false}
      }
    ]`) as SessionEvent[]

    expect(messagesFromHistory(events)).toEqual([
      expect.objectContaining({
        id: 'tool:task-call',
        role: 'activity',
        activityStatus: 'failed',
        activityResult: 'Error: tool failed; inspect the session log',
        activityDurationMs: 1_000,
      }),
    ])
  })

  it('keeps successful non-completion tool results as activity', () => {
    const events = JSON.parse(`[
      {
        "type":"tool.execution_start",
        "id":"bash-start",
        "parentId":null,
        "timestamp":"2026-07-22T00:00:00.000Z",
        "data":{
          "toolCallId":"bash-call",
          "toolName":"bash",
          "arguments":{"command":"pnpm test"}
        }
      },
      {
        "type":"tool.execution_complete",
        "id":"bash-end",
        "parentId":"bash-start",
        "timestamp":"2026-07-22T00:00:01.000Z",
        "data":{
          "toolCallId":"bash-call",
          "success":true,
          "result":{"content":"All tests passed"}
        }
      }
    ]`) as SessionEvent[]

    expect(messagesFromHistory(events)).toEqual([
      expect.objectContaining({
        id: 'tool:bash-call',
        role: 'activity',
        content: 'Bash\n$ pnpm test',
        activityStatus: 'completed',
        activityResult: 'All tests passed',
        activityDurationMs: 1_000,
      }),
    ])
  })

  it('groups activity beneath a skill and preserves failed results', () => {
    const events = JSON.parse(`[
      {
        "type":"tool.execution_start",
        "id":"skill-start",
        "parentId":null,
        "timestamp":"2026-08-28T00:00:00.000Z",
        "data":{
          "toolCallId":"skill-call",
          "toolName":"skill",
          "arguments":{"skill":"service-inventory"}
        }
      },
      {
        "type":"tool.execution_start",
        "id":"mcp-start",
        "parentId":"skill-start",
        "timestamp":"2026-08-28T00:00:01.000Z",
        "data":{
          "toolCallId":"mcp-call",
          "parentToolCallId":"skill-call",
          "toolName":"mcp:configuration-service-search_config_keys",
          "mcpServerName":"configuration-service",
          "mcpToolName":"search_config_keys",
          "arguments":{"query":"cache"}
        }
      },
      {
        "type":"tool.execution_complete",
        "id":"mcp-end",
        "parentId":"mcp-start",
        "timestamp":"2026-08-28T00:00:03.500Z",
        "data":{
          "toolCallId":"mcp-call",
          "success":false,
          "result":{"content":"404 operation not found"}
        }
      }
    ]`) as SessionEvent[]

    expect(messagesFromHistory(events)).toEqual([
      expect.objectContaining({
        id: 'tool:skill-call',
        activityKind: 'skill',
      }),
      expect.objectContaining({
        id: 'tool:mcp-call',
        activityKind: 'tool',
        content: expect.stringContaining('MCP · Configuration Service · Search Config Keys'),
        activityGroupId: 'tool:skill-call',
        activityResult: 'Error: 404 operation not found',
        activityDurationMs: 2_500,
      }),
    ])
  })

  it('includes sub-agent tool calls beneath their agent heading', () => {
    const events = JSON.parse(`[
      {
        "type":"tool.execution_start",
        "id":"agent-start",
        "parentId":null,
        "timestamp":"2026-08-28T00:00:00.000Z",
        "data":{
          "toolCallId":"agent-call",
          "toolName":"task",
          "arguments":{
            "agent_type":"rubber-duck",
            "description":"Review the cache path"
          }
        }
      },
      {
        "type":"tool.execution_start",
        "id":"child-start",
        "agentId":"rubber-duck-1",
        "parentId":"agent-start",
        "timestamp":"2026-08-28T00:00:01.000Z",
        "data":{
          "toolCallId":"child-call",
          "parentToolCallId":"agent-call",
          "toolName":"read",
          "arguments":{"path":"cache.md"}
        }
      },
      {
        "type":"tool.execution_complete",
        "id":"child-end",
        "agentId":"rubber-duck-1",
        "parentId":"child-start",
        "timestamp":"2026-08-28T00:00:02.000Z",
        "data":{
          "toolCallId":"child-call",
          "success":true,
          "result":{"content":"12 lines read"}
        }
      }
    ]`) as SessionEvent[]

    expect(messagesFromHistory(events)).toEqual([
      expect.objectContaining({
        id: 'tool:agent-call',
        activityKind: 'agent',
      }),
      expect.objectContaining({
        id: 'tool:child-call',
        activityGroupId: 'tool:agent-call',
        activityResult: '12 lines read',
        activityDurationMs: 1_000,
      }),
    ])
  })

  it('uses tool ownership instead of chronological event links for grouping', () => {
    const events = JSON.parse(`[
      {
        "type":"tool.execution_start",
        "id":"skill-start",
        "parentId":null,
        "timestamp":"2026-08-28T00:00:00.000Z",
        "data":{
          "toolCallId":"skill-call",
          "toolName":"skill",
          "arguments":{"skill":"service-inventory"}
        }
      },
      {
        "type":"tool.execution_start",
        "id":"unrelated-start",
        "parentId":"skill-start",
        "timestamp":"2026-08-28T00:00:01.000Z",
        "data":{
          "toolCallId":"unrelated-call",
          "toolName":"read",
          "arguments":{"path":"README.md"}
        }
      },
      {
        "type":"tool.execution_start",
        "id":"agent-start",
        "parentId":"unrelated-start",
        "timestamp":"2026-08-28T00:00:02.000Z",
        "data":{
          "toolCallId":"agent-call",
          "toolName":"task",
          "arguments":{"agent_type":"reviewer"}
        }
      },
      {
        "type":"subagent.started",
        "id":"subagent-start",
        "agentId":"reviewer-1",
        "parentId":"agent-start",
        "timestamp":"2026-08-28T00:00:03.000Z",
        "data":{
          "toolCallId":"agent-call",
          "agentName":"reviewer",
          "agentDisplayName":"Reviewer",
          "agentDescription":"Review the change"
        }
      },
      {
        "type":"tool.execution_start",
        "id":"child-start",
        "agentId":"reviewer-1",
        "parentId":"subagent-start",
        "timestamp":"2026-08-28T00:00:04.000Z",
        "data":{
          "toolCallId":"child-call",
          "toolName":"read",
          "arguments":{"path":"src/App.tsx"}
        }
      },
      {
        "type":"tool.execution_start",
        "id":"nested-skill-start",
        "agentId":"reviewer-1",
        "parentId":"child-start",
        "timestamp":"2026-08-28T00:00:05.000Z",
        "data":{
          "toolCallId":"nested-skill-call",
          "parentToolCallId":"agent-call",
          "toolName":"skill",
          "arguments":{"skill":"agentic-remote-navigation"}
        }
      },
      {
        "type":"tool.execution_start",
        "id":"nested-child-start",
        "agentId":"reviewer-1",
        "parentId":"nested-skill-start",
        "timestamp":"2026-08-28T00:00:06.000Z",
        "data":{
          "toolCallId":"nested-child-call",
          "parentToolCallId":"nested-skill-call",
          "toolName":"read",
          "arguments":{"path":"docs/app-spec.md"}
        }
      }
    ]`) as SessionEvent[]

    expect(messagesFromHistory(events)).toEqual([
      expect.objectContaining({
        id: 'tool:skill-call',
        activityGroupId: undefined,
      }),
      expect.objectContaining({
        id: 'tool:unrelated-call',
        activityGroupId: undefined,
      }),
      expect.objectContaining({
        id: 'tool:agent-call',
        activityGroupId: undefined,
      }),
      expect.objectContaining({
        id: 'tool:child-call',
        activityGroupId: 'tool:agent-call',
      }),
      expect.objectContaining({
        id: 'tool:nested-skill-call',
        activityGroupId: 'tool:agent-call',
      }),
      expect.objectContaining({
        id: 'tool:nested-child-call',
        activityGroupId: 'tool:nested-skill-call',
      }),
    ])
  })

  it('shows the skill name in skill activity titles', () => {
    const events = JSON.parse(`[
      {
        "type":"tool.execution_start",
        "id":"skill-start",
        "parentId":null,
        "timestamp":"2026-08-28T00:00:00.000Z",
        "data":{
          "toolCallId":"skill-call",
          "toolName":"skill",
          "arguments":{"skill":"agentic-remote-navigation"}
        }
      }
    ]`) as SessionEvent[]

    expect(messagesFromHistory(events)).toEqual([
      expect.objectContaining({
        id: 'tool:skill-call',
        content: 'Skill (agentic-remote-navigation)',
        activityStatus: 'running',
      }),
    ])
  })

  it('labels MCP tool activity with its server and operation', () => {
    const events = JSON.parse(`[
      {
        "type":"tool.execution_start",
        "id":"mcp-start",
        "parentId":null,
        "timestamp":"2026-08-28T00:00:00.000Z",
        "data":{
          "toolCallId":"mcp-call",
          "toolName":"github-mcp-server-search_repositories",
          "toolTitle":"Search repositories",
          "mcpServerName":"github-mcp-server",
          "mcpToolName":"search_repositories",
          "arguments":{"query":"agentic-remote"}
        }
      }
    ]`) as SessionEvent[]

    expect(messagesFromHistory(events)).toEqual([
      expect.objectContaining({
        id: 'tool:mcp-call',
        content: 'MCP · GitHub · Search Repositories\nagentic-remote',
        activityStatus: 'running',
      }),
    ])
  })

  it('names the background agent that keeps a turn open', () => {
    const events = JSON.parse(`[
      {
        "type":"tool.execution_start",
        "id":"task-start",
        "parentId":null,
        "timestamp":"2026-08-28T00:00:00.000Z",
        "data":{
          "toolCallId":"task-call",
          "toolName":"task",
          "arguments":{
            "agent_type":"rubber-duck",
            "description":"Final cache RCA review",
            "prompt":"Review the artifact"
          }
        }
      }
    ]`) as SessionEvent[]

    expect(messagesFromHistory(events)).toEqual([
      expect.objectContaining({
        id: 'tool:task-call',
        content: 'Agent (rubber-duck) · Final cache RCA review',
        activityStatus: 'running',
      }),
    ])
  })

  it('refuses as a conflict to restart a session that is still working', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-busy-restart-'))
    directories.push(directory)
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      new FakeCopilotClient(),
      async () => [],
      async () => undefined,
    )
    await service.start()
    const created = await service.createSession(directory, false)
    await service.store.updateStatus(created.id, 'running')

    await expect(service.restartSession(created.id)).rejects.toMatchObject({
      message: 'Session can only restart while idle',
      statusCode: 409,
      reasonCode: 'restart.not-idle',
    })
    await service.stop()
  })

  it('restarts a queue left standing by a drain that failed', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-drain-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()
    const created = await service.createSession(directory, false)
    // A queue left standing by a drain that failed: the prompt is back on the
    // queue and the session is idle, with nothing running to take it off.
    await service.store.enqueuePrompt(created.id, {
      id: 'waiting-1',
      content: 'the one that was waiting',
      createdAt: '2026-09-02T00:00:00.000Z',
    })

    // A drain that failed puts its prompt back and leaves nothing running to
    // take it off again. Every message written afterwards joined the queue
    // behind it, and all of them stayed there.
    await service.sendMessage(created.id, 'written afterwards')

    await vi.waitFor(() => {
      expect(client.session.sentPrompts).toContain('the one that was waiting')
    })
  })

  it('keeps the reservation while a second send is still on its way', async () => {
    // Immediate terminal sends are FIFO. Once the first delivery releases the
    // lane, the second still needs its own reservation until it is delivered.
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-hold-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const gates: (() => void)[] = []
    const terminal = {
      has: vi.fn(async () => true),
      send: vi.fn(
        async () =>
          new Promise<boolean>((resolve) => {
            gates.push(() => resolve(true))
          }),
      ),
      cancel: vi.fn(async () => true),
    }
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [
        {
          id: client.session.sessionId,
          cwd: directory,
          title: 'External session',
          updatedAt: new Date().toISOString(),
        },
      ],
      async () => undefined,
      async () => [],
      async () => undefined,
      terminal,
    )
    await service.start()

    const first = service.sendMessage(client.session.sessionId, 'one', false)
    const second = service.sendMessage(client.session.sessionId, 'two', false)
    await vi.waitFor(() => expect(gates.length).toBe(1))

    // The first delivery releases the lane, then the second begins.
    gates[0]()
    await vi.waitFor(() => expect(gates.length).toBe(2))
    await first.catch(() => undefined)

    // The second delivery still holds the session against lifecycle work.
    expect(service['dispatchingSessions'].get(client.session.sessionId)).toBeGreaterThan(0)
    await expect(
      service.restartSession(client.session.sessionId),
    ).rejects.toMatchObject({ statusCode: 409 })

    gates[1]()
    await second.catch(() => undefined)
    await service.stop()
  })

  it('lists, updates, and cancels SDK background tasks independently of session status', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-tasks-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
    )
    let taskEventCount = 0
    service.on('event', (event) => {
      if (event.type === 'session.tasks.updated') {
        taskEventCount += 1
      }
    })

    await service.start()
    const created = await service.createSession(directory, false)
    client.session.backgroundTasks.push({
      type: 'agent',
      id: 'task-1',
      description: 'Inspect the repository',
      status: 'running',
      startedAt: '2026-08-31T18:00:00.000Z',
      agentType: 'explore',
      executionMode: 'background',
    })
    client.session.taskProgress.set('task-1', {
      type: 'agent',
      latestIntent: 'Reading source files',
      recentActivity: [
        {
          message: '▸ view',
          timestamp: '2026-08-31T18:00:01.000Z',
        },
      ],
    })

    await expect(service.listBackgroundTasks(created.id)).resolves.toMatchObject({
      runningCount: 1,
      supported: true,
      tasks: [
        {
          id: 'task-1',
          status: 'running',
          progress: { latestIntent: 'Reading source files' },
        },
      ],
    })
    expect(taskEventCount).toBeGreaterThan(0)

    await expect(
      service.cancelBackgroundTask(created.id, 'task-1'),
    ).resolves.toMatchObject({
      runningCount: 0,
      tasks: [{ id: 'task-1', status: 'cancelled', canCancel: false }],
    })
    await service.stop()
  })

  it('reads one background task whole as last listed, without asking the runtime again', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-tasks-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()
    const created = await service.createSession(directory, false)
    client.session.backgroundTasks.push({
      type: 'agent',
      id: 'task-1',
      description: 'Inspect the repository',
      status: 'running',
      startedAt: '2026-08-31T18:00:00.000Z',
      agentType: 'explore',
      prompt: 'Inspect every file '.repeat(400),
      executionMode: 'background',
    })
    client.session.taskProgress.set('task-1', {
      type: 'agent',
      recentActivity: [{ message: '▸ view', timestamp: '2026-08-31T18:00:01.000Z' }],
    })
    const listed = await service.listBackgroundTasks(created.id)
    const asked = vi.spyOn(client.session.rpc.tasks, 'list')
    const progress = vi.spyOn(client.session.rpc.tasks, 'getProgress')

    const task = await service.readBackgroundTask(created.id, 'task-1')
    expect(task).toEqual(listed.tasks[0])
    expect(task.prompt).toHaveLength('Inspect every file '.repeat(400).length)
    // Opening a task while it changes must not set the runtime polling.
    expect(asked).not.toHaveBeenCalled()
    expect(progress).not.toHaveBeenCalled()
    // A fresh copy each time.
    task.progress!.recentActivity!.push({ message: 'altered', timestamp: '2026-08-31T18:00:02.000Z' })
    expect((await service.readBackgroundTask(created.id, 'task-1')).progress?.recentActivity).toHaveLength(1)

    // One the published list does not have is not found, still without asking.
    client.session.backgroundTasks.push({
      type: 'shell',
      id: 'shell-2',
      description: 'Run the build',
      status: 'running',
      startedAt: '2026-08-31T18:01:00.000Z',
    })
    await expect(service.readBackgroundTask(created.id, 'shell-2'))
      .rejects.toMatchObject({ message: 'Background task not found', statusCode: 404 })
    expect(asked).not.toHaveBeenCalled()
    expect(progress).not.toHaveBeenCalled()

    // A session whose tasks were never listed here is listed once.
    service['backgroundTaskTracker'].remove(created.id)
    await expect(service.readBackgroundTask(created.id, 'shell-2')).resolves.toMatchObject({ id: 'shell-2' })
    expect(asked).toHaveBeenCalledOnce()
    await expect(service.readBackgroundTask(created.id, 'missing')).rejects.toThrow('Background task not found')
    expect(asked).toHaveBeenCalledOnce()
    await expect(service.readBackgroundTask('missing-session', 'task-1')).rejects.toThrow('Session not found')
    await service.stop()
  })

  it('ignores SDK client-owned tasks and progress when listing background tasks', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-tasks-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()
    const created = await service.createSession(directory, false)
    ;(client.session.backgroundTasks as unknown[]).push({
      type: 'client',
      id: 'client-task',
      clientTaskId: 'owner-key',
      status: 'running',
      startedAt: '2026-10-05T18:00:00.000Z',
    })
    client.session.backgroundTasks.push({
      type: 'shell',
      id: 'shell-task',
      description: 'Run the build',
      status: 'running',
      startedAt: '2026-10-05T18:00:01.000Z',
    })
    ;(client.session.taskProgress as Map<string, unknown>).set('shell-task', { type: 'client' })

    const listed = await service.listBackgroundTasks(created.id)
    expect(listed.tasks.map((task) => task.id)).toEqual(['shell-task'])
    expect(listed.tasks[0].progress).toBeUndefined()
    expect(listed.runningCount).toBe(1)
    await service.stop()
  })

  it.each([
    ['an interrupted', (session: SessionDetail) => {
      session.interruption = { detectedAt: '2026-12-17T15:00:00.000Z', previousStatus: 'idle', cause: 'restart' }
    }],
    ['an archived', (session: SessionDetail) => {
      session.archivedAt = '2026-12-17T15:00:00.000Z'
    }],
  ])('lists no tasks for %s SDK session without asking its attached runtime until it is reopened', async (_retained, retain) => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-tasks-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()
    const created = await service.createSession(directory, false)
    client.session.backgroundTasks.push({
      type: 'shell',
      id: 'shell-task',
      description: 'Run the build',
      status: 'running',
      startedAt: '2026-12-17T15:00:01.000Z',
    })
    await service.store.update(created.id, retain)
    expect(service['sessions'].has(created.id)).toBe(true)
    const asked = vi.spyOn(client.session.rpc.tasks, 'list')
    const published: unknown[] = []
    service.on('event', (event) => {
      if (event.type === 'session.tasks.updated' && event.sessionId === created.id) published.push(event)
    })
    const reopenFirst = {
      statusCode: 409,
      message: 'Reopen the retained session before using its provider runtime.',
    }

    // Reading one task with nothing listed yet would ask the runtime.
    await expect(service.readBackgroundTask(created.id, 'shell-task')).rejects.toMatchObject(reopenFirst)
    // The browser lists every session's tasks, not just the open one's.
    await expect(service.listBackgroundTasks(created.id)).resolves.toMatchObject({
      supported: true,
      runningCount: 0,
      tasks: [],
    })
    expect(asked).not.toHaveBeenCalled()
    // That passive list is not the runtime's, so reading a task still needs Reopen.
    await expect(service.readBackgroundTask(created.id, 'shell-task')).rejects.toMatchObject(reopenFirst)
    // Using the runtime still takes an explicit reopen.
    await expect(service.cancelBackgroundTask(created.id, 'shell-task')).rejects.toMatchObject(reopenFirst)
    expect(asked).not.toHaveBeenCalled()

    await service.activateSession(created.id)
    // No task event corrects the empty list a browser kept, so Reopen does.
    await vi.waitFor(() => expect(published.at(-1)).toMatchObject({
      runningCount: 1,
      tasks: [{ id: 'shell-task', status: 'running' }],
    }))
    await expect(service.listBackgroundTasks(created.id)).resolves.toMatchObject({
      runningCount: 1,
      tasks: [{ id: 'shell-task', status: 'running' }],
    })
    expect(asked).toHaveBeenCalled()
    await service.stop()
  })

  it('keeps a retained SDK session\'s published tasks for its list and reads, without asking its runtime', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-tasks-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()
    const created = await service.createSession(directory, false)
    client.session.backgroundTasks.push({
      type: 'shell',
      id: 'shell-task',
      description: 'Run the build',
      status: 'running',
      startedAt: '2026-12-18T04:00:01.000Z',
    })
    await service.listBackgroundTasks(created.id)
    await service.store.update(created.id, (session) => {
      session.interruption = { detectedAt: '2026-12-18T04:00:02.000Z', previousStatus: 'idle', cause: 'restart' }
    })
    const asked = vi.spyOn(client.session.rpc.tasks, 'list')

    // A passive list answers with what the runtime last published, uncleared.
    await expect(service.listBackgroundTasks(created.id)).resolves.toMatchObject({
      runningCount: 1,
      tasks: [{ id: 'shell-task', status: 'running' }],
    })
    await expect(service.readBackgroundTask(created.id, 'shell-task')).resolves.toMatchObject({
      id: 'shell-task',
      status: 'running',
    })
    expect(asked).not.toHaveBeenCalled()
    await service.stop()
  })

  it('keeps the close refusal for a retained SDK session that is closing or closed', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-tasks-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()
    const created = await service.createSession(directory, false)
    await service.store.update(created.id, (session) => {
      session.interruption = { detectedAt: '2026-12-17T15:00:00.000Z', previousStatus: 'idle', cause: 'restart' }
    })
    const closedFirst = {
      statusCode: 409,
      message: 'Reopen the closed session before using its provider runtime.',
    }
    // A passive list just before Close leaves nothing a task read could be answered from.
    await expect(service.listBackgroundTasks(created.id)).resolves.toMatchObject({ tasks: [] })

    service['closingSessions'].add(created.id)
    await expect(service.listBackgroundTasks(created.id)).rejects.toMatchObject(closedFirst)
    await expect(service.readBackgroundTask(created.id, 'shell-task')).rejects.toMatchObject(closedFirst)
    service['closingSessions'].delete(created.id)
    await service.store.update(created.id, (session) => {
      session.closedAt = '2026-12-17T15:00:02.000Z'
    })
    await expect(service.listBackgroundTasks(created.id)).rejects.toMatchObject(closedFirst)
    await expect(service.readBackgroundTask(created.id, 'shell-task')).rejects.toMatchObject(closedFirst)
    await service.stop()
  })

  it.each([
    [{ kind: 'set-model', model: 'fixture-model', warning: 'Uses premium requests' }, 'Model set to fixture-model\n\nUses premium requests'],
    [{ kind: 'set-plan-model', planModel: 'plan-model', message: 'Plan model set to plan-model' }, 'Plan model set to plan-model'],
    [{ kind: 'add-timeline-entry', entry: { type: 'info', text: '\u001b[1mTimeline note\u001b[0m' } }, 'Timeline note'],
    [{ kind: 'show-dialog', dialog: { kind: 'model-picker' } }, '/usage'],
  ] as const)('renders SDK slash-command result %o as a notice', async (result, expected) => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()
    await service.createSession(directory)
    vi.spyOn(client.session.rpc.commands, 'invoke').mockResolvedValueOnce(
      result as unknown as Awaited<ReturnType<typeof client.session.rpc.commands.invoke>>,
    )
    const updated = await service.executeCommand(client.session.sessionId, '/usage')
    expect(updated.messages.filter((message) => message.role === 'notice').at(-1)?.content)
      .toBe(expected)
    await service.stop()
  })

  it('keeps legacy factory permission titles from older runtimes', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()
    vi.spyOn(client, 'createSession').mockImplementationOnce(async (config) => {
      client.createdConfigs.push(config)
      return new DeferredSession('factory-session')
    })
    const guarded = await service.createSession(directory, false, false)
    const handler = client.createdConfigs.at(-1)?.onPermissionRequest
    if (!handler) throw new Error('Permission handler was not configured')
    const response = handler(
      { kind: 'factory', operation: 'author', name: 'release-notes' } as unknown as Parameters<typeof handler>[0],
      { sessionId: guarded.id },
    )
    await vi.waitFor(() =>
      expect(service.store.get(guarded.id)?.pendingPermission?.title).toBe('Author factory release-notes'),
    )
    const request = service.store.get(guarded.id)!.pendingPermission!
    await service.replyPermission(guarded.id, request.requestId, 'allow-once')
    await expect(response).resolves.toEqual({ kind: 'approve-once' })
    await service.stop()
  })

  it.each([
    ['visible background agent', 0],
    ['hidden background agent', 101],
  ] as const)('holds an SDK queue behind a %s', async (_placement, newerTaskCount) => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-tasks-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
    )

    await service.start()
    const created = await service.createSession(directory, false)
    const backgroundAgent = {
      type: 'agent' as const,
      id: 'task-queue',
      description: 'Review the repository',
      status: 'running' as const,
      startedAt: '2026-09-07T20:00:00.000Z',
      agentType: 'general-purpose',
      executionMode: 'background' as const,
    }
    const newerTasks = Array.from({ length: newerTaskCount }, (_, index): CopilotTaskInfo => ({
      type: 'shell',
      id: `shell-${index}`,
      command: 'Synthetic shell work',
      status: 'running',
      startedAt: new Date(Date.parse('2026-09-07T20:02:00.000Z') + index * 1000).toISOString(),
    }))
    client.session.backgroundTasks.push(backgroundAgent, ...newerTasks)
    const progress = vi.spyOn(client.session.rpc.tasks, 'getProgress')
    const taskUpdates: ServerEvent[] = []
    service.on('event', (event) => {
      if (event.type === 'session.tasks.updated') taskUpdates.push(event)
    })
    try {
      const displayed = await service.listBackgroundTasks(created.id)
      const expected = newerTaskCount
        ? newerTasks.slice(-MAX_BACKGROUND_TASKS).reverse().map(({ id }) => id)
        : [backgroundAgent.id]
      expect(displayed.tasks.map(({ id }) => id)).toEqual(expected)
      expect(progress).toHaveBeenCalledTimes(expected.length)
      expect(displayed).toHaveProperty('hasRunningBackgroundAgent', true)

      const queued = await service.sendMessage(
        created.id,
        'Continue after the review',
        true,
      )
      expect(queued.queuedPrompts).toEqual([
        expect.objectContaining({ content: 'Continue after the review' }),
      ])
      expect(client.session.sentPrompts).toEqual([])

      Object.assign(backgroundAgent, {
        status: 'completed',
        completedAt: '2026-09-07T20:04:00.000Z',
      })
      client.session.emit({
        type: 'session.background_tasks_changed',
        id: 'tasks-changed',
        parentId: null,
        timestamp: '2026-09-07T20:04:00.000Z',
        data: {},
      } as SessionEvent)

      await vi.waitFor(() =>
        expect(client.session.sentPrompts).toEqual([
          'Continue after the review',
        ]),
      )
      expect(service.store.get(created.id)?.queuedCount).toBe(0)
      expect(await service.listBackgroundTasks(created.id)).toHaveProperty('hasRunningBackgroundAgent', false)
      expect(taskUpdates.at(-1)).toMatchObject({ hasRunningBackgroundAgent: false })
    } finally {
      client.session.resolvePrompt()
      await service.stop()
    }
  })

  it('publishes the hidden SDK agent to current and reconnecting readers while shell progress stalls and fails', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-tasks-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')), client, async () => [], async () => undefined,
    )
    await service.start()
    const created = await service.createSession(directory, false)
    client.session.backgroundTasks.push({
      type: 'shell', id: 'previous-shell', status: 'running', startedAt: '2026-09-08T13:59:00.000Z',
    })
    const previous = await service.listBackgroundTasks(created.id)
    const agent: CopilotTaskInfo = {
      type: 'agent', id: 'hidden-review', status: 'running', executionMode: 'background',
      startedAt: '2026-09-08T14:00:00.000Z',
    }
    client.session.backgroundTasks.push(agent, ...Array.from({ length: 101 }, (_, index): CopilotTaskInfo => ({
      type: 'shell', id: `shell-${index}`, status: 'running', startedAt: '2026-09-08T14:01:00.000Z',
    })))

    type TaskEvent = Extract<ServerEvent, { type: 'session.tasks.updated' }>
    function listen() {
      const events: TaskEvent[] = []
      service.on('event', (event) => {
        if (event.type === 'session.tasks.updated') events.push(event)
      })
      return events
    }
    const events = listen()
    const failed = new Error('Synthetic progress failure')
    let releaseProgress!: () => void
    const barrier = new Promise<void>((resolve) => { releaseProgress = resolve })
    const readProgress = client.session.rpc.tasks.getProgress
    const progress = vi.spyOn(client.session.rpc.tasks, 'getProgress').mockImplementation(async (options) => {
      if (options.id !== 'shell-0') return readProgress(options)
      await barrier
      throw failed
    })
    const listing = service.listBackgroundTasks(created.id).catch((error: unknown) => error)
    let reconnect: Promise<unknown> | undefined
    try {
      await vi.waitFor(() => expect(progress).toHaveBeenCalledWith({ id: 'shell-0' }))
      expect(events.at(-1)).toMatchObject({ tasks: previous.tasks, hasRunningBackgroundAgent: true })
      expect(hasRunningBackgroundAgent(events.at(-1))).toBe(true)

      const reconnected = listen()
      reconnect = service.listBackgroundTasks(created.id).catch((error: unknown) => error)
      await vi.waitFor(() => expect(reconnected.at(-1)).toMatchObject({
        tasks: previous.tasks, hasRunningBackgroundAgent: true,
      }))
      await service.sendMessage(created.id, 'Queue while progress waits', true)
      expect(service.store.get(created.id)?.queuedCount).toBe(1)
      expect(client.session.sentPrompts).toEqual([])

      releaseProgress()
      expect(await listing).toBe(failed)
      expect(await reconnect).toBe(failed)
      expect(hasRunningBackgroundAgent(events.at(-1))).toBe(true)

      agent.status = 'completed'
      await expect(service.listBackgroundTasks(created.id)).rejects.toBe(failed)
      expect(events.at(-1)).toMatchObject({ tasks: previous.tasks, hasRunningBackgroundAgent: false })
      await vi.waitFor(() => expect(client.session.sentPrompts).toEqual(['Queue while progress waits']))

      progress.mockRestore()
      const recovered = await service.listBackgroundTasks(created.id)
      expect(recovered.hasRunningBackgroundAgent).toBe(false)
      expect(recovered.tasks).toHaveLength(MAX_BACKGROUND_TASKS)
      expect(recovered.tasks.every((task) => task.id.startsWith('shell-'))).toBe(true)
    } finally {
      releaseProgress()
      await Promise.all([listing, reconnect])
      client.session.resolvePrompt()
      await service.stop()
    }
  })

  it('releases the SDK queue after the final agent finishes even if unrelated task progress fails', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-tasks-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')), client, async () => [], async () => undefined,
    )
    await service.start()
    const created = await service.createSession(directory, false)
    const review: CopilotTaskInfo = {
      type: 'agent', id: 'review', status: 'running', executionMode: 'background',
      startedAt: '2026-09-08T14:00:00.000Z',
    }
    client.session.backgroundTasks.push(review, {
      type: 'shell', id: 'shell-progress', status: 'running', startedAt: '2026-09-08T14:01:00.000Z',
    })
    try {
      await service.listBackgroundTasks(created.id)
      await service.sendMessage(created.id, 'Continue after the final review', true)
      expect(service.store.get(created.id)?.queuedCount).toBe(1)
      expect(client.session.sentPrompts).toEqual([])

      review.status = 'completed'
      const readProgress = client.session.rpc.tasks.getProgress
      vi.spyOn(client.session.rpc.tasks, 'getProgress').mockImplementation(async (options) => {
        if (options.id === 'shell-progress') throw new Error('Unrelated shell progress could not be read')
        return readProgress(options)
      })
      await expect(service.listBackgroundTasks(created.id)).rejects.toThrow('Unrelated shell progress could not be read')
      await vi.waitFor(() => expect(client.session.sentPrompts).toEqual(['Continue after the final review']))
      expect(service.store.get(created.id)?.queuedCount).toBe(0)
    } finally {
      client.session.resolvePrompt()
      await service.stop()
    }
  })

  it.each([
    ['before progress stalls', false, false],
    ['during stalled progress', true, false],
    ['after a concurrent progress failure', true, true],
  ] as const)('releases the SDK queue when the final roster answers %s', async (_name, completionDuringStall, progressFails) => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-tasks-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')), client, async () => [], async () => undefined,
    )
    await service.start()
    const created = await service.createSession(directory, false)
    const review: CopilotTaskInfo = {
      type: 'agent', id: 'review', status: 'running', executionMode: 'background',
      startedAt: '2026-09-08T14:00:00.000Z',
    }
    client.session.backgroundTasks.push(review, {
      type: 'shell', id: 'shell-progress', status: 'running', startedAt: '2026-09-08T14:01:00.000Z',
    })
    let releaseProgress!: () => void
    const progressBarrier = new Promise<void>((resolve) => { releaseProgress = resolve })
    let panel: Promise<unknown> | undefined
    let laterPanel: ReturnType<AgentService['listBackgroundTasks']> | undefined
    try {
      await service.listBackgroundTasks(created.id)
      await service.sendMessage(created.id, 'Continue without shell progress', true)
      expect(service.store.get(created.id)?.queuedCount).toBe(1)
      expect(client.session.sentPrompts).toEqual([])

      const readProgress = client.session.rpc.tasks.getProgress
      const progress = vi.spyOn(client.session.rpc.tasks, 'getProgress').mockImplementationOnce(async (options) => {
        await progressBarrier
        return readProgress(options)
      })
      if (progressFails) progress.mockRejectedValueOnce(new Error('Unrelated progress failed'))
      const complete = () => { client.session.backgroundTasks[0] = { ...review, status: 'completed' } }
      if (!completionDuringStall) complete()
      panel = service.listBackgroundTasks(created.id).catch((error: unknown) => error)
      await vi.waitFor(() => expect(progress).toHaveBeenCalledTimes(2))
      if (completionDuringStall) {
        complete()
        laterPanel = service.listBackgroundTasks(created.id)
      }

      await vi.waitFor(() => expect(client.session.sentPrompts).toEqual(['Continue without shell progress']))
      expect(service.store.get(created.id)?.queuedCount).toBe(0)
      expect(progress.mock.calls.filter(([{ id }]) => id === 'shell-progress')).toHaveLength(1)
      releaseProgress()
      expect(await panel).toHaveProperty('tasks', expect.arrayContaining([
        expect.objectContaining({ id: 'review', status: 'completed' }),
      ]))
      if (laterPanel) expect((await laterPanel).tasks).toContainEqual(expect.objectContaining({ id: 'review', status: 'completed' }))
    } finally {
      releaseProgress()
      await Promise.all([panel, laterPanel])
      client.session.resolvePrompt()
      await service.stop()
    }
  })

  it('retries a failed completion roster when the first SDK prompt is queued afterward', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-tasks-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')), client, async () => [], async () => undefined,
    )
    await service.start()
    const created = await service.createSession(directory, false)
    const review: CopilotTaskInfo = {
      type: 'agent', id: 'review', status: 'running', executionMode: 'background',
      startedAt: '2026-09-08T14:00:00.000Z',
    }
    client.session.backgroundTasks.push(review)
    try {
      await service.listBackgroundTasks(created.id)
      review.status = 'completed'
      const failure = new Error('SDK completion roster temporarily unavailable')
      const list = vi.spyOn(client.session.rpc.tasks, 'list').mockRejectedValueOnce(failure)
      await expect(service.listBackgroundTasks(created.id)).rejects.toBe(failure)
      expect(list).toHaveBeenCalledOnce()

      await service.sendMessage(created.id, 'Continue after the failed completion read', true)
      expect(service.store.get(created.id)?.queuedCount).toBe(1)
      await vi.waitFor(() => expect(client.session.sentPrompts).toEqual([
        'Continue after the failed completion read',
      ]), { timeout: 2_000 })
      expect(list).toHaveBeenCalledTimes(2)
    } finally {
      client.session.resolvePrompt()
      await service.stop()
    }
  })

  it.each(['pending', 'failed'])('enqueues the first SDK prompt behind a %s initial roster', async (state) => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-tasks-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')), client, async () => [], async () => undefined,
    )
    await service.start()
    const created = await service.createSession(directory, false)
    let releaseRoster!: () => void
    const barrier = new Promise<void>((resolve) => { releaseRoster = resolve })
    const failed = new Error('SDK roster temporarily unavailable')
    const list = vi.spyOn(client.session.rpc.tasks, 'list').mockImplementationOnce(async () => {
      await barrier
      if (state === 'failed') throw failed
      return { tasks: [] }
    })
    const roster = service.listBackgroundTasks(created.id).catch((error: unknown) => error)
    try {
      await vi.waitFor(() => expect(list).toHaveBeenCalledOnce())
      if (state === 'failed') {
        releaseRoster()
        expect(await roster).toBe(failed)
      }

      await service.sendMessage(created.id, 'Queue behind the first roster', true)
      expect(service.store.get(created.id)?.queuedCount).toBe(1)
      expect(client.session.sentPrompts).toEqual([])

      releaseRoster()
      await vi.waitFor(() => expect(client.session.sentPrompts).toEqual(['Queue behind the first roster']), { timeout: 2_000 })
    } finally {
      releaseRoster()
      await roster
      client.session.resolvePrompt()
      await service.stop()
    }
  })

  it.each([
    ['a hidden running agent', true],
    ['no running agent', false],
  ] as const)('waits when foreground ends before the first roster reports %s', async (_name, hasAgent) => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-tasks-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')), client, async () => [], async () => undefined,
    )
    await service.start()
    const created = await service.createSession(directory, false)
    const review: CopilotTaskInfo = {
      type: 'agent', id: 'hidden-review', status: 'running', executionMode: 'background',
      startedAt: '2026-09-08T14:00:00.000Z',
    }
    if (hasAgent) {
      client.session.backgroundTasks.push(review, ...Array.from({ length: 101 }, (_, index): CopilotTaskInfo => ({
        type: 'shell', id: `shell-${index}`, status: 'running', startedAt: '2026-09-08T14:01:00.000Z',
      })))
    }
    let releaseRoster!: () => void
    const barrier = new Promise<void>((resolve) => { releaseRoster = resolve })
    const list = vi.spyOn(client.session.rpc.tasks, 'list').mockImplementationOnce(async () => {
      await barrier
      return { tasks: client.session.backgroundTasks }
    })
    let roster: ReturnType<AgentService['listBackgroundTasks']> | undefined
    try {
      await service.sendMessage(created.id, 'Foreground prompt')
      await vi.waitFor(() => expect(client.session.sentPrompts).toEqual(['Foreground prompt']))
      await service.sendMessage(created.id, 'Continue after the roster', true)
      roster = service.listBackgroundTasks(created.id)
      await vi.waitFor(() => expect(list).toHaveBeenCalledOnce())

      const wake = vi.spyOn(service as unknown as { wakeSdkQueue: (id: string) => void }, 'wakeSdkQueue')
      client.session.resolvePrompt()
      await vi.waitFor(() => expect(wake).toHaveBeenCalledWith(created.id))
      await vi.waitFor(() => expect(service['sdkQueueWakeups'].has(created.id)).toBe(false))
      expect(client.session.sentPrompts).toEqual(['Foreground prompt'])
      expect(service.store.get(created.id)?.queuedCount).toBe(1)

      releaseRoster()
      const snapshot = await roster
      if (hasAgent) {
        expect(snapshot.tasks.map(({ id }) => id)).not.toContain(review.id)
        expect(client.session.sentPrompts).toEqual(['Foreground prompt'])
        review.status = 'completed'
        await service.listBackgroundTasks(created.id)
      }
      await vi.waitFor(() => expect(client.session.sentPrompts).toEqual([
        'Foreground prompt', 'Continue after the roster',
      ]))
    } finally {
      releaseRoster()
      await roster
      client.session.resolvePrompt()
      await service.stop()
    }
  })

  it.each([
    ['the queue claim', false],
    ['prompt preparation', true],
  ] as const)('rechecks the roster at SDK submission when it starts during %s', async (_name, prepared) => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-tasks-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const store = new SessionStore(path.join(directory, 'state'))
    const service = new AgentService(store, client, async () => [], async () => undefined)
    await service.start()
    const created = await service.createSession(directory, false)
    let releaseRoster!: () => void
    const rosterBarrier = new Promise<void>((resolve) => { releaseRoster = resolve })
    vi.spyOn(client.session.rpc.tasks, 'list').mockImplementationOnce(async () => {
      await rosterBarrier
      return { tasks: [] }
    })
    let roster: ReturnType<AgentService['listBackgroundTasks']> | undefined
    try {
      await service.sendMessage(created.id, 'Foreground prompt')
      await vi.waitFor(() => expect(client.session.sentPrompts).toEqual(['Foreground prompt']))
      await service.sendMessage(created.id, 'Continue after claim', true)
      const update = store.update.bind(store)
      vi.spyOn(store, 'update').mockImplementation(async (...args) => {
        const updated = await update(...args)
        if (!roster && updated.queuedDispatch && Boolean(updated.queuedDispatch.prepared) === prepared) {
          roster = service['syncBackgroundTasks'](created.id, client.session)
        }
        return updated
      })

      client.session.resolvePrompt()
      await vi.waitFor(() => expect(roster).toBeDefined())
      await vi.waitFor(() => expect(service['sdkQueueWakeups'].has(created.id)).toBe(false))
      expect(client.session.sentPrompts).toEqual(['Foreground prompt'])
      expect(store.get(created.id)?.queuedPrompts?.map(({ content }) => content)).toEqual(['Continue after claim'])
      expect(store.get(created.id)?.failedPrompt).toBeUndefined()

      releaseRoster()
      await roster
      await vi.waitFor(() => expect(client.session.sentPrompts).toEqual(['Foreground prompt', 'Continue after claim']))
    } finally {
      releaseRoster()
      await roster
      client.session.resolvePrompt()
      await service.stop()
    }
  })

  it.each([
    ['has a coalesced resync', true],
    ['does not have a new event', false],
  ] as const)('retries a transient roster failure while a queue waits and %s', async (_name, coalesced) => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-tasks-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')), client, async () => [], async () => undefined,
    )
    await service.start()
    const created = await service.createSession(directory, false)
    const failure = new Error('SDK roster temporarily unavailable')
    let failRoster!: () => void
    const barrier = new Promise<void>((resolve) => { failRoster = resolve })
    const list = vi.spyOn(client.session.rpc.tasks, 'list').mockImplementationOnce(async () => {
      await barrier
      throw failure
    })
    let roster: Promise<unknown> | undefined
    let resync: Promise<unknown> | undefined
    try {
      await service.sendMessage(created.id, 'Foreground prompt')
      await vi.waitFor(() => expect(client.session.sentPrompts).toEqual(['Foreground prompt']))
      await service.sendMessage(created.id, 'Continue after roster retry', true)
      roster = service.listBackgroundTasks(created.id).catch((error: unknown) => error)
      await vi.waitFor(() => expect(list).toHaveBeenCalledOnce())
      if (coalesced) {
        resync = service.listBackgroundTasks(created.id).catch((error: unknown) => error)
        await vi.waitFor(() => expect(service['backgroundTaskResyncNeeded'].has(created.id)).toBe(true))
      }

      const wake = vi.spyOn(service as unknown as { wakeSdkQueue: (id: string) => void }, 'wakeSdkQueue')
      client.session.resolvePrompt()
      await vi.waitFor(() => expect(wake).toHaveBeenCalledWith(created.id))
      await vi.waitFor(() => expect(service['sdkQueueWakeups'].has(created.id)).toBe(false))
      expect(client.session.sentPrompts).toEqual(['Foreground prompt'])

      failRoster()
      const result = await roster
      if (coalesced) {
        expect(result).toMatchObject({ tasks: [] })
        expect(await resync).toMatchObject({ tasks: [] })
      } else {
        expect(result).toBe(failure)
      }
      await vi.waitFor(() => expect(client.session.sentPrompts).toEqual([
        'Foreground prompt', 'Continue after roster retry',
      ]), { timeout: 2_000 })
      expect(list).toHaveBeenCalledTimes(2)
    } finally {
      failRoster()
      await Promise.all([roster, resync])
      client.session.resolvePrompt()
      await service.stop()
    }
  })

  it('retries a roster failure while the only queue item is held by a dispatch claim', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-tasks-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const store = new SessionStore(path.join(directory, 'state'))
    const service = new AgentService(store, client, async () => [], async () => undefined)
    await service.start()
    const created = await service.createSession(directory, false)
    const failure = new Error('SDK roster temporarily unavailable')
    const list = vi.spyOn(client.session.rpc.tasks, 'list').mockRejectedValueOnce(failure)
    let releaseClaim!: () => void
    const claimBarrier = new Promise<void>((resolve) => { releaseClaim = resolve })
    let roster: Promise<unknown> | undefined
    try {
      await service.sendMessage(created.id, 'Foreground prompt')
      await vi.waitFor(() => expect(client.session.sentPrompts).toEqual(['Foreground prompt']))
      await service.sendMessage(created.id, 'Continue after claim retry', true)
      const update = store.update.bind(store)
      vi.spyOn(store, 'update').mockImplementation(async (...args) => {
        const updated = await update(...args)
        if (!roster && updated.queuedDispatch) {
          roster = service['syncBackgroundTasks'](created.id, client.session).catch((error: unknown) => error)
          await claimBarrier
        }
        return updated
      })

      client.session.resolvePrompt()
      await vi.waitFor(() => expect(roster).toBeDefined())
      expect(await roster).toBe(failure)
      expect(store.get(created.id)?.queuedCount).toBe(0)
      expect(store.get(created.id)?.queuedDispatch?.state).toBe('dispatching')
      await vi.waitFor(() => expect(list).toHaveBeenCalledTimes(2), { timeout: 2_000 })
      expect(client.session.sentPrompts).toEqual(['Foreground prompt'])

      releaseClaim()
      await vi.waitFor(() => expect(client.session.sentPrompts).toEqual([
        'Foreground prompt', 'Continue after claim retry',
      ]))
    } finally {
      releaseClaim()
      await roster
      client.session.resolvePrompt()
      await service.stop()
    }
  })

  it('does not retry a roster failure for an abandoned dispatch claim alone', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-tasks-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const store = new SessionStore(path.join(directory, 'state'))
    const service = new AgentService(store, client, async () => [], async () => undefined)
    await service.start()
    const created = await service.createSession(directory, false)
    await store.update(created.id, (session) => {
      session.queuedDispatch = {
        attemptId: 'abandoned-attempt', promptId: 'abandoned-prompt', content: 'Do not replay',
        startedAt: '2026-09-08T14:00:00.000Z', state: 'dispatching',
      }
    })
    const failure = new Error('SDK roster temporarily unavailable')
    const list = vi.spyOn(client.session.rpc.tasks, 'list').mockRejectedValueOnce(failure)
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    try {
      await expect(service.listBackgroundTasks(created.id)).rejects.toBe(failure)
      await vi.advanceTimersByTimeAsync(1_000)
      expect(list).toHaveBeenCalledOnce()
      expect(client.session.sentPrompts).toEqual([])
    } finally {
      vi.useRealTimers()
      await service.stop()
    }
  })

  it('defers an accepted queued slash command’s generated prompt without replaying the command', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-tasks-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const store = new SessionStore(path.join(directory, 'state'))
    const service = new AgentService(store, client, async () => [], async () => undefined)
    await service.start()
    const created = await service.createSession(directory, false)
    let releaseRoster!: () => void
    const barrier = new Promise<void>((resolve) => { releaseRoster = resolve })
    vi.spyOn(client.session.rpc.tasks, 'list').mockImplementationOnce(async () => {
      await barrier
      return { tasks: [] }
    })
    let roster: ReturnType<AgentService['listBackgroundTasks']> | undefined
    const invoke = client.session.rpc.commands.invoke
    vi.spyOn(client.session.rpc.commands, 'invoke').mockImplementationOnce(async (input) => {
      const command = await invoke(input)
      roster = service['syncBackgroundTasks'](created.id, client.session)
      return command
    })
    try {
      await service.sendMessage(created.id, 'Foreground prompt')
      await vi.waitFor(() => expect(client.session.sentPrompts).toEqual(['Foreground prompt']))
      await store.enqueuePrompt(created.id, {
        id: 'plan-command', content: '/plan', command: true, createdAt: '2026-09-08T14:00:00.000Z',
      })
      client.session.resolvePrompt()
      await vi.waitFor(() => expect(roster).toBeDefined())
      await vi.waitFor(() => expect(service['sdkQueueWakeups'].has(created.id)).toBe(false))
      expect(client.session.sentPrompts).toEqual(['Foreground prompt'])
      expect(client.session.invokedCommands).toEqual(['plan'])
      const deferred = store.get(created.id)
      expect(deferred?.queuedDispatch).toBeUndefined()
      expect(deferred?.failedPrompt).toBeUndefined()
      expect(deferred?.queuedPrompts).toEqual([
        expect.objectContaining({ id: 'plan-command', content: 'Create the requested plan' }),
      ])
      expect(deferred?.queuedPrompts?.[0]?.command).toBeUndefined()

      releaseRoster()
      await roster
      await vi.waitFor(() => expect(client.session.sentPrompts).toEqual([
        'Foreground prompt', 'Create the requested plan',
      ]))
      expect(client.session.invokedCommands).toEqual(['plan'])
    } finally {
      releaseRoster()
      await roster
      client.session.resolvePrompt()
      await service.stop()
    }
  })

  it('waits for the final task resync even when the SDK foreground turn ends mid-sync', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-tasks-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
    )

    await service.start()
    const created = await service.createSession(directory, false)
    client.session.backgroundTasks.push({
      type: 'agent',
      id: 'task-old',
      description: 'Old review',
      status: 'running',
      startedAt: '2026-09-08T14:00:00.000Z',
      executionMode: 'background',
    })
    await service.listBackgroundTasks(created.id)
    await service.sendMessage(created.id, 'Foreground prompt')
    await vi.waitFor(() => expect(client.session.sentPrompts).toEqual(['Foreground prompt']))
    await service.sendMessage(created.id, 'Continue after every review', true)

    let releaseFirst!: () => void
    let releaseFinal!: () => void
    const firstRead = new Promise<void>((resolve) => {
      releaseFirst = resolve
    })
    const finalRead = new Promise<void>((resolve) => {
      releaseFinal = resolve
    })
    let reads = 0
    const replacementAgent = {
      type: 'agent' as const,
      id: 'task-new',
      description: 'New review',
      status: 'running' as const,
      startedAt: '2026-09-08T14:01:00.000Z',
      executionMode: 'background' as const,
    }
    client.session.rpc.tasks.list = async () => {
      reads += 1
      if (reads === 1) {
        await firstRead
        return { tasks: [] }
      }
      await finalRead
      return { tasks: [replacementAgent] }
    }

    const completionSync = service['syncBackgroundTasks'](
      created.id,
      client.session,
    )
    try {
      await vi.waitFor(() => expect(reads).toBe(1))
      void service['syncBackgroundTasks'](created.id, client.session)
      releaseFirst()
      await vi.waitFor(() => expect(reads).toBe(2))
      const wake = vi.spyOn(service as unknown as { wakeSdkQueue: (id: string) => void }, 'wakeSdkQueue')
      client.session.resolvePrompt()
      await vi.waitFor(() => expect(wake).toHaveBeenCalledWith(created.id))
      await vi.waitFor(() => expect(service['sdkQueueWakeups'].has(created.id)).toBe(false))
      expect(client.session.sentPrompts).toEqual(['Foreground prompt'])
      expect(service.store.get(created.id)?.queuedCount).toBe(1)

      releaseFinal()
      await completionSync
      expect(client.session.sentPrompts).toEqual(['Foreground prompt'])
      expect(service['backgroundTaskTracker'].get(created.id).tasks).toEqual([
        expect.objectContaining({ id: 'task-new', status: 'running' }),
      ])

      Object.assign(replacementAgent, {
        status: 'completed',
        completedAt: '2026-09-08T14:02:00.000Z',
      })
      await service['syncBackgroundTasks'](created.id, client.session)
      await vi.waitFor(() => expect(client.session.sentPrompts).toEqual([
        'Foreground prompt', 'Continue after every review',
      ]))
    } finally {
      releaseFirst()
      releaseFinal()
      await completionSync
      client.session.resolvePrompt()
      await service.stop()
    }
  })

  it('wakes a queue when a coalesced task sync began idle and ended idle', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-tasks-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
    )

    await service.start()
    const created = await service.createSession(directory, false)
    let releaseRunning!: () => void
    let releaseIdle!: () => void
    const runningRead = new Promise<void>((resolve) => {
      releaseRunning = resolve
    })
    const idleRead = new Promise<void>((resolve) => {
      releaseIdle = resolve
    })
    let reads = 0
    client.session.rpc.tasks.list = async () => {
      reads += 1
      if (reads === 1) {
        await runningRead
        return {
          tasks: [
            {
              type: 'agent',
              id: 'task-interim',
              description: 'Interim review',
              status: 'running',
              startedAt: '2026-09-08T14:00:00.000Z',
              executionMode: 'background',
            },
          ],
        }
      }
      await idleRead
      return { tasks: [] }
    }

    const syncing = service['syncBackgroundTasks'](
      created.id,
      client.session,
    )
    await vi.waitFor(() => expect(reads).toBe(1))
    void service['syncBackgroundTasks'](created.id, client.session)
    releaseRunning()
    await vi.waitFor(() => expect(reads).toBe(2))
    await service.sendMessage(
      created.id,
      'Continue after the coalesced review',
      true,
    )
    expect(service.store.get(created.id)?.queuedCount).toBe(1)
    expect(client.session.sentPrompts).toEqual([])

    releaseIdle()
    await syncing
    await vi.waitFor(() =>
      expect(client.session.sentPrompts).toEqual([
        'Continue after the coalesced review',
      ]),
    )

    client.session.resolvePrompt()
    await service.stop()
  })

  it('clears stale SDK task state before draining a queue after restart', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-tasks-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
    )

    await service.start()
    const created = await service.createSession(directory, false)
    client.session.backgroundTasks.push({
      type: 'agent',
      id: 'task-restart',
      description: 'Review before restart',
      status: 'running',
      startedAt: '2026-09-08T14:00:00.000Z',
      executionMode: 'background',
    })
    await service.listBackgroundTasks(created.id)
    await service.sendMessage(created.id, 'Continue after restart', true)
    await vi.waitFor(() => {
      expect(service.store.get(created.id)?.status).toBe('idle')
      expect(service['drainingSessions'].has(created.id)).toBe(false)
    })
    client.session.backgroundTasks.length = 0
    let releaseOldSync!: () => void
    const oldSyncRead = new Promise<void>((resolve) => {
      releaseOldSync = resolve
    })
    let reads = 0
    client.session.rpc.tasks.list = async () => {
      reads += 1
      if (reads === 1) {
        await oldSyncRead
        return {
          tasks: [
            {
              type: 'agent',
              id: 'task-stale',
              description: 'Stale review',
              status: 'running',
              startedAt: '2026-09-08T14:01:00.000Z',
              executionMode: 'background',
            },
          ],
        }
      }
      return { tasks: [] }
    }
    const staleSync = service['syncBackgroundTasks'](
      created.id,
      client.session,
    )
    await vi.waitFor(() => expect(reads).toBe(1))

    await service.restartSession(created.id)
    releaseOldSync()
    await staleSync

    await vi.waitFor(() =>
      expect(client.session.sentPrompts).toEqual(['Continue after restart']),
    )
    expect(service.store.get(created.id)?.queuedCount).toBe(0)
    expect(
      service['backgroundTaskTracker'].get(created.id).tasks,
    ).toEqual([])

    client.session.resolvePrompt()
    await service.stop()
  })

  it.each([false, true])('drains a restarted SDK queue independently of shell progress (live agent=%s)', async (hasAgent) => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-tasks-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const store = new SessionStore(path.join(directory, 'state'))
    const service = new AgentService(store, client, async () => [], async () => undefined)
    await service.start()
    const created = await service.createSession(directory, false)
    const review: CopilotTaskInfo = {
      type: 'agent', id: 'review', status: 'running', executionMode: 'background',
      startedAt: '2026-09-08T14:00:00.000Z',
    }
    client.session.backgroundTasks.push(review)
    await service.listBackgroundTasks(created.id)
    await service.sendMessage(created.id, 'Continue after restart', true)
    await vi.waitFor(() => expect(service['sdkQueueWakeups'].has(created.id)).toBe(false))

    const owner = new DeferredSession(created.id)
    owner.backgroundTasks.push({
      type: 'shell', id: 'stalled-shell', status: 'running',
      startedAt: '2026-09-08T14:01:00.000Z',
    })
    if (hasAgent) owner.backgroundTasks.push(review)
    vi.spyOn(client, 'resumeSession').mockResolvedValueOnce(owner)
    let releaseProgress!: () => void
    const progressBarrier = new Promise<void>((resolve) => { releaseProgress = resolve })
    const progress = vi.spyOn(owner.rpc.tasks, 'getProgress').mockImplementation(async ({ id }) => {
      if (id === 'stalled-shell') await progressBarrier
      return { progress: undefined }
    })
    let restarted: SessionDetail | undefined
    const restart = service.restartSession(created.id).then((session) => { restarted = session })
    try {
      await vi.waitFor(() => expect(progress).toHaveBeenCalledWith({ id: 'stalled-shell' }))
      await vi.waitFor(() => expect(restarted).toMatchObject({ id: created.id, executionMode: 'sdk' }))
      if (hasAgent) {
        await vi.waitFor(() => expect(service['sdkQueueWakeups'].has(created.id)).toBe(false))
        expect(owner.sentPrompts).toEqual([])
        expect(store.get(created.id)?.queuedCount).toBe(1)
        review.status = 'completed'
        owner.emit({
          type: 'session.background_tasks_changed', id: 'review-completed', parentId: null,
          timestamp: '2026-09-08T14:02:00.000Z', data: {},
        } as SessionEvent)
      }
      await vi.waitFor(() => expect(owner.sentPrompts).toEqual(['Continue after restart']))
      expect(store.get(created.id)?.queuedCount).toBe(0)
      expect(client.session.sentPrompts).toEqual([])
    } finally {
      releaseProgress()
      await restart
      owner.resolvePrompt()
      await service.stop()
    }
  })

  it('drops a task read that a restart has already overtaken', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-stale-tasks-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()
    const created = await service.createSession(directory, false)
    const reportedAgents: Array<boolean | undefined> = []
    service.on('event', (event) => {
      if (event.type === 'session.tasks.updated') reportedAgents.push(event.hasRunningBackgroundAgent)
    })

    // Only the first read is held: it is the one already in flight when the
    // runtime is replaced, and it still answers for the agent running in it.
    let release!: () => void
    const held = new Promise<void>((resolve) => { release = resolve })
    const listed = client.session.rpc.tasks!.list!
    let call = 0
    client.session.rpc.tasks!.list = async () => {
      call += 1
      if (call > 1) return { tasks: [] } as Awaited<ReturnType<typeof listed>>
      await held
      return { tasks: [{
        type: 'agent', id: 'task-stale', description: 'Overtaken review',
        status: 'running', startedAt: '2026-09-08T14:00:00.000Z',
        executionMode: 'background',
      }] } as Awaited<ReturnType<typeof listed>>
    }
    const reading = service['syncBackgroundTasks'](created.id)
    // The restart completes first, on its own read, and only then does the
    // overtaken answer arrive -- which is the order that reinstated it.
    await service.restartSession(created.id)
    release()
    await reading

    // The restarted runtime has no agent, so the retired answer must not put
    // one back and hold the queue closed again.
    expect(service['backgroundTaskTracker'].get(created.id).tasks).toEqual([])
    expect(reportedAgents).not.toContain(true)
    await service.stop()
  })

  it('wakes a queue for an agent that began and finished inside one sync', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-coalesced-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()
    const created = await service.createSession(directory, false)

    // Reads are coalesced. This sync opens with nothing running, sees an agent
    // running, and closes with nothing running again, so the whole run happens
    // inside it. Judging the release by the state it opened on missed that.
    const listed = client.session.rpc.tasks!.list!
    let call = 0
    client.session.rpc.tasks!.list = async () => {
      call += 1
      if (call === 1) {
        service['backgroundTaskResyncNeeded'].add(created.id)
        return { tasks: [{
          type: 'agent', id: 'task-coalesced', description: 'Brief review',
          status: 'running', startedAt: '2026-09-08T14:00:00.000Z',
          executionMode: 'background',
        }] } as Awaited<ReturnType<typeof listed>>
      }
      return { tasks: [] } as Awaited<ReturnType<typeof listed>>
    }
    const wake = vi.spyOn(
      service as unknown as { wakeSdkQueue: (id: string) => void },
      'wakeSdkQueue',
    )

    await service['syncBackgroundTasks'](created.id)

    expect(call).toBeGreaterThan(1)
    expect(wake).toHaveBeenCalledWith(created.id)
    await service.stop()
  })

  it('does not drain a restarted tmux queue through the SDK', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-tmux-restart-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
      async () => [],
      undefined,
      {
        restart: vi.fn(async () => true),
        has: vi.fn(async () => true),
        send: vi.fn(async () => true),
        cancel: vi.fn(async () => true),
      },
    )
    await service.start()
    const created = await service.createSession(directory, false)
    // Owned by tmux, which keeps its own runtime across a restart.
    service['externalSessionIds'].add(created.id)
    await service.store.update(created.id, (session) => {
      session.queuedPrompts = [{
        id: 'queued-tmux', content: 'Belongs to the terminal',
        createdAt: new Date().toISOString(),
      }]
      session.queuedCount = 1
    })
    const wake = vi.spyOn(
      service as unknown as { wakeSdkQueue: (id: string) => void },
      'wakeSdkQueue',
    )

    await service.restartSession(created.id)

    // Draining it here would start a second owner beside the pane's own.
    expect(wake).not.toHaveBeenCalled()
    expect(client.session.sentPrompts).toEqual([])
    await service.stop()
  })

  it('does not release the queue from a read settling during the disconnect', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-disconnect-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()
    const created = await service.createSession(directory, false)
    // Something was running when this read began, so its answer would look
    // like a release if it were still allowed to speak.
    client.session.backgroundTasks.push({
      id: 'task-disconnecting', type: 'agent',
      description: 'Review in the old runtime', status: 'running',
      startedAt: '2026-09-08T14:00:00.000Z', executionMode: 'background',
    })
    await service.listBackgroundTasks(created.id)

    let release!: () => void
    const held = new Promise<void>((resolve) => { release = resolve })
    const listed = client.session.rpc.tasks!.list!
    let call = 0
    client.session.rpc.tasks!.list = async () => {
      call += 1
      if (call > 1) return { tasks: [] } as Awaited<ReturnType<typeof listed>>
      await held
      return { tasks: [] } as Awaited<ReturnType<typeof listed>>
    }
    const reading = service['syncBackgroundTasks'](created.id)
    const wake = vi.spyOn(
      service as unknown as { wakeSdkQueue: (id: string) => void },
      'wakeSdkQueue',
    )

    // The read settles part-way through the teardown, while the old runtime
    // is being disconnected and before anything has replaced it.
    const disconnect = client.session.disconnect.bind(client.session)
    client.session.disconnect = async () => {
      release()
      await reading
      await disconnect()
    }
    await service.restartSession(created.id)
    await reading

    // Its answer describes the runtime that was replaced, so it cannot send a
    // prompt into the one being built.
    expect(wake).not.toHaveBeenCalled()
    await service.stop()
  })

  it('leaves the resync request of the sync that replaced it alone', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-resync-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()
    const created = await service.createSession(directory, false)

    let release!: () => void
    const held = new Promise<void>((resolve) => { release = resolve })
    const listed = client.session.rpc.tasks!.list!
    let call = 0
    client.session.rpc.tasks!.list = async () => {
      call += 1
      if (call > 1) return { tasks: [] } as Awaited<ReturnType<typeof listed>>
      await held
      return { tasks: [] } as Awaited<ReturnType<typeof listed>>
    }
    const stale = service['syncBackgroundTasks'](created.id)

    await service.restartSession(created.id)
    // The runtime that replaced it has work of its own to re-read.
    service['backgroundTaskResyncNeeded'].add(created.id)
    release()
    await stale

    // A retired sync settling must not take that request away, or the agent
    // it finished with stays recorded as running.
    expect(service['backgroundTaskResyncNeeded'].has(created.id)).toBe(true)
    await service.stop()
  })

  it('keeps a refusal definite when it is answering a recovery resend', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-resend-definite-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()
    // Not attached yet, so running the command first has to attach it.
    const created = await service.store.create({
      id: 'resend-definite', cwd: directory, title: 'Resend definite',
      updatedAt: new Date().toISOString(), status: 'idle', isOpen: true, queuedPrompts: [], messages: [],
    }, { managedOpen: true, backend: 'sdk' })
    await service.store.update(created.id, (session) => {
      session.failedPrompt = {
        content: '/model',
        failedAt: 'resend:definite',
        uncertain: true,
      }
    })
    client.resumeError = Object.assign(new Error('Provider refused to attach the session'), {
      statusCode: 409, uncertainDelivery: false,
    })

    // Refused before dispatch while answering a failure. Saying so must not
    // be read back as doubt: the mark carries a value, not just a presence.
    // A command takes the failure's claim before the refusal is raised, so the
    // refusal is reported through the claim-answering path.
    await expect(
      service.executeCommand(created.id, '/model', false, 'resend:definite'),
    ).rejects.toMatchObject({ uncertainDelivery: false })
    await service.stop()
  })

  it('leaves a lost command result uncertain rather than definitely unsent', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-invoke-lost-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()
    const created = await service.createSession(directory, false)
    // The command was handed over and the reply never came back. It may well
    // have run, so reporting it as definitely unsent invites resending it.
    client.session.rpc.commands.invoke = async () => {
      throw new Error('socket hang up')
    }

    await expect(
      service.executeCommand(created.id, '/model'),
    ).rejects.toMatchObject({ uncertainDelivery: true })
    await service.stop()
  })

  it('reports a refusal that never reached the provider as definite', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-preflight-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()
    const created = await service.createSession(directory, false)
    await service.closeSession(created.id)

    // Nothing was handed over, so the reader can retype it safely. Without
    // saying so the client has to treat it as possibly delivered.
    await expect(
      service.sendMessage(created.id, 'Held behind a closed session'),
    ).rejects.toMatchObject({ uncertainDelivery: false })
    await service.stop()
  })

  it('leaves an unconfirmed follow-up uncertain rather than definitely unsent', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-followup-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()
    const created = await service.createSession(directory, false)
    await service.sendMessage(created.id, 'Open the turn')
    await vi.waitFor(() => {
      expect(service['activePrompts'].has(created.id)).toBe(true)
    })
    // The prompt reached the SDK; only its acknowledgement is missing. It may
    // already be steering the turn, so sending it again would steer twice.
    client.session.send = async () => undefined as unknown as string

    await expect(
      service.sendMessage(created.id, 'Steer the open turn'),
    ).rejects.toMatchObject({ uncertainDelivery: true })

    client.session.resolvePrompt()
    await service.stop()
  })

  it('treats legacy and JSON-RPC unsupported task methods as unavailable', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-task-compat-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()
    const created = await service.createSession(directory, false)
    let taskListError: unknown = new Error(
      'Unhandled method session.tasks.list',
    )
    client.session.rpc.tasks!.list = async () => {
      throw taskListError
    }

    await expect(service.listBackgroundTasks(created.id)).resolves.toEqual({
      tasks: [],
      runningCount: 0,
      supported: false,
    })

    taskListError = Object.assign(new Error('Request failed'), { code: -32601 })
    await expect(service.listBackgroundTasks(created.id)).resolves.toEqual({
      tasks: [],
      runningCount: 0,
      supported: false,
    })
    await service.stop()
  })

  it('keeps terminal foreground status idle while a background task runs', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-terminal-task-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    client.models = [configurableModel()]
    const completedAt = new Date(Date.now() + 1_000).toISOString()
    const events = [
      {
        type: 'tool.execution_start',
        id: 'task-start',
        parentId: null,
        timestamp: new Date(Date.now() - 1_000).toISOString(),
        data: {
          toolCallId: 'task-call',
          toolName: 'task',
          arguments: {
            agent_type: 'explore',
            description: 'Inspect the repository',
            prompt: 'Find the relevant files',
          },
        },
      },
      {
        type: 'assistant.turn_end',
        id: 'turn-end',
        parentId: 'task-start',
        timestamp: completedAt,
        data: {},
      },
      {
        type: 'assistant.turn_start',
        id: 'background-turn',
        parentId: 'turn-end',
        timestamp: new Date(Date.parse(completedAt) + 1_000).toISOString(),
        data: {
          agentId: 'agent-1',
        },
      },
    ] as SessionEvent[]
    const terminal = {
      has: vi.fn(async () => true),
      send: vi.fn(async () => true),
      cancel: vi.fn(async () => true),
    }
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [
        {
          id: client.session.sessionId,
          cwd: directory,
          title: 'Terminal session',
          updatedAt: new Date().toISOString(),
        },
      ],
      async () => undefined,
      async () => events,
      async () => 'terminal-task-events',
      terminal,
    )

    await service.start()
    await service.store.updateStatus(client.session.sessionId, 'running')

    const options = await service.runtimeOptions(client.session.sessionId)

    expect(options.status).toBe('idle')
    await expect(
      service.listBackgroundTasks(client.session.sessionId),
    ).resolves.toMatchObject({
      runningCount: 1,
      tasks: [
        expect.objectContaining({
          id: 'task-call',
          executionMode: 'background',
          status: 'running',
        }),
      ],
    })

    expect(service.store.get(client.session.sessionId)?.status).toBe('idle')
    await service.stop()
  })

  it.each([false, true])('exposes foreground activity independently from running background agents (foreground=%s)', async (foreground) => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-foreground-projection-'))
    directories.push(directory)
    const events = [
      { type: 'assistant.turn_start', id: 'root-start', timestamp: '2026-09-07T20:00:00Z', data: {} },
      {
        type: 'subagent.started', id: 'agent-start', agentId: 'background-agent',
        timestamp: '2026-09-07T20:00:01Z',
        data: { toolCallId: 'background-call', agentType: 'explore', description: 'Continuing background work' },
      },
      ...(!foreground ? [{
        type: 'assistant.turn_end', id: 'root-end', timestamp: '2026-09-07T20:00:02Z', data: {},
      }] : []),
    ] as SessionEvent[]
    const store = new SessionStore(path.join(directory, 'state'))
    const service = new AgentService(
      store, new FakeCopilotClient(), async () => [], async () => undefined, async () => events,
    )
    await store.initialize()
    await store.create({
      id: 'foreground-projection', cwd: directory, title: 'Foreground check', status: 'idle',
      updatedAt: '2026-09-07T20:00:00Z', isOpen: true, messages: [],
    }, { backend: 'terminal', managedOpen: true })
    service['externalSessionIds'].add('foreground-projection')
    try {
      await service['takeInTranscript'](
        'foreground-projection', store.observeTranscript('foreground-projection'), 'events-v1', {},
      )
      expect(service.getSession('foreground-projection')).toMatchObject({
        status: 'running', foregroundTurnActive: foreground,
      })
    } finally {
      await service.stop()
    }
  })

  it('refuses to cancel a task projected from a terminal session', async () => {
    const directory = await mkdtemp(
      path.join(tmpdir(), 'agent-service-terminal-cancel-'),
    )
    directories.push(directory)
    const client = new FakeCopilotClient()
    client.models = [configurableModel()]
    // A live agent: the work a Stop would be asked for.
    const events = [
      {
        type: 'subagent.started',
        id: 'agent-start',
        parentId: null,
        timestamp: new Date(Date.now() - 1_000).toISOString(),
        data: {
          agentId: 'agent-1',
          agentDescription: 'Inspect the repository',
        },
      },
    ] as unknown as SessionEvent[]
    const terminal = {
      has: vi.fn(async () => true),
      send: vi.fn(async () => true),
      cancel: vi.fn(async () => true),
    }
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [
        {
          id: client.session.sessionId,
          cwd: directory,
          title: 'Terminal session',
          updatedAt: new Date().toISOString(),
        },
      ],
      async () => undefined,
      async () => events,
      async () => 'terminal-cancel-events',
      terminal,
    )
    await service.start()

    const snapshot = await service.listBackgroundTasks(client.session.sessionId)

    // Projected from an event log, so there is no channel to cancel through.
    expect(snapshot.tasks).toEqual([
      expect.objectContaining({ id: 'agent-1', status: 'running' }),
    ])
    for (const task of snapshot.tasks) {
      expect(task.canCancel).toBe(false)
    }

    await expect(
      service.cancelBackgroundTask(client.session.sessionId, 'agent-1'),
    ).rejects.toThrow('cannot be cancelled')

    // The live CLI still owns the session: cancelling must not have attached
    // an SDK owner by resuming or creating one.
    expect(client.resumedSessionIds).not.toContain(client.session.sessionId)
    expect(client.createdConfigs).toHaveLength(0)
    await service.stop()
  })

  it('does not resume a finished terminal turn for background task activity', async () => {
    const directory = await mkdtemp(
      path.join(tmpdir(), 'agent-service-terminal-continuation-'),
    )
    directories.push(directory)
    const client = new FakeCopilotClient()
    const request = {
      requestId: 'terminal:question',
      question: 'Choose a color',
      choices: ['Red', 'Blue'],
      allowFreeform: false,
    }
    const terminal = {
      has: vi.fn(async () => true),
      send: vi.fn(async () => true),
      cancel: vi.fn(async () => true),
      pendingUserInput: vi.fn(
        async (): Promise<typeof request | undefined> => request,
      ),
      replyUserInput: vi.fn(async () => true),
    }
    const events = [
      {
        type: 'assistant.turn_end',
        id: 'completed-turn',
        parentId: null,
        timestamp: new Date(Date.now() - 1_000).toISOString(),
        data: {},
      },
      {
        type: 'subagent.started',
        id: 'background-start',
        parentId: 'completed-turn',
        timestamp: new Date(Date.now() + 60_000).toISOString(),
        agentId: 'agent-1',
        data: {
          agentType: 'explore',
          agentName: 'explore',
          agentDescription: 'Inspect the repository',
          toolCallId: 'task-call',
        },
      },
    ] as SessionEvent[]
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [
        {
          id: client.session.sessionId,
          cwd: directory,
          title: 'Terminal session',
          updatedAt: new Date().toISOString(),
        },
      ],
      async () => undefined,
      async () => events,
      async () => 'terminal-continuation-events',
      terminal,
    )

    await service.start()
    const updated = await service.replyUserInput(
      client.session.sessionId,
      request.requestId,
      { answer: 'Blue', wasFreeform: false },
    )

    // The finished turn is not resumed: no activity is shown and the request
    // is cleared. The session still reads as running because the background
    // agent it launched has not finished, which is its own state rather than
    // a continuation of the answered turn.
    expect(updated).toMatchObject({
      status: 'running',
      activity: undefined,
      pendingUserInput: undefined,
    })
    await service.stop()
  })

  it('reconstructs only unresolved root ask-user requests', () => {
    const question = {
      type: 'tool.execution_start',
      id: 'ask-start',
      parentId: null,
      timestamp: '2026-07-22T00:00:00.000Z',
      data: {
        toolCallId: 'ask-call',
        toolName: 'ask_user',
        arguments: {
          question: 'Which goal matters most?',
          choices: ['Growth', 'Flexibility'],
        },
      },
    }
    expect(
      pendingUserInputFromEvents(
        JSON.parse(JSON.stringify([question])) as SessionEvent[],
      ),
    ).toEqual({
      requestId: 'persisted-user-input:ask-call',
      question: 'Which goal matters most?',
      choices: ['Growth', 'Flexibility'],
      allowFreeform: true,
    })
    expect(
      pendingUserInputFromEvents(
        JSON.parse(
          JSON.stringify([
            question,
            {
              type: 'tool.execution_complete',
              id: 'ask-complete',
              parentId: 'ask-start',
              timestamp: '2026-07-22T00:00:01.000Z',
              data: { toolCallId: 'ask-call', success: true },
            },
          ]),
        ) as SessionEvent[],
      ),
    ).toBeUndefined()
    expect(
      pendingUserInputFromEvents(
        JSON.parse(
          JSON.stringify([
            question,
            {
              type: 'user.message',
              id: 'answer',
              parentId: 'ask-start',
              timestamp: '2026-07-22T00:00:01.000Z',
              data: { content: 'Growth' },
            },
          ]),
        ) as SessionEvent[],
      ),
    ).toBeUndefined()
  })

  it('reconstructs structured ask-user forms from the current CLI schema', () => {
    const question = {
      type: 'tool.execution_start',
      id: 'structured-ask-start',
      parentId: null,
      timestamp: '2026-08-28T17:49:20.845Z',
      data: {
        toolCallId: 'structured-ask-call',
        toolName: 'ask_user',
        arguments: {
          message: 'What should I inspect?',
          requestedSchema: {
            properties: {
              target: {
                type: 'string',
                title: 'Inspection target',
                description: 'Repository or behavior to inspect.',
              },
              scope: {
                type: 'string',
                title: 'Scope',
                oneOf: [
                  { const: 'worktree', title: 'Current worktree' },
                  { const: 'code', title: 'Code behavior' },
                ],
              },
              includeHistory: {
                type: 'boolean',
                title: 'Include history',
                default: true,
              },
              areas: {
                type: 'array',
                title: 'Areas',
                items: {
                  type: 'string',
                  enum: ['server', 'web'],
                },
                minItems: 1,
              },
            },
          },
        },
      },
    }

    expect(
      pendingUserInputFromEvents(
        JSON.parse(JSON.stringify([question])) as SessionEvent[],
      ),
    ).toMatchObject({
      requestId: 'persisted-user-input:structured-ask-call',
      question: 'What should I inspect?',
      choices: [],
      allowFreeform: false,
      form: {
        fields: [
          {
            name: 'target',
            title: 'Inspection target',
            type: 'string',
            required: false,
          },
          {
            name: 'scope',
            title: 'Scope',
            type: 'string',
            required: false,
            options: [
              { value: 'worktree', label: 'Current worktree' },
              { value: 'code', label: 'Code behavior' },
            ],
          },
          {
            name: 'includeHistory',
            type: 'boolean',
            default: true,
          },
          {
            name: 'areas',
            type: 'array',
            options: [
              { value: 'server', label: 'server' },
              { value: 'web', label: 'web' },
            ],
          },
        ],
      },
    })
  })

  it('extracts model, effort, tier, and estimated context usage', () => {
    const events = JSON.parse(`[
      {
        "type":"session.resume",
        "id":"resume",
        "parentId":null,
        "timestamp":"2026-07-22T00:00:00.000Z",
        "data":{
          "selectedModel":"fixture-test",
          "reasoningEffort":"medium",
          "contextTier":"long_context"
        }
      },
      {
        "type":"session.model_change",
        "id":"model",
        "parentId":"resume",
        "timestamp":"2026-07-22T00:00:01.000Z",
        "data":{
          "newModel":"fixture-test",
          "reasoningEffort":"high",
          "contextTier":"long_context"
        }
      },
      {
        "type":"session.compaction_start",
        "id":"context",
        "parentId":"model",
        "timestamp":"2026-07-22T00:00:02.000Z",
        "data":{
          "systemTokens":100,
          "conversationTokens":400,
          "toolDefinitionsTokens":50
        }
      },
      {
        "type":"session.mode_changed",
        "id":"mode",
        "parentId":"context",
        "timestamp":"2026-07-22T00:00:02.500Z",
        "data":{"previousMode":"interactive","newMode":"autopilot"}
      },
      {
        "type":"session.permissions_changed",
        "id":"permissions",
        "parentId":"mode",
        "timestamp":"2026-07-22T00:00:02.600Z",
        "data":{
          "previousAllowAllPermissions":false,
          "allowAllPermissions":true
        }
      },
      {
        "type":"user.message",
        "id":"prompt",
        "parentId":"context",
        "timestamp":"2026-07-22T00:00:03.000Z",
        "data":{"content":"12345678"}
      },
      {
        "type":"assistant.message",
        "id":"subagent",
        "agentId":"review-agent",
        "parentId":"prompt",
        "timestamp":"2026-07-22T00:00:04.000Z",
        "data":{
          "messageId":"subagent",
          "content":"Review result",
          "model":"lightweight-review-model"
        }
      }
    ]`) as SessionEvent[]

    expect(
      runtimeInfoFromEvents(
        events,
        undefined,
        new Map([
          [
            'fixture-test',
            { default: 1_000, long: 2_000, maximum: 3_000 },
          ],
        ]),
      ),
    ).toEqual({
      model: 'fixture-test',
      reasoningEffort: 'high',
      contextTier: 'long_context',
      contextTokens: 552,
      contextTokenLimit: 2_000,
      contextEstimated: true,
      mode: 'autopilot',
      allowAllPermissions: true,
    })
  })

  // Copilot names the tier on every start, resume and model change: the one
  // chosen, or null where nobody chose one (`/model`, a launch without
  // `--context`). Its logs carry no usage reports with a window.
  describe('context tier after runtime events', () => {
    let at = 0
    const event = (type: string, data: Record<string, unknown>) => {
      at += 1
      return { type, id: `e${at}`, parentId: at > 1 ? `e${at - 1}` : null, timestamp: new Date(Date.UTC(2026, 6, 22) + at * 1_000).toISOString(), data }
    }
    const resume = (model: string, contextTier: string | null) =>
      event('session.resume', { selectedModel: model, reasoningEffort: 'medium', contextTier })
    const change = (model: string, contextTier: string | null) =>
      event('session.model_change', { newModel: model, reasoningEffort: 'high', contextTier })
    const sourced = (model: string, source: string) =>
      event('session.model_change', { newModel: model, reasoningEffort: 'high', contextTier: null, source })
    const limits = new Map([
      ['long-model', { default: 1_000, long: 2_000, maximum: 3_000, longContext: true }],
      ['short-model', { default: 500, maximum: 500 }],
      ['tier-only', { default: 1_000, maximum: 3_000, longContext: true }],
      ['one-window', { maximum: 800 }],
    ])
    const before = '2026-07-21T00:00:00.000Z'
    const after = '2026-07-23T00:00:00.000Z'

    it.each([
      ['/model to a model with a long tier', () => [resume('fixture-test', 'default'), change('long-model', null)], 'long_context', 2_000],
      ['/model to a standard-only model', () => [resume('fixture-test', 'long_context'), change('short-model', null)], 'default', 500],
      ['/model to a model with a long tier but no long limit', () => [change('tier-only', null)], 'long_context', 3_000],
      ['/model to a model with one window', () => [change('one-window', null)], 'default', 800],
      ['a model change that names its tier', () => [change('long-model', 'default')], 'default', 1_000],
      ['two switches in a row', () => [change('long-model', null), change('short-model', null)], 'default', 500],
      ['a plain resume after a switch keeps its tier', () => [change('long-model', null), resume('long-model', null)], 'long_context', 2_000],
      ['a restart that names its tier', () => [change('long-model', null), resume('long-model', 'default')], 'default', 1_000],
      ['a resume of another model without a tier keeps the tier', () => [resume('fixture-test', 'long_context'), resume('long-model', null)], 'long_context', 2_000],
      ['a switch to a model the loaded catalog doesn’t list', () => [change('unknown-model', null)], 'default', undefined, { model: 'long-model', contextTier: 'long_context', contextTokenLimit: 2_000 }],
      ['without a catalog a switch keeps the tier and limit', () => [change('unknown-model', null)], 'long_context', 2_000, { model: 'long-model', contextTier: 'long_context', contextTokenLimit: 2_000 }, new Map()],
      ['events before the hub’s relaunch don’t override it', () => [change('long-model', null), resume('long-model', 'long_context')], 'default', 500, { model: 'short-model', contextTier: 'default', configuredAt: after }],
      ['events after it apply', () => [change('long-model', null)], 'long_context', 2_000, { model: 'short-model', contextTier: 'default', configuredAt: before }],
      // Only `/model` (or a CLI that doesn't say) leaves the tier to the model.
      ['/model’s own change without a tier', () => [resume('long-model', 'default'), sourced('long-model', 'model_command')], 'long_context', 2_000],
      ['a managed change without a tier keeps the tier', () => [resume('long-model', 'default'), sourced('long-model', 'managed_settings')], 'default', 1_000],
      ['a startup change without a tier keeps the tier', () => [resume('long-model', 'default'), sourced('long-model', 'startup')], 'default', 1_000],
    ] as Array<[string, () => unknown[], string, number | undefined, Parameters<typeof runtimeInfoFromEvents>[1]?, Parameters<typeof runtimeInfoFromEvents>[2]?]>)('%s', (_, events, contextTier, contextTokenLimit, saved, catalog) => {
      const runtime = runtimeInfoFromEvents(events() as unknown as SessionEvent[], saved, catalog ?? limits)
      expect(runtime?.contextTier).toBe(contextTier)
      expect(runtime?.contextTokenLimit).toBe(contextTokenLimit)
    })

    // Copilot leaves out the effort of a model that has none.
    it('a resume naming a model without an effort clears it; one without a model keeps it, and one before the relaunch doesn’t set it', () => {
      expect(runtimeInfoFromEvents([event('session.resume', { selectedModel: 'long-model', contextTier: null })] as unknown as SessionEvent[], { reasoningEffort: 'low' }, limits)?.reasoningEffort)
        .toBeUndefined()
      expect(runtimeInfoFromEvents([event('session.start', { selectedModel: 'long-model', reasoningEffort: null, contextTier: null })] as unknown as SessionEvent[], { reasoningEffort: 'low' }, limits)?.reasoningEffort)
        .toBeUndefined()
      expect(runtimeInfoFromEvents([event('session.resume', { contextTier: null })] as unknown as SessionEvent[], { reasoningEffort: 'low' }, limits)?.reasoningEffort)
        .toBe('low')
      expect(runtimeInfoFromEvents([resume('long-model', 'default')] as unknown as SessionEvent[], { reasoningEffort: 'low', configuredAt: after }, limits)?.reasoningEffort)
        .toBe('low')
    })

    it('keeps a configured mode over an older mode change, after the old process’s shutdown', () => {
      const old = event('session.mode_changed', { previousMode: 'interactive', newMode: 'autopilot' })
      const configuredAt = new Date(Date.parse(old.timestamp) + 500).toISOString()
      const events = [old, event('session.shutdown', { shutdownType: 'routine' })]

      expect(runtimeInfoFromEvents(events as unknown as SessionEvent[], { mode: 'interactive', configuredAt }, limits)?.mode)
        .toBe('interactive')
      expect(runtimeInfoFromEvents(events as unknown as SessionEvent[], { mode: 'interactive' }, limits)?.mode)
        .toBe('autopilot')
    })

    it('takes a message’s model only when no settings event names one', () => {
      const message = () => event('assistant.message', { messageId: `m${at}`, content: 'Done', model: 'long-model' })

      expect(runtimeInfoFromEvents([event('session.start', { selectedModel: 'auto', contextTier: null }), message()] as unknown as SessionEvent[], undefined, limits)?.model)
        .toBe('auto')
      expect(runtimeInfoFromEvents([message(), message()] as unknown as SessionEvent[], { model: 'short-model' }, limits)?.model)
        .toBe('long-model')
      // `auto` picks per message; the message doesn't make it fixed.
      expect(runtimeInfoFromEvents([message()] as unknown as SessionEvent[], { model: 'auto' }, limits)?.model)
        .toBe('auto')
    })
  })

  // Copilot logs `reasoningEffort: null` for a switch to a model without one.
  it('takes the effort a model change gives, a cleared one included', () => {
    const events = [
      {
        type: 'session.resume', id: 'resume', parentId: null, timestamp: '2026-07-22T00:00:00.000Z',
        data: { selectedModel: 'fixture-test', reasoningEffort: 'medium', contextTier: 'default' },
      },
      {
        type: 'session.model_change', id: 'model', parentId: 'resume', timestamp: '2026-07-22T00:00:01.000Z',
        data: { newModel: 'no-effort', previousModel: 'fixture-test', reasoningEffort: null, contextTier: 'default' },
      },
    ] as unknown as SessionEvent[]

    const runtime = runtimeInfoFromEvents(events, { model: 'fixture-test', reasoningEffort: 'high' })
    expect(runtime?.model).toBe('no-effort')
    expect(runtime?.reasoningEffort).toBeUndefined()
  })

  it('preserves exact usage limits across later runtime events', () => {
      const previous = {
        model: 'fixture-test',
        contextTokens: 700,
        contextTokenLimit: 1_050,
        contextEstimated: false,
      }
      const events = JSON.parse(`[
        {
          "type":"assistant.message",
          "id":"assistant",
          "parentId":null,
          "timestamp":"2026-07-22T00:00:00.000Z",
          "data":{"messageId":"assistant","content":"Done","model":"fixture-test"}
        }
      ]`) as SessionEvent[]

      expect(
        runtimeInfoFromEvents(
          events,
          previous,
          new Map([
            ['fixture-test', { default: 800, long: 900, maximum: 1_000 }],
          ]),
          false,
        ),
      ).toMatchObject({
        contextTokens: 700,
        contextTokenLimit: 1_050,
        contextEstimated: false,
      })
  })

  it('reads model and effort from fresh session start events', () => {
      const events = JSON.parse(`[
        {
          "type":"session.start",
          "id":"start",
          "parentId":null,
          "timestamp":"2026-07-22T00:00:00.000Z",
          "data":{
            "sessionId":"session",
            "version":1,
            "producer":"copilot-agent",
            "copilotVersion":"1.0.75",
            "startTime":"2026-07-22T00:00:00.000Z",
            "selectedModel":"fixture-fresh",
            "reasoningEffort":"medium",
            "contextTier":"default",
            "context":{"cwd":"/tmp"}
          }
        }
      ]`) as SessionEvent[]

      expect(
        runtimeInfoFromEvents(events, undefined, new Map(), false),
      ).toMatchObject({
        model: 'fixture-fresh',
        reasoningEffort: 'medium',
        contextTier: 'default',
      })
  })

  it('continues startup when model limits are unavailable', async () => {
      const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
      directories.push(directory)
      const client = new FakeCopilotClient()
      client.listModelsError = new Error('models unavailable')
      const warning = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const service = new AgentService(
        new SessionStore(path.join(directory, 'state')),
        client,
        async () => [],
        async () => undefined,
      )

      await service.start()

      expect(warning).toHaveBeenCalledWith(
        'Unable to load runtime models:',
        client.listModelsError,
      )
      client.listModelsError = undefined
      client.models = [configurableModel()]
      const created = await service.createSession(directory)
      await expect(service.runtimeOptions(created.id)).resolves.toMatchObject({
        models: [expect.objectContaining({ id: 'fixture-configurable' })],
      })
      expect(client.listModelsCalls).toBe(2)
      warning.mockRestore()
      await service.stop()
  })

  it.each(['unreadable socket', 'different mount namespace'])(
    'defers indeterminate terminal recovery without failing cold startup: %s',
    async (reason) => {
      const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-discovery-'))
      directories.push(directory)
      const store = new SessionStore(path.join(directory, 'state'))
      await store.initialize()
      await store.create({
        id: 'terminal-owner', cwd: directory, title: 'Retained terminal',
        updatedAt: '2026-09-05T00:00:00.000Z', status: 'idle', isOpen: true,
        messages: [{
          id: 'history', role: 'user', content: 'Retain this history',
          createdAt: '2026-09-05T00:00:00.000Z',
        }],
        queuedCount: 1,
        queuedPrompts: [{
          id: 'queued', content: 'Wait for proven ownership', createdAt: '2026-09-05T00:00:00.000Z',
        }],
      }, { managedOpen: true, backend: 'terminal' })
      const client = new FakeCopilotClient()
      client.models = [configurableModel()]
      const failure = new Error(`tmux discovery indeterminate: ${reason}`)
      let unavailable = true
      let live = false
      const active = vi.fn(async () => {
        if (unavailable) throw failure
        return live ? [{
          id: 'terminal-owner', cwd: directory, title: 'Retained terminal',
          updatedAt: '2026-09-05T00:00:00.000Z',
        }] : []
      })
      const terminal = {
        has: vi.fn(async () => live),
        create: vi.fn(async () => {
          live = true
          return { sessionName: 'fixture', windowId: '@1' }
        }),
        send: vi.fn(async () => true),
        cancel: vi.fn(async () => true),
      }
      const stop = vi.fn(async () => { throw failure })
      const service = new AgentService(
        store, client, active, stop, async () => [], async () => undefined,
        terminal, async () => undefined, async () => undefined,
      )
      const errors: string[] = []
      service.on('event', (event) => { if (event.type === 'error') errors.push(event.message) })
      const warning = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      try {
        await expect(service.start()).resolves.toBeUndefined()
        expect(store.get('terminal-owner')).toMatchObject({
          isOpen: true, queuedCount: 1, messages: [expect.objectContaining({ content: 'Retain this history' })],
        })
        expect(errors).toContain(failure.message)
        expect(warning).toHaveBeenCalled()
        expect(terminal.create).not.toHaveBeenCalled()
        expect(terminal.send).not.toHaveBeenCalled()
        expect(client.resumedSessionIds).toEqual([])
        let retained = store.get('terminal-owner')
        await expect(service.openSession('terminal-owner')).resolves.toEqual(retained)
        expect(store.shouldRecoverTerminalSession('terminal-owner')).toBe(true)
        await expect(service.activateSession('terminal-owner'))
          .rejects.toThrow(/Reopening saved terminal sessions is not available/)
        await expect(service.listCommands('terminal-owner')).rejects.toThrow(/discovery/)
        retained = store.get('terminal-owner')
        expect(client.resumedSessionIds).toEqual([])
        expect(store.get('terminal-owner')).toEqual(retained)
        await expect(service.sendMessage('terminal-owner', 'Do not assume ownership')).rejects.toThrow(/discovery/)
        await expect(service.deleteSession('terminal-owner')).rejects.toBe(failure)
        expect(stop).toHaveBeenCalledOnce()
        expect(store.get('terminal-owner')).toBeDefined()
        unavailable = false
        await service.refreshDiscovery()
        expect(terminal.create).not.toHaveBeenCalled()
        expect(store.get('terminal-owner')).toMatchObject({ isOpen: true, queuedCount: 1 })
        expect(store.shouldRecoverTerminalSession('terminal-owner')).toBe(true)
        live = true
        await service.refreshDiscovery()
        expect(store.get('terminal-owner')).toMatchObject({ isOpen: true, queuedCount: 1 })
        await service.refreshDiscovery()
        expect(terminal.create).not.toHaveBeenCalled()
        expect(client.resumedSessionIds).toEqual([])
      } finally {
        await service.stop()
        warning.mockRestore()
      }
    },
  )

  it.each([false, true])('preserves unknown legacy owners and admits confirmed owners (partial=%s)', async (partial) => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-legacy-owner-'))
    directories.push(directory)
    const store = new SessionStore(path.join(directory, 'state'))
    await store.initialize()
    await store.create({
      id: 'legacy-owner', cwd: directory, title: 'Legacy live owner',
      updatedAt: '2026-09-05T00:00:00.000Z', status: 'idle', isOpen: true,
      messages: [],
    }, { managedOpen: true })
    const client = new FakeCopilotClient()
    client.models = [configurableModel()]
    client.nextSessionList = Promise.resolve([{
      sessionId: 'legacy-owner', startTime: new Date(), modifiedTime: new Date(),
      summary: 'Legacy live owner', isRemote: false,
      context: { workingDirectory: directory },
    }])
    let unavailable = true
    const terminal = {
      has: vi.fn(async () => true),
      send: vi.fn(async () => true),
      cancel: vi.fn(async () => true),
      create: vi.fn(),
    }
    const service = new AgentService(
      store, client,
      async () => {
        if (unavailable) {
          const cause = new Error('Indeterminate tmux discovery')
          if (!partial) throw cause
          return Object.assign([{
            id: 'confirmed-owner', cwd: directory, title: 'Confirmed live owner',
            updatedAt: '2026-09-05T00:00:00.000Z',
          }], { socketFailure: { cause } })
        }
        return [{
          id: 'legacy-owner', cwd: directory, title: 'Legacy live owner',
          updatedAt: '2026-09-05T00:00:00.000Z',
        }]
      }, async () => undefined, async () => [], async () => undefined, terminal,
    )
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    try {
      await service.start()
      if (partial) expect(service.getSession('confirmed-owner')).toMatchObject({ isOpen: true, executionMode: 'tmux' })
      expect(store.backend('legacy-owner')).toBeUndefined()
      expect(store.get('legacy-owner')?.interruption).toBeUndefined()
      expect(terminal.create).not.toHaveBeenCalled()
      await expect(service.activateSession('legacy-owner')).rejects.toThrow(/discovery/)
      expect(client.resumedSessionIds).toEqual([])
      unavailable = false
      await service.refreshDiscovery()
      expect(store.backend('legacy-owner')).toBe('terminal')
      expect(client.resumedSessionIds).toEqual([])
    } finally {
      await service.stop()
      warning.mockRestore()
    }
  })

  it('does not hide an SDK listing failure behind simultaneous terminal uncertainty', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-dual-discovery-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    client.models = [configurableModel()]
    const sdkFailure = new Error('SDK listing failed')
    vi.spyOn(client, 'listSessions').mockRejectedValue(sdkFailure)
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => { throw new Error('Terminal discovery failed') },
    )
    await expect(service.start()).rejects.toBe(sdkFailure)
    await service.stop()
  })

  it('still rejects cold startup when non-discovery state writes fail', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-discovery-write-'))
    directories.push(directory)
    const store = new SessionStore(path.join(directory, 'state'))
    const client = new FakeCopilotClient()
    client.models = [configurableModel()]
    const failure = new Error('State persistence refused')
    const sync = vi.spyOn(store, 'syncDiscovered').mockRejectedValue(failure)
    const service = new AgentService(store, client, async () => [])
    try {
      await expect(service.start()).rejects.toBe(failure)
    } finally {
      sync.mockRestore()
      await service.stop()
    }
  })

  it.each(['stop', 'delete'] as const)('orders deferred terminal recovery with %s', async (operation) => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-late-recovery-'))
    directories.push(directory)
    vi.stubEnv('COPILOT_HOME', path.join(directory, 'copilot'))
    const id = randomUUID()
    const store = new SessionStore(path.join(directory, 'state'))
    await store.initialize()
    await store.create({
      id, cwd: directory, title: 'Deferred recovery',
      updatedAt: '2026-09-05T00:00:00.000Z', isOpen: true, status: 'idle', messages: [],
    }, { backend: 'terminal', managedOpen: true })
    const client = new FakeCopilotClient()
    client.models = [configurableModel()]
    let unavailable = true
    let enter = () => {}
    let finish = () => {}
    const entered = new Promise<void>((resolve) => { enter = resolve })
    const gate = new Promise<void>((resolve) => { finish = resolve })
    const terminal = {
      has: vi.fn(async () => { enter(); await gate; return false }),
      create: vi.fn(async () => ({ sessionName: 'fixture', windowId: '@1' })),
      send: vi.fn(async () => true),
      cancel: vi.fn(async () => true),
    }
    const service = new AgentService(
      store, client, async () => {
        if (unavailable) throw new Error('Indeterminate tmux discovery')
        return []
      }, async () => {}, async () => [], async () => undefined,
      terminal, async () => undefined, async () => undefined,
    )
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    try {
      await service.start()
      unavailable = false
      const recovery = service.refreshDiscovery()
      await entered
      const changing = operation === 'stop' ? service.stop() : service.deleteSession(id)
      finish()
      await Promise.all([recovery, changing])
      if (operation === 'stop') {
        expect(terminal.create).not.toHaveBeenCalled()
      } else {
        expect(store.get(id)).toBeUndefined()
        expect(terminal.create).toHaveBeenCalledOnce()
        await service.refreshDiscovery()
        expect(terminal.create).toHaveBeenCalledOnce()
      }
    } finally {
      finish()
      await service.stop()
      warning.mockRestore()
    }
  })

  // A delivery in progress outranks a log that hasn't caught up with it yet.
  it.each([
    ['reconciles stale terminal status before returning runtime options', false, 'idle'],
    ['keeps a session running when its options are read during a delivery', true, 'running'],
  ] as const)('%s', async (_, delivering, status) => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    client.models = [configurableModel()]
    client.nextSessionList = Promise.resolve([
      {
        sessionId: client.session.sessionId,
        startTime: new Date(),
        modifiedTime: new Date(),
        summary: 'External session',
        isRemote: false,
        context: { workingDirectory: directory },
      },
    ])
    const completionAt = new Date(Date.now() + 1_000).toISOString()
    const events = [
      {
        type: 'assistant.turn_end',
        id: 'completed-turn',
        parentId: null,
        timestamp: completionAt,
        data: {},
      },
    ] as SessionEvent[]
    const terminal = {
      has: vi.fn(async () => true),
      send: vi.fn(async () => true),
      cancel: vi.fn(async () => true),
    }
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [
        {
          id: client.session.sessionId,
          cwd: directory,
          title: 'External session',
          updatedAt: new Date().toISOString(),
        },
      ],
      async () => undefined,
      async () => events,
      async () => 'events-v1',
      terminal,
    )
    await service.start()
    await service.store.updateStatus(client.session.sessionId, 'running')
    if (delivering) {
      await service.store.update(client.session.sessionId, (session) => {
        (session as { queueDispatchAt?: string }).queueDispatchAt = new Date().toISOString()
      })
    }

    const options = await service.runtimeOptions(client.session.sessionId)

    expect(options.status).toBe(status)
    expect(service.store.get(client.session.sessionId)?.status).toBe(status)
    await service.stop()
  })

  it('ignores a prompt completion after its session was deleted', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const store = new SessionStore(path.join(directory, 'state'))
    const service = new AgentService(
      store,
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()

    await service.createSession(directory)
    await service.sendMessage(client.session.sessionId, 'keep working')
    await service.deleteSession(client.session.sessionId)
    client.session.resolvePrompt()
    await new Promise((resolve) => setImmediate(resolve))

    expect(store.get(client.session.sessionId)).toBeUndefined()
    await service.stop()
  })

  it('settles outstanding writes before stop resolves', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const stateDirectory = path.join(directory, 'state')
    const store = new SessionStore(stateDirectory)
    const service = new AgentService(
      store,
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()
    await service.createSession(directory)
    await service.sendMessage(client.session.sessionId, 'keep working')

    // Resolve the prompt without awaiting it, so a write is still settling.
    client.session.resolvePrompt()
    await service.stop()

    // Once stop() has resolved, removing the directory must not race a write.
    await rm(stateDirectory, { recursive: true, force: true })
    const failures: unknown[] = []
    const onUnhandled = (reason: unknown) => failures.push(reason)
    process.on('unhandledRejection', onUnhandled)
    try {
      await new Promise((resolve) => setTimeout(resolve, 150))
      expect(failures).toEqual([])
      expect(existsSync(stateDirectory)).toBe(false)
    } finally {
      process.off('unhandledRejection', onUnhandled)
    }
  })

  it('reports a failed prompt write instead of raising an unhandled rejection', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const store = new SessionStore(path.join(directory, 'state'))
    const service = new AgentService(
      store,
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()

    const errors: string[] = []
    service.on('event', (event) => {
      if (event.type === 'error') {
        errors.push(event.message)
      }
    })
    const unhandled: unknown[] = []
    const onUnhandled = (reason: unknown) => unhandled.push(reason)
    process.on('unhandledRejection', onUnhandled)

    try {
      await service.createSession(directory)
      await service.sendMessage(client.session.sessionId, 'keep working')

      // The state directory disappearing mid-prompt is what happens when a
      // write outlives its data directory; runPrompt persists from its own
      // completion and failure paths, and it is dispatched fire-and-forget.
      vi.spyOn(store, 'updateIf').mockRejectedValue(
        new Error('state directory is gone'),
      )
      client.session.resolvePrompt()
      for (let attempt = 0; attempt < 100 && errors.length === 0; attempt += 1) {
        await new Promise((resolve) => setTimeout(resolve, 10))
      }

      expect(errors).toContain('state directory is gone')
      expect(unhandled).toEqual([])
    } finally {
      process.off('unhandledRejection', onUnhandled)
      vi.restoreAllMocks()
      await service.stop()
    }
  })

  it('keeps UI-created sessions open across service restarts', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const stateDirectory = path.join(directory, 'state')
    const firstClient = new FakeCopilotClient()
    const firstService = new AgentService(
      new SessionStore(stateDirectory),
      firstClient,
      async () => [],
      async () => undefined,
    )
    await firstService.start()
    const created = await firstService.createSession(directory)
    await firstService.stop()
    expect(firstClient.session.disconnectCount).toBe(1)

    const restartedService = new AgentService(
      new SessionStore(stateDirectory),
      new FakeCopilotClient(),
      async () => [],
      async () => undefined,
    )
    await restartedService.start()

    expect(restartedService.listSessions()).toEqual([
      expect.objectContaining({
        id: created.id,
        isOpen: true,
      }),
    ])
    await restartedService.stop()
  })

  it('allows the SDK post-cleanup runtime timeout during shutdown', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    client.stopErrors = [
      new Error(
        'Failed to gracefully shut down runtime: runtime.shutdown timed out after 10000ms',
      ),
    ]
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()

    await expect(service.stop()).resolves.toBeUndefined()
    expect(warning).toHaveBeenCalledWith(
      'Copilot SDK graceful shutdown timed out:',
      client.stopErrors[0]?.message,
    )
    warning.mockRestore()
  })

  it('clears SDK conversation history while keeping the session open', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()
    const created = await service.createSession(directory)
    await service.store.addMessage(created.id, {
      id: 'old-message',
      role: 'user',
      content: 'Remove this history',
      createdAt: new Date().toISOString(),
    })

    const removals: unknown[] = []
    service.on('event', (event) => {
      if (event.type === 'session.removed') {
        removals.push(event)
      }
    })

    const cleared = await service.clearConversation(created.id)

    expect(cleared).toMatchObject({
      isOpen: true,
      messages: [],
      status: 'idle',
    })
    expect(cleared.id).not.toBe(created.id)
    // Clearing replaces a session rather than deleting it. Saying so is what
    // lets every client move its state across instead of discarding it.
    expect(removals).toEqual([
      { type: 'session.removed', sessionId: created.id, replacedBy: cleared.id },
    ])
    expect(service.store.get(created.id)).toBeUndefined()
    expect(client.deletedSessionIds).toContain(created.id)
    expect(client.createdConfigs.at(-1)).toMatchObject({
      ...normalSdkSessionConfiguration,
      sessionId: cleared.id,
      workingDirectory: directory,
    })
    await service.stop()
  })

  it('keeps a mode-only SDK session in its mode when cleared', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()
    const created = await service.createSession(
      directory, false, true, 'copilot', undefined, undefined, undefined, 'plan',
    )
    expect(client.session.modeSwitches).toEqual(['plan'])

    const cleared = await service.clearConversation(created.id)

    expect(client.createdConfigs.at(-1)).toMatchObject({ sessionId: cleared.id })
    expect(client.createdConfigs.at(-1)?.model).toBeUndefined()
    expect(client.session.modeSwitches).toEqual(['plan', 'plan'])
    expect(cleared.runtime?.mode).toBe('plan')
    await service.stop()
  })

  it('restarts an SDK session without clearing history', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()
    const created = await service.createSession(directory)
    await service.store.addMessage(created.id, {
      id: 'kept-message',
      role: 'user',
      content: 'Keep this history',
      createdAt: new Date().toISOString(),
    })

    const restarted = await service.restartSession(created.id)

    expect(restarted.messages).toEqual([
      expect.objectContaining({ content: 'Keep this history' }),
    ])
    expect(client.resumedSessionIds).toContain(created.id)
    expect(client.deletedSessionIds).not.toContain(created.id)
    await service.stop()
  })

  it('opens and reads a window of a long session, and pages what came before it', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      new FakeCopilotClient(),
      async () => [],
      async () => undefined,
    )
    await service.start()
    const created = await service.createSession(directory)
    await service.store.setBackend(created.id, 'terminal')
    service['externalSessionIds'].add(created.id)
    await service.store.replaceMessages(created.id, Array.from({ length: 20 }, (_, index) => ({
      id: `m${index}`, role: 'assistant' as const, content: `line ${index}`, createdAt: '2026-11-24T00:00:00.000Z',
    })))

    const opened = await service.openSession(created.id, { window: 5 })

    expect(opened).toMatchObject({ id: created.id, messagesStart: 15, messagesTotal: 20 })
    expect(opened.messages.map((message) => message.id)).toEqual(['m15', 'm16', 'm17', 'm18', 'm19'])
    expect(service.getSession(created.id, { window: 5 })?.messages).toEqual(opened.messages)
    expect(service.readMessages(created.id, { before: 15, beforeId: 'm15', limit: 5 }).messages
      .map((message) => message.id)).toEqual(['m10', 'm11', 'm12', 'm13', 'm14'])
    expect(() => service.readMessages('missing', { before: 1, beforeId: 'm1', limit: 5 }))
      .toThrow(expect.objectContaining({ statusCode: 404 }))
    // Readers that do not ask still get everything.
    expect(service.getSession(created.id)?.messages).toHaveLength(20)
    await service.stop()
  })

  it('persists SDK ownership when Restart recovers a vanished managed terminal', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()
    const created = await service.createSession(directory)
    await service.store.setBackend(created.id, 'terminal')
    service['externalSessionIds'].add(created.id)
    vi.mocked(service['terminalController'].ownerStopped!).mockResolvedValueOnce(true)

    const restarted = await service.restartSession(created.id)

    expect(restarted.executionMode).toBe('sdk')
    expect(service.store.backend(created.id)).toBe('sdk')
    await expect(service.openSession(created.id)).resolves.toMatchObject({
      id: created.id,
      executionMode: 'sdk',
    })
    expect(client.resumedSessionIds).toContain(created.id)
    await service.stop()
  })

  it('does not duplicate an ambiguously owned managed terminal during Restart', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()
    const created = await service.createSession(directory)
    await service.store.setBackend(created.id, 'terminal')
    service['externalSessionIds'].add(created.id)

    await expect(service.restartSession(created.id)).rejects.toThrow(
      /still available|could not be confirmed stopped/,
    )
    expect(service.store.backend(created.id)).toBe('terminal')
    expect(client.resumedSessionIds).not.toContain(created.id)
    await service.stop()
  })

  const nativeOptionPrefix = 'Keep the preview environment read-only while checking the generated index. '.repeat(5)
  it.each([
    { scenario: 'offered choice', choices: ['Production', 'Staging'], answer: 'Staging', wasFreeform: false },
    { scenario: 'free text', choices: ['Production', 'Staging'], answer: 'Use Preview instead.\nKeep the archive read-only.', wasFreeform: true },
    {
      scenario: 'long offered choice',
      choices: [`${nativeOptionPrefix}Report only missing entries.`, `${nativeOptionPrefix}Report only stale entries.`],
      answer: `${nativeOptionPrefix}Report only stale entries.`,
      wasFreeform: false,
    },
  ])('round-trips a Copilot SDK ask-user $scenario without changing the answer', async ({ choices, answer, wasFreeform }) => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()
    try {
      const { id } = await service.createSession(directory)
      const handler = client.createdConfigs.at(-1)!.onUserInputRequest!
      const question = 'Which environment?'
      const response = handler({ question, choices, allowFreeform: true }, { sessionId: id })
      await service.store.readAfterWrites(id)
      const card = service.getSession(id)?.pendingUserInput
      expect(card).toMatchObject({ question, choices, allowFreeform: true })
      const updated = await service.replyUserInput(id, card!.requestId, { answer, wasFreeform })

      await expect(response).resolves.toEqual({ answer, wasFreeform })
      expect(updated).toMatchObject({ pendingUserInput: undefined, status: 'idle' })
      expect(service.getSession(id)?.pendingUserInput).toBeUndefined()
    } finally {
      await service.stop()
    }
  })

  it('clears only the live SDK question that Copilot reports completed', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')), client, async () => [], async () => undefined,
    )
    await service.start()
    try {
      const { id } = await service.createSession(directory)
      const handler = client.createdConfigs.at(-1)!.onUserInputRequest!
      const response = handler({
        requestId: 'native-question', question: 'Choose a format', choices: ['Text', 'HTML'],
      }, { sessionId: id })
      await vi.waitFor(() => expect(service.getSession(id)?.pendingUserInput).toBeDefined())
      const browserId = service.getSession(id)!.pendingUserInput!.requestId
      const completed = (requestId: string): SessionEvent => ({
        id: `completed-${requestId}`, parentId: null, timestamp: new Date().toISOString(),
        type: 'user_input.completed', ephemeral: true, data: { requestId },
      })

      client.session.emit(completed('previous-question'))
      expect((await service.store.readAfterWrites(id)).pendingUserInput?.requestId).toBe(browserId)

      const clear = vi.spyOn(service.store, 'clearPendingRequest')
        .mockRejectedValueOnce(new Error('Fixture storage unavailable'))
      client.session.emit(completed('native-question'))
      await vi.waitFor(() => expect(service.getSession(id)?.pendingUserInput).toBeUndefined())
      expect(clear).toHaveBeenCalledTimes(2)
      await expect(response).resolves.toEqual({ answer: '', wasFreeform: true })
      await expect(service.replyUserInput(id, browserId, { answer: 'Text', wasFreeform: false }))
        .rejects.toThrow('no longer pending')
    } finally {
      await service.stop()
    }
  })

  it('reconstructs ask-user forms from assistant tool requests', () => {
    const event = {
      type: 'assistant.message',
      id: 'assistant-message',
      parentId: null,
      timestamp: '2026-08-31T05:51:08.872Z',
      data: {
        messageId: 'assistant-message',
        content: '',
        toolRequests: [
          {
            toolCallId: 'assistant-ask-call',
            name: 'ask_user',
            arguments: {
              message: 'Authorize the prepared replacement',
              requestedSchema: {
                properties: {
                  confirm: {
                    type: 'boolean',
                    title: 'Confirm replacement',
                    default: false,
                  },
                },
              },
            },
          },
        ],
      },
    } as SessionEvent

    expect(pendingUserInputFromEvents([event])).toMatchObject({
      requestId: 'persisted-user-input:assistant-ask-call',
      question: 'Authorize the prepared replacement',
      form: {
        fields: [
          {
            name: 'confirm',
            title: 'Confirm replacement',
            type: 'boolean',
            default: false,
          },
        ],
      },
    })
  })

  it('answers only the owning Copilot SDK plan callback with an explicitly offered action', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const service = new AgentService(new SessionStore(path.join(directory, 'state')), client, async () => [], async () => undefined)
    await service.start()
    const { id } = await service.createSession(directory, false, false)
    const handler = client.createdConfigs.at(-1)?.onExitPlanModeRequest
    expect(handler).toBeTypeOf('function')
    const offered = {
      requestId: 'native-plan', planContent: '# Review the release index\n\nCheck missing headings.',
      summary: 'Review the index', actions: ['exit_only', 'autopilot_fleet'], recommendedAction: 'autopilot_fleet',
    }
    const decision = Promise.resolve(handler!(offered, { sessionId: id }))
    const getCard = () => vi.waitFor(() => {
      const current = service.getSession(id)?.pendingUserInput
      expect(current?.planApproval).toEqual({ provider: 'copilot', markdown: offered.planContent, actions: offered.actions })
      return current!
    })
    const card = await getCard()
    const competingOutcome = vi.fn()
    void Promise.resolve(client.createdConfigs.at(-1)!.onUserInputRequest!(
      { question: 'Choose a different preview', choices: ['Other'] }, { sessionId: id },
    )).then(competingOutcome)
    await vi.waitFor(() => {
      expect(competingOutcome.mock.calls.length > 0 ||
        service.getSession(id)?.pendingUserInput?.requestId !== card.requestId).toBe(true)
    })
    expect(competingOutcome).toHaveBeenCalledExactlyOnceWith({ answer: '', wasFreeform: true })
    expect(service.getSession(id)?.pendingUserInput).toEqual(card)
    const reply = { answer: '', wasFreeform: false, action: 'accept' as const, planAction: 'exit_only' as const }
    await expect(service.replyUserInput('different-session', card.requestId, reply)).rejects.toMatchObject({ statusCode: 409 })
    await expect(service.replyUserInput(id, card.requestId, { ...reply, planAction: 'autopilot' })).rejects.toMatchObject({ statusCode: 400 })
    expect(service.getSession(id)?.pendingUserInput).toEqual(card)
    vi.spyOn(service.store, 'updateIf').mockRejectedValueOnce(new Error('Fixture disk error'))
    await expect(service.replyUserInput(id, card.requestId, reply)).rejects.toThrow('Fixture disk error')
    expect(service.getSession(id)?.pendingUserInput).toEqual(card)
    const submitted = await service.replyUserInput(id, card.requestId, reply)
    expect(submitted.pendingUserInput).toBeUndefined()
    await expect(decision).resolves.toEqual({ approved: true, selectedAction: 'exit_only' })
    expect(submitted.runtime?.allowAllPermissions).toBe(false)
    await expect(service.replyUserInput(id, card.requestId, reply)).rejects.toMatchObject({ statusCode: 409 })

    const replaced = Promise.resolve(handler!({ ...offered, requestId: 'second-plan' }, { sessionId: id }))
    const second = await getCard()
    const complete = (requestId: string) => client.session.emit({
      id: randomUUID(), parentId: null, timestamp: new Date().toISOString(),
      type: 'exit_plan_mode.completed', ephemeral: true, data: { requestId },
    })
    complete('native-plan')
    expect(service.getSession(id)?.pendingUserInput?.requestId).toBe(second.requestId)
    complete('second-plan')
    await expect(replaced).resolves.toEqual({ approved: false })
    await vi.waitFor(() => expect(service.getSession(id)?.pendingUserInput).toBeUndefined())

    const declined = Promise.resolve(handler!({ ...offered, requestId: 'third-plan' }, { sessionId: id }))
    const third = await getCard()
    await service.replyUserInput(id, third.requestId, { action: 'decline', answer: 'Keep archives read-only.', wasFreeform: false })
    await expect(declined).resolves.toEqual({ approved: false, feedback: 'Keep archives read-only.' })
    const stopped = Promise.resolve(handler!({ ...offered, requestId: 'fourth-plan' }, { sessionId: id }))
    await getCard()
    await service.cancel(id)
    await expect(stopped).resolves.toEqual({ approved: false })
    await vi.waitFor(() => expect(service.getSession(id)?.pendingUserInput).toBeUndefined())
    await service.stop()
  })

  it.each(['transport closes', 'Stop with a blocked write', 'stdio exits while saving the reply', 'transport drains while saving the reply'] as const)('settles Copilot plan approval when %s', async (scenario) => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const service = new AgentService(new SessionStore(path.join(directory, 'state')), client, async () => [], async () => undefined)
    await service.start()
    const { id } = await service.createSession(directory, false, false)
    const handler = client.createdConfigs.at(-1)!.onExitPlanModeRequest!
    const nativeReply = Promise.resolve(handler({
      requestId: 'native-plan', planContent: '# Review only', summary: 'Review only',
      actions: ['interactive'], recommendedAction: 'interactive',
    }, { sessionId: id }))
    const card = await vi.waitFor(() => {
      const request = service.getSession(id)?.pendingUserInput
      expect(request?.planApproval).toBeDefined()
      return request!
    })
    if (scenario === 'transport closes') {
      client.session.planConnectionClosed = true
      await vi.waitFor(() => expect(service.getSession(id)?.pendingUserInput).toBeUndefined())
      await expect(service.replyUserInput(id, card.requestId, {
        action: 'accept', answer: '', wasFreeform: false, planAction: 'interactive',
      })).rejects.toMatchObject({ statusCode: 409 })
    } else if (scenario === 'Stop with a blocked write') {
      let release = () => {}
      const write = service.store.updateIf.bind(service.store)
      const wait = new Promise<void>((resolve) => { release = resolve })
      const abort = vi.spyOn(client.session, 'abort')
      vi.spyOn(service.store, 'updateIf').mockImplementationOnce(async (...args) => {
        await wait
        return write(...args)
      })
      const stopping = service.cancel(id)
      try {
        await vi.waitFor(() => expect(abort).toHaveBeenCalledOnce())
      } finally {
        release()
        await stopping
      }
    } else {
      const update = service.store.updateIf.bind(service.store)
      vi.spyOn(service.store, 'updateIf').mockImplementationOnce(async (...args) => {
        const saved = await update(...args)
        if (scenario === 'stdio exits while saving the reply') client.cliProcess.exitCode = 0
        else client.connectionClosed = true
        return saved
      })
      await expect(service.replyUserInput(id, card.requestId, {
        action: 'accept', answer: '', wasFreeform: false, planAction: 'interactive',
      })).rejects.toMatchObject({ statusCode: 409 })
    }
    await expect(nativeReply).resolves.toEqual({ approved: false })
    await service.stop()
  })

  it('handles SDK elicitation forms with the same UTF-16 limits as the browser', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()
    const created = await service.createSession(directory)
    const handler = client.createdConfigs.at(-1)?.onElicitationRequest
    if (!handler) {
      throw new Error('Elicitation handler was not configured')
    }

    const values = {
      target: '🙂',
      scope: 'code',
      includeHistory: true,
      areas: ['server'],
    }
    const response = handler({
      sessionId: created.id,
      message: 'What should I inspect?',
      mode: 'form',
      requestedSchema: {
        type: 'object',
        properties: {
          target: {
            type: 'string',
            title: 'Inspection target',
            minLength: 2,
          },
          scope: {
            type: 'string',
            title: 'Scope',
            oneOf: [
              { const: 'worktree', title: 'Current worktree' },
              { const: 'code', title: 'Code behavior' },
            ],
          },
          includeHistory: {
            type: 'boolean',
            title: 'Include history',
            default: true,
          },
          areas: {
            type: 'array',
            title: 'Areas',
            items: {
              type: 'string',
              enum: ['server', 'web'],
            },
            minItems: 1,
          },
        },
        required: ['target', 'scope'],
      },
    })
    await vi.waitFor(() => {
      const pending = service.store.get(created.id)?.pendingUserInput
      expect(pending?.question).toBe('What should I inspect?')
      expect(pending?.form?.fields).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ name: 'target', required: true, minLength: 2 }),
          expect.objectContaining({
            name: 'scope',
            options: [
              { value: 'worktree', label: 'Current worktree' },
              { value: 'code', label: 'Code behavior' },
            ],
          }),
        ]),
      )
    })
    const requestId = service.store.get(created.id)?.pendingUserInput?.requestId
    if (!requestId) {
      throw new Error('Elicitation request was not stored')
    }

    const updated = await service.replyUserInput(created.id, requestId, {
      answer: JSON.stringify(values),
      wasFreeform: false,
      values,
    })

    await expect(response).resolves.toEqual({
      action: 'accept',
      content: values,
    })
    expect(updated.pendingUserInput).toBeUndefined()
    expect(service['activePrompts'].has(created.id)).toBe(false)
    expect(updated.status).toBe('idle')
    await service.stop()
  })

  it('defaults new SDK sessions to allow all and can require approval', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()

    const allowAll = await service.createSession(directory)
    const automaticHandler = client.createdConfigs.at(-1)?.onPermissionRequest
    if (!automaticHandler) {
      throw new Error('Permission handler was not configured')
    }
    expect(
      await automaticHandler(
        {
          kind: 'shell',
          fullCommandText: 'echo allowed',
          intention: 'Run an allowed command',
          commands: [],
          possiblePaths: [],
          possibleUrls: [],
          hasWriteFileRedirection: false,
          canOfferSessionApproval: false,
        },
        { sessionId: allowAll.id },
      ),
    ).toEqual({ kind: 'approve-once' })
    expect(allowAll.runtime?.allowAllPermissions).toBe(true)

    vi.spyOn(client, 'createSession').mockImplementationOnce(async (config) => {
      client.createdConfigs.push(config)
      return new DeferredSession('guarded-session')
    })
    const guarded = await service.createSession(directory, false, false)
    const guardedHandler = client.createdConfigs.at(-1)?.onPermissionRequest
    if (!guardedHandler) {
      throw new Error('Guarded permission handler was not configured')
    }
    const response = guardedHandler(
      {
        kind: 'shell',
        fullCommandText: 'echo guarded',
        intention: 'Run a guarded command',
        commands: [],
        possiblePaths: [],
        possibleUrls: [],
        hasWriteFileRedirection: false,
        canOfferSessionApproval: false,
      },
      { sessionId: guarded.id },
    )
    await vi.waitFor(() =>
      expect(service.store.get(guarded.id)?.pendingPermission).toBeDefined(),
    )
    const request = service.store.get(guarded.id)?.pendingPermission
    if (!request) {
      throw new Error('Permission request was not stored')
    }
    await service.replyPermission(guarded.id, request.requestId, 'allow-once')
    await expect(response).resolves.toEqual({ kind: 'approve-once' })
    expect(guarded.runtime?.allowAllPermissions).toBe(false)
    expect(service.getSession(allowAll.id)?.runtime?.allowAllPermissions).toBe(true)

    await service.stop()
  })

  const copilotPermissionFixtures: Array<{ prompt: PermissionRequest; title: string }> = [
    { prompt: {
      kind: 'shell', fullCommandText: 'echo preview', intention: 'Inspect the preview',
      commands: [], possiblePaths: [], possibleUrls: [], hasWriteFileRedirection: false, canOfferSessionApproval: true,
    }, title: 'Inspect the preview' },
    { prompt: {
      kind: 'write', fileName: 'preview.txt', intention: 'Update the preview notes',
      diff: '', newFileContents: 'Synthetic preview', canOfferSessionApproval: true,
    }, title: 'Update the preview notes' },
    { prompt: { kind: 'read', path: 'preview.txt', intention: 'Read the preview notes' }, title: 'Read the preview notes' },
    { prompt: {
      kind: 'mcp', serverName: 'preview-index', toolName: 'list_entries', toolTitle: 'List preview entries',
      readOnly: true, args: { folder: 'samples' },
    }, title: 'Use List preview entries' },
    { prompt: {
      kind: 'url', url: 'https://example.test/preview', intention: 'Open the preview page',
    }, title: 'Open the preview page' },
    { prompt: { kind: 'memory', fact: 'The preview index is read-only.', subject: 'Preview index' }, title: 'Preview index' },
    { prompt: {
      kind: 'custom-tool', toolName: 'check_preview', toolDescription: 'Check the preview index', args: {},
    }, title: 'Check the preview index' },
  ]
  it.each(copilotPermissionFixtures)(
    'round-trips Copilot SDK $prompt.kind permission without persisting Allow once',
    async ({ prompt, title }) => {
      const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
      directories.push(directory)
      const client = new FakeCopilotClient()
      const service = new AgentService(
        new SessionStore(path.join(directory, 'state')), client, async () => [], async () => undefined,
      )
      await service.start()
      try {
        const { id } = await service.createSession(directory, false, false)
        const handler = client.createdConfigs.at(-1)!.onPermissionRequest!
        let previousId: string | undefined
        for (const [choice, result] of [
          ['allow-once', { kind: 'approve-once' }],
          ['reject', { kind: 'reject', feedback: 'Rejected from Agentic Remote' }],
        ] as const) {
          const decision = handler(prompt, { sessionId: id })
          await service.store.readAfterWrites(id)
          const card = service.getSession(id)?.pendingPermission
          expect(card).toMatchObject({
            kind: prompt.kind, title,
            options: [
              { optionId: 'allow-once', kind: 'allow_once' },
              { optionId: 'reject', kind: 'reject_once' },
            ],
          })
          expect(card!.requestId).not.toBe(previousId)
          previousId = card!.requestId
          await service.replyPermission(id, card!.requestId, choice)
          await expect(decision).resolves.toEqual(result)
          expect(service.getSession(id)).toMatchObject({
            pendingPermission: undefined, status: 'idle', runtime: { allowAllPermissions: false },
          })
        }
      } finally {
        await service.stop()
      }
    },
  )

  it('applies requested runtime defaults to new SDK sessions', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    client.models = [configurableModel()]
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()

    const created = await service.createSession(
      directory,
      false,
      true,
      'copilot',
      'fixture-configurable',
      'high',
      'long_context',
    )

    expect(client.createdConfigs.at(-1)).toMatchObject({
      model: 'fixture-configurable',
      reasoningEffort: 'high',
      contextTier: 'long_context',
    })
    expect(created.runtime).toMatchObject({
      model: 'fixture-configurable',
      reasoningEffort: 'high',
      contextTier: 'long_context',
      contextTokenLimit: 100_000,
    })
    await service.stop()
  })

  it('starts new SDK sessions in the requested agent mode', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const services: AgentService[] = []
    const fresh = async () => {
      const client = new FakeCopilotClient()
      client.models = [configurableModel()]
      const service = new AgentService(
        new SessionStore(path.join(directory, `state-${services.length}`)),
        client,
        async () => [],
        async () => undefined,
      )
      services.push(service)
      await service.start()
      return { client, service }
    }
    try {
      const moded = await fresh()
      const created = await moded.service.createSession(
        directory, false, true, 'copilot', undefined, undefined, undefined, 'autopilot',
      )
      expect(moded.client.session.modeSwitches).toEqual(['autopilot'])
      expect(moded.client.createdConfigs.at(-1)).not.toHaveProperty('mode')
      expect(created.runtime?.mode).toBe('autopilot')

      const plain = await fresh()
      const unmoded = await plain.service.createSession(directory, false)
      expect(plain.client.session.modeSwitches).toEqual([])
      expect(unmoded.runtime).not.toHaveProperty('mode')

      const refused = await fresh()
      refused.client.session.modeSetError = new Error('Mode unavailable')
      await expect(refused.service.createSession(
        directory, false, true, 'copilot', undefined, undefined, undefined, 'plan',
      )).rejects.toThrow('Mode unavailable')
      expect(refused.client.deletedSessionIds).toContain(refused.client.session.sessionId)
      expect(refused.service.listSessions()).toEqual([])

      const invalid = await fresh()
      await expect(invalid.service.createSession(
        directory, false, true, 'copilot', undefined, undefined, undefined,
        'shell' as unknown as 'plan',
      )).rejects.toThrow('Selected agent mode is not supported')
      expect(invalid.client.createdConfigs).toEqual([])
    } finally {
      for (const service of services) await service.stop()
    }
  })

  // The dialog says which effort Copilot's `/model` will give the new model.
  it('advertises each model’s own default effort when it is one it supports', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    client.models = [
      configurableModel(),
      { ...configurableModel(), id: 'fixture-unlisted-default', defaultReasoningEffort: 'low' } as ModelInfo,
    ]
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()

    const { models } = await service.providerRuntimeOptions('copilot')
    expect(models.find(({ id }) => id === 'fixture-configurable')?.defaultReasoningEffort).toBe('medium')
    expect(models.find(({ id }) => id === 'fixture-unlisted-default')).not.toHaveProperty('defaultReasoningEffort')
    await service.stop()
  })

  // The dialog weighs the conversation against the standard window before it
  // offers /model. A model with one window has it as its maximum; a model
  // with a long tier has no standard window in its overall maximum.
  it('takes the standard window from the maximum only for a model with one window', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const model = configurableModel()
    client.models = [
      {
        ...model,
        id: 'fixture-one-window',
        billing: { tokenPrices: { inputPrice: 0, outputPrice: 0, batchSize: 1 } },
      } as ModelInfo,
      {
        ...model,
        id: 'fixture-long-only',
        billing: {
          tokenPrices: {
            inputPrice: 0, outputPrice: 0, batchSize: 1,
            longContext: { inputPrice: 0, outputPrice: 0, batchSize: 1, maxPromptTokens: 100_000 },
          },
        },
      } as ModelInfo,
    ]
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()

    const { models } = await service.providerRuntimeOptions('copilot')
    const limits = (id: string) => models.find((option) => option.id === id)?.contextTokenLimits
    expect(limits('fixture-one-window')?.default).toBe(100_000)
    expect(limits('fixture-long-only')?.default).toBeUndefined()
    await service.stop()
  })

  it('refreshes SDK models and omits effort for models without effort support', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    client.models = [
      {
        ...configurableModel(),
        id: 'fixture-no-effort',
        name: 'Model Without Effort',
        supportedReasoningEfforts: undefined,
        defaultReasoningEffort: undefined,
        capabilities: {
          ...configurableModel().capabilities,
          supports: {
            ...configurableModel().capabilities.supports,
            reasoningEffort: false,
          },
        },
      },
    ]
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()

    await expect(service.providerRuntimeOptions('copilot')).resolves.toEqual({
      models: [
        expect.objectContaining({
          id: 'fixture-no-effort',
          reasoningEfforts: [],
        }),
      ],
    })
    const created = await service.createSession(
      directory,
      false,
      true,
      'copilot',
      'fixture-no-effort',
    )
    expect(client.createdConfigs.at(-1)).toMatchObject({
      model: 'fixture-no-effort',
      contextTier: 'default',
    })
    expect(client.createdConfigs.at(-1)).not.toHaveProperty('reasoningEffort')
    expect(created.runtime).not.toHaveProperty('reasoningEffort')

    client.models = [configurableModel()]
    await expect(service.providerRuntimeOptions('copilot')).resolves.toEqual({
      models: [expect.objectContaining({ id: 'fixture-configurable' })],
    })
    await service.stop()
  })

  it('bypasses the SDK model cache for provider and session runtime options', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    client.models = [configurableModel()]
    const cachedList = vi.spyOn(client, 'listModels').mockResolvedValue([
      configurableModel(),
    ])
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()

    try {
      const created = await service.createSession(directory)
      const originalRuntime = { ...created.runtime }
      client.models = [{
        ...configurableModel(),
        id: 'new-provider-model',
        name: 'New Provider Model',
      }]
      const refreshed = {
        models: [expect.objectContaining({ id: 'new-provider-model' })],
      }
      await expect(service.providerRuntimeOptions('copilot')).resolves.toMatchObject(
        refreshed,
      )
      await expect(service.runtimeOptions(created.id)).resolves.toMatchObject(
        refreshed,
      )
      expect(client.rpc.models.list).toHaveBeenCalledTimes(3)
      expect(client.rpc.models.list).toHaveBeenLastCalledWith({})
      expect(cachedList).not.toHaveBeenCalled()
      expect(service.getSession(created.id)?.runtime).toEqual(originalRuntime)
      expect(client.session.disconnectCount).toBe(0)

      await service.configureRuntime(created.id, {
        model: 'new-provider-model',
        reasoningEffort: 'high',
        contextTier: 'default',
      })
      expect(client.session.runtimeSwitches.at(-1)?.modelId).toBe(
        'new-provider-model',
      )
    } finally {
      await service.stop()
    }
  })

  it('surfaces a failed or empty catalog refresh and retries without stale fallback', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    client.models = [configurableModel()]
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()

    try {
      const created = await service.createSession(directory)
      client.listModelsError = new Error('Temporary provider failure')
      await expect(service.providerRuntimeOptions('copilot')).rejects.toThrow(
        'Runtime models are temporarily unavailable. Try again.',
      )
      client.listModelsError = undefined
      client.models = []
      await expect(service.runtimeOptions(created.id)).rejects.toThrow(
        'Runtime models are temporarily unavailable. Try again.',
      )
      client.models = [{
        ...configurableModel(),
        id: 'recovered-provider-model',
      }]
      await expect(service.runtimeOptions(created.id)).resolves.toMatchObject({
        models: [expect.objectContaining({ id: 'recovered-provider-model' })],
      })
    } finally {
      await service.stop()
    }
  })

  it('coalesces concurrent catalog requests but refreshes the next request', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    client.models = [configurableModel()]
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()

    try {
      const created = await service.createSession(directory)
      let resolveModels!: (result: { models: ModelInfo[] }) => void
      client.rpc.models.list.mockImplementationOnce(
        () => new Promise((resolve) => { resolveModels = resolve }),
      )
      const providerOptions = service.providerRuntimeOptions('copilot')
      const sessionOptions = service.runtimeOptions(created.id)
      await vi.waitFor(() =>
        expect(client.rpc.models.list).toHaveBeenCalledTimes(2),
      )
      resolveModels({ models: [configurableModel()] })
      await Promise.all([providerOptions, sessionOptions])
      expect(client.rpc.models.list).toHaveBeenCalledTimes(2)

      await service.providerRuntimeOptions('copilot')
      expect(client.rpc.models.list).toHaveBeenCalledTimes(3)
    } finally {
      await service.stop()
    }
  })

  it('does not restore a stale transcript after clearing', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    let version: string | undefined
    let releaseEvents: (events: SessionEvent[]) => void = () => undefined
    let readerStarted: () => void = () => undefined
    const started = new Promise<void>((resolve) => {
      readerStarted = resolve
    })
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
      async () =>
        new Promise<SessionEvent[]>((resolve) => {
          readerStarted()
          releaseEvents = resolve
        }),
      async () => version,
    )
    await service.start()
    const created = await service.createSession(directory)
    await service.store.addMessage(created.id, {
      id: 'old-message',
      role: 'user',
      content: 'Old history',
      createdAt: '2026-07-25T22:00:00.000Z',
    })
    version = 'old-events'
    const refresh = service.refreshTranscripts()
    await started

    const clearing = service.clearConversation(created.id)
    releaseEvents(
      JSON.parse(`[
        {
          "type":"user.message",
          "id":"old-event",
          "parentId":null,
          "timestamp":"2026-07-25T22:00:00.000Z",
          "data":{"content":"Old history"}
        }
      ]`) as SessionEvent[],
    )
    const [, cleared] = await Promise.all([refresh, clearing])

    expect(service.store.get(created.id)).toBeUndefined()
    expect(service.store.get(cleared.id)?.messages).toEqual([])
    await service.stop()
  })

  it('keeps failed SDK clear state recoverable', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()
    const created = await service.createSession(directory)
    await service.store.addMessage(created.id, {
      id: 'old-message',
      role: 'user',
      content: 'Old history',
      createdAt: new Date().toISOString(),
    })
    client.createError = new Error('temporary create failure')

    const cleared = await service.clearConversation(created.id)
    expect(service.store.get(created.id)).toBeUndefined()
    expect(service.store.get(cleared.id)?.messages).toEqual([])

    client.createError = undefined
    client.resumeError = new Error(`Session not found: ${cleared.id}`)
    await expect(service.openSession(cleared.id)).resolves.toMatchObject({
      id: cleared.id,
      messages: [],
    })
    await service.stop()
  })

  it.each([false, true])('waits for the first roster before releasing a persisted SDK queue (live agent=%s)', async (hasAgent) => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const stateDirectory = path.join(directory, 'state')
    const client = new FakeCopilotClient()
    const store = new SessionStore(stateDirectory)
    await store.initialize()
    await store.create(
      {
        id: client.session.sessionId,
        cwd: directory,
        title: 'Queued SDK session',
        updatedAt: '2026-07-25T01:00:00.000Z',
        status: 'idle',
        isOpen: true,
        queuedCount: 1,
        queuedPrompts: [
          {
            id: 'persisted-queue',
            content: 'Resume after restart',
            createdAt: '2026-07-25T01:00:01.000Z',
          },
        ],
        messages: [],
      },
      { managedOpen: true },
    )
    const service = new AgentService(
      new SessionStore(stateDirectory),
      client,
      async () => [],
      async () => undefined,
    )

    const review: CopilotTaskInfo = {
      type: 'agent', id: 'reattached-review', status: 'running', executionMode: 'background',
      startedAt: '2026-07-25T01:00:00.000Z',
    }
    if (hasAgent) client.session.backgroundTasks.push(review)
    let releaseRoster!: () => void
    const rosterBarrier = new Promise<void>((resolve) => { releaseRoster = resolve })
    const list = vi.spyOn(client.session.rpc.tasks, 'list').mockImplementationOnce(async () => {
      await rosterBarrier
      return { tasks: client.session.backgroundTasks }
    })
    const reports: boolean[] = []
    service.on('event', (event) => {
      if (event.type === 'session.tasks.updated' && event.hasRunningBackgroundAgent !== undefined) {
        reports.push(event.hasRunningBackgroundAgent)
      }
    })
    try {
      await service.start()
      expect(client.resumedSessionIds).toContain(client.session.sessionId)
      expect(client.session.sentPrompts).toEqual([])
      expect(service.store.get(client.session.sessionId)?.queuedCount).toBe(1)
      await vi.waitFor(() => expect(list).toHaveBeenCalledOnce())
      releaseRoster()
      if (hasAgent) {
        await vi.waitFor(() => expect(reports).toContain(true))
        expect(client.session.sentPrompts).toEqual([])
        expect(service.store.get(client.session.sessionId)?.queuedCount).toBe(1)
        review.status = 'completed'
        client.session.emit({
          type: 'session.background_tasks_changed', id: 'reattached-review-completed', parentId: null,
          timestamp: '2026-07-25T01:01:00.000Z', data: {},
        } as SessionEvent)
      }
      await vi.waitFor(() => expect(client.session.sentPrompts).toEqual(['Resume after restart']))
      expect(service.store.get(client.session.sessionId)?.queuedCount ?? 0).toBe(0)
    } finally {
      releaseRoster()
      client.session.resolvePrompt()
      await service.stop()
    }
  })

  it.each([false, true])('starts with the queue intact and drains after SDK reattachment exceeds the dispatch deadline (slash command=%s)', async (command) => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const stateDirectory = path.join(directory, 'state')
    const client = new FakeCopilotClient()
    const id = client.session.sessionId
    const store = new SessionStore(stateDirectory)
    const prompt = {
      id: 'persisted-queue', content: command ? '/plan' : 'Keep this queued',
      createdAt: '2026-07-25T01:00:01.000Z', ...(command ? { command: true } : {}),
    }
    await store.initialize()
    await store.create({
      id, cwd: directory, title: 'Queued SDK session', updatedAt: prompt.createdAt,
      status: 'idle', isOpen: true, queuedCount: 1, queuedPrompts: [prompt], messages: [],
    }, { managedOpen: true })
    const service = new AgentService(new SessionStore(stateDirectory), client, async () => [], async () => undefined)
    let attach!: (owner: DeferredSession) => void
    const attachment = new Promise<DeferredSession>((resolve) => { attach = resolve })
    const resume = vi.spyOn(client, 'resumeSession').mockReturnValueOnce(attachment)
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] })
    let started = false
    const startup = service.start().then(() => { started = true })
    try {
      await vi.waitFor(() => expect(resume).toHaveBeenCalledOnce())
      await vi.advanceTimersByTimeAsync(20_000)
      await vi.waitFor(() => expect(started).toBe(true))
      expect(service.store.get(id)?.queuedPrompts).toEqual([prompt])
      expect(service.store.get(id)?.queuedDispatch).toBeUndefined()
      expect(client.session.sentPrompts).toEqual([])

      attach(client.session)
      await vi.waitFor(() => expect(client.session.sentPrompts).toEqual([
        command ? 'Create the requested plan' : prompt.content,
      ]), { timeout: 2_000 })
      expect(client.session.invokedCommands).toEqual(command ? ['plan'] : [])
      expect(service.store.get(id)?.queuedCount).toBe(0)
    } finally {
      attach(client.session)
      await startup
      client.session.resolvePrompt()
      vi.useRealTimers()
      await service.stop()
    }
  })

  it('does not retry a refused queued prompt after an on-time SDK reattach without tasks', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const stateDirectory = path.join(directory, 'state')
    const client = new FakeCopilotClient()
    const id = client.session.sessionId
    Reflect.deleteProperty(client.session.rpc, 'tasks')
    const send = vi.spyOn(client.session, 'send').mockRejectedValueOnce(
      Object.assign(new Error('SDK refused the prompt'), { uncertainDelivery: false }),
    )
    const store = new SessionStore(stateDirectory)
    const prompt = { id: 'persisted-queue', content: 'Keep this queued', createdAt: '2026-07-25T01:00:01.000Z' }
    await store.initialize()
    await store.create({
      id, cwd: directory, title: 'Queued SDK session', updatedAt: prompt.createdAt,
      status: 'idle', isOpen: true, queuedCount: 1, queuedPrompts: [prompt], messages: [],
    }, { managedOpen: true })
    const service = new AgentService(new SessionStore(stateDirectory), client, async () => [], async () => undefined)
    try {
      await service.start()
      await vi.waitFor(() => expect(service['sdkQueueWakeups'].has(id)).toBe(false))
      expect(send).toHaveBeenCalledOnce()
      expect(service.store.get(id)?.queuedPrompts).toEqual([prompt])
    } finally {
      client.session.resolvePrompt()
      await service.stop()
    }
  })

  it('creates terminal-backed sessions without starting an SDK session', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    client.models = [configurableModel()]
    const terminal = {
      create: vi.fn(async () => ({
        sessionName: '0',
        windowId: '@10',
      })),
      has: vi.fn(async () => true),
      send: vi.fn(async () => true),
      cancel: vi.fn(async () => true),
      rename: vi.fn(async () => true),
      configure: vi.fn(async () => true),
      restart: vi.fn(async () => true),
      reset: vi.fn(
        async (
          _sessionId: string,
          _replacementId: string,
          _cwd: string,
          _runtime: unknown,
          clearState: () => Promise<void>,
        ) => {
          await clearState()
          return true
        },
      ),
    }
    let activeSessionId = ''
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () =>
        activeSessionId
          ? [
              {
                id: activeSessionId,
                cwd: directory,
                title: 'Active Copilot session',
                updatedAt: new Date().toISOString(),
              },
            ]
          : [],
      async () => undefined,
      async () => [],
      // A log, even an empty one: without it a conversation can't relaunch.
      async () => 'v1',
      terminal,
    )
    await service.start()

    const created = await service.createSession(directory, true)
    activeSessionId = created.id
    client.nextSessionList = Promise.resolve([
      {
        sessionId: created.id,
        startTime: new Date(),
        modifiedTime: new Date(),
        summary: 'Automatic project name',
        isRemote: false,
        context: { workingDirectory: directory },
      },
    ])
    await service.refreshDiscovery()
    expect(terminal.rename).toHaveBeenCalledWith(
      created.id,
      'Automatic project name',
    )

    expect(terminal.create).toHaveBeenCalledWith(
      created.id,
      directory,
      path.basename(directory),
      true,
    )
    expect(client.createdConfigs).toEqual([])
    expect(service.listSessions()).toEqual([
      expect.objectContaining({ id: created.id, isOpen: true }),
    ])
    const modelSession = await service.createSession(
      directory,
      true,
      true,
      'copilot',
      'fixture-configurable',
      'high',
      'long_context',
    )
    expect(terminal.create).toHaveBeenLastCalledWith(
      modelSession.id,
      directory,
      path.basename(directory),
      true,
      {
        model: 'fixture-configurable',
        reasoningEffort: 'high',
        contextTier: 'long_context',
        contextTokenLimit: 100_000,
        contextEstimated: true,
      },
    )
    expect(modelSession.runtime).toMatchObject({
      model: 'fixture-configurable',
      reasoningEffort: 'high',
      contextTier: 'long_context',
    })
    const guarded = await service.createSession(directory, true, false)
    expect(terminal.create).toHaveBeenCalledWith(
      guarded.id,
      directory,
      path.basename(directory),
      false,
    )
    const planned = await service.createSession(
      directory, true, true, 'copilot', undefined, undefined, undefined, 'plan',
    )
    expect(terminal.create).toHaveBeenLastCalledWith(
      planned.id,
      directory,
      path.basename(directory),
      true,
      { mode: 'plan' },
    )
    expect(planned.runtime?.mode).toBe('plan')
    const renamed = await service.renameSession(created.id, 'Renamed terminal')
    expect(renamed.title).toBe('Renamed terminal')
    expect(terminal.rename).toHaveBeenCalledWith(
      created.id,
      'Renamed terminal',
    )
    const configured = await service.configureRuntime(created.id, {
      model: 'fixture-configurable',
      reasoningEffort: 'high',
      contextTier: 'long_context',
      mode: 'autopilot',
    })
    expect(terminal.configure).toHaveBeenCalledWith(created.id, directory, {
      model: 'fixture-configurable',
      reasoningEffort: 'high',
      contextTier: 'long_context',
      mode: 'autopilot',
    }, undefined)
    expect(configured.runtime).toMatchObject({
      model: 'fixture-configurable',
      reasoningEffort: 'high',
      contextTier: 'long_context',
      contextTokenLimit: 100_000,
      mode: 'autopilot',
    })
    await service.store.addMessage(created.id, {
      id: 'terminal-history',
      role: 'user',
      content: 'Clear terminal history',
      createdAt: new Date().toISOString(),
    })
    // A `/model` typed in the terminal moved the session on from what the
    // command line was started with: a restart, and the rollback of a failed
    // change, start what the session runs now.
    await service.store.update(created.id, (session) => {
      session.runtime = { ...session.runtime, model: 'fixture-switched', reasoningEffort: 'medium', contextTier: 'default' }
    })
    const switched = { model: 'fixture-switched', reasoningEffort: 'medium', contextTier: 'default', mode: 'autopilot' }
    const restarted = await service.restartSession(created.id)
    expect(terminal.restart).toHaveBeenCalledWith(created.id, directory, switched)
    expect(restarted.messages).toEqual([
      expect.objectContaining({ content: 'Clear terminal history' }),
    ])
    await service.configureRuntime(created.id, {
      model: 'fixture-configurable',
      reasoningEffort: 'high',
      contextTier: 'long_context',
      mode: 'autopilot',
    })
    expect(terminal.configure).toHaveBeenLastCalledWith(created.id, directory, {
      model: 'fixture-configurable',
      reasoningEffort: 'high',
      contextTier: 'long_context',
      mode: 'autopilot',
    }, switched)
    const cleared = await service.clearConversation(created.id)
    expect(terminal.reset).toHaveBeenCalledWith(
      created.id,
      cleared.id,
      directory,
      {
        model: 'fixture-configurable',
        reasoningEffort: 'high',
        contextTier: 'long_context',
        mode: 'autopilot',
      },
      expect.any(Function),
    )
    expect(cleared.id).not.toBe(created.id)
    expect(cleared.messages).toEqual([])
    expect(client.deletedSessionIds).toContain(created.id)
    await service.stop()
  })

  // A `/model` that has just finished may not be taken in yet; a relaunch
  // reads the log first, so it starts what the session runs now.
  async function switchedTerminal(terminal: Record<string, unknown>) {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const plain = configurableModel()
    client.models = [configurableModel(), {
      ...plain,
      id: 'fixture-plain',
      name: 'Plain Model',
      capabilities: { ...plain.capabilities, supports: { ...plain.capabilities.supports, reasoningEffort: false } },
      supportedReasoningEfforts: undefined,
      defaultReasoningEffort: undefined,
    }]
    const events = [{
      type: 'session.start', id: 'start', parentId: null, timestamp: '2026-07-22T00:00:00.000Z',
      data: { sessionId: 'switched', selectedModel: 'fixture-configurable', reasoningEffort: 'high', contextTier: 'default', context: { cwd: directory } },
    }] as unknown as SessionEvent[]
    let version = 'v1'
    let unreadable = 0
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [{ id: 'switched', cwd: directory, title: 'switched', updatedAt: new Date().toISOString() }],
      async () => undefined,
      async () => {
        if (unreadable > 0) {
          unreadable -= 1
          throw new Error('The log is unreadable')
        }
        return events
      },
      async () => version,
      { has: vi.fn(async () => true), send: vi.fn(async () => true), cancel: vi.fn(async () => true), ...terminal },
    )
    await service.start()
    await service.refreshTranscripts()
    expect(service.getSession('switched')?.runtime?.model).toBe('fixture-configurable')
    // Logged, not taken in: the relaunch reads it without a sync.
    const log = (event: Record<string, unknown>) => {
      events.push(event as unknown as SessionEvent)
      version = `v${events.length}`
    }
    log({
      type: 'session.model_change', id: 'model', parentId: 'start', timestamp: '2026-07-22T00:00:01.000Z',
      data: { previousModel: 'fixture-configurable', newModel: 'fixture-switched', reasoningEffort: 'medium', contextTier: 'long_context' },
    })
    const failReads = (times = Infinity) => {
      unreadable = times
      version = 'unreadable'
    }
    // The file changes without a new event, or goes.
    const touch = () => { version = `${version}+` }
    const vanish = () => { version = undefined as unknown as string }
    return { service, directory, log, failReads, touch, vanish }
  }

  it('restarts on a model change logged since the last sync', async () => {
    const terminal = { restart: vi.fn(async () => true) }
    const { service, directory, log } = await switchedTerminal(terminal)

    await service.restartSession('switched')

    expect(terminal.restart).toHaveBeenCalledWith('switched', directory, expect.objectContaining({
      model: 'fixture-switched', reasoningEffort: 'medium', contextTier: 'long_context',
    }))
    // No mode was logged: the command line's own stays.
    expect(terminal.restart.mock.calls[0]).not.toHaveProperty('2.mode')

    // Another model without an effort: the command line's effort flag goes.
    log({
      type: 'session.model_change', id: 'plain', parentId: 'model', timestamp: '2026-07-22T00:00:02.000Z',
      data: { previousModel: 'fixture-switched', newModel: 'fixture-plain', reasoningEffort: null, contextTier: 'default' },
    })
    await service.restartSession('switched')
    expect(terminal.restart).toHaveBeenLastCalledWith('switched', directory, {
      model: 'fixture-plain', reasoningEffort: null, contextTier: 'default',
    })
    await service.stop()
  })

  // A /model taken in before the catalog was there gets its tier once the
  // catalog loads; only the runtime is refreshed, not the transcript.
  async function lateCatalog() {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    client.models = [configurableModel(), { ...configurableModel(), id: 'fixture-long', name: 'Long Model' }]
    client.listModelsError = new Error('The catalog is unavailable')
    const events = [{
      type: 'session.start', id: 'start', parentId: null, timestamp: '2026-07-22T00:00:00.000Z',
      data: { sessionId: 'late', selectedModel: 'fixture-configurable', reasoningEffort: 'high', contextTier: 'default', context: { cwd: directory } },
    }, {
      type: 'user.message', id: 'ask', parentId: 'start', timestamp: '2026-07-22T00:00:00.100Z', data: { content: 'Hello' },
    }, {
      type: 'assistant.turn_start', id: 'turn', parentId: 'ask', timestamp: '2026-07-22T00:00:00.200Z', data: { turnId: '0' },
    }, {
      type: 'assistant.message', id: 'answer', parentId: 'turn', timestamp: '2026-07-22T00:00:00.300Z', data: { messageId: 'answer', content: 'Hi' },
    }, {
      type: 'assistant.turn_end', id: 'end', parentId: 'answer', timestamp: '2026-07-22T00:00:00.400Z', data: { turnId: '0' },
    }, {
      type: 'session.model_change', id: 'model', parentId: 'end', timestamp: '2026-07-22T00:00:01.000Z',
      data: { previousModel: 'fixture-configurable', newModel: 'fixture-long', reasoningEffort: null, contextTier: null, source: 'model_command' },
    }] as unknown as SessionEvent[]
    const terminal = { restart: vi.fn(async () => true) }
    const reads = { fail: false }
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [{ id: 'late', cwd: directory, title: 'late', updatedAt: new Date().toISOString() }],
      async () => undefined,
      async () => {
        if (reads.fail) throw new Error('The log could not be read')
        return events
      },
      async () => 'v1',
      { has: vi.fn(async () => true), send: vi.fn(async () => true), cancel: vi.fn(async () => true), ...terminal },
    )
    await service.start()
    await service.refreshTranscripts()
    expect(service.getSession('late')).toMatchObject({
      status: 'idle', runtime: { model: 'fixture-long', contextTier: 'default' },
    })
    const loadCatalog = async () => {
      client.listModelsError = undefined
      await service.providerRuntimeOptions('copilot')
    }
    return { service, directory, terminal, loadCatalog, reads }
  }

  it('restarts with the tier /model gives when the catalog loads after the log was taken in', async () => {
    const { service, directory, terminal, loadCatalog } = await lateCatalog()

    await loadCatalog()
    await service.restartSession('late')

    expect(terminal.restart).toHaveBeenCalledWith('late', directory, expect.objectContaining({
      model: 'fixture-long', contextTier: 'long_context',
    }))
    await service.stop()
  })

  it('gives the late catalog\'s tier to a restart while a live reply holds the transcript', async () => {
    const { service, directory, terminal, loadCatalog } = await lateCatalog()
    ;(service as unknown as { liveTranscriptWatermarks: Map<string, string> })
      .liveTranscriptWatermarks.set('late', '2026-07-23T00:00:00.000Z')

    await loadCatalog()
    await service.restartSession('late')

    expect(terminal.restart).toHaveBeenCalledWith('late', directory, expect.objectContaining({
      model: 'fixture-long', contextTier: 'long_context',
    }))
    await service.stop()
  })

  it('refuses a restart when the late catalog\'s runtime refresh can\'t read the log', async () => {
    const { service, terminal, loadCatalog, reads } = await lateCatalog()

    await loadCatalog()
    reads.fail = true

    await expect(service.restartSession('late')).rejects.toMatchObject({
      statusCode: 503, reasonCode: 'terminal-log-unavailable',
    })
    expect(terminal.restart).not.toHaveBeenCalled()
    await service.stop()
  })

  it('keeps a renamed session in its place when the late catalog refreshes its tier', async () => {
    const { service, loadCatalog } = await lateCatalog()
    const renamed = await service.renameSession('late', 'Renamed')

    await loadCatalog()
    await service.refreshTranscripts()

    const session = service.getSession('late')
    expect(session?.runtime?.contextTier).toBe('long_context')
    expect(session?.updatedAt).toBe(renamed.updatedAt)
    expect(session?.title).toBe('Renamed')
    await service.stop()
  })

  it('refuses to restart over a turn logged since the last sync', async () => {
    const terminal = { restart: vi.fn(async () => true) }
    const { service, log } = await switchedTerminal(terminal)
    log({ type: 'assistant.turn_start', id: 'turn', parentId: 'model', timestamp: '2026-07-22T00:00:02.000Z', data: {} })

    await expect(service.restartSession('switched')).rejects.toThrow('Session can only restart while idle')
    expect(terminal.restart).not.toHaveBeenCalled()
  })

  // Copilot's log after a relaunch still holds what it said before; the
  // settings the hub relaunched with stand over it.
  it('keeps configured settings over the log’s older events', async () => {
    const terminal = { configure: vi.fn(async () => true) }
    const { service, log } = await switchedTerminal(terminal)
    await service.refreshTranscripts()
    await service.configureRuntime('switched', { model: 'fixture-configurable', reasoningEffort: 'high', contextTier: 'default' })
    log({ type: 'session.mode_changed', id: 'mode', parentId: 'model', timestamp: new Date().toISOString(), data: { newMode: 'interactive' } })

    await service.refreshTranscripts()

    expect(service.getSession('switched')?.runtime).toMatchObject({
      model: 'fixture-configurable', reasoningEffort: 'high', contextTier: 'default', configuredAt: expect.any(String),
    })
    await service.stop()
  })

  // The dialog's Apply names the model it knew; a /model in the unread log
  // would be undone by it.
  it('refuses a settings change over a model change logged since the last sync, then applies on the new model', async () => {
    const terminal = { configure: vi.fn(async () => true) }
    const { service, directory, log } = await switchedTerminal(terminal)
    await service.refreshTranscripts()
    log({
      type: 'session.model_change', id: 'back', parentId: 'model', timestamp: '2026-07-22T00:00:02.000Z',
      data: { previousModel: 'fixture-switched', newModel: 'fixture-configurable', reasoningEffort: 'medium', contextTier: 'default', source: 'model_command' },
    })

    // An effort-only change on the model the dialog knew.
    await expect(service.configureRuntime('switched', { model: 'fixture-switched', reasoningEffort: 'high', contextTier: 'long_context' }))
      .rejects.toMatchObject({
        statusCode: 409, reasonCode: 'terminal-log-changed',
        message: 'The session had new activity meanwhile, so nothing was changed. Try again.',
      })
    expect(terminal.configure).not.toHaveBeenCalled()
    expect(service.getSession('switched')?.runtime?.model).toBe('fixture-configurable')

    await service.configureRuntime('switched', { model: 'fixture-configurable', reasoningEffort: 'high', contextTier: 'default' })
    expect(terminal.configure).toHaveBeenCalledWith('switched', directory, expect.objectContaining({
      model: 'fixture-configurable', reasoningEffort: 'high',
    }), expect.objectContaining({
      model: 'fixture-configurable', reasoningEffort: 'medium', contextTier: 'default',
    }))
    await service.stop()
  })

  it('clears onto a model change logged since the last sync', async () => {
    const terminal = { reset: vi.fn(async () => false) }
    const { service, directory } = await switchedTerminal(terminal)

    await service.clearConversation('switched').catch(() => undefined)

    expect(terminal.reset).toHaveBeenCalledWith('switched', expect.any(String), directory, expect.objectContaining({
      model: 'fixture-switched', reasoningEffort: 'medium', contextTier: 'long_context',
    }), expect.anything())
    await service.stop()
  })

  it('refuses to clear when a message is queued while Clear takes in the log', async () => {
    const terminal = { reset: vi.fn(async () => true) }
    const { service } = await switchedTerminal(terminal)
    const internals = service as unknown as { syncSessionTranscript: (id: string) => Promise<void> }
    const synced = internals.syncSessionTranscript.bind(service)
    vi.spyOn(internals, 'syncSessionTranscript').mockImplementation(async (id) => {
      await synced(id)
      await service.store.update('switched', (session) => {
        session.queuedPrompts = [{ id: 'late', content: 'Run the tests', createdAt: new Date().toISOString() }]
        session.queuedCount = 1
      })
    })

    await expect(service.clearConversation('switched')).rejects.toMatchObject({
      statusCode: 409, message: expect.stringContaining('A message was queued meanwhile'),
    })
    expect(terminal.reset).not.toHaveBeenCalled()
    await service.stop()
  })

  // The catalog refresh comes first: what the log says after it decides.
  it('refuses a settings change over a turn logged while the models refresh', async () => {
    const terminal = { configure: vi.fn(async () => true) }
    const { service, log } = await switchedTerminal(terminal)
    const internals = service as unknown as { refreshRuntimeModels: () => Promise<void> }
    const refresh = internals.refreshRuntimeModels.bind(service)
    vi.spyOn(internals, 'refreshRuntimeModels').mockImplementation(async () => {
      await refresh()
      log({ type: 'assistant.turn_start', id: 'turn', parentId: 'model', timestamp: '2026-07-22T00:00:02.000Z', data: {} })
    })

    await expect(service.configureRuntime('switched', { model: 'fixture-configurable', reasoningEffort: 'high', contextTier: 'default' }))
      .rejects.toThrow('Runtime settings can only change while the session is idle')
    expect(terminal.configure).not.toHaveBeenCalled()
    await service.stop()
  })

  // usage_info never reaches a terminal's log: an SDK count from before it
  // became one doesn't stand over what its log says now.
  it('estimates a session that became a terminal over its last exact count', async () => {
    const { service, log } = await switchedTerminal({})
    log({
      type: 'session.model_change', id: 'back', parentId: 'model', timestamp: '2026-07-22T00:00:02.000Z',
      data: { previousModel: 'fixture-switched', newModel: 'fixture-configurable', reasoningEffort: 'high', contextTier: 'default' },
    })
    await service.refreshTranscripts()
    await service.store.update('switched', (session) => {
      session.runtime = { ...session.runtime, contextTokens: 1, contextTokenLimit: 5, contextEstimated: false }
    })
    log({
      type: 'user.message', id: 'long', parentId: 'back', timestamp: '2026-07-22T00:00:03.000Z',
      data: { content: 'word '.repeat(2_000) },
    })

    await service.refreshTranscripts()

    const runtime = service.getSession('switched')?.runtime
    // The catalog's standard window for the model.
    expect(runtime).toMatchObject({ contextTokenLimit: 50_000, contextEstimated: true })
    expect(runtime?.contextTokens).toBeGreaterThan(1)
    await service.stop()
  })

  // Not reading the log would act blind on a turn it may hold.
  it.each([
    ['Restart', (service: AgentService) => service.restartSession('switched'), 'restart'],
    ['Clear', (service: AgentService) => service.clearConversation('switched'), 'reset'],
    ['a settings change', (service: AgentService) => service.configureRuntime('switched', { model: 'fixture-configurable', reasoningEffort: 'high', contextTier: 'default' }), 'configure'],
  ] as const)('%s refuses when the log can’t be read, and the queue goes on', async (_, act, relaunch) => {
    const terminal = { restart: vi.fn(async () => true), reset: vi.fn(async () => true), configure: vi.fn(async () => true) }
    const { service, failReads } = await switchedTerminal(terminal)
    await service.store.update('switched', (session) => {
      session.queuedPrompts = [{ id: 'waiting', content: 'Run the tests', createdAt: new Date().toISOString() }]
      session.queuedCount = 1
    })
    const wake = vi.spyOn(service as unknown as { wakeTerminalQueue: (id: string) => void }, 'wakeTerminalQueue')
    failReads()

    await expect(act(service)).rejects.toMatchObject({
      statusCode: 503, reasonCode: 'terminal-log-unavailable',
      message: 'The session log could not be read, so nothing was changed. Try again.',
    })
    expect(terminal[relaunch]).not.toHaveBeenCalled()
    expect(wake).toHaveBeenCalledWith('switched')
    await service.stop()
  })

  // What was taken in is what the relaunch acts on: a log that changed
  // after it, unseen, may hold a turn.
  it.each([
    ['Restart', (service: AgentService) => service.restartSession('switched'), 'restart'],
    ['Clear', (service: AgentService) => service.clearConversation('switched'), 'reset'],
    ['a settings change', (service: AgentService) => service.configureRuntime('switched', { model: 'fixture-configurable', reasoningEffort: 'high', contextTier: 'default' }), 'configure'],
  ] as const)('%s refuses when the log changed after it was taken in', async (_, act, relaunch) => {
    const terminal = { restart: vi.fn(async () => true), reset: vi.fn(async () => true), configure: vi.fn(async () => true) }
    const { service, log } = await switchedTerminal(terminal)
    // A sync that returns early, or a turn logged while the lifecycle waits.
    vi.spyOn(service as unknown as { syncSessionTranscript: (id: string) => Promise<void> }, 'syncSessionTranscript')
      .mockImplementation(async () => {
        log({ type: 'assistant.turn_start', id: 'turn', parentId: 'model', timestamp: '2026-07-22T00:00:02.000Z', data: {} })
      })

    await expect(act(service)).rejects.toMatchObject({
      statusCode: 409, reasonCode: 'terminal-log-changed',
      message: 'The session had new activity meanwhile, so nothing was changed. Try again.',
    })
    expect(terminal[relaunch]).not.toHaveBeenCalled()
    await service.stop()
  })

  // A conversation without its log can't show it is idle, also when the hub
  // restarted and never took that log in.
  it.each([
    ['taken in before', false],
    ['never taken in since the hub started', true],
  ] as const)('refuses to restart a conversation whose log is gone (%s)', async (_, hubRestarted) => {
    const terminal = { restart: vi.fn(async () => true) }
    const { service, log, vanish } = await switchedTerminal(terminal)
    log({ type: 'user.message', id: 'ask', parentId: 'model', timestamp: '2026-07-22T00:00:02.000Z', data: { content: 'Run the tests' } })
    log({ type: 'assistant.message', id: 'answer', parentId: 'ask', timestamp: '2026-07-22T00:00:03.000Z', data: { messageId: 'answer', content: 'Done' } })
    await service.refreshTranscripts()
    expect(service.getSession('switched')?.messages.some(({ role }) => role === 'user')).toBe(true)
    vanish()
    if (hubRestarted) {
      (service as unknown as { eventLogVersions: Map<string, string> }).eventLogVersions.delete('switched')
    }
    vi.spyOn(service as unknown as { syncSessionTranscript: (id: string) => Promise<void> }, 'syncSessionTranscript')
      .mockResolvedValue(undefined)

    await expect(service.restartSession('switched')).rejects.toMatchObject({ reasonCode: 'terminal-log-changed' })
    expect(terminal.restart).not.toHaveBeenCalled()
    await service.stop()
  })

  // Only Restart recovers a delivery that never got a log; a failed message
  // doesn't let anything else relaunch a conversation whose log is gone.
  it('lets only Restart past a gone log because a message failed', async () => {
    const terminal = { restart: vi.fn(async () => true), configure: vi.fn(async () => true), reset: vi.fn(async () => true) }
    const { service, log, vanish } = await switchedTerminal(terminal)
    log({ type: 'user.message', id: 'ask', parentId: 'model', timestamp: '2026-07-22T00:00:02.000Z', data: { content: 'Run the tests' } })
    await service.refreshTranscripts()
    await service.store.update('switched', (session) => {
      session.status = 'idle'
      session.failedPrompt = { content: 'Lint it', failedAt: '2026-07-22T00:00:04.000Z' }
    })
    vanish()
    vi.spyOn(service as unknown as { syncSessionTranscript: (id: string) => Promise<void> }, 'syncSessionTranscript')
      .mockResolvedValue(undefined)

    await expect(service.configureRuntime('switched', { model: 'fixture-configurable', reasoningEffort: 'high', contextTier: 'default' }))
      .rejects.toMatchObject({ statusCode: 409, reasonCode: 'terminal-log-changed' })
    expect(terminal.configure).not.toHaveBeenCalled()
    await expect(service.clearConversation('switched'))
      .rejects.toMatchObject({ statusCode: 409, reasonCode: 'terminal-log-changed' })
    expect(terminal.reset).not.toHaveBeenCalled()
    await service.restartSession('switched')
    expect(terminal.restart).toHaveBeenCalled()
    await service.stop()
  })

  // The status is read after the log's version, so a send in between counts.
  it('refuses to restart when a send starts while the log’s version is read', async () => {
    const terminal = { restart: vi.fn(async () => true) }
    const { service } = await switchedTerminal(terminal)
    await service.refreshTranscripts()
    const internals = service as unknown as {
      syncSessionTranscript: (id: string) => Promise<void>
      sessionEventVersion: (id: string) => Promise<string | undefined>
    }
    vi.spyOn(internals, 'syncSessionTranscript').mockResolvedValue(undefined)
    const version = internals.sessionEventVersion
    vi.spyOn(internals, 'sessionEventVersion').mockImplementation(async (id) => {
      await service.store.updateStatus('switched', 'running')
      return version(id)
    })

    await expect(service.restartSession('switched')).rejects.toMatchObject({ reasonCode: 'restart.not-idle' })
    expect(terminal.restart).not.toHaveBeenCalled()
    await service.stop()
  })

  // The dialog says which model its settings were based on: the hub may have
  // taken in a /model the dialog never saw.
  it('refuses settings based on a model the session has left, and keeps the base to itself', async () => {
    const terminal = { configure: vi.fn(async () => true) }
    const { service } = await switchedTerminal(terminal)
    await service.refreshTranscripts()
    expect(service.getSession('switched')?.runtime?.model).toBe('fixture-switched')

    await expect(service.configureRuntime('switched', {
      model: 'fixture-configurable', reasoningEffort: 'medium', contextTier: 'default', baseModel: 'fixture-configurable',
    })).rejects.toMatchObject({ statusCode: 409, reasonCode: 'terminal-log-changed' })
    expect(terminal.configure).not.toHaveBeenCalled()
    expect(service.getSession('switched')?.runtime?.model).toBe('fixture-switched')

    await service.configureRuntime('switched', {
      model: 'fixture-configurable', reasoningEffort: 'medium', contextTier: 'default', baseModel: 'fixture-switched',
    })
    expect(terminal.configure).toHaveBeenCalledOnce()
    expect(terminal.configure.mock.calls[0]).not.toHaveProperty('2.baseModel')
    expect(service.getSession('switched')?.runtime).not.toHaveProperty('baseModel')
    await service.stop()
  })

  it('refuses a settings change when a /model is taken in during the catalog refresh', async () => {
    const terminal = { configure: vi.fn(async () => true) }
    const { service } = await switchedTerminal(terminal)
    const internals = service as unknown as { refreshRuntimeModels: () => Promise<void> }
    const refresh = internals.refreshRuntimeModels.bind(service)
    vi.spyOn(internals, 'refreshRuntimeModels').mockImplementation(async () => {
      await refresh()
      await service.refreshTranscripts()
    })

    await expect(service.configureRuntime('switched', { model: 'fixture-configurable', reasoningEffort: 'high', contextTier: 'default' }))
      .rejects.toMatchObject({ statusCode: 409, reasonCode: 'terminal-log-changed' })
    expect(terminal.configure).not.toHaveBeenCalled()
    await service.stop()
  })

  it('refuses with the log-unavailable answer when the log’s version can’t be read', async () => {
    const terminal = { restart: vi.fn(async () => true) }
    const { service } = await switchedTerminal(terminal)
    await service.refreshTranscripts()
    const internals = service as unknown as {
      syncSessionTranscript: (id: string) => Promise<void>
      sessionEventVersion: (id: string) => Promise<string | undefined>
    }
    vi.spyOn(internals, 'syncSessionTranscript').mockResolvedValue(undefined)
    vi.spyOn(internals, 'sessionEventVersion').mockRejectedValue(new Error('EACCES'))

    await expect(service.restartSession('switched')).rejects.toMatchObject({
      statusCode: 503, reasonCode: 'terminal-log-unavailable',
    })
    expect(terminal.restart).not.toHaveBeenCalled()
    await service.stop()
  })

  it('keeps a message queued while Clear waits for the lifecycle, and clears nothing', async () => {
    const terminal = { reset: vi.fn(async () => true) }
    const { service } = await switchedTerminal(terminal)
    await service.refreshTranscripts()
    const internals = service as unknown as {
      serializeLifecycle: <T>(id: string, operation: () => Promise<T>) => Promise<T>
    }
    const serialize = internals.serializeLifecycle.bind(service)
    vi.spyOn(internals, 'serializeLifecycle').mockImplementation(async (id, operation) => {
      await service.store.update('switched', (session) => {
        session.queuedPrompts = [{ id: 'late', content: 'Run the tests', createdAt: new Date().toISOString() }]
        session.queuedCount = 1
      })
      return serialize(id, operation)
    })

    await expect(service.clearConversation('switched')).rejects.toMatchObject({
      statusCode: 409, message: 'A message was queued meanwhile; nothing was cleared',
    })
    expect(terminal.reset).not.toHaveBeenCalled()
    expect(service.getSession('switched')?.queuedPrompts?.map(({ id }) => id)).toEqual(['late'])
    await service.stop()
  })

  it('restarts after a log change that adds no event', async () => {
    const terminal = { restart: vi.fn(async () => true) }
    const { service, touch } = await switchedTerminal(terminal)
    await service.refreshTranscripts()
    touch()

    await service.restartSession('switched')

    expect(terminal.restart).toHaveBeenCalled()
    await service.stop()
  })

  it('refuses a settings change while a queued message is being handed over', async () => {
    const terminal = { configure: vi.fn(async () => true) }
    const { service } = await switchedTerminal(terminal)
    ;(service as unknown as { dispatchingSessions: Map<string, number> }).dispatchingSessions.set('switched', 1)

    await expect(service.configureRuntime('switched', { model: 'fixture-configurable', reasoningEffort: 'high', contextTier: 'default' }))
      .rejects.toThrow('Runtime settings can only change while the session is idle')
    expect(terminal.configure).not.toHaveBeenCalled()
    await service.stop()
  })

  it('recovers over a log that changed after it was taken in', async () => {
    const terminal = { reset: vi.fn(async () => true) }
    const { service, log } = await switchedTerminal(terminal)
    await service.refreshTranscripts()
    vi.spyOn(service as unknown as { syncSessionTranscript: (id: string) => Promise<void> }, 'syncSessionTranscript')
      .mockImplementation(async () => {
        log({ type: 'session.info', id: 'info', parentId: 'model', timestamp: '2026-07-22T00:00:02.000Z', data: { message: 'note' } })
      })

    await service.recoverConversation('switched', 'manual').catch(() => undefined)

    expect(terminal.reset).toHaveBeenCalled()
    await service.stop()
  })

  // Without an estimate there is no size, rather than the SDK's old count.
  it('drops an exact count from before the session became a terminal when the log gives no estimate', async () => {
    const { service, touch } = await switchedTerminal({})
    await service.refreshTranscripts()
    await service.store.update('switched', (session) => {
      session.runtime = { ...session.runtime, contextTokens: 700, contextTokenLimit: 5, contextEstimated: false }
    })
    ;(service as unknown as { eventLogFingerprints: Map<string, string> }).eventLogFingerprints.delete('switched')
    touch()

    await service.refreshTranscripts()

    expect(service.getSession('switched')?.runtime).toMatchObject({ contextTokens: undefined, contextEstimated: true })
    await service.stop()
  })

  // Recover exists for a session in trouble; the hold's read doesn't stop it.
  it('recovers when the hold can’t read the log', async () => {
    const terminal = { reset: vi.fn(async () => true) }
    const { service, failReads } = await switchedTerminal(terminal)
    failReads(1)

    await service.recoverConversation('switched', 'manual').catch(() => undefined)

    expect(terminal.reset).toHaveBeenCalled()
    await service.stop()
  })

  it('doesn’t wake the terminal queue of a session that stopped being a terminal during a restart', async () => {
    const terminal = { restart: vi.fn(async () => true) }
    const { service } = await switchedTerminal(terminal)
    const internals = service as unknown as { externalSessionIds: Set<string>; wakeTerminalQueue: (id: string) => void }
    await service.store.update('switched', (session) => {
      session.queuedPrompts = [{ id: 'waiting', content: 'Run the tests', createdAt: new Date().toISOString() }]
      session.queuedCount = 1
    })
    terminal.restart.mockImplementation(async () => {
      internals.externalSessionIds.delete('switched')
      return true
    })
    const wake = vi.spyOn(internals, 'wakeTerminalQueue')

    await service.restartSession('switched').catch(() => undefined)

    expect(wake).not.toHaveBeenCalledWith('switched')
    await service.stop()
  })

  it('configures a terminal session that has no log yet', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    client.models = [configurableModel()]
    const terminal = { has: vi.fn(async () => true), send: vi.fn(async () => true), cancel: vi.fn(async () => true), configure: vi.fn(async () => true) }
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [{ id: 'fresh', cwd: directory, title: 'fresh', updatedAt: new Date().toISOString() }],
      async () => undefined,
      async () => [],
      async () => undefined,
      terminal,
    )
    await service.start()
    await service.refreshTranscripts()

    await service.configureRuntime('fresh', { model: 'fixture-configurable', reasoningEffort: 'high', contextTier: 'default' })

    expect(terminal.configure).toHaveBeenCalled()
    await service.stop()
  })

  it('takes recovery ownership of a discovered terminal the app relaunches', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    client.models = [configurableModel()]
    const terminal = {
      has: vi.fn(async () => true),
      send: vi.fn(async () => true),
      cancel: vi.fn(async () => true),
      configure: vi.fn(async () => true),
      restart: vi.fn(async () => true),
      reset: vi.fn(
        async (
          _sessionId: string,
          _replacementId: string,
          _cwd: string,
          _runtime: unknown,
          clearState: () => Promise<void>,
        ) => {
          await clearState()
          return true
        },
      ),
    }
    const ids = ['observed', 'configured', 'restarted', 'cleared']
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => ids.map((id) => ({
        id,
        cwd: directory,
        title: id,
        updatedAt: new Date().toISOString(),
      })),
      async () => undefined,
      async () => [],
      async () => undefined,
      terminal,
    )
    await service.start()
    for (const id of ids) expect(service.store.isManagedOpen(id)).toBe(false)

    await service.configureRuntime('configured', {
      model: 'fixture-configurable',
      reasoningEffort: 'high',
      contextTier: 'long_context',
    })
    await service.restartSession('restarted')
    const cleared = await service.clearConversation('cleared')

    expect(terminal.configure).toHaveBeenCalledOnce()
    expect(terminal.restart).toHaveBeenCalledOnce()
    expect(terminal.reset).toHaveBeenCalledOnce()
    expect(service.store.isManagedOpen('observed')).toBe(false)
    for (const id of ['configured', 'restarted', cleared.id]) {
      expect(service.store.shouldRecoverTerminalSession(id)).toBe(true)
    }
    await service.stop()
  })

  it('does not take recovery ownership when clearing an observed terminal that already exited', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const terminal = {
      has: vi.fn(async () => false),
      send: vi.fn(async () => true),
      cancel: vi.fn(async () => true),
      reset: vi.fn(async () => true),
    }
    let active = [{
      id: 'exited',
      cwd: directory,
      title: 'exited',
      updatedAt: new Date().toISOString(),
    }]
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => active,
      async () => undefined,
      async () => [],
      async () => undefined,
      terminal,
    )
    await service.start()
    expect(service.store.backend('exited')).toBe('terminal')
    active = []
    await service.refreshDiscovery()

    const cleared = await service.clearConversation('exited')

    expect(terminal.reset).not.toHaveBeenCalled()
    expect(service.store.isManagedOpen(cleared.id)).toBe(false)
    expect(service.store.shouldRecoverTerminalSession(cleared.id)).toBe(false)
    await service.stop()
  })

  it.each([
    ['unset', undefined, false],
    ['false', false, false],
    ['true', true, true],
  ] as const)(
    'preserves %s SDK tool permissions when moving to tmux and recovering it',
    async (_name, storedPermission, effectivePermission) => {
      const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
      directories.push(directory)
      const client = new FakeCopilotClient()
      const stateDirectory = path.join(directory, 'state')
      const store = new SessionStore(stateDirectory)
      let activeStore = store
      let terminalActive = false
      const terminal = {
        create: vi.fn(async (id: string) => {
          expect(activeStore.get(id)?.runtime?.allowAllPermissions).toBe(effectivePermission)
          terminalActive = true
          return { sessionName: 'agentic-remote', windowId: '@30' }
        }),
        has: vi.fn(async () => terminalActive),
        send: vi.fn(async () => true),
        cancel: vi.fn(async () => true),
      }
      const service = new AgentService(
        store,
        client,
        async () => [],
        async () => undefined,
        async () => [],
        async () => undefined,
        terminal,
      )
      await service.start()
      const created = await service.createSession(
        directory,
        false,
        storedPermission ?? false,
      )
      if (storedPermission === undefined) {
        await store.update(created.id, (session) => {
          if (session.runtime) delete session.runtime.allowAllPermissions
        })
      }

      const migrated = await service.moveToTerminal(created.id)

      expect(terminal.create).toHaveBeenCalledWith(
        created.id,
        directory,
        path.basename(directory),
        effectivePermission,
        expect.objectContaining({ allowAllPermissions: effectivePermission }),
        expect.any(Object),
      )
      expect(client.session.disconnectCount).toBe(1)
      expect(migrated).toMatchObject({
        id: created.id,
        executionMode: 'tmux',
        isOpen: true,
        runtime: { allowAllPermissions: effectivePermission },
      })
      await service.stop()

      terminalActive = false
      terminal.create.mockClear()
      const recoveredStore = new SessionStore(stateDirectory)
      activeStore = recoveredStore
      const recovered = new AgentService(
        recoveredStore,
        new FakeCopilotClient(),
        async () => [],
        async () => undefined,
        async () => [],
        async () => undefined,
        terminal,
      )

      await recovered.start()

      expect(terminal.create).toHaveBeenCalledWith(
        created.id,
        directory,
        path.basename(directory),
        effectivePermission,
        expect.objectContaining({ allowAllPermissions: effectivePermission }),
      )
      expect(recoveredStore.get(created.id)?.runtime?.allowAllPermissions).toBe(effectivePermission)
      await recovered.stop()
    },
  )

  it('keeps an explicit SDK permission update received during the tmux move task check', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const store = new SessionStore(path.join(directory, 'state'))
    const terminal = {
      create: vi.fn(async () => ({ sessionName: 'agentic-remote', windowId: '@30' })),
      has: vi.fn(async () => false),
      send: vi.fn(async () => true),
      cancel: vi.fn(async () => true),
    }
    const service = new AgentService(
      store, client, async () => [], async () => undefined,
      async () => [], async () => undefined, terminal,
    )
    await service.start()
    try {
      const created = await service.createSession(directory, false, false)
      await store.update(created.id, (session) => {
        if (session.runtime) delete session.runtime.allowAllPermissions
      })
      client.session.rpc.tasks.list = async () => {
        await store.update(created.id, (session) => {
          session.runtime = { ...session.runtime, allowAllPermissions: true }
        })
        return { tasks: [] }
      }

      const moved = await service.moveToTerminal(created.id)

      expect(terminal.create).toHaveBeenCalledWith(
        created.id, directory, path.basename(directory), true,
        expect.objectContaining({ allowAllPermissions: true }),
        expect.any(Object),
      )
      expect(moved.runtime?.allowAllPermissions).toBe(true)
      expect(store.get(created.id)?.runtime?.allowAllPermissions).toBe(true)
    } finally {
      await service.stop()
    }
  })

  it('leaves the SDK’s live count behind when it moves to tmux', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const store = new SessionStore(path.join(directory, 'state'))
    const terminal = {
      create: vi.fn(async () => ({ sessionName: 'agentic-remote', windowId: '@30' })),
      has: vi.fn(async () => false),
      send: vi.fn(async () => true),
      cancel: vi.fn(async () => true),
    }
    const service = new AgentService(
      store, client, async () => [], async () => undefined,
      async () => [], async () => undefined, terminal,
    )
    await service.start()
    try {
      const created = await service.createSession(directory, false, false)
      await store.update(created.id, (session) => {
        session.runtime = { ...session.runtime, contextTokens: 700, contextTokenLimit: 1_000, contextEstimated: false }
      })

      const moved = await service.moveToTerminal(created.id)

      expect(moved.runtime).toMatchObject({ contextTokens: undefined, contextEstimated: true })
      expect(store.get(created.id)?.runtime).toMatchObject({ contextTokens: undefined, contextEstimated: true })
    } finally {
      await service.stop()
    }
  })

  it('uses the SDK permission revocation recorded during disconnect when launching tmux', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const store = new SessionStore(path.join(directory, 'state'))
    const terminal = {
      create: vi.fn(async () => ({ sessionName: 'agentic-remote', windowId: '@30' })),
      has: vi.fn(async () => false),
      send: vi.fn(async () => true),
      cancel: vi.fn(async () => true),
    }
    const service = new AgentService(
      store, client, async () => [], async () => undefined,
      async () => [], async () => undefined, terminal,
    )
    await service.start()
    try {
      const created = await service.createSession(directory, false, true)
      const disconnect = client.session.disconnect.bind(client.session)
      vi.spyOn(client.session, 'disconnect').mockImplementationOnce(async () => {
        await store.update(created.id, (session) => {
          session.runtime = { ...session.runtime, allowAllPermissions: false }
        })
        await disconnect()
      })

      const moved = await service.moveToTerminal(created.id)

      expect(terminal.create).toHaveBeenCalledWith(
        created.id, directory, path.basename(directory), false,
        expect.objectContaining({ allowAllPermissions: false }),
        expect.any(Object),
      )
      expect(moved.runtime?.allowAllPermissions).toBe(false)
      expect(store.get(created.id)?.runtime?.allowAllPermissions).toBe(false)
    } finally {
      await service.stop()
    }
  })

  it.each([
    ['a running task', 'running'],
    ['an SDK idle task', 'idle'],
    ['an SDK pending task', 'pending'],
    ['an SDK waiting task', 'waiting'],
    ['an unreadable task roster', 'unreadable'],
    ['an absent task roster method', 'absent'],
    ['an unsupported task roster method', 'unsupported'],
  ] as const)('refuses to move to tmux with %s and no cached tasks', async (_scenario, state) => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const store = new SessionStore(path.join(directory, 'state'))
    const terminal = {
      create: vi.fn(async () => ({ sessionName: 'agentic-remote', windowId: '@30' })),
      has: vi.fn(async () => false),
      send: vi.fn(async () => true),
      cancel: vi.fn(async () => true),
    }
    const service = new AgentService(
      store, client, async () => [], async () => undefined,
      async () => [], async () => undefined, terminal,
    )
    await service.start()
    const created = await service.createSession(directory, false)
    let releaseProgress!: () => void
    const barrier = new Promise<void>((resolve) => { releaseProgress = resolve })
    let panel: ReturnType<AgentService['listBackgroundTasks']> | undefined
    let move: Promise<void> | undefined
    try {
      const unavailable = state === 'absent' || state === 'unsupported' || state === 'unreadable'
      if (state === 'absent') {
        Reflect.deleteProperty(client.session.rpc.tasks, 'list')
      } else if (unavailable) {
        const error = state === 'unsupported'
          ? Object.assign(new Error('Method not found'), { code: -32601 })
          : new Error('SDK task read failed')
        vi.spyOn(client.session.rpc.tasks, 'list').mockRejectedValue(error)
      } else {
        client.session.backgroundTasks.push({
          type: 'shell', id: 'unreported-task', status: state, startedAt: '2026-09-08T14:01:00.000Z',
        })
        const progress = vi.spyOn(client.session.rpc.tasks, 'getProgress').mockImplementation(async () => {
          await barrier
          return { progress: undefined }
        })
        panel = service.listBackgroundTasks(created.id)
        await vi.waitFor(() => expect(progress).toHaveBeenCalledOnce())
      }

      let outcome: unknown
      move = service.moveToTerminal(created.id).then(
        (session) => { outcome = session },
        (error: unknown) => { outcome = error },
      )
      await vi.waitFor(() => expect(outcome).toBeDefined())
      expect(outcome).toBeInstanceOf(Error)
      expect(outcome).toHaveProperty('message', expect.stringContaining(unavailable
        ? 'verify that background tasks have finished'
        : 'once its background tasks finish'))
      if (unavailable) expect(outcome).toHaveProperty('statusCode', 409)
      expect(client.session.disconnectCount).toBe(0)
      expect(terminal.create).not.toHaveBeenCalled()
      expect(store.backend(created.id)).toBe('sdk')
    } finally {
      releaseProgress()
      await Promise.all([panel, move])
      await service.stop()
    }
  })

  it.each([
    ['is refused by a running shell', 'refused'],
    ['succeeds', 'migrated'],
    ['restores the SDK owner after a launch failure', 'restored'],
  ] as const)('keeps targeted dispatch out of a tmux move that %s, then drains on the settled owner', async (_name, outcome) => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const store = new SessionStore(path.join(directory, 'state'))
    let terminalActive = false
    const terminalPrompts: string[] = []
    const terminal = {
      create: vi.fn(async () => {
        if (outcome === 'restored') throw new Error('Synthetic tmux launch failure')
        terminalActive = true
        return { sessionName: 'agentic-remote', windowId: '@30' }
      }),
      has: vi.fn(async () => terminalActive),
      send: async (_id: string, prompt: string) => {
        if (terminalActive) terminalPrompts.push(prompt)
        return terminalActive
      },
      cancel: vi.fn(async () => true),
    }
    const service = new AgentService(
      store, client, async () => [], async () => undefined,
      async () => [], async () => undefined, terminal,
    )
    await service.start()
    const created = await service.createSession(directory, false)
    if (outcome === 'refused') {
      client.session.backgroundTasks.push({
        type: 'shell', id: 'detached-shell', status: 'running', startedAt: '2026-09-08T14:01:00.000Z',
      })
    }
    let releaseRoster!: () => void
    const barrier = new Promise<void>((resolve) => { releaseRoster = resolve })
    const list = vi.spyOn(client.session.rpc.tasks, 'list').mockImplementationOnce(async () => {
      await barrier
      return { tasks: client.session.backgroundTasks }
    })
    const move = service.moveToTerminal(created.id).catch((error: unknown) => error)
    try {
      await vi.waitFor(() => expect(list).toHaveBeenCalledOnce())
      const wake = vi.spyOn(service as unknown as { wakeSdkQueue: (id: string) => void }, 'wakeSdkQueue')
      const queued = await service.sendMessage(created.id, 'Original queued prompt', true)
      const prompt = queued.queuedPrompts![0]
      await vi.waitFor(() => expect(wake).toHaveBeenCalledWith(created.id))
      await vi.waitFor(() => expect(service['sdkQueueWakeups'].has(created.id)).toBe(false))
      await expect(service.dispatchQueuedPrompt(created.id, prompt.id, 'Attempted Send now rewrite'))
        .rejects.toMatchObject({ statusCode: 409 })
      expect(client.session.sentPrompts).toEqual([])
      expect(terminalPrompts).toEqual([])
      expect(store.get(created.id)?.queuedPrompts).toEqual([prompt])
      expect(store.get(created.id)?.queuedDispatch).toBeUndefined()
      await service.updateQueuedPrompt(created.id, prompt.id, 'Saved rewrite')

      releaseRoster()
      const result = await move
      if (outcome === 'migrated') {
        expect(result).toHaveProperty('executionMode', 'tmux')
        await vi.waitFor(() => expect(terminalPrompts).toEqual(['Saved rewrite']))
        expect(client.session.sentPrompts).toEqual([])
        expect(store.backend(created.id)).toBe('terminal')
      } else {
        const reason = outcome === 'refused' ? 'once its background tasks finish' : 'Synthetic tmux launch failure'
        expect(result).toHaveProperty('message', expect.stringContaining(reason))
        await vi.waitFor(() => expect(client.session.sentPrompts).toEqual(['Saved rewrite']))
        expect(terminalPrompts).toEqual([])
        expect(store.backend(created.id)).toBe('sdk')
        expect(client.session.disconnectCount).toBe(outcome === 'refused' ? 0 : 1)
      }
      await vi.waitFor(() => expect(store.get(created.id)?.queuedCount).toBe(0))
    } finally {
      releaseRoster()
      await move
      client.session.resolvePrompt()
      await service.stop()
    }
  })

  it.each([
    [undefined, true], ['managed', true], ['managed', false],
  ] as const)('restores the SDK owner after a failed move to %s (launch issued: %s)', async (socket, issued) => {
    vi.stubEnv('TMUX', undefined)
    vi.stubEnv('AGENTIC_REMOTE_TMUX_SOCKET', socket)
    vi.stubEnv('AGENTIC_REMOTE_TMUX_LEGACY_LAUNCH', undefined)
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    client.models = [configurableModel()]
    const store = new SessionStore(path.join(directory, 'state'))
    const terminal = {
      create: vi.fn(async (
        _id: string, _cwd: string, _title: string, _allowAll: boolean, _runtime: unknown,
        scope?: { onLaunchAttempt?: () => void },
      ) => {
        if (issued) scope?.onLaunchAttempt?.()
        throw new Error('tmux creation failed')
      }),
      has: vi.fn(async () => false),
      send: vi.fn(async () => true),
      cancel: vi.fn(async () => true),
    }
    const stopLaunch = vi.fn(async (_id: string, scope?: { socket?: string }) => {
      if (!issued) throw new Error('Destination socket unreadable')
      if (!scope || scope.socket !== socket) throw new Error('Unrelated socket unreadable')
    })
    const service = new AgentService(
      store,
      client,
      async () => [],
      stopLaunch,
      async () => [],
      async () => undefined,
      terminal,
    )
    await service.start()
    const created = await service.createSession(directory, false, false)
    await store.update(created.id, (session) => {
      if (session.runtime) delete session.runtime.allowAllPermissions
    })

    await expect(service.moveToTerminal(created.id)).rejects.toThrow('tmux creation failed')

    expect(terminal.create).toHaveBeenCalledExactlyOnceWith(
      created.id, directory, path.basename(directory), false,
      expect.objectContaining({ allowAllPermissions: false }), { socket, onLaunchAttempt: expect.any(Function) },
    )
    if (issued) expect(stopLaunch).toHaveBeenCalledExactlyOnceWith(created.id, { socket })
    else expect(stopLaunch).not.toHaveBeenCalled()
    expect(client.resumedSessionIds).toEqual([created.id])
    expect(store.backend(created.id)).toBe('sdk')
    expect(store.get(created.id)?.runtime?.allowAllPermissions).toBe(false)
    await service.stop()
  })

  it('recreates previously open terminal sessions during boot', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const sessionId = 'abcdef12-3456-7890-abcd-ef1234567890'
    const stateDirectory = path.join(directory, 'state')
    const store = new SessionStore(stateDirectory)
    await store.initialize()
    await store.create(
      {
        id: sessionId,
        cwd: directory,
        title: 'Recovered terminal',
        updatedAt: '2026-07-22T00:00:00.000Z',
        status: 'idle',
        isOpen: true,
        messages: [],
        runtime: {
          allowAllPermissions: false,
          model: 'fixture-configurable',
          reasoningEffort: 'high',
          contextTier: 'long_context',
          mode: 'autopilot',
        },
      },
      { managedOpen: true, backend: 'terminal' },
    )
    const client = new FakeCopilotClient()
    client.models = [configurableModel()]
    client.nextSessionList = Promise.resolve([
      {
        sessionId,
        startTime: new Date(),
        modifiedTime: new Date(),
        summary: 'Recovered terminal',
        isRemote: false,
        context: { workingDirectory: directory },
      },
    ])
    let terminalActive = false
    const terminal = {
      create: vi.fn(async () => {
        terminalActive = true
        return { sessionName: 'agentic-remote', windowId: '@20' }
      }),
      has: vi.fn(async () => terminalActive),
      send: vi.fn(async () => true),
      cancel: vi.fn(async () => true),
      rename: vi.fn(async () => true),
    }
    const service = new AgentService(
      store,
      client,
      async () =>
        terminalActive
          ? [
              {
                id: sessionId,
                cwd: directory,
                title: 'Recovered terminal',
                updatedAt: new Date().toISOString(),
              },
            ]
          : [],
      async () => undefined,
      async () => [],
      async () => undefined,
      terminal,
    )

    await service.start()

    expect(terminal.create).toHaveBeenCalledWith(
      sessionId,
      directory,
      'Recovered terminal',
      false,
      expect.objectContaining({
        model: 'fixture-configurable',
        reasoningEffort: 'high',
        contextTier: 'long_context',
        mode: 'autopilot',
      }),
    )
    expect(client.resumedSessionIds).toEqual([])
    expect(service.listSessions()).toEqual([
      expect.objectContaining({
        id: sessionId,
        isOpen: true,
        status: 'idle',
      }),
    ])
    await service.stop()
  })

  it('retains a recoverable terminal record when boot recovery fails', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const sessionId = 'abcdef12-3456-7890-abcd-ef1234567891'
    const store = new SessionStore(path.join(directory, 'state'))
    await store.initialize()
    await store.create(
      {
        id: sessionId,
        cwd: directory,
        title: 'Missing terminal',
        updatedAt: '2026-07-22T00:00:00.000Z',
        status: 'idle',
        isOpen: true,
        messages: [],
      },
      { managedOpen: true, backend: 'terminal' },
    )
    const terminal = {
      create: vi.fn(async () => {
        throw new Error('tmux pane could not be restored')
      }),
      has: vi.fn(async () => false),
      send: vi.fn(async () => false),
      cancel: vi.fn(async () => false),
    }
    const service = new AgentService(
      store,
      new FakeCopilotClient(),
      async () => [],
      async () => undefined,
      async () => [],
      async () => undefined,
      terminal,
    )

    await service.start()

    expect(service.listSessions()).toEqual([expect.objectContaining({ id: sessionId, isOpen: true })])
    expect(store.get(sessionId)).toMatchObject({
      isOpen: true,
      status: 'error',
      interruption: { cause: 'relaunch-failed', message: 'tmux pane could not be restored' },
    })
    await service.stop()
  })

  it('continues boot recovery when one terminal probe fails', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const stateDirectory = path.join(directory, 'state')
    const store = new SessionStore(stateDirectory)
    await store.initialize()
    const firstId = '11111111-1111-1111-1111-111111111111'
    const secondId = '22222222-2222-2222-2222-222222222222'
    for (const [id, title, updatedAt] of [
      [firstId, 'Broken terminal', '2026-07-22T00:00:00.000Z'],
      [secondId, 'Healthy terminal', '2026-07-22T00:00:01.000Z'],
    ]) {
      await store.create(
        {
          id,
          cwd: directory,
          title,
          updatedAt,
          status: 'idle',
          isOpen: true,
          messages: [],
        },
        { managedOpen: true, backend: 'terminal' },
      )
    }
    const client = new FakeCopilotClient()
    client.nextSessionList = Promise.resolve([])
    const active = new Set<string>()
    const terminal = {
      create: vi.fn(async (sessionId: string) => {
        active.add(sessionId)
        return { sessionName: 'agentic-remote', windowId: '@21' }
      }),
      has: vi.fn(async (sessionId: string) => {
        if (sessionId === firstId) {
          throw new Error('tmux probe failed')
        }
        return active.has(sessionId)
      }),
      send: vi.fn(async () => true),
      cancel: vi.fn(async () => true),
      rename: vi.fn(async () => true),
    }
    const service = new AgentService(
      store,
      client,
      async () =>
        [...active].map((id) => ({
          id,
          cwd: directory,
          title: id === firstId ? 'Broken terminal' : 'Healthy terminal',
          updatedAt: new Date().toISOString(),
        })),
      async () => undefined,
      async () => [],
      async () => undefined,
      terminal,
    )

    await expect(service.start()).resolves.toBeUndefined()

    expect(terminal.create).toHaveBeenCalledTimes(1)
    expect(terminal.create).toHaveBeenCalledWith(
      secondId,
      directory,
      'Healthy terminal',
      true,
      undefined,
    )
    expect(service.store.get(firstId)).toMatchObject({
      status: 'error',
      isOpen: true,
      interruption: { previousStatus: 'idle', cause: 'terminal-stopped' },
    })
    expect(service.store.shouldRecoverTerminalSession(firstId)).toBe(true)
    expect(service.store.get(secondId)).toMatchObject({
      status: 'idle',
      isOpen: true,
    })
    await service.stop()
  })

  it('renames SDK sessions through Copilot and persists the title', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    client.models = [configurableModel()]
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()
    const created = await service.createSession(directory)

    const renamed = await service.renameSession(created.id, 'Renamed SDK')

    expect(client.session.assignedNames).toEqual(['Renamed SDK'])
    expect(renamed.title).toBe('Renamed SDK')
    const options = await service.runtimeOptions(created.id)
    expect(options.models[0]).toMatchObject({
      id: 'fixture-configurable',
      reasoningEfforts: ['medium', 'high'],
      contextTiers: ['default', 'long_context'],
      contextTokenLimits: {
        default: 50_000,
        long_context: 100_000,
      },
    })
    const configured = await service.configureRuntime(created.id, {
      model: 'fixture-configurable',
      reasoningEffort: 'high',
      contextTier: 'long_context',
      mode: 'plan',
    })
    expect(client.session.runtimeSwitches).toEqual([
      {
        modelId: 'fixture-configurable',
        reasoningEffort: 'high',
        contextTier: 'long_context',
      },
    ])
    expect(client.session.modeSwitches).toEqual(['plan'])
    expect(configured.runtime?.model).toBe('fixture-configurable')
    expect(configured.runtime?.mode).toBe('plan')

    client.session.modeSetError = new Error('Mode unavailable')
    await expect(
      service.configureRuntime(created.id, {
        model: 'fixture-configurable',
        reasoningEffort: 'medium',
        contextTier: 'default',
        mode: 'autopilot',
      }),
    ).rejects.toThrow('Mode unavailable')
    expect(service.store.get(created.id)?.runtime).toMatchObject({
      model: 'fixture-configurable',
      reasoningEffort: 'high',
      contextTier: 'long_context',
      mode: 'plan',
    })
    expect(client.session.runtimeSwitches.at(-1)).toEqual({
      modelId: 'fixture-configurable',
      reasoningEffort: 'high',
      contextTier: 'long_context',
    })
    await service.stop()
  })

  it('restores the live SDK model when the first runtime change fails', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    client.models = [configurableModel()]
    client.session.modeSetError = new Error('Initial mode unavailable')
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()
    const created = await service.createSession(directory)

    await expect(
      service.configureRuntime(created.id, {
        model: 'fixture-configurable',
        reasoningEffort: 'high',
        contextTier: 'long_context',
        mode: 'autopilot',
      }),
    ).rejects.toThrow('Initial mode unavailable')

    expect(client.session.runtimeSwitches).toEqual([
      {
        modelId: 'fixture-configurable',
        reasoningEffort: 'high',
        contextTier: 'long_context',
      },
      {
        modelId: 'fixture-default',
        reasoningEffort: 'medium',
        contextTier: 'default',
      },
    ])
    expect(service.store.get(created.id)?.runtime).toEqual({
      allowAllPermissions: true,
    })
    await service.stop()
  })

  it('keeps a terminal launch open across an in-flight discovery snapshot', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    let launchedSessionId = ''
    const terminal = {
      create: vi.fn(async (sessionId: string) => {
        launchedSessionId = sessionId
        return { sessionName: '0', windowId: '@11' }
      }),
      has: vi.fn(async () => true),
      send: vi.fn(async () => true),
      cancel: vi.fn(async () => true),
      rename: vi.fn(async () => true),
    }
    const activeSessions = async () =>
      launchedSessionId
        ? [
            {
              id: launchedSessionId,
              cwd: directory,
              title: 'Active Copilot session',
              updatedAt: new Date().toISOString(),
            },
          ]
        : []
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      activeSessions,
      async () => undefined,
      async () => [],
      async () => undefined,
      terminal,
    )
    await service.start()
    let releaseSnapshot: (sessions: SessionMetadata[]) => void = () => undefined
    client.nextSessionList = new Promise((resolve) => {
      releaseSnapshot = resolve
    })
    const refresh = service.refreshDiscovery()
    await new Promise((resolve) => setImmediate(resolve))

    const created = await service.createSession(directory, true)
    releaseSnapshot([])
    await refresh
    await service.openSession(created.id)

    expect(service.listSessions()).toEqual([
      expect.objectContaining({ id: created.id, isOpen: true }),
    ])
    expect(client.resumedSessionIds).toEqual([])
    await service.stop()
  })

  it('recreates a missing empty session with CLI configuration discovery', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const store = new SessionStore(path.join(directory, 'state'))
    await store.initialize()
    const sessionId = '12345678-aaaa-bbbb-cccc-123456789abc'
    await store.create(
      {
        id: sessionId,
        cwd: directory,
        title: 'Empty session',
        updatedAt: '2026-07-24T20:00:00.000Z',
        status: 'idle',
        isOpen: true,
        messages: [],
      },
      { managedOpen: true },
    )
    const client = new FakeCopilotClient()
    client.resumeError = new Error(`Session not found: ${sessionId}`)
    const service = new AgentService(
      store,
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()

    const activated = await service.activateSession(sessionId)

    expect(activated.id).toBe(sessionId)
    expect(client.createdConfigs.at(-1)).toMatchObject({
      sessionId,
      workingDirectory: directory,
      ...normalSdkSessionConfiguration,
    })
    expect(client.session.modeSwitches).toEqual([])
    await service.stop()
  })

  it('recreates a missing empty SDK session in its stored mode', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const store = new SessionStore(path.join(directory, 'state'))
    await store.initialize()
    const sessionId = '12345678-aaaa-bbbb-cccc-123456789abd'
    await store.create(
      {
        id: sessionId,
        cwd: directory,
        title: 'Empty autopilot session',
        updatedAt: '2026-07-24T20:00:00.000Z',
        status: 'idle',
        isOpen: true,
        messages: [],
        runtime: { allowAllPermissions: true, mode: 'autopilot' },
      },
      { managedOpen: true },
    )
    const client = new FakeCopilotClient()
    client.resumeError = new Error(`Session not found: ${sessionId}`)
    const service = new AgentService(
      store,
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()

    const activated = await service.activateSession(sessionId)

    expect(client.createdConfigs.at(-1)).toMatchObject({ sessionId })
    expect(client.session.modeSwitches).toEqual(['autopilot'])
    expect(activated.runtime?.mode).toBe('autopilot')
    await service.stop()
  })

  it('does not resurrect a deletion from an in-flight discovery snapshot', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const store = new SessionStore(path.join(directory, 'state'))
    const service = new AgentService(
      store,
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()
    await service.createSession(directory)

    let releaseSnapshot: (sessions: SessionMetadata[]) => void = () => undefined
    client.nextSessionList = new Promise((resolve) => {
      releaseSnapshot = resolve
    })
    const refresh = service.refreshDiscovery()
    await service.deleteSession(client.session.sessionId)
    releaseSnapshot([
      {
        sessionId: client.session.sessionId,
        startTime: new Date(),
        modifiedTime: new Date(),
        summary: 'Stale deleted session',
        isRemote: false,
        context: { workingDirectory: directory },
      },
    ])
    await refresh

    expect(store.get(client.session.sessionId)).toBeUndefined()
    await service.stop()
  })

  it('uses process metadata when an indexed session has no usable context', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const sessionId = randomUUID()
    client.nextSessionList = Promise.resolve([
      {
        sessionId,
        startTime: new Date(),
        modifiedTime: new Date(),
        summary: 'Corrupted indexed session',
        isRemote: false,
      },
    ])
    const store = new SessionStore(path.join(directory, 'state'))
    const service = new AgentService(
      store,
      client,
      async () => [
        {
          id: sessionId,
          cwd: directory,
          title: 'Active Copilot session',
          updatedAt: new Date().toISOString(),
        },
      ],
      async () => undefined,
      async () => [],
      async () => undefined,
      {
        has: async () => true,
        send: async () => true,
        cancel: async () => true,
      },
    )

    await service.start()

    expect(service.listSessions()).toEqual([
      expect.objectContaining({
        id: sessionId,
        cwd: directory,
        isOpen: true,
      }),
    ])
    await service.stop()
  })

  it('never lists a session excluded from discovery, such as the manager agent', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const listed = (sessionId: string, summary: string) => ({
      sessionId,
      startTime: new Date(),
      modifiedTime: new Date(),
      summary,
      isRemote: false,
      context: { workingDirectory: directory },
    })
    client.nextSessionList = Promise.resolve([
      listed('11111111-abcd-abcd-abcd-123456789abc', 'Manager conversation'),
      listed('22222222-abcd-abcd-abcd-123456789abc', 'Real work'),
    ])
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
    )
    service.excludeFromDiscovery(['11111111-abcd-abcd-abcd-123456789abc'])

    await service.start()

    expect(service.listHistory().map((session) => session.title)).toEqual(['Real work'])
    expect(service.getSession('11111111-abcd-abcd-abcd-123456789abc')).toBeUndefined()
    await service.stop()
  })

  it('keeps discovered session titles concise', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    client.nextSessionList = Promise.resolve([
      {
        sessionId: '12345678-abcd-abcd-abcd-123456789abc',
        startTime: new Date(),
        modifiedTime: new Date(),
        summary: 'Explore Nightscout Documentation\n\nLong handoff content',
        isRemote: false,
        context: { workingDirectory: directory },
      },
    ])
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
    )

    await service.start()

    expect(service.listHistory()[0]?.title).toBe(
      'Explore Nightscout Documentation',
    )
    await service.stop()
  })

  it('synchronizes new persisted messages and tool activity', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const sessionId = randomUUID()
    const client = new FakeCopilotClient()
    client.nextSessionList = Promise.resolve([
      {
        sessionId,
        startTime: new Date(),
        modifiedTime: new Date(),
        summary: 'Synced session',
        isRemote: false,
        context: { workingDirectory: directory },
      },
    ])
    let events = JSON.parse(`[
      {
        "type":"user.message",
        "id":"user-1",
        "parentId":null,
        "timestamp":"2026-07-22T00:00:00.000Z",
        "data":{"content":"hello"}
      },
      {
        "type":"tool.execution_start",
        "id":"tool-start",
        "parentId":"user-1",
        "timestamp":"2026-07-22T00:00:01.000Z",
        "data":{
          "toolCallId":"call-1",
          "toolName":"bash",
          "arguments":{
            "description":"Run checks",
            "command":"pnpm test"
          }
        }
      },
      {
        "type":"tool.execution_complete",
        "id":"tool-end",
        "parentId":"tool-start",
        "timestamp":"2026-07-22T00:00:02.000Z",
        "data":{"toolCallId":"call-1","success":true}
      },
      {
        "type":"tool.execution_start",
        "id":"tool-start-2",
        "parentId":"tool-end",
        "timestamp":"2026-07-22T00:00:03.000Z",
        "data":{
          "toolCallId":"call-2",
          "toolName":"view",
          "arguments":{"path":"/tmp/project.ts"}
        }
      },
      {
        "type":"tool.execution_complete",
        "id":"tool-end-2",
        "parentId":"tool-start-2",
        "timestamp":"2026-07-22T00:00:04.000Z",
        "data":{"toolCallId":"call-2","success":false}
      },
      {
        "type":"session.context_changed",
        "id":"context-change",
        "parentId":"tool-end-2",
        "timestamp":"2026-07-22T00:00:04.500Z",
        "data":{"cwd":"/tmp/changed-project"}
      }
    ]`) as SessionEvent[]
    const store = new SessionStore(path.join(directory, 'state'))
    const service = new AgentService(
      store,
      client,
      async () => [
        {
          id: sessionId,
          cwd: directory,
          title: 'Active',
          updatedAt: new Date().toISOString(),
        },
      ],
      async () => undefined,
      async () => events,
      async () => `events-${events.length}-${events.at(-1)?.id}`,
      {
        has: async () => false,
        send: async () => false,
        cancel: async () => false,
      },
    )
    await service.start()

    expect(store.get(sessionId)?.messages).toEqual([
      expect.objectContaining({ role: 'user', content: 'hello' }),
      expect.objectContaining({
        role: 'activity',
        content: 'Bash · Run checks\n$ pnpm test',
        activityStatus: 'completed',
      }),
      expect.objectContaining({
        role: 'activity',
        content: 'View\n/tmp/project.ts',
        activityStatus: 'failed',
      }),
    ])
    expect(store.get(sessionId)?.cwd).toBe('/tmp/changed-project')
    await service.refreshDiscovery()
    expect(store.get(sessionId)?.cwd).toBe('/tmp/changed-project')

    events = [
      ...events.filter((event) => event.type !== 'session.context_changed'),
      ...messagesAsEvents([
        {
          type: 'assistant.message',
          id: 'assistant-1',
          timestamp: '2026-07-22T00:00:05.000Z',
          content: 'latest response',
        },
      ]),
    ]
    await service.refreshTranscripts()

    expect(store.get(sessionId)?.messages.at(-1)).toMatchObject({
      role: 'assistant',
      content: 'latest response',
    })
    expect(store.get(sessionId)?.cwd).toBe('/tmp/changed-project')
    await service.stop()
  })

  it('publishes a terminal session’s new event without waiting for the transcript watcher', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] })
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const sessionId = randomUUID()
    let events = JSON.parse(JSON.stringify([{
      type: 'user.message', id: 'user-1', parentId: null,
      timestamp: '2026-07-22T00:00:00.000Z', data: { content: 'first' },
    }])) as SessionEvent[]
    const store = new SessionStore(path.join(directory, 'state'))
    const service = new AgentService(
      store,
      new FakeCopilotClient(),
      async () => [{ id: sessionId, cwd: directory, title: 'Active', updatedAt: new Date().toISOString() }],
      async () => undefined,
      async () => events,
      async () => `events-${events.length}-${events.at(-1)?.id}`,
      { has: async () => false, send: async () => false, cancel: async () => false },
    )
    try {
      await service.start()
      expect(store.get(sessionId)?.messages.at(-1)).toMatchObject({ content: 'first' })
      // One watcher pass with nothing new, so its next pass is a full
      // interval away when Copilot records the message.
      await vi.advanceTimersByTimeAsync(800)
      // Let that pass finish its reads before Copilot logs anything new.
      await service.refreshTranscripts()
      events = [...events, ...JSON.parse(JSON.stringify([{
        type: 'user.message', id: 'user-2', parentId: 'user-1',
        timestamp: '2026-07-22T00:00:01.000Z', data: { content: 'are you there?' },
      }])) as SessionEvent[]]
      await vi.advanceTimersByTimeAsync(150)
      // Real time only from here: the watcher's interval does not advance.
      for (let attempt = 0; attempt < 50; attempt += 1) {
        if (store.get(sessionId)?.messages.at(-1)?.content === 'are you there?') break
        await new Promise((resolve) => setTimeout(resolve, 20))
      }
      expect(store.get(sessionId)?.messages.at(-1)).toMatchObject({
        role: 'user', content: 'are you there?',
      })
    } finally {
      await service.stop()
      vi.useRealTimers()
    }
  })

  it('publishes a terminal turn’s end without waiting for the transcript watcher', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] })
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const sessionId = randomUUID()
    const logged = (values: object[]) => JSON.parse(JSON.stringify(values)) as SessionEvent[]
    let events = logged([
      { type: 'user.message', id: 'user-1', parentId: null, timestamp: '2026-07-22T00:00:00.000Z', data: { content: 'build it' } },
      { type: 'assistant.turn_start', id: 'turn-1', parentId: 'user-1', timestamp: '2026-07-22T00:00:00.100Z', data: { turnId: '0' } },
    ])
    const store = new SessionStore(path.join(directory, 'state'))
    const service = new AgentService(
      store,
      new FakeCopilotClient(),
      async () => [{ id: sessionId, cwd: directory, title: 'Active', updatedAt: new Date().toISOString() }],
      async () => undefined,
      async () => events,
      async () => `events-${events.length}-${events.at(-1)?.id}`,
      { has: async () => false, send: async () => false, cancel: async () => false },
    )
    try {
      await service.start()
      expect(store.get(sessionId)?.status).toBe('running')
      await vi.advanceTimersByTimeAsync(800)
      // Let that pass finish its reads before Copilot logs anything new.
      await service.refreshTranscripts()
      events = [...events, ...logged([
        { type: 'assistant.message', id: 'reply-1', parentId: 'turn-1', timestamp: '2026-07-22T00:00:01.000Z', data: { messageId: 'reply-1', content: 'done' } },
        { type: 'assistant.turn_end', id: 'end-1', parentId: 'reply-1', timestamp: '2026-07-22T00:00:01.100Z', data: { turnId: '0' } },
      ])]
      await vi.advanceTimersByTimeAsync(150)
      for (let attempt = 0; attempt < 50 && store.get(sessionId)?.status !== 'idle'; attempt += 1) {
        await new Promise((resolve) => setTimeout(resolve, 20))
      }
      // Ready for the next message as soon as Copilot says so, so a send is
      // not judged against a turn that already ended.
      expect(store.get(sessionId)?.status).toBe('idle')
    } finally {
      await service.stop()
      vi.useRealTimers()
    }
  })

  it('takes in a message it just sent even moments after the session last changed', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] })
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const sessionId = randomUUID()
    const logged = (values: object[]) => JSON.parse(JSON.stringify(values)) as SessionEvent[]
    let events = logged([
      { type: 'user.message', id: 'user-1', parentId: null, timestamp: '2026-07-22T00:00:00.000Z', data: { content: 'build it' } },
      { type: 'assistant.turn_start', id: 'turn-1', parentId: 'user-1', timestamp: '2026-07-22T00:00:00.100Z', data: { turnId: '0' } },
    ])
    const composer = '\u257b\u2584\u2584\n\u2503\n\u2579\u2580\u2580\n / commands'
    const terminal = {
      has: vi.fn(async () => true),
      capture: vi.fn(async () => composer),
      cancel: vi.fn(async () => true),
      // Copilot records what it was sent a moment after it is submitted.
      send: vi.fn(async (_id: string, content: string) => {
        events = [...events, ...logged([{
          type: 'user.message', id: 'user-2', parentId: 'end-1',
          timestamp: new Date().toISOString(), data: { content },
        }])]
        return true
      }),
    }
    const store = new SessionStore(path.join(directory, 'state'))
    const service = new AgentService(
      store,
      new FakeCopilotClient(),
      async () => [{ id: sessionId, cwd: directory, title: 'Active', updatedAt: new Date().toISOString() }],
      async () => undefined,
      async () => events,
      async () => `events-${events.length}-${events.at(-1)?.id}`,
      terminal,
    )
    try {
      await service.start()
      await vi.advanceTimersByTimeAsync(800)
      await service.refreshTranscripts()
      // The turn ends and is taken in...
      events = [...events, ...logged([
        { type: 'assistant.turn_end', id: 'end-1', parentId: 'turn-1', timestamp: '2026-07-22T00:00:01.000Z', data: { turnId: '0' } },
      ])]
      await vi.advanceTimersByTimeAsync(150)
      for (let attempt = 0; attempt < 50 && store.get(sessionId)?.status !== 'idle'; attempt += 1) {
        await new Promise((resolve) => setTimeout(resolve, 20))
      }
      expect(store.get(sessionId)?.status).toBe('idle')
      // ...and the reply to it is sent straight away, well inside the
      // watcher's interval.
      await service.sendMessage(sessionId, 'quick follow-up')
      await vi.advanceTimersByTimeAsync(150)
      for (let attempt = 0; attempt < 50; attempt += 1) {
        if (store.get(sessionId)?.messages.some((message) => message.content === 'quick follow-up')) break
        await new Promise((resolve) => setTimeout(resolve, 20))
      }
      expect(store.get(sessionId)?.messages.at(-1)).toMatchObject({
        role: 'user', content: 'quick follow-up',
      })
    } finally {
      await service.stop()
      vi.useRealTimers()
    }
  })

  it('keeps waiting for a just-sent message through changes logged before it', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] })
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const sessionId = randomUUID()
    const logged = (values: object[]) => JSON.parse(JSON.stringify(values)) as SessionEvent[]
    let events = logged([
      { type: 'user.message', id: 'user-1', parentId: null, timestamp: '2026-07-22T00:00:00.000Z', data: { content: 'build it' } },
    ])
    const terminal = {
      has: vi.fn(async () => true),
      capture: vi.fn(async () => '\u257b\u2584\u2584\n\u2503\n\u2579\u2580\u2580\n / commands'),
      cancel: vi.fn(async () => true),
      // Something unrelated is logged before Copilot records the message.
      send: vi.fn(async () => {
        events = [...events, ...logged([{
          type: 'session.info', id: 'info-1', parentId: 'user-1',
          timestamp: new Date().toISOString(), data: { infoType: 'notice', message: 'unrelated' },
        }])]
        return true
      }),
    }
    const store = new SessionStore(path.join(directory, 'state'))
    const service = new AgentService(
      store,
      new FakeCopilotClient(),
      async () => [{ id: sessionId, cwd: directory, title: 'Active', updatedAt: new Date().toISOString() }],
      async () => undefined,
      async () => events,
      async () => `events-${events.length}-${events.at(-1)?.id}`,
      terminal,
    )
    // Waits in real time, however loaded the host, for the wake that last
    // fired to finish, without moving the fake clock (vi.waitFor would).
    const settled = async () => {
      const deadline = performance.now() + 10_000
      while (service['transcriptWake'] || service['transcriptSessionSyncs'].size > 0) {
        if (performance.now() > deadline) throw new Error('The transcript wake did not settle')
        await new Promise((resolve) => setTimeout(resolve, 5))
      }
    }
    try {
      await service.start()
      await vi.advanceTimersByTimeAsync(800)
      await service.refreshTranscripts()
      await settled()
      // A session this costly to take in keeps the watcher's pace, so only
      // the message still awaited lets a wake take it in again sooner.
      vi.spyOn(service, 'transcriptPace').mockReturnValue(750)
      await service.sendMessage(sessionId, 'quick follow-up')
      // The unrelated change is taken in first, by one wake...
      await vi.advanceTimersByTimeAsync(100)
      await settled()
      expect(service['eventLogVersions'].get(sessionId)).toBe('events-2-info-1')
      // ...and the message lands just after it: the very next wake, well
      // inside the watcher's interval, takes it in.
      events = [...events, ...logged([{
        type: 'user.message', id: 'user-2', parentId: 'info-1',
        timestamp: new Date().toISOString(), data: { content: 'quick follow-up' },
      }])]
      await vi.advanceTimersByTimeAsync(100)
      await settled()
      expect(store.get(sessionId)?.messages.at(-1)).toMatchObject({
        role: 'user', content: 'quick follow-up',
      })
    } finally {
      await service.stop()
      vi.useRealTimers()
    }
  })

  it('bounds concurrent transcript reads during startup recovery', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const sessionIds = Array.from({ length: 9 }, () => randomUUID())
    const client = new FakeCopilotClient()
    let activeReads = 0
    let maximumActiveReads = 0
    let reads = 0
    let release!: () => void
    const blocked = new Promise<void>((resolve) => {
      release = resolve
    })
    const store = new SessionStore(path.join(directory, 'state'))
    const service = new AgentService(
      store,
      client,
      async () => sessionIds.map((id) => ({
        id,
        cwd: directory,
        title: 'Retained session',
        updatedAt: new Date().toISOString(),
      })),
      async () => undefined,
      async () => {
        reads += 1
        activeReads += 1
        maximumActiveReads = Math.max(maximumActiveReads, activeReads)
        await blocked
        activeReads -= 1
        return []
      },
      async (sessionId) => `events-${sessionId}`,
      { has: async () => true, send: async () => false, cancel: async () => false },
    )
    const starting = service.start()
    try {
      await vi.waitFor(() => expect(reads).toBe(4))
      expect(maximumActiveReads).toBe(4)
      release()
      await starting
      expect(reads).toBe(sessionIds.length)
      expect(maximumActiveReads).toBe(4)
    } finally {
      release()
      await starting.catch(() => undefined)
      await service.stop()
    }
  })

  it('shares the transcript read limit between a poll and an overlapping wake', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const sessionIds = Array.from({ length: 8 }, () => randomUUID())
    let version = 1
    let blockReads = false
    let activeReads = 0
    let maximumActiveReads = 0
    let reads = 0
    let release!: () => void
    const blocked = new Promise<void>((resolve) => {
      release = resolve
    })
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      new FakeCopilotClient(),
      async () => sessionIds.map((id) => ({
        id,
        cwd: directory,
        title: 'Retained session',
        updatedAt: new Date().toISOString(),
      })),
      async () => undefined,
      async () => {
        if (!blockReads) return []
        reads += 1
        activeReads += 1
        maximumActiveReads = Math.max(maximumActiveReads, activeReads)
        await blocked
        activeReads -= 1
        return []
      },
      async (sessionId) => `events-${sessionId}-${version}`,
      { has: async () => true, send: async () => false, cancel: async () => false },
    )
    await service.start()
    if (service['transcriptTimer']) clearInterval(service['transcriptTimer'])
    if (service['transcriptWakeTimer']) clearInterval(service['transcriptWakeTimer'])
    service['transcriptTimer'] = undefined
    service['transcriptWakeTimer'] = undefined
    service['transcriptChangesTakenAt'].clear()
    blockReads = true
    version += 1
    const polling = service.refreshTranscripts()
    try {
      await vi.waitFor(() => expect(reads).toBe(4))
      const waking = service['wakeChangedTranscripts']()
      await new Promise((resolve) => setTimeout(resolve, 50))
      expect(activeReads).toBe(4)
      expect(maximumActiveReads).toBe(4)
      release()
      await Promise.all([polling, waking])
      expect(reads).toBe(sessionIds.length)
      expect(maximumActiveReads).toBe(4)
    } finally {
      release()
      await polling.catch(() => undefined)
      await service.stop()
    }
  })

  it('continues transcript recovery after one session read fails', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const sessionIds = Array.from({ length: 5 }, () => randomUUID())
    const attempted = new Set<string>()
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      new FakeCopilotClient(),
      async () => sessionIds.map((id) => ({
        id,
        cwd: directory,
        title: 'Retained session',
        updatedAt: new Date().toISOString(),
      })),
      async () => undefined,
      async (sessionId) => {
        attempted.add(sessionId)
        if (sessionId === sessionIds[0]) throw new Error('Unreadable event log')
        return []
      },
      async (sessionId) => `events-${sessionId}`,
      { has: async () => true, send: async () => false, cancel: async () => false },
    )

    await service.start()

    expect(attempted).toEqual(new Set(sessionIds))
    await service.stop()
  })

  it.each([
    // Taking a costly session in keeps the watcher's pace.
    { label: 'a costly session within the watcher’s interval', cost: 100, minimum: 750, maximum: Infinity },
    // A cheap one is seen again within a wake or two, never on every wake.
    { label: 'a cheap session within a wake', cost: 0, minimum: 100, maximum: 750 },
  ])('never takes in $label of a wake', async ({ cost, minimum, maximum }) => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] })
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const sessionId = randomUUID()
    const logged = (values: object[]) => JSON.parse(JSON.stringify(values)) as SessionEvent[]
    let events = logged([
      { type: 'user.message', id: 'user-1', parentId: null, timestamp: '2026-07-22T00:00:00.000Z', data: { content: 'build it' } },
    ])
    const reads: number[] = []
    const store = new SessionStore(path.join(directory, 'state'))
    const service = new AgentService(
      store,
      new FakeCopilotClient(),
      async () => [{ id: sessionId, cwd: directory, title: 'Active', updatedAt: new Date().toISOString() }],
      async () => undefined,
      async () => {
        reads.push(Date.now())
        // Real time: what a take-in costs is measured, not faked.
        if (cost) await new Promise((resolve) => setTimeout(resolve, cost))
        return events
      },
      async () => `events-${events.length}`,
      { has: async () => false, send: async () => false, cancel: async () => false },
    )
    const change = (id: string) => {
      events = [...events, ...logged([{
        type: 'tool.execution_start', id, parentId: null, timestamp: new Date().toISOString(),
        data: { toolCallId: id, toolName: 'bash', arguments: { command: 'true' } },
      }])]
    }
    const step = async (ms: number) => {
      await vi.advanceTimersByTimeAsync(ms)
      await new Promise((resolve) => setTimeout(resolve, 30 + cost))
    }
    try {
      await service.start()
      await step(800)
      await service.refreshTranscripts()
      reads.length = 0
      // A wake takes in the first change...
      change('tool-1')
      await step(150)
      // ...and another lands just before the watcher's next pass.
      await step(450)
      change('tool-2')
      await step(200)
      await step(300)
      await step(300)
      expect(reads.length).toBe(2)
      expect(reads[1] - reads[0]).toBeGreaterThanOrEqual(minimum)
      expect(reads[1] - reads[0]).toBeLessThan(maximum)
      expect(store.get(sessionId)?.messages.some((message) => message.content.includes('true'))).toBe(true)
    } finally {
      await service.stop()
      vi.useRealTimers()
    }
  })

  it('forgets what taking a session in cost once it is deleted, even part-way through a read', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    vi.stubEnv('COPILOT_HOME', path.join(directory, 'copilot'))
    const sessionId = randomUUID()
    let events = JSON.parse(JSON.stringify([
      { type: 'user.message', id: 'user-1', parentId: null, timestamp: '2026-07-22T00:00:00.000Z', data: { content: 'build it' } },
    ])) as SessionEvent[]
    let discovered = true
    let reads = 0
    let gate: Promise<void> | undefined
    const store = new SessionStore(path.join(directory, 'state'))
    const service = new AgentService(
      store,
      new FakeCopilotClient(),
      async () => discovered
        ? [{ id: sessionId, cwd: directory, title: 'Active', updatedAt: new Date().toISOString() }]
        : [],
      async () => undefined,
      async () => {
        reads += 1
        await gate
        return events
      },
      async () => `events-${events.length}`,
      { has: async () => false, send: async () => false, cancel: async () => false },
    )
    const costs = service['transcriptTakeInCosts']
    try {
      await service.start()
      await service.refreshTranscripts()
      expect(costs.has(sessionId)).toBe(true)

      let release!: () => void
      gate = new Promise((resolve) => { release = resolve })
      events = [...events, { ...events[0], id: 'user-2', data: { content: 'and test it' } } as SessionEvent]
      const before = reads
      const refreshing = service.refreshTranscripts()
      await vi.waitFor(() => expect(reads).toBeGreaterThan(before))
      discovered = false
      const deleting = service.deleteSession(sessionId)
      release()
      await Promise.all([deleting, refreshing])
      expect(costs.has(sessionId)).toBe(false)
    } finally {
      gate = undefined
      await service.stop()
    }
  })

  it('takes in a change logged while the watcher is mid-pass when refreshed directly', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    vi.stubEnv('COPILOT_HOME', path.join(directory, 'copilot'))
    const sessionId = randomUUID()
    let events = JSON.parse(JSON.stringify([
      { type: 'user.message', id: 'user-1', parentId: null, timestamp: '2026-07-22T00:00:00.000Z', data: { content: 'build it' } },
    ])) as SessionEvent[]
    let versionReads = 0
    let gate: Promise<void> | undefined
    let release = () => {}
    const store = new SessionStore(path.join(directory, 'state'))
    const service = new AgentService(
      store,
      new FakeCopilotClient(),
      async () => [{ id: sessionId, cwd: directory, title: 'Active', updatedAt: new Date().toISOString() }],
      async () => undefined,
      async () => events,
      async () => {
        const version = `events-${events.length}`
        versionReads += 1
        await gate
        return version
      },
      { has: async () => false, send: async () => false, cancel: async () => false },
    )
    try {
      await service.start()
      if (service['transcriptTimer']) clearInterval(service['transcriptTimer'])
      if (service['transcriptWakeTimer']) clearInterval(service['transcriptWakeTimer'])
      service['transcriptTimer'] = undefined
      service['transcriptWakeTimer'] = undefined
      await service.refreshTranscripts()
      expect(store.get(sessionId)?.messages.map((message) => message.content)).toEqual(['build it'])

      gate = new Promise((resolve) => { release = resolve })
      const before = versionReads
      const passes = vi.spyOn(service as unknown as { syncTranscripts: (passStartedAt?: number) => Promise<void> }, 'syncTranscripts')
      const watcher = service.refreshTranscripts(Date.now())
      await vi.waitFor(() => expect(versionReads).toBeGreaterThan(before))
      events = [...events, { ...events[0], id: 'user-2', data: { content: 'and test it' } } as SessionEvent]
      const direct = service.refreshTranscripts()
      const overlapping = service.refreshTranscripts()
      gate = undefined
      release()
      await Promise.all([watcher, direct, overlapping])
      expect(store.get(sessionId)?.messages.map((message) => message.content)).toEqual(['build it', 'and test it'])
      // The watcher's pass, then one follow-up both direct calls share.
      expect(passes.mock.calls.map(([passStartedAt]) => passStartedAt === undefined)).toEqual([false, true])
    } finally {
      gate = undefined
      release()
      await service.stop()
    }
  })

  it('takes a session in again on a direct refresh when a wake read its log before a change', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    vi.stubEnv('COPILOT_HOME', path.join(directory, 'copilot'))
    const sessionId = randomUUID()
    let events = JSON.parse(JSON.stringify([
      { type: 'user.message', id: 'user-1', parentId: null, timestamp: '2026-07-22T00:00:00.000Z', data: { content: 'build it' } },
    ])) as SessionEvent[]
    let eventReads = 0
    let gate: Promise<void> | undefined
    let release = () => {}
    const store = new SessionStore(path.join(directory, 'state'))
    const service = new AgentService(
      store,
      new FakeCopilotClient(),
      async () => [{ id: sessionId, cwd: directory, title: 'Active', updatedAt: new Date().toISOString() }],
      async () => undefined,
      async () => {
        const read = events
        eventReads += 1
        await gate
        return read
      },
      async () => `events-${events.length}`,
      { has: async () => false, send: async () => false, cancel: async () => false },
    )
    const message = (id: string, content: string) => ({ ...events[0], id, data: { content } }) as SessionEvent
    try {
      await service.start()
      if (service['transcriptTimer']) clearInterval(service['transcriptTimer'])
      if (service['transcriptWakeTimer']) clearInterval(service['transcriptWakeTimer'])
      service['transcriptTimer'] = undefined
      service['transcriptWakeTimer'] = undefined
      await service.refreshTranscripts()
      expect(store.get(sessionId)?.messages.map((entry) => entry.content)).toEqual(['build it'])

      events = [...events, message('user-2', 'and test it')]
      service['transcriptChangesTakenAt'].clear()
      gate = new Promise((resolve) => { release = resolve })
      const before = eventReads
      const waking = service['wakeChangedTranscripts']()
      await vi.waitFor(() => expect(eventReads).toBeGreaterThan(before))
      events = [...events, message('user-3', 'then ship it')]
      const direct = service.refreshTranscripts()
      gate = undefined
      release()
      await Promise.all([waking, direct])
      expect(store.get(sessionId)?.messages.map((entry) => entry.content))
        .toEqual(['build it', 'and test it', 'then ship it'])
    } finally {
      gate = undefined
      release()
      await service.stop()
    }
  })

  it('waits for a transcript wake that is still running when it stops', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] })
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const sessionId = randomUUID()
    let events = JSON.parse(JSON.stringify([
      { type: 'user.message', id: 'user-1', parentId: null, timestamp: '2026-07-22T00:00:00.000Z', data: { content: 'build it' } },
    ])) as SessionEvent[]
    let holdReads = false
    let release = () => {}
    let readHeld = () => {}
    const held = new Promise<void>((resolve) => { readHeld = resolve })
    const store = new SessionStore(path.join(directory, 'state'))
    const service = new AgentService(
      store,
      new FakeCopilotClient(),
      async () => [{ id: sessionId, cwd: directory, title: 'Active', updatedAt: new Date().toISOString() }],
      async () => undefined,
      async () => {
        if (holdReads) {
          readHeld()
          await new Promise<void>((resolve) => { release = resolve })
        }
        return events
      },
      async () => `events-${events.length}`,
      { has: async () => false, send: async () => false, cancel: async () => false },
    )
    let stopped = false
    try {
      await service.start()
      await vi.advanceTimersByTimeAsync(800)
      await service.refreshTranscripts()
      holdReads = true
      events = [...events, ...JSON.parse(JSON.stringify([
        { type: 'user.message', id: 'user-2', parentId: 'user-1', timestamp: '2026-07-22T00:00:01.000Z', data: { content: 'more' } },
      ])) as SessionEvent[]]
      await vi.advanceTimersByTimeAsync(150)
      await held
      const stopping = service.stop().then(() => { stopped = true })
      await new Promise((resolve) => setTimeout(resolve, 50))
      expect(stopped).toBe(false)
      release()
      await stopping
      expect(stopped).toBe(true)
    } finally {
      release()
      if (!stopped) await service.stop()
      vi.useRealTimers()
    }
  })

  it.each([
    // The watcher alone reads it about three times here; a wake that took in
    // every change would read it some twenty more.
    { label: 'a costly busy terminal session no more often than the transcript watcher', cost: 100, fewest: 1, most: 7 },
    // Cheap enough to follow at the wake's pace, but no faster than that.
    { label: 'a cheap busy terminal session no more often than its wake', cost: 0, fewest: 8, most: 24 },
  ])('takes in $label', async ({ cost, fewest, most }) => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] })
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const sessionId = randomUUID()
    let events: SessionEvent[] = []
    let reads = 0
    // Measure the fixture's declared cost, not how long CI takes to run a read.
    let elapsed = 0
    const monotonicClock = vi.spyOn(performance, 'now').mockImplementation(() => elapsed)
    const store = new SessionStore(path.join(directory, 'state'))
    const service = new AgentService(
      store,
      new FakeCopilotClient(),
      async () => [{ id: sessionId, cwd: directory, title: 'Busy', updatedAt: new Date().toISOString() }],
      async () => undefined,
      async () => {
        reads += 1
        elapsed += cost
        return events
      },
      async () => `events-${events.length}`,
      { has: async () => false, send: async () => false, cancel: async () => false },
    )
    const append = (index: number) => {
      events = [...events, ...JSON.parse(JSON.stringify([{
        type: 'tool.execution_start', id: `tool-${index}`, parentId: null,
        timestamp: new Date(Date.UTC(2026, 6, 22, 0, 0, index)).toISOString(),
        data: { toolCallId: `call-${index}`, toolName: 'bash', arguments: { command: 'true' } },
      }])) as SessionEvent[]]
    }
    try {
      append(0)
      await service.start()
      reads = 0
      // An agent logging something every 50 ms for three watcher intervals.
      for (let step = 1; step <= 45; step += 1) {
        append(step)
        await vi.advanceTimersByTimeAsync(50)
        // Let real I/O finish before another fake tick can skip this wake.
        await Promise.all([service['transcriptWake'], service['transcriptInFlight']])
      }
      expect(reads).toBeGreaterThanOrEqual(fewest)
      expect(reads).toBeLessThanOrEqual(most)
    } finally {
      await service.stop()
      monotonicClock.mockRestore()
      vi.useRealTimers()
    }
  }, 10_000)

  it('synchronizes external workspace metadata without transcript events', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const sessionId = 'abcdef12-1111-2222-3333-ef1234567890'
    const client = new FakeCopilotClient()
    client.nextSessionList = Promise.resolve([
      {
        sessionId,
        startTime: new Date(),
        modifiedTime: new Date(),
        summary: 'Creation title',
        isRemote: false,
        context: { workingDirectory: directory },
      },
    ])
    let workspace = {
      cwd: '/tmp/first-cwd',
      title: 'First workspace title',
      updatedAt: '2026-07-26T04:00:00.000Z',
    }
    let workspaceVersion = 'workspace-1'
    const terminal = {
      has: vi.fn(async () => true),
      send: vi.fn(async () => true),
      cancel: vi.fn(async () => true),
      rename: vi.fn(async () => true),
    }
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [
        {
          id: sessionId,
          cwd: directory,
          title: 'Active Copilot session',
          updatedAt: new Date().toISOString(),
        },
      ],
      async () => undefined,
      async () => [],
      async () => undefined,
      terminal,
      async () => workspace,
      async () => workspaceVersion,
    )

    await service.start()

    expect(service.store.get(sessionId)).toMatchObject({
      cwd: '/tmp/first-cwd',
      title: 'First workspace title',
    })
    workspace = {
      cwd: '/tmp/second-cwd',
      title: 'Second workspace title',
      updatedAt: '2026-07-26T04:00:01.000Z',
    }
    workspaceVersion = 'workspace-2'
    await service.refreshTranscripts()
    await service.refreshDiscovery()
    expect(service.store.get(sessionId)).toMatchObject({
      cwd: '/tmp/second-cwd',
      title: 'Second workspace title',
    })
    expect(terminal.rename).toHaveBeenCalledWith(
      sessionId,
      'Second workspace title',
    )
    await service.stop()
  })

  it('streams each SDK tool call as a separate detailed activity', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()
    const created = await service.createSession(directory)
    const start = (id: string, toolName: string, args: object) =>
      JSON.parse(
        JSON.stringify({
          type: 'tool.execution_start',
          id: `start-${id}`,
          parentId: null,
          timestamp: new Date().toISOString(),
          data: { toolCallId: id, toolName, arguments: args },
        }),
      ) as SessionEvent
    const complete = (id: string, success: boolean) =>
      JSON.parse(
        JSON.stringify({
          type: 'tool.execution_complete',
          id: `complete-${id}`,
          parentId: `start-${id}`,
          timestamp: new Date().toISOString(),
          data: { toolCallId: id, success },
        }),
      ) as SessionEvent

    client.session.emit(
      start('call-a', 'bash', {
        description: 'Run unit tests',
        command: 'pnpm test',
      }),
    )
    client.session.emit(
      start('call-b', 'view', { path: '/tmp/source.ts' }),
    )
    client.session.emit(complete('call-a', true))
    client.session.emit(complete('call-b', false))
    await vi.waitFor(() =>
      expect(
        service.store
          .get(created.id)
          ?.messages.filter((message) => message.role === 'activity'),
      ).toHaveLength(2),
    )

    expect(
      service.store
        .get(created.id)
        ?.messages.filter((message) => message.role === 'activity'),
    ).toEqual([
      expect.objectContaining({
        id: 'tool:call-a',
        content: 'Bash · Run unit tests\n$ pnpm test',
        activityStatus: 'completed',
      }),
      expect.objectContaining({
        id: 'tool:call-b',
        content: 'View\n/tmp/source.ts',
        activityStatus: 'failed',
      }),
    ])

    await service.sendMessage(created.id, 'finish the task')
    client.session.emit(
      start('task-call', 'task_complete', {
        summary: '**Complete.** The live argument fallback is visible.',
      }),
    )
    client.session.emit(
      JSON.parse(
        JSON.stringify({
          type: 'tool.execution_complete',
          id: 'complete-task-call',
          parentId: 'start-task-call',
          timestamp: new Date().toISOString(),
          data: {
            toolCallId: 'task-call',
            success: true,
            result: {
              content:
                'Output too large to read at once. Saved to: /tmp/copilot-tool-output-summary.txt',
            },
          },
        }),
      ) as SessionEvent,
    )
    client.session.emit(
      JSON.parse(
        JSON.stringify({
          type: 'session.task_complete',
          id: 'session-complete-task-call',
          parentId: 'complete-task-call',
          timestamp: new Date().toISOString(),
          data: {
            summary: '**Complete.** The authoritative live summary is visible.',
          },
        }),
      ) as SessionEvent,
    )
    await vi.waitFor(() =>
      expect(service.store.get(created.id)?.messages.at(-1)).toMatchObject({
        role: 'assistant',
        content: '**Complete.** The authoritative live summary is visible.',
        streaming: false,
        taskCompletion: {
          source: 'root-task-complete',
          toolCallId: 'task-call',
        },
      }),
    )
    expect(
      service.store
        .get(created.id)
        ?.messages.some((message) => message.id === 'tool:task-call'),
    ).toBe(false)
    client.session.resolvePrompt(
      JSON.parse(`{
        "type":"assistant.message",
        "id":"late-assistant-event",
        "parentId":"session-complete-task-call",
        "timestamp":"2026-07-22T00:00:03.000Z",
        "data":{
          "messageId":"late-assistant-message",
          "content":"This late provider response must not replace the canonical summary."
        }
      }`) as AssistantMessageEvent,
    )
    await vi.waitFor(() =>
      expect(service.store.get(created.id)?.status).toBe('idle'),
    )
    expect(service.store.get(created.id)?.messages.at(-1)).toMatchObject({
      role: 'assistant',
      content: '**Complete.** The authoritative live summary is visible.',
      taskCompletion: {
        source: 'root-task-complete',
        toolCallId: 'task-call',
      },
    })

    client.session.emit(
      JSON.parse(`{
        "type":"session.context_changed",
        "id":"cwd-change",
        "parentId":null,
        "timestamp":"2026-07-22T00:00:05.000Z",
        "data":{"cwd":"/tmp/live-project"}
      }`) as SessionEvent,
    )
    client.session.emit(
      JSON.parse(`{
        "type":"session.title_changed",
        "id":"title-change",
        "parentId":"cwd-change",
        "timestamp":"2026-07-22T00:00:06.000Z",
        "ephemeral":true,
        "data":{"title":"Live project"}
      }`) as SessionEvent,
    )
    client.session.emit(
      JSON.parse(`{
        "type":"session.mode_changed",
        "id":"mode-change",
        "parentId":"title-change",
        "timestamp":"2026-07-22T00:00:07.000Z",
        "data":{"previousMode":"interactive","newMode":"plan"}
      }`) as SessionEvent,
    )
    client.session.emit(
      JSON.parse(`{
        "type":"session.permissions_changed",
        "id":"permissions-change",
        "parentId":"mode-change",
        "timestamp":"2026-07-22T00:00:08.000Z",
        "data":{
          "previousAllowAllPermissions":false,
          "allowAllPermissions":true
        }
      }`) as SessionEvent,
    )
    await vi.waitFor(() =>
      expect(service.store.get(created.id)).toMatchObject({
        cwd: '/tmp/live-project',
        title: 'Live project',
        runtime: {
          mode: 'plan',
          allowAllPermissions: true,
        },
      }),
    )
    await new Promise((resolve) => setTimeout(resolve, 20))
    await service.stop()
  })

  it('falls back to live task completion arguments instead of truncated results', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()
    const created = await service.createSession(directory)

    await service.sendMessage(created.id, 'finish with the complete summary')
    client.session.emit(
      JSON.parse(`{
        "type":"tool.execution_start",
        "id":"task-start",
        "parentId":null,
        "timestamp":"2026-07-22T00:00:01.000Z",
        "data":{
          "toolCallId":"task-call",
          "toolName":"task_complete",
          "arguments":{"summary":"**Complete.** The full argument summary is visible."}
        }
      }`) as SessionEvent,
    )
    client.session.emit(
      JSON.parse(`{
        "type":"session.idle",
        "id":"child-idle",
        "parentId":"task-start",
        "timestamp":"2026-07-22T00:00:01.500Z",
        "agentId":"child-agent",
        "data":{}
      }`) as SessionEvent,
    )
    client.session.emit(
      JSON.parse(`{
        "type":"tool.execution_complete",
        "id":"task-end",
        "parentId":"task-start",
        "timestamp":"2026-07-22T00:00:02.000Z",
        "data":{
          "toolCallId":"task-call",
          "success":true,
          "result":{
            "content":"Output too large to read at once. Saved to: /tmp/copilot-tool-output-summary.txt"
          }
        }
      }`) as SessionEvent,
    )
    client.session.emit(
      JSON.parse(`{
        "type":"session.task_complete",
        "id":"session-complete",
        "parentId":"task-end",
        "timestamp":"2026-07-22T00:00:02.100Z",
        "data":{}
      }`) as SessionEvent,
    )

    await vi.waitFor(() =>
      expect(service.store.get(created.id)?.messages.at(-1)).toMatchObject({
        role: 'assistant',
        content: '**Complete.** The full argument summary is visible.',
        streaming: false,
        taskCompletion: {
          source: 'root-task-complete',
          toolCallId: 'task-call',
        },
      }),
    )
    expect(
      service.store
        .get(created.id)
        ?.messages.some((message) =>
          message.content.includes('Output too large to read at once'),
        ),
    ).toBe(false)

    client.session.resolvePrompt()
    await service.stop()
  })

  it('keeps rejected live task completions as completed activity', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()
    const created = await service.createSession(directory)

    await service.sendMessage(created.id, 'continue after review')
    client.session.emit(
      JSON.parse(`{
        "type":"tool.execution_start",
        "id":"task-start",
        "parentId":null,
        "timestamp":"2026-07-22T00:00:01.000Z",
        "data":{
          "toolCallId":"task-call",
          "toolName":"task_complete",
          "arguments":{"summary":"This fallback must not be completed."}
        }
      }`) as SessionEvent,
    )
    client.session.emit(
      JSON.parse(`{
        "type":"tool.execution_complete",
        "id":"task-end",
        "parentId":"task-start",
        "timestamp":"2026-07-22T00:00:02.000Z",
        "data":{"toolCallId":"task-call","success":true}
      }`) as SessionEvent,
    )
    client.session.emit(
      JSON.parse(`{
        "type":"session.task_complete",
        "id":"session-complete",
        "parentId":"task-end",
        "timestamp":"2026-07-22T00:00:02.100Z",
        "data":{
          "success":false,
          "outcome":"continue",
          "summary":"This canonical summary was rejected."
        }
      }`) as SessionEvent,
    )

    await vi.waitFor(() =>
      expect(service.store.get(created.id)?.messages.at(-1)).toMatchObject({
        id: 'tool:task-call',
        role: 'activity',
        activityStatus: 'completed',
      }),
    )
    expect(
      service.store.get(created.id)?.messages.at(-1)?.taskCompletion,
    ).toBeUndefined()

    client.session.resolvePrompt()
    await service.stop()
  })

  it('does not overwrite a final SDK response with a stale event log', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const staleEvents = JSON.parse(`[
      {
        "type":"user.message",
        "id":"user-1",
        "parentId":null,
        "timestamp":"2026-07-22T00:00:01.000Z",
        "data":{"content":"hello"}
      }
    ]`) as SessionEvent[]
    const store = new SessionStore(path.join(directory, 'state'))
    const service = new AgentService(
      store,
      client,
      async () => [],
      async () => undefined,
      async () => staleEvents,
      async () => 'stale-events',
    )
    await service.start()
    await service.createSession(directory)
    await service.sendMessage(client.session.sessionId, 'hello')
    const finalResponse = JSON.parse(`{
      "type":"assistant.message",
      "id":"assistant-event",
      "parentId":"user-1",
      "timestamp":"2026-07-22T00:00:02.000Z",
      "data":{"messageId":"assistant-1","content":"final answer"}
    }`) as AssistantMessageEvent
    client.session.resolvePrompt(finalResponse)
    for (let attempt = 0; attempt < 20; attempt += 1) {
      if (store.get(client.session.sessionId)?.status === 'idle') {
        break
      }
      await new Promise((resolve) => setTimeout(resolve, 5))
    }

    await service.refreshTranscripts()

    expect(store.get(client.session.sessionId)?.messages.at(-1)).toMatchObject({
      role: 'assistant',
      content: 'final answer',
    })
    await service.stop()
  })

  describe('guarded steering', () => {
    it('refuses explicit Steer without handing a new message to the unguarded SDK', async () => {
      const directory = await mkdtemp(path.join(tmpdir(), 'steer-sdk-test-'))
      directories.push(directory)
      vi.stubEnv('AGENTIC_REMOTE_ALLOWED_ROOTS', directory)
      const client = new FakeCopilotClient()
      client.models = [configurableModel()]
      const service = new AgentService(
        new SessionStore(path.join(directory, 'state')), client, async () => [], async () => undefined, async () => [],
      )
      await service.start()
      const { id } = await service.createSession(directory, false)
      const first = await service.sendMessage(id, 'Start')
      try {
        expect(first.foregroundTurnActive).toBe(true)
        const expectedForegroundTurnId = first.messages.at(-1)!.id
        await expect(service.steerMessage(id, { content: 'Guide', expectedForegroundTurnId })).rejects.toMatchObject({
          statusCode: 409, uncertainDelivery: false, message: expect.stringContaining('Nothing was sent.'),
        })
        expect(client.session.sentPrompts).toEqual(['Start'])
        expect(service.getSession(id)?.foregroundTurnId).toBeUndefined()
        expect(service.getSession(id)?.messages.some((row) => row.content === 'Guide')).toBe(false)
        expect(service.getSession(id)?.queuedPrompts ?? []).toEqual([])
      } finally {
        client.session.resolveSessionIdle()
        await service.stop()
      }
    })
  })

  it('steers an active SDK turn with an immediate follow-up prompt', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()
    const created = await service.createSession(directory, false)

    await service.sendMessage(created.id, 'Start the investigation')
    const activeAssistant =
      service['activePrompts'].get(created.id)?.assistantMessageId
    const steered = await service.sendMessage(
      created.id,
      'Focus on the queue race first',
    )

    expect(client.session.sentPrompts).toEqual([
      'Start the investigation',
      'Focus on the queue race first',
    ])
    expect(steered.status).toBe('running')
    expect(
      steered.messages.filter((message) => message.role === 'user').at(-1),
    ).toMatchObject({ content: 'Focus on the queue race first' })
    expect(
      service['activePrompts'].get(created.id)?.assistantMessageId,
    ).not.toBe(activeAssistant)
    expect(steered.messages.at(-1)).toMatchObject({
      role: 'assistant',
      streaming: true,
    })

    client.session.resolvePrompt()
    await service.stop()
  })

  it('lets go of a follow-up tracker when its session is deleted', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-tracker-delete-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()
    const created = await service.createSession(directory, false)
    await service.sendMessage(created.id, 'Start the investigation')
    let acceptFollowUp!: (messageId: string) => void
    client.session.send = vi.fn(async ({ prompt }) => {
      client.session.sentPrompts.push(prompt)
      return new Promise<string>((resolve) => { acceptFollowUp = resolve })
    })
    const steering = service.sendMessage(created.id, 'Steer the turn')
    await vi.waitFor(() => {
      expect(client.session.sentPrompts).toContain('Steer the turn')
    })
    client.session.resolvePrompt({
      id: randomUUID(), type: 'assistant.message',
      timestamp: new Date().toISOString(), parentId: null,
      data: { messageId: 'original-response', content: 'base answer' },
    } as AssistantMessageEvent)
    await new Promise((resolve) => setTimeout(resolve, 0))
    acceptFollowUp('follow-up-message')
    await steering
    await vi.waitFor(() => {
      expect(service['sdkFollowUpTrackers'].has(created.id)).toBe(true)
    })

    await service.deleteSession(created.id)

    // Disconnecting does not always announce itself, so a deleted session
    // must not be left holding its tracker, and through it an SDK session.
    expect(service['sdkFollowUpTrackers'].has(created.id)).toBe(false)
    await service.stop()
  })

  it('lets a second follow-up close its own turn once nothing else will', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-second-followup-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()
    const created = await service.createSession(directory, false)
    await service.sendMessage(created.id, 'Start the investigation')

    // The turn ends before the first follow-up is accepted, so that follow-up
    // takes the turn over and the turn's own handler returns.
    let acceptFirst!: (messageId: string) => void
    client.session.send = vi.fn(async ({ prompt }) => {
      client.session.sentPrompts.push(prompt)
      return new Promise<string>((resolve) => { acceptFirst = resolve })
    })
    const first = service.sendMessage(created.id, 'Steer once')
    await vi.waitFor(() => {
      expect(client.session.sentPrompts).toContain('Steer once')
    })
    client.session.resolvePrompt({
      id: randomUUID(), type: 'assistant.message',
      timestamp: new Date().toISOString(), parentId: null,
      data: { messageId: 'original-response', content: 'base answer' },
    } as AssistantMessageEvent)
    await new Promise((resolve) => setTimeout(resolve, 0))
    acceptFirst('first-follow-up')
    await first
    await vi.waitFor(() => {
      expect(service['sdkTurnsAwaited'].has(created.id)).toBe(false)
    })

    // Nothing is left awaiting the turn, so this one closes itself -- and the
    // follow-up it supersedes must stop watching, or it answers this idle for
    // an assistant that has already finished.
    client.session.send = vi.fn(async ({ prompt }) => {
      client.session.sentPrompts.push(prompt)
      return 'second-follow-up'
    })
    await service.sendMessage(created.id, 'Steer again')
    const secondAssistant =
      service['activePrompts'].get(created.id)?.assistantMessageId

    client.session.emit({
      id: randomUUID(), type: 'assistant.message',
      timestamp: new Date().toISOString(), parentId: null,
      data: { messageId: 'second-response', content: 'second answer' },
    } as AssistantMessageEvent)
    client.session.emit({
      id: randomUUID(), type: 'session.idle',
      timestamp: new Date().toISOString(), parentId: null, data: {},
    } as SessionEvent)
    await vi.waitFor(() => {
      expect(
        service.store.get(created.id)?.messages.find(
          (message) => message.id === secondAssistant,
        ),
      ).toMatchObject({ streaming: false })
      expect(service.store.get(created.id)?.status).toBe('idle')
    })
    // Nothing is watching once the turn has ended, so the session is not left
    // holding a tracker -- and through it an SDK session -- for good.
    expect(service['sdkFollowUpTrackers'].has(created.id)).toBe(false)
    await service.stop()
  })

  it('refuses a second follow-up while the first is still being sent', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-overlap-followup-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()
    const created = await service.createSession(directory, false)
    await service.sendMessage(created.id, 'Start the investigation')
    let acceptFirst!: (messageId: string) => void
    client.session.send = vi.fn(async ({ prompt }) => {
      client.session.sentPrompts.push(prompt)
      return new Promise<string>((resolve) => { acceptFirst = resolve })
    })
    const first = service.sendMessage(created.id, 'Steer once')
    await vi.waitFor(() => {
      expect(client.session.sentPrompts).toContain('Steer once')
    })

    // Both would take the same pending slot, so the turn one is steering is
    // the turn the other would close, and replies would land on whichever
    // assistant message won the race.
    await expect(
      service.sendMessage(created.id, 'Steer twice'),
    ).rejects.toMatchObject({
      statusCode: 409,
      uncertainDelivery: false,
      message: expect.stringContaining('already being sent'),
    })
    expect(client.session.sentPrompts).not.toContain('Steer twice')

    client.session.resolvePrompt({
      id: randomUUID(), type: 'assistant.message',
      timestamp: new Date().toISOString(), parentId: null,
      data: { messageId: 'original-response', content: 'base answer' },
    } as AssistantMessageEvent)
    await new Promise((resolve) => setTimeout(resolve, 0))
    acceptFirst('first-follow-up')
    await first
    expect(service['pendingSdkFollowUps'].has(created.id)).toBe(false)
    await service.stop()
  })

  it('lets Stop end a follow-up that is still being handed over', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-stop-pending-followup-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()
    const created = await service.createSession(directory, false)
    await service.sendMessage(created.id, 'Start the investigation')
    let acceptFollowUp!: (messageId: string) => void
    client.session.send = vi.fn(async ({ prompt }) => {
      client.session.sentPrompts.push(prompt)
      return new Promise<string>((resolve) => { acceptFollowUp = resolve })
    })
    const steering = service.sendMessage(created.id, 'Steer the turn')
    await vi.waitFor(() => {
      expect(client.session.sentPrompts).toContain('Steer the turn')
    })

    // Stopped before the send is acknowledged, so there is no tracker yet to
    // tell. The admission it will be built from has to carry the stop.
    await service.cancel(created.id)

    client.session.resolvePrompt({
      id: randomUUID(), type: 'assistant.message',
      timestamp: new Date().toISOString(), parentId: null,
      data: { messageId: 'original-response', content: 'base answer' },
    } as AssistantMessageEvent)
    await new Promise((resolve) => setTimeout(resolve, 0))
    acceptFollowUp('follow-up-message')
    await steering
    await vi.waitFor(() => {
      expect(service['sdkFollowUpTrackers'].has(created.id)).toBe(true)
    })
    client.session.emit({
      id: randomUUID(), type: 'session.idle',
      timestamp: new Date().toISOString(), parentId: null, data: {},
    } as SessionEvent)

    await vi.waitFor(() => {
      expect(service.store.get(created.id)?.status).toBe('idle')
    })
    expect(service['activePrompts'].has(created.id)).toBe(false)
    expect(service['sdkFollowUpTrackers'].has(created.id)).toBe(false)
    await service.stop()
  })

  it('lets Stop end a follow-up that never produced anything', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-stop-followup-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()
    const created = await service.createSession(directory, false)
    await service.sendMessage(created.id, 'Start the investigation')
    let acceptFollowUp!: (messageId: string) => void
    client.session.send = vi.fn(async ({ prompt }) => {
      client.session.sentPrompts.push(prompt)
      return new Promise<string>((resolve) => { acceptFollowUp = resolve })
    })
    const steering = service.sendMessage(created.id, 'Steer the turn')
    await vi.waitFor(() => {
      expect(client.session.sentPrompts).toContain('Steer the turn')
    })
    client.session.resolvePrompt({
      id: randomUUID(), type: 'assistant.message',
      timestamp: new Date().toISOString(), parentId: null,
      data: { messageId: 'original-response', content: 'base answer' },
    } as AssistantMessageEvent)
    await new Promise((resolve) => setTimeout(resolve, 0))
    acceptFollowUp('follow-up-message')
    await steering
    await vi.waitFor(() => {
      expect(service['sdkFollowUpTrackers'].has(created.id)).toBe(true)
    })

    // Stopped before it wrote anything, so the only event still to come is the
    // idle. Ignoring it would leave the session running and Restart blocked.
    await service.cancel(created.id)
    client.session.emit({
      id: randomUUID(), type: 'session.idle',
      timestamp: new Date().toISOString(), parentId: null, data: {},
    } as SessionEvent)

    await vi.waitFor(() => {
      expect(service.store.get(created.id)?.status).toBe('idle')
    })
    expect(service['activePrompts'].has(created.id)).toBe(false)
    expect(service['sdkFollowUpTrackers'].has(created.id)).toBe(false)
    await service.stop()
  })

  it('settles a completed SDK turn when Stop finds no active prompt', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-stop-stale-sdk-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const timestamp = new Date().toISOString()
    const events = [
      {
        id: randomUUID(), type: 'assistant.turn_start',
        timestamp, parentId: null, data: {},
      },
      {
        id: randomUUID(), type: 'assistant.turn_end',
        timestamp, parentId: null, data: {},
      },
    ] as SessionEvent[]
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
      async () => events,
      async () => undefined,
    )
    await service.start()
    const created = await service.createSession(directory, false)
    await service.store.update(created.id, (session) => {
      session.status = 'running'
      session.activity = 'Stale activity'
    })
    const abort = vi.spyOn(client.session, 'abort')

    await service.cancel(created.id)

    expect(service.store.get(created.id)).toMatchObject({
      status: 'idle',
      activity: undefined,
    })
    expect(abort).not.toHaveBeenCalled()
    await service.stop()
  })

  it('does not settle SDK Stop while foreground work remains', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-stop-live-sdk-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const events = [
      {
        id: randomUUID(), type: 'assistant.turn_start',
        timestamp: new Date().toISOString(), parentId: null, data: {},
      },
    ] as SessionEvent[]
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
      async () => events,
      async () => undefined,
    )
    await service.start()
    const created = await service.createSession(directory, false)
    await service.store.update(created.id, (session) => {
      session.status = 'running'
      session.activity = 'Still working'
    })

    await service.cancel(created.id)

    expect(service.store.get(created.id)).toMatchObject({
      status: 'running',
      activity: 'Still working',
    })
    await service.stop()
  })

  it('does not settle SDK Stop while background work remains after turn end', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-stop-background-sdk-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const timestamp = new Date().toISOString()
    const events = [
      {
        id: randomUUID(), type: 'assistant.turn_start',
        timestamp, parentId: null, data: {},
      },
      {
        id: randomUUID(), type: 'subagent.started',
        timestamp, parentId: null, agentId: 'worker', data: {},
      },
      {
        id: randomUUID(), type: 'assistant.turn_end',
        timestamp, parentId: null, data: {},
      },
    ] as SessionEvent[]
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
      async () => events,
      async () => undefined,
    )
    await service.start()
    const created = await service.createSession(directory, false)
    await service.store.update(created.id, (session) => {
      session.status = 'running'
      session.activity = 'Waiting for worker'
    })

    await service.cancel(created.id)

    expect(service.store.get(created.id)).toMatchObject({
      status: 'running',
      activity: 'Waiting for worker',
    })
    await service.stop()
  })

  it('does not settle SDK Stop while task RPC reports a background agent', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-stop-rpc-background-sdk-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const timestamp = new Date().toISOString()
    const events = [
      {
        id: randomUUID(), type: 'assistant.turn_start',
        timestamp, parentId: null, data: {},
      },
      {
        id: randomUUID(), type: 'assistant.turn_end',
        timestamp, parentId: null, data: {},
      },
    ] as SessionEvent[]
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
      async () => events,
      async () => undefined,
    )
    await service.start()
    const created = await service.createSession(directory, false)
    await service.store.update(created.id, (session) => {
      session.status = 'running'
      session.activity = 'Waiting for RPC-only worker'
    })
    client.session.backgroundTasks.push({
      type: 'agent',
      id: 'rpc-only-worker',
      description: 'Review the repository',
      status: 'running',
      startedAt: timestamp,
      agentType: 'general-purpose',
      executionMode: 'background',
    })

    await service.cancel(created.id)

    expect(service.store.get(created.id)).toMatchObject({
      status: 'running',
      activity: 'Waiting for RPC-only worker',
    })
    await service.stop()
  })

  it('keeps SDK follow-up ownership when the original turn idles before acceptance', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()
    const created = await service.createSession(directory, false)
    await service.sendMessage(created.id, 'Start the investigation')
    const originalAssistant =
      service['activePrompts'].get(created.id)?.assistantMessageId
    let acceptFollowUp!: (messageId: string) => void
    client.session.send = vi.fn(async ({ prompt }) => {
      client.session.sentPrompts.push(prompt)
      return new Promise<string>((resolve) => {
        acceptFollowUp = resolve
      })
    })

    const sending = service.sendMessage(
      created.id,
      'Focus on the queue race first',
    )
    await vi.waitFor(() => {
      expect(client.session.sentPrompts).toContain(
        'Focus on the queue race first',
      )
    })
    const followUpAssistant =
      service.store.get(created.id)?.messages.at(-1)?.id
    client.session.resolvePrompt({
      id: randomUUID(),
      type: 'assistant.message',
      timestamp: new Date().toISOString(),
      parentId: null,
      data: { messageId: 'original-response', content: 'base answer' },
    } as AssistantMessageEvent)
    await new Promise((resolve) => setTimeout(resolve, 0))

    expect(service.store.get(created.id)?.status).toBe('running')
    expect(followUpAssistant).toBeTruthy()
    expect(followUpAssistant).not.toBe(originalAssistant)
    expect(
      service['activePrompts'].get(created.id)?.assistantMessageId,
    ).toBe(originalAssistant)

    acceptFollowUp('follow-up-message')
    await sending
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(
      service['activePrompts'].get(created.id)?.assistantMessageId,
    ).toBe(followUpAssistant)
    expect(service.store.get(created.id)?.status).toBe('running')
    expect(
      service.store.get(created.id)?.messages.find(
        (message) => message.id === originalAssistant,
      ),
    ).toMatchObject({
      role: 'assistant',
      content: 'base answer',
      streaming: false,
    })
    client.session.emit({
      id: randomUUID(),
      type: 'session.idle',
      timestamp: new Date().toISOString(),
      parentId: null,
      data: {},
    } as SessionEvent)
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(service.store.get(created.id)?.status).toBe('running')
    expect(
      service['activePrompts'].get(created.id)?.assistantMessageId,
    ).toBe(followUpAssistant)
    client.session.emit({
      id: randomUUID(),
      type: 'assistant.message',
      timestamp: new Date().toISOString(),
      parentId: null,
      data: { messageId: 'follow-up-response', content: 'steered answer' },
    } as SessionEvent)
    client.session.emit({
      id: randomUUID(),
      type: 'session.idle',
      timestamp: new Date().toISOString(),
      parentId: null,
      data: {},
    } as SessionEvent)
    await vi.waitFor(() => {
      expect(service.store.get(created.id)?.status).toBe('idle')
    })
    expect(service.store.get(created.id)?.messages.at(-1)).toMatchObject({
      role: 'assistant',
      content: 'steered answer',
      streaming: false,
    })
    await service.stop()
  })

  it('preserves an uncertain SDK follow-up without making it safe to duplicate', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()
    const created = await service.createSession(directory, false)
    await service.sendMessage(created.id, 'Start the investigation')
    client.session.send = vi.fn(async ({ prompt }) => {
      client.session.sentPrompts.push(prompt)
      throw Object.assign(new Error('connection closed after submission'), {
        code: 'ECONNRESET',
      })
    })

    await expect(
      service.sendMessage(created.id, 'Potentially accepted follow-up'),
    ).rejects.toMatchObject({ uncertainDelivery: true })

    const failed = service.store.get(created.id)
    expect(failed).toMatchObject({
      status: 'error',
      failedPrompt: {
        content: 'Potentially accepted follow-up',
        uncertain: true,
      },
    })
    expect(
      failed?.messages.filter(
        (message) =>
          message.role === 'user' &&
          message.content === 'Potentially accepted follow-up',
      ),
    ).toHaveLength(1)
    expect(service['activePrompts'].has(created.id)).toBe(true)

    await expect(
      service.sendMessage(
        created.id,
        'Do not duplicate while delivery is uncertain',
      ),
    ).rejects.toThrow('may already have been accepted')
    await new Promise((resolve) => setTimeout(resolve, 10))
    expect(service.store.get(created.id)?.failedPrompt).toMatchObject({
      content: 'Potentially accepted follow-up',
      uncertain: true,
    })

    client.session.resolvePrompt({
      id: randomUUID(),
      type: 'assistant.message',
      timestamp: new Date().toISOString(),
      parentId: null,
      data: { messageId: 'accepted-response', content: 'accepted once' },
    } as AssistantMessageEvent)
    await vi.waitFor(() => {
      expect(service.store.get(created.id)?.status).toBe('idle')
    })
    expect(service.store.get(created.id)?.failedPrompt).toBeUndefined()
    expect(service.store.get(created.id)?.messages.at(-1)).toMatchObject({
      role: 'assistant',
      content: 'accepted once',
      streaming: false,
    })
    await service.stop()
  })

  it('restores an immediate SDK follow-up when steering is unavailable', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()
    const created = await service.createSession(directory, false)
    await service.sendMessage(created.id, 'Start the investigation')
    Object.defineProperty(client.session, 'send', {
      configurable: true,
      value: undefined,
    })

    await expect(
      service.sendMessage(created.id, 'Steer this turn'),
    ).rejects.toMatchObject({
      message: expect.stringContaining('Use Queue instead'),
      statusCode: 409,
    })
    expect(
      service.store
        .get(created.id)
        ?.messages.some((message) => message.content === 'Steer this turn'),
    ).toBe(false)

    client.session.resolvePrompt()
    await service.stop()
  })

  it('processes queued prompts in FIFO order', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const store = new SessionStore(path.join(directory, 'state'))
    const service = new AgentService(
      store,
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()
    await service.createSession(directory)
    await service.sendMessage(client.session.sessionId, 'first')
    const queued = await service.sendMessage(
      client.session.sessionId,
      'second',
      true,
    )
    expect(queued.queuedCount).toBe(1)

    client.session.resolvePrompt()
    await Promise.resolve()
    await service.sendMessage(client.session.sessionId, 'third', true)
    for (let attempt = 0; attempt < 20; attempt += 1) {
      if (client.session.sentPrompts.length === 2) {
        break
      }
      await new Promise((resolve) => setTimeout(resolve, 5))
    }

    expect(client.session.sentPrompts).toEqual(['first', 'second'])
    expect(store.get(client.session.sessionId)?.queuedCount).toBe(1)
    client.session.resolvePrompt()
    for (let attempt = 0; attempt < 20; attempt += 1) {
      if (client.session.sentPrompts.length === 3) {
        break
      }
      await new Promise((resolve) => setTimeout(resolve, 5))
    }
    expect(client.session.sentPrompts).toEqual(['first', 'second', 'third'])
    expect(store.get(client.session.sessionId)?.queuedCount).toBe(0)
    client.session.resolvePrompt()
    for (let attempt = 0; attempt < 20; attempt += 1) {
      if (store.get(client.session.sessionId)?.status === 'idle') {
        break
      }
      await new Promise((resolve) => setTimeout(resolve, 5))
    }
    await service.stop()
  })

  it('removes a selected queued prompt before it runs', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()
    await service.createSession(directory)
    await service.sendMessage(client.session.sessionId, 'first')
    const withSecond = await service.sendMessage(
      client.session.sessionId,
      'second',
      true,
    )
    const withThird = await service.sendMessage(
      client.session.sessionId,
      'third',
      true,
    )
    const second = withSecond.queuedPrompts?.[0]
    expect(second).toBeDefined()
    expect(withThird.queuedPrompts?.map((prompt) => prompt.content)).toEqual([
      'second',
      'third',
    ])

    const removed = await service.removeQueuedPrompt(
      client.session.sessionId,
      second!.id,
    )
    expect(removed.prompt.content).toBe('second')
    expect(removed.session.queuedPrompts?.map((prompt) => prompt.content)).toEqual(
      ['third'],
    )
    client.session.resolvePrompt()
    for (let attempt = 0; attempt < 20; attempt += 1) {
      if (client.session.sentPrompts.length === 2) {
        break
      }
      await new Promise((resolve) => setTimeout(resolve, 5))
    }
    expect(client.session.sentPrompts).toEqual(['first', 'third'])
    client.session.resolvePrompt()
    for (let attempt = 0; attempt < 20; attempt += 1) {
      if (service.store.get(client.session.sessionId)?.status === 'idle') {
        break
      }
      await new Promise((resolve) => setTimeout(resolve, 5))
    }
    await service.stop()
  })

  it('runs safe commands immediately and requires unsafe commands to queue', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()
    await service.createSession(directory)
    await service.sendMessage(client.session.sessionId, 'working')

    await expect(
      service.executeCommand(client.session.sessionId, '/model fixture-model'),
    ).rejects.toThrow('must be queued')
    await service.executeCommand(client.session.sessionId, '/usage')
    const planned = await service.executeCommand(
      client.session.sessionId,
      '/plan next',
    )
    expect(planned.queuedCount).toBe(1)
    expect(client.session.invokedCommands).toEqual(['usage', 'plan'])

    client.session.resolvePrompt()
    for (let attempt = 0; attempt < 20; attempt += 1) {
      if (client.session.sentPrompts.length === 2) {
        break
      }
      await new Promise((resolve) => setTimeout(resolve, 5))
    }
    expect(client.session.sentPrompts).toEqual([
      'working',
      'Create the requested plan',
    ])
    client.session.resolvePrompt()
    await new Promise((resolve) => setTimeout(resolve, 10))
    await service.stop()
  })

  it('routes external-session prompts and aliases to the owning terminal', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    client.nextSessionList = Promise.resolve([
      {
        sessionId: client.session.sessionId,
        startTime: new Date(),
        modifiedTime: new Date(),
        summary: 'External session',
        isRemote: false,
        context: { workingDirectory: directory },
      },
    ])
    const terminal = {
      has: vi.fn(async () => true),
      send: vi.fn(async () => true),
      cancel: vi.fn(async () => true),
    }
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [
        {
          id: client.session.sessionId,
          cwd: directory,
          title: 'External session',
          updatedAt: new Date().toISOString(),
        },
      ],
      async () => undefined,
      async () => [],
      async () => undefined,
      terminal,
    )
    await service.start()

    const sent = await service.sendMessage(
      client.session.sessionId,
      'hello terminal',
    )
    await service.executeCommand(
      client.session.sessionId,
      '/aa on',
    )
    await service.executeCommand(
      client.session.sessionId,
      '/usage',
      true,
    )
    await service.sendMessage(
      client.session.sessionId,
      'replace terminal draft',
      false,
      undefined,
      true,
    )
    await service.executeCommand(
      client.session.sessionId,
      '/usage',
      false,
      undefined,
      true,
    )

    expect(terminal.send).toHaveBeenNthCalledWith(
      1,
      client.session.sessionId,
      'hello terminal',
      false,
      { confirm: expect.any(Function) },
    )
    expect(terminal.send).toHaveBeenNthCalledWith(
      2,
      client.session.sessionId,
      '/allow-all on',
      false,
      { allowDuringAgentExecution: true, confirm: expect.any(Function) },
    )
    expect(terminal.send).toHaveBeenNthCalledWith(
      3,
      client.session.sessionId,
      '/usage',
      false,
      { allowDuringAgentExecution: true, confirm: expect.any(Function) },
    )
    expect(terminal.send).toHaveBeenNthCalledWith(
      4,
      client.session.sessionId,
      'replace terminal draft',
      false,
      { replaceExistingInput: true, confirm: expect.any(Function) },
    )
    expect(terminal.send).toHaveBeenNthCalledWith(
      5,
      client.session.sessionId,
      '/usage',
      false,
      {
        allowDuringAgentExecution: true,
        replaceExistingInput: true,
        confirm: expect.any(Function),
      },
    )
    expect(sent).toMatchObject({
      activity: 'Sent to terminal',
    })
    expect(
      service.store.get(client.session.sessionId)?.queuedCount ?? 0,
    ).toBe(0)
    expect(client.session.sentPrompts).toEqual([])
    await service.stop()
  })

  describe('the Copilot CLI startup probe', () => {
    async function probeService(probeStartup: (id: string, cwd: string) => Promise<void>) {
      const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-probe-'))
      directories.push(directory)
      vi.stubEnv('COPILOT_HOME', path.join(directory, 'copilot-home'))
      const terminal = {
        has: vi.fn(async () => false),
        send: vi.fn(async () => true),
        cancel: vi.fn(async () => false),
        probeStartup: vi.fn(probeStartup),
      }
      const client = new FakeCopilotClient()
      client.models = [configurableModel()]
      const service = new AgentService(
        new SessionStore(path.join(directory, 'state')),
        client,
        async () => [],
        async () => undefined,
        async () => [],
        async () => undefined,
        terminal,
      )
      await service.start()
      return { service, terminal, directory }
    }
    const sessionFiles = (directory: string, id: string) =>
      path.join(directory, 'copilot-home', 'session-state', id)

    it.each([
      ['passes', undefined],
      ['fails', new Error('Copilot did not become ready for terminal input')],
    ])('never offers the probe as a session and removes its files when it %s', async (_name, failure) => {
      let probed: string | undefined
      let retiredDuringProbe = false
      const { service, terminal, directory } = await probeService(async (id) => {
        probed = id
        retiredDuringProbe = service.store.isRetiredSession(id)
        await mkdir(sessionFiles(directory, id), { recursive: true })
        if (failure) throw failure
      })

      const probing = service.probeTerminalStartup('/canary/workspace')
      if (failure) await expect(probing).rejects.toBe(failure)
      else await expect(probing).resolves.toBeUndefined()

      expect(terminal.probeStartup).toHaveBeenCalledWith(probed, '/canary/workspace', undefined)
      expect(retiredDuringProbe).toBe(true)
      expect(service.store.isRetiredSession(probed!)).toBe(true)
      await expect(stat(sessionFiles(directory, probed!))).rejects.toMatchObject({ code: 'ENOENT' })
      expect(service.store.get(probed!)).toBeUndefined()
      await service.stop()
    })

    it('rejects an invalid canary session ID before launching or retiring it', async () => {
      const { service, terminal } = await probeService(async () => undefined)
      try {
        await expect(service.probeTerminalStartup('/canary/workspace', undefined, 'not-a-uuid'))
          .rejects.toThrow('Invalid CLI canary session ID')
        expect(terminal.probeStartup).not.toHaveBeenCalled()
        expect(service.store.isRetiredSession('not-a-uuid')).toBe(false)
      } finally {
        await service.stop()
      }
    })

    it('removes a leftover probe\'s files only when it was retired as a probe', async () => {
      const leftover = randomUUID()
      const unrelated = randomUUID()
      const { service, terminal, directory } = await probeService(async () => undefined)
      const endLeftoverProbes = vi.fn(async (
        _workspaces: string, ownsProbe: (id: string) => boolean, onRetired?: (id: string) => Promise<void>,
      ) => {
        expect(ownsProbe(leftover)).toBe(true)
        expect(ownsProbe(unrelated)).toBe(false)
        await onRetired?.(leftover)
        await onRetired?.(unrelated)
        return [leftover, unrelated]
      })
      Object.assign(terminal, { endLeftoverProbes })
      await service.store.retireSessionIds([leftover])
      for (const id of [leftover, unrelated]) await mkdir(sessionFiles(directory, id), { recursive: true })

      const workspaces = path.join(directory, 'cli-canary')
      await service.retireLeftoverTerminalProbes(workspaces)

      await expect(stat(sessionFiles(directory, leftover))).rejects.toMatchObject({ code: 'ENOENT' })
      await expect(stat(sessionFiles(directory, unrelated))).resolves.toBeDefined()
      await service.endTerminalProbes(workspaces)
      expect(endLeftoverProbes.mock.calls.map(([dir]) => dir)).toEqual([workspaces, workspaces])
      await service.stop()
    })

    it('publishes an alert that asks to be notified', async () => {
      const { service } = await probeService(async () => undefined)
      const events: ServerEvent[] = []
      service.on('event', (event) => events.push(event))

      service.publishAlert('Copilot CLI 1.0.98 needs attention')

      expect(events).toEqual([
        { type: 'error', message: 'Copilot CLI 1.0.98 needs attention', notify: true },
      ])
      await service.stop()
    })
  })

  describe('a terminal whose footer stopped offering the interrupt key', () => {
    const turn = (...types: string[]) =>
      types.map((type) => ({
        id: randomUUID(), type, data: {}, parentId: null,
        timestamp: new Date().toISOString(),
      })) as unknown as SessionEvent[]
    const prompt = (footer: string) => [
      ' /work/project                                      Session: 0 AIC used',
      '────────────────────────────────────────────────────────────',
      '❯',
      '────────────────────────────────────────────────────────────',
      footer,
    ].join('\n')
    const reworded = prompt(' ◉ Working · 52.1 KiB · esc to stop')
    const idle = prompt(' ← open sidebar · / commands · ? help · tab next tab        ctrl+t show reasoning · GPT-6 Astra · 1M context')

    async function terminalService(pane: string, events: () => SessionEvent[]) {
      const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-turn-log-'))
      directories.push(directory)
      const client = new FakeCopilotClient()
      const terminal = {
        has: vi.fn(async () => true),
        send: vi.fn(async () => true),
        cancel: vi.fn(async (_id: string, _options?: TerminalCancelOptions) => true),
        capture: vi.fn(async () => pane),
        inputReady: vi.fn(async () => true),
      }
      const service = new AgentService(
        new SessionStore(path.join(directory, 'state')),
        client,
        async () => [{
          id: client.session.sessionId,
          cwd: directory,
          title: 'External session',
          updatedAt: new Date().toISOString(),
        }],
        async () => undefined,
        async () => events(),
        async () => undefined,
        terminal,
      )
      await service.start()
      return { service, terminal, id: client.session.sessionId }
    }

    it('lets Stop ask the event log whether a turn is open', async () => {
      let events = turn('assistant.turn_start')
      const { service, terminal, id } = await terminalService(reworded, () => events)

      await service.cancel(id)

      expect(terminal.cancel).toHaveBeenCalledWith(id, { turnOpen: expect.any(Function) })
      const { turnOpen } = terminal.cancel.mock.calls[0][1]!
      expect(await turnOpen!()).toBe(true)
      events = turn('assistant.turn_start', 'assistant.turn_end')
      expect(await turnOpen!()).toBe(false)
      events = turn('assistant.turn_start', 'tool.execution_start')
      expect(await turnOpen!()).toBe(true)
      await service.stop()
    })

    it('reads an unreadable event log as no turn open', async () => {
      const { service, terminal, id } = await terminalService(reworded, () => {
        throw new Error('EACCES')
      })

      await service.cancel(id)

      const { turnOpen } = terminal.cancel.mock.calls[0][1]!
      expect(await turnOpen!()).toBe(false)
      await service.stop()
    })

    it.each([
      ['a pane it cannot read, with a turn open', reworded, turn('assistant.turn_start'), true],
      ['a pane it cannot read, with no turn open', reworded, turn('assistant.turn_start', 'assistant.turn_end'), false],
      ['an idle pane it knows, whatever the log says', idle, turn('assistant.turn_start'), false],
    ])('sends into %s as working accordingly', async (_name, pane, events, working) => {
      const { service, terminal, id } = await terminalService(pane, () => events)

      await service.sendMessage(id, 'hello terminal')

      expect(terminal.send).toHaveBeenCalledWith(
        id,
        'hello terminal',
        false,
        {
          ...(working ? { allowDuringAgentExecution: true, onSubmitted: expect.any(Function) } : {}),
          confirm: expect.any(Function),
        },
      )
      await service.stop()
    })
  })

  it('keeps a running tmux steer behind older queued work', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    client.nextSessionList = Promise.resolve([
      {
        sessionId: client.session.sessionId,
        startTime: new Date(),
        modifiedTime: new Date(),
        summary: 'External session',
        isRemote: false,
        context: { workingDirectory: directory },
      },
    ])
    const terminal = {
      has: vi.fn(async () => true),
      send: vi.fn(async () => true),
      cancel: vi.fn(async () => true),
      capture: vi.fn(async () => [
        '╻▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄',
        '┃',
        '╹▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀',
        ' ◉ Working · esc interrupt',
      ].join('\n')),
    }
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [
        {
          id: client.session.sessionId,
          cwd: directory,
          title: 'External session',
          updatedAt: new Date().toISOString(),
        },
      ],
      async () => undefined,
      async () => [],
      async () => undefined,
      terminal,
    )
    await service.start()
    await service.store.update(client.session.sessionId, (session) => {
      session.status = 'running'
      session.activity = 'Working in terminal'
      session.queuedPrompts = [{
        id: randomUUID(),
        content: 'Run this after the current turn',
        createdAt: new Date().toISOString(),
      }]
      session.queuedCount = 1
    })

    await service.sendMessage(
      client.session.sessionId,
      'Focus on the queue race first',
    )

    expect(terminal.send).not.toHaveBeenCalled()
    expect(client.session.sentPrompts).toEqual([])
    expect(
      service.store.get(client.session.sessionId)?.queuedPrompts,
    ).toMatchObject([
      { content: 'Run this after the current turn' },
      { content: 'Focus on the queue race first', steer: true },
    ])
    await service.stop()
  })

  it.each([
    ['behind a waiting queue', true, 'v1'],
    ['on an empty queue', false, 'v1'],
  ] as const)('queues a steer the busy terminal could not take yet, %s', async (_name, waiting, logVersion) => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    client.nextSessionList = Promise.resolve([{
      sessionId: client.session.sessionId, startTime: new Date(), modifiedTime: new Date(),
      summary: 'External session', isRemote: false, context: { workingDirectory: directory },
    }])
    const terminal = {
      has: vi.fn(async () => true),
      send: vi.fn(async () => {
        throw Object.assign(new Error('The terminal is not ready for this input.'), {
          statusCode: 409, uncertainDelivery: false, reasonCode: 'terminal-not-ready.steer',
        })
      }),
      cancel: vi.fn(async () => true),
      capture: vi.fn(async () => ' ◉ Working · esc interrupt'),
    }
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')), client,
      async () => [{ id: client.session.sessionId, cwd: directory, title: 'External session', updatedAt: new Date().toISOString() }],
      async () => undefined, async () => [], async () => logVersion, terminal,
    )
    await service.start()
    await service.store.update(client.session.sessionId, (session) => {
      session.status = 'running'
      session.activity = 'Working in terminal'
      if (waiting) {
        session.queuedPrompts = [{ id: randomUUID(), content: 'Older queued prompt', createdAt: new Date().toISOString() }]
        session.queuedCount = 1
      }
    })
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    try {
      const sent = await service.sendMessage(client.session.sessionId, 'Steer when you can')
      if (waiting) {
        expect(terminal.send).not.toHaveBeenCalled()
      } else {
        expect(terminal.send).toHaveBeenCalledOnce()
        expect(terminal.send).toHaveBeenCalledWith(
          client.session.sessionId, 'Steer when you can', false,
          { allowDuringAgentExecution: true, confirm: expect.any(Function), onSubmitted: expect.any(Function) },
        )
      }
      const expected = [
        ...(waiting ? [{ content: 'Older queued prompt' }] : []),
        { content: 'Steer when you can', steer: true },
      ]
      expect(sent.queuedPrompts).toMatchObject(expected)
      expect(service.store.get(client.session.sessionId)?.queuedPrompts).toMatchObject(expected)
      expect(client.session.sentPrompts).toEqual([])
    } finally {
      warn.mockRestore()
      await service.stop()
    }
  })

  it.each([
    ['a refusal for another reason', { statusCode: 409, uncertainDelivery: false }],
    ['a not-ready refusal that may have typed', { statusCode: 409, uncertainDelivery: true, reasonCode: 'terminal-not-ready.steer' }],
  ])('does not queue a steer after %s', async (_name, fields) => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    client.nextSessionList = Promise.resolve([{
      sessionId: client.session.sessionId, startTime: new Date(), modifiedTime: new Date(),
      summary: 'External session', isRemote: false, context: { workingDirectory: directory },
    }])
    const terminal = {
      has: vi.fn(async () => true),
      send: vi.fn(async () => {
        throw Object.assign(new Error('Refused'), fields)
      }),
      cancel: vi.fn(async () => true),
      capture: vi.fn(async () => ' ◉ Working · esc interrupt'),
    }
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')), client,
      async () => [{ id: client.session.sessionId, cwd: directory, title: 'External session', updatedAt: new Date().toISOString() }],
      async () => undefined, async () => [], async () => 'v1', terminal,
    )
    await service.start()
    await service.store.update(client.session.sessionId, (session) => {
      session.status = 'running'
      session.activity = 'Working in terminal'
    })
    try {
      await expect(service.sendMessage(client.session.sessionId, 'Steer now'))
        .rejects.toMatchObject({ statusCode: 409 })
      expect(terminal.send).toHaveBeenCalledTimes(1)
      expect(service.store.get(client.session.sessionId)?.queuedPrompts ?? []).toEqual([])
    } finally {
      await service.stop()
    }
  })

  describe('a steer the busy terminal could not take yet', () => {
    const notReady = () => Object.assign(new Error('The terminal is not ready for this input.'), {
      statusCode: 409, uncertainDelivery: false, reasonCode: 'terminal-not-ready.steer',
    })
    const noComposer = ' ◉ Working · esc interrupt'
    const composerBack = [
      '╻▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄',
      '┃',
      '╹▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀',
      ' ◉ Working · esc interrupt',
    ].join('\n')

    async function busyTerminal(
      sends: Array<() => boolean | Promise<boolean>>,
      options: { olderQueued?: boolean } = {},
    ) {
      const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
      directories.push(directory)
      const client = new FakeCopilotClient()
      client.nextSessionList = Promise.resolve([{
        sessionId: client.session.sessionId, startTime: new Date(), modifiedTime: new Date(),
        summary: 'External session', isRemote: false, context: { workingDirectory: directory },
      }])
      const pane = { current: noComposer }
      let call = 0
      const terminal = {
        has: vi.fn(async () => true),
        send: vi.fn(async () => {
          const next = sends[Math.min(call, sends.length - 1)]
          call += 1
          return next()
        }),
        sendWhenIdle: vi.fn(async () => true),
        cancel: vi.fn(async () => true),
        capture: vi.fn(async () => pane.current),
      }
      const service = new AgentService(
        new SessionStore(path.join(directory, 'state')), client,
        async () => [{ id: client.session.sessionId, cwd: directory, title: 'External session', updatedAt: new Date().toISOString() }],
        async () => undefined, async () => [], async () => 'v1', terminal,
      )
      await service.start()
      await service.store.update(client.session.sessionId, (session) => {
        session.status = 'running'
        session.activity = 'Working in terminal'
        if (options.olderQueued) {
          session.queuedPrompts = [{ id: randomUUID(), content: 'Older queued prompt', createdAt: new Date().toISOString() }]
          session.queuedCount = 1
        }
      })
      const errors: unknown[] = []
      service.on('event', (event: { type: string }) => {
        if (event.type === 'error') errors.push(event)
      })
      return { service, terminal, pane, errors, sessionId: client.session.sessionId, client }
    }

    const steerSend = (sessionId: string, content: string) =>
      [sessionId, content, false, { allowDuringAgentExecution: true, confirm: expect.any(Function), onSubmitted: expect.any(Function) }]

    // A runnable steer re-arms its look in 250 ms; anything else waits 750 ms
    // or for the watcher. Tests read the delay of the retry timer the service
    // armed, so the fast path is proved without a wall-clock bound that a
    // loaded host can miss; deliveries then get the usual 10 s.
    const STEER_RETRY_MS = 250
    const delivered = { interval: 25, timeout: 10_000 }
    function retryDelays() {
      const setTimer = globalThis.setTimeout
      let firing: NodeJS.Timeout | undefined
      const restores: Array<() => void> = []
      // Pass-through, but records which timer is firing so a wake can be
      // traced to the session's own retry timer rather than another caller.
      const arm = vi.spyOn(globalThis, 'setTimeout').mockImplementation(((
        callback: (...args: unknown[]) => void,
        ms?: number,
        ...args: unknown[]
      ) => {
        const handle: NodeJS.Timeout = setTimer((...fired: unknown[]) => {
          firing = handle
          try {
            callback(...fired)
          } finally {
            firing = undefined
          }
        }, ms, ...args)
        return handle
      }) as typeof setTimeout)
      const retryTimers = (service: AgentService) =>
        Reflect.get(service, 'terminalQueueRetryTimers') as Map<string, NodeJS.Timeout>
      return {
        /** Marks a point; `armed` then ignores timers armed before it. */
        mark: () => arm.mock.calls.length,
        armed(service: AgentService, sessionId: string, since = 0) {
          const timer = retryTimers(service).get(sessionId)
          const index = timer === undefined
            ? -1
            : arm.mock.results.findIndex((result) => result.value === timer)
          return index < since ? undefined : arm.mock.calls[index]?.[1]
        },
        /** Marks taken each time the session's retry timer wakes its queue. */
        timerWakes(service: AgentService, sessionId: string) {
          const marks: number[] = []
          const target = service as unknown as { wakeTerminalQueue: (id: string) => void }
          const wake = target.wakeTerminalQueue
          const spy = vi.spyOn(target, 'wakeTerminalQueue').mockImplementation(function (
            this: unknown,
            id: string,
          ) {
            if (id === sessionId && firing !== undefined && firing === retryTimers(service).get(id)) {
              marks.push(arm.mock.calls.length)
            }
            return wake.call(this, id)
          })
          restores.push(() => spy.mockRestore())
          return marks
        },
        restore() {
          for (const restore of restores.splice(0)) restore()
          arm.mockRestore()
        },
      }
    }

    it('marks it as a steer and types it into the turn once the composer is back', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const { service, terminal, pane, errors, sessionId, client } = await busyTerminal([
        () => { throw notReady() },
        () => true,
      ])
      const retry = retryDelays()
      try {
        const sent = await service.sendMessage(sessionId, 'Steer when you can')
        expect(sent.queuedPrompts).toMatchObject([{ content: 'Steer when you can', steer: true }])
        // The refusal itself arms the fast look, before any later wake can.
        expect(retry.armed(service, sessionId)).toBe(STEER_RETRY_MS)
        // Still no composer: nothing more is typed.
        await new Promise((resolve) => setTimeout(resolve, 100))
        expect(terminal.send).toHaveBeenCalledTimes(1)

        pane.current = composerBack
        await vi.waitFor(() => expect(terminal.send).toHaveBeenCalledTimes(2), delivered)
        expect(terminal.send.mock.calls[1]).toEqual(steerSend(sessionId, 'Steer when you can'))
        expect(terminal.sendWhenIdle).not.toHaveBeenCalled()
        await vi.waitFor(() => {
          const stored = service.store.get(sessionId)
          expect(stored?.queuedPrompts ?? []).toEqual([])
          expect(service.store.terminalQueueDispatch(sessionId)).toBeUndefined()
          expect(stored?.failedPrompt).toBeUndefined()
        }, { timeout: 5_000 })
        // The turn it steered is still the one running.
        expect(service.store.get(sessionId)?.status).toBe('running')
        await new Promise((resolve) => setTimeout(resolve, 1_600))
        expect(terminal.send).toHaveBeenCalledTimes(2)
        expect(errors).toEqual([])
        expect(client.session.sentPrompts).toEqual([])
      } finally {
        warn.mockRestore()
        await service.stop()
        retry.restore()
      }
    })

    it('keeps a later steer behind the retained runnable head', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const { service, terminal, pane, sessionId } = await busyTerminal([
        () => { throw notReady() },
        () => true,
        () => true,
      ])
      try {
        await service.sendMessage(sessionId, 'First retained steer')
        pane.current = composerBack

        const second = await service.sendMessage(sessionId, 'Second steer')

        expect(terminal.send.mock.calls).not.toContainEqual(
          steerSend(sessionId, 'Second steer'),
        )
        expect(second.queuedPrompts).toMatchObject([
          { content: 'First retained steer', steer: true },
          { content: 'Second steer', steer: true },
        ])
        await vi.waitFor(
          () => expect(terminal.send).toHaveBeenCalledTimes(3),
          { interval: 25, timeout: 1_000 },
        )
        expect(terminal.send.mock.calls.slice(1)).toEqual([
          steerSend(sessionId, 'First retained steer'),
          steerSend(sessionId, 'Second steer'),
        ])
      } finally {
        warn.mockRestore()
        await service.stop()
      }
    })

    it('keeps an overlapping steer behind a head that is still being retained', async () => {
      let releaseFirstCapture: ((pane: string) => void) | undefined
      const firstCapture = new Promise<string>((resolve) => {
        releaseFirstCapture = resolve
      })
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const { service, terminal, pane, sessionId } = await busyTerminal([
        () => { throw notReady() },
        () => true,
        () => true,
      ])
      terminal.capture
        .mockImplementationOnce(async () => firstCapture)
        .mockImplementation(async () => pane.current)
      try {
        const first = service.sendMessage(sessionId, 'First overlapping steer')
        await vi.waitFor(() => expect(terminal.capture).toHaveBeenCalledTimes(1))

        const second = service.sendMessage(sessionId, 'Second overlapping steer')
        await new Promise<void>((resolve) => setImmediate(resolve))
        expect(terminal.capture).toHaveBeenCalledTimes(1)
        expect(terminal.send).not.toHaveBeenCalled()

        releaseFirstCapture?.(pane.current)
        const [, retained] = await Promise.all([first, second])
        expect(retained.queuedPrompts).toMatchObject([
          { content: 'First overlapping steer', steer: true },
          { content: 'Second overlapping steer', steer: true },
        ])

        pane.current = composerBack
        await vi.waitFor(
          () => expect(terminal.send).toHaveBeenCalledTimes(3),
          { interval: 25, timeout: 1_000 },
        )
        expect(terminal.send.mock.calls.slice(1)).toEqual([
          steerSend(sessionId, 'First overlapping steer'),
          steerSend(sessionId, 'Second overlapping steer'),
        ])
      } finally {
        warn.mockRestore()
        await service.stop()
      }
    })

    it('resends a matching failed prompt ahead of queued followers', async () => {
      const { service, terminal, sessionId } = await busyTerminal([
        () => true,
      ], { olderQueued: true })
      const failedAt = new Date().toISOString()
      try {
        await service.store.update(sessionId, (session) => {
          session.failedPrompt = {
            content: 'Recover this first',
            failedAt,
          }
        })

        const sent = await service.sendMessage(
          sessionId,
          'Recover this first',
          false,
          failedAt,
        )

        expect(terminal.send).toHaveBeenCalledExactlyOnceWith(
          sessionId,
          'Recover this first',
          false,
          { allowDuringAgentExecution: true, confirm: expect.any(Function), onSubmitted: expect.any(Function) },
        )
        expect(sent.failedPrompt).toBeUndefined()
        expect(sent.queuedPrompts).toMatchObject([
          { content: 'Older queued prompt' },
        ])
      } finally {
        await service.stop()
      }
    })

    it('retains a safely refused recovery ahead of queued followers', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const { service, terminal, sessionId } = await busyTerminal([
        () => { throw notReady() },
      ], { olderQueued: true })
      const failedAt = new Date().toISOString()
      try {
        await service.store.update(sessionId, (session) => {
          session.failedPrompt = {
            content: 'Recover this first',
            failedAt,
          }
        })

        const retained = await service.sendMessage(
          sessionId,
          'Recover this first',
          false,
          failedAt,
        )

        expect(terminal.send).toHaveBeenCalledTimes(1)
        expect(retained.failedPrompt).toBeUndefined()
        expect(retained.queuedPrompts).toMatchObject([
          { content: 'Recover this first', steer: true },
          { content: 'Older queued prompt' },
        ])
      } finally {
        warn.mockRestore()
        await service.stop()
      }
    })

    it('queues a stale draft-replacement steer behind older work', async () => {
      const { service, terminal, pane, sessionId } = await busyTerminal([
        () => true,
      ], { olderQueued: true })
      pane.current = composerBack
      try {
        const sent = await service.sendMessage(
          sessionId,
          'Follow the queued work',
          false,
          undefined,
          true,
        )

        expect(terminal.send).not.toHaveBeenCalled()
        expect(sent.queuedPrompts).toMatchObject([
          { content: 'Older queued prompt' },
          { content: 'Follow the queued work', steer: true },
        ])
      } finally {
        await service.stop()
      }
    })

    it('does not replace a terminal draft ahead of older queued work', async () => {
      const { service, terminal, pane, sessionId } = await busyTerminal([
        () => true,
      ], { olderQueued: true })
      pane.current = composerBack.replace('\n┃\n', '\n┃ terminal owner draft\n')
      try {
        await expect(service.sendMessage(
          sessionId,
          'Follow the queued work',
          false,
          undefined,
          true,
        )).rejects.toMatchObject({
          statusCode: 409,
          uncertainDelivery: false,
        })

        expect(terminal.send).not.toHaveBeenCalled()
        expect(service.store.get(sessionId)?.queuedPrompts).toMatchObject([
          { content: 'Older queued prompt' },
        ])
      } finally {
        await service.stop()
      }
    })

    it('does not type it over text already in the composer', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const { service, terminal, pane, sessionId } = await busyTerminal([
        () => { throw notReady() },
        () => true,
      ])
      try {
        await service.sendMessage(sessionId, 'Steer when you can')
        pane.current = composerBack.replace('\n┃\n', '\n┃ something typed in the terminal\n')
        await new Promise((resolve) => setTimeout(resolve, 2_000))
        expect(terminal.send).toHaveBeenCalledTimes(1)
        expect(service.store.get(sessionId)?.queuedPrompts).toMatchObject([{ content: 'Steer when you can', steer: true }])
      } finally {
        warn.mockRestore()
        await service.stop()
      }
    })

    it('releases its retry timer when claim ownership disappears before wake', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const { service, sessionId } = await busyTerminal([
        () => { throw notReady() },
      ])
      try {
        await service.sendMessage(sessionId, 'Steer when you can')
        const claims = Reflect.get(
          service,
          'pendingTerminalQueueClaims',
        ) as Map<string, unknown>
        const timers = Reflect.get(
          service,
          'terminalQueueRetryTimers',
        ) as Map<string, NodeJS.Timeout>
        expect(timers.has(sessionId)).toBe(true)

        claims.delete(sessionId)
        await new Promise((resolve) => setTimeout(resolve, 350))

        expect(timers.has(sessionId)).toBe(false)
      } finally {
        warn.mockRestore()
        await service.stop()
      }
    })

    it.each(['remove', 'reorder', 'edit'] as const)(
      '%s re-arms a fast retry when a queue mutation exposes a runnable steer',
      async (action) => {
        const { service, terminal, pane, sessionId } = await busyTerminal([
          () => true,
        ])
        const ordinary = {
          id: randomUUID(),
          content: 'Ordinary head',
          createdAt: new Date().toISOString(),
        }
        const steer = {
          id: randomUUID(),
          content: 'Retained steer',
          createdAt: new Date().toISOString(),
          steer: true,
        }
        const retry = retryDelays()
        try {
          await service.store.update(sessionId, (session) => {
            session.queuedPrompts = action === 'edit' ? [steer] : [ordinary, steer]
            session.queuedCount = session.queuedPrompts.length
            session.queueState = action === 'edit'
              ? {
                  state: 'error',
                  promptId: steer.id,
                  message: 'The queued prompt was not sent.',
                  updatedAt: new Date().toISOString(),
                }
              : undefined
          })

          const mutated = retry.mark()
          if (action === 'remove') {
            await service.removeQueuedPrompt(sessionId, ordinary.id)
          } else if (action === 'reorder') {
            await service.reorderQueuedPrompts(sessionId, [steer.id, ordinary.id])
          } else {
            await service.updateQueuedPrompt(sessionId, steer.id, 'Edited steer')
          }

          expect(retry.armed(service, sessionId, mutated)).toBe(STEER_RETRY_MS)

          pane.current = composerBack
          await vi.waitFor(() => expect(terminal.send).toHaveBeenCalledWith(
            sessionId,
            action === 'edit' ? 'Edited steer' : 'Retained steer',
            false,
            { allowDuringAgentExecution: true, confirm: expect.any(Function), onSubmitted: expect.any(Function) },
          ), delivered)
        } finally {
          await service.stop()
          retry.restore()
        }
      },
    )

    it('re-arms a fast retry when its wake overlaps another terminal send', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const sending = { current: false }
      const { service, terminal, pane, sessionId } = await busyTerminal([
        () => { throw notReady() },
        () => true,
      ])
      Object.assign(terminal, {
        sending: vi.fn(() => sending.current),
      })
      const retry = retryDelays()
      const wakes = retry.timerWakes(service, sessionId)
      try {
        await service.sendMessage(sessionId, 'Steer after the other send')
        pane.current = composerBack
        const overlap = retry.mark()
        sending.current = true

        // The steer's own timer comes due during the other send and wakes the
        // queue; the look that finds the terminal busy arms another fast one.
        let woke = -1
        await vi.waitFor(() => {
          woke = wakes.find((mark) => mark >= overlap) ?? -1
          expect(woke).toBeGreaterThanOrEqual(overlap)
        }, delivered)
        await vi.waitFor(
          () => expect(retry.armed(service, sessionId, woke)).toBe(STEER_RETRY_MS),
          delivered,
        )

        sending.current = false
        await vi.waitFor(() => expect(terminal.send).toHaveBeenCalledTimes(2), delivered)
      } finally {
        warn.mockRestore()
        await service.stop()
        retry.restore()
      }
    })

    it.each(['capture', 'persistence'] as const)(
      're-arms a fast retry when its wake overlaps pre-send %s',
      async (phase) => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
        const { service, terminal, pane, sessionId } = await busyTerminal([
          () => { throw notReady() },
          () => true,
          () => true,
        ])
        let enterPhase = () => {}
        let releasePhase = () => {}
        const enteredPhase = new Promise<void>((resolve) => { enterPhase = resolve })
        const phaseGate = new Promise<void>((resolve) => { releasePhase = resolve })
        let restorePersistence: (() => void) | undefined
        let second: Promise<unknown> | undefined
        const retry = retryDelays()
        const timers = Reflect.get(
          service,
          'terminalQueueRetryTimers',
        ) as Map<string, NodeJS.Timeout>
        const wakes = retry.timerWakes(service, sessionId)
        try {
          await service.sendMessage(sessionId, 'First retained steer')

          if (phase === 'capture') {
            terminal.capture.mockImplementationOnce(async () => {
              enterPhase()
              await phaseGate
              return pane.current
            })
          } else {
            const enqueuePrompt = service.store.enqueuePrompt.bind(service.store)
            const spy = vi.spyOn(service.store, 'enqueuePrompt').mockImplementation(async (...args) => {
              enterPhase()
              await phaseGate
              return enqueuePrompt(...args)
            })
            restorePersistence = () => spy.mockRestore()
          }

          const before = wakes.length
          second = service.sendMessage(sessionId, 'Second retained steer')
          await enteredPhase
          // The retained head's own timer comes due inside that phase.
          await vi.waitFor(() => expect(wakes.length).toBeGreaterThan(before), delivered)
          if (phase === 'capture') {
            // Its look finds the send holding the terminal and arms another
            // fast one while the capture is still held.
            await vi.waitFor(
              () => expect(retry.armed(service, sessionId, wakes[before])).toBe(STEER_RETRY_MS),
              delivered,
            )
          } else {
            // The enqueue holds queue serialization, so the fired timer keeps
            // the session's retry until its wake can look again.
            expect(timers.has(sessionId)).toBe(true)
          }

          const released = retry.mark()
          releasePhase()
          await second
          restorePersistence?.()
          restorePersistence = undefined
          await vi.waitFor(
            () => expect(retry.armed(service, sessionId, released)).toBe(STEER_RETRY_MS),
            delivered,
          )
          pane.current = composerBack
          await vi.waitFor(() => expect(terminal.send).toHaveBeenCalledTimes(3), delivered)
          expect(terminal.send.mock.calls.slice(1)).toEqual([
            steerSend(sessionId, 'First retained steer'),
            steerSend(sessionId, 'Second retained steer'),
          ])
        } finally {
          releasePhase()
          restorePersistence?.()
          await second?.catch(() => undefined)
          warn.mockRestore()
          await service.stop()
          retry.restore()
        }
      },
    )

    it.each([
      ['typed', composerBack.replace('\n┃\n', '\n┃ terminal owner draft\n')],
      ['unreadable', ''],
    ])('restores a fast steer wake after restart when the composer is %s', async (_kind, blockedPane) => {
      const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-steer-restart-'))
      directories.push(directory)
      const sessionId = randomUUID()
      const stateDirectory = path.join(directory, 'state')
      const store = new SessionStore(stateDirectory)
      await store.initialize()
      await store.create({
        id: sessionId,
        cwd: directory,
        title: 'Recovered steer',
        updatedAt: new Date().toISOString(),
        status: 'running',
        isOpen: true,
        queuedCount: 1,
        queuedPrompts: [{
          id: randomUUID(),
          content: 'Retained across restart',
          createdAt: new Date().toISOString(),
          steer: true,
        }],
        messages: [],
      }, { managedOpen: true, backend: 'terminal' })
      const client = new FakeCopilotClient()
      client.models = [configurableModel()]
      client.nextSessionList = Promise.resolve([{
        sessionId,
        startTime: new Date(),
        modifiedTime: new Date(),
        summary: 'Recovered steer',
        isRemote: false,
        context: { workingDirectory: directory },
      }])
      let currentPane = blockedPane
      const events = [
        {
          type: 'user.message',
          id: 'user-1',
          parentId: null,
          timestamp: '2026-07-22T00:00:00.000Z',
          data: { content: 'Keep working' },
        },
        {
          type: 'assistant.turn_start',
          id: 'turn-1',
          parentId: 'user-1',
          timestamp: '2026-07-22T00:00:00.100Z',
          data: { turnId: '0' },
        },
      ] as SessionEvent[]
      const terminal = {
        create: vi.fn(async () => ({ sessionName: 'agentic-remote', windowId: '@1' })),
        has: vi.fn(async () => true),
        send: vi.fn(async () => true),
        cancel: vi.fn(async () => true),
        capture: vi.fn(async () => currentPane),
      }
      const service = new AgentService(
        new SessionStore(stateDirectory),
        client,
        async () => [{
          id: sessionId,
          cwd: directory,
          title: 'Recovered steer',
          updatedAt: new Date().toISOString(),
        }],
        async () => undefined,
        async () => events,
        async () => 'events-1',
        terminal,
      )
      const retry = retryDelays()
      try {
        await service.start()
        expect(terminal.send).not.toHaveBeenCalled()
        expect({
          status: service.listSessions().find((session) => session.id === sessionId)?.status,
          startup: (
            Reflect.get(service, 'startupTerminalQueues') as Set<string>
          ).has(sessionId),
          claim: (
            Reflect.get(service, 'pendingTerminalQueueClaims') as Map<string, unknown>
          ).has(sessionId),
          retryMs: retry.armed(service, sessionId),
        }).toEqual({
          status: 'running',
          startup: true,
          claim: true,
          retryMs: STEER_RETRY_MS,
        })

        currentPane = composerBack
        await vi.waitFor(
          () => expect(terminal.send).toHaveBeenCalledWith(
            sessionId,
            'Retained across restart',
            false,
            { allowDuringAgentExecution: true, confirm: expect.any(Function), onSubmitted: expect.any(Function) },
          ),
          delivered,
        )
      } finally {
        await service.stop()
        retry.restore()
      }
    })

    it('stays behind an older queued prompt, then steers the turn that prompt starts', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const { service, terminal, pane, errors, sessionId } = await busyTerminal([
        () => { throw notReady() },
        () => true,
      ], { olderQueued: true })
      try {
        await service.sendMessage(sessionId, 'Steer when you can')
        pane.current = composerBack
        await new Promise((resolve) => setTimeout(resolve, 2_000))
        expect(terminal.send).not.toHaveBeenCalled()
        expect(terminal.sendWhenIdle).not.toHaveBeenCalled()
        expect(service.store.get(sessionId)?.queuedPrompts).toMatchObject([
          { content: 'Older queued prompt' },
          { content: 'Steer when you can', steer: true },
        ])

        // The turn ends; the older prompt starts the next one.
        pane.current = composerBack.replace(' ◉ Working · esc interrupt', ' / commands')
        terminal.sendWhenIdle.mockImplementationOnce(async () => {
          pane.current = noComposer
          return true
        })
        await service.store.update(sessionId, (session) => {
          session.status = 'idle'
          session.activity = undefined
        })
        await vi.waitFor(() => expect(terminal.sendWhenIdle).toHaveBeenCalledExactlyOnceWith(
          sessionId, 'Older queued prompt', queueDeliveryOptions,
        ), { timeout: 5_000 })
        await vi.waitFor(() => expect(service.store.get(sessionId)?.queuedPrompts).toMatchObject([
          { content: 'Steer when you can', steer: true },
        ]), { timeout: 5_000 })
        expect(service.store.get(sessionId)?.status).toBe('running')

        // That turn shows its composer: the steer goes in without waiting for it to end.
        pane.current = composerBack
        await vi.waitFor(() => expect(terminal.send).toHaveBeenCalledTimes(2), { timeout: 5_000 })
        expect(terminal.send.mock.calls[1]).toEqual(steerSend(sessionId, 'Steer when you can'))
        await vi.waitFor(() => expect(service.store.get(sessionId)?.queuedPrompts ?? []).toEqual([]), { timeout: 5_000 })
        expect(terminal.sendWhenIdle).toHaveBeenCalledOnce()
        expect(errors).toEqual([])
      } finally {
        warn.mockRestore()
        await service.stop()
      }
    })

    // Ctrl+Q leaves a queued message in Copilot's own queue when a turn starts
    // after the last reading. Until its start is logged its handoff stays, so
    // the next message sent says so and quotes it.
    it('quotes a queued message whose start was never logged when the next one is sent', async () => {
      const { service, terminal, pane, sessionId } = await busyTerminal([() => true], { olderQueued: true })
      try {
        pane.current = composerBack.replace(' ◉ Working · esc interrupt', ' / commands')
        terminal.sendWhenIdle.mockImplementationOnce(async () => {
          pane.current = composerBack
          return true
        })
        await service.store.update(sessionId, (session) => {
          session.status = 'idle'
          session.activity = undefined
        })
        // The turn's end in the event log would wake the queue.
        ;(service as unknown as { wakeTerminalQueue: (id: string) => void }).wakeTerminalQueue(sessionId)
        await vi.waitFor(() => expect(terminal.sendWhenIdle).toHaveBeenCalledExactlyOnceWith(
          sessionId, 'Older queued prompt', queueDeliveryOptions,
        ), { timeout: 5_000 })
        await vi.waitFor(() => {
          expect(service.store.get(sessionId)?.queuedPrompts ?? []).toEqual([])
          expect(service.store.terminalQueueDispatch(sessionId)).toBeUndefined()
          expect(service.store.terminalHandoff(sessionId)).toMatchObject({ content: 'Older queued prompt' })
        }, { timeout: 5_000 })

        await service.sendMessage(sessionId, 'Next message')
        expect(terminal.send.mock.calls.map((call) => call.slice(0, 2))).toEqual([[sessionId, 'Next message']])
        expect(service.store.get(sessionId)?.messages.filter((message) => message.role === 'notice')).toEqual([
          expect.objectContaining({
            content: 'The previous message was delivered, but its start had not been confirmed when another message was sent. Check the conversation before sending it again.\n\nOlder queued prompt',
          }),
        ])
      } finally {
        await service.stop()
      }
    })

    it('puts it back quietly when the composer goes again before it is typed', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const { service, terminal, pane, errors, sessionId } = await busyTerminal([
        () => { throw notReady() },
        () => { throw notReady() },
        () => true,
      ])
      try {
        await service.sendMessage(sessionId, 'Steer when you can')
        pane.current = composerBack
        await vi.waitFor(() => expect(terminal.send).toHaveBeenCalledTimes(3), { timeout: 8_000 })
        await vi.waitFor(() => expect(service.store.get(sessionId)?.queuedPrompts ?? []).toEqual([]), { timeout: 5_000 })
        expect(service.store.get(sessionId)?.failedPrompt).toBeUndefined()
        expect(errors).toEqual([])
      } finally {
        warn.mockRestore()
        await service.stop()
      }
    })

    it('never types it twice when delivery is uncertain', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const { service, terminal, pane, sessionId } = await busyTerminal([
        () => { throw notReady() },
        () => { throw Object.assign(new Error('The paste may have landed'), { statusCode: 500, uncertainDelivery: true }) },
        () => true,
      ])
      try {
        await service.sendMessage(sessionId, 'Steer when you can')
        pane.current = composerBack
        await vi.waitFor(() => expect(terminal.send).toHaveBeenCalledTimes(2), { timeout: 5_000 })
        await vi.waitFor(() => expect(service.store.get(sessionId)?.failedPrompt).toMatchObject({
          content: 'Steer when you can', uncertain: true,
        }), { timeout: 5_000 })
        await new Promise((resolve) => setTimeout(resolve, 2_000))
        expect(terminal.send).toHaveBeenCalledTimes(2)
        expect(service.store.get(sessionId)?.queuedPrompts ?? []).toEqual([])
      } finally {
        warn.mockRestore()
        await service.stop()
      }
    })
  })

  it('sends an explicit enqueue immediately when an idle terminal has no event log', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    client.nextSessionList = Promise.resolve([
      {
        sessionId: client.session.sessionId,
        startTime: new Date(),
        modifiedTime: new Date(),
        summary: 'External session',
        isRemote: false,
        context: { workingDirectory: directory },
      },
    ])
    const terminal = {
      has: vi.fn(async () => true),
      send: vi.fn(async () => true),
      cancel: vi.fn(async () => true),
    }
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [
        {
          id: client.session.sessionId,
          cwd: directory,
          title: 'External session',
          updatedAt: new Date().toISOString(),
        },
      ],
      async () => undefined,
      async () => [],
      async () => undefined,
      terminal,
    )
    await service.start()

    const sent = await service.sendMessage(
      client.session.sessionId,
      'send while idle',
      true,
    )

    expect(terminal.send).toHaveBeenCalledWith(
      client.session.sessionId,
      'send while idle',
      false,
      { confirm: expect.any(Function) },
    )
    expect(sent).toMatchObject({
      status: 'idle',
      activity: 'Sent to terminal',
    })
    expect(sent.queuedCount ?? 0).toBe(0)
    await service.stop()
  })

  it('keeps a failure the reader has not been shown', async () => {
    // The browser already had a newer draft, so the failed prompt was never
    // put in front of anyone. Sending that other text must not delete the one
    // copy of what failed.
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-keep-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const terminal = {
      has: vi.fn(async () => true),
      send: vi.fn(async () => true),
      cancel: vi.fn(async () => true),
    }
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [
        {
          id: client.session.sessionId,
          cwd: directory,
          title: 'External session',
          updatedAt: new Date().toISOString(),
        },
      ],
      async () => undefined,
      async () => [],
      async () => undefined,
      terminal,
    )
    await service.start()
    const failedAt = new Date().toISOString()
    await service.store.update(client.session.sessionId, (stored) => {
      stored.failedPrompt = {
        content: 'the one that failed',
        failedAt,
      }
    })

    await service.sendMessage(client.session.sessionId, 'something else', false)
    expect(
      service.store.get(client.session.sessionId)?.failedPrompt?.content,
    ).toBe('the one that failed')

    // Saying which failure is being answered is what settles it. The words
    // alone are not proof: a reader who never saw this failure can have
    // written the same thing themselves, and clearing it then would deliver
    // one of the two intended messages and silently drop the other.
    await service.sendMessage(
      client.session.sessionId,
      'the one that failed',
      false,
      failedAt,
    )
    expect(
      service.store.get(client.session.sessionId)?.failedPrompt,
    ).toBeUndefined()
    await service.stop()
  })

  it('admits only one resend of the same failure', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-claim-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()
    const created = await service.createSession(directory, false)
    const failedAt = new Date().toISOString()
    await service.store.update(created.id, (stored) => {
      stored.failedPrompt = { content: 'the one that failed', failedAt }
    })

    // Two readers handed the same recovered prompt. The marker is only
    // cleared once a send has gone out, so both passed the check and both
    // were accepted, and with queueing both copies were delivered.
    const results = await Promise.allSettled([
      service.sendMessage(created.id, 'the one that failed', true, failedAt),
      service.sendMessage(created.id, 'the one that failed', true, failedAt),
    ])
    const accepted = results.filter((result) => result.status === 'fulfilled')
    expect(accepted).toHaveLength(1)
  })

  it('refuses a second window still holding a failure that was answered', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-late-ack-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()
    const created = await service.createSession(directory, false)
    const failedAt = new Date().toISOString()
    await service.store.update(created.id, (stored) => {
      stored.failedPrompt = { content: 'the one that failed', failedAt }
    })

    await service.sendMessage(created.id, 'the one that failed', true, failedAt)
    expect(service.store.get(created.id)?.failedPrompt).toBeUndefined()

    // A second window was still showing the same recovered text. Reaching the
    // check after the marker had gone, it found nothing to reserve and sent
    // the prompt a second time.
    await expect(
      service.sendMessage(created.id, 'the one that failed', true, failedAt),
    ).rejects.toMatchObject({ statusCode: 409, uncertainDelivery: false, message: expect.stringContaining('already been used') })
  })

  describe('Skip it on a held queue (#1052)', () => {
    async function heldQueue() {
      const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-skip-'))
      directories.push(directory)
      const client = new FakeCopilotClient()
      const service = new AgentService(
        new SessionStore(path.join(directory, 'state')), client, async () => [], async () => undefined,
      )
      await service.start()
      const created = await service.createSession(directory, false)
      const failedAt = new Date().toISOString()
      await service.store.update(created.id, (stored) => {
        stored.failedPrompt = { content: 'synthetic failed', failedAt }
        stored.queuedPrompts = [{ id: 'behind', content: 'synthetic behind', createdAt: failedAt }]
        stored.queuedCount = 1
      })
      return { client, service, id: created.id, failedAt }
    }

    it('lets the queue behind the skipped message go on', async () => {
      const { client, service, id, failedAt } = await heldQueue()
      const skipped = await service.skipFailedPrompt(id, failedAt)
      expect(skipped.failedPrompt).toBeUndefined()
      await vi.waitFor(() => expect(client.session.sentPrompts).toEqual(['synthetic behind']))
      expect(client.session.sentPrompts).not.toContain('synthetic failed')
      await service.stop()
    })

    it('takes only one answer when Send again and Skip it race from two windows', async () => {
      const { client, service, id, failedAt } = await heldQueue()
      const results = await Promise.allSettled([
        service.sendMessage(id, 'synthetic failed', true, failedAt),
        service.skipFailedPrompt(id, failedAt),
      ])
      expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1)
      expect(results.find((result) => result.status === 'rejected')).toMatchObject({ reason: { statusCode: 409 } })
      const resent = results[0].status === 'fulfilled'
      await vi.waitFor(() => expect(client.session.sentPrompts[0]).toBe(resent ? 'synthetic failed' : 'synthetic behind'))
      expect(service.store.get(id)?.messages.some((message) => message.id.startsWith('skipped-message:'))).toBe(!resent)
      await service.stop()
    })
  })

  // Only a tmux-backed session's Stop holds the queue (#1170).
  describe('an SDK queue after Stop', () => {
    async function waiting() {
      const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-stop-holds-'))
      directories.push(directory)
      const client = new FakeCopilotClient()
      const service = new AgentService(
        new SessionStore(path.join(directory, 'state')), client, async () => [], async () => undefined,
      )
      await service.start()
      const created = await service.createSession(directory, false)
      await service.store.update(created.id, (stored) => {
        stored.queuedPrompts = [{ id: 'waiting', content: 'synthetic waiting', createdAt: new Date().toISOString() }]
        stored.queuedCount = 1
      })
      return { client, service, id: created.id }
    }

    it('drains as before, unmarked, even when the Stop asks to hold it', async () => {
      const { client, service, id } = await waiting()
      await service.cancel(id, { hold: true })
      expect(service.store.get(id)?.queuedPrompts).toEqual([expect.not.objectContaining({ stoppedAt: expect.anything() })])

      await service.sendMessage(id, 'synthetic after Stop', false)
      await vi.waitFor(() => {
        client.session.resolvePrompt()
        expect(client.session.sentPrompts).toEqual(['synthetic waiting', 'synthetic after Stop'])
      })
      await service.stop()
    })
  })

  it.each([
    [true, false],
    [true, true],
    [false, false],
  ] as const)('keeps a fresh recovery decision after an unresolved terminal resend (%s, acknowledgement failure=%s)', async (uncertain, failAcknowledgement) => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-uncertain-recovery-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    client.models = [configurableModel()]
    const failure = Object.assign(new Error('Terminal delivery was not confirmed'), {
      statusCode: 409,
      ...(uncertain ? { uncertainDelivery: true } : {}),
    })
    const terminal = {
      has: vi.fn(async () => true),
      send: vi.fn(async () => true).mockRejectedValueOnce(failure),
      cancel: vi.fn(async () => true),
    }
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')), client,
      async () => [{
        id: client.session.sessionId, cwd: directory, title: 'Recovered terminal',
        updatedAt: new Date().toISOString(),
      }],
      async () => undefined, async () => [], async () => undefined, terminal,
    )
    await service.start()
    const failedAt = new Date().toISOString()
    await service.store.update(client.session.sessionId, (stored) => {
      stored.failedPrompt = { content: 'Recovered prompt', failedAt, uncertain: true }
    })
    const acknowledgement = failAcknowledgement
      ? vi.spyOn(service.store, 'clearFailedPrompt').mockRejectedValue(new Error('Acknowledgement storage is unavailable'))
      : undefined
    try {
      await expect(service.sendMessage(client.session.sessionId, 'Recovered prompt', false, failedAt))
        .rejects.toMatchObject({ cause: failure, statusCode: 409, submission: { accepted: false } })
      const recovery = service.store.get(client.session.sessionId)!.failedPrompt!
      expect(recovery).toMatchObject({ content: 'Recovered prompt', uncertain: true })
      expect(recovery.failedAt).not.toBe(failedAt)
      // The name it had before is this message, refused with its current name.
      await expect(service.sendMessage(client.session.sessionId, 'Recovered prompt', false, failedAt))
        .rejects.toMatchObject({
          statusCode: 409, uncertainDelivery: true, message: expect.stringContaining('sent again meanwhile'),
          submission: { failedAt: recovery.failedAt, accepted: false },
        })
      expect(terminal.send).toHaveBeenCalledOnce()
      if (acknowledgement) expect(acknowledgement).not.toHaveBeenCalled()
      acknowledgement?.mockRestore()
      await expect(service.sendMessage(client.session.sessionId, 'Recovered prompt', false, recovery.failedAt))
        .rejects.toMatchObject({ statusCode: 409, submission: { accepted: false } })
      expect(terminal.send).toHaveBeenCalledOnce()
      const decision = service.store.get(client.session.sessionId)!.failedPrompt!.failedAt
      expect(decision).not.toBe(recovery.failedAt)
      await service.sendMessage(client.session.sessionId, 'Recovered prompt', false, decision)
      expect(terminal.send).toHaveBeenCalledTimes(2)
      expect(service.store.get(client.session.sessionId)?.failedPrompt).toBeUndefined()
    } finally {
      acknowledgement?.mockRestore()
      await service.stop()
    }
  })

  it('does not clear a failure the sender never said they had', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-same-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()
    const created = await service.createSession(directory, false)
    await service.store.update(created.id, (stored) => {
      stored.failedPrompt = {
        content: 'ship it',
        failedAt: new Date().toISOString(),
      }
    })

    // A failure this browser never saw, and writing of its own that happens to
    // read the same. Taking the words as proof delivered one of the two
    // intended messages and dropped the other without saying so.
    await service.sendMessage(created.id, 'ship it', true)

    expect(service.store.get(created.id)?.failedPrompt?.content).toBe('ship it')
  })

  it('rewrites a queued prompt where it stands and reorders the queue', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-queue-'))
    directories.push(directory)
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      new FakeCopilotClient(),
      async () => [],
      async () => undefined,
    )
    await service.start()
    const created = await service.createSession(directory, false)
    for (const content of ['first', 'second', 'third']) {
      await service.store.enqueuePrompt(created.id, {
        id: content,
        content,
        createdAt: '2026-09-02T00:00:00.000Z',
      })
    }

    // Rewriting keeps its place in line rather than sending it to the back.
    const edited = await service.updateQueuedPrompt(created.id, 'first', 'first, edited')
    expect(edited.prompt.content).toBe('first, edited')
    expect(edited.session.queuedPrompts?.map((p) => p.id)).toEqual([
      'first',
      'second',
      'third',
    ])

    const reordered = await service.reorderQueuedPrompts(created.id, [
      'third',
      'first',
      'second',
    ])
    expect(reordered.queuedPrompts?.map((p) => p.id)).toEqual([
      'third',
      'first',
      'second',
    ])
    // The text moved with it.
    expect(reordered.queuedPrompts?.[1].content).toBe('first, edited')
    expect(service.getSession(created.id)?.queuedPrompts?.map((prompt) => prompt.id))
      .toEqual(['third', 'first', 'second'])
  })

  it.each(['edit', 'enqueue'] as const)('counts an %s against the paste limit inside the queue lock, where a move to tmux shows', async (write) => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-queue-'))
    directories.push(directory)
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      new FakeCopilotClient(),
      async () => [],
      async () => undefined,
    )
    await service.start()
    const created = await service.createSession(directory, false)
    await service.store.enqueuePrompt(created.id, { id: 'first', content: 'first', createdAt: '2026-09-02T00:00:00.000Z' })
    await service.store.updateStatus(created.id, 'running')
    const internals = service as unknown as {
      serializeQueue<T>(id: string, task: () => Promise<T>): Promise<T>
      movingSdkToTerminal: Set<string>
    }
    let release!: () => void
    const held = internals.serializeQueue(created.id, () => new Promise<void>((resolve) => { release = resolve }))
    const oversized = 'o'.repeat(20_481)
    const pending = (write === 'edit'
      ? service.updateQueuedPrompt(created.id, 'first', oversized)
      : service.sendMessage(created.id, oversized, true)
    ).catch((error: unknown) => error)
    // The move to tmux starts while the write waits for the queue.
    await new Promise((resolve) => setTimeout(resolve, 50))
    internals.movingSdkToTerminal.add(created.id)
    release()
    await held
    expect(await pending).toMatchObject({ statusCode: 413, uncertainDelivery: false })
    internals.movingSdkToTerminal.delete(created.id)
    expect(service.getSession(created.id)?.queuedPrompts?.map((prompt) => prompt.content)).toEqual(['first'])
  })

  it('refuses a command edit whose catalog cannot be read, and one the catalog does not have', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-queue-'))
    directories.push(directory)
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      new FakeCopilotClient(),
      async () => [],
      async () => undefined,
    )
    await service.start()
    const created = await service.createSession(directory, false)
    await service.store.enqueuePrompt(created.id, { id: 'first', content: 'first', createdAt: '2026-09-02T00:00:00.000Z' })
    const listCommands = vi.spyOn(service, 'listCommands')
    listCommands.mockRejectedValueOnce(new Error('session.commands.list failed'))
    await expect(service.updateQueuedPrompt(created.id, 'first', '/model gpt')).rejects.toMatchObject({
      statusCode: 409,
      uncertainDelivery: false,
      message: "This session's commands could not be checked, so nothing was changed. Try again.",
    })
    listCommands.mockResolvedValueOnce([])
    await expect(service.updateQueuedPrompt(created.id, 'first', '/model gpt')).rejects.toMatchObject({
      statusCode: 409,
      message: 'This session has no /model',
    })
    expect(service.getSession(created.id)?.queuedPrompts?.map((prompt) => prompt.content)).toEqual(['first'])
  })

  it('decides what a rewritten prompt is from what it now says', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-kind-'))
    directories.push(directory)
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      new FakeCopilotClient(),
      async () => [],
      async () => undefined,
    )
    await service.start()
    const created = await service.createSession(directory, false)
    await service.store.enqueuePrompt(created.id, {
      id: 'p1',
      content: 'plain text',
      createdAt: '2026-09-02T00:00:00.000Z',
      steer: true,
    })

    // Rewritten into a command, it has to wait as one: kept as it was, the
    // queue ran it as the kind it used to be.
    const asCommand = await service.updateQueuedPrompt(created.id, 'p1', '/usage')
    expect(asCommand.prompt.command).toBe(true)
    expect(asCommand.prompt.steer).toBeUndefined()

    // A command this session does not have would stop the drain when it was
    // reached, with everything behind it waiting. Refused before it is stored,
    // however it arrives -- this is reachable without the browser, and a
    // client can be holding the list of a session it no longer has open.
    await expect(
      service.updateQueuedPrompt(created.id, 'p1', '/nosuchcommand'),
    ).rejects.toMatchObject({ statusCode: 409 })

    // A catalog that cannot be read is not permission to store anything: an
    // invalid command goes back to the head after every failed drain, and
    // nothing behind it moves again. Refusing a rewrite the reader can repeat
    // is the cheaper of the two.
    // A lone slash names nothing, and every single-word command has an empty
    // shortcut -- so an empty name matched the first of them and would have
    // been stored, and run, as that command.
    await expect(
      service.updateQueuedPrompt(created.id, 'p1', '/'),
    ).rejects.toMatchObject({ statusCode: 409 })

    const listing = vi
      .spyOn(service, 'listCommands')
      .mockRejectedValue(new Error('runtime unreachable'))
    await expect(
      service.updateQueuedPrompt(created.id, 'p1', '/usage'),
    ).rejects.toMatchObject({ statusCode: 409 })
    listing.mockRestore()

    // A shortcut is written out in full: the queue's drain expands nothing, so
    // one stored as typed reached the runtime as a command it never heard of.
    const expanded = await service.updateQueuedPrompt(created.id, 'p1', '/aa on')
    expect(expanded.prompt.content).toBe('/allow-all on')

    // And back again.
    const asText = await service.updateQueuedPrompt(created.id, 'p1', 'plain again')
    expect(asText.prompt.command).toBeUndefined()
  })

  it('runs a queued slash command as a command when the queue drains', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-qcmd-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()
    const created = await service.createSession(directory, false)

    // Queued as a command, it has to run as one. Handed to the ordinary
    // message path it reaches the model as text, so the command was never
    // carried out.
    await service.store.enqueuePrompt(created.id, {
      id: 'cmd-1',
      content: '/plan',
      createdAt: '2026-09-02T00:00:00.000Z',
      command: true,
    })
    await service.sendMessage(created.id, 'wake the queue', true)

    await vi.waitFor(() => {
      expect(client.session.invokedCommands).toContain('plan')
    })
    expect(client.session.sentPrompts).not.toContain('/plan')
  })

  it('keeps draining after a command that started no turn', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-qrest-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()
    const created = await service.createSession(directory, false)
    // `/usage` answers with text rather than starting a turn, so nothing comes
    // back later to take the next prompt off the queue.
    await service.store.enqueuePrompt(created.id, {
      id: 'cmd-1',
      content: '/usage',
      createdAt: '2026-09-02T00:00:00.000Z',
      command: true,
    })
    await service.store.enqueuePrompt(created.id, {
      id: 'after',
      content: 'the one behind it',
      createdAt: '2026-09-02T00:00:01.000Z',
    })

    await service.sendMessage(created.id, 'wake the queue', true)

    // Everything queued behind the command goes out too, instead of waiting
    // for an unrelated send to start another drain.
    await vi.waitFor(() => {
      expect(client.session.sentPrompts).toContain('the one behind it')
    })
  })

  it('does not announce a dequeue it may have to undo', async () => {
    // The drain takes the prompt in hand before it dispatches and puts it back
    // if it cannot go. Announcing the shorter queue in between told the
    // browser the message was gone, and there was no way there to tell that
    // moment from the message really being gone -- so anything holding a
    // rewrite of it let go, and the rewrite came adrift from the message that
    // came back.
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-drain-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
    )
    await service.start()
    const created = await service.createSession(directory, false)
    await service.store.enqueuePrompt(created.id, {
      id: 'waiting',
      content: 'the one that was waiting',
      createdAt: '2026-09-02T00:00:00.000Z',
    })

    const announced: { ids: string[]; status: string }[] = []
    service.on('event', (event) => {
      if (event.type === 'session.upserted' && event.session.id === created.id) {
        announced.push({
          ids: (event.session.queuedPrompts || []).map((prompt) => prompt.id),
          status: event.session.status,
        })
      }
    })

    await service.sendMessage(created.id, 'written afterwards', true)
    await vi.waitFor(() => {
      expect(client.session.sentPrompts).toContain('the one that was waiting')
    })

    // The prompt leaves the queue and the turn begins in the same breath. An
    // announcement that has let go of it while the session is still idle is
    // the moment that cannot be told from the message being gone.
    const heldButIdle = announced.some(
      (state) => !state.ids.includes('waiting') && state.status === 'idle',
    )
    expect(heldButIdle).toBe(false)
  })

  it('refuses an order built from a queue that has since changed', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-order-'))
    directories.push(directory)
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      new FakeCopilotClient(),
      async () => [],
      async () => undefined,
    )
    await service.start()
    const created = await service.createSession(directory, false)
    await service.store.enqueuePrompt(created.id, {
      id: 'only',
      content: 'only',
      createdAt: '2026-09-02T00:00:00.000Z',
    })

    // A prompt sent or removed while the reader was dragging. Applying an
    // order built from the list they were looking at would drop work, or
    // bring back something already gone.
    await expect(
      service.reorderQueuedPrompts(created.id, ['only', 'vanished']),
    ).rejects.toThrow(/changed while it was being reordered/)
    expect(
      service.getSession(created.id)?.queuedPrompts?.map((p) => p.id),
    ).toEqual(['only'])
  })

  it('restores a definitively refused queued prompt unchanged', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    client.nextSessionList = Promise.resolve([
      {
        sessionId: client.session.sessionId,
        startTime: new Date(),
        modifiedTime: new Date(),
        summary: 'External session',
        isRemote: false,
        context: { workingDirectory: directory },
      },
    ])
    let eventVersion: string | undefined = 'events-v0'
    let events: SessionEvent[] = []
    const terminal = {
      has: vi.fn(async () => true),
      send: vi.fn(async () => {
        throw Object.assign(
          new Error('The terminal did not receive the message.'),
          { statusCode: 409 },
        )
      }),
      cancel: vi.fn(async () => true),
    }
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [
        {
          id: client.session.sessionId,
          cwd: directory,
          title: 'Active Copilot session',
          updatedAt: new Date().toISOString(),
        },
      ],
      async () => undefined,
      async () => events,
      async () => eventVersion,
      terminal,
    )
    await service.start()
    await service.store.updateStatus(client.session.sessionId, 'running')
    const errors: { message: string; failedPrompt?: string }[] = []
    service.on('event', (event) => {
      if (event.type === 'error') {
        errors.push(event)
      }
    })

    const queued = await service.sendMessage(
      client.session.sessionId,
      'work the queue lost',
      true,
    )
    const queuedAt = queued.queuedPrompts?.[0]?.createdAt
    expect(queuedAt).toBeDefined()
    events = JSON.parse(
      JSON.stringify([
        {
          type: 'session.idle',
          id: 'idle-event',
          parentId: null,
          timestamp: queuedAt,
          data: {},
        },
      ]),
    ) as SessionEvent[]
    eventVersion = 'events-v1'
    await service.refreshTranscripts()

    expect(
      service.store
        .get(client.session.sessionId)
        ?.queuedPrompts,
    ).toEqual(queued.queuedPrompts)
    expect(errors.map((event) => event.message).join('\n')).toContain('original queued message is unchanged')
    expect(service.store.get(client.session.sessionId)?.failedPrompt).toBeUndefined()
    expect(service.store.get(client.session.sessionId)?.queuedDispatch).toBeUndefined()
    expect(terminal.send).toHaveBeenCalledTimes(1)

    const onDisk = JSON.parse(
      await readFile(
        path.join(directory, 'state', 'state.json'),
        'utf8',
      ),
    ) as { sessions: Record<string, { queuedPrompts?: unknown[]; failedPrompt?: unknown }> }
    const persisted = onDisk.sessions[client.session.sessionId]
    expect(persisted?.failedPrompt).toBeUndefined()
    expect(persisted?.queuedPrompts).toEqual(queued.queuedPrompts)
    await service.stop()
  })

  it('marks a direct terminal prompt running when completion events are trackable', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    client.nextSessionList = Promise.resolve([
      {
        sessionId: client.session.sessionId,
        startTime: new Date(),
        modifiedTime: new Date(),
        summary: 'External session',
        isRemote: false,
        context: { workingDirectory: directory },
      },
    ])
    const terminal = {
      has: vi.fn(async () => true),
      send: vi.fn(async () => true),
      cancel: vi.fn(async () => true),
    }
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [
        {
          id: client.session.sessionId,
          cwd: directory,
          title: 'External session',
          updatedAt: new Date().toISOString(),
        },
      ],
      async () => undefined,
      async () => [],
      async () => 'events-v1',
      terminal,
    )
    await service.start()

    const sent = await service.sendMessage(
      client.session.sessionId,
      'send with tracking',
    )

    expect(sent).toMatchObject({
      status: 'running',
      activity: 'Sent to terminal',
    })
    expect(service.store.queueDispatchAt(client.session.sessionId)).toBeDefined()
    await service.stop()
  })

  it('clears an untracked terminal dispatch after service restart', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const stateDirectory = path.join(directory, 'state')
    const store = new SessionStore(stateDirectory)
    await store.initialize()
    await store.create({
      id: 'untracked-terminal',
      cwd: directory,
      title: 'Untracked terminal',
      updatedAt: new Date().toISOString(),
      status: 'idle',
      isOpen: true,
      messages: [],
    })
    await store.markTerminalPromptDispatched(
      'untracked-terminal',
      new Date().toISOString(),
    )
    const client = new FakeCopilotClient()
    client.nextSessionList = Promise.resolve([])
    const service = new AgentService(
      new SessionStore(stateDirectory),
      client,
      async () => [
        {
          id: 'untracked-terminal',
          cwd: directory,
          title: 'Untracked terminal',
          updatedAt: new Date().toISOString(),
        },
      ],
      async () => undefined,
      async () => [],
      async () => undefined,
      {
        has: async () => true,
        send: async () => true,
        cancel: async () => true,
      },
    )

    await service.start()

    expect(service.store.get('untracked-terminal')?.status).toBe('idle')
    expect(service.store.queueDispatchAt('untracked-terminal')).toBeUndefined()
    await service.stop()
  })

  it('restores a shut down terminal session as idle', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const stateDirectory = path.join(directory, 'state')
    const store = new SessionStore(stateDirectory)
    await store.initialize()
    await store.create({
      id: client.session.sessionId,
      cwd: directory,
      title: 'Interrupted terminal session',
      updatedAt: '2026-07-21T23:59:59.000Z',
      status: 'idle',
      isOpen: true,
      messages: [],
    })
    await store.markTerminalPromptDispatched(
      client.session.sessionId,
      '2026-07-21T23:59:59.500Z',
    )
    client.nextSessionList = Promise.resolve([
      {
        sessionId: client.session.sessionId,
        startTime: new Date(),
        modifiedTime: new Date(),
        summary: 'Interrupted terminal session',
        isRemote: false,
        context: { workingDirectory: directory },
      },
    ])
    const events = JSON.parse(`[
      {
        "type":"assistant.turn_start",
        "id":"turn-start",
        "parentId":null,
        "timestamp":"2026-07-22T00:00:00.000Z",
        "data":{"turnId":"turn"}
      },
      {
        "type":"tool.execution_start",
        "id":"tool-start",
        "parentId":"turn-start",
        "timestamp":"2026-07-22T00:00:01.000Z",
        "data":{"toolCallId":"call","toolName":"bash","arguments":{"command":"pnpm build"}}
      },
      {
        "type":"session.shutdown",
        "id":"shutdown",
        "parentId":"tool-start",
        "timestamp":"2026-07-22T00:00:02.000Z",
        "data":{"shutdownType":"routine"}
      }
    ]`) as SessionEvent[]
    const service = new AgentService(
      new SessionStore(stateDirectory),
      client,
      async () => [
        {
          id: client.session.sessionId,
          cwd: directory,
          title: 'Interrupted terminal session',
          updatedAt: new Date().toISOString(),
        },
      ],
      async () => undefined,
      async () => events,
      async () => 'events-v1',
      {
        has: async () => true,
        send: async () => true,
        cancel: async () => true,
      },
    )

    await service.start()

    expect(service.store.get(client.session.sessionId)).toMatchObject({
      status: 'idle',
      activity: undefined,
      messages: [
        expect.objectContaining({
          id: 'tool:call',
          activityStatus: 'failed',
        }),
      ],
    })
    expect(
      service.store.queueDispatchAt(client.session.sessionId),
    ).toBeUndefined()
    await service.stop()
  })

  describe('a Queue before the event log exists', () => {
    async function noLogTerminal(options: { pane?: string; status?: 'idle' | 'error'; ownsStartup?: boolean } = {}) {
      const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
      directories.push(directory)
      const client = new FakeCopilotClient()
      client.models = [configurableModel()]
      client.nextSessionList = Promise.resolve([{
        sessionId: client.session.sessionId, startTime: new Date(), modifiedTime: new Date(),
        summary: 'External session', isRemote: false, context: { workingDirectory: directory },
      }])
      const pane = { current: options.pane ?? readyComposer() }
      const startup = { owned: options.ownsStartup ?? false }
      // While set, a send waits for it, and what it resolves to is the pane after the key.
      const sendGate: { current?: Promise<string> } = {}
      const terminal = {
        has: vi.fn(async (_sessionId: string) => true),
        send: vi.fn(async (_sessionId: string, _content: string) => {
          if (sendGate.current) pane.current = await sendGate.current
          return true
        }),
        sendWhenIdle: vi.fn(async () => true),
        capture: vi.fn(async () => pane.current),
        pendingPermission: vi.fn(async () => parseTerminalPermission(pane.current)),
        cancel: vi.fn(async () => true),
        ownsStartupPrompt: vi.fn(() => startup.owned),
        resolveStartupPrompt: vi.fn(async () => true),
        inputReady: vi.fn(async () => !pane.current.includes('Working')),
      }
      const service = new AgentService(
        new SessionStore(path.join(directory, 'state')), client,
        async () => [{ id: client.session.sessionId, cwd: directory, title: 'External session', updatedAt: new Date().toISOString() }],
        async () => undefined, async () => [], async () => undefined, terminal,
      )
      await service.start()
      if (options.status === 'error') await service.store.updateStatus(client.session.sessionId, 'error')
      const typed = () => [...terminal.send.mock.calls, ...terminal.sendWhenIdle.mock.calls]
        .map((call) => (call as unknown[])[1])
      return { service, terminal, pane, startup, sendGate, typed, sessionId: client.session.sessionId }
    }

    it('holds a message in the queue while the pane works', async () => {
      const content = 'Queued behind the turn'
      const { service, terminal, sessionId } = await noLogTerminal({ pane: readyComposer('', true) })
      try {
        await service.sendMessage(sessionId, content, true)
        expect(terminal.send).not.toHaveBeenCalled()
        expect(terminal.sendWhenIdle).not.toHaveBeenCalled()
        expect(service.store.get(sessionId)?.queuedPrompts).toMatchObject([{ content }])
      } finally {
        await service.stop()
      }
    })

    // The drain takes only an idle session: held in `error`, it would wait for good.
    it.each([
      ['a working pane', readyComposer('', true)],
      ['a shell-wait pane', readyComposer().replace(' / commands', ' ● Waiting for background shells ctrl+c interrupt')],
    ])('types a Queue and a Send at once in error with %s', async (_case, current) => {
      const { service, typed, sessionId } = await noLogTerminal({ pane: current, status: 'error' })
      try {
        await service.sendMessage(sessionId, 'Queued after the error', true)
        await service.sendMessage(sessionId, 'Sent after the error')
        expect(typed()).toEqual(['Queued after the error', 'Sent after the error'])
        expect(service.store.get(sessionId)?.queuedPrompts ?? []).toEqual([])
      } finally {
        await service.stop()
      }
    })

    it('holds a second Queue in a startup chain and leaves the session running', async () => {
      const { service, terminal, startup, sessionId } = await noLogTerminal({ ownsStartup: true })
      try {
        const first = service.sendMessage(sessionId, 'First startup prompt')
        await vi.waitFor(() => expect(terminal.send).toHaveBeenCalledOnce())
        startup.owned = false
        const queued = await service.sendMessage(sessionId, 'Queued during startup', true)
        await first
        expect(terminal.send).toHaveBeenCalledOnce()
        expect(terminal.send).toHaveBeenCalledWith(sessionId, 'First startup prompt', false, { confirm: expect.any(Function) })
        expect(queued.queuedPrompts).toMatchObject([{ content: 'Queued during startup' }])
        expect(service.store.get(sessionId)?.queuedPrompts).toMatchObject([{ content: 'Queued during startup' }])
        expect(service.store.get(sessionId)?.status).toBe('running')
      } finally {
        await service.stop()
      }
    })

    it('keeps the entry through Stop and sends it once the prompt is free', async () => {
      const { service, terminal, pane, typed, sessionId } = await noLogTerminal({ pane: readyComposer('', true) })
      try {
        await service.sendMessage(sessionId, 'Survives the stop', true)
        await service.cancel(sessionId)
        expect(terminal.cancel).toHaveBeenCalledOnce()
        expect(service.store.get(sessionId)?.queuedPrompts).toMatchObject([{ content: 'Survives the stop' }])
        expect(terminal.send).not.toHaveBeenCalled()
        pane.current = readyComposer()
        // The hub's own wake sends it; nothing here asks for a drain.
        await vi.waitFor(() => expect(service.store.get(sessionId)?.queuedPrompts ?? []).toEqual([]), { timeout: 10_000 })
        expect(typed()).toEqual(['Survives the stop'])
      } finally {
        await service.stop()
      }
    })

    // Overlapping: the Queue waits for the command's startup admission and finds it dispatched.
    it('sends a Queue that overlaps a startup command nothing answers', async () => {
      const { service, startup, sendGate, typed, sessionId } = await noLogTerminal({ ownsStartup: true })
      try {
        let release!: (paneAfter: string) => void
        sendGate.current = new Promise((resolve) => { release = resolve })
        const command = service.executeCommand(sessionId, '/usage')
        await vi.waitFor(() => expect(typed()).toEqual(['/usage']))
        startup.owned = false
        const queued = service.sendMessage(sessionId, 'Queued after the command', true)
        sendGate.current = undefined
        release(readyComposer())
        await command
        await queued
        // The drain goes by the pane: it is sent once, never lost.
        await vi.waitFor(() => expect(typed()).toEqual(['/usage', 'Queued after the command']), { timeout: 10_000 })
        expect(service.store.get(sessionId)?.queuedPrompts ?? []).toEqual([])
      } finally {
        await service.stop()
      }
    })

    it('hands a Queue behind an unlogged command to Copilot\'s own queue, as on main', async () => {
      const { service, terminal, startup, sendGate, pane, typed, sessionId } = await noLogTerminal({ ownsStartup: true })
      try {
        let release!: (paneAfter: string) => void
        sendGate.current = new Promise((resolve) => { release = resolve })
        const command = service.executeCommand(sessionId, '/plan Start a synthetic turn')
        await vi.waitFor(() => expect(typed()).toHaveLength(1))
        startup.owned = false
        sendGate.current = undefined
        release(readyComposer('', true))
        await command
        expect(service.store.get(sessionId)?.status).toBe('running')
        pane.current = readyComposer()
        // A Stop meanwhile still finds the command's turn running.
        const queued = await service.sendMessage(sessionId, 'Queued after the busy row', true)
        expect(typed()).toEqual(['/plan Start a synthetic turn', 'Queued after the busy row'])
        expect(terminal.send).toHaveBeenLastCalledWith(sessionId, 'Queued after the busy row', true, expect.anything())
        expect(queued).toMatchObject({ status: 'running', activity: 'Queued in terminal' })
        expect(service.store.get(sessionId)?.queuedPrompts ?? []).toEqual([])
      } finally {
        await service.stop()
      }
    })

    // Answered in the terminal itself, a new session's folder-trust card leaves
    // it running ("Continuing") with no log, no handoff and no dispatch.
    it('hands a Queue after a trust card answered in the terminal to Copilot\'s own queue, as on main', async () => {
      const { service, terminal, pane, typed, sessionId } = await noLogTerminal({ pane: clippedFolderTrustPane })
      try {
        expect(service.getSession(sessionId)?.pendingPermission).toBeDefined()
        pane.current = readyComposer()
        await service.refreshTranscripts()
        expect(service.getSession(sessionId)).toMatchObject({ status: 'running', activity: 'Continuing' })
        expect(service.store.queueDispatchAt(sessionId)).toBeUndefined()

        const queued = await service.sendMessage(sessionId, 'Queued after the trust card', true)

        expect(typed()).toEqual(['Queued after the trust card'])
        expect(terminal.send).toHaveBeenLastCalledWith(sessionId, 'Queued after the trust card', true, expect.anything())
        expect(queued).toMatchObject({ status: 'running', activity: 'Queued in terminal' })
        expect(service.store.get(sessionId)?.queuedPrompts ?? []).toEqual([])
      } finally {
        await service.stop()
      }
    })

  })

  it('holds terminal queues in the app and sends the next prompt when idle', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    client.nextSessionList = Promise.resolve([
      {
        sessionId: client.session.sessionId,
        startTime: new Date(),
        modifiedTime: new Date(),
        summary: 'External session',
        isRemote: false,
        context: { workingDirectory: directory },
      },
    ])
    let eventVersion: string | undefined = 'events-v0'
    let events: SessionEvent[] = []
    const composer = '\u257b\u2584\u2584\n\u2503\n\u2579\u2580\u2580\n / commands'
    let pane = composer
    const terminal = {
      has: vi.fn(async () => true),
      send: vi.fn(async (_id: string, content: string) => {
        if (content === '/usage') pane = ` \u25cf Usage ready\n${composer}`
        return true
      }),
      capture: vi.fn(async () => pane),
      cancel: vi.fn(async () => true),
    }
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [
        {
          id: client.session.sessionId,
          cwd: directory,
          title: 'Active Copilot session',
          updatedAt: new Date().toISOString(),
        },
      ],
      async () => undefined,
      async () => events,
      async () => eventVersion,
      terminal,
    )
    await service.start()
    const published: ServerEvent[] = []
    service.on('event', (event: ServerEvent) => published.push(event))
    await service.store.updateStatus(client.session.sessionId, 'running')

    const queued = await service.sendMessage(
      client.session.sessionId,
      'first terminal prompt',
      true,
    )
    await service.executeCommand(
      client.session.sessionId,
      '/usage',
      true,
    )
    expect(queued.queuedPrompts?.[0]?.content).toBe(
      'first terminal prompt',
    )
    expect(terminal.send).not.toHaveBeenCalled()

    const firstIdleAt = queued.queuedPrompts?.[0]?.createdAt
    expect(firstIdleAt).toBeDefined()
    events = JSON.parse(
      JSON.stringify([
        {
          type: 'session.idle',
          id: 'idle-event',
          parentId: null,
          timestamp: firstIdleAt,
          data: {},
        },
      ]),
    ) as SessionEvent[]
    eventVersion = 'events-v1'
    await service.refreshTranscripts()

    expect(terminal.send).toHaveBeenCalledWith(
      client.session.sessionId,
      'first terminal prompt',
      false,
      { confirm: expect.any(Function) },
    )
    expect(service.store.get(client.session.sessionId)).toMatchObject({
      status: 'running',
      foregroundTurnActive: true,
      queuedCount: 1,
      queuedPrompts: [{ content: '/usage' }],
    })
    expect(published.findLast((event) => event.type === 'session.upserted')).toMatchObject({
      session: { foregroundTurnActive: true, queuedCount: 1 },
    })

    events = JSON.parse(
      JSON.stringify([
        ...events,
        {
          type: 'user.message',
          id: 'queued-user-event',
          parentId: 'idle-event',
          timestamp: new Date(Date.now() + 1_000).toISOString(),
          data: { content: 'first terminal prompt' },
        },
      ]),
    ) as SessionEvent[]
    eventVersion = 'events-v2'
    await service.refreshTranscripts()
    expect(terminal.send).toHaveBeenCalledTimes(1)
    expect(service.store.get(client.session.sessionId)).toMatchObject({
      status: 'running',
      foregroundTurnActive: true,
      queuedCount: 1,
    })

    events = JSON.parse(
      JSON.stringify([
        ...events,
        {
          type: 'session.idle',
          id: 'second-idle-event',
          parentId: 'queued-user-event',
          timestamp: new Date(Date.now() + 2_000).toISOString(),
          data: {},
        },
      ]),
    ) as SessionEvent[]
    eventVersion = 'events-v3'
    await service.refreshTranscripts()
    expect(terminal.send).toHaveBeenLastCalledWith(
      client.session.sessionId,
      '/usage',
      false,
      { confirm: expect.any(Function) },
    )
    // A command answers in the pane rather than starting a turn, so draining
    // it reports what it printed and leaves the session idle.
    expect(service.store.get(client.session.sessionId)).toMatchObject({
      status: 'idle',
      foregroundTurnActive: false,
      queuedCount: 0,
      queuedPrompts: [],
    })
    expect(
      service.store.get(client.session.sessionId)?.messages.at(-1)?.role,
    ).toBe('notice')
    await service.stop()
  })

  it('sends the next queued terminal prompt as soon as the turn’s end is logged', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] })
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const sessionId = client.session.sessionId
    let eventVersion: string | undefined = 'events-v0'
    let events: SessionEvent[] = []
    const terminal = {
      has: vi.fn(async () => true),
      send: vi.fn(async () => true),
      capture: vi.fn(async () => '\u257b\u2584\u2584\n\u2503\n\u2579\u2580\u2580\n / commands'),
      cancel: vi.fn(async () => true),
    }
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [{ id: sessionId, cwd: directory, title: 'Active Copilot session', updatedAt: new Date().toISOString() }],
      async () => undefined,
      async () => events,
      async () => eventVersion,
      terminal,
    )
    try {
      await service.start()
      await service.store.updateStatus(sessionId, 'running')
      const queued = await service.sendMessage(sessionId, 'next terminal prompt', true)
      expect(terminal.send).not.toHaveBeenCalled()
      await vi.advanceTimersByTimeAsync(800)
      // Let that pass finish its reads before Copilot logs anything new.
      await service.refreshTranscripts()
      events = JSON.parse(JSON.stringify([{
        type: 'session.idle', id: 'idle-event', parentId: null,
        timestamp: queued.queuedPrompts?.[0]?.createdAt, data: {},
      }])) as SessionEvent[]
      eventVersion = 'events-v1'
      await vi.advanceTimersByTimeAsync(150)
      for (let attempt = 0; attempt < 50 && !terminal.send.mock.calls.length; attempt += 1) {
        await new Promise((resolve) => setTimeout(resolve, 20))
      }
      expect(terminal.send).toHaveBeenCalledWith(sessionId, 'next terminal prompt', false, { confirm: expect.any(Function) })
    } finally {
      await service.stop()
      vi.useRealTimers()
    }
  })

  it('keeps explicit terminal enqueue requests in the app when status is stale-idle', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    client.nextSessionList = Promise.resolve([
      {
        sessionId: client.session.sessionId,
        startTime: new Date(),
        modifiedTime: new Date(),
        summary: 'External session',
        isRemote: false,
        context: { workingDirectory: directory },
      },
    ])
    let eventVersion: string | undefined = 'events-v1'
    let events = JSON.parse(
      JSON.stringify([
        {
          type: 'session.idle',
          id: 'stale-idle-event',
          parentId: null,
          timestamp: new Date(Date.now() - 1_000).toISOString(),
          data: {},
        },
      ]),
    ) as SessionEvent[]
    const terminal = {
      has: vi.fn(async () => true),
      send: vi.fn(async () => true),
      cancel: vi.fn(async () => true),
    }
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [
        {
          id: client.session.sessionId,
          cwd: directory,
          title: 'Active Copilot session',
          updatedAt: new Date().toISOString(),
        },
      ],
      async () => undefined,
      async () => events,
      async () => eventVersion,
      terminal,
    )
    await service.start()
    await service.store.updateStatus(client.session.sessionId, 'running')

    const queued = await service.sendMessage(
      client.session.sessionId,
      'queued during stale idle',
      true,
    )
    expect(queued.queuedPrompts?.map((prompt) => prompt.content)).toEqual([
      'queued during stale idle',
    ])
    expect(terminal.send).not.toHaveBeenCalled()

    await service.refreshTranscripts()
    expect(terminal.send).not.toHaveBeenCalled()
    expect(service.store.get(client.session.sessionId)).toMatchObject({
      queuedCount: 1,
      queuedPrompts: [{ content: 'queued during stale idle' }],
    })

    events = JSON.parse(
      JSON.stringify([
        ...events,
        {
          type: 'session.idle',
          id: 'fresh-idle-event',
          parentId: null,
          timestamp: new Date(Date.now() + 1_000).toISOString(),
          data: {},
        },
      ]),
    ) as SessionEvent[]
    eventVersion = 'events-v2'
    await service.refreshTranscripts()

    expect(terminal.send).toHaveBeenCalledWith(
      client.session.sessionId,
      'queued during stale idle',
      false,
      { confirm: expect.any(Function) },
    )
    expect(service.store.get(client.session.sessionId)).toMatchObject({
      status: 'running',
      queuedCount: 0,
      queuedPrompts: [],
    })
    await service.stop()
  })

  describe('a queue left at rest on an idle terminal session (#1130)', () => {
    afterEach(() => { vi.useRealTimers() })

    async function idleTerminal() {
      vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date', 'performance'] })
      const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
      directories.push(directory)
      const client = new FakeCopilotClient()
      client.models = [configurableModel()]
      const sessionId = client.session.sessionId
      let eventVersion = 'events-v0'
      let events: SessionEvent[] = []
      let paneBusy = false
      let drainHeld = false
      const terminal = {
        has: vi.fn(async () => true),
        send: vi.fn(async (_sessionId: string, _content: string): Promise<boolean> => true),
        cancel: vi.fn(async () => true),
        capture: vi.fn(async () => [
          '\u257b\u2584\u2584', '\u2503', '\u2579\u2580\u2580',
          paneBusy ? ' ◉ Working · esc interrupt' : ' / commands',
        ].join('\n')),
      }
      let duringRead: (() => void) | undefined
      const service = new AgentService(
        new SessionStore(path.join(directory, 'state')),
        client,
        async () => [{ id: sessionId, cwd: directory, title: 'Active Copilot session', updatedAt: new Date().toISOString() }],
        async () => undefined,
        async () => {
          const read = events
          duringRead?.()
          duringRead = undefined
          return read
        },
        async () => eventVersion,
        terminal,
      )
      await service.start()
      // Only the passes a row runs itself read the log.
      const timers = service as unknown as Record<'discoveryTimer' | 'transcriptTimer' | 'transcriptWakeTimer', NodeJS.Timeout>
      clearInterval(timers.discoveryTimer)
      clearInterval(timers.transcriptTimer)
      clearInterval(timers.transcriptWakeTimer)
      await service.store.updateStatus(sessionId, 'running')
      const log = (type: string, at: number, data: Record<string, unknown> = {}) => {
        events = JSON.parse(JSON.stringify([...events, {
          type, id: `event-${events.length}`, parentId: events.at(-1)?.id ?? null,
          timestamp: new Date(at).toISOString(), data,
        }])) as SessionEvent[]
        eventVersion = `events-v${events.length}`
      }
      const sent = () => terminal.send.mock.calls.map(([, content]) => content)
      // Drains a pass or a wake started run on beside it, as they would in
      // the hub; each is waited for before the next pass.
      const settle = async () => {
        const wakes: Map<string, Promise<void>> = service['terminalQueueWakeups']
        const draining: Set<string> = service['drainingSessions']
        for (let rounds = 0; wakes.size || (draining.size && !drainHeld); rounds += 1) {
          if (rounds > 200) throw new Error('The queue never settled')
          await Promise.all(wakes.values())
          await new Promise((resolve) => setTimeout(resolve, 5))
        }
      }
      // The transcript watcher's passes, one every 750 ms, for the given time.
      const passes = async (ms: number) => {
        await settle()
        for (let elapsed = 0; elapsed < ms; elapsed += 750) {
          vi.advanceTimersByTime(750)
          await service.refreshTranscripts()
          await settle()
        }
      }
      const setPaneBusy = (busy: boolean) => { paneBusy = busy }
      // Another drain of this queue, still running.
      const holdDrain = () => {
        drainHeld = true
        service['drainingSessions'].add(sessionId)
      }
      // Something logged while the next read of the log is under way.
      const logDuringRead = (append: () => void) => { duringRead = append }
      return { service, sessionId, terminal, log, sent, passes, settle, setPaneBusy, holdDrain, logDuringRead }
    }

    it('sends a message queued after the logged end of the turn within 3 s', async () => {
      const { service, sessionId, log, sent, passes } = await idleTerminal()
      try {
        log('session.idle', Date.now() - 500)
        await service.sendMessage(sessionId, 'queued after the end', true)
        await service.refreshTranscripts()
        expect(service.store.get(sessionId)?.status).toBe('idle')

        await passes(3_000)

        expect(sent()).toEqual(['queued after the end'])
        expect(service.store.get(sessionId)).toMatchObject({ queuedCount: 0 })
      } finally {
        await service.stop()
      }
    })

    it('leaves a head due at rest alone when the same pass takes in a new turn', async () => {
      const { service, sessionId, log, sent, passes, settle } = await idleTerminal()
      try {
        log('session.idle', Date.now() - 500)
        await service.sendMessage(sessionId, 'queued after the end', true)
        await service.refreshTranscripts()
        await passes(750)
        const atRest: Map<string, { since: number }> = service['queuesAtRest']
        const since = atRest.get(sessionId)?.since ?? Number.NaN
        while (performance.now() + 750 - since < 1_500) await passes(750)
        expect(sent()).toEqual([])

        // The pass in which the head falls due reads a turn that started.
        log('user.message', Date.now(), { content: 'typed in the pane' })
        log('assistant.turn_start', Date.now(), { turnId: '1' })
        vi.advanceTimersByTime(750)
        await service.refreshTranscripts()
        await settle()

        expect(service.store.get(sessionId)?.status).not.toBe('idle')
        expect(sent()).toEqual([])
      } finally {
        await service.stop()
      }
    })

    it('sends a message whose enqueue read running while the hub took in the end within 3 s', async () => {
      const { service, sessionId, log, sent, passes, settle } = await idleTerminal()
      try {
        // Between the status read and the queue's own lock, the hub takes in
        // the end, and whatever that wakes finds nothing queued yet.
        const internals = service as unknown as { enqueuePrompt: (...args: unknown[]) => Promise<unknown> }
        const enqueue = internals.enqueuePrompt.bind(service)
        vi.spyOn(internals, 'enqueuePrompt').mockImplementationOnce(async (...args) => {
          log('session.idle', Date.now() - 500)
          await service.refreshTranscripts()
          await settle()
          expect(service.store.get(sessionId)?.status).toBe('idle')
          return enqueue(...args)
        })
        await service.sendMessage(sessionId, 'queued across the end', true)
        await passes(3_000)

        expect(sent()).toEqual(['queued across the end'])
      } finally {
        await service.stop()
      }
    })

    it('leaves the usual case to the end of the turn, which sends it once', async () => {
      const { service, sessionId, log, sent, passes } = await idleTerminal()
      try {
        await service.sendMessage(sessionId, 'queued during the turn', true)
        log('session.idle', Date.now() + 500)
        await service.refreshTranscripts()
        expect(sent()).toEqual(['queued during the turn'])

        log('session.idle', Date.now() + 1_000)
        await passes(3_000)

        expect(sent()).toEqual(['queued during the turn'])
      } finally {
        await service.stop()
      }
    })

    const blockers: Array<[string, (service: AgentService, sessionId: string, holdDrain: () => void) => unknown]> = [
      ['a question is open', (service, sessionId) => service.store.update(sessionId, (session) => {
        session.pendingUserInput = { requestId: 'terminal:question', question: 'Choose', choices: ['A'], allowFreeform: false }
      })],
      ['a permission is open', (service, sessionId) => service.store.update(sessionId, (session) => {
        session.pendingPermission = { requestId: 'terminal:permission', title: 'Run it?', options: [] }
      })],
      ['a send failed', (service, sessionId) => service.store.update(sessionId, (session) => {
        session.failedPrompt = { content: 'failed', failedAt: new Date().toISOString() }
      })],
      ['the head shows an error', (service, sessionId) => service.store.update(sessionId, (session) => {
        session.queueState = { state: 'error', promptId: 'left-queued', message: 'Failed', updatedAt: new Date().toISOString() }
      })],
      ['the session is interrupted', (service, sessionId) => service.store.update(sessionId, (session) => {
        session.interruption = { detectedAt: new Date().toISOString(), previousStatus: 'idle', cause: 'terminal-stopped' }
      })],
      ['the session is archived', (service, sessionId) => service.store.update(sessionId, (session) => {
        session.archivedAt = new Date().toISOString()
      })],
      ['the queue is held', (service, sessionId) => { service['heldTerminalQueues'].set(sessionId, 1) }],
      ['startup owns the queue', (service, sessionId) => { service['startupTerminalQueues'].add(sessionId) }],
      ['a claim retry is pending', (service, sessionId) => {
        service['pendingTerminalQueueClaims'].set(sessionId, { retryAt: Date.now() + 60_000, retryDelay: 60_000 })
      }],
      ['a drain is running', (_service, _sessionId, holdDrain) => { holdDrain() }],
      ['rediscovery owns the queue', (service, sessionId) => { service['rediscoveredTerminalQueues'].set(sessionId, 'resume') }],
      ['the queue waits for Reopen', (service, sessionId) => {
        service['terminalQueueStates'].set(sessionId, {
          state: 'waiting', promptId: 'left-queued', message: 'Reopen the session to resume queued delivery.',
          updatedAt: new Date().toISOString(),
        })
      }],
    ]

    it.each(blockers)('leaves a queue at rest alone while %s', async (_name, block) => {
      const { service, sessionId, log, sent, passes, holdDrain } = await idleTerminal()
      try {
        log('session.idle', Date.now() - 500)
        await service.refreshTranscripts()
        expect(service.store.get(sessionId)?.status).toBe('idle')
        await service.store.enqueuePrompt(sessionId, {
          id: 'left-queued', content: 'left queued', createdAt: new Date().toISOString(),
        })
        await block(service, sessionId, holdDrain)

        await passes(3_000)

        expect(sent()).toEqual([])
      } finally {
        await service.stop()
      }
    })

    it('leaves a folder-trust head at rest alone', async () => {
      const { service, sessionId, log, sent, passes } = await idleTerminal()
      try {
        log('session.idle', Date.now() - 500)
        await service.refreshTranscripts()
        await service.store.enqueuePrompt(sessionId, {
          id: 'left-queued', content: 'left queued', createdAt: new Date().toISOString(),
          folderTrustRequestId: 'trust-1',
        })

        await passes(3_000)

        expect(sent()).toEqual([])
      } finally {
        await service.stop()
      }
    })

    it('hands a busy pane to the drain’s own retry, which sends once', async () => {
      const { service, sessionId, log, sent, passes, setPaneBusy, terminal } = await idleTerminal()
      try {
        log('session.idle', Date.now() - 500)
        await service.sendMessage(sessionId, 'queued after the end', true)
        await service.refreshTranscripts()
        setPaneBusy(true)

        await passes(3_000)
        expect(sent()).toEqual([])
        expect(terminal.capture).toHaveBeenCalled()
        expect(service['pendingTerminalQueueClaims'].has(sessionId)).toBe(true)

        setPaneBusy(false)
        await passes(10_000)

        expect(sent()).toEqual(['queued after the end'])
      } finally {
        await service.stop()
      }
    })

    it('leaves a due head to the pass that takes in a log changed since the last one', async () => {
      const { service, sessionId, terminal, log, sent, passes, settle } = await idleTerminal()
      try {
        log('session.idle', Date.now() - 500)
        await service.sendMessage(sessionId, 'queued after the end', true)
        await service.refreshTranscripts()
        // The due check reads the terminal, and the log grows meanwhile.
        const before = terminal.has.mock.calls.length
        terminal.has.mockImplementationOnce(async () => {
          log('session.idle', Date.now() - 400)
          return true
        })
        let checks = 0
        while (terminal.has.mock.calls.length === before) {
          if ((checks += 1) > 10) throw new Error('The head never fell due')
          await passes(750)
        }
        expect(sent()).toEqual([])

        vi.advanceTimersByTime(750)
        await service.refreshTranscripts()
        await settle()

        expect(sent()).toEqual(['queued after the end'])
      } finally {
        await service.stop()
      }
    })

    it('leaves a due head queued when a turn starts while the check reads the log', async () => {
      const { service, sessionId, terminal, log, sent, passes, settle, logDuringRead } = await idleTerminal()
      try {
        log('session.idle', Date.now() - 500)
        await service.sendMessage(sessionId, 'queued after the end', true)
        await service.refreshTranscripts()
        // The due check's read of the log is the first one after the terminal answers.
        const before = terminal.has.mock.calls.length
        terminal.has.mockImplementationOnce(async () => {
          logDuringRead(() => {
            log('user.message', Date.now(), { content: 'typed in the pane' })
            log('assistant.turn_start', Date.now(), { turnId: '1' })
          })
          return true
        })
        let checks = 0
        while (terminal.has.mock.calls.length === before) {
          if ((checks += 1) > 10) throw new Error('The head never fell due')
          await passes(750)
        }
        vi.advanceTimersByTime(750)
        await service.refreshTranscripts()
        await settle()

        expect(service.store.get(sessionId)?.status).not.toBe('idle')
        expect(sent()).toEqual([])
        const [queued] = service.store.get(sessionId)?.queuedPrompts ?? []
        expect(queued).toMatchObject({ content: 'queued after the end' })
        await service.updateQueuedPrompt(sessionId, queued!.id, 'edited while the turn runs')
        expect(service.store.get(sessionId)?.queuedPrompts?.[0]).toMatchObject({ content: 'edited while the turn runs' })
      } finally {
        await service.stop()
      }
    })

    it('leaves a queue alone when the log ends in a shutdown and the terminal still answers', async () => {
      const { service, sessionId, terminal, log, sent, passes } = await idleTerminal()
      try {
        log('session.idle', Date.now() - 1_000)
        log('session.shutdown', Date.now() - 500, { shutdownType: 'routine' })
        await service.sendMessage(sessionId, 'queued after the shutdown', true)
        await service.refreshTranscripts()

        await passes(3_000)

        expect(terminal.has).toHaveBeenCalled()
        expect(sent()).toEqual([])
        expect(service.store.get(sessionId)).toMatchObject({ queuedCount: 1 })
        expect(service.store.get(sessionId)?.failedPrompt).toBeUndefined()
        expect(service.store.get(sessionId)?.queueState).toBeUndefined()
      } finally {
        await service.stop()
      }
    })

    it('forgets a queue at rest whose session discovery dropped', async () => {
      const { service, sessionId, log, sent, passes } = await idleTerminal()
      try {
        log('session.idle', Date.now() - 500)
        await service.sendMessage(sessionId, 'queued after the end', true)
        await service.refreshTranscripts()
        await passes(750)
        const external: Set<string> = service['externalSessionIds']
        external.delete(sessionId)
        await passes(3_000)

        // Back after discovery: it rests 1.5 s again before it goes.
        external.add(sessionId)
        await passes(750)
        expect(sent()).toEqual([])
        await passes(1_500)

        expect(sent()).toEqual(['queued after the end'])
      } finally {
        await service.stop()
      }
    })
  })

  it('retries an idle terminal queue in FIFO order after its composer becomes ready', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] })
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const sessionId = client.session.sessionId
    client.nextSessionList = Promise.resolve([{
      sessionId,
      startTime: new Date(),
      modifiedTime: new Date(),
      summary: 'External session',
      isRemote: false,
      context: { workingDirectory: directory },
    }])
    let eventVersion = 'events-v1'
    let events = JSON.parse(JSON.stringify([{
      type: 'session.idle',
      id: 'old-idle',
      parentId: null,
      timestamp: new Date(Date.now() - 1_000).toISOString(),
      data: {},
    }])) as SessionEvent[]
    let pane = 'Waiting for background shells'
    const notReady = Object.assign(
      new Error('The terminal is not ready for this input.'),
      {
        statusCode: 409,
        uncertainDelivery: false,
        reasonCode: 'terminal-not-ready.queue',
      },
    )
    const terminal = {
      has: vi.fn(async () => true),
      send: vi.fn(async () => true),
      sendWhenIdle: vi.fn()
        .mockRejectedValueOnce(notReady)
        .mockResolvedValue(true),
      capture: vi.fn(async () => pane),
      cancel: vi.fn(async () => true),
    }
    const store = new SessionStore(path.join(directory, 'state'))
    const claim = vi.spyOn(store, 'claimTerminalQueuedPrompt')
    const service = new AgentService(
      store,
      client,
      async () => [{
        id: sessionId,
        cwd: directory,
        title: 'Active Copilot session',
        updatedAt: new Date().toISOString(),
      }],
      async () => undefined,
      async () => events,
      async () => eventVersion,
      terminal,
      // Every transcript pass reads the workspace metadata. Left on the real
      // filesystem, a pass with no retry due can still be reading when the
      // faked clock reaches the poll the retry is due on, and that poll, like
      // the refreshes below, joins the stale pass instead of starting one.
      async () => undefined,
      async () => undefined,
    )
    const errors: string[] = []
    let published = 0
    service.on('event', (event) => {
      if (event.type === 'error') errors.push(event.message)
      if (event.type === 'session.upserted') published += 1
    })
    try {
      await service.start()
      const first = await service.sendMessage(sessionId, 'first queued prompt', true)
      const second = await service.sendMessage(sessionId, 'second queued prompt', true)

      expect(second.queuedPrompts?.map((prompt) => prompt.content)).toEqual([
        'first queued prompt',
        'second queued prompt',
      ])
      // Copilot waiting on its shells frees the prompt by itself.
      expect(first.queueState).toBeUndefined()
      expect(errors).toEqual([])
      expect(claim).not.toHaveBeenCalled()

      await vi.advanceTimersByTimeAsync(800)
      await Promise.all([service.refreshTranscripts(), service.refreshTranscripts()])
      expect(claim).not.toHaveBeenCalled()
      expect(terminal.sendWhenIdle).not.toHaveBeenCalled()
      const waitingPublications = published

      await vi.advanceTimersByTimeAsync(800)
      await Promise.all([service.refreshTranscripts(), service.refreshTranscripts()])
      expect(published).toBe(waitingPublications)
      expect(claim).not.toHaveBeenCalled()

      pane = '\u257b\u2584\u2584\n\u2503\n\u2579\u2580\u2580\n / commands'
      await vi.advanceTimersByTimeAsync(1_600)
      await Promise.all([service.refreshTranscripts(), service.refreshTranscripts()])
      expect(terminal.sendWhenIdle.mock.calls).toEqual([
        [sessionId, 'first queued prompt', queueDeliveryOptions],
      ])
      expect(claim).toHaveBeenCalledOnce()
      expect(service.getSession(sessionId)).toMatchObject({
        status: 'idle',
        queuedPrompts: [
          { content: 'first queued prompt' },
          { content: 'second queued prompt' },
        ],
      })
      expect(service.getSession(sessionId)?.queueState).toBeUndefined()

      await vi.advanceTimersByTimeAsync(1_600)
      await Promise.all([service.refreshTranscripts(), service.refreshTranscripts()])
      expect(terminal.sendWhenIdle.mock.calls).toEqual([
        [sessionId, 'first queued prompt', queueDeliveryOptions],
        [sessionId, 'first queued prompt', queueDeliveryOptions],
      ])
      expect(claim).toHaveBeenCalledTimes(2)
      expect(service.getSession(sessionId)).toMatchObject({
        status: 'running',
        queuedPrompts: [{ content: 'second queued prompt' }],
      })

      events = JSON.parse(JSON.stringify([
        ...events,
        {
          type: 'assistant.turn_end',
          id: 'fresh-completion',
          parentId: null,
          timestamp: new Date(Date.now() + 1_000).toISOString(),
          data: {},
        },
      ])) as SessionEvent[]
      eventVersion = 'events-v2'
      await Promise.all([service.refreshTranscripts(), service.refreshTranscripts()])

      expect(terminal.sendWhenIdle.mock.calls).toEqual([
        [sessionId, 'first queued prompt', queueDeliveryOptions],
        [sessionId, 'first queued prompt', queueDeliveryOptions],
        [sessionId, 'second queued prompt', queueDeliveryOptions],
      ])
      expect(service.getSession(sessionId)).toMatchObject({
        status: 'running',
        queuedPrompts: [],
        queuedCount: 0,
      })
      expect(service.getSession(sessionId)?.queueState).toBeUndefined()
      expect(errors).toEqual([])
    } finally {
      await service.stop()
      vi.useRealTimers()
    }
  })

  // A turn can end with shells it started still running. Copilot then keeps
  // its interrupt key on the row, cut to fit the pane, while its prompt takes a
  // new message. The event log, not the row, says the turn is over with a shell
  // still running; only background agents and an open turn hold queued text.
  describe('a queue behind a turn that left only background shells running', () => {
    const rule = '─'.repeat(80)
    const pane = (footer: string, draft = '') => [
      '● STARTED', '', rule, draft ? `❯ ${draft}` : '❯', rule, footer,
    ].join('\n')
    // As Copilot drew them in 80-column panes: cut with an ellipsis, beside
    // the time waited and the output size, to its first letters, or to its
    // spinner.
    const shellsWaits = [
      ' ● Waiting for background s… · 136 B ctrl+c interrupt GPT-6.1 Sol · High · (9%)',
      ' ● Waiting for bac… · 1m 06s · 136 B ctrl+c interrupt GPT-6.1 Sol · High · (9%)',
      ' Autopilot · Allow All · ◉ Wai… ctrl+c    Claude Opus 5.5 · Max · 1M context (6…',
      ' Autopilot · Allow All · ◉ ctrl+c    Claude Opus 5.5 · Max · 1M context (6…',
      // Copilot 1.0.123 drops the interrupt key from this wait (#1019).
      ' ● Waiting for background s… · 19m 57s · 1.8 KiB Claude Opus 5.5 · High · (35%)',
    ]
    const work = ' Autopilot · Allow All · ◉ Wor ctrl+c    Claude Opus 5.5 · Max · 1M context (6…'
    const noPrompt = 'Waiting for background shells'
    const prompt = 'Why are these preview features not available to be tested?'
    const typedBesideShells = (sessionId: string) => [
      sessionId, prompt, false,
      {
        allowDuringAgentExecution: true,
        backgroundShellsOnly: { eventLog: expect.any(Function) },
        ...queueDeliveryOptions,
      },
    ]

    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date', 'performance'] })
    })

    afterEach(() => {
      vi.useRealTimers()
    })

    // Queues the head while a turn runs that started `sleep 300` in the
    // background, unless `shell` is false. `endTurn` then logs the turn's end
    // and takes it in, which drains the queue. `log` adds to Copilot's log;
    // `unseen` keeps the hub from taking the addition in before it drains.
    async function queuedBehindTurn(
      initialPane: string,
      queue: (service: AgentService, sessionId: string) => Promise<unknown>,
      { shell = true }: { shell?: boolean } = {},
    ) {
      const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
      directories.push(directory)
      const client = new FakeCopilotClient()
      const sessionId = client.session.sessionId
      client.nextSessionList = Promise.resolve([{
        sessionId, startTime: new Date(), modifiedTime: new Date(),
        summary: 'External session', isRemote: false, context: { workingDirectory: directory },
      }])
      let version = 'events-v1'
      let events = JSON.parse(JSON.stringify([
        {
          type: 'assistant.turn_start', id: 'turn', parentId: null,
          timestamp: new Date(Date.now() - 60_000).toISOString(), data: {},
        },
        ...(shell
          ? [{
              type: 'tool.execution_start', id: 'sleep-start', parentId: 'turn',
              timestamp: new Date(Date.now() - 59_000).toISOString(),
              data: {
                toolCallId: 'sleep-call', toolName: 'bash',
                arguments: { command: 'sleep 300', description: 'Sleep in the background', mode: 'async' },
              },
            }]
          : []),
      ])) as SessionEvent[]
      const current = { pane: initialPane }
      const terminal = {
        has: vi.fn(async () => true),
        send: vi.fn(async () => true),
        sendWhenIdle: vi.fn(async () => true),
        capture: vi.fn(async () => current.pane),
        cancel: vi.fn(async () => true),
      }
      const service = new AgentService(
        new SessionStore(path.join(directory, 'state')),
        client,
        async () => [{
          id: sessionId, cwd: directory, title: 'Active Copilot session',
          updatedAt: new Date().toISOString(),
        }],
        async () => undefined,
        async () => events,
        async () => version,
        terminal,
      )
      const queueStates: Array<string | undefined> = []
      service.on('event', (event: ServerEvent) => {
        if (event.type === 'session.upserted' && event.session.id === sessionId) {
          queueStates.push(event.session.queueState?.state)
        }
      })
      await service.start()
      await service.store.updateStatus(sessionId, 'running')
      await queue(service, sessionId)
      expect(terminal.send).not.toHaveBeenCalled()
      expect(terminal.sendWhenIdle).not.toHaveBeenCalled()
      const log = (type: string, extra: Record<string, unknown> = {}, unseen = false) => {
        events = JSON.parse(JSON.stringify([...events, {
          type, id: `${type}-${events.length}`, parentId: events.at(-1)?.id ?? null,
          timestamp: new Date(Date.now() + 1_000).toISOString(), data: {}, ...extra,
        }])) as SessionEvent[]
        if (!unseen) version = `events-v${events.length}`
      }
      const endTurn = async () => {
        log('assistant.turn_end')
        log('session.idle')
        await service.refreshTranscripts()
      }
      // Lets the waiting head's retry come due, and takes in what changed.
      const retry = async () => {
        await vi.advanceTimersByTimeAsync(800)
        await service.refreshTranscripts()
      }
      return { service, terminal, current, sessionId, queueStates, log, endTurn, retry }
    }

    it.each(shellsWaits)('types the head prompt in as soon as the turn ends: %s', async (footer) => {
      const { service, terminal, sessionId, queueStates, endTurn } = await queuedBehindTurn(
        pane(footer), (service, sessionId) => service.sendMessage(sessionId, prompt, true),
      )

      await endTurn()

      expect(terminal.send.mock.calls).toEqual([typedBesideShells(sessionId)])
      expect(terminal.sendWhenIdle).not.toHaveBeenCalled()
      expect(service.getSession(sessionId)).toMatchObject({
        status: 'running',
        foregroundTurnActive: true,
        activity: 'Sent queued prompt',
        queuedPrompts: [],
        queuedCount: 0,
      })
      expect(service.getSession(sessionId)?.queueState).toBeUndefined()
      expect(queueStates).not.toContain('waiting')
    })

    // Copilot's /model switches in place and leaves the shells running, so a
    // queued model change goes in beside them as a queued prompt does.
    const typedAsModelSwitch = (sessionId: string, command: string) => [
      sessionId, command, false,
      {
        allowDuringAgentExecution: true,
        backgroundShellsOnly: { eventLog: expect.any(Function) },
        confirm: expect.any(Function),
      },
    ]
    it('types a queued /model with one model in beside the shells as soon as the turn ends', async () => {
      const command = '/model gpt-6.2-sol'
      const { service, terminal, sessionId, endTurn } = await queuedBehindTurn(
        pane(shellsWaits[0]), (service, sessionId) => service.executeCommand(sessionId, command, true),
      )

      await endTurn()

      expect(terminal.send.mock.calls).toEqual([typedAsModelSwitch(sessionId, command)])
      expect(terminal.sendWhenIdle).not.toHaveBeenCalled()
      expect(service.getSession(sessionId)?.queuedPrompts).toEqual([])
    })

    // /model starts no turn, so the shells' busy row after it is not one, and
    // what was queued behind it goes in without a further completion.
    it('delivers what was queued after a /model beside a shell without a further completion', async () => {
      const command = '/model gpt-6.2-sol'
      const { service, terminal, sessionId, endTurn } = await queuedBehindTurn(
        pane(shellsWaits[0]),
        async (service, sessionId) => {
          await service.executeCommand(sessionId, command, true)
          await service.sendMessage(sessionId, prompt, true)
        },
      )

      await endTurn()

      expect(terminal.send.mock.calls).toEqual([typedAsModelSwitch(sessionId, command), typedBesideShells(sessionId)])
      expect(service.getSession(sessionId)?.queuedPrompts).toEqual([])
    })

    // A session in error types an enqueued command at once; a /model would
    // then pass the messages queued before it.
    it('queues a /model behind older messages in a session in error', async () => {
      const command = '/model gpt-6.2-sol'
      const { service, terminal, sessionId } = await queuedBehindTurn(
        pane(shellsWaits[0]), (service, sessionId) => service.sendMessage(sessionId, prompt, true),
      )
      await service.store.updateStatus(sessionId, 'error')

      await service.executeCommand(sessionId, command, true)

      expect(terminal.send.mock.calls.some((call: unknown[]) => call[1] === command)).toBe(false)
      expect(service.getSession(sessionId)?.queuedPrompts?.map((queued) => queued.content)).toEqual([prompt, command])
    })

    // An enqueued /model always goes into the hub's queue, which waits in error.
    it('keeps an enqueued /model queued in a session in error with nothing queued', async () => {
      const command = '/model gpt-6.2-sol'
      const { service, terminal, sessionId, endTurn } = await queuedBehindTurn(pane(shellsWaits[0]), async () => {})
      await endTurn()
      await service.store.updateStatus(sessionId, 'error')

      await service.executeCommand(sessionId, command, true)

      expect(terminal.send).not.toHaveBeenCalled()
      expect(service.getSession(sessionId)?.queuedPrompts?.map((queued) => queued.content)).toEqual([command])
    })

    // A failed message holds the queue as queued rows do.
    it('queues a /model behind a failed message with nothing else queued, and runs it once that is answered', async () => {
      const command = '/model gpt-6.2-sol'
      const { service, terminal, sessionId, endTurn } = await queuedBehindTurn(pane(shellsWaits[0]), async () => {})
      await endTurn()
      const failedAt = new Date().toISOString()
      await service.store.update(sessionId, (stored) => {
        stored.failedPrompt = { content: prompt, failedAt }
      })
      await service.store.updateStatus(sessionId, 'error')

      await service.executeCommand(sessionId, command, true)

      expect(terminal.send).not.toHaveBeenCalled()
      expect(service.getSession(sessionId)?.queuedPrompts?.map((queued) => queued.content)).toEqual([command])

      // The answer goes out first, and the switch after its turn.
      await service.sendMessage(sessionId, prompt, true, failedAt)
      await vi.waitFor(() => expect(terminal.send.mock.calls.map((call: unknown[]) => call[1])).toEqual([prompt]), { timeout: 10_000 })
      await endTurn()

      await vi.waitFor(() => expect(terminal.send.mock.calls[1]).toEqual(typedAsModelSwitch(sessionId, command)), { timeout: 10_000 })
    })

    // Restart takes in the log with the queue held: the turn end it finds
    // there doesn't type the /model before the relaunch, which it follows.
    it('types a queued /model after a restart, not during it', async () => {
      const command = '/model gpt-6.2-sol'
      const { service, terminal, sessionId, log } = await queuedBehindTurn(
        pane(shellsWaits[0]), (service, sessionId) => service.executeCommand(sessionId, command, true),
      )
      const order: string[] = []
      terminal.send.mockImplementation(async () => { order.push('send'); return true })
      Object.assign(terminal, { restart: vi.fn(async () => { order.push('restart'); return true }) })
      log('assistant.turn_end')
      log('session.idle')

      await service.restartSession(sessionId)

      await vi.waitFor(() => expect(terminal.send.mock.calls).toEqual([typedAsModelSwitch(sessionId, command)]), { timeout: 10_000 })
      expect(order).toEqual(['restart', 'send'])
    })

    // The shells' busy row after a /model is no turn, so Copilot's refusal
    // beneath it is read and reported, and the queue goes on.
    it('reports a /model Copilot refuses beside a shell, and delivers what was queued after it', async () => {
      const command = '/model no-such-model'
      const refusal = '✗ Model "no-such-model" is not available.'
      const { service, terminal, current, sessionId, endTurn } = await queuedBehindTurn(
        pane(shellsWaits[0]),
        async (service, sessionId) => {
          await service.executeCommand(sessionId, command, true)
          await service.sendMessage(sessionId, prompt, true)
        },
      )
      terminal.send.mockImplementationOnce(async () => {
        current.pane = [
          '● STARTED', '', `❯ ${command}`, '', `  ${refusal}`, '', rule, '❯', rule, shellsWaits[0],
        ].join('\n')
        return true
      })

      await endTurn()

      await vi.waitFor(() => expect(terminal.send).toHaveBeenCalledTimes(2), { timeout: 10_000 })
      expect(terminal.send.mock.calls).toEqual([typedAsModelSwitch(sessionId, command), typedBesideShells(sessionId)])
      expect(service.getSession(sessionId)?.messages.find(
        (message) => message.role === 'notice' && message.content.startsWith(command),
      )?.content).toContain(refusal)
    })

    // Background agents hold a /model as they hold everything else (#1104).
    const agentsWait = ' ◉ Waiting for background agents ctrl+c stop agents'
    it.each([prompt, '/usage', '/model gpt-6.2-sol'])('still holds %s behind background agents', async (head) => {
      const { service, terminal, current, sessionId, log, endTurn, retry } = await queuedBehindTurn(
        pane(work),
        (service, sessionId) => head.startsWith('/')
          ? service.executeCommand(sessionId, head, true)
          : service.sendMessage(sessionId, head, true),
        { shell: false },
      )
      log('subagent.started', { agentId: 'background-agent' })
      current.pane = pane(agentsWait)

      await endTurn()
      await retry()

      expect(terminal.sendWhenIdle).not.toHaveBeenCalled()
      expect(terminal.send).not.toHaveBeenCalled()
      expect(service.getSession(sessionId)?.queuedPrompts).toMatchObject([{ content: head }])
    })

    it('types in a prompt already waiting for the composer once only the shells are left', async () => {
      const { service, terminal, current, sessionId, queueStates, endTurn, retry } = await queuedBehindTurn(
        pane(noPrompt), (service, sessionId) => service.sendMessage(sessionId, prompt, true),
      )
      await endTurn()
      expect(service.getSession(sessionId)?.queuedPrompts).toMatchObject([{ content: prompt }])
      expect(queueStates).not.toContain('waiting')

      current.pane = pane(shellsWaits[1])
      await retry()

      expect(terminal.send.mock.calls).toEqual([typedBesideShells(sessionId)])
      expect(service.getSession(sessionId)).toMatchObject({ status: 'running', queuedPrompts: [] })
      expect(service.getSession(sessionId)?.queueState).toBeUndefined()
    })

    // Before the paste and again before Enter, the terminal asks the event log
    // whether the turn is still over, with a shell and no background agent.
    it('hands the terminal the event log to check under its send lock', async () => {
      const { terminal, sessionId, log, endTurn } = await queuedBehindTurn(
        pane(shellsWaits[0]), (service, sessionId) => service.sendMessage(sessionId, prompt, true),
      )
      await endTurn()
      expect(terminal.send.mock.calls).toEqual([typedBesideShells(sessionId)])
      const options = (terminal.send.mock.calls[0] as unknown[])[3] as {
        backgroundShellsOnly: { eventLog: () => Promise<{ turnOver: boolean; shellsRunning: boolean }> }
      }
      const { eventLog } = options.backgroundShellsOnly

      expect(await eventLog()).toEqual({ turnOver: true, shellsRunning: true })
      log('assistant.turn_start')
      expect(await eventLog()).toMatchObject({ turnOver: false })
      log('session.idle')
      expect(await eventLog()).toEqual({ turnOver: true, shellsRunning: true })
      log('subagent.started', { agentId: 'background-agent' })
      expect(await eventLog()).toMatchObject({ turnOver: false })
    })

    it.each([
      ['no shell still running', { shell: false }, pane(shellsWaits[0]), prompt],
      ['a row naming other work', {}, pane(work), prompt],
      ['a command at the head', {}, pane(shellsWaits[0]), '/usage'],
      ['/model without a model, which opens its picker', {}, pane(shellsWaits[0]), '/model'],
      ['/model with more than a model', {}, pane(shellsWaits[0]), '/model gpt-6.2-sol high'],
      [
        'a prompt holding unsent text',
        {},
        pane(
          ' ● Waiting for ba… · 136 B ctrl+c interrupt · ctrl+q enqueue GPT-6.1 Sol · High · (9%)',
          'an unsent draft',
        ),
        prompt,
      ],
      ['no prompt drawn', {}, noPrompt, prompt],
    ])('keeps waiting, with nothing typed, for %s', async (_case, setup, initialPane, head) => {
      const { service, terminal, sessionId, queueStates, endTurn } = await queuedBehindTurn(
        initialPane,
        (service, sessionId) => head.startsWith('/')
          ? service.executeCommand(sessionId, head, true)
          : service.sendMessage(sessionId, head, true),
        setup,
      )

      await endTurn()

      expect(terminal.send).not.toHaveBeenCalled()
      expect(terminal.sendWhenIdle).not.toHaveBeenCalled()
      expect(service.getSession(sessionId)).toMatchObject({
        status: 'idle',
        queuedPrompts: [{ content: head }],
      })
      // Copilot is busy, so the wait ends by itself and is not shown.
      expect(service.getSession(sessionId)?.queueState).toBeUndefined()
      expect(queueStates).not.toContain('waiting')
    })

    // The hub takes the log in on its own schedule, so the drain reads it
    // afresh: a turn or a background agent begun since holds the prompt.
    it.each([
      ['a turn begun since', 'assistant.turn_start', {}],
      ['a background agent started since', 'subagent.started', { agentId: 'background-agent' }],
    ])('keeps waiting, with nothing typed, for %s', async (_case, type, extra) => {
      const { service, terminal, current, sessionId, queueStates, log, endTurn, retry } = await queuedBehindTurn(
        pane(noPrompt), (service, sessionId) => service.sendMessage(sessionId, prompt, true),
      )
      await endTurn()
      log(type, extra, true)
      current.pane = pane(shellsWaits[0])

      await retry()

      expect(terminal.send).not.toHaveBeenCalled()
      expect(terminal.sendWhenIdle).not.toHaveBeenCalled()
      expect(service.getSession(sessionId)).toMatchObject({
        status: 'idle',
        queuedPrompts: [{ content: prompt }],
      })
      expect(service.getSession(sessionId)?.queueState).toBeUndefined()
      expect(queueStates).not.toContain('waiting')
    })

    // A message wakes an idle agent without restarting it, so a turn can
    // leave more shells than the panel lists, all newer than an agent that is
    // working again. The rows cut to a spinner cannot say which is waited on.
    it('keeps waiting, with nothing typed, beside a woken agent older than a hundred shells', async () => {
      const { service, terminal, sessionId, queueStates, log, endTurn } = await queuedBehindTurn(
        pane(shellsWaits[3]), (service, sessionId) => service.sendMessage(sessionId, prompt, true),
      )
      const at = (offset: number) => new Date(Date.now() - 58_000 + offset).toISOString()
      const agent = { toolCallId: 'review-call', agentId: 'reviewer' }
      log('subagent.started', { timestamp: at(0), data: agent })
      log('subagent.completed', { timestamp: at(1_000), data: agent })
      log('system.notification', {
        timestamp: at(2_000), data: { kind: { type: 'agent_idle', agentId: 'reviewer' } },
      })
      for (let index = 0; index <= MAX_BACKGROUND_TASKS; index += 1) {
        log('tool.execution_start', {
          timestamp: at(3_000 + index * 100),
          data: {
            toolCallId: `shell-call-${index}`, toolName: 'bash',
            arguments: { command: 'sleep 300', mode: 'async' },
          },
        })
      }
      log('user.message', { timestamp: at(20_000), agentId: 'reviewer', data: { content: 'Rebase again' } })
      log('assistant.turn_start', { timestamp: at(20_100), agentId: 'reviewer', data: { turnId: '0' } })

      await endTurn()

      expect(terminal.send).not.toHaveBeenCalled()
      expect(terminal.sendWhenIdle).not.toHaveBeenCalled()
      expect(service.getSession(sessionId)).toMatchObject({
        status: 'idle',
        queuedPrompts: [{ content: prompt }],
      })
      expect(service.getSession(sessionId)?.queueState).toBeUndefined()
      expect(queueStates).not.toContain('waiting')
    })

    it('leaves a prompt queued while the turn is still open', async () => {
      const { service, terminal, sessionId } = await queuedBehindTurn(
        pane(shellsWaits[0]), (service, sessionId) => service.sendMessage(sessionId, prompt, true),
      )

      await service['drainTerminalQueue'](sessionId)

      expect(terminal.send).not.toHaveBeenCalled()
      expect(terminal.sendWhenIdle).not.toHaveBeenCalled()
      expect(service.getSession(sessionId)).toMatchObject({
        status: 'running',
        queuedPrompts: [{ content: prompt }],
      })
    })
  })

  // Copilot's prompt is often out of reach for a while after its turn: it is
  // still working, waiting on background shells or agents, or redrawing. The
  // queue region already says the prompt is queued, and the wait ends by
  // itself, so it is neither shown nor counted as needing the reader. A wait
  // they can end is shown, saying how.
  describe('a terminal queue waiting for Copilot\'s prompt', () => {
    const composer = '\u257b\u2584\u2584\n\u2503\n\u2579\u2580\u2580'
    const ready = `${composer}\n / commands`
    const busy = `${composer}\n Working · esc interrupt`
    const overlay = 'Select a session\n- session one\n↑/↓ to navigate · enter to select · esc to cancel'
    const prompt = 'Queued while Copilot was busy'

    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date', 'performance'] })
    })

    afterEach(() => {
      vi.useRealTimers()
    })

    // Queues `prompt` while a turn runs, then shows `paneAfterTurn` once the
    // turn ends.
    async function queuedForPrompt(paneAfterTurn: string, queue = true, content = prompt) {
      const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
      directories.push(directory)
      const client = new FakeCopilotClient()
      const sessionId = client.session.sessionId
      client.nextSessionList = Promise.resolve([{
        sessionId, startTime: new Date(), modifiedTime: new Date(),
        summary: 'External session', isRemote: false, context: { workingDirectory: directory },
      }])
      let version = 'events-v1'
      let events = JSON.parse(JSON.stringify([{
        type: 'assistant.turn_start', id: 'turn', parentId: null,
        timestamp: new Date(Date.now() - 60_000).toISOString(), data: {},
      }])) as SessionEvent[]
      const current = {
        pane: busy,
        // When set, the time the terminal reports its key was pressed at.
        keyAt: undefined as number | undefined,
        key: 'queue' as 'Enter' | 'queue',
        afterKey: undefined as (() => Promise<void>) | undefined,
        // Runs after the service last read the log and before the key.
        beforeKey: undefined as (() => void) | undefined,
        // Runs while the send waits for the terminal to be ready.
        beforeReady: undefined as (() => void) | undefined,
        // When set, the log's version cannot be read.
        versionUnread: false,
        // Whether the terminal's owner is still listed, and found.
        listed: true,
        // When set, the log cannot be read.
        logUnread: false,
      }
      const terminal = {
        has: vi.fn(async () => current.listed),
        send: vi.fn(async () => true),
        // As the terminal does, nothing is typed until its prompt is free.
        sendWhenIdle: vi.fn(async (
          _id: string,
          _content: string,
          options?: {
            queueDelivery?: { shellEvidence: () => Promise<unknown> }
            onSubmitted?: (working: boolean | undefined, key: 'Enter' | 'queue') => void
          },
        ) => {
          current.beforeReady?.()
          if (!terminalInputReady(current.pane)) {
            throw Object.assign(new Error('The terminal is not ready for this input.'), {
              statusCode: 409, uncertainDelivery: false, reasonCode: 'terminal-not-ready.queue',
            })
          }
          // The last reading: the log, then the pane, then the key.
          await options?.queueDelivery?.shellEvidence()
          current.beforeKey?.()
          if (current.keyAt !== undefined) options?.onSubmitted?.(undefined, current.key)
          await current.afterKey?.()
          return true
        }),
        capture: vi.fn(async () => current.pane),
        cancel: vi.fn(async () => true),
      }
      const build = (store: SessionStore) => new AgentService(
        store,
        client,
        async () => current.listed ? [{
          id: sessionId, cwd: directory, title: 'Active Copilot session',
          updatedAt: new Date().toISOString(),
        }] : [],
        async () => undefined,
        async () => {
          if (current.logUnread) throw new Error('synthetic unreadable log')
          return events
        },
        async () => current.versionUnread ? undefined : version,
        terminal,
        async () => undefined,
        async () => undefined,
      )
      const service = build(new SessionStore(path.join(directory, 'state')))
      // The hub restarted: a new store read from the same file, and a service on it.
      const reopen = async () => {
        await service.stop()
        const next = build(new SessionStore(path.join(directory, 'state')))
        await next.start()
        return next
      }
      const published: Array<SessionDetail['queueState']> = []
      service.on('event', (event: ServerEvent) => {
        if (event.type === 'session.upserted' && event.session.id === sessionId) {
          published.push(event.session.queueState)
        }
      })
      await service.start()
      await service.store.updateStatus(sessionId, 'running')
      if (queue) await service.sendMessage(sessionId, content, true)
      current.pane = paneAfterTurn
      let serial = events.length
      const log = (type: string, data: Record<string, unknown> = {}, at = Date.now() + 1_000, envelope: Record<string, unknown> = {}) => {
        const id = `${type}-${serial}`
        events = JSON.parse(JSON.stringify([...events, {
          type, id, parentId: events.at(-1)?.id ?? null,
          timestamp: new Date(at).toISOString(), data, ...envelope,
        }])) as SessionEvent[]
        serial += 1
        version = `events-v${serial}`
        return id
      }
      const endTurn = async () => {
        log('assistant.turn_end')
        log('session.idle')
        await service.refreshTranscripts()
      }
      // Lets `ms` pass, and takes in what changed as the watcher would.
      const wait = async (ms: number) => {
        await vi.advanceTimersByTimeAsync(ms)
        await service.refreshTranscripts()
      }
      const shown = () => service.getSession(sessionId)?.queueState
      // The log reader's window moves past its first `count` events, carrying
      // the lifecycle records at `carried` in front of it as the reader does.
      const forget = (count: number, carried: readonly number[] = []) => {
        events = [
          ...carried.map((index) => Object.assign({ ...events[index] }, { [CARRIED_FROM_BEFORE_WINDOW]: true })),
          ...events.slice(count),
        ]
        version = `events-v${serial}-from-${count}`
      }
      const logged = () => events.length
      return { service, terminal, current, sessionId, published, log, endTurn, wait, shown, forget, logged, reopen }
    }

    it.each([
      ['its busy row, still drawn after the log says idle', busy],
      ['background agents', `${composer}\n Waiting for background agents · esc interrupt`],
      ['background shells', 'Waiting for background shells'],
      ['a redraw that has not drawn the prompt yet', ''],
    ])('waits for %s without a notice or a call for attention', async (_case, initialPane) => {
      const { service, terminal, current, sessionId, published, endTurn, wait, shown } =
        await queuedForPrompt(initialPane)

      await endTurn()
      await wait(800)
      await wait(1_600)

      expect(terminal.send).not.toHaveBeenCalled()
      expect(terminal.sendWhenIdle).not.toHaveBeenCalled()
      // Nothing that marks the session as needing the reader.
      expect(service.getSession(sessionId)).toMatchObject({
        status: 'idle',
        queuedPrompts: [{ content: prompt }],
      })
      expect(service.getSession(sessionId)?.pendingPermission).toBeUndefined()
      expect(service.getSession(sessionId)?.pendingUserInput).toBeUndefined()
      expect(shown()).toBeUndefined()
      expect(published.filter(Boolean)).toEqual([])

      current.pane = ready
      await wait(3_200)

      expect(terminal.sendWhenIdle.mock.calls).toEqual([[sessionId, prompt, queueDeliveryOptions]])
      expect(service.getSession(sessionId)?.queuedPrompts).toEqual([])
      expect(published.filter(Boolean)).toEqual([])
    })

    it('tells the reader to close a full-screen view, then delivers once it is closed', async () => {
      const { service, terminal, current, sessionId, endTurn, wait, shown } = await queuedForPrompt(overlay)

      await endTurn()

      expect(terminal.sendWhenIdle).not.toHaveBeenCalled()
      expect(shown()).toEqual({
        state: 'waiting',
        promptId: service.getSession(sessionId)?.queuedPrompts?.[0]?.id,
        message: 'Close the full-screen view in the terminal to deliver queued messages.',
        updatedAt: expect.any(String),
      })

      current.pane = ready
      await wait(800)

      expect(terminal.sendWhenIdle.mock.calls).toEqual([[sessionId, prompt, queueDeliveryOptions]])
      expect(shown()).toBeUndefined()
    })

    it.each([
      [
        'its prompt',
        [
          'Session in use',
          'This session appears to be in use by another CLI or application.',
          '❯ 1. Resume anyway',
          '  2. Go back (Esc)',
          '↑/↓ to navigate · enter to select · esc to cancel',
        ].join('\n'),
        'Copilot says this session is already in use. Choose Resume anyway in the permission card to deliver queued messages.',
      ],
      [
        'its warning under the prompt',
        `${composer}\n This session may already be in use by another CLI or application.`,
        'Copilot says this session is already in use by another client or application. Close it there to deliver queued messages.',
      ],
    ])('tells the reader how to free a session Copilot finds in use: %s', async (_case, inUse, message) => {
      const { terminal, current, sessionId, endTurn, wait, shown } = await queuedForPrompt(inUse)

      await endTurn()

      expect(terminal.sendWhenIdle).not.toHaveBeenCalled()
      expect(shown()).toMatchObject({ state: 'waiting', message })

      current.pane = ready
      await wait(800)

      expect(terminal.sendWhenIdle.mock.calls).toEqual([[sessionId, prompt, queueDeliveryOptions]])
      expect(shown()).toBeUndefined()
    })

    it.each([
      ['empty', ''],
      ['unreadable', 'Native pane is still loading'],
    ])('tells the reader only once the pane has stayed %s past the grace period', async (_case, pane) => {
      const { terminal, published, endTurn, wait, shown } = await queuedForPrompt(pane)

      await endTurn()
      for (let waited = 0; waited < 25_000; waited += 5_000) await wait(5_000)

      expect(shown()).toBeUndefined()
      expect(published.filter(Boolean)).toEqual([])

      for (let waited = 0; waited < 15_000; waited += 5_000) await wait(5_000)

      expect(shown()).toMatchObject({
        state: 'waiting',
        message: 'Copilot\'s prompt has not appeared in the terminal. Check the terminal to deliver queued messages.',
      })
      expect(terminal.send).not.toHaveBeenCalled()
    })

    // The pane going blank again after Copilot worked, or after it found the
    // session in use, is a new wait: the earlier blank pane counts for nothing.
    it.each(['Copilot works', 'Copilot finds the session in use'] as const)(
      'waits out the grace period afresh once %s in between',
      async (between) => {
        const { service, current, log, endTurn, wait, shown } = await queuedForPrompt('')
        await endTurn()
        for (let waited = 0; waited < 25_000; waited += 5_000) await wait(5_000)
        expect(shown()).toBeUndefined()

        if (between === 'Copilot works') {
          current.pane = busy
          log('assistant.turn_start')
          // Taken in before the next look, which then finds the turn by the log.
          await service.refreshTranscripts()
          await wait(5_000)
          current.pane = ''
          await endTurn()
        } else {
          current.pane = `${composer}\n This session may already be in use by another CLI or application.`
          await wait(5_000)
          expect(shown()?.message).toMatch(/already in use/)
          current.pane = ''
          await wait(5_000)
        }

        expect(shown()).toBeUndefined()
        for (let waited = 0; waited < 25_000; waited += 5_000) await wait(5_000)
        expect(shown()).toBeUndefined()
        for (let waited = 0; waited < 15_000; waited += 5_000) await wait(5_000)
        expect(shown()?.message).toMatch(/has not appeared in the terminal/)
      },
    )

    it('withdraws the notice once Copilot is working again', async () => {
      const { service, current, log, endTurn, wait, shown } = await queuedForPrompt(overlay)
      await endTurn()
      expect(shown()?.message).toMatch(/full-screen view/)

      // The reader closed the view and started a turn in the terminal.
      current.pane = busy
      log('assistant.turn_start')
      await service.refreshTranscripts()
      await wait(800)

      expect(shown()).toBeUndefined()
    })

    it('looks at the prompt again within 5 seconds however long it has waited', async () => {
      const { terminal, current, sessionId, endTurn, wait } = await queuedForPrompt(busy)

      await endTurn()
      for (let waited = 0; waited < 180_000; waited += 5_000) await wait(5_000)
      expect(terminal.sendWhenIdle).not.toHaveBeenCalled()

      current.pane = ready
      await wait(5_000)

      expect(terminal.sendWhenIdle.mock.calls).toEqual([[sessionId, prompt, queueDeliveryOptions]])
    })

    it('delivers as soon as the log says a later turn has ended', async () => {
      const { service, terminal, current, sessionId, log, endTurn, wait } = await queuedForPrompt(busy)
      await endTurn()
      await wait(800)
      await wait(1_600)
      log('assistant.turn_start')
      await service.refreshTranscripts()
      expect(service.getSession(sessionId)?.status).toBe('running')

      current.pane = ready
      await endTurn()

      expect(terminal.sendWhenIdle.mock.calls).toEqual([[sessionId, prompt, queueDeliveryOptions]])
    })

    it('still asks for Reopen once the session is interrupted', async () => {
      const { service, sessionId, endTurn, wait, shown } = await queuedForPrompt(busy)
      await endTurn()
      expect(shown()).toBeUndefined()

      await service.store.update(sessionId, (session) => {
        session.interruption = { detectedAt: new Date().toISOString(), previousStatus: 'idle' }
      })
      await wait(800)

      expect(shown()).toMatchObject({
        state: 'waiting',
        message: 'Reopen the session to resume queued delivery.',
      })
    })

    it('takes Reopen back once the session is back, though Copilot is working', async () => {
      const { service, sessionId, log, endTurn, wait, shown } = await queuedForPrompt(busy)
      await endTurn()
      await service.store.update(sessionId, (session) => {
        session.interruption = { detectedAt: new Date().toISOString(), previousStatus: 'idle' }
      })
      await wait(800)
      expect(shown()?.message).toBe('Reopen the session to resume queued delivery.')

      // Discovery finds the owner again while it works on a turn, and wakes the queue.
      await service.store.update(sessionId, (session) => { session.interruption = undefined })
      log('assistant.turn_start')
      await service.refreshTranscripts()
      await service['drainTerminalQueue'](sessionId)

      expect(service.getSession(sessionId)?.status).toBe('running')
      expect(shown()).toBeUndefined()
    })

    it('looks again as soon as its retry is due, not at the watcher\'s next pass', async () => {
      const { service, terminal, current, sessionId, endTurn } = await queuedForPrompt(busy)
      // Leaves the watcher's passes behind: only the retry itself may look.
      vi.useRealTimers()
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date', 'performance'] })
      await endTurn()
      expect(terminal.sendWhenIdle).not.toHaveBeenCalled()

      current.pane = ready
      await vi.advanceTimersByTimeAsync(750)
      await Promise.all([...service['terminalQueueWakeups'].values()])

      expect(terminal.sendWhenIdle.mock.calls).toEqual([[sessionId, prompt, queueDeliveryOptions]])
    })

    // A queued message is confirmed by the first message Copilot logs after
    // its key: one held behind a running turn is logged when that turn ends,
    // and is dropped with it if the turn is stopped.
    describe('confirmed by the first message logged after its key', () => {
      const notices = (service: AgentService, sessionId: string) =>
        service.getSession(sessionId)?.messages.filter((message) => message.role === 'notice') ?? []
      const droppedNotice = expect.objectContaining({
        content: `This message was waiting behind the agent's turn when that turn was stopped, so it was not sent. Its text:\n\n${prompt}`,
      })
      // A stop decides only on a read begun 2 s of monotonic time after it was first read.
      const stopSettled = async (service: AgentService) => {
        await service.refreshTranscripts()
        await vi.advanceTimersByTimeAsync(2_000)
        await service.refreshTranscripts()
      }

      // Delivered with Ctrl+Q while a turn whose message was logged
      // `startedBeforeKey` ms before the key runs.
      async function deliveredBehindTurn(turnMessage = 'Typed at the terminal', startedBeforeKey = 500) {
        const harness = await queuedForPrompt(ready)
        const keyAt = Date.now() - 5_000
        harness.current.keyAt = keyAt
        await harness.endTurn()
        expect(harness.terminal.sendWhenIdle.mock.calls).toEqual([[harness.sessionId, prompt, queueDeliveryOptions]])
        // Placed after the last event logged before it was typed.
        expect(harness.service.store.terminalHandoff(harness.sessionId))
          .toMatchObject({ content: prompt, submitKey: 'queue', keyAfter: 'session.idle-2' })
        harness.log('user.message', { content: turnMessage }, keyAt - startedBeforeKey)
        harness.log('assistant.turn_start', {}, keyAt - startedBeforeKey + 1)
        await harness.service.refreshTranscripts()
        expect(harness.service.store.terminalHandoff(harness.sessionId)).toMatchObject({ content: prompt })
        return { ...harness, keyAt }
      }

      it('is confirmed by the message logged when the turn ahead of it ends, and finished only by its own turn', async () => {
        const { service, sessionId, log, keyAt } = await deliveredBehindTurn()
        const dispatchedAt = service.store.queueDispatchAt(sessionId)
        expect(dispatchedAt).toBeDefined()

        log('assistant.turn_end', {}, keyAt + 1_000)
        await service.refreshTranscripts()
        expect(service.store.terminalHandoff(sessionId)).toMatchObject({ content: prompt })
        log('user.message', { content: prompt }, keyAt + 1_080)
        log('assistant.turn_start', {}, keyAt + 1_081)
        await service.refreshTranscripts()

        // The turn ahead ended before the message: the delivery still runs.
        expect(notices(service, sessionId)).toEqual([])
        expect(service.store.queueDispatchAt(sessionId)).toBe(dispatchedAt)
        expect(service.getSession(sessionId)?.status).toBe('running')

        log('assistant.turn_end', {}, keyAt + 5_000)
        log('session.idle', {}, keyAt + 5_001)
        await stopSettled(service)

        expect(service.store.terminalHandoff(sessionId)).toBeUndefined()
        expect(service.store.queueDispatchAt(sessionId)).toBeUndefined()
        expect(notices(service, sessionId)).toEqual([])
      })

      it.each([
        ['its colour codes as colours', 'Queued \u001b[1;31mwhile\u001b[0m busy', 'Queued while busy'],
        ['a lone surrogate as the replacement character', 'Queued \ud800 busy', 'Queued \ufffd busy'],
        ['an erase-line code as nothing', 'Queued \u001b[Kwhile busy', 'Queued while busy'],
        ['a hyperlink code as its text', 'Queued \u001b]8;;https://example.invalid/\u001b\\while\u001b]8;;\u001b\\ busy', 'Queued while busy'],
        ['a line separator as a line break', 'Queued\u2028while busy', 'Queued\nwhile busy'],
        ['a next-line control as a line break', 'Queued\u0085while busy', 'Queued\nwhile busy'],
        ['a vertical tab as nothing, as Copilot logs it', 'Queued \vwhile busy', 'Queued while busy'],
        ['a form feed as nothing, as a vertical tab', 'Queued \fwhile busy', 'Queued while busy'],
        ['a NUL as nothing', 'Queued wh\0ile busy', 'Queued while busy'],
        ['a bell as nothing', 'Queued wh\u0007ile busy', 'Queued while busy'],
        ['CRLF line ends as line breaks', 'Queued\r\nwhile\r\nbusy', 'Queued\nwhile\nbusy'],
        ['a tab as the four spaces Copilot logs', 'Queued\twhile busy', 'Queued    while busy'],
        ['trailing spaces on a line trimmed', 'Queued while busy  \nnow', 'Queued while busy\nnow'],
      ])('overrules a stop by its own message, logged with %s', async (_case, content, logged) => {
        const { service, sessionId, current, log, endTurn } = await queuedForPrompt(ready, true, content)
        current.keyAt = Date.now() - 5_000
        await endTurn()
        expect(service.store.terminalHandoff(sessionId)).toMatchObject({ content })

        log('abort', {}, current.keyAt + 1)
        log('user.message', { content: logged }, current.keyAt + 1_000)
        log('assistant.turn_start', {}, current.keyAt + 1_001)
        log('assistant.turn_end', {}, current.keyAt + 2_000)
        log('session.idle', {}, current.keyAt + 2_001)
        await stopSettled(service)

        expect(service.store.terminalHandoff(sessionId)).toBeUndefined()
        expect(notices(service, sessionId)).toEqual([])
      })

      it('is not overruled by a message that differs from its text only by a space', async () => {
        const { service, sessionId, current, log, endTurn } = await queuedForPrompt(ready, true, 'Queued while busy')
        current.keyAt = Date.now() - 5_000
        await endTurn()
        expect(service.store.terminalHandoff(sessionId)).toMatchObject({ content: 'Queued while busy' })

        log('abort', {}, current.keyAt + 1)
        log('user.message', { content: 'Queuedwhile busy' }, current.keyAt + 1_000)
        log('session.idle', {}, current.keyAt + 1_001)
        await stopSettled(service)

        expect(service.store.terminalHandoff(sessionId)).toBeUndefined()
        expect(notices(service, sessionId)).toHaveLength(1)
      })

      it('is not confirmed by a message the transcript does not show', async () => {
        const { service, sessionId, log, keyAt } = await deliveredBehindTurn()

        log('user.message', { content: prompt, source: 'agent-synthetic' }, keyAt + 500)
        log('user.message', { content: `<skill-context>${prompt}</skill-context>` }, keyAt + 600)
        log('abort', {}, keyAt + 1_000)
        log('session.idle', {}, keyAt + 1_001)
        await stopSettled(service)

        expect(service.store.terminalHandoff(sessionId)).toBeUndefined()
        expect(notices(service, sessionId)).toEqual([droppedNotice])
      })

      it('records a stop under a question, keeping the session as the card left it', async () => {
        const { service, sessionId } = await deliveredBehindTurn()
        const handoff = service.store.terminalHandoff(sessionId)!
        const question = { requestId: 'terminal:synthetic', question: 'Synthetic question?', choices: [], allowFreeform: true }
        await service.store.update(sessionId, (session) => {
          session.pendingUserInput = question
          session.status = 'waiting'
          session.activity = 'Synthetic question?'
        })

        await service.store.expireTerminalHandoff(sessionId, handoff.id, service.store.observeTranscript(sessionId), {
          dropped: { status: 'idle', foregroundTurnActive: false },
        })

        expect(service.store.terminalHandoff(sessionId)).toBeUndefined()
        expect(notices(service, sessionId)).toEqual([droppedNotice])
        expect(service.getSession(sessionId)).toMatchObject({
          status: 'waiting', activity: 'Synthetic question?', pendingUserInput: question,
        })
      })

      it.each([
        ['a steer typed at the terminal', { content: 'Synthetic steer', delivery: 'steering' }],
        ['an autopilot continuation', { content: 'Synthetic continuation', source: 'autopilot', isAutopilotContinuation: true }],
      ])('is not confirmed by %s in the turn ahead of it', async (_case, message) => {
        const { service, sessionId, log, keyAt } = await deliveredBehindTurn()

        log('user.message', message, keyAt + 500)
        log('abort', {}, keyAt + 1_000)
        log('session.idle', {}, keyAt + 1_001)
        await stopSettled(service)

        expect(service.store.terminalHandoff(sessionId)).toBeUndefined()
        expect(notices(service, sessionId)).toEqual([droppedNotice])
      })

      it('is confirmed by a steer when Enter sent it', async () => {
        const harness = await queuedForPrompt(ready)
        const keyAt = Date.now() - 5_000
        harness.current.keyAt = keyAt
        harness.current.key = 'Enter'
        await harness.endTurn()
        expect(harness.service.store.terminalHandoff(harness.sessionId)).toMatchObject({ submitKey: 'Enter' })

        harness.log('user.message', { content: prompt, delivery: 'steering' }, keyAt + 300)
        harness.log('assistant.turn_end', {}, keyAt + 1_000)
        harness.log('session.idle', {}, keyAt + 1_001)
        await harness.service.refreshTranscripts()

        expect(harness.service.store.terminalHandoff(harness.sessionId)).toBeUndefined()
        expect(notices(harness.service, harness.sessionId)).toEqual([])
      })

      it('is confirmed by its own text even when the transcript hides it', async () => {
        const { service, sessionId, log, keyAt } = await deliveredBehindTurn()
        // Copilot runs a message that begins with system context, unshown.
        const handoff = service.store.terminalHandoff(sessionId)!
        await service.store.update(sessionId, (session) => {
          Object.assign(session, {
            terminalHandoff: { ...handoff, content: `<system_reminder>Synthetic</system_reminder>\r\n\t${prompt}  ` },
          })
        })

        log('user.message', { content: `<system_reminder>Synthetic</system_reminder>\n    ${prompt}` }, keyAt + 1_080)
        log('assistant.turn_end', {}, keyAt + 5_000)
        log('session.idle', {}, keyAt + 5_001)
        await stopSettled(service)

        expect(service.store.terminalHandoff(sessionId)).toBeUndefined()
        expect(notices(service, sessionId)).toEqual([])
      })

      it.each([
        ['a steer', { delivery: 'steering' }],
        ['an autopilot continuation', { source: 'autopilot', isAutopilotContinuation: true }],
      ])('stays dropped when only %s with its text follows the stop', async (_case, extra) => {
        const { service, sessionId, log, keyAt } = await deliveredBehindTurn()

        log('abort', {}, keyAt + 1)
        log('user.message', { content: prompt, ...extra }, keyAt + 2)
        log('session.idle', {}, keyAt + 3)
        await stopSettled(service)

        expect(service.store.terminalHandoff(sessionId)).toBeUndefined()
        expect(notices(service, sessionId)).toEqual([droppedNotice])
      })

      it('is finished by a completion logged after its message, whatever its time', async () => {
        const { service, sessionId, log, keyAt } = await deliveredBehindTurn()
        log('assistant.turn_end', {}, keyAt + 500)
        log('session.idle', {}, keyAt + 501)
        log('user.message', { content: prompt }, keyAt + 1_000)
        await service.refreshTranscripts()
        expect(service.store.terminalHandoff(sessionId)).toMatchObject({ content: prompt })

        // A clock step back: logged after its message, timed before it.
        log('assistant.turn_end', {}, keyAt + 900)
        log('session.idle', {}, keyAt + 901)
        await stopSettled(service)

        expect(service.store.terminalHandoff(sessionId)).toBeUndefined()
        expect(service.store.queueDispatchAt(sessionId)).toBeUndefined()
        expect(notices(service, sessionId)).toEqual([])
      })

      it.each([
        ['ran', true],
        ['never logged', false],
      ])('is judged from the log Restart takes in first, not by a restart begun before a poll (%s)', async (_case, ran) => {
        const { service, sessionId, terminal, log, keyAt } = await deliveredBehindTurn()
        const restart = vi.fn(async () => true)
        Object.assign(terminal, { restart })
        log('assistant.turn_end', {}, keyAt + 500)
        log('session.idle', {}, keyAt + 501)
        if (ran) {
          log('user.message', { content: prompt }, keyAt + 1_000)
          log('assistant.turn_end', {}, keyAt + 1_500)
          log('session.idle', {}, keyAt + 1_501)
        }
        // The runtime options reported idle before the transcript was polled.
        await service.store.updateStatus(sessionId, 'idle')

        if (ran) {
          await expect(service.restartSession(sessionId)).resolves.toMatchObject({ status: 'idle' })
          expect(restart).toHaveBeenCalledOnce()
          expect(service.store.terminalHandoff(sessionId)).toBeUndefined()
          expect(service.getSession(sessionId)?.failedPrompt).toBeUndefined()
          expect(notices(service, sessionId)).toEqual([])
        } else {
          // Still waiting for its turn: busy, so Restart changes nothing.
          await expect(service.restartSession(sessionId)).rejects.toMatchObject({ reasonCode: 'restart.not-idle' })
          expect(restart).not.toHaveBeenCalled()
          expect(service.store.terminalHandoff(sessionId)).toMatchObject({ content: prompt })
          expect(notices(service, sessionId)).toEqual([])
        }
      })

      it('is dropped with the notice by a stop logged after its key, then Restart goes on with the queue', async () => {
        const { service, sessionId, terminal, log, keyAt } = await deliveredBehindTurn()
        const restart = vi.fn(async () => true)
        Object.assign(terminal, { restart })
        log('abort', {}, keyAt + 1_000)
        log('session.idle', {}, keyAt + 1_001)
        await stopSettled(service)
        expect(service.store.terminalHandoff(sessionId)).toBeUndefined()

        await expect(service.restartSession(sessionId)).resolves.toMatchObject({ status: 'idle' })

        expect(restart).toHaveBeenCalledOnce()
        expect(notices(service, sessionId)).toEqual([droppedNotice])
        expect(service.getSession(sessionId)?.failedPrompt).toBeUndefined()
        expect(service.store.queueDispatchAt(sessionId)).toBeUndefined()
      })

      it('is expired by a restart whose log cannot be read once the terminal was relaunched', async () => {
        const { service, sessionId, terminal, log, keyAt } = await deliveredBehindTurn()
        Object.assign(terminal, { restart: vi.fn(async () => true) })
        log('assistant.turn_end', {}, keyAt + 500)
        log('session.idle', {}, keyAt + 501)
        await service.refreshTranscripts()
        await service.store.updateStatus(sessionId, 'idle')
        Object.assign(service, { sessionEventReader: async () => { throw new Error('Synthetic unreadable log') } })

        await expect(service.restartSession(sessionId)).resolves.toMatchObject({ status: 'idle' })

        expect(service.getSession(sessionId)?.status).toBe('idle')
        expect(service.store.terminalHandoff(sessionId)).toBeUndefined()
        expect(notices(service, sessionId)).toEqual([expect.objectContaining({
          content: expect.stringContaining('The terminal was restarted before its delivered message had a recorded turn.'),
        })])
      })

      it('is finished when Copilot resumes in the middle of its turn', async () => {
        const { service, sessionId, log, keyAt } = await deliveredBehindTurn()
        log('assistant.turn_end', {}, keyAt + 500)
        log('session.idle', {}, keyAt + 501)
        log('user.message', { content: prompt }, keyAt + 1_000)
        log('assistant.turn_start', {}, keyAt + 1_001)
        await service.refreshTranscripts()
        expect(service.store.terminalHandoff(sessionId)).toMatchObject({ content: prompt })

        log('session.resume', {}, keyAt + 5_000)
        await stopSettled(service)

        expect(service.store.terminalHandoff(sessionId)).toBeUndefined()
        expect(service.store.queueDispatchAt(sessionId)).toBeUndefined()
        expect(notices(service, sessionId)).toEqual([])
      })

      it('is not dropped by a stop logged between its key time and its own message', async () => {
        const { service, sessionId, log, keyAt } = await deliveredBehindTurn()

        log('abort', {}, keyAt + 1)
        log('user.message', { content: 'Typed in between' }, keyAt + 2)
        log('user.message', { content: prompt }, keyAt + 3)
        log('assistant.turn_end', {}, keyAt + 5_000)
        log('session.idle', {}, keyAt + 5_001)
        await stopSettled(service)

        expect(service.store.terminalHandoff(sessionId)).toBeUndefined()
        expect(notices(service, sessionId)).toEqual([])
      })

      it('is not started by another turn\'s message logged between the last read of the log and its key, and is dropped by the stop', async () => {
        const harness = await queuedForPrompt(ready)
        const { service, sessionId, current, log } = harness
        current.keyAt = Date.now() - 5_000
        // Typed at the terminal after the log was read, and logged after the key time.
        current.beforeKey = () => {
          log('user.message', { content: 'Typed at the terminal' }, Date.now())
          log('assistant.turn_start', {}, Date.now() + 1)
        }
        await harness.endTurn()
        expect(service.store.terminalHandoff(sessionId)).toMatchObject({ content: prompt, keyAfter: 'session.idle-2' })

        log('abort', {}, Date.now() + 1_000)
        log('session.idle', {}, Date.now() + 1_001)
        await stopSettled(service)

        expect(service.store.terminalHandoff(sessionId)).toBeUndefined()
        expect(notices(service, sessionId)).toEqual([droppedNotice])
      })

      it('is placed after a resume logged while the send waited for the terminal to be ready, and started by its message', async () => {
        const harness = await queuedForPrompt(ready)
        const { service, sessionId, current, log } = harness
        current.keyAt = Date.now() - 5_000
        let resumed: string | undefined
        // A terminal still starting logs its resume before the send can type.
        current.beforeReady = () => {
          resumed ??= log('session.resume', {}, Date.now())
        }
        await harness.endTurn()
        expect(service.store.terminalHandoff(sessionId)).toMatchObject({ content: prompt, keyAfter: resumed })

        log('user.message', { content: prompt }, Date.now() + 1_000)
        log('assistant.turn_start', {}, Date.now() + 1_001)
        log('assistant.turn_end', {}, Date.now() + 5_000)
        log('session.idle', {}, Date.now() + 5_001)
        await stopSettled(service)

        expect(service.store.terminalHandoff(sessionId)).toBeUndefined()
        expect(notices(service, sessionId)).toEqual([])
      })

      it('is dropped by a stop the clock dated an hour before its key', async () => {
        const { service, sessionId, log, keyAt } = await deliveredBehindTurn()

        log('abort', {}, keyAt - 3_600_000)
        log('session.idle', {}, keyAt - 3_599_999)
        await stopSettled(service)

        expect(service.store.terminalHandoff(sessionId)).toBeUndefined()
        expect(notices(service, sessionId)).toEqual([droppedNotice])
      })

      it.each([['session.shutdown'], ['session.shutdown', 'session.resume']])('is dropped in the same pass when Copilot logs %s after its key', async (...types) => {
        const { service, sessionId, terminal, log, keyAt } = await deliveredBehindTurn()
        // The process ended: no message of ours can follow, and its terminal is closed.
        terminal.capture.mockRejectedValue(new Error('synthetic closed terminal'))

        for (const [offset, type] of types.entries()) log(type, {}, keyAt + 1_000 + offset)
        log('session.idle', {}, keyAt + 1_100)
        await service.refreshTranscripts()

        expect(service.store.terminalHandoff(sessionId)).toBeUndefined()
        expect(notices(service, sessionId)).toEqual([droppedNotice])
      })

      // Copilot started with --resume writes its resume only with the next
      // input, so the resume of the process we typed into can be read before
      // our own message: it waits the settle as an abort does.
      it('is started by its own message read after a resume no shutdown after its key preceded', async () => {
        const { service, sessionId, log, keyAt } = await deliveredBehindTurn()

        log('session.resume', {}, keyAt - 7_000)
        await service.refreshTranscripts()
        expect(service.store.terminalHandoff(sessionId)).toMatchObject({ content: prompt })
        expect(notices(service, sessionId)).toEqual([])

        await vi.advanceTimersByTimeAsync(1_000)
        log('user.message', { content: prompt }, keyAt + 1_000)
        log('assistant.turn_start', {}, keyAt + 1_001)
        log('assistant.turn_end', {}, keyAt + 5_000)
        log('session.idle', {}, keyAt + 5_001)
        await stopSettled(service)

        expect(service.store.terminalHandoff(sessionId)).toBeUndefined()
        expect(notices(service, sessionId)).toEqual([])
      })

      it('is dropped by a resume no shutdown after its key preceded once the settle wait passes without its message', async () => {
        const { service, sessionId, log, keyAt } = await deliveredBehindTurn()

        log('session.resume', {}, keyAt + 1_000)
        await service.refreshTranscripts()
        expect(service.store.terminalHandoff(sessionId)).toMatchObject({ content: prompt })
        expect(notices(service, sessionId)).toEqual([])

        await stopSettled(service)

        expect(service.store.terminalHandoff(sessionId)).toBeUndefined()
        expect(notices(service, sessionId)).toEqual([droppedNotice])
      })

      it('is dropped in the same pass when an abort is followed by the process ending', async () => {
        const { service, sessionId, terminal, log, keyAt } = await deliveredBehindTurn()
        terminal.capture.mockRejectedValue(new Error('synthetic closed terminal'))

        log('abort', {}, keyAt + 1_000)
        log('session.shutdown', {}, keyAt + 1_001)
        await service.refreshTranscripts()

        expect(service.store.terminalHandoff(sessionId)).toBeUndefined()
        expect(notices(service, sessionId)).toEqual([droppedNotice])
      })

      it('is dropped at once when the same text is typed again after a shutdown and resume in one read', async () => {
        const { service, sessionId, log, keyAt } = await deliveredBehindTurn()

        log('session.shutdown', {}, keyAt + 1_000)
        log('session.resume', {}, keyAt + 1_001)
        log('user.message', { content: prompt }, keyAt + 1_002)
        log('assistant.turn_start', {}, keyAt + 1_003)
        await service.refreshTranscripts()

        expect(service.store.terminalHandoff(sessionId)).toBeUndefined()
        expect(notices(service, sessionId)).toEqual([droppedNotice])
      })

      it('is not started by an older message with its text when the log could not be read before the key', async () => {
        const harness = await queuedForPrompt(ready)
        const { service, sessionId, current, log } = harness
        log('user.message', { content: prompt }, Date.now() - 30_000)
        log('assistant.turn_start', {}, Date.now() - 29_000)
        current.keyAt = Date.now()
        current.beforeReady = () => { current.logUnread = true }
        current.beforeKey = () => { current.logUnread = false }
        await harness.endTurn()
        expect(service.store.terminalHandoff(sessionId)).toMatchObject({ content: prompt, submitKey: 'queue' })
        expect(service.store.terminalHandoff(sessionId)?.keyAfter).toBeUndefined()

        log('assistant.turn_end', {}, Date.now() + 1_000)
        log('session.idle', {}, Date.now() + 1_001)
        await service.refreshTranscripts()

        expect(service.store.terminalHandoff(sessionId)).toMatchObject({ content: prompt })
        expect(service.store.terminalHandoff(sessionId)?.startedEventId).toBeUndefined()
      })

      it('is not started by another visible message after Enter', async () => {
        const harness = await queuedForPrompt(ready)
        const keyAt = Date.now() - 5_000
        harness.current.keyAt = keyAt
        harness.current.key = 'Enter'
        await harness.endTurn()
        expect(harness.service.store.terminalHandoff(harness.sessionId)).toMatchObject({ submitKey: 'Enter' })

        harness.log('user.message', { content: 'Another synthetic message' }, keyAt + 300)
        harness.log('assistant.turn_start', {}, keyAt + 301)
        harness.log('assistant.turn_end', {}, keyAt + 1_000)
        harness.log('session.idle', {}, keyAt + 1_001)
        await harness.service.refreshTranscripts()

        expect(harness.service.store.terminalHandoff(harness.sessionId)).toMatchObject({ content: prompt })
        expect(harness.service.store.terminalHandoff(harness.sessionId)?.startedEventId).toBeUndefined()
      })

      it('is finished once its message and completion left the window and no turn is open', async () => {
        const { service, sessionId, log, keyAt, forget, logged } = await deliveredBehindTurn()
        const aheadEnd = logged()
        log('assistant.turn_end', {}, keyAt + 500)
        log('user.message', { content: prompt }, keyAt + 1_000)
        log('assistant.turn_start', {}, keyAt + 1_001)
        await service.refreshTranscripts()
        expect(service.store.terminalHandoff(sessionId))
          .toMatchObject({ startedEventId: expect.stringMatching(/^user\.message-/) })

        // Both leave the window unread; the reader carries the lifecycle
        // records in front, the completion last.
        const completion = logged()
        log('assistant.turn_end', {}, keyAt + 5_000)
        log('tool.execution_complete', {}, keyAt + 6_000)
        forget(completion + 1, [aheadEnd, aheadEnd + 2, completion])
        await service.refreshTranscripts()

        expect(service.store.terminalHandoff(sessionId)).toBeUndefined()
        expect(service.store.queueDispatchAt(sessionId)).toBeUndefined()
        expect(notices(service, sessionId)).toEqual([])
      })

      it('is not finished by a log that briefly reads empty once its start was seen', async () => {
        const { service, sessionId, log, keyAt, forget, logged } = await deliveredBehindTurn()
        log('assistant.turn_end', {}, keyAt + 500)
        log('user.message', { content: prompt }, keyAt + 1_000)
        log('assistant.turn_start', {}, keyAt + 1_001)
        await service.refreshTranscripts()
        expect(service.store.terminalHandoff(sessionId))
          .toMatchObject({ startedEventId: expect.stringMatching(/^user\.message-/) })

        forget(logged())
        await service.refreshTranscripts()

        expect(service.store.terminalHandoff(sessionId)).toMatchObject({ content: prompt })
      })

      it('expires when only a background agent idled without completing, its message never logged', async () => {
        const { service, sessionId, log, keyAt, wait } = await deliveredBehindTurn()
        log('subagent.started', { toolCallId: 'review-call', agentId: 'reviewer', agentName: 'reviewer', executionMode: 'background' }, keyAt + 200)
        log('assistant.turn_end', {}, keyAt + 500)
        log('session.idle', {}, keyAt + 501)
        log('system.notification', { kind: { type: 'agent_idle', agentId: 'reviewer' } }, keyAt + 600)
        await wait(65_000)
        await wait(65_000)

        expect(service.store.terminalHandoff(sessionId)).toBeUndefined()
        expect(service.getSession(sessionId)?.failedPrompt).toMatchObject({ content: prompt, uncertain: true })
      })

      it.each([false, true])('is settled from the log before discovery finds its terminal gone and marks it interrupted (hub restarted: %s)', async (restarted) => {
        const harness = await deliveredBehindTurn()
        const { sessionId, current, log, keyAt } = harness
        log('session.shutdown', {}, keyAt + 1_000)
        current.listed = false
        const before = harness.service.store.terminalHandoff(sessionId)
        expect(before).toMatchObject({ submitKey: 'queue', keyAfter: expect.any(String), dispatchedAt: expect.any(String) })
        // A hub restart reads the store back from its file; a discovered
        // session is not open by the hub, so it is marked interrupted here.
        const service = restarted ? await harness.reopen() : harness.service
        expect(service.store.terminalHandoff(sessionId)).toEqual(before)
        if (restarted) await service.store.markInterrupted(sessionId, 'restart')

        await service.refreshDiscovery()

        expect(service.store.terminalHandoff(sessionId)).toBeUndefined()
        expect(service.store.queueDispatchAt(sessionId)).toBeUndefined()
        expect(notices(service, sessionId)).toEqual([droppedNotice])
        if (restarted) await service.stop()
      })

      it('is left to its own timeout when its terminal goes before its key was pressed', async () => {
        const { service, sessionId, current, endTurn } = await queuedForPrompt(ready)
        await endTurn()
        expect(service.store.terminalHandoff(sessionId)).toMatchObject({ content: prompt })
        expect(service.store.terminalHandoff(sessionId)?.submitKey).toBeUndefined()
        current.listed = false

        await service['settleOwnerlessHandoff'](sessionId)

        expect(service.store.terminalHandoff(sessionId)).toMatchObject({ content: prompt })
        expect(notices(service, sessionId)).toEqual([])
      })

      it('is kept when a fresh look finds its terminal after all', async () => {
        const { service, sessionId, current, terminal, log, keyAt } = await deliveredBehindTurn()
        log('session.shutdown', {}, keyAt + 1_000)
        current.listed = false
        terminal.has.mockResolvedValue(true)

        await service['settleOwnerlessHandoff'](sessionId)

        expect(service.store.terminalHandoff(sessionId)).toMatchObject({ content: prompt })
        expect(notices(service, sessionId)).toEqual([])
      })

      it('says its delivery is uncertain when its log cannot be read as its terminal goes', async () => {
        const { service, sessionId, current, keyAt, log } = await deliveredBehindTurn()
        log('session.shutdown', {}, keyAt + 1_000)
        current.listed = false
        current.logUnread = true

        await service.refreshDiscovery()

        expect(service.store.terminalHandoff(sessionId)).toBeUndefined()
        expect(notices(service, sessionId)).toEqual([
          expect.objectContaining({ content: expect.stringContaining('did not start a recorded turn') }),
        ])
      })

      it('says its delivery is uncertain when its terminal goes with no stop logged after its key', async () => {
        const { service, sessionId, current } = await deliveredBehindTurn()
        current.listed = false

        await service.refreshDiscovery()

        expect(service.store.terminalHandoff(sessionId)).toBeUndefined()
        expect(notices(service, sessionId)).toEqual([expect.objectContaining({ content: expect.stringContaining('did not start a recorded turn') })])
      })

      it('keeps an open question\'s card when its terminal goes and its log cannot be read', async () => {
        const { service, sessionId, current } = await deliveredBehindTurn()
        const question = { requestId: 'terminal:synthetic', question: 'Synthetic question?', choices: [], allowFreeform: true }
        await service.store.update(sessionId, (session) => {
          session.pendingUserInput = question
          session.status = 'waiting'
          session.activity = 'Synthetic question?'
        })
        current.logUnread = true
        current.listed = false

        await service['settleOwnerlessHandoff'](sessionId)

        expect(service.store.terminalHandoff(sessionId)).toBeUndefined()
        expect(notices(service, sessionId)).toEqual([expect.objectContaining({ content: expect.stringContaining('did not start a recorded turn') })])
        expect(service.getSession(sessionId)).toMatchObject({
          status: 'waiting', activity: 'Synthetic question?', pendingUserInput: question,
        })
      })

      it('is finished without a notice when its terminal is gone after the log took in its message', async () => {
        const { service, sessionId, current, log, keyAt } = await deliveredBehindTurn()
        log('assistant.turn_end', {}, keyAt + 500)
        log('user.message', { content: prompt }, keyAt + 1_000)
        log('assistant.turn_start', {}, keyAt + 1_001)
        log('session.shutdown', {}, keyAt + 2_000)
        current.listed = false

        await service.refreshDiscovery()

        expect(service.store.terminalHandoff(sessionId)).toBeUndefined()
        expect(service.store.queueDispatchAt(sessionId)).toBeUndefined()
        expect(notices(service, sessionId)).toEqual([])
      })

      it('is finished without a notice when its terminal goes after its start was seen and its log cannot be read', async () => {
        const { service, sessionId, current, log, keyAt } = await deliveredBehindTurn()
        log('assistant.turn_end', {}, keyAt + 500)
        log('user.message', { content: prompt }, keyAt + 1_000)
        log('assistant.turn_start', {}, keyAt + 1_001)
        await service.refreshTranscripts()
        expect(service.store.terminalHandoff(sessionId)?.startedEventId).toEqual(expect.any(String))
        current.logUnread = true
        current.listed = false

        await service.refreshDiscovery()

        expect(service.store.terminalHandoff(sessionId)).toBeUndefined()
        expect(service.store.queueDispatchAt(sessionId)).toBeUndefined()
        expect(notices(service, sessionId)).toEqual([])
      })

      it('is settled from the log when opening finds its terminal gone after a hub restart', async () => {
        const { service, sessionId, current, log, keyAt } = await deliveredBehindTurn()
        log('session.shutdown', {}, keyAt + 1_000)
        // As after a hub restart: nothing lists the owner, and nothing hydrated it.
        service['externalSessionIds'].delete(sessionId)
        current.listed = false

        const opened = await service.openSession(sessionId)

        expect(opened.interruption).toMatchObject({ cause: 'terminal-stopped' })
        expect(service.store.terminalHandoff(sessionId)).toBeUndefined()
        expect(notices(service, sessionId)).toEqual([droppedNotice])
      })

      it('is settled from the log before recovery relaunches its gone terminal', async () => {
        const { service, terminal, sessionId, log, keyAt } = await deliveredBehindTurn()
        log('session.shutdown', {}, keyAt + 1_000)
        await service.store.updateIf(sessionId, (stored) => {
          stored.managedOpen = true
          stored.backend = 'terminal'
          return true
        })
        terminal.has.mockResolvedValue(false)
        const settledAtRelaunch: unknown[] = []
        const create = vi.fn(async () => {
          settledAtRelaunch.push(service.store.terminalHandoff(sessionId))
        })
        Object.assign(terminal, { create })

        await service['recoverTerminalSession'](sessionId)

        expect(create).toHaveBeenCalledTimes(1)
        expect(settledAtRelaunch).toEqual([undefined])
        expect(notices(service, sessionId)).toEqual([droppedNotice])
      })

      it('forgets its rechecks with the rest of the session\'s runtime', async () => {
        const { service, sessionId, log, keyAt } = await deliveredBehindTurn()
        log('abort', {}, keyAt + 1_000)
        await service.refreshTranscripts()
        const rechecks = service['terminalHandoffRechecks'] as Map<string, number>
        const drops = service['terminalDropsSeen'] as Map<string, unknown>
        expect([rechecks.has(sessionId), drops.has(sessionId)]).toEqual([true, true])

        service['forgetSessionRuntime'](sessionId)

        expect([rechecks.has(sessionId), drops.has(sessionId)]).toEqual([false, false])
      })

      it('takes in a costly session\'s changes though the clock stepped back since the last', async () => {
        const { service, sessionId, log, keyAt } = await deliveredBehindTurn()
        // Taking this session in is costly: its changes wait a minute, once
        // the wait for its just-handed message is over.
        vi.spyOn(service, 'transcriptPace').mockReturnValue(60_000)
        await vi.advanceTimersByTimeAsync(6_000)
        log('session.info', { infoType: 'notice', message: 'Synthetic change' }, keyAt + 500)
        await service.refreshTranscripts(Date.now())
        vi.setSystemTime(Date.now() - 3_600_000)
        log('abort', {}, keyAt + 1_000)
        log('session.idle', {}, keyAt + 1_001)
        await service.refreshTranscripts(Date.now())

        await vi.advanceTimersByTimeAsync(2_500)
        await service.refreshTranscripts(Date.now())

        expect(service.store.terminalHandoff(sessionId)).toBeUndefined()
        expect(notices(service, sessionId)).toEqual([droppedNotice])
      })

      it('is held without a notice while a permission waits in the turn ahead of it', async () => {
        const { service, sessionId, log, keyAt, wait } = await deliveredBehindTurn()

        log('permission.requested', {
          requestId: 'synthetic-permission', permissionRequest: { kind: 'shell', fullCommandText: 'true', intention: 'Synthetic' },
        }, keyAt + 500)
        await service.refreshTranscripts()
        await wait(90_000)

        expect(notices(service, sessionId)).toEqual([])
        expect(service.store.terminalHandoff(sessionId)).toMatchObject({ content: prompt })
      })

      it('keeps its handoff and dispatch when a steer is typed into the turn it waits behind', async () => {
        const { service, sessionId } = await deliveredBehindTurn()
        const handoff = service.store.terminalHandoff(sessionId)
        const dispatchedAt = service.store.queueDispatchAt(sessionId)
        expect(dispatchedAt).toBe(handoff?.dispatchedAt)

        const steerAt = new Date(Date.now() + 5_000).toISOString()
        await service.store.markTerminalPromptDispatched(sessionId, steerAt, 'Sent message', {
          id: 'synthetic-steer', dispatchedAt: steerAt, content: 'Synthetic steer',
          handedAt: new Date().toISOString(), workingAtSubmit: true,
        })

        expect(service.store.terminalHandoff(sessionId)).toEqual(handoff)
        expect(service.store.queueDispatchAt(sessionId)).toBe(dispatchedAt)
        expect(notices(service, sessionId)).toEqual([])
      })

      it('is held without a notice while a background shell runs, then counts from its end', async () => {
        const { service, sessionId, current, log, endTurn, wait } = await queuedForPrompt(ready)
        const keyAt = Date.now() - 5_000
        current.keyAt = keyAt
        log('system.notification', { kind: { type: 'shell_started', shellId: '7' } }, Date.now() - 30_000)
        await endTurn()
        expect(service.store.terminalHandoff(sessionId)).toMatchObject({ content: prompt })

        await wait(90_000)
        expect(notices(service, sessionId)).toEqual([])
        expect(service.store.terminalHandoff(sessionId)).toMatchObject({ content: prompt })

        log('system.notification', { kind: { type: 'shell_completed', shellId: '7', exitCode: 0 } }, Date.now())
        await wait(55_000)
        expect(notices(service, sessionId)).toEqual([])
        await wait(10_000)
        expect(notices(service, sessionId)).toEqual([
          expect.objectContaining({ content: expect.stringContaining('did not start a recorded turn') }),
        ])
      })

      it('says Copilot holds it for background commands only while the turn is over and they run', async () => {
        const { service, sessionId, log, keyAt } = await deliveredBehindTurn()
        const held: Array<SessionDetail['deliveryHeldBy']> = []
        service.on('event', (event: ServerEvent) => {
          if (event.type === 'session.upserted' && event.session.id === sessionId) held.push(event.session.deliveryHeldBy)
        })
        log('system.notification', { kind: { type: 'shell_started', shellId: '7' } }, keyAt + 100)
        await service.refreshTranscripts()
        // The turn ahead of it is open: that, not the shell, holds it.
        expect(service.getSession(sessionId)?.deliveryHeldBy).toBeUndefined()

        log('assistant.turn_end', {}, keyAt + 1_000)
        log('session.idle', {}, keyAt + 1_001)
        await service.refreshTranscripts()
        expect(service.getSession(sessionId)?.deliveryHeldBy).toBe('background-commands')
        expect(held.at(-1)).toBe('background-commands')

        log('system.notification', { kind: { type: 'shell_completed', shellId: '7', exitCode: 0 } }, keyAt + 80_000)
        await service.refreshTranscripts()
        expect(service.getSession(sessionId)?.deliveryHeldBy).toBeUndefined()
        expect(held.at(-1)).toBeUndefined()
        expect(service.store.terminalHandoff(sessionId)).toMatchObject({ content: prompt })
      })

      it('does not say background commands hold it while a question still waits on the person', async () => {
        const { service, sessionId, log, keyAt } = await deliveredBehindTurn()
        // Every one published, including any before the sync stores the question.
        const held: Array<SessionDetail['deliveryHeldBy']> = []
        service.on('event', (event: ServerEvent) => {
          if (event.type === 'session.upserted' && event.session.id === sessionId) held.push(event.session.deliveryHeldBy)
        })
        log('system.notification', { kind: { type: 'shell_started', shellId: '7' } }, keyAt + 100)
        log('tool.execution_start', {
          toolCallId: 'synthetic-ask', toolName: 'ask_user', arguments: { question: 'Synthetic question?', choices: ['Yes'] },
        }, keyAt + 500)
        log('assistant.turn_end', {}, keyAt + 1_000)
        log('session.idle', {}, keyAt + 1_001)
        await service.refreshTranscripts()
        expect(service.getSession(sessionId)?.pendingUserInput).toBeDefined()
        expect(service.getSession(sessionId)?.deliveryHeldBy).toBeUndefined()
        expect(held.length).toBeGreaterThan(0)
        expect(held.filter(Boolean)).toEqual([])
      })

      it('stops saying Copilot holds it once its message starts a turn', async () => {
        const { service, sessionId, log, keyAt } = await deliveredBehindTurn()
        log('system.notification', { kind: { type: 'shell_started', shellId: '7' } }, keyAt + 100)
        log('assistant.turn_end', {}, keyAt + 1_000)
        log('session.idle', {}, keyAt + 1_001)
        await service.refreshTranscripts()
        expect(service.getSession(sessionId)?.deliveryHeldBy).toBe('background-commands')

        log('user.message', { content: prompt }, keyAt + 2_000)
        log('assistant.turn_start', {}, keyAt + 2_001)
        await service.refreshTranscripts()

        expect(service.store.terminalHandoff(sessionId)?.startedEventId).toEqual(expect.any(String))
        expect(service.getSession(sessionId)?.deliveryHeldBy).toBeUndefined()
      })

      it('is not held by a detached shell, as Copilot does not wait for one', async () => {
        const { service, sessionId, current, log, endTurn, wait } = await queuedForPrompt(ready)
        current.keyAt = Date.now() - 5_000
        log('tool.execution_start', {
          toolCallId: 'server-call', toolName: 'bash', arguments: { command: 'pnpm dev' },
        }, Date.now() - 30_000)
        log('tool.execution_complete', {
          toolCallId: 'server-call', success: true,
          toolTelemetry: { properties: { executionMode: 'async', detached: 'true' } },
          result: { content: '<command started in detached background with shellId: server-2>' },
        }, Date.now() - 29_000)
        await endTurn()
        expect(service.store.terminalHandoff(sessionId)).toMatchObject({ content: prompt, submitKey: 'queue' })
        expect((await service.listBackgroundTasks(sessionId)).tasks)
          .toContainEqual(expect.objectContaining({ id: 'server-2', attachmentMode: 'detached', status: 'running' }))

        await wait(55_000)
        expect(notices(service, sessionId)).toEqual([])
        await wait(10_000)
        expect(service.store.terminalHandoff(sessionId)).toBeUndefined()
        expect(notices(service, sessionId)).toEqual([
          expect.objectContaining({ content: expect.stringContaining('did not start a recorded turn') }),
        ])
      })

      it('is held without a notice while a background agent runs, then counts from its end', async () => {
        const { service, sessionId, log, keyAt, wait } = await deliveredBehindTurn()
        const agent = { toolCallId: 'review-call', agentId: 'reviewer', agentName: 'reviewer', executionMode: 'background' }
        log('subagent.started', agent, keyAt + 500)
        log('assistant.turn_end', {}, keyAt + 1_000)
        log('session.idle', {}, keyAt + 1_001)
        await service.refreshTranscripts()

        await wait(90_000)
        expect(notices(service, sessionId)).toEqual([])
        expect(service.store.terminalHandoff(sessionId)).toMatchObject({ content: prompt })

        log('subagent.completed', agent, Date.now())
        await wait(55_000)
        expect(notices(service, sessionId)).toEqual([])
        await wait(10_000)
        expect(notices(service, sessionId)).toEqual([
          expect.objectContaining({ content: expect.stringContaining('did not start a recorded turn') }),
        ])
      })

      // Started with the window still holding its start, which then moves past it.
      async function agentStartedOutOfWindow() {
        const harness = await deliveredBehindTurn()
        const agent = { toolCallId: 'review-call', agentId: 'reviewer', agentName: 'reviewer', executionMode: 'background' }
        harness.log('subagent.started', agent, harness.keyAt + 500)
        harness.log('assistant.turn_end', {}, harness.keyAt + 1_000)
        harness.log('session.idle', {}, harness.keyAt + 1_001)
        await harness.service.refreshTranscripts()
        harness.forget(harness.logged() - 2)
        await harness.service.refreshTranscripts()
        const shown = async () => (await harness.service.listBackgroundTasks(harness.sessionId)).tasks
          .filter((task) => task.id === 'review-call').map((task) => task.status)
        expect(await shown()).toEqual(['running'])
        return { ...harness, agent, shownAgent: shown }
      }

      it('is held while a background agent runs whose start left the log window, then counts from its end', async () => {
        // The pane shows a free prompt, which alone would expire it.
        const { service, sessionId, log, wait, agent, shownAgent } = await agentStartedOutOfWindow()

        await wait(130_000)
        expect(notices(service, sessionId)).toEqual([])
        expect(service.store.terminalHandoff(sessionId)).toMatchObject({ content: prompt })
        expect(await shownAgent()).toEqual(['running'])

        log('subagent.completed', agent, Date.now())
        await wait(55_000)
        expect(await shownAgent()).toEqual(['completed'])
        expect(notices(service, sessionId)).toEqual([])
        await wait(10_000)
        expect(notices(service, sessionId)).toEqual([
          expect.objectContaining({ content: expect.stringContaining('did not start a recorded turn') }),
        ])
      })

      it('no longer counts a background agent whose start left the log window once Copilot shuts down', async () => {
        const { service, log, shownAgent } = await agentStartedOutOfWindow()

        log('session.shutdown', {}, Date.now())
        await service.refreshTranscripts()

        expect(await shownAgent()).toEqual(['failed'])
      })

      it('ends a woken background agent by its own idling once the log window moved past its start', async () => {
        const harness = await deliveredBehindTurn()
        const { service, sessionId, log, keyAt } = harness
        const idle = () => log('system.notification', { kind: { type: 'agent_idle', agentId: 'reviewer' } }, Date.now())
        log('subagent.started', { toolCallId: 'review-call', agentId: 'reviewer', agentName: 'reviewer', executionMode: 'background' }, keyAt + 500)
        idle()
        // A message wakes the idle agent, which then works again.
        log('user.message', { content: 'Synthetic follow-up' }, Date.now(), { agentId: 'reviewer' })
        log('assistant.turn_start', {}, Date.now(), { agentId: 'reviewer' })
        await service.refreshTranscripts()
        harness.forget(harness.logged() - 1)
        await service.refreshTranscripts()
        const shown = async () => (await service.listBackgroundTasks(sessionId)).tasks
          .filter((task) => task.type === 'agent' && task.status === 'running').map((task) => task.id)
        expect(await shown()).toEqual(['review-call'])

        idle()
        await service.refreshTranscripts()

        expect(await shown()).toEqual([])
      })

      it.each([
        ['a turn begun under the paste', 'Typed at the terminal', 500],
        ['a turn begun between the last reading and the key', 'Typed at the terminal', 1],
      ])('says so, quoting it, when %s is stopped, and the queue goes on', async (_case, turnMessage, startedBeforeKey) => {
        const { service, terminal, sessionId, log, keyAt } = await deliveredBehindTurn(turnMessage, startedBeforeKey)
        await service.sendMessage(sessionId, 'Next queued message', true)

        log('abort', {}, keyAt + 1_000)
        log('session.idle', {}, keyAt + 1_001)
        await stopSettled(service)

        expect(service.store.terminalHandoff(sessionId)).toBeUndefined()
        expect(notices(service, sessionId)).toEqual([droppedNotice])
        expect(service.getSession(sessionId)?.failedPrompt).toBeUndefined()
        await vi.waitFor(() => expect(terminal.sendWhenIdle.mock.calls.map((call) => call[1]))
          .toEqual([prompt, 'Next queued message']))
      })

      it('takes in a session with no delivery and no handoff', async () => {
        const { service, sessionId, log } = await queuedForPrompt(ready, false)

        log('user.message', { content: 'Typed at the terminal' })
        await service.refreshTranscripts()

        expect(service.getSession(sessionId)?.messages)
          .toContainEqual(expect.objectContaining({ role: 'user', content: 'Typed at the terminal' }))
      })

      it('is dropped by a stop logged before another message, and shows the turn that message started', async () => {
        const { service, sessionId, log, keyAt } = await deliveredBehindTurn()

        log('abort', {}, keyAt + 1_000)
        log('session.idle', {}, keyAt + 1_001)
        log('user.message', { content: 'Typed at the terminal afterwards' }, keyAt + 2_000)
        log('assistant.turn_start', {}, keyAt + 2_001)
        await stopSettled(service)

        expect(service.store.terminalHandoff(sessionId)).toBeUndefined()
        expect(notices(service, sessionId)).toEqual([droppedNotice])
        expect(service.getSession(sessionId)).toMatchObject({ status: 'running', foregroundTurnActive: true })
      })

      it('is dropped by a stop however many messages follow it', async () => {
        const { service, sessionId, log, keyAt } = await deliveredBehindTurn()

        log('abort', {}, keyAt + 1_000)
        for (let index = 1; index <= 40; index += 1) {
          log('user.message', { content: `Synthetic message ${index}` }, keyAt + 1_000 + index * 10)
          log('abort', {}, keyAt + 1_005 + index * 10)
        }
        log('session.idle', {}, keyAt + 2_000)
        await stopSettled(service)

        expect(notices(service, sessionId)).toEqual([droppedNotice])
      })

      it('is dropped by a stop taken in under the live transcript\'s watermark', async () => {
        const { service, sessionId, log, keyAt } = await deliveredBehindTurn()
        ;(Reflect.get(service, 'liveTranscriptWatermarks') as Map<string, string>)
          .set(sessionId, new Date(keyAt + 60_000).toISOString())

        log('abort', {}, keyAt + 1_000)
        log('session.idle', {}, keyAt + 1_001)
        await stopSettled(service)

        expect(service.store.terminalHandoff(sessionId)).toBeUndefined()
        expect(notices(service, sessionId)).toEqual([droppedNotice])
      })

      it('is finished under the live transcript\'s watermark, and the queue goes on', async () => {
        const { service, terminal, sessionId, log, keyAt } = await deliveredBehindTurn()
        await service.sendMessage(sessionId, 'Next queued message', true)
        ;(Reflect.get(service, 'liveTranscriptWatermarks') as Map<string, string>)
          .set(sessionId, new Date(keyAt + 60_000).toISOString())

        log('assistant.turn_end', {}, keyAt + 500)
        log('session.idle', {}, keyAt + 501)
        log('user.message', { content: prompt }, keyAt + 1_000)
        log('assistant.turn_end', {}, keyAt + 1_500)
        log('session.idle', {}, keyAt + 1_501)
        await stopSettled(service)

        // The queue may already have handed on its next message.
        expect(service.store.terminalHandoff(sessionId)?.content).not.toBe(prompt)
        expect(notices(service, sessionId)).toEqual([])
        await vi.waitFor(() => expect(terminal.sendWhenIdle.mock.calls.map((call) => call[1]))
          .toEqual([prompt, 'Next queued message']))
      })

      it.each(['abort', 'session.shutdown', 'session.resume'])('is not dropped by an agent\'s %s', async (type) => {
        const { service, sessionId, log, keyAt } = await deliveredBehindTurn()

        log(type, { agentId: 'synthetic-agent' }, keyAt + 500)
        await service.refreshTranscripts()
        expect(service.store.terminalHandoff(sessionId)).toMatchObject({ content: prompt })
        expect(notices(service, sessionId)).toEqual([])

        log('assistant.turn_end', {}, keyAt + 600)
        log('session.idle', {}, keyAt + 601)
        log('user.message', { content: prompt }, keyAt + 1_000)
        await service.refreshTranscripts()
        expect(service.store.terminalHandoff(sessionId)).toMatchObject({ content: prompt })
        expect(notices(service, sessionId)).toEqual([])

        // Nor is its turn ended by one.
        log(type, { agentId: 'synthetic-agent' }, keyAt + 1_500)
        await service.refreshTranscripts()
        expect(service.store.terminalHandoff(sessionId)).toMatchObject({ content: prompt })
      })

      it('is confirmed by its message though the clock steps back after it', async () => {
        const { service, sessionId, log, keyAt } = await deliveredBehindTurn()

        log('assistant.turn_end', {}, keyAt + 500)
        log('session.idle', {}, keyAt + 501)
        log('user.message', { content: prompt }, keyAt + 1_000)
        log('assistant.turn_end', {}, keyAt - 5_000)
        log('session.idle', {}, keyAt - 4_999)
        log('user.message', { content: 'Typed at the terminal' }, keyAt - 4_000)
        await stopSettled(service)

        expect(service.store.terminalHandoff(sessionId)).toBeUndefined()
        expect(notices(service, sessionId)).toEqual([])
      })

      it('is not dropped by a stop read before its own message, which follows it', async () => {
        const { service, sessionId, log, wait } = await deliveredBehindTurn()
        const stopAt = Date.now()

        log('abort', {}, stopAt)
        log('session.idle', {}, stopAt + 1)
        await service.refreshTranscripts()
        expect(service.store.terminalHandoff(sessionId)).toMatchObject({ content: prompt })
        expect(notices(service, sessionId)).toEqual([])

        log('user.message', { content: prompt }, stopAt + 300)
        log('assistant.turn_start', {}, stopAt + 301)
        await wait(2_500)
        expect(service.store.terminalHandoff(sessionId)).toMatchObject({ content: prompt })
        expect(notices(service, sessionId)).toEqual([])
      })

      it('is dropped by a stop read too early on the pass 2 s after it, the log unchanged', async () => {
        const { service, sessionId, log, wait } = await deliveredBehindTurn()
        const stopAt = Date.now()

        log('abort', {}, stopAt)
        log('session.idle', {}, stopAt + 1)
        await service.refreshTranscripts()
        await wait(1_000)
        expect(notices(service, sessionId)).toEqual([])

        await wait(1_500)
        expect(service.store.terminalHandoff(sessionId)).toBeUndefined()
        expect(notices(service, sessionId)).toEqual([droppedNotice])
      })

      it('is held while the turn ahead runs though an agent resumes', async () => {
        const { service, sessionId, log, wait } = await deliveredBehindTurn()

        log('session.resume', { agentId: 'synthetic-agent' }, Date.now())
        await wait(90_000)

        expect(service.store.terminalHandoff(sessionId)).toMatchObject({ content: prompt })
        expect(notices(service, sessionId)).toEqual([])
      })

      it('stays confirmed, and finishes, after its message leaves the log window', async () => {
        const { service, sessionId, log, keyAt, forget, logged, wait } = await deliveredBehindTurn()
        const dispatchedAt = service.store.queueDispatchAt(sessionId)

        log('assistant.turn_end', {}, keyAt + 500)
        log('user.message', { content: prompt }, keyAt + 1_000)
        log('assistant.turn_start', {}, keyAt + 1_001)
        await service.refreshTranscripts()
        expect(service.store.terminalHandoff(sessionId))
          .toMatchObject({ startedEventId: expect.stringMatching(/^user\.message-/) })

        // The reader carries the lifecycle records it leaves behind: the turn
        // ahead's end and the turn the message opened.
        const opened = logged() - 1
        forget(logged(), [opened - 2, opened])
        log('tool.execution_complete', {}, keyAt + 2_000)
        await service.refreshTranscripts()
        expect(service.store.terminalHandoff(sessionId)).toMatchObject({ content: prompt })
        expect(service.store.queueDispatchAt(sessionId)).toBe(dispatchedAt)

        log('assistant.turn_end', {}, keyAt + 3_000)
        log('session.idle', {}, keyAt + 3_001)
        await stopSettled(service)
        expect(service.store.terminalHandoff(sessionId)).toBeUndefined()
        expect(service.store.queueDispatchAt(sessionId)).toBeUndefined()
        await wait(90_000)
        expect(notices(service, sessionId)).toEqual([])
      })

      it('takes no stop as a drop from a log window that starts after its key', async () => {
        const { service, sessionId, log, keyAt, forget, logged, wait } = await deliveredBehindTurn()

        // Unread, its message ran and the window moved past it.
        forget(logged())
        log('abort', {}, keyAt + 3_000)
        log('session.idle', {}, keyAt + 3_001)
        await wait(2_500)
        expect(service.store.terminalHandoff(sessionId)).toMatchObject({ content: prompt })
        expect(notices(service, sessionId)).toEqual([])

        await wait(65_000)
        expect(service.store.terminalHandoff(sessionId)).toBeUndefined()
        expect(notices(service, sessionId)).toEqual([expect.objectContaining({
          content: expect.stringContaining('did not start a recorded turn'),
        })])
      })

      it('takes a stop as a drop from a log window that begins at the last event before its key', async () => {
        const { service, sessionId, log, keyAt, forget, wait } = await deliveredBehindTurn()

        forget(2)
        log('abort', {}, keyAt + 3_000)
        log('session.idle', {}, keyAt + 3_001)
        await wait(2_500)

        expect(service.store.terminalHandoff(sessionId)).toBeUndefined()
        expect(notices(service, sessionId)).toEqual([droppedNotice])
      })

      it('takes no stop as a drop when only records carried from before the window precede its key', async () => {
        const { service, sessionId, log, keyAt, forget, logged, wait } = await deliveredBehindTurn()

        // Unread, its message ran and the window moved past it; the reader
        // still carries the start of the turn ahead, logged before the key.
        forget(logged(), [logged() - 1])
        log('abort', {}, keyAt + 3_000)
        log('session.idle', {}, keyAt + 3_001)
        await wait(2_500)
        expect(service.store.terminalHandoff(sessionId)).toMatchObject({ content: prompt })
        expect(notices(service, sessionId)).toEqual([])
      })

      it('is not finished by the turn ahead\'s end carried from before the window', async () => {
        const { service, sessionId, log, keyAt, forget, logged } = await deliveredBehindTurn()
        const dispatchedAt = service.store.queueDispatchAt(sessionId)

        const ahead = logged()
        log('assistant.turn_end', {}, keyAt + 500)
        log('user.message', { content: prompt }, keyAt + 1_000)
        log('assistant.turn_start', {}, keyAt + 1_001)
        await service.refreshTranscripts()
        expect(service.store.terminalHandoff(sessionId))
          .toMatchObject({ startedEventId: expect.stringMatching(/^user\.message-/) })

        // The echo leaves the window; the reader carries both turns' starts
        // and the end of the turn ahead.
        forget(logged(), [ahead - 1, ahead, ahead + 2])
        log('tool.execution_complete', {}, keyAt + 2_000)
        await service.refreshTranscripts()
        expect(service.store.terminalHandoff(sessionId)).toMatchObject({ content: prompt })
        expect(service.store.queueDispatchAt(sessionId)).toBe(dispatchedAt)

        log('assistant.turn_end', {}, keyAt + 3_000)
        log('session.idle', {}, keyAt + 3_001)
        await stopSettled(service)
        expect(service.store.terminalHandoff(sessionId)).toBeUndefined()
        expect(service.store.queueDispatchAt(sessionId)).toBeUndefined()
      })

      it('finishes by its own end in the window though the clock stepped back', async () => {
        const { service, sessionId, log, keyAt, forget, logged } = await deliveredBehindTurn()

        const ahead = logged()
        log('assistant.turn_end', {}, keyAt + 500)
        log('user.message', { content: prompt }, keyAt + 1_000)
        log('assistant.turn_start', {}, keyAt + 1_001)
        await service.refreshTranscripts()
        forget(logged(), [ahead - 1, ahead, ahead + 2])
        log('tool.execution_complete', {}, keyAt + 2_000)
        await service.refreshTranscripts()
        expect(service.store.terminalHandoff(sessionId)).toMatchObject({ content: prompt })

        // The clock stepped back: its own end is dated before its start.
        log('assistant.turn_end', {}, keyAt + 100)
        log('session.idle', {}, keyAt + 101)
        await stopSettled(service)
        expect(service.store.terminalHandoff(sessionId)).toBeUndefined()
        expect(service.store.queueDispatchAt(sessionId)).toBeUndefined()
      })

      it('is not finished by the turn ahead\'s end while its confirming message is still in the window', async () => {
        const { service, sessionId, log, keyAt, forget, logged } = await deliveredBehindTurn()

        const aheadEnd = logged()
        log('assistant.turn_end', {}, keyAt + 500)
        log('user.message', { content: prompt }, keyAt + 1_000)
        log('assistant.turn_start', {}, keyAt + 1_001)
        await service.refreshTranscripts()
        expect(service.store.terminalHandoff(sessionId))
          .toMatchObject({ startedEventId: expect.stringMatching(/^user\.message-/) })

        // The window slides past the key, keeping the turn ahead's end and
        // the message after it.
        forget(aheadEnd)
        await service.refreshTranscripts()
        log('tool.execution_complete', {}, keyAt + 2_000)
        await service.refreshTranscripts()
        expect(service.store.terminalHandoff(sessionId)).toMatchObject({ content: prompt })
      })

      it.each([
        ['background shells', ' ● Waiting for background shells ctrl+c interrupt'],
        ['background agents', ' ◉ Waiting for background agents ctrl+c stop agents'],
        ['background agents, the row clipped', ' ◉ Waiting for backgr ctrl+c stop'],
        ['background agents beside a draft, the row clipped', ' ◉ Waiting for backgr ctrl+c clear input'],
        ['background agents, an older footer', ' ◉ Waiting for background agents esc esc stop agents'],
      ])('is held past its start timeout while the pane shows Copilot waiting on %s', async (_case, row) => {
        const { service, sessionId, current, log, keyAt, wait } = await deliveredBehindTurn()

        // The turn ahead ends; the start of the background task it left
        // running is no longer in the log's window.
        log('assistant.turn_end', {}, keyAt + 500)
        log('session.idle', {}, keyAt + 501)
        current.pane = `${composer}\n${row}`
        await wait(65_000)
        expect(service.store.terminalHandoff(sessionId)).toMatchObject({ content: prompt })
        await wait(65_000)
        expect(service.store.terminalHandoff(sessionId)).toMatchObject({ content: prompt })
        expect(notices(service, sessionId)).toEqual([])
      })

      it('is not expired by a pane that cannot be read, and is by the next one read idle', async () => {
        const { service, sessionId, terminal, current, log, keyAt, wait } = await deliveredBehindTurn()

        log('assistant.turn_end', {}, keyAt + 500)
        log('session.idle', {}, keyAt + 501)
        terminal.capture.mockRejectedValueOnce(new Error('synthetic capture failure'))
        await wait(65_000)
        expect(terminal.capture).toHaveBeenCalled()
        expect(service.store.terminalHandoff(sessionId)).toMatchObject({ content: prompt })
        expect(notices(service, sessionId)).toEqual([])

        current.pane = composer
        await wait(65_000)
        expect(service.store.terminalHandoff(sessionId)).toBeUndefined()
        expect(notices(service, sessionId)).toEqual([expect.objectContaining({
          content: expect.stringContaining('did not start a recorded turn'),
        })])
      })

      it('is not expired by a blank repaint, and is by the next pane read idle', async () => {
        const { service, sessionId, current, log, keyAt, wait } = await deliveredBehindTurn()

        log('assistant.turn_end', {}, keyAt + 500)
        log('session.idle', {}, keyAt + 501)
        current.pane = ''
        await wait(65_000)
        expect(service.store.terminalHandoff(sessionId)).toMatchObject({ content: prompt })
        expect(notices(service, sessionId)).toEqual([])

        current.pane = composer
        await wait(65_000)
        expect(service.store.terminalHandoff(sessionId)).toBeUndefined()
        expect(notices(service, sessionId)).toEqual([expect.objectContaining({
          content: expect.stringContaining('did not start a recorded turn'),
        })])
      })

      it('expires by its start timeout when the pane is idle', async () => {
        const { service, sessionId, log, keyAt, wait } = await deliveredBehindTurn()

        log('assistant.turn_end', {}, keyAt + 500)
        log('session.idle', {}, keyAt + 501)
        await wait(65_000)
        expect(service.store.terminalHandoff(sessionId)).toBeUndefined()
        expect(notices(service, sessionId)).toEqual([expect.objectContaining({
          content: expect.stringContaining('did not start a recorded turn'),
        })])
      })

      it('expires a start timeout of monotonic time after it was handed though the clock steps back an hour', async () => {
        const { service, sessionId, log, keyAt, wait } = await deliveredBehindTurn()

        log('assistant.turn_end', {}, keyAt + 500)
        log('session.idle', {}, keyAt + 501)
        await wait(30_000)
        vi.setSystemTime(Date.now() - 3_600_000)
        await wait(25_000)
        expect(notices(service, sessionId)).toEqual([])
        await wait(10_000)
        expect(service.store.terminalHandoff(sessionId)).toBeUndefined()
        expect(notices(service, sessionId)).toEqual([expect.objectContaining({ content: expect.stringContaining('did not start a recorded turn') })])
      })

      it('expires a start timeout after the first pane look that no longer shows work holding it', async () => {
        const { service, sessionId, current, log, keyAt, wait } = await deliveredBehindTurn()

        log('assistant.turn_end', {}, keyAt + 500)
        log('session.idle', {}, keyAt + 501)
        current.pane = `${composer}\n ◉ Waiting for background agents ctrl+c stop agents`
        await wait(65_000)
        expect(service.store.terminalHandoff(sessionId)).toMatchObject({ content: prompt })

        // The work ends; the pane was last seen holding it about 5 s ago. The
        // next look, a start timeout after that one, sees it idle: from then.
        current.pane = composer
        await wait(60_000)
        expect(service.store.terminalHandoff(sessionId)).toMatchObject({ content: prompt })
        expect(notices(service, sessionId)).toEqual([])
        await wait(50_000)
        expect(notices(service, sessionId)).toEqual([])
        await wait(10_000)
        expect(service.store.terminalHandoff(sessionId)).toBeUndefined()
        expect(notices(service, sessionId)).toEqual([expect.objectContaining({ content: expect.stringContaining('did not start a recorded turn') })])
      })

      it('expires by its start timeout when Enter sent it beside a running shell', async () => {
        const { service, sessionId, current, log, endTurn, wait } = await queuedForPrompt(ready)
        current.keyAt = Date.now() - 5_000
        current.key = 'Enter'
        log('system.notification', { kind: { type: 'shell_started', shellId: '7' } }, Date.now() - 30_000)
        await endTurn()
        expect(service.store.terminalHandoff(sessionId)).toMatchObject({ content: prompt, submitKey: 'Enter' })
        // Copilot holds only a Ctrl+Q message for its shells.
        expect(service.getSession(sessionId)?.deliveryHeldBy).toBeUndefined()
        current.pane = `${composer}\n ● Waiting for background shells ctrl+c interrupt`

        await wait(55_000)
        expect(notices(service, sessionId)).toEqual([])
        await wait(10_000)
        expect(service.store.terminalHandoff(sessionId)).toBeUndefined()
        expect(notices(service, sessionId)).toEqual([expect.objectContaining({
          content: expect.stringContaining('did not start a recorded turn'),
        })])
      })

      it('expires by its start timeout when Enter sent it and a background agent runs', async () => {
        const { service, sessionId, current, log, endTurn, wait } = await queuedForPrompt(ready)
        current.keyAt = Date.now() - 5_000
        current.key = 'Enter'
        await endTurn()
        expect(service.store.terminalHandoff(sessionId)).toMatchObject({ content: prompt, submitKey: 'Enter' })
        const agent = { toolCallId: 'review-call', agentId: 'reviewer', agentName: 'reviewer', executionMode: 'background' }
        log('subagent.started', agent, Date.now())
        await service.refreshTranscripts()

        await wait(55_000)
        expect(notices(service, sessionId)).toEqual([])
        await wait(10_000)
        expect(service.store.terminalHandoff(sessionId)).toBeUndefined()
        expect(notices(service, sessionId)).toEqual([expect.objectContaining({
          content: expect.stringContaining('did not start a recorded turn'),
        })])
      })

      it('reads an unchanged log at most once a start timeout while its confirmed turn runs', async () => {
        const { service, sessionId, log, keyAt, wait } = await deliveredBehindTurn()

        log('assistant.turn_end', {}, keyAt + 500)
        log('session.idle', {}, keyAt + 501)
        log('user.message', { content: prompt }, keyAt + 1_000)
        log('assistant.turn_start', {}, keyAt + 1_001)
        await service.refreshTranscripts()
        expect(service.store.terminalHandoff(sessionId)).toMatchObject({ startedEventId: expect.stringMatching(/^user\.message-/) })
        await wait(65_000)
        const settle = vi.spyOn(service as unknown as { settleTerminalHandoff: () => Promise<unknown> }, 'settleTerminalHandoff')

        await wait(30_000)
        expect(settle).not.toHaveBeenCalled()
        await wait(35_000)
        expect(settle).toHaveBeenCalled()
        expect(service.store.terminalHandoff(sessionId)).toMatchObject({ content: prompt })
      })

      it('does not expire on a read of a log whose version could not be read', async () => {
        const { service, sessionId, terminal, current, log, keyAt, wait } = await deliveredBehindTurn()

        log('assistant.turn_end', {}, keyAt + 500)
        log('session.idle', {}, keyAt + 501)
        await service.refreshTranscripts()
        current.versionUnread = true
        // Its message is logged, and the version readable again, while the
        // pane is looked at.
        let echoed = false
        terminal.capture.mockImplementation(async () => {
          if (!echoed) {
            echoed = true
            current.versionUnread = false
            log('user.message', { content: prompt }, Date.now())
          }
          return current.pane
        })
        await wait(65_000)
        expect(echoed).toBe(true)
        expect(notices(service, sessionId)).toEqual([])
        expect(service.store.terminalHandoff(sessionId)).toMatchObject({ startedEventId: expect.stringMatching(/^user\.message-/) })
      })

      it('reads an unchanged log at most once a start timeout while a turn holds it', async () => {
        const { service, sessionId, wait } = await deliveredBehindTurn()

        await wait(65_000)
        expect(service.store.terminalHandoff(sessionId)).toMatchObject({ content: prompt })
        const settle = vi.spyOn(service as unknown as { settleTerminalHandoff: () => Promise<unknown> }, 'settleTerminalHandoff')

        await wait(30_000)
        expect(settle).not.toHaveBeenCalled()
        await wait(35_000)
        expect(settle).toHaveBeenCalled()
        expect(notices(service, sessionId)).toEqual([])
      })

      it('does not expire on a read the log has changed since', async () => {
        const { service, sessionId, terminal, current, log, keyAt, wait } = await deliveredBehindTurn()

        log('assistant.turn_end', {}, keyAt + 500)
        log('session.idle', {}, keyAt + 501)
        await service.refreshTranscripts()
        // Its message is logged while the pane is looked at, after the read.
        let echoed = false
        terminal.capture.mockImplementation(async () => {
          if (!echoed) {
            echoed = true
            log('user.message', { content: prompt }, Date.now())
          }
          return current.pane
        })
        await wait(65_000)
        expect(echoed).toBe(true)
        expect(notices(service, sessionId)).toEqual([])
        expect(service.store.terminalHandoff(sessionId)).toMatchObject({ startedEventId: expect.stringMatching(/^user\.message-/) })
      })

      it('reads an unchanged log only when its recheck is due', async () => {
        const { service, sessionId, current, log, keyAt, wait } = await deliveredBehindTurn()

        log('assistant.turn_end', {}, keyAt + 500)
        log('session.idle', {}, keyAt + 501)
        current.pane = `${composer}\n ● Waiting for background shells ctrl+c interrupt`
        await wait(65_000)
        expect(service.store.terminalHandoff(sessionId)).toMatchObject({ content: prompt })
        const settle = vi.spyOn(service as unknown as { settleTerminalHandoff: () => Promise<unknown> }, 'settleTerminalHandoff')

        await wait(30_000)
        expect(settle).not.toHaveBeenCalled()
        await wait(35_000)
        expect(settle).toHaveBeenCalled()
        expect(notices(service, sessionId)).toEqual([])
      })

      it('waits out a stop in monotonic time though the clock steps back an hour after it', async () => {
        const { service, sessionId, log, wait } = await deliveredBehindTurn()

        log('abort', {}, Date.now() + 500)
        log('session.idle', {}, Date.now() + 501)
        await service.refreshTranscripts()
        vi.setSystemTime(Date.now() - 3_600_000)
        log('session.info', {}, Date.now())
        await service.refreshTranscripts()
        expect(service.store.terminalHandoff(sessionId)).toMatchObject({ content: prompt })

        await wait(1_000)
        log('user.message', { content: prompt }, Date.now())
        await service.refreshTranscripts()
        expect(service.store.terminalHandoff(sessionId)).toMatchObject({ startedEventId: expect.stringMatching(/^user\.message-/) })
        expect(notices(service, sessionId)).toEqual([])
      })

      it('keeps its settle wait for a stop when the log window moves', async () => {
        const { service, sessionId, log, wait, forget } = await deliveredBehindTurn()

        log('abort', {}, Date.now() + 500)
        log('session.idle', {}, Date.now() + 501)
        await service.refreshTranscripts()
        await wait(1_000)
        // The stop's place in the window moves; it is the same stop.
        forget(1)
        await service.refreshTranscripts()
        expect(service.store.terminalHandoff(sessionId)).toMatchObject({ content: prompt })

        await wait(1_100)
        expect(service.store.terminalHandoff(sessionId)).toBeUndefined()
        expect(notices(service, sessionId)).toEqual([droppedNotice])
      })

      it('is dropped after 2 s though the clock steps back an hour after the stop and the log stays unchanged', async () => {
        const { service, sessionId, log, wait } = await deliveredBehindTurn()

        log('abort', {}, Date.now() + 500)
        log('session.idle', {}, Date.now() + 501)
        await service.refreshTranscripts()
        expect(service.store.terminalHandoff(sessionId)).toMatchObject({ content: prompt })
        vi.setSystemTime(Date.now() - 3_600_000)

        await wait(2_500)
        expect(service.store.terminalHandoff(sessionId)).toBeUndefined()
        expect(notices(service, sessionId)).toEqual([droppedNotice])
      })

      it('is dropped by a stop once 2 s of monotonic time passed, the wait started again after a restart', async () => {
        const { service, sessionId, log, wait } = await deliveredBehindTurn()

        log('abort', {}, Date.now() + 500)
        log('session.idle', {}, Date.now() + 501)
        await service.refreshTranscripts()
        await wait(1_500)
        expect(service.store.terminalHandoff(sessionId)).toMatchObject({ content: prompt })
        // A hub restart keeps nothing of the wait in memory: it starts again.
        ;(service as unknown as { terminalDropsSeen: Map<string, unknown> }).terminalDropsSeen.clear()
        await wait(1_000)
        expect(service.store.terminalHandoff(sessionId)).toMatchObject({ content: prompt })

        await wait(2_000)
        expect(service.store.terminalHandoff(sessionId)).toBeUndefined()
        expect(notices(service, sessionId)).toEqual([droppedNotice])
      })

      it('finds its confirming message by its ID, not another logged at the same time', async () => {
        const { service, sessionId, log, keyAt } = await deliveredBehindTurn()

        log('assistant.turn_end', {}, keyAt + 500)
        log('session.idle', {}, keyAt + 501)
        // A message the transcript hides runs and ends in the same millisecond
        // as ours is logged.
        log('user.message', { content: '<system_reminder>Synthetic</system_reminder>' }, keyAt + 1_000)
        log('assistant.turn_end', {}, keyAt + 1_000)
        const ours = log('user.message', { content: prompt }, keyAt + 1_000)
        log('assistant.turn_start', {}, keyAt + 1_000)
        await service.refreshTranscripts()
        expect(service.store.terminalHandoff(sessionId)).toMatchObject({ startedEventId: ours })

        log('tool.execution_complete', {}, keyAt + 2_000)
        await service.refreshTranscripts()
        expect(service.store.terminalHandoff(sessionId)).toMatchObject({ content: prompt })

        log('assistant.turn_end', {}, keyAt + 3_000)
        log('session.idle', {}, keyAt + 3_001)
        await stopSettled(service)
        expect(service.store.terminalHandoff(sessionId)).toBeUndefined()
      })

      it('is finished by its own end, not a later repeat of its text, once confirmed', async () => {
        const { service, sessionId, log, keyAt, forget, logged } = await deliveredBehindTurn()

        const aheadEnd = logged()
        log('assistant.turn_end', {}, keyAt + 500)
        log('user.message', { content: prompt }, keyAt + 1_000)
        log('assistant.turn_start', {}, keyAt + 1_001)
        await service.refreshTranscripts()
        expect(service.store.terminalHandoff(sessionId))
          .toMatchObject({ startedEventId: expect.stringMatching(/^user\.message-/) })
        forget(aheadEnd)

        // Its turn ends, and the same text, sent again, starts the next one.
        log('assistant.turn_end', {}, keyAt + 3_000)
        log('session.idle', {}, keyAt + 3_001)
        log('user.message', { content: prompt }, keyAt + 4_000)
        log('assistant.turn_start', {}, keyAt + 4_001)
        await stopSettled(service)
        expect(service.store.terminalHandoff(sessionId)).toBeUndefined()
        expect(service.store.queueDispatchAt(sessionId)).toBeUndefined()
      })

      it('keeps its stop recheck until the drop is written', async () => {
        const { service, sessionId, log, wait } = await deliveredBehindTurn()
        const stopAt = Date.now()

        log('abort', {}, stopAt)
        log('session.idle', {}, stopAt + 1)
        await service.refreshTranscripts()
        const expire = vi.spyOn(service.store, 'expireTerminalHandoff')
          .mockRejectedValueOnce(new Error('Synthetic write failure'))
        await wait(2_500)
        await wait(800)

        expect(expire.mock.calls.length).toBeGreaterThanOrEqual(2)
        expect(service.store.terminalHandoff(sessionId)).toBeUndefined()
        expect(notices(service, sessionId)).toEqual([droppedNotice])
      })

      it('is not hidden by a pass that began before the delivery was settled', async () => {
        const harness = await queuedForPrompt(ready)
        const { service, sessionId, current, log } = harness
        const keyAt = Date.now() - 5_000
        current.keyAt = keyAt
        let release!: () => void
        const held = new Promise<void>((resolve) => { release = resolve })
        let pass: Promise<void> | undefined
        current.afterKey = async () => {
          current.afterKey = undefined
          log('user.message', { content: 'Typed at the terminal' }, keyAt - 500)
          log('assistant.turn_start', {}, keyAt - 499)
          log('abort', {}, keyAt + 10)
          log('session.idle', {}, keyAt + 11)
          // A pass beside the delivery sees it unsettled, then waits to write.
          let entered!: () => void
          const reached = new Promise<void>((resolve) => { entered = resolve })
          const replace = service.store.replaceTranscript.bind(service.store)
          vi.spyOn(service.store, 'replaceTranscript').mockImplementationOnce(async (...args: Parameters<typeof replace>) => {
            entered()
            await held
            return replace(...args)
          })
          pass = (service as unknown as { syncTranscriptFor: (id: string) => Promise<void> }).syncTranscriptFor(sessionId)
          await reached
        }
        await harness.endTurn()
        expect(service.store.terminalHandoff(sessionId)).toMatchObject({ content: prompt })
        release()
        await pass

        await stopSettled(service)

        expect(service.store.terminalHandoff(sessionId)).toBeUndefined()
        expect(notices(service, sessionId)).toEqual([droppedNotice])
      })

      it('sees a stop taken in before the delivery was settled', async () => {
        const harness = await queuedForPrompt(ready)
        const { service, sessionId, current, log } = harness
        const keyAt = Date.now() - 5_000
        current.keyAt = keyAt
        current.afterKey = async () => {
          current.afterKey = undefined
          log('user.message', { content: 'Typed at the terminal' }, keyAt - 500)
          log('assistant.turn_start', {}, keyAt - 499)
          log('abort', {}, keyAt + 10)
          log('session.idle', {}, keyAt + 11)
          // A pass running beside the delivery takes the stop in first.
          await (service as unknown as { syncTranscriptFor: (id: string) => Promise<void> }).syncTranscriptFor(sessionId)
        }
        await harness.endTurn()
        expect(service.store.terminalHandoff(sessionId)).toMatchObject({ content: prompt })

        await stopSettled(service)

        expect(service.store.terminalHandoff(sessionId)).toBeUndefined()
        expect(notices(service, sessionId)).toEqual([droppedNotice])
      })

      it('waits out a turn longer than the start timeout, then counts from its end', async () => {
        const { service, sessionId, endTurn, wait } = await deliveredBehindTurn()

        await wait(90_000)
        expect(notices(service, sessionId)).toEqual([])
        expect(service.store.terminalHandoff(sessionId)).toMatchObject({ content: prompt })

        await endTurn()
        await wait(55_000)
        expect(notices(service, sessionId)).toEqual([])
        await wait(10_000)
        expect(notices(service, sessionId)).toEqual([
          expect.objectContaining({ content: expect.stringContaining('did not start a recorded turn') }),
        ])
        expect(service.getSession(sessionId)?.failedPrompt).toMatchObject({ content: prompt, uncertain: true })
      })

      it('is confirmed at an idle prompt by its message logged right after the key', async () => {
        const { service, sessionId, current, log, endTurn } = await queuedForPrompt(ready)
        const keyAt = Date.now() - 5_000
        current.keyAt = keyAt
        await endTurn()
        expect(service.store.terminalHandoff(sessionId)).toMatchObject({ content: prompt })

        log('user.message', { content: prompt }, keyAt + 300)
        log('assistant.turn_start', {}, keyAt + 301)
        await service.refreshTranscripts()

        expect(notices(service, sessionId)).toEqual([])
        expect(service.getSession(sessionId)?.status).toBe('running')
        log('assistant.turn_end', {}, keyAt + 1_000)
        log('session.idle', {}, keyAt + 1_001)
        await stopSettled(service)
        expect(service.store.terminalHandoff(sessionId)).toBeUndefined()
        expect(notices(service, sessionId)).toEqual([])
      })
    })

    // Stop holds the hub's queue until the reader lets it go (#1170).
    describe('after a Stop that holds the queue', () => {
      const heldPrompt = { content: prompt, stoppedAt: expect.any(String) }

      it('keeps the queue after the turn, and a Send goes out at once', async () => {
        const { service, terminal, sessionId, endTurn, wait } = await queuedForPrompt(ready)

        await service.cancel(sessionId, { hold: true })
        await endTurn()
        await wait(3_200)

        expect(terminal.sendWhenIdle).not.toHaveBeenCalled()
        expect(service.getSession(sessionId)?.queuedPrompts).toEqual([expect.objectContaining(heldPrompt)])
        await service.sendMessage(sessionId, 'Sent after Stop', false)
        expect(terminal.send.mock.calls.map((call) => call.slice(0, 2))).toEqual([[sessionId, 'Sent after Stop']])
        expect(service.getSession(sessionId)?.queuedPrompts).toEqual([expect.objectContaining(heldPrompt)])
      })

      it('sends the queue once the reader lets it go, and refuses an older Stop\'s answer', async () => {
        const { service, terminal, sessionId, endTurn, wait } = await queuedForPrompt(ready)
        await service.cancel(sessionId, { hold: true })
        await endTurn()
        await wait(800)
        const [held] = service.getSession(sessionId)!.queuedPrompts!
        const stoppedAt = held!.stoppedAt!

        await expect(service.reorderQueuedPrompts(sessionId, [held!.id], '2026-01-01T00:00:00.000Z'))
          .rejects.toMatchObject({ statusCode: 409 })
        expect(service.getSession(sessionId)?.queuedPrompts).toEqual([expect.objectContaining({ stoppedAt })])
        await service.reorderQueuedPrompts(sessionId, [held!.id], stoppedAt)
        // The release wakes the drain, whose writes are real I/O the faked clock does not wait for.
        for (let rounds = 0; rounds < 40 && !terminal.sendWhenIdle.mock.calls.length; rounds += 1) {
          await Promise.all([...service['terminalQueueWakeups'].values()])
          await wait(100)
        }

        expect(terminal.sendWhenIdle.mock.calls).toEqual([[sessionId, prompt, queueDeliveryOptions]])
      })

      it('puts a head refused after Stop back, held, and does not try it again', async () => {
        const { service, terminal, sessionId, endTurn, wait } = await queuedForPrompt(ready)
        terminal.sendWhenIdle.mockImplementationOnce(async () => {
          await service.cancel(sessionId, { hold: true })
          throw Object.assign(new Error('The terminal is not ready for this input.'), {
            statusCode: 409, uncertainDelivery: false, reasonCode: 'terminal-not-ready.queue',
          })
        })

        await endTurn()
        await wait(800)
        await wait(6_000)

        expect(terminal.sendWhenIdle).toHaveBeenCalledOnce()
        expect(service.getSession(sessionId)?.queuedPrompts).toEqual([expect.objectContaining(heldPrompt)])
        expect(service.getSession(sessionId)?.failedPrompt).toBeUndefined()
      })

      it('claims nothing when Stop lands between the drain\'s check and its claim', async () => {
        const { service, terminal, sessionId, endTurn, wait, shown } = await queuedForPrompt(ready)
        const claim = service.store.claimTerminalQueuedPrompt.bind(service.store)
        vi.spyOn(service.store, 'claimTerminalQueuedPrompt').mockImplementationOnce(async (...args) => {
          await service.store.holdQueueAtStop(sessionId)
          return claim(...args)
        })

        await endTurn()
        await wait(3_200)

        expect(terminal.sendWhenIdle).not.toHaveBeenCalled()
        expect(service.getSession(sessionId)?.queuedPrompts).toEqual([expect.objectContaining(heldPrompt)])
        expect(shown()).toBeUndefined()
      })

      it('holds nothing when the terminal refuses the Stop', async () => {
        const { service, terminal, sessionId } = await queuedForPrompt(ready)
        terminal.cancel.mockRejectedValueOnce(
          Object.assign(new Error('Review this plan in the Copilot terminal.'), { statusCode: 409 }),
        )

        await expect(service.cancel(sessionId, { hold: true })).rejects.toMatchObject({ statusCode: 409 })

        expect(service.getSession(sessionId)?.queuedPrompts).toEqual([
          expect.not.objectContaining({ stoppedAt: expect.anything() }),
        ])
      })

      it('sends the interrupt before it writes the hold', async () => {
        const { service, terminal, sessionId } = await queuedForPrompt(ready)
        const order: string[] = []
        terminal.cancel.mockImplementationOnce(async () => { order.push('interrupt'); return true })
        const hold = service.store.holdQueueAtStop.bind(service.store)
        vi.spyOn(service.store, 'holdQueueAtStop').mockImplementationOnce(async (id) => {
          order.push('hold')
          return hold(id)
        })

        await service.cancel(sessionId, { hold: true })

        expect(order).toEqual(['interrupt', 'hold'])
      })

      it('runs a model switch ahead of the queue it holds, which stays held', async () => {
        const { service, terminal, sessionId, endTurn, wait } = await queuedForPrompt(ready)
        await service.cancel(sessionId, { hold: true })
        await endTurn()
        await wait(800)

        await service.executeCommand(sessionId, '/model fixture-model', true)
        await wait(3_200)

        expect(terminal.sendWhenIdle.mock.calls.map((call) => call.slice(0, 2))).toEqual([[sessionId, '/model fixture-model']])
        expect(service.getSession(sessionId)?.queuedPrompts).toEqual([expect.objectContaining(heldPrompt)])
      })

      // While the turn runs, what has to wait for it lines up before the held messages.
      const lineUp = (service: AgentService, sessionId: string) =>
        service.getSession(sessionId)?.queuedPrompts?.map(({ content, stoppedAt }) => [content, stoppedAt])

      it('puts a model switch, then a steer that waits for it, before the held queue, unheld', async () => {
        const { service, current, sessionId } = await queuedForPrompt(ready)
        current.pane = busy
        await service.store.holdQueueAtStop(sessionId)

        await service.executeCommand(sessionId, '/model fixture-model', true)
        await service.sendMessage(sessionId, 'Steered after Stop', false)

        expect(lineUp(service, sessionId)).toEqual([
          ['/model fixture-model', undefined], ['Steered after Stop', undefined], [prompt, expect.any(String)],
        ])
      })

      it('puts two model switches in one turn before the held queue, in order, unheld', async () => {
        const { service, current, sessionId } = await queuedForPrompt(ready)
        current.pane = busy
        await service.store.holdQueueAtStop(sessionId)

        await service.executeCommand(sessionId, '/model fixture-model', true)
        await service.executeCommand(sessionId, '/model other-model', true)

        expect(lineUp(service, sessionId)).toEqual([
          ['/model fixture-model', undefined], ['/model other-model', undefined], [prompt, expect.any(String)],
        ])
      })

      it('drains as before after a Stop that does not ask to hold', async () => {
        const { service, terminal, sessionId, endTurn, wait } = await queuedForPrompt(ready)

        await service.cancel(sessionId)
        await endTurn()
        await wait(3_200)

        expect(terminal.sendWhenIdle.mock.calls).toEqual([[sessionId, prompt, queueDeliveryOptions]])
      })

      it('writes nothing when nothing is waiting', async () => {
        const { service, sessionId } = await queuedForPrompt(ready, false)
        const revision = service.store.get(sessionId)!.revision

        await service.cancel(sessionId, { hold: true })

        expect(service.store.get(sessionId)!.revision).toBe(revision)
      })

      // A Stop whose interrupt waits until `stopped()`, with the terminal
      // checking the drain's confirm right before the paste, as it does under its lock.
      const slowStop = (terminal: Awaited<ReturnType<typeof queuedForPrompt>>['terminal']) => {
        let stopped!: () => void
        const gate = new Promise<boolean>((resolve) => { stopped = () => resolve(true) })
        terminal.cancel.mockImplementationOnce(() => gate)
        const typed: string[] = []
        const paste = async (...args: unknown[]) => {
          const options = args.find((arg): arg is { confirm?: () => void } =>
            typeof arg === 'object' && arg !== null && 'confirm' in arg)
          options?.confirm?.()
          typed.push(String(args[1]))
          return true
        }
        terminal.send.mockImplementation(paste)
        terminal.sendWhenIdle.mockImplementation(paste)
        return { stopped, typed }
      }

      it.each([
        ['message', { content: prompt }],
        ['steer', { content: 'Synthetic steer', steer: true }],
        ['model switch', { content: '/model fixture-model', command: true }],
      ] as const)('types nothing from a %s claimed while a Stop is decided, and puts it back held', async (kind, entry) => {
        const { service, terminal, sessionId, endTurn, wait } = await queuedForPrompt(kind === 'steer' ? busy : ready, false)
        await service.store.update(sessionId, (session) => {
          session.queuedPrompts = [{ id: 'claimed', createdAt: new Date().toISOString(), ...entry }]
        })
        const { stopped, typed } = slowStop(terminal)

        const stopping = service.cancel(sessionId, { hold: true })
        if (kind === 'steer') await service['drainTerminalQueue'](sessionId)
        else await endTurn()
        await wait(800)
        stopped()
        await stopping
        await wait(3_200)

        expect(terminal.send.mock.calls.length + terminal.sendWhenIdle.mock.calls.length).toBeGreaterThan(0)
        expect(typed).toEqual([])
        expect(service.getSession(sessionId)?.queuedPrompts).toEqual([
          expect.objectContaining({ id: 'claimed', content: entry.content, stoppedAt: expect.any(String) }),
        ])
        expect(service.getSession(sessionId)?.failedPrompt).toBeUndefined()
      })

      it.each(['plan', 'permission'])('holds nothing when the %s card refuses its Stop, and the queue goes on', async (card) => {
        const { service, terminal, sessionId, endTurn, wait } = await queuedForPrompt(ready)
        const refusal = Object.assign(new Error('Synthetic refusal.'), { statusCode: 409 })
        if (card === 'plan') {
          await service.store.update(sessionId, (session) => {
            session.pendingUserInput = { requestId: 'terminal-plan:synthetic', question: 'Synthetic plan', choices: [], allowFreeform: false }
          })
          vi.spyOn(service as never as { replyTerminalPlan: () => Promise<void> }, 'replyTerminalPlan').mockRejectedValueOnce(refusal)
        } else {
          vi.spyOn(service as never as { terminalEventCard: () => unknown }, 'terminalEventCard')
            .mockReturnValue({ requestId: 'synthetic-permission' })
          vi.spyOn(service as never as { replyPermissionInternal: () => Promise<void> }, 'replyPermissionInternal')
            .mockRejectedValueOnce(refusal)
        }

        await expect(service.cancel(sessionId, { hold: true })).rejects.toMatchObject({ statusCode: 409 })
        expect(service.getSession(sessionId)?.queuedPrompts).toEqual([
          expect.not.objectContaining({ stoppedAt: expect.anything() }),
        ])
        await service.store.update(sessionId, (session) => { session.pendingUserInput = undefined })
        await endTurn()
        await wait(3_200)

        expect(terminal.sendWhenIdle.mock.calls).toEqual([[sessionId, prompt, queueDeliveryOptions]])
      })

      // A card's Stop is that card's reply, so a stale one cannot stop a newer turn or card.
      it.each([['another card', 'newer-permission'], ['no card', undefined]] as const)(
        'refuses a stale card\'s Stop with %s shown: nothing typed, nothing held',
        async (_shown, current) => {
          const { service, terminal, sessionId } = await queuedForPrompt(ready)
          await service.store.update(sessionId, (session) => {
            session.pendingPermission = current
              ? { requestId: current, title: 'Synthetic permission', kind: 'shell', options: [] }
              : undefined
          })
          const reply = vi.spyOn(service as never as { replyPermissionInternal: () => Promise<void> }, 'replyPermissionInternal')

          await expect(service.replyPermission(sessionId, 'stale-permission', 'terminal:stop', { hold: true }))
            .rejects.toMatchObject({ message: 'Permission request is no longer pending', statusCode: 409 })

          expect(terminal.cancel).not.toHaveBeenCalled()
          expect(reply).toHaveBeenCalledOnce()
          expect(service['stopping'].has(sessionId)).toBe(false)
          expect(service.getSession(sessionId)?.queuedPrompts).toEqual([
            expect.not.objectContaining({ stoppedAt: expect.anything() }),
          ])
        },
      )

      it('types nothing while either of two overlapping Stops is decided', async () => {
        const { service, terminal, sessionId, endTurn, wait } = await queuedForPrompt(ready, false)
        await service.store.update(sessionId, (session) => {
          session.queuedPrompts = [{ id: 'claimed', content: prompt, createdAt: new Date().toISOString() }]
        })
        const { stopped, typed } = slowStop(terminal)
        terminal.cancel.mockRejectedValueOnce(Object.assign(new Error('Synthetic refusal.'), { statusCode: 409 }))

        const first = service.cancel(sessionId, { hold: true })
        await expect(service.cancel(sessionId, { hold: true })).rejects.toMatchObject({ statusCode: 409 })
        await endTurn()
        await wait(800)
        expect(typed).toEqual([])
        stopped()
        await first
        await wait(3_200)

        expect(typed).toEqual([])
        expect(service.getSession(sessionId)?.queuedPrompts).toEqual([
          expect.objectContaining({ id: 'claimed', stoppedAt: expect.any(String) }),
        ])
      })

      // The release wakes the drain, whose writes are real I/O the faked clock does not wait for.
      const drained = async (service: AgentService, terminal: { sendWhenIdle: { mock: { calls: unknown[] } } }, wait: (ms: number) => Promise<void>) => {
        for (let rounds = 0; rounds < 40 && !terminal.sendWhenIdle.mock.calls.length; rounds += 1) {
          await Promise.all([...service['terminalQueueWakeups'].values()])
          await wait(100)
        }
      }

      it('keeps the stored order when another tab reordered before the release', async () => {
        const { service, sessionId } = await queuedForPrompt(ready)
        await service.store.update(sessionId, (session) => {
          session.queuedPrompts!.push({ id: 'second', content: 'Second synthetic message', createdAt: new Date().toISOString() })
        })
        await service.cancel(sessionId, { hold: true })
        const [first, second] = service.getSession(sessionId)!.queuedPrompts!

        await service.reorderQueuedPrompts(sessionId, [second!.id, first!.id])
        await service.reorderQueuedPrompts(sessionId, [first!.id, second!.id], first!.stoppedAt)

        expect(service.getSession(sessionId)?.queuedPrompts?.map(({ id, stoppedAt }) => [id, stoppedAt]))
          .toEqual([[second!.id, undefined], [first!.id, undefined]])
      })

      it('tries the head again when the release follows a definite refusal', async () => {
        const { service, terminal, sessionId, endTurn, wait } = await queuedForPrompt(ready)
        await service.cancel(sessionId, { hold: true })
        const [held] = service.getSession(sessionId)!.queuedPrompts!
        await service.store.update(sessionId, (session) => {
          session.queueState = { state: 'error', promptId: held!.id, message: 'Synthetic refusal.', updatedAt: new Date().toISOString() }
        })
        await endTurn()
        await wait(800)

        await service.reorderQueuedPrompts(sessionId, [held!.id], held!.stoppedAt)
        await drained(service, terminal, wait)

        expect(service.getSession(sessionId)?.queueState).toBeUndefined()
        expect(terminal.sendWhenIdle.mock.calls).toEqual([[sessionId, prompt, queueDeliveryOptions]])
      })

      // Without a hold, a Queue in an errored session goes straight out, as on main.
      const heldInError = async () => {
        const fixture = await queuedForPrompt(ready)
        await fixture.service.cancel(fixture.sessionId, { hold: true })
        await fixture.endTurn()
        await fixture.wait(800)
        await fixture.service.store.updateStatus(fixture.sessionId, 'error')
        await fixture.service.sendMessage(fixture.sessionId, 'Queued in error', true)
        await fixture.wait(3_200)
        return fixture
      }

      it('lets a Queue in an errored session join the held messages, and types nothing', async () => {
        const { service, terminal, sessionId } = await heldInError()

        expect(terminal.send).not.toHaveBeenCalled()
        expect(terminal.sendWhenIdle).not.toHaveBeenCalled()
        expect(service.getSession(sessionId)?.status).toBe('error')
        expect(service.getSession(sessionId)?.queuedPrompts?.map(({ content, stoppedAt }) => [content, stoppedAt]))
          .toEqual([[prompt, expect.any(String)], ['Queued in error', expect.any(String)]])
      })

      it('lets a queued slash command in an errored session join the held messages, and types nothing', async () => {
        const { service, terminal, sessionId, wait } = await heldInError()

        await service.executeCommand(sessionId, '/usage', true)
        await wait(3_200)

        expect(terminal.send).not.toHaveBeenCalled()
        expect(terminal.sendWhenIdle).not.toHaveBeenCalled()
        expect(service.getSession(sessionId)?.queuedPrompts?.map(({ content, stoppedAt }) => [content, stoppedAt]))
          .toEqual([[prompt, expect.any(String)], ['Queued in error', expect.any(String)], ['/usage', expect.any(String)]])
      })

      // While a turn runs the page sends a slash command as a Queue, so it joins the held messages.
      it('runs a held slash command on its own Send now, and keeps the other held', async () => {
        const { service, terminal, sessionId, endTurn, wait } = await queuedForPrompt(ready)
        await service.cancel(sessionId, { hold: true })
        await service.executeCommand(sessionId, '/usage', true)
        await endTurn()
        await wait(3_200)
        expect(service.getSession(sessionId)?.queuedPrompts?.map(({ content, stoppedAt }) => [content, stoppedAt]))
          .toEqual([[prompt, expect.any(String)], ['/usage', expect.any(String)]])
        const command = service.getSession(sessionId)!.queuedPrompts![1]!

        await expect(service.dispatchQueuedPrompt(sessionId, command.id, '/usage'))
          .resolves.toMatchObject({ outcome: 'sent' })
        await wait(3_200)

        expect(terminal.send.mock.calls.map((call) => call.slice(0, 2))).toEqual([[sessionId, '/usage']])
        expect(terminal.sendWhenIdle).not.toHaveBeenCalled()
        expect(service.getSession(sessionId)?.queuedPrompts).toEqual([expect.objectContaining(heldPrompt)])
      })

      it('sends what it holds in an errored session, in order, once the reader lets it go', async () => {
        const { service, terminal, sessionId, endTurn, wait } = await heldInError()
        const [held] = service.getSession(sessionId)!.queuedPrompts!

        await service.reorderQueuedPrompts(sessionId, service.getSession(sessionId)!.queuedPrompts!.map(({ id }) => id), held!.stoppedAt)
        await drained(service, terminal, wait)
        expect(terminal.sendWhenIdle.mock.calls).toEqual([[sessionId, prompt, queueDeliveryOptions]])
        await endTurn()
        for (let rounds = 0; rounds < 40 && terminal.sendWhenIdle.mock.calls.length < 2; rounds += 1) {
          await Promise.all([...service['terminalQueueWakeups'].values()])
          await wait(100)
        }

        expect(terminal.sendWhenIdle.mock.calls).toEqual([
          [sessionId, prompt, queueDeliveryOptions],
          [sessionId, 'Queued in error', queueDeliveryOptions],
        ])
        expect(service.getSession(sessionId)?.queuedPrompts).toEqual([])
      })

      it('sends what a Stop held, in order, after the turn it stopped logged an error', async () => {
        const { service, terminal, sessionId, log, endTurn, wait } = await queuedForPrompt(ready)
        await service.sendMessage(sessionId, 'Second synthetic message', true)
        await service.cancel(sessionId, { hold: true })
        log('session.error', { errorType: 'synthetic', message: 'Synthetic failure.' })
        await wait(800)
        expect(service.getSession(sessionId)?.status).toBe('error')
        const queue = service.getSession(sessionId)!.queuedPrompts!

        await service.reorderQueuedPrompts(sessionId, queue.map(({ id }) => id), queue[0]!.stoppedAt)
        await drained(service, terminal, wait)
        // The log has nothing new: a later pass leaves the release's reset alone.
        await wait(800)
        expect(terminal.sendWhenIdle.mock.calls).toEqual([[sessionId, prompt, queueDeliveryOptions]])
        await endTurn()
        for (let rounds = 0; rounds < 40 && terminal.sendWhenIdle.mock.calls.length < 2; rounds += 1) {
          await Promise.all([...service['terminalQueueWakeups'].values()])
          await wait(100)
        }

        expect(terminal.sendWhenIdle.mock.calls).toEqual([
          [sessionId, prompt, queueDeliveryOptions],
          [sessionId, 'Second synthetic message', queueDeliveryOptions],
        ])
        expect(service.getSession(sessionId)?.queuedPrompts).toEqual([])
      })
    })

    // A message typed with Enter while a turn runs (#1164). The app's own Stop
    // can end the turn before Copilot takes it in. Best effort, in memory: told
    // when a stop follows its key with no message between; every doubt is silent.
    describe('a steer the app\'s Stop dropped', () => {
      const steer = 'Steer while it works'
      const notices = (service: AgentService, sessionId: string) =>
        service.store.get(sessionId)?.messages.filter((message) => message.role === 'notice') ?? []
      const droppedText = (content: string) =>
        `Stopped before Copilot took this message in, so it was not sent. Its text:\n\n${content}`
      const dropped = (content: string) => expect.objectContaining({ content: droppedText(content) })
      const stop = (log: (type: string, data?: Record<string, unknown>, at?: number) => string, at: number) => {
        log('abort', {}, at + 1)
        log('assistant.turn_end', {}, at + 5)
        log('session.idle', {}, at + 6)
      }
      // A running turn with nothing queued, its timers faked from here on, and
      // a terminal that reports whether the turn still ran at each Enter.
      const steering = async ({ working }: { working?: boolean } = { working: true }) => {
        const harness = await queuedForPrompt(busy, false)
        vi.useRealTimers()
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date', 'performance'] })
        harness.terminal.send.mockImplementation(async (...args: unknown[]) => {
          (args[3] as { onSubmitted?: (working: boolean | undefined) => void } | undefined)?.onSubmitted?.(working)
          return true
        })
        return harness
      }
      // The 2 s after a Stop, and the one read and write that follow them.
      const settled = async (service: AgentService) => {
        for (let round = 0; round < 12; round += 1) {
          await vi.advanceTimersByTimeAsync(250)
          await service.store.flush()
        }
      }
      const stopped = async (service: AgentService, sessionId: string) => {
        await service.cancel(sessionId)
        await settled(service)
      }
      const queueSteer = async (service: AgentService, sessionId: string, content: string) => {
        await service.store.update(sessionId, (session) => {
          session.queuedPrompts = [{ id: 'queued-steer', content, createdAt: new Date().toISOString(), steer: true }]
        })
        await service['drainTerminalQueue'](sessionId)
      }

      it.each(['direct', 'queued'])('tells once of a %s steer the Stop dropped, also after a second Stop', async (kind) => {
        const { service, terminal, sessionId, log } = await steering()
        if (kind === 'queued') {
          await queueSteer(service, sessionId, steer)
          expect(terminal.send).toHaveBeenCalledWith(sessionId, steer, false, expect.objectContaining({ allowDuringAgentExecution: true }))
        } else {
          await service.sendMessage(sessionId, steer)
        }
        stop(log, Date.now())

        await stopped(service, sessionId)

        expect(notices(service, sessionId)).toEqual([
          kind === 'queued'
            ? expect.objectContaining({ id: 'terminal-handoff:queued-steer', content: droppedText(steer) })
            : dropped(steer),
        ])
        await stopped(service, sessionId)
        expect(notices(service, sessionId)).toHaveLength(1)
      })

      it('tells of a dropped steer and holds the message waiting behind it, with one Stop', async () => {
        const { service, terminal, sessionId, log } = await steering()
        await service.sendMessage(sessionId, steer)
        await service.store.update(sessionId, (session) => {
          session.queuedPrompts = [{ id: 'waiting', content: 'Synthetic waiting message', createdAt: new Date().toISOString() }]
        })
        stop(log, Date.now())

        await service.cancel(sessionId, { hold: true })
        await settled(service)

        expect(notices(service, sessionId)).toEqual([dropped(steer)])
        expect(service.getSession(sessionId)?.queuedPrompts).toEqual([
          expect.objectContaining({ id: 'waiting', stoppedAt: expect.any(String) }),
        ])
        expect(terminal.send).toHaveBeenCalledOnce()
        expect(terminal.sendWhenIdle).not.toHaveBeenCalled()
      })

      it.each([
        ['alone', steer, 'steering'],
        ['joined with another message', `Another message\n\n${steer}`, 'steering'],
        ['in a form not known here', 'Copilot logged it another way', 'queued'],
      ])('is silent about a steer Copilot took in %s', async (_case, content, delivery) => {
        const { service, sessionId, log } = await steering()
        await service.sendMessage(sessionId, steer)
        const at = Date.now()
        log('user.message', { content, delivery }, at + 10)
        stop(log, at + 20)

        await stopped(service, sessionId)

        expect(notices(service, sessionId)).toEqual([])
      })

      it.each([
        ['different', 'Second steer'],
        ['equal', steer],
      ])('tells only of the second of two steers with %s texts when the first was taken in', async (_case, second) => {
        const { service, sessionId, log } = await steering()
        await service.sendMessage(sessionId, steer)
        const at = Date.now()
        log('user.message', { content: steer, delivery: 'steering' }, at + 10)
        await service.refreshTranscripts()
        await service.sendMessage(sessionId, second)
        stop(log, at + 20)

        await stopped(service, sessionId)

        expect(notices(service, sessionId)).toEqual([dropped(second)])
      })

      it('is silent about a steer whose own text is logged after the stop', async () => {
        const { service, sessionId, log } = await steering()
        await service.sendMessage(sessionId, steer)
        const at = Date.now()
        stop(log, at)
        log('user.message', { content: steer }, at + 20)
        log('assistant.turn_start', {}, at + 21)

        await stopped(service, sessionId)

        expect(notices(service, sessionId)).toEqual([])
      })

      it('is silent about a steer when the queue\'s next message is logged after the stop', async () => {
        const { service, sessionId, log } = await steering()
        await service.sendMessage(sessionId, steer)
        const at = Date.now()
        stop(log, at)
        log('user.message', { content: 'The queue\'s next message' }, at + 20)
        log('assistant.turn_start', {}, at + 21)

        await stopped(service, sessionId)

        expect(notices(service, sessionId)).toEqual([])
      })

      it('is silent about a steer logged joined behind hidden context', async () => {
        const { service, sessionId, log } = await steering()
        await service.sendMessage(sessionId, steer)
        const at = Date.now()
        log('user.message', { content: `<skill-context name="synthetic">Synthetic context</skill-context>\n\n${steer}`, delivery: 'steering' }, at + 10)
        stop(log, at + 20)

        await stopped(service, sessionId)

        expect(notices(service, sessionId)).toEqual([])
      })

      it('is silent about a steer logged joined with another after a stop that landed before its Enter', async () => {
        const { service, sessionId, log } = await steering()
        await service.sendMessage(sessionId, steer)
        const at = Date.now()
        stop(log, at)
        log('user.message', { content: `Another message\n\n${steer}`, delivery: 'steering' }, at + 20)
        log('assistant.turn_start', {}, at + 21)

        await stopped(service, sessionId)

        expect(notices(service, sessionId)).toEqual([])
      })

      it.each([false, undefined])('does not remember a steer whose Enter found the turn running: %s', async (working) => {
        const { service, sessionId, log } = await steering({ working })
        await service.sendMessage(sessionId, steer)
        stop(log, Date.now())

        await stopped(service, sessionId)

        expect(notices(service, sessionId)).toEqual([])
      })

      it('does not remember a queued steer whose Enter found an idle prompt', async () => {
        const { service, sessionId, log } = await steering({ working: false })
        await queueSteer(service, sessionId, steer)
        stop(log, Date.now())

        await stopped(service, sessionId)

        expect(notices(service, sessionId)).toEqual([])
      })

      it('keeps its notice the only one under the steer\'s ID when a later message is sent', async () => {
        const { service, sessionId, log } = await steering()
        await service.sendMessage(sessionId, steer)
        stop(log, Date.now())
        await stopped(service, sessionId)

        await service.sendMessage(sessionId, 'A later message')

        expect(notices(service, sessionId)).toEqual([dropped(steer)])
      })

      it('is silent about a steer whose text the transcript would hide', async () => {
        const { service, sessionId, log } = await steering()
        const hidden = '<skill-context>Synthetic context</skill-context>'
        await service.sendMessage(sessionId, hidden)
        const at = Date.now()
        log('user.message', { content: hidden, delivery: 'steering' }, at + 10)
        stop(log, at + 20)

        await stopped(service, sessionId)

        expect(notices(service, sessionId)).toEqual([])
      })

      it('tells of two unconfirmed steers, the first in place of the delivery notice under its ID', async () => {
        const { service, sessionId, log } = await steering()
        await service.sendMessage(sessionId, steer)
        const first = service.store.terminalHandoff(sessionId)!.id
        await service.sendMessage(sessionId, 'Second steer')
        stop(log, Date.now())

        await stopped(service, sessionId)

        expect(notices(service, sessionId)).toEqual([
          expect.objectContaining({ id: `terminal-handoff:${first}`, content: droppedText(steer) }),
          dropped('Second steer'),
        ])
      })

      it('does not remember a shell command typed with !', async () => {
        const { service, sessionId, log } = await steering()
        await service.sendMessage(sessionId, '!echo synthetic')
        stop(log, Date.now())

        await stopped(service, sessionId)

        expect(notices(service, sessionId)).toEqual([])
      })

      it('leaves a steer whose start Copilot never logged, its abort alone, to the delivery\'s own notice', async () => {
        const { service, sessionId, log } = await steering()
        await service.sendMessage(sessionId, steer)
        log('abort', {}, Date.now() + 1)

        await stopped(service, sessionId)
        expect(notices(service, sessionId)).toEqual([])

        await service.refreshTranscripts()
        await vi.advanceTimersByTimeAsync(61_000)
        await service.refreshTranscripts()
        expect(notices(service, sessionId)).toEqual([
          expect.objectContaining({ content: expect.not.stringContaining('Stopped before Copilot') }),
        ])
      })

      it('tells at a real Stop after one that only closed an overlay', async () => {
        const { service, sessionId, log } = await steering()
        await service.sendMessage(sessionId, steer)
        await stopped(service, sessionId)
        expect(notices(service, sessionId)).toEqual([])

        stop(log, Date.now())
        await stopped(service, sessionId)

        expect(notices(service, sessionId)).toEqual([dropped(steer)])
      })

      it('writes nothing for a Stop the terminal refused', async () => {
        const { service, terminal, sessionId, log } = await steering()
        await service.sendMessage(sessionId, steer)
        stop(log, Date.now())
        terminal.cancel.mockRejectedValueOnce(
          Object.assign(new Error('Review this plan in the Copilot terminal.'), { statusCode: 409 }))

        await expect(service.cancel(sessionId)).rejects.toThrow()
        await settled(service)

        expect(notices(service, sessionId)).toEqual([])
      })

      it.each(['closed', 'cleared'])('writes nothing when the session is %s within the 2 s', async (action) => {
        const { service, terminal, sessionId, log } = await steering()
        Object.assign(terminal, {
          reset: vi.fn(async (...args: unknown[]) => { await (args[4] as () => Promise<void>)(); return true }),
        })
        await service.sendMessage(sessionId, steer)
        stop(log, Date.now())

        await service.cancel(sessionId)
        const after = action === 'closed' ? await service.closeSession(sessionId) : await service.clearConversation(sessionId)
        await settled(service)

        expect(notices(service, sessionId)).toEqual([])
        expect(notices(service, after?.id ?? sessionId)).toEqual([])
        expect(service['terminalSteers'].has(sessionId)).toBe(false)
      })
    })
  })

  // A paste Copilot drew too late to be sent stays in its prompt, and sending
  // again asks to replace it. When only shells outlive the turn, Copilot keeps
  // its busy row beside that draft; the terminal may clear it while the event
  // log, which the send hands it, still says only shells are left.
  describe('a Send replacing a draft left beside background shells', () => {
    const rule = '─'.repeat(80)
    const pane = (footer: string, draft = '') => [
      '● STARTED', '', rule, draft ? `❯ ${draft}` : '❯', rule, footer,
    ].join('\n')
    const shellsWait = ' ● Waiting for background s… · 132 B ctrl+c interrupt GPT-6.1 Sol · High · (9%)'
    const leftover = 'An earlier message drawn too late to be sent'
    const prompt = 'Send this in its place'
    const replacing = {
      allowDuringAgentExecution: true,
      replaceExistingInput: true,
      confirm: expect.any(Function),
    }

    // A session whose turn started `sleep 300` in the background, unless
    // `shell` is false, and ended unless `turnOver` is false; `agent` starts
    // a background agent in it too. `send` replaces the draft with `prompt`.
    async function sendBesideShells(
      initialPane: string,
      { shell = true, turnOver = true, agent = false }: { shell?: boolean; turnOver?: boolean; agent?: boolean } = {},
      send = (service: AgentService, sessionId: string): Promise<unknown> =>
        service.sendMessage(sessionId, prompt, false, undefined, true),
    ) {
      const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
      directories.push(directory)
      const client = new FakeCopilotClient()
      const sessionId = client.session.sessionId
      client.nextSessionList = Promise.resolve([{
        sessionId, startTime: new Date(), modifiedTime: new Date(),
        summary: 'External session', isRemote: false, context: { workingDirectory: directory },
      }])
      const at = (offset: number) => new Date(Date.now() - 60_000 + offset).toISOString()
      const events = JSON.parse(JSON.stringify([
        { type: 'assistant.turn_start', id: 'turn', parentId: null, timestamp: at(0), data: {} },
        ...(shell
          ? [{
              type: 'tool.execution_start', id: 'sleep-start', parentId: 'turn', timestamp: at(1_000),
              data: {
                toolCallId: 'sleep-call', toolName: 'bash',
                arguments: { command: 'sleep 300', description: 'Sleep in the background', mode: 'async' },
              },
            }]
          : []),
        ...(agent
          ? [{ type: 'subagent.started', id: 'agent', parentId: 'turn', agentId: 'background-agent', timestamp: at(2_000), data: {} }]
          : []),
        ...(turnOver
          ? [
              { type: 'assistant.turn_end', id: 'turn-end', parentId: 'turn', timestamp: at(3_000), data: {} },
              { type: 'session.idle', id: 'idle', parentId: 'turn-end', timestamp: at(4_000), data: {} },
            ]
          : []),
      ])) as SessionEvent[]
      const terminal = {
        has: vi.fn(async () => true),
        send: vi.fn(async () => true),
        capture: vi.fn(async () => initialPane),
        cancel: vi.fn(async () => true),
      }
      const service = new AgentService(
        new SessionStore(path.join(directory, 'state')),
        client,
        async () => [{
          id: sessionId, cwd: directory, title: 'Active Copilot session',
          updatedAt: new Date().toISOString(),
        }],
        async () => undefined,
        async () => events,
        async () => 'events-v1',
        terminal,
      )
      await service.start()
      await send(service, sessionId)
      return { terminal, sessionId }
    }

    it('hands the terminal the event log to clear the draft by', async () => {
      const { terminal, sessionId } = await sendBesideShells(pane(shellsWait, leftover))

      expect(terminal.send.mock.calls).toEqual([[sessionId, prompt, false, {
        ...replacing,
        backgroundShellsOnly: { eventLog: expect.any(Function) },
      }]])
      const options = (terminal.send.mock.calls[0] as unknown[])[3] as {
        backgroundShellsOnly: { eventLog: () => Promise<{ turnOver: boolean; shellsRunning: boolean }> }
      }
      expect(await options.backgroundShellsOnly.eventLog()).toEqual({ turnOver: true, shellsRunning: true })
    })

    it.each([
      ['a turn still open', pane(shellsWait, leftover), { turnOver: false }],
      ['a background agent', pane(shellsWait, leftover), { agent: true }],
      ['no shell running', pane(shellsWait, leftover), { shell: false }],
      ['a row naming other work', pane(' ◉ Working · 83 B ctrl+c interrupt', leftover), {}],
      // Nothing to clear: the message goes in as any other steer does.
      ['an empty prompt', pane(shellsWait), {}],
    ])('sends as it always has, with no evidence to clear by, beside %s', async (_case, initialPane, setup) => {
      const { terminal, sessionId } = await sendBesideShells(initialPane, setup)

      expect(terminal.send.mock.calls).toEqual([[sessionId, prompt, false, { ...replacing, onSubmitted: expect.any(Function) }]])
    })

    // A command a loaded Copilot drew too late is left behind the same way.
    it.each([
      ['in place of its leftover draft', '/usage', { backgroundShellsOnly: { eventLog: expect.any(Function) } }],
      ['as it always has to an empty prompt', '', {}],
    ])('hands a command the event log %s', async (_case, draft, evidence) => {
      const { terminal, sessionId } = await sendBesideShells(
        pane(shellsWait, draft),
        {},
        (service, sessionId) => service.executeCommand(sessionId, '/usage', false, undefined, true),
      )

      expect(terminal.send.mock.calls).toEqual([[sessionId, '/usage', false, { ...replacing, ...evidence }]])
    })
  })

  it('does not assign an uncertain head failure to the untouched FIFO tail', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const sessionId = client.session.sessionId
    client.nextSessionList = Promise.resolve([{
      sessionId,
      startTime: new Date(),
      modifiedTime: new Date(),
      summary: 'External session',
      isRemote: false,
      context: { workingDirectory: directory },
    }])
    const terminal = {
      has: vi.fn(async () => true),
      send: vi.fn(async () => true),
      sendWhenIdle: vi.fn(async () => {
        throw Object.assign(new Error('Delivery confirmation was lost.'), {
          statusCode: 500,
          uncertainDelivery: true,
        })
      }),
      capture: vi.fn(async () => '\u257b\u2584\u2584\n\u2503\n\u2579\u2580\u2580\n / commands'),
      cancel: vi.fn(async () => true),
    }
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [{
        id: sessionId,
        cwd: directory,
        title: 'Active Copilot session',
        updatedAt: new Date().toISOString(),
      }],
      async () => undefined,
      async () => [],
      async () => 'events-v1',
      terminal,
    )
    try {
      await service.start()
      await service.store.updateStatus(sessionId, 'running')
      await service.sendMessage(sessionId, 'possibly delivered head', true)
      await service.sendMessage(sessionId, 'untouched tail', true)
      await service.store.updateStatus(sessionId, 'idle')

      await service['drainTerminalQueue'](sessionId)

      expect(terminal.sendWhenIdle).toHaveBeenCalledOnce()
      expect(service.getSession(sessionId)).toMatchObject({
        failedPrompt: {
          content: 'possibly delivered head',
          uncertain: true,
        },
        queuedPrompts: [{ content: 'untouched tail' }],
      })
      expect(service.getSession(sessionId)?.queueState).toBeUndefined()
    } finally {
      await service.stop()
    }
  })

  it('clears composer retry state when the session is retained during refusal', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const sessionId = client.session.sessionId
    client.nextSessionList = Promise.resolve([{
      sessionId,
      startTime: new Date(),
      modifiedTime: new Date(),
      summary: 'External session',
      isRemote: false,
      context: { workingDirectory: directory },
    }])
    const notReady = Object.assign(
      new Error('The terminal is not ready for this input.'),
      {
        statusCode: 409,
        uncertainDelivery: false,
        reasonCode: 'terminal-not-ready.queue',
      },
    )
    let service!: AgentService
    const terminal = {
      has: vi.fn(async () => true),
      send: vi.fn(async () => true),
      sendWhenIdle: vi.fn(async () => {
        await service.store.update(sessionId, (session) => {
          session.isOpen = false
          session.archivedAt = new Date().toISOString()
        })
        throw notReady
      }),
      capture: vi.fn(async () => '\u257b\u2584\u2584\n\u2503\n\u2579\u2580\u2580\n / commands'),
      cancel: vi.fn(async () => true),
    }
    service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [{
        id: sessionId,
        cwd: directory,
        title: 'Active Copilot session',
        updatedAt: new Date().toISOString(),
      }],
      async () => undefined,
      async () => [{
        type: 'session.idle',
        id: 'idle',
        parentId: null,
        timestamp: new Date().toISOString(),
        data: {},
        ephemeral: true,
      }],
      async () => 'events-v1',
      terminal,
    )
    try {
      await service.start()

      const retained = await service.sendMessage(sessionId, 'keep this queued', true)

      expect(retained).toMatchObject({
        isOpen: false,
        queuedPrompts: [{ content: 'keep this queued' }],
        queueState: {
          state: 'waiting',
          message: expect.stringMatching(/Reopen/),
        },
      })
      expect(retained.queueState?.retryAt).toBeUndefined()
      expect(service['pendingTerminalQueueClaims'].has(sessionId)).toBe(false)
    } finally {
      await service.stop()
    }
  })

  async function externalTerminalService() {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const sessionId = client.session.sessionId
    client.nextSessionList = Promise.resolve([{
      sessionId,
      startTime: new Date(),
      modifiedTime: new Date(),
      summary: 'External session',
      isRemote: false,
      context: { workingDirectory: directory },
    }])
    const terminal = {
      has: vi.fn(async () => true),
      send: vi.fn(async () => true),
      sendWhenIdle: vi.fn(async () => true),
      capture: vi.fn(async () => '\u257b\u2584\u2584\n\u2503\n\u2579\u2580\u2580\n / commands'),
      cancel: vi.fn(async () => true),
    }
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [{
        id: sessionId,
        cwd: directory,
        title: 'Active Copilot session',
        updatedAt: new Date().toISOString(),
      }],
      async () => undefined,
      async () => [],
      async () => 'events-v1',
      terminal,
    )
    const typed = () => [...terminal.send.mock.calls, ...terminal.sendWhenIdle.mock.calls]
      .map((call) => (call as unknown[])[1])
    return { service, sessionId, typed }
  }

  it('counts a command as it is typed, with one space after its name', async () => {
    const { service, sessionId, typed } = await externalTerminalService()
    // A tab counts as four spaces, so only the text as written is over the limit.
    const argument = 'o'.repeat(20_480 - '/plan '.length)
    const written = `/plan\t${argument}`
    try {
      await service.start()

      await service.executeCommand(sessionId, written, false)
      expect(typed()).toEqual([`/plan ${argument}`])
    } finally {
      await service.stop()
    }
  })

  it('refuses a terminal message over the paste limit before it can be queued', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const sessionId = client.session.sessionId
    client.nextSessionList = Promise.resolve([{
      sessionId,
      startTime: new Date(),
      modifiedTime: new Date(),
      summary: 'External session',
      isRemote: false,
      context: { workingDirectory: directory },
    }])
    const terminal = {
      has: vi.fn(async () => true),
      send: vi.fn(async () => true),
      sendWhenIdle: vi.fn(async () => {
        throw Object.assign(new Error('The terminal owner disappeared.'), {
          statusCode: 409,
          uncertainDelivery: false,
        })
      }),
      capture: vi.fn(async () => '\u257b\u2584\u2584\n\u2503\n\u2579\u2580\u2580\n / commands'),
      cancel: vi.fn(async () => true),
    }
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [{
        id: sessionId,
        cwd: directory,
        title: 'Active Copilot session',
        updatedAt: new Date().toISOString(),
      }],
      async () => undefined,
      async () => [{
        type: 'session.idle',
        id: 'idle',
        parentId: null,
        timestamp: new Date().toISOString(),
        data: {},
        ephemeral: true,
      }],
      async () => 'events-v1',
      terminal,
    )
    const refusal = {
      statusCode: 413,
      uncertainDelivery: false,
      message: 'This message is too long for the terminal (limit 20 KB). Attach it as a file instead.',
    }
    // Copilot counts each tab as four spaces: 20,000 bytes with 200 tabs is 20,600.
    const tabbed = `${'a\t'.repeat(200)}${'b'.repeat(19_600)}`
    const oversized = 'o'.repeat(20_481)
    try {
      await service.start()
      const queued = await service.sendMessage(sessionId, 'keep this queued', true)
      const promptId = queued.queuedPrompts?.[0]?.id
      expect(promptId).toBeDefined()
      terminal.send.mockClear()
      terminal.sendWhenIdle.mockClear()

      await expect(service.sendMessage(sessionId, oversized, true)).rejects.toMatchObject(refusal)
      await expect(service.sendMessage(sessionId, tabbed, false)).rejects.toMatchObject(refusal)
      await expect(service.sendMessage(sessionId, oversized, true, undefined, false, randomUUID())).rejects.toMatchObject(refusal)
      await expect(service.updateQueuedPrompt(sessionId, promptId!, tabbed)).rejects.toMatchObject(refusal)
      // A refused rewrite must not wake the queue, which could send the original instead.
      const wake = vi.spyOn(service as unknown as { wakeTerminalQueue(id: string): void }, 'wakeTerminalQueue')
      await expect(service.dispatchQueuedPrompt(sessionId, promptId!, oversized)).rejects.toMatchObject(refusal)
      expect(wake).not.toHaveBeenCalled()
      // A shortcut is written out in full before it is typed: /yolo is
      // 20,478 bytes here, and /allow-all makes it 20,483.
      await expect(service.dispatchQueuedPrompt(sessionId, promptId!, `/yolo ${'\u20ac'.repeat(6_824)}`))
        .rejects.toMatchObject(refusal)
      expect(wake).not.toHaveBeenCalled()
      // A command catalog that cannot answer refuses the rewrite before the
      // claim; it is not typed unchecked.
      const normalize = vi.spyOn(
        service as unknown as { normalizeQueuedContent(id: string, content: string, command: boolean): Promise<string> },
        'normalizeQueuedContent',
      )
      const expanded = `/allow-all ${'\u20ac'.repeat(6_824)}`
      normalize.mockRejectedValueOnce(new Error('The command list is not available.'))
      await expect(service.dispatchQueuedPrompt(sessionId, promptId!, `/yolo ${'\u20ac'.repeat(6_824)}`))
        .rejects.toThrow('The command list is not available.')
      expect(wake).not.toHaveBeenCalled()
      // A rewrite the terminal refuses is restored and answered as refused.
      terminal.send.mockRejectedValueOnce(Object.assign(
        new Error('The terminal did not accept this message, so nothing was typed. Shorten or edit it and try again.'),
        { statusCode: 422, uncertainDelivery: false },
      ))
      await expect(service.dispatchQueuedPrompt(sessionId, promptId!, 'rewritten for Send now'))
        .rejects.toMatchObject({ statusCode: 422, uncertainDelivery: false })
      expect(wake).not.toHaveBeenCalled()
      expect(terminal.send).toHaveBeenCalledTimes(1)
      terminal.send.mockClear()
      wake.mockRestore()

      const session = service.getSession(sessionId)
      expect(session?.queuedPrompts?.map((prompt) => prompt.content)).toEqual(['keep this queued'])
      expect(session?.promptReceipts ?? []).toEqual([])
      expect(terminal.send).not.toHaveBeenCalled()
      expect(terminal.sendWhenIdle).not.toHaveBeenCalled()
      expect(JSON.stringify(session)).not.toContain('ooooooooo')

      // 7,000 three-byte characters: 21,000 bytes in a command under the 10,000-character cap.
      await expect(service.executeCommand(sessionId, `/model ${'\u20ac'.repeat(7_000)}`, true))
        .rejects.toMatchObject(refusal)
      expect(terminal.send).not.toHaveBeenCalled()
      expect(service.getSession(sessionId)?.queuedPrompts).toHaveLength(1)

      // Only what is stored and typed counts, not surrounding whitespace.
      const sendNow = await service.dispatchQueuedPrompt(sessionId, promptId!, `/model${' '.repeat(21_000)}`)
        .catch((error: unknown) => error)
      expect(sendNow).not.toMatchObject({ statusCode: 413 })
      expect(terminal.send.mock.calls.map((call: unknown[]) => call[1])).toEqual(['/model'])
      const padded = await service.sendMessage(sessionId, `padded${' '.repeat(21_000)}`, true, undefined, false, randomUUID())
      expect(padded.queuedPrompts?.at(-1)?.content).toBe('padded')

      // Checked as /allow-all; a later lookup must not change what is typed.
      terminal.send.mockClear()
      const draining = (service as unknown as { drainingSessions: Set<string> }).drainingSessions
      await vi.waitFor(() => expect(draining.has(sessionId)).toBe(false), { timeout: 10_000 })
      normalize.mockResolvedValueOnce('/allow-all').mockResolvedValueOnce(expanded)
      await expect(service.dispatchQueuedPrompt(sessionId, padded.queuedPrompts!.at(-1)!.id, '/yolo'))
        .resolves.toMatchObject({ outcome: 'sent' })
      expect(terminal.send.mock.calls.map((call: unknown[]) => call[1])).toEqual(['/allow-all'])
      normalize.mockRestore()
    } finally {
      await service.stop()
    }
  })

  it.each([
    ['too long', 'a retry'],
    ['catalog error', 'a retry'],
    ['refused by tmux', 'a retry'],
    ['too long', 'a new message'],
    ['catalog error', 'a new message'],
    ['refused by tmux', 'a new message'],
  ] as const)(
    'changes nothing when a Send now is refused (%s), and %s meanwhile still sends the original in its turn',
    async (refusal, meanwhileWake) => {
      const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
      directories.push(directory)
      const client = new FakeCopilotClient()
      const sessionId = client.session.sessionId
      client.nextSessionList = Promise.resolve([{
        sessionId,
        startTime: new Date(),
        modifiedTime: new Date(),
        summary: 'External session',
        isRemote: false,
        context: { workingDirectory: directory },
      }])
      const terminal = {
        has: vi.fn(async () => true),
        send: vi.fn(async (_sessionId: string, _content: string): Promise<boolean> => true),
        sendWhenIdle: vi.fn(async (_sessionId: string, _content: string): Promise<boolean> => true),
        capture: vi.fn(async () => '\u257b\u2584\u2584\n\u2503\n\u2579\u2580\u2580\n / commands'),
        cancel: vi.fn(async () => true),
      }
      const service = new AgentService(
        new SessionStore(path.join(directory, 'state')),
        client,
        async () => [{
          id: sessionId,
          cwd: directory,
          title: 'Active Copilot session',
          updatedAt: new Date().toISOString(),
        }],
        async () => undefined,
        async () => [{
          type: 'session.idle',
          id: 'idle',
          parentId: null,
          timestamp: new Date().toISOString(),
          data: {},
          ephemeral: true,
        }],
        async () => 'events-v1',
        terminal,
      )
      const internals = service as unknown as {
        drainingSessions: Set<string>
        terminalDrainRequested: Set<string>
        retryTerminalQueueClaim(id: string, failed?: boolean, composer?: boolean): boolean
        normalizeQueuedContent(id: string, content: string, command: boolean): Promise<string>
      }
      // While Send now holds the queue, an armed composer retry fires, or a
      // new message arrives and is accepted once the queue is free. Either is
      // an ordinary wake.
      let accepted: Promise<unknown> | undefined
      const meanwhile = async () => {
        if (meanwhileWake === 'a new message') {
          accepted = service.sendMessage(sessionId, 'accepted meanwhile', true)
          return
        }
        await vi.waitFor(() => expect(internals.terminalDrainRequested.has(sessionId)).toBe(true), { timeout: 5_000 })
      }
      try {
        await service.start()
        // Queued while a drain holds the session, the head waits, idle and
        // unrefused, for the next wake.
        internals.drainingSessions.add(sessionId)
        const queued = await service.sendMessage(sessionId, 'keep this queued', true)
        internals.drainingSessions.delete(sessionId)
        internals.terminalDrainRequested.delete(sessionId)
        const promptId = queued.queuedPrompts![0]!.id
        expect(service.getSession(sessionId)?.queueState).toBeUndefined()

        let rewrite = 'rewritten for Send now'
        let status: Record<string, unknown>
        if (refusal === 'refused by tmux') {
          terminal.send.mockImplementationOnce(async () => {
            await meanwhile()
            throw Object.assign(
              new Error('The terminal did not accept this message, so nothing was typed. Shorten or edit it and try again.'),
              { statusCode: 422, uncertainDelivery: false },
            )
          })
          status = { statusCode: 422, uncertainDelivery: false }
        } else {
          const normalize = internals.normalizeQueuedContent.bind(service)
          vi.spyOn(internals, 'normalizeQueuedContent').mockImplementationOnce(async (id, content, command) => {
            await meanwhile()
            return normalize(id, content, command)
          })
          if (refusal === 'catalog error') {
            // A failed lookup, not "This session has no /yolo".
            vi.spyOn(service, 'listCommands').mockRejectedValueOnce(new Error('session.commands.list failed'))
          }
          // Written out as /allow-all, this is 20,483 bytes.
          rewrite = `/yolo ${'\u20ac'.repeat(6_824)}`
          status = refusal === 'too long'
            ? { statusCode: 413, uncertainDelivery: false }
            : { statusCode: 409, uncertainDelivery: false, message: "This session's commands could not be checked, so nothing was changed. Try again." }
        }
        if (meanwhileWake === 'a retry') {
          expect(internals.retryTerminalQueueClaim(sessionId, false, true)).toBe(true)
        }
        await expect(service.dispatchQueuedPrompt(sessionId, promptId, rewrite)).rejects.toMatchObject(status)
        expect(service.getSession(sessionId)?.queuedPrompts?.[0]).toMatchObject({ id: promptId, content: 'keep this queued' })
        expect(terminal.send.mock.calls.map((call) => call[1]))
          .toEqual(refusal === 'refused by tmux' ? [rewrite] : [])
        await accepted

        // That wake sends the original, once, and a message accepted
        // meanwhile waits behind it for the original's turn to end.
        await vi.waitFor(() => expect(terminal.sendWhenIdle).toHaveBeenCalled(), { timeout: 10_000 })
        await service.refreshTranscripts()
        expect(terminal.sendWhenIdle.mock.calls.map((call) => call[1])).toEqual(['keep this queued'])
        expect(terminal.send.mock.calls.map((call) => call[1]))
          .toEqual(refusal === 'refused by tmux' ? [rewrite] : [])
        const after = service.getSession(sessionId)
        expect(after?.queuedPrompts?.map((prompt) => prompt.content))
          .toEqual(meanwhileWake === 'a new message' ? ['accepted meanwhile'] : [])
        expect(after?.queueState).toBeUndefined()
      } finally {
        await service.stop()
      }
    },
  )

  it('keeps a non-retryable terminal queue failure visible on the session', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const sessionId = client.session.sessionId
    client.nextSessionList = Promise.resolve([{
      sessionId,
      startTime: new Date(),
      modifiedTime: new Date(),
      summary: 'External session',
      isRemote: false,
      context: { workingDirectory: directory },
    }])
    const terminal = {
      has: vi.fn(async () => true),
      send: vi.fn(async () => true),
      sendWhenIdle: vi.fn(async () => {
        throw Object.assign(new Error('The terminal owner disappeared.'), {
          statusCode: 409,
          uncertainDelivery: false,
        })
      }),
      capture: vi.fn(async () => '\u257b\u2584\u2584\n\u2503\n\u2579\u2580\u2580\n / commands'),
      cancel: vi.fn(async () => true),
    }
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [{
        id: sessionId,
        cwd: directory,
        title: 'Active Copilot session',
        updatedAt: new Date().toISOString(),
      }],
      async () => undefined,
      async () => [{
        type: 'session.idle',
        id: 'idle',
        parentId: null,
        timestamp: new Date().toISOString(),
        data: {},
        ephemeral: true,
      }],
      async () => 'events-v1',
      terminal,
    )
    try {
      await service.start()
      const queued = await service.sendMessage(sessionId, 'keep this queued', true)

      expect(queued.queuedPrompts).toMatchObject([{ content: 'keep this queued' }])
      expect(queued.queueState).toMatchObject({
        state: 'error',
        promptId: queued.queuedPrompts?.[0]?.id,
        message: 'The terminal owner disappeared. The queued prompt was not sent.',
      })
      expect(terminal.sendWhenIdle).toHaveBeenCalledOnce()
    } finally {
      await service.stop()
    }
  })

  it.each([true, false])('keeps a non-retryable terminal queue failure blocked across restart (rediscovered=%s)', async (rediscovered) => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const stateDirectory = path.join(directory, 'state')
    const client = new FakeCopilotClient()
    const sessionId = client.session.sessionId
    const discover = async () => [{
      id: sessionId,
      cwd: directory,
      title: 'Active Copilot session',
      updatedAt: new Date().toISOString(),
    }]
    client.nextSessionList = Promise.resolve([{
      sessionId,
      startTime: new Date(),
      modifiedTime: new Date(),
      summary: 'External session',
      isRemote: false,
      context: { workingDirectory: directory },
    }])
    const failure = Object.assign(new Error('The terminal owner disappeared.'), {
      statusCode: 409,
      uncertainDelivery: false,
    })
    const firstTerminal = {
      has: vi.fn(async () => true),
      send: vi.fn(async () => true),
      sendWhenIdle: vi.fn(async () => {
        throw failure
      }),
      capture: vi.fn(async () => '\u257b\u2584\u2584\n\u2503\n\u2579\u2580\u2580\n / commands'),
      cancel: vi.fn(async () => true),
    }
    const first = new AgentService(
      new SessionStore(stateDirectory),
      client,
      discover,
      async () => undefined,
      async () => [{
        type: 'session.idle',
        id: 'idle',
        parentId: null,
        timestamp: new Date().toISOString(),
        data: {},
        ephemeral: true,
      }],
      async () => 'events-v1',
      firstTerminal,
    )
    await first.start()
    await first.sendMessage(sessionId, 'keep this blocked', true)
    expect(first.getSession(sessionId)?.queueState).toMatchObject({
      state: 'error',
      message: expect.stringMatching(/was not sent/),
    })
    // The discovery pass that lists the owner, not the queue write, grants it recovery.
    if (rediscovered) await first.refreshDiscovery()
    await first.stop()

    const restartedClient = new FakeCopilotClient()
    restartedClient.nextSessionList = client.nextSessionList
    const restartedTerminal = {
      has: vi.fn(async () => true),
      send: vi.fn(async () => true),
      sendWhenIdle: vi.fn(async () => true),
      capture: vi.fn(async () => '\u257b\u2584\u2584\n\u2503\n\u2579\u2580\u2580\n / commands'),
      cancel: vi.fn(async () => true),
    }
    const restarted = new AgentService(
      new SessionStore(stateDirectory),
      restartedClient,
      discover,
      async () => undefined,
      async () => [{
        type: 'session.idle',
        id: 'idle',
        parentId: null,
        timestamp: new Date().toISOString(),
        data: {},
        ephemeral: true,
      }],
      async () => 'events-v1',
      restartedTerminal,
    )
    try {
      await restarted.start()
      await new Promise((resolve) => setTimeout(resolve, 20))

      expect(restartedTerminal.sendWhenIdle).not.toHaveBeenCalled()
      const failure = { state: 'error', message: expect.stringMatching(/was not sent/) }
      // Restarting before that pass holds the queue behind Reopen, which still
      // finds the failure recorded underneath.
      expect(restarted.store.get(sessionId)?.queueState).toMatchObject(failure)
      expect(restarted.getSession(sessionId)).toMatchObject({
        queuedPrompts: [{ content: 'keep this blocked' }],
        queueState: rediscovered
          ? failure
          : { state: 'waiting', message: 'Reopen the session to resume queued delivery.' },
      })
    } finally {
      await restarted.stop()
    }
  })

  it.each(['remove', 'edit', 'reorder'] as const)(
    '%s resolves an errored queue head and wakes the next eligible delivery',
    async (action) => {
      const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
      directories.push(directory)
      const client = new FakeCopilotClient()
      const sessionId = client.session.sessionId
      client.nextSessionList = Promise.resolve([{
        sessionId,
        startTime: new Date(),
        modifiedTime: new Date(),
        summary: 'External session',
        isRemote: false,
        context: { workingDirectory: directory },
      }])
      const terminal = {
        has: vi.fn(async () => true),
        send: vi.fn(async () => true),
        sendWhenIdle: vi.fn()
          .mockRejectedValueOnce(Object.assign(new Error('The terminal owner disappeared.'), {
            statusCode: 409,
            uncertainDelivery: false,
          }))
          .mockResolvedValue(true),
        capture: vi.fn(async () => '\u257b\u2584\u2584\n\u2503\n\u2579\u2580\u2580\n / commands'),
        cancel: vi.fn(async () => true),
      }
      const service = new AgentService(
        new SessionStore(path.join(directory, 'state')),
        client,
        async () => [{
          id: sessionId,
          cwd: directory,
          title: 'Active Copilot session',
          updatedAt: new Date().toISOString(),
        }],
        async () => undefined,
        async () => [],
        async () => 'events-v1',
        terminal,
      )
      try {
        await service.start()
        await service.store.updateStatus(sessionId, 'running')
        await service.sendMessage(sessionId, 'errored head', true)
        const queued = await service.sendMessage(sessionId, 'untouched tail', true)
        const [head, tail] = queued.queuedPrompts!
        await service.store.updateStatus(sessionId, 'idle')
        await service['drainTerminalQueue'](sessionId)
        expect(service.getSession(sessionId)?.queueState?.state).toBe('error')

        if (action === 'remove') {
          await service.removeQueuedPrompt(sessionId, head.id)
        } else if (action === 'edit') {
          await service.updateQueuedPrompt(sessionId, head.id, 'edited head')
        } else {
          await service.reorderQueuedPrompts(sessionId, [tail.id, head.id])
        }

        await vi.waitFor(() => expect(terminal.sendWhenIdle).toHaveBeenCalledTimes(2))
        expect(terminal.sendWhenIdle.mock.calls[1]?.[1]).toBe(
          action === 'remove'
            ? 'untouched tail'
            : action === 'edit'
              ? 'edited head'
              : 'untouched tail',
        )
        expect(service.getSession(sessionId)?.queueState).toBeUndefined()
      } finally {
        await service.stop()
      }
    },
  )

  it('surfaces the update the terminal CLI is offering', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-upd-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    client.nextSessionList = Promise.resolve([
      {
        sessionId: client.session.sessionId,
        startTime: new Date(),
        modifiedTime: new Date(),
        summary: 'External session',
        isRemote: false,
        context: { workingDirectory: directory },
      },
    ])
    const terminal = {
      has: vi.fn(async () => true),
      send: vi.fn(async () => true),
      cancel: vi.fn(async () => true),
      updateNotice: vi.fn(async () => '1.0.83'),
    }
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [
        {
          id: client.session.sessionId,
          cwd: directory,
          title: 'Active Copilot session',
          updatedAt: new Date().toISOString(),
        },
      ],
      async () => undefined,
      async () => [],
      async () => undefined,
      terminal,
    )

    await service.start()

    expect(terminal.updateNotice).toHaveBeenCalled()
    expect(
      service.store.get(client.session.sessionId)?.runtime?.updateAvailable,
    ).toBe('1.0.83')
    await service.stop()
  })

  // The notice is only true while the terminal that painted it is running, and
  // nothing polls a session discovery has dropped.
  it('clears the update once the terminal session is gone', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-updx-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    client.nextSessionList = Promise.resolve([
      {
        sessionId: client.session.sessionId,
        startTime: new Date(),
        modifiedTime: new Date(),
        summary: 'External session',
        isRemote: false,
        context: { workingDirectory: directory },
      },
    ])
    let running = true
    const terminal = {
      has: vi.fn(async () => running),
      send: vi.fn(async () => true),
      cancel: vi.fn(async () => true),
      updateNotice: vi.fn(async () => '1.0.83'),
    }
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () =>
        running
          ? [
              {
                id: client.session.sessionId,
                cwd: directory,
                title: 'Active Copilot session',
                updatedAt: new Date().toISOString(),
              },
            ]
          : [],
      async () => undefined,
      async () => [],
      async () => undefined,
      terminal,
    )

    await service.start()
    expect(
      service.store.get(client.session.sessionId)?.runtime?.updateAvailable,
    ).toBe('1.0.83')

    running = false
    await service.refreshDiscovery()

    expect(
      service.store.get(client.session.sessionId)?.runtime?.updateAvailable,
    ).toBeUndefined()
    await service.stop()
  })

  it('reports what a terminal slash command printed', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-slash-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    client.models = [configurableModel()]
    const composer = [
      '\u257b\u2584\u2584\u2584\u2584',
      '\u2503',
      '\u2579\u2580\u2580\u2580\u2580',
      ' \u2190 open sidebar \u00b7 / commands \u00b7 ? help',
    ].join('\n')
    let pane = [' \u25cf Tip: /plugin', composer].join('\n')
    const terminal = {
      has: vi.fn(async () => true),
      send: vi.fn(async () => {
        // The CLI writes its answer into the terminal, not the event log.
        pane = [
          ' \u25cf Tip: /plugin',
          ' \u25cf Current working directory: /home/user/project',
          composer,
        ].join('\n')
        return true
      }),
      cancel: vi.fn(async () => true),
      capture: vi.fn(async () => pane),
    }
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [
        {
          id: client.session.sessionId,
          cwd: directory,
          title: 'External session',
          updatedAt: new Date().toISOString(),
        },
      ],
      async () => undefined,
      async () => [],
      async () => undefined,
      terminal,
    )
    await service.start()
    expect(service.store.isManagedOpen(client.session.sessionId)).toBe(false)

    const result = await service.executeCommand(client.session.sessionId, '/cwd')

    const notice = result.messages.at(-1)
    expect(notice?.role).toBe('notice')
    expect(notice?.content).toContain('/cwd')
    expect(notice?.content).toContain(
      'Current working directory: /home/user/project',
    )
    // A command that starts no turn is still work sent from the app.
    expect(service.store.shouldRecoverTerminalSession(client.session.sessionId)).toBe(true)
    await service.stop()
  })

  it('keeps recovery ownership of a sent command when its feedback cannot be read', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-slash-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const composer = [
      '\u257b\u2584\u2584\u2584\u2584',
      '\u2503',
      '\u2579\u2580\u2580\u2580\u2580',
      ' \u2190 open sidebar \u00b7 / commands \u00b7 ? help',
    ].join('\n')
    let sent = false
    const terminal = {
      has: vi.fn(async () => true),
      send: vi.fn(async () => {
        sent = true
        return true
      }),
      cancel: vi.fn(async () => true),
      capture: vi.fn(async () => {
        if (sent) throw new Error('Pane capture failed')
        return composer
      }),
    }
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [
        {
          id: client.session.sessionId,
          cwd: directory,
          title: 'External session',
          updatedAt: new Date().toISOString(),
        },
      ],
      async () => undefined,
      async () => [],
      async () => undefined,
      terminal,
    )
    await service.start()

    await expect(
      service.executeCommand(client.session.sessionId, '/cwd'),
    ).rejects.toThrow(/accepted/)

    expect(terminal.send).toHaveBeenCalledOnce()
    expect(service.store.shouldRecoverTerminalSession(client.session.sessionId)).toBe(true)
    await service.stop()
  })

  it('waits for a terminal slash command response to finish painting', async () => {
    const directory = await mkdtemp(
      path.join(tmpdir(), 'agent-service-slash-paint-'),
    )
    directories.push(directory)
    const client = new FakeCopilotClient()
    client.models = [configurableModel()]
    const composer = [
      '\u257b\u2584\u2584\u2584\u2584',
      '\u2503',
      '\u2579\u2580\u2580\u2580\u2580',
      ' \u2190 open sidebar \u00b7 / commands \u00b7 ? help',
    ].join('\n')
    const frame = (...lines: string[]) =>
      [' \u25cf Tip: /plugin', ...lines, composer].join('\n')
    let pane = frame()
    let captures = 0
    const terminal = {
      has: vi.fn(async () => true),
      send: vi.fn(async () => true),
      cancel: vi.fn(async () => true),
      // The pane is captured mid-paint, so the first line lands before the
      // rest of the response does.
      capture: vi.fn(async () => {
        captures += 1
        if (captures === 2) {
          pane = frame(' \u25cf Allowed directories for file access:')
        }
        if (captures >= 3) {
          pane = frame(
            ' \u25cf Allowed directories for file access:',
            '   1. /home/user/project',
          )
        }
        return pane
      }),
    }
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [
        {
          id: client.session.sessionId,
          cwd: directory,
          title: 'External session',
          updatedAt: new Date().toISOString(),
        },
      ],
      async () => undefined,
      async () => [],
      async () => undefined,
      terminal,
    )
    await service.start()

    const result = await service.executeCommand(
      client.session.sessionId,
      '/list-dirs',
    )

    const notice = result.messages.at(-1)
    expect(notice?.content).toContain('Allowed directories for file access:')
    expect(notice?.content).toContain('1. /home/user/project')
    await service.stop()
  })

  // While the agent is working, its streaming output lands in the same pane
  // and cannot be told apart from a command's response.
  it('does not attribute pane output to a command run while the agent works', async () => {
    const directory = await mkdtemp(
      path.join(tmpdir(), 'agent-service-slash-busy-'),
    )
    directories.push(directory)
    const client = new FakeCopilotClient()
    client.models = [configurableModel()]
    const terminal = {
      has: vi.fn(async () => true),
      send: vi.fn(async () => true),
      cancel: vi.fn(async () => true),
      capture: vi.fn(async () => ' \u25cf streaming assistant text'),
    }
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [
        {
          id: client.session.sessionId,
          cwd: directory,
          title: 'External session',
          updatedAt: new Date().toISOString(),
        },
      ],
      async () => undefined,
      async () => [],
      async () => undefined,
      terminal,
    )
    await service.start()
    await service.store.update(client.session.sessionId, (session) => {
      session.status = 'running'
    })

    const result = await service.executeCommand(
      client.session.sessionId,
      '/usage',
    )

    expect(terminal.capture).not.toHaveBeenCalled()
    expect(terminal.send).toHaveBeenCalledWith(
      client.session.sessionId,
      '/usage',
      false,
      { allowDuringAgentExecution: true, confirm: expect.any(Function) },
    )
    expect(result.messages.at(-1)?.content).toBe('/usage')
    await expect(
      service.executeCommand(client.session.sessionId, '/model fixture-model'),
    ).rejects.toThrow('must be queued')
    await expect(
      service.executeCommand(client.session.sessionId, '/unlisted-command'),
    ).rejects.toThrow('must be queued')
    expect(terminal.send).toHaveBeenCalledTimes(1)
    await service.stop()
  })

  it('refuses a prompt while a full-screen view holds the keyboard', async () => {
    const directory = await mkdtemp(
      path.join(tmpdir(), 'agent-service-overlay-prompt-'),
    )
    directories.push(directory)
    const client = new FakeCopilotClient()
    client.models = [configurableModel()]
    const pane = [
      ' Settings',
      ' \u276f allowedUrls        (default)',
      ' / search \u00b7 \u2191/\u2193 navigate \u00b7 tab switch scope \u00b7 enter edit',
      ' esc close',
    ].join('\n')
    const terminal = {
      has: vi.fn(async () => true),
      send: vi.fn(async () => true),
      cancel: vi.fn(async () => true),
      capture: vi.fn(async () => pane),
    }
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [
        {
          id: client.session.sessionId,
          cwd: directory,
          title: 'External session',
          updatedAt: new Date().toISOString(),
        },
      ],
      async () => undefined,
      async () => [],
      async () => 'events-1',
      terminal,
    )
    await service.start()

    await expect(
      service.sendMessage(client.session.sessionId, 'Deploy the service'),
    ).rejects.toMatchObject({
      message: expect.stringContaining('full-screen view'),
      // Without a status the reason is reported as a generic server error and
      // the reader learns nothing.
      statusCode: 409,
    })

    // Typing now would filter the picker's list, and a stray Enter could
    // choose from it, with nothing to say the prompt never arrived.
    expect(terminal.send).not.toHaveBeenCalled()
    await service.stop()
  })

  it.each([
    ['/home/user/projects', '/home/user/projects'],
    ['/home/user/projects │ │\n│ │ 2. Research', '/home/user/projects\n2. Research'],
  ])('recognizes folder trust with only Yes visible below %j', (renderedPath, folder) => {
    const pane = clippedFolderTrustPane
      .replace('/home/user/tmp-trust-858-project', renderedPath)
      .split('\n').filter((line) => !line.includes('2. Yes, and remember')).join('\n')
    expect(parseTerminalPermission(pane)).toMatchObject({
      title: `Trust folder for this session: ${folder}`,
      options: [
        { optionId: 'terminal:allow' },
        { optionId: 'terminal:trust-always' },
        { optionId: 'terminal:stop' },
      ],
    })
    expect(parseTerminalPermission(pane.replace('pgup/pgdn to scroll · ', ''))).toBeUndefined()
  })

  it.each([
    ['terminal:allow', 'composer'],
    ['terminal:trust-always', 'composer'],
    ['terminal:stop', 'composer'],
    [undefined, 'composer'],
    ['terminal:allow', 'owned desktop install'],
    ['terminal:allow', 'external desktop install'],
    ['terminal:allow', 'unknown owned overlay'],
  ] as const)('handles the first message waiting for folder trust with decision %s and %s', async (optionId, nextView) => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-folder-trust-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    client.models = [configurableModel()]
    const sessionId = client.session.sessionId
    const content = 'Synthetic folder trust check'
    const composer = readyComposer()
    const desktopInstall = [
      '╭───────────────────────────────────────────────╮',
      'THE GITHUB COPILOT APP',
      'Now generally available!',
      'Install it now?',
      '❯ Yes, install      No, thanks',
      '←/→ to choose · Enter to select · Y / N',
      '╰───────────────────────────────────────────────╯',
    ].join('\n')
    const unknownOverlay = 'Settings\n❯ allowedUrls\n↑/↓ navigate · enter edit · esc close'
    let pane = clippedFolderTrustPane.replace('/home/user/tmp-trust-858-project', directory)
    const send = vi.fn(async () => {
      expect(pane).toBe(composer)
      return true
    })
    const owned = nextView === 'owned desktop install' || nextView === 'unknown owned overlay'
    const resolveStartupPrompt = vi.fn(async () => {
      expect(pane).toBe(desktopInstall)
      pane = composer
      return true
    })
    const terminal = {
      has: async () => true,
      send,
      sendWhenIdle: send,
      cancel: async () => true,
      capture: async () => pane,
      pendingPermission: async () => parseTerminalPermission(pane),
      ownsStartupPrompt: () => owned && pane !== composer,
      canHandleStartupPrompt: async (_id: string, captured: string) => owned && captured === desktopInstall,
      resolveStartupPrompt,
      replyPermission: async () => {
        pane = nextView === 'composer' ? composer
          : nextView === 'unknown owned overlay' ? unknownOverlay : desktopInstall
        await service.refreshTranscripts()
        return true
      },
    }
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [{ id: sessionId, cwd: directory, title: 'New terminal session', updatedAt: new Date().toISOString() }],
      async () => undefined,
      async () => [],
      async () => undefined,
      terminal,
    )
    await service.start()
    try {
      const waiting = await service.sendMessage(sessionId, content)
      expect(waiting).toMatchObject({ status: 'waiting', queuedPrompts: [{ content }] })
      const permission = waiting.pendingPermission
      expect(permission?.options.map((option) => option.optionId))
        .toEqual(['terminal:allow', 'terminal:trust-always', 'terminal:stop'])
      expect(send).not.toHaveBeenCalled()

      if (optionId === undefined) {
        // A redraw can remove the card, but doesn't establish that trust was granted.
        pane = readyComposer()
        await service.refreshTranscripts()
        await service.store.updateStatus(sessionId, 'idle')
        expect(service.getSession(sessionId)?.pendingPermission).toBeUndefined()
        expect(service.getSession(sessionId)?.queueState).toMatchObject({
          state: 'waiting',
          promptId: waiting.queuedPrompts![0].id,
          message: expect.stringContaining('Folder trust'),
        })
        await expect(service.dispatchQueuedPrompt(sessionId, waiting.queuedPrompts![0].id, content))
          .rejects.toMatchObject({ statusCode: 409 })
        expect(service.getSession(sessionId)?.queuedPrompts).toMatchObject([{ content }])
        expect(send).not.toHaveBeenCalled()
        return
      }
      const answered = await service.replyPermission(sessionId, permission!.requestId, optionId)
      expect(answered.pendingPermission).toBeUndefined()
      if (nextView === 'external desktop install' || nextView === 'unknown owned overlay') {
        await vi.waitFor(() => {
          expect(service.getSession(sessionId)?.queueState?.message).toContain('full-screen view')
        })
        expect(service.getSession(sessionId)?.queuedPrompts).toMatchObject([{ content }])
        expect(resolveStartupPrompt).not.toHaveBeenCalled()
        expect(send).not.toHaveBeenCalled()
        return
      }
      if (optionId !== 'terminal:stop') {
        await vi.waitFor(() => {
          expect(send).toHaveBeenCalledWith(sessionId, content, queueDeliveryOptions)
          expect(service.getSession(sessionId)?.queuedPrompts).toEqual([])
        })
      } else {
        expect(answered.queuedPrompts).toEqual([])
      }
      await service.refreshTranscripts()
      expect(send).toHaveBeenCalledTimes(optionId === 'terminal:stop' ? 0 : 1)
      expect(resolveStartupPrompt).toHaveBeenCalledTimes(nextView === 'owned desktop install' ? 1 : 0)
    } finally {
      await service.stop()
    }
  })

  it.each(['external', 'owned-message', 'owned-command'] as const)('requires explicit session-use consent for %s admission', async (mode) => {
    const directory = await mkdtemp(
      path.join(tmpdir(), 'agent-service-resume-prompt-'),
    )
    directories.push(directory)
    const client = new FakeCopilotClient()
    client.models = [configurableModel()]
    const pane = [
      ' ╭────────────────────────────────────────────────────────────╮',
      ' Session in use',
      ' This session appears to be in use by another CLI or application.',
      ' ❯ 1. Resume anyway',
      '   2. Go back (Esc)',
      ' ↑/↓ to navigate · enter to select · esc to cancel',
      ' ╰────────────────────────────────────────────────────────────╯',
    ].join('\n')
    let currentPane = pane
    const terminal = {
      has: vi.fn(async () => true),
      send: vi.fn(async () => true),
      cancel: vi.fn(async () => true),
      capture: vi.fn(async () => currentPane),
      ownsStartupPrompt: vi.fn(() => mode !== 'external'),
      canHandleStartupPrompt: vi.fn(async () => mode !== 'external'),
      resolveStartupPrompt: vi.fn(async () => {
        currentPane = '╻▄▄▄▄\n┃\n╹▀▀▀▀'
        return true
      }),
    }
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [
        {
          id: client.session.sessionId,
          cwd: directory,
          title: 'External session',
          updatedAt: new Date().toISOString(),
        },
      ],
      async () => undefined,
      async () => [],
      async () => 'events-1',
      terminal,
    )
    await service.start()

    try {
      await expect(mode === 'owned-command'
        ? service.executeCommand(client.session.sessionId, '/usage')
        : service.sendMessage(client.session.sessionId, 'Continue the work'),
      ).rejects.toMatchObject({
        statusCode: 409, message: expect.stringContaining('permission card'),
      })
      expect(terminal.resolveStartupPrompt).not.toHaveBeenCalled()
      expect(terminal.send).not.toHaveBeenCalled()
    } finally {
      await service.stop()
    }
  })

  it('does not send into a desktop-app promotion', async () => {
    const directory = await mkdtemp(
      path.join(tmpdir(), 'agent-service-promotion-prompt-'),
    )
    directories.push(directory)
    const client = new FakeCopilotClient()
    client.models = [configurableModel()]
    const pane = [
      ' ╭───────────────────────────────────────────────╮',
      ' THE GITHUB COPILOT APP',
      ' Now generally available!',
      ' Install it now?',
      ' ❯ Yes, install      No, thanks',
      ' ←/→ to choose · Enter to select · Y / N',
      ' ╰───────────────────────────────────────────────╯',
    ].join('\n')
    const terminal = {
      has: vi.fn(async () => true),
      send: vi.fn(async () => true),
      cancel: vi.fn(async () => true),
      capture: vi.fn(async () => pane),
    }
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [
        {
          id: client.session.sessionId,
          cwd: directory,
          title: 'External session',
          updatedAt: new Date().toISOString(),
        },
      ],
      async () => undefined,
      async () => [],
      async () => 'events-1',
      terminal,
    )
    await service.start()

    await expect(
      service.sendMessage(client.session.sessionId, 'Continue the work'),
    ).rejects.toMatchObject({ statusCode: 409 })
    expect(terminal.send).not.toHaveBeenCalled()
    await service.stop()
  })

  it('lets an owned startup prompt reach the terminal controller', async () => {
    const directory = await mkdtemp(
      path.join(tmpdir(), 'agent-service-owned-startup-'),
    )
    directories.push(directory)
    const client = new FakeCopilotClient()
    client.models = [configurableModel()]
    const pane = [
      ' ╭───────────────────────────────────────────────╮',
      ' THE GITHUB COPILOT APP',
      ' Now generally available!',
      ' Install it now?',
      ' ❯ Yes, install      No, thanks',
      ' ←/→ to choose · Enter to select · Y / N',
      ' ╰───────────────────────────────────────────────╯',
    ].join('\n')
    let currentPane = pane
    const terminal = {
      has: vi.fn(async () => true),
      send: vi.fn(async () => true),
      cancel: vi.fn(async () => true),
      capture: vi.fn(async () => currentPane),
      canHandleStartupPrompt: vi.fn(async () => true),
      resolveStartupPrompt: vi.fn(async () => {
        currentPane = '╻▄▄▄▄\n┃\n╹▀▀▀▀'
        return true
      }),
    }
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [
        {
          id: client.session.sessionId,
          cwd: directory,
          title: 'Owned startup',
          updatedAt: new Date().toISOString(),
        },
      ],
      async () => undefined,
      async () => [],
      async () => 'events-1',
      terminal,
    )
    await service.start()
    await service.store.update(client.session.sessionId, (session) => {
      session.status = 'running'
    })

    await service.sendMessage(
      client.session.sessionId,
      'Continue the work',
      true,
    )

    expect(terminal.canHandleStartupPrompt).toHaveBeenCalledWith(
      client.session.sessionId,
      pane,
    )
    expect(terminal.resolveStartupPrompt).toHaveBeenCalledWith(
      client.session.sessionId,
    )
    expect(terminal.send).toHaveBeenCalledWith(
      client.session.sessionId,
      'Continue the work',
      false,
      { confirm: expect.any(Function) },
    )
    expect(
      service.store.get(client.session.sessionId)?.queuedPrompts ?? [],
    ).toEqual([])
    await service.stop()
  })

  it('explains a refused startup from the screen it ended on', async () => {
    const directory = await mkdtemp(
      path.join(tmpdir(), 'agent-service-startup-in-use-'),
    )
    directories.push(directory)
    const client = new FakeCopilotClient()
    client.models = [configurableModel()]
    // A relaunched Copilot draws nothing until it starts, and only then can it
    // find the session in use.
    let currentPane = ''
    const terminal = {
      has: vi.fn(async () => true),
      send: vi.fn(async () => true),
      cancel: vi.fn(async () => true),
      capture: vi.fn(async () => currentPane),
      ownsStartupPrompt: vi.fn(() => true),
      resolveStartupPrompt: vi.fn(async () => {
        currentPane = [
          'Session in use',
          'This session appears to be in use by another CLI or application.',
          '❯ 1. Resume anyway',
          '  2. Go back (Esc)',
          '↑/↓ to navigate · enter to select · esc to cancel',
        ].join('\n')
        return false
      }),
    }
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [
        {
          id: client.session.sessionId,
          cwd: directory,
          title: 'Restarted session',
          updatedAt: new Date().toISOString(),
        },
      ],
      async () => undefined,
      async () => [],
      async () => 'events-1',
      terminal,
    )
    await service.start()
    try {
      await expect(
        service.sendMessage(client.session.sessionId, 'Continue the work'),
      ).rejects.toMatchObject({
        statusCode: 409,
        message: expect.stringContaining('Choose Resume anyway or Go back'),
      })
      expect(terminal.resolveStartupPrompt).toHaveBeenCalledTimes(1)
      expect(terminal.send).not.toHaveBeenCalled()
    } finally {
      await service.stop()
    }
  })

  async function startupFifoFixture(startup = true) {
    const directory = await mkdtemp(
      path.join(tmpdir(), 'agent-service-startup-fifo-'),
    )
    directories.push(directory)
    const client = new FakeCopilotClient()
    client.models = [configurableModel()]
    const startupPane = [
      ' ╭───────────────────────────────────────────────╮',
      ' THE GITHUB COPILOT APP',
      ' Now generally available!',
      ' Install it now?',
      ' ❯ Yes, install      No, thanks',
      ' ←/→ to choose · Enter to select · Y / N',
      ' ╰───────────────────────────────────────────────╯',
    ].join('\n')
    let currentPane = startup ? startupPane : '╻▄▄▄▄\n┃\n╹▀▀▀▀'
    const terminal = {
      has: vi.fn(async () => true),
      send: vi.fn(async () => true),
      cancel: vi.fn(async () => true),
      capture: vi.fn(async () => currentPane),
      inputReady: vi.fn(async () => true),
      canHandleStartupPrompt: vi.fn(async () => true),
      resolveStartupPrompt: vi.fn(async () => {
        currentPane = '╻▄▄▄▄\n┃\n╹▀▀▀▀'
        return true
      }),
    }
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [
        {
          id: client.session.sessionId,
          cwd: directory,
          title: 'Owned startup FIFO',
          updatedAt: new Date().toISOString(),
        },
      ],
      async () => undefined,
      async () => [],
      async () => 'events-1',
      terminal,
    )
    await service.start()
    const sessionId = client.session.sessionId
    const olderPrompt = {
      id: randomUUID(),
      content: 'Older queued prompt',
      createdAt: new Date().toISOString(),
    }
    await service.store.update(sessionId, (session) => {
      session.status = 'running'
    })
    return {
      service,
      terminal,
      sessionId,
      olderPrompt,
      enqueueOlder: () => service.store.enqueuePrompt(sessionId, olderPrompt),
      persisted: async () => JSON.parse(
        await readFile(path.join(directory, 'state', 'state.json'), 'utf8'),
      ).sessions[sessionId],
    }
  }

  it.each([
    { enqueue: true, arrival: 'before', startup: true },
    { enqueue: false, arrival: 'before', startup: true },
    { enqueue: false, arrival: 'owner-detection', startup: true },
    { enqueue: false, arrival: 'startup-resolution', startup: true },
    { enqueue: false, arrival: 'input-readiness', startup: true },
    { enqueue: false, arrival: 'before', startup: false },
    { enqueue: false, arrival: 'owner-detection', startup: false },
    { enqueue: false, arrival: 'empty', startup: true },
    { enqueue: false, arrival: 'empty', startup: false },
    { enqueue: true, arrival: 'startup-resolution', startup: true },
  ])('keeps persisted terminal prompts ahead of a startup send (enqueue=$enqueue, arrival=$arrival, startup=$startup)', async ({ enqueue, arrival, startup }) => {
    const context = await startupFifoFixture(startup)
    const { service, terminal, sessionId, enqueueOlder, persisted } = context
    try {
      if (arrival === 'before') {
        await enqueueOlder()
      } else if (arrival === 'owner-detection') {
        terminal.has.mockImplementationOnce(async () => {
          await enqueueOlder()
          return true
        })
      } else if (arrival === 'startup-resolution') {
        const resolve = terminal.resolveStartupPrompt.getMockImplementation()!
        terminal.resolveStartupPrompt.mockImplementationOnce(async () => {
          await enqueueOlder()
          return resolve()
        })
      } else if (arrival === 'input-readiness') {
        terminal.inputReady.mockImplementationOnce(async () => {
          await enqueueOlder()
          return true
        })
      }
      const send = service.sendMessage(sessionId, 'New startup prompt', enqueue)
      if (arrival !== 'empty' && !enqueue) {
        await expect(send).rejects.toMatchObject({
          statusCode: 409,
          message: expect.stringContaining('queue'),
        })
        expect(terminal.send).not.toHaveBeenCalled()
        expect((await persisted()).queuedPrompts).toEqual([context.olderPrompt])
      } else {
        await send
        expect(terminal.send).toHaveBeenCalledExactlyOnceWith(
          sessionId,
          arrival === 'empty' ? 'New startup prompt' : 'Older queued prompt',
          false,
          { confirm: expect.any(Function) },
        )
        expect(((await persisted()).queuedPrompts ?? []).map((prompt: { content: string }) => prompt.content))
          .toEqual(arrival === 'empty' ? [] : ['New startup prompt'])
      }
      expect(terminal.resolveStartupPrompt).toHaveBeenCalledTimes(startup ? 1 : 0)
    } finally {
      await service.stop()
    }
  })

  it.each([
    { startup: true, enqueue: false, recovery: 'acknowledged' },
    { startup: false, enqueue: false, recovery: 'acknowledged' },
    { startup: true, enqueue: true, recovery: 'acknowledged' },
    { startup: false, enqueue: true, recovery: 'acknowledged' },
    { startup: true, enqueue: false, recovery: 'unacknowledged' },
    { startup: true, enqueue: false, recovery: 'replaced-during-detection' },
  ])('preserves an earlier native recovery ahead of remaining FIFO (startup=$startup, enqueue=$enqueue, recovery=$recovery)', async ({ startup, enqueue, recovery }) => {
    const { service, terminal, sessionId, olderPrompt, enqueueOlder, persisted } = await startupFifoFixture(startup)
    const token = '2026-09-04T00:00:00.000Z'
    const submitted = 'Earlier failed prompt'
    try {
      await enqueueOlder()
      await service.store.update(sessionId, (session) => {
        session.failedPrompt = { content: submitted, failedAt: token, uncertain: true }
      })
      if (recovery === 'replaced-during-detection') {
        terminal.has.mockImplementationOnce(async () => {
          await service.store.update(sessionId, (session) => {
            session.failedPrompt = {
              content: 'A newer failure', failedAt: 'newer-failure', uncertain: true,
            }
          })
          return true
        })
      }
      const send = service.sendMessage(
        sessionId, submitted, enqueue, recovery === 'unacknowledged' ? undefined : token,
      )
      if (recovery !== 'acknowledged') {
        await expect(send).rejects.toMatchObject({ statusCode: 409 })
        expect(terminal.send).not.toHaveBeenCalled()
        expect((await persisted()).queuedPrompts).toEqual([olderPrompt])
        expect((await persisted()).failedPrompt.failedAt)
          .toBe(recovery === 'unacknowledged' ? token : 'newer-failure')
      } else {
        await send
        expect((await persisted()).failedPrompt).toBeUndefined()
        if (!enqueue) {
          // The fixture's pane is an idle composer throughout, so there is
          // never a running turn to steer past however the stored status
          // reads.
          expect(terminal.send).toHaveBeenCalledExactlyOnceWith(
            sessionId,
            submitted,
            false,
            { confirm: expect.any(Function) },
          )
          expect((await persisted()).queuedPrompts).toEqual([olderPrompt])
        } else {
          const queued = (await persisted()).queuedPrompts.map((prompt: { content: string }) => prompt.content)
          if (startup) {
            expect(terminal.send).toHaveBeenCalledExactlyOnceWith(sessionId, olderPrompt.content, false, { confirm: expect.any(Function) })
            expect(queued).toEqual([submitted])
          } else {
            expect(terminal.send).not.toHaveBeenCalled()
            expect(queued).toEqual([olderPrompt.content, submitted])
          }
        }
      }
    } finally {
      await service.stop()
    }
  })

  it('resolves owned startup before queueing a terminal command', async () => {
    const directory = await mkdtemp(
      path.join(tmpdir(), 'agent-service-startup-command-'),
    )
    directories.push(directory)
    const client = new FakeCopilotClient()
    client.models = [configurableModel()]
    let currentPane = [
      ' ╭───────────────────────────────────────────────╮',
      ' THE GITHUB COPILOT APP',
      ' Now generally available!',
      ' Install it now?',
      ' ❯ Yes, install      No, thanks',
      ' ←/→ to choose · Enter to select · Y / N',
      ' ╰───────────────────────────────────────────────╯',
    ].join('\n')
    const terminal = {
      ownsStartupPrompt: vi.fn(() => true),
      has: vi.fn(async () => true),
      send: vi.fn(async () => {
        currentPane = [
          ' ● Usage this month: 42 requests',
          '╻▄▄▄▄',
          '┃',
          '╹▀▀▀▀',
        ].join('\n')
        return true
      }),
      cancel: vi.fn(async () => true),
      capture: vi.fn(async () => currentPane),
      canHandleStartupPrompt: vi.fn(async () => true),
      resolveStartupPrompt: vi.fn(async () => {
        currentPane = '╻▄▄▄▄\n┃\n╹▀▀▀▀'
        return true
      }),
    }
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [
        {
          id: client.session.sessionId,
          cwd: directory,
          title: 'Owned startup command',
          updatedAt: new Date().toISOString(),
        },
      ],
      async () => undefined,
      async () => [],
      async () => undefined,
      terminal,
    )
    await service.start()
    await service.store.update(client.session.sessionId, (session) => {
      session.status = 'running'
    })

    await service.executeCommand(client.session.sessionId, '/usage', true)

    expect(terminal.resolveStartupPrompt).toHaveBeenCalledWith(
      client.session.sessionId,
    )
    expect(terminal.send).toHaveBeenCalledWith(
      client.session.sessionId,
      '/usage',
      false,
      { allowDuringAgentExecution: true, confirm: expect.any(Function) },
    )
    await service.stop()
  })

  it('reconciles stale running state after a startup blocker closes', async () => {
    const directory = await mkdtemp(
      path.join(tmpdir(), 'agent-service-startup-idle-'),
    )
    directories.push(directory)
    const client = new FakeCopilotClient()
    client.models = [configurableModel()]
    const terminal = {
      ownsStartupPrompt: vi.fn(() => true),
      has: vi.fn(async () => true),
      send: vi.fn(async () => true),
      cancel: vi.fn(async () => true),
      capture: vi.fn(async () => '╻▄▄▄▄\n┃\n╹▀▀▀▀'),
      inputReady: vi.fn(async () => true),
      resolveStartupPrompt: vi.fn(async () => true),
    }
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [
        {
          id: client.session.sessionId,
          cwd: directory,
          title: 'Startup blocker closed',
          updatedAt: new Date().toISOString(),
        },
      ],
      async () => undefined,
      async () => [],
      async () => 'events-1',
      terminal,
    )
    await service.start()
    await service.store.update(client.session.sessionId, (session) => {
      session.status = 'running'
    })

    await service.sendMessage(
      client.session.sessionId,
      'Send after blocker',
      true,
    )

    expect(terminal.send).toHaveBeenCalledWith(
      client.session.sessionId,
      'Send after blocker',
      false,
      { confirm: expect.any(Function) },
    )
    expect(
      service.store.get(client.session.sessionId)?.queuedPrompts ?? [],
    ).toEqual([])
    await service.stop()
  })

  it('holds a Queue that overlaps startup resolution in the hub queue', async () => {
    const directory = await mkdtemp(
      path.join(tmpdir(), 'agent-service-startup-overlap-'),
    )
    directories.push(directory)
    const client = new FakeCopilotClient()
    client.models = [configurableModel()]
    let currentPane = [
      ' ╭───────────────────────────────────────────────╮',
      ' THE GITHUB COPILOT APP',
      ' Now generally available!',
      ' Install it now?',
      ' ❯ Yes, install      No, thanks',
      ' ←/→ to choose · Enter to select · Y / N',
      ' ╰───────────────────────────────────────────────╯',
    ].join('\n')
    const gates: Array<() => void> = []
    const terminal = {
      has: vi.fn(async () => true),
      send: vi.fn(
        async (_sessionId: string, _content: string, _enqueue: boolean) =>
          new Promise<boolean>((resolve) => {
            gates.push(() => resolve(true))
          }),
      ),
      cancel: vi.fn(async () => true),
      capture: vi.fn(async () => currentPane),
      canHandleStartupPrompt: vi.fn(async () => true),
      resolveStartupPrompt: vi.fn(async () => {
        currentPane = '╻▄▄▄▄\n┃\n╹▀▀▀▀'
        return true
      }),
    }
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [
        {
          id: client.session.sessionId,
          cwd: directory,
          title: 'Owned startup overlap',
          updatedAt: new Date().toISOString(),
        },
      ],
      async () => undefined,
      async () => [],
      async () => undefined,
      terminal,
    )
    await service.start()

    const first = service.sendMessage(
      client.session.sessionId,
      'First startup prompt',
      true,
    )
    await vi.waitFor(() => expect(gates).toHaveLength(1))
    const second = service.sendMessage(
      client.session.sessionId,
      'Second startup prompt',
      true,
    )
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(gates).toHaveLength(1)
    gates[0]()
    await first
    await second

    expect(terminal.send).toHaveBeenCalledExactlyOnceWith(
      client.session.sessionId,
      'First startup prompt',
      false,
      { confirm: expect.any(Function) },
    )
    expect(service.getSession(client.session.sessionId)?.queuedPrompts?.map((queued) => queued.content))
      .toEqual(['Second startup prompt'])
    await service.stop()
  })
  it.each(['transcript', 'composer'])(
    'sends a prompt when keyboard hints are only quoted in the %s',
    async (location) => {
      const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-hints-'))
      directories.push(directory)
      const client = new FakeCopilotClient()
      client.models = [configurableModel()]
      const hints = 'enter select · esc cancel'
      const pane = [
        location === 'transcript' ? `The picker says ${hints}` : 'Ready',
        '╻▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄',
        location === 'composer' ? `┃ Explain ${hints}` : '┃',
        '╹▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀',
        ' ← open sidebar · / commands · tab next tab',
      ].join('\n')
      const terminal = {
        has: vi.fn(async () => true),
        send: vi.fn(async () => true),
        cancel: vi.fn(async () => true),
        capture: vi.fn(async () => pane),
      }
      const service = new AgentService(
        new SessionStore(path.join(directory, 'state')),
        client,
        async () => [{
          id: client.session.sessionId,
          cwd: directory,
          title: 'External session',
          updatedAt: new Date().toISOString(),
        }],
        async () => undefined,
        async () => [],
        async () => 'events-1',
        terminal,
      )
      await service.start()
      try {
        await service.sendMessage(client.session.sessionId, 'Continue reviewing')
        expect(terminal.send).toHaveBeenCalledWith(
          client.session.sessionId, 'Continue reviewing', false, { confirm: expect.any(Function) },
        )
      } finally {
        await service.stop()
      }
    },
  )

  it('says so when a terminal slash command opens a full-screen view', async () => {
    const directory = await mkdtemp(
      path.join(tmpdir(), 'agent-service-slash-overlay-'),
    )
    directories.push(directory)
    const client = new FakeCopilotClient()
    client.models = [configurableModel()]
    let pane = ' \u25cf Tip: /plugin'
    const terminal = {
      has: vi.fn(async () => true),
      send: vi.fn(async () => {
        pane = [
          ' Settings',
          ' \u276f allowedUrls        (default)',
          ' / search \u00b7 \u2191/\u2193 navigate \u00b7 tab switch scope \u00b7 enter edit',
          ' esc close',
        ].join('\n')
        return true
      }),
      cancel: vi.fn(async () => true),
      capture: vi.fn(async () => pane),
    }
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [
        {
          id: client.session.sessionId,
          cwd: directory,
          title: 'External session',
          updatedAt: new Date().toISOString(),
        },
      ],
      async () => undefined,
      async () => [],
      async () => undefined,
      terminal,
    )
    await service.start()

    const result = await service.executeCommand(
      client.session.sessionId,
      '/config',
    )

    // Dumping a redrawing TUI into the transcript would be noise, so the
    // conversation says where it went instead.
    expect(result.messages.at(-1)?.content).toContain(
      'Opened an interactive view in the terminal',
    )
    await service.stop()
  })

  // Queued behind active work, a command used to be drained as an ordinary
  // prompt and never reported the output it printed.
  it('reports what a queued slash command printed once it is drained', async () => {
    const directory = await mkdtemp(
      path.join(tmpdir(), 'agent-service-slash-queue-'),
    )
    directories.push(directory)
    const client = new FakeCopilotClient()
    client.models = [configurableModel()]
    const composer = [
      '\u257b\u2584\u2584\u2584\u2584',
      '\u2503',
      '\u2579\u2580\u2580\u2580\u2580',
      ' \u2190 open sidebar \u00b7 / commands \u00b7 ? help',
    ].join('\n')
    let pane = [' \u25cf Tip: /plugin', composer].join('\n')
    const terminal = {
      has: vi.fn(async () => true),
      send: vi.fn(async () => {
        pane = [
          ' \u25cf Tip: /plugin',
          ' \u25cf Usage this month: 42 requests',
          composer,
        ].join('\n')
        return true
      }),
      cancel: vi.fn(async () => true),
      capture: vi.fn(async () => pane),
    }
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [
        {
          id: client.session.sessionId,
          cwd: directory,
          title: 'External session',
          updatedAt: new Date().toISOString(),
        },
      ],
      async () => undefined,
      async () => [],
      // A version is required before the queue path is taken at all.
      async () => 'events-1',
      terminal,
    )
    await service.start()

    await service.executeCommand(client.session.sessionId, '/usage', true)

    // Draining it as an ordinary prompt would mark a turn dispatched and add
    // no notice at all.
    const notice = service.store.get(client.session.sessionId)?.messages.at(-1)
    expect(notice?.role).toBe('notice')
    expect(notice?.content).toContain('Usage this month: 42 requests')
    await service.stop()
  })

  // A command can start a turn, and the pane then fills with the agent's
  // writing rather than an answer to the command.
  it('keeps draining queued commands after one of them answers', async () => {
    const directory = await mkdtemp(
      path.join(tmpdir(), 'agent-service-slash-drain-'),
    )
    directories.push(directory)
    const stateDirectory = path.join(directory, 'state')
    const client = new FakeCopilotClient()
    client.models = [configurableModel()]
    const composer = [
      '\u257b\u2584\u2584\u2584\u2584',
      '\u2503',
      '\u2579\u2580\u2580\u2580\u2580',
      ' \u2190 open sidebar \u00b7 / commands \u00b7 ? help',
    ].join('\n')
    const seed = new SessionStore(stateDirectory)
    await seed.initialize()
    await seed.create(
      {
        id: client.session.sessionId,
        cwd: directory,
        title: 'External session',
        updatedAt: '2026-07-25T01:00:00.000Z',
        status: 'idle',
        isOpen: true,
        queuedCount: 2,
        queuedPrompts: [
          {
            id: 'queued-usage',
            content: '/usage',
            command: true,
            createdAt: '2026-07-25T01:00:01.000Z',
          },
          {
            id: 'queued-cwd',
            content: '/cwd',
            command: true,
            createdAt: '2026-07-25T01:00:02.000Z',
          },
        ],
        messages: [],
      },
      { managedOpen: true },
    )
    const answered: string[] = []
    let pane = [' \u25cf Tip: /plugin', composer].join('\n')
    const terminal = {
      has: vi.fn(async () => true),
      send: vi.fn(async (_sessionId: string, content: string) => {
        answered.push(content)
        pane = [
          ' \u25cf Tip: /plugin',
          ` \u25cf answered ${content}`,
          composer,
        ].join('\n')
        return true
      }),
      cancel: vi.fn(async () => true),
      capture: vi.fn(async () => pane),
    }
    const service = new AgentService(
      new SessionStore(stateDirectory),
      client,
      async () => [
        {
          id: client.session.sessionId,
          cwd: directory,
          title: 'External session',
          updatedAt: new Date().toISOString(),
        },
      ],
      async () => undefined,
      async () => [],
      async () => 'events-1',
      terminal,
    )
    await service.start()

    await service.executeCommand(client.session.sessionId, '/model', true)

    // A command answers in the pane and adds no completion event, so nothing
    // else would drain the entries behind it.
    expect(answered).toEqual(['/usage', '/cwd', '/model'])
    expect(
      service.store.get(client.session.sessionId)?.queuedCount ?? 0,
    ).toBe(0)
    await service.stop()
  })

  it('marks the session busy when a queued command starts a turn', async () => {
    const directory = await mkdtemp(
      path.join(tmpdir(), 'agent-service-slash-turn-'),
    )
    directories.push(directory)
    const stateDirectory = path.join(directory, 'state')
    const client = new FakeCopilotClient()
    client.models = [configurableModel()]
    const composer = [
      '\u257b\u2584\u2584\u2584\u2584',
      '\u2503',
      '\u2579\u2580\u2580\u2580\u2580',
      ' \u2190 open sidebar \u00b7 / commands \u00b7 ? help',
    ].join('\n')
    const seed = new SessionStore(stateDirectory)
    await seed.initialize()
    await seed.create(
      {
        id: client.session.sessionId,
        cwd: directory,
        title: 'External session',
        updatedAt: '2026-07-25T01:00:00.000Z',
        status: 'idle',
        isOpen: true,
        queuedCount: 2,
        queuedPrompts: [
          {
            id: 'queued-init',
            content: '/init',
            command: true,
            createdAt: '2026-07-25T01:00:01.000Z',
          },
          {
            id: 'queued-cwd',
            content: '/cwd',
            command: true,
            createdAt: '2026-07-25T01:00:02.000Z',
          },
        ],
        messages: [],
      },
      { managedOpen: true },
    )
    const answered: string[] = []
    let pane = [' \u25cf Tip: /plugin', composer].join('\n')
    const terminal = {
      has: vi.fn(async () => true),
      send: vi.fn(async (_sessionId: string, content: string) => {
        answered.push(content)
        // /init answers by starting a turn rather than printing.
        pane = [
          ' \u25cf Working on it',
          composer,
          ' esc interrupt \u00b7 ctrl+c quit',
        ].join('\n')
        return true
      }),
      cancel: vi.fn(async () => true),
      capture: vi.fn(async () => pane),
    }
    const service = new AgentService(
      new SessionStore(stateDirectory),
      client,
      async () => [
        {
          id: client.session.sessionId,
          cwd: directory,
          title: 'External session',
          updatedAt: new Date().toISOString(),
        },
      ],
      async () => undefined,
      async () => [],
      async () => 'events-1',
      terminal,
    )
    await service.start()

    await service.executeCommand(client.session.sessionId, '/model', true)

    // The turn owns the terminal, so the entries behind it wait rather than
    // being typed into the running agent.
    expect(answered).toEqual(['/init'])
    const stored = service.store.get(client.session.sessionId)
    expect(stored?.status).toBe('running')
    expect(stored?.queuedCount ?? 0).toBe(2)
    await service.stop()
  })

  it('stops draining when a queued command opens a full-screen view', async () => {
    const directory = await mkdtemp(
      path.join(tmpdir(), 'agent-service-slash-overlay-'),
    )
    directories.push(directory)
    const stateDirectory = path.join(directory, 'state')
    const client = new FakeCopilotClient()
    client.models = [configurableModel()]
    const composer = [
      '\u257b\u2584\u2584\u2584\u2584',
      '\u2503',
      '\u2579\u2580\u2580\u2580\u2580',
      ' \u2190 open sidebar \u00b7 / commands \u00b7 ? help',
    ].join('\n')
    const seed = new SessionStore(stateDirectory)
    await seed.initialize()
    await seed.create(
      {
        id: client.session.sessionId,
        cwd: directory,
        title: 'External session',
        updatedAt: '2026-07-25T01:00:00.000Z',
        status: 'idle',
        isOpen: true,
        queuedCount: 2,
        queuedPrompts: [
          {
            id: 'queued-model',
            content: '/model',
            command: true,
            createdAt: '2026-07-25T01:00:01.000Z',
          },
          {
            id: 'queued-cwd',
            content: '/cwd',
            command: true,
            createdAt: '2026-07-25T01:00:02.000Z',
          },
        ],
        messages: [],
      },
      { managedOpen: true },
    )
    const answered: string[] = []
    let pane = [' \u25cf Tip: /plugin', composer].join('\n')
    const terminal = {
      has: vi.fn(async () => true),
      send: vi.fn(async (_sessionId: string, content: string) => {
        answered.push(content)
        // /model opens the picker, which repaints over the composer and takes
        // the keyboard for its own search box.
        pane = [
          ' Select a model',
          ' > alternate-provider-model',
          '   fixture-model',
          ' esc close \u00b7 enter select',
        ].join('\n')
        return true
      }),
      cancel: vi.fn(async () => true),
      capture: vi.fn(async () => pane),
    }
    const service = new AgentService(
      new SessionStore(stateDirectory),
      client,
      async () => [
        {
          id: client.session.sessionId,
          cwd: directory,
          title: 'External session',
          updatedAt: new Date().toISOString(),
        },
      ],
      async () => undefined,
      async () => [],
      async () => 'events-1',
      terminal,
    )
    await service.start()

    await service.executeCommand(client.session.sessionId, '/usage', true)

    // The view owns the keyboard, so the entries behind it wait instead of
    // being typed into its search box.
    expect(answered).toEqual(['/model'])
    expect(
      service.store.get(client.session.sessionId)?.queuedCount ?? 0,
    ).toBe(2)
    await service.stop()
  })

  it('reports nothing when the command started a turn', async () => {
    const directory = await mkdtemp(
      path.join(tmpdir(), 'agent-service-slash-turn-'),
    )
    directories.push(directory)
    const client = new FakeCopilotClient()
    client.models = [configurableModel()]
    let pane = [
      ' \u25cf Tip: /plugin',
      '\u257b\u2584\u2584\u2584\u2584',
      '\u2503',
      '\u2579\u2580\u2580\u2580\u2580',
      ' \u2190 open sidebar \u00b7 / commands \u00b7 ? help',
    ].join('\n')
    const terminal = {
      has: vi.fn(async () => true),
      send: vi.fn(async () => {
        pane = [
          ' \u25cf Tip: /plugin',
          ' \u25cf Let me look at the repository first.',
          '\u257b\u2584\u2584\u2584\u2584',
          '\u2503',
          '\u2579\u2580\u2580\u2580\u2580',
          ' \u25c9 Working - autopilot \u00b7 2.3 KiB esc interrupt',
        ].join('\n')
        return true
      }),
      cancel: vi.fn(async () => true),
      capture: vi.fn(async () => pane),
    }
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [
        {
          id: client.session.sessionId,
          cwd: directory,
          title: 'External session',
          updatedAt: new Date().toISOString(),
        },
      ],
      async () => undefined,
      async () => [],
      async () => undefined,
      terminal,
    )
    await service.start()

    const result = await service.executeCommand(
      client.session.sessionId,
      '/plan',
    )

    expect(result.messages.at(-1)?.content).toBe('/plan')
    await service.stop()
  })

  it('marks a rediscovered terminal command prompt as uncertain after a store failure', async () => {
    const directory = await mkdtemp(
      path.join(tmpdir(), 'agent-service-command-fallback-'),
    )
    directories.push(directory)
    const client = new FakeCopilotClient()
    client.models = [configurableModel()]
    const terminal = {
      ownsStartupPrompt: vi.fn(() => true),
      has: vi.fn(async () => false),
      send: vi.fn(async (_sessionId: string, content: string) => {
        if (content === '/plan') {
          return false
        }
        return true
      }),
      cancel: vi.fn(async () => true),
      capture: vi.fn(async () => undefined),
    }
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [
        {
          id: client.session.sessionId,
          cwd: directory,
          title: 'Command fallback',
          updatedAt: new Date().toISOString(),
        },
      ],
      async () => undefined,
      async () => [],
      async () => undefined,
      terminal,
    )
    await service.start()
    await service.store.update(client.session.sessionId, (session) => {
      session.status = 'idle'
    })
    vi.spyOn(service.store, 'markTerminalPromptDispatched')
      .mockRejectedValueOnce(new Error('state write failed'))

    await expect(
      service.executeCommand(client.session.sessionId, '/plan'),
    ).rejects.toMatchObject({ uncertainDelivery: true })
    expect(terminal.send).toHaveBeenCalledWith(
      client.session.sessionId,
      'Create the requested plan',
      false,
    )
    await service.stop()
  })

  it('detects and answers terminal ask-user requests', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    client.nextSessionList = Promise.resolve([
      {
        sessionId: client.session.sessionId,
        startTime: new Date(),
        modifiedTime: new Date(),
        summary: 'External session',
        isRemote: false,
        context: { workingDirectory: directory },
      },
    ])
    const request = {
      requestId: 'terminal:question',
      question: 'Choose a color',
      choices: ['Red', 'Blue'],
      allowFreeform: true,
    }
    const terminal = {
      has: vi.fn(async () => true),
      send: vi.fn(async () => true),
      cancel: vi.fn(async () => true),
      pendingUserInput: vi.fn(
        async (): Promise<typeof request | undefined> => request,
      ),
      replyUserInput: vi.fn(async () => true),
    }
    let events = JSON.parse(`[
      {
        "type":"assistant.turn_end",
        "id":"completed-turn",
        "parentId":null,
        "timestamp":"2026-08-12T14:17:35.730Z",
        "data":{}
      }
    ]`) as SessionEvent[]
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [
        {
          id: client.session.sessionId,
          cwd: directory,
          title: 'Active Copilot session',
          updatedAt: new Date().toISOString(),
        },
      ],
      async () => undefined,
      async () => events,
      async () => `completed-events-${events.length}`,
      terminal,
    )

    await service.start()

    expect(
      service.store.get(client.session.sessionId)?.pendingUserInput,
    ).toEqual(request)
    expect(service.store.isManagedOpen(client.session.sessionId)).toBe(false)
    let finishPoll!: (value: typeof request) => void
    terminal.pendingUserInput.mockImplementationOnce(() => new Promise((resolve) => { finishPoll = resolve }))
    const poll = service['syncTerminalUserInput'](client.session.sessionId)
    await vi.waitFor(() => expect(finishPoll).toBeDefined())

    let finishReply!: (value: boolean) => void
    terminal.replyUserInput.mockImplementationOnce(() => new Promise((resolve) => { finishReply = resolve }))
    const replying = service.replyUserInput(
      client.session.sessionId,
      request.requestId,
      { answer: 'Blue', wasFreeform: false },
    )
    await vi.waitFor(() => expect(finishReply).toBeDefined())
    try {
      finishPoll({ ...request, requestId: 'terminal:canonically-reclassified' })
      await poll
      expect(service.store.get(client.session.sessionId)?.pendingUserInput?.requestId).toBe(request.requestId)
    } finally {
      finishReply(true)
      await replying
    }
    const updated = await replying
    expect(terminal.replyUserInput).toHaveBeenCalledWith(
      client.session.sessionId,
      request,
      'Blue',
      false,
    )
    expect(updated.pendingUserInput).toBeUndefined()
    expect(service.store.shouldRecoverTerminalSession(client.session.sessionId)).toBe(true)
    expect(updated).toMatchObject({
      status: 'running',
      activity: 'Continuing',
    })
    terminal.pendingUserInput.mockResolvedValue(undefined)
    events = [
      ...events,
      {
        type: 'assistant.turn_end',
        id: 'fresh-completed-turn',
        parentId: null,
        timestamp: new Date(Date.now() + 1_000).toISOString(),
        data: {},
      },
    ] as SessionEvent[]
    const checksAfterReply = terminal.pendingUserInput.mock.calls.length
    await new Promise((resolve) => setTimeout(resolve, 2_100))
    await service.refreshTranscripts()
    expect(
      service.store.get(client.session.sessionId)?.pendingUserInput,
    ).toBeUndefined()
    expect(terminal.pendingUserInput.mock.calls.length).toBe(
      checksAfterReply + 1,
    )
    expect(service.store.get(client.session.sessionId)).toMatchObject({
      status: 'idle',
      activity: undefined,
    })
    await service.stop()
  })

  it('detects structured terminal ask-user requests from the event log', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    client.nextSessionList = Promise.resolve([
      {
        sessionId: client.session.sessionId,
        startTime: new Date(),
        modifiedTime: new Date(),
        summary: 'Create Staging Service Configuration',
        isRemote: false,
        context: { workingDirectory: directory },
      },
    ])
    const terminal = {
      has: vi.fn(async () => true),
      send: vi.fn(async () => true),
      cancel: vi.fn(async () => true),
      pendingPermission: vi.fn(async () => undefined),
      pendingUserInput: vi.fn(async () => undefined),
      replyUserInput: vi.fn(async () => true),
    }
    const events = JSON.parse(`[
      {
        "type":"tool.execution_start",
        "id":"ask-start",
        "parentId":null,
        "timestamp":"2026-08-31T05:51:08.895Z",
        "data":{
          "toolCallId":"ask-call",
          "toolName":"ask_user",
          "toolTitle":"Asking user",
          "arguments":{
            "message":"The service release is published and the replacement payload is prepared, but I have not submitted the deployment batch.",
            "requestedSchema":{
              "properties":{
                "deleteTemporaryBootstrap":{
                  "type":"boolean",
                  "title":"Delete temporary service bootstrap",
                  "default":true
                },
                "confirmReplacement":{
                  "type":"boolean",
                  "title":"Authorize the staging service replacement",
                  "default":false
                }
              }
            }
          }
        }
      }
    ]`) as SessionEvent[]
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [
        {
          id: client.session.sessionId,
          cwd: directory,
          title: 'Create Staging Service Configuration',
          updatedAt: new Date().toISOString(),
        },
      ],
      async () => undefined,
      async () => events,
      async () => 'structured-ask-events-v1',
      terminal,
    )

    await service.start()

    expect(service.store.get(client.session.sessionId)).toMatchObject({
      status: 'waiting',
      pendingUserInput: {
        requestId: 'persisted-user-input:ask-call',
        question:
          'The service release is published and the replacement payload is prepared, but I have not submitted the deployment batch.',
        form: {
          fields: [
            {
              name: 'deleteTemporaryBootstrap',
              type: 'boolean',
              default: true,
            },
            {
              name: 'confirmReplacement',
              type: 'boolean',
              default: false,
            },
          ],
        },
      },
    })
    await service.stop()
  })

  it('fills the agent form instead of typing into it', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const terminal = {
      has: vi.fn(async () => true),
      send: vi.fn(async () => true),
      cancel: vi.fn(async () => true),
      pendingPermission: vi.fn(async () => undefined),
      pendingUserInput: vi.fn(async () => undefined),
      replyUserInput: vi.fn(async () => true),
      dismissUserInput: vi.fn(async () => true),
      fillUserInputForm: vi.fn(async () => true),
    }
    const events = JSON.parse(`[
      {
        "type":"tool.execution_start",
        "id":"ask-start",
        "parentId":null,
        "timestamp":"2026-09-01T04:30:21.270Z",
        "data":{
          "toolCallId":"ask-call",
          "toolName":"ask_user",
          "arguments":{
            "message":"Choose the deployment",
            "requestedSchema":{
              "properties":{
                "deploymentName":{"type":"string","title":"Name","default":"keepme"},
                "catalogScope":{
                  "type":"string",
                  "title":"Scope",
                  "oneOf":[
                    {"const":"arm_only","title":"ARM only"},
                    {"const":"new_dev_service","title":"New dev service"}
                  ]
                },
                "confirmDeployment":{"type":"boolean","title":"Confirm","default":false}
              }
            }
          }
        }
      }
    ]`) as SessionEvent[]
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [
        {
          id: client.session.sessionId,
          cwd: directory,
          title: 'Deploy the service',
          updatedAt: new Date().toISOString(),
        },
      ],
      async () => undefined,
      async () => events,
      async () => 'form-answer-v1',
      terminal,
    )

    await service.start()
    const sessionId = client.session.sessionId
    expect(service.store.get(sessionId)?.pendingUserInput).toBeDefined()
    expect(service.store.isManagedOpen(sessionId)).toBe(false)

    const values = {
      deploymentName: 'staging-web-service-candidate',
      catalogScope: 'new_dev_service',
      confirmDeployment: true,
    }
    const answered = await service.replyUserInput(
      sessionId,
      'persisted-user-input:ask-call',
      { answer: JSON.stringify(values), wasFreeform: false, values },
    )

    // The answer goes into the form the agent is waiting on, so it arrives as
    // that tool's result instead of being typed into a field.
    // The field titles travel with the answer so the controller can confirm
    // the form on screen is still the one being answered.
    expect(terminal.fillUserInputForm).toHaveBeenCalledWith(
      sessionId,
      [
        { kind: 'text', value: 'staging-web-service-candidate' },
        { kind: 'select', optionCount: 3, index: 1 },
        { kind: 'select', optionCount: 3, index: 0 },
      ],
      { question: 'Choose the deployment', fields: ['Name', 'Scope', 'Confirm'] },
      { deadline: expect.any(Number) },
    )
    expect(terminal.send).not.toHaveBeenCalled()
    expect(terminal.dismissUserInput).not.toHaveBeenCalled()
    expect(answered.pendingUserInput).toBeUndefined()
    expect(service.store.shouldRecoverTerminalSession(sessionId)).toBe(true)
    await service.stop()
  })

  it('does not take recovery ownership when a form finished without a confirmed fill', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const events = JSON.parse(`[
      {
        "type":"tool.execution_start",
        "id":"ask-start",
        "parentId":null,
        "timestamp":"2026-09-01T04:30:21.270Z",
        "data":{
          "toolCallId":"ask-call",
          "toolName":"ask_user",
          "arguments":{
            "message":"Choose the deployment",
            "requestedSchema":{
              "properties":{
                "deploymentName":{"type":"string","title":"Name","default":"keepme"}
              }
            }
          }
        }
      }
    ]`) as SessionEvent[]
    const terminal = {
      has: vi.fn(async () => true),
      send: vi.fn(async () => true),
      cancel: vi.fn(async () => true),
      pendingPermission: vi.fn(async () => undefined),
      pendingUserInput: vi.fn(async () => undefined),
      replyUserInput: vi.fn(async () => true),
      dismissUserInput: vi.fn(async () => true),
      // The form closed on its own while the app's fill could not confirm it.
      fillUserInputForm: vi.fn(async () => {
        events.push({
          type: 'tool.execution_complete',
          id: 'ask-complete',
          parentId: 'ask-start',
          timestamp: '2026-09-01T04:30:25.000Z',
          data: { toolCallId: 'ask-call', success: true },
        } as unknown as SessionEvent)
        return false
      }),
    }
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [
        {
          id: client.session.sessionId,
          cwd: directory,
          title: 'Deploy the service',
          updatedAt: new Date().toISOString(),
        },
      ],
      async () => undefined,
      async () => events,
      async () => 'form-answer-v1',
      terminal,
    )

    await service.start()
    const sessionId = client.session.sessionId
    expect(service.store.get(sessionId)?.pendingUserInput).toBeDefined()

    const values = { deploymentName: 'staging' }
    await service.replyUserInput(
      sessionId,
      'persisted-user-input:ask-call',
      { answer: JSON.stringify(values), wasFreeform: false, values },
    )

    expect(terminal.fillUserInputForm).toHaveBeenCalledOnce()
    expect(terminal.dismissUserInput).not.toHaveBeenCalled()
    expect(service.store.isManagedOpen(sessionId)).toBe(false)
    await service.stop()
  })

  it('takes recovery ownership when an uncertain form fill is confirmed on retry', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const events = JSON.parse(`[
      {
        "type":"tool.execution_start",
        "id":"ask-start",
        "parentId":null,
        "timestamp":"2026-09-01T04:30:21.270Z",
        "data":{
          "toolCallId":"ask-call",
          "toolName":"ask_user",
          "arguments":{
            "message":"Choose the deployment",
            "requestedSchema":{
              "properties":{
                "deploymentName":{"type":"string","title":"Name","default":"keepme"}
              }
            }
          }
        }
      }
    ]`) as SessionEvent[]
    const terminal = {
      has: vi.fn(async () => true),
      send: vi.fn(async () => true),
      cancel: vi.fn(async () => true),
      pendingPermission: vi.fn(async () => undefined),
      pendingUserInput: vi.fn(async () => undefined),
      replyUserInput: vi.fn(async () => true),
      dismissUserInput: vi.fn(async () => true),
      fillUserInputForm: vi.fn(async (): Promise<boolean> => {
        throw new TerminalFormReplyError('Fill not confirmed', 'uncertain')
      }),
    }
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [
        {
          id: client.session.sessionId,
          cwd: directory,
          title: 'Deploy the service',
          updatedAt: new Date().toISOString(),
        },
      ],
      async () => undefined,
      async () => events,
      async () => 'form-uncertain-v1',
      terminal,
    )

    await service.start()
    const sessionId = client.session.sessionId
    const values = { deploymentName: 'staging' }
    const reply = () => service.replyUserInput(
      sessionId,
      'persisted-user-input:ask-call',
      { answer: JSON.stringify(values), wasFreeform: false, values },
    )
    await expect(reply()).rejects.toThrow('Fill not confirmed')
    expect(service.store.isManagedOpen(sessionId)).toBe(false)
    events.push({
      type: 'tool.execution_complete',
      id: 'ask-complete',
      parentId: 'ask-start',
      timestamp: '2026-09-01T04:30:25.000Z',
      data: { toolCallId: 'ask-call', success: true },
    } as unknown as SessionEvent)

    await expect(reply()).resolves.toMatchObject({ pendingUserInput: undefined })

    expect(terminal.fillUserInputForm).toHaveBeenCalledOnce()
    expect(service.store.shouldRecoverTerminalSession(sessionId)).toBe(true)
    await service.stop()
  })

  it('declines the form and answers in a message when it cannot be filled', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const events = JSON.parse(`[
      {
        "type":"tool.execution_start",
        "id":"ask-start",
        "parentId":null,
        "timestamp":"2026-09-01T04:30:21.270Z",
        "data":{
          "toolCallId":"ask-call",
          "toolName":"ask_user",
          "arguments":{
            "message":"Confirm the transfer",
            "requestedSchema":{
              "properties":{
                "confirmTransfer":{"type":"boolean","title":"Confirm","default":false}
              }
            }
          }
        }
      }
    ]`) as SessionEvent[]
    const terminal = {
      has: vi.fn(async () => true),
      send: vi.fn(
        async (_sessionId: string, _content: string, _enqueue: boolean) => true,
      ),
      cancel: vi.fn(async () => true),
      pendingPermission: vi.fn(async () => undefined),
      pendingUserInput: vi.fn(async () => undefined),
      replyUserInput: vi.fn(async () => true),
      // Escape cancels the tool the agent was waiting on, which it records as
      // complete; that is what makes typing the answer safe afterwards.
      dismissUserInput: vi.fn(async () => {
        events.push(
          JSON.parse(`{
            "type":"tool.execution_complete",
            "id":"ask-end",
            "parentId":null,
            "timestamp":"2026-09-01T04:30:24.000Z",
            "data":{"toolCallId":"ask-call"}
          }`) as SessionEvent,
        )
        return true
      }),
      fillUserInputForm: vi.fn(async () => false),
    }
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [
        {
          id: client.session.sessionId,
          cwd: directory,
          title: 'Deploy the service',
          updatedAt: new Date().toISOString(),
        },
      ],
      async () => undefined,
      async () => events,
      async () => 'form-fallback-v1',
      terminal,
    )

    await service.start()
    const sessionId = client.session.sessionId
    const values = { confirmTransfer: true }
    await service.replyUserInput(
      sessionId,
      'persisted-user-input:ask-call',
      { answer: JSON.stringify(values), wasFreeform: false, values },
    )

    // Closing the prompt first keeps the answer out of the form's fields.
    expect(terminal.dismissUserInput).toHaveBeenCalledWith(sessionId, {
      question: 'Confirm the transfer',
      fields: ['Confirm'],
    }, 'decline', { deadline: expect.any(Number) })
    const content = terminal.send.mock.calls.at(-1)?.[1] as string | undefined
    expect(content).toContain('confirmTransfer: true')
    expect(content).not.toContain('{"confirmTransfer"')
    await service.stop()
  })

  it.each([
    {
      name: 'form',
      args: { message: 'Write the note', requestedSchema: { properties: { note: { type: 'string', title: 'Note' } } } },
      // 7,000 three-byte characters fit the form's 20,000-character field limit.
      input: { answer: 'note', wasFreeform: false, values: { note: '\u20ac'.repeat(7_000) } },
      fits: false,
    },
    {
      name: 'native question',
      args: { question: 'Which goal matters most?', choices: ['Growth'] },
      input: { answer: '\u20ac'.repeat(7_000), wasFreeform: true },
      fits: false,
    },
    // Still a tmux session while its owner is briefly not found.
    {
      name: 'native question with its tmux owner briefly absent,',
      args: { question: 'Which goal matters most?', choices: ['Growth'] },
      input: { answer: '\u20ac'.repeat(7_000), wasFreeform: true },
      fits: false,
      ownerAbsent: true,
    },
    {
      name: 'form with its tmux owner briefly absent,',
      args: { message: 'Write the note', requestedSchema: { properties: { note: { type: 'string', title: 'Note' } } } },
      input: { answer: 'note', wasFreeform: false, values: { note: '\u20ac'.repeat(7_000) } },
      fits: false,
      ownerAbsent: true,
    },
    // Trailing tabs count 24,000 bytes untrimmed, but delivery trims them away.
    {
      name: 'tab-padded form',
      args: { message: 'Write the note', requestedSchema: { properties: { note: { type: 'string', title: 'Note' } } } },
      input: { answer: 'note', wasFreeform: false, values: { note: `short${'\t'.repeat(6_000)}` } },
      fits: true,
    },
    {
      name: 'tab-padded native question',
      args: { question: 'Which goal matters most?', choices: ['Growth'] },
      input: { answer: `short${'\t'.repeat(6_000)}`, wasFreeform: true },
      fits: true,
    },
  ] as { name: string, args: unknown, input: { answer: string, wasFreeform: boolean, values?: Record<string, string> }, fits: boolean, ownerAbsent?: boolean }[])('counts a $name fallback answer as typed before dismissing its question', async ({ args, input, fits, ownerAbsent }) => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const events = [{
      type: 'tool.execution_start',
      id: 'ask-start',
      parentId: null,
      timestamp: '2026-09-01T04:30:21.270Z',
      data: { toolCallId: 'ask-call', toolName: 'ask_user', arguments: args },
    }] as unknown as SessionEvent[]
    const terminal = {
      has: vi.fn(async () => true),
      send: vi.fn(async () => true),
      cancel: vi.fn(async () => true),
      pendingPermission: vi.fn(async () => undefined),
      pendingUserInput: vi.fn(async () => undefined),
      replyUserInput: vi.fn(async () => true),
      dismissUserInput: vi.fn(async () => true),
      fillUserInputForm: vi.fn(async () => false),
    }
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [{
        id: client.session.sessionId,
        cwd: directory,
        title: 'Answer the question',
        updatedAt: new Date().toISOString(),
      }],
      async () => undefined,
      async () => events,
      async () => 'oversized-fallback-v1',
      terminal,
    )
    try {
      await service.start()
      const sessionId = client.session.sessionId
      if (ownerAbsent) terminal.has.mockResolvedValue(false)
      if (fits) {
        const reply = service.replyUserInput(sessionId, 'persisted-user-input:ask-call', input)
          .catch((error: unknown) => error)
        await vi.waitFor(() => expect(terminal.dismissUserInput).toHaveBeenCalled(), { timeout: 10_000 })
        expect(await Promise.race([reply, Promise.resolve('pending')])).not.toMatchObject({ statusCode: 413 })
        return
      }
      await expect(service.replyUserInput(sessionId, 'persisted-user-input:ask-call', input))
        .rejects.toMatchObject({
          statusCode: 413,
          uncertainDelivery: false,
          message: 'This message is too long for the terminal (limit 20 KB). Attach it as a file instead.',
        })
      expect(terminal.dismissUserInput).not.toHaveBeenCalled()
      expect(terminal.send).not.toHaveBeenCalled()
      expect(service.store.get(sessionId)?.pendingUserInput?.requestId)
        .toBe('persisted-user-input:ask-call')
    } finally {
      await service.stop()
    }
  })

  it.each([false, true])('keeps recovery ownership of a confirmed form dismissal when its answer cannot follow (confirmed late: %s)', async (late) => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const events = JSON.parse(`[
      {
        "type":"tool.execution_start",
        "id":"ask-start",
        "parentId":null,
        "timestamp":"2026-09-01T04:30:21.270Z",
        "data":{
          "toolCallId":"ask-call",
          "toolName":"ask_user",
          "arguments":{
            "message":"Confirm the transfer",
            "requestedSchema":{
              "properties":{
                "confirmTransfer":{"type":"boolean","title":"Confirm","default":false}
              }
            }
          }
        }
      }
    ]`) as SessionEvent[]
    const terminal = {
      has: vi.fn(async () => true),
      send: vi.fn(async (): Promise<boolean> => {
        throw new Error('Pane went away before the answer')
      }),
      cancel: vi.fn(async () => true),
      pendingPermission: vi.fn(async () => undefined),
      pendingUserInput: vi.fn(async () => undefined),
      replyUserInput: vi.fn(async () => true),
      dismissUserInput: vi.fn(async () => {
        events.push(
          JSON.parse(`{
            "type":"tool.execution_complete",
            "id":"ask-end",
            "parentId":null,
            "timestamp":"2026-09-01T04:30:24.000Z",
            "data":{"toolCallId":"ask-call"}
          }`) as SessionEvent,
        )
        // Late: the controller could not confirm it, but the agent's own log does.
        if (late) throw new TerminalFormReplyError('Dismissal not confirmed', 'uncertain')
        return true
      }),
      fillUserInputForm: vi.fn(async () => false),
    }
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [
        {
          id: client.session.sessionId,
          cwd: directory,
          title: 'Deploy the service',
          updatedAt: new Date().toISOString(),
        },
      ],
      async () => undefined,
      async () => events,
      async () => 'form-fallback-v1',
      terminal,
    )

    await service.start()
    const sessionId = client.session.sessionId
    expect(service.store.isManagedOpen(sessionId)).toBe(false)
    const values = { confirmTransfer: true }
    await expect(service.replyUserInput(
      sessionId,
      'persisted-user-input:ask-call',
      { answer: JSON.stringify(values), wasFreeform: false, values },
    )).resolves.toBeDefined()

    expect(terminal.dismissUserInput).toHaveBeenCalledOnce()
    expect(service.store.shouldRecoverTerminalSession(sessionId)).toBe(true)
    // Its card is gone, so the refused answer waits in the queue (#1083).
    const kept = service.store.get(sessionId)!
    expect([...(kept.queuedPrompts ?? []).map((prompt) => prompt.content), kept.failedPrompt?.content])
      .toContainEqual(expect.stringContaining('Answering the question you just asked'))
    await service.stop()
  })

  it('does not send an answer while the form is still open', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const events = JSON.parse(`[
      {
        "type":"tool.execution_start",
        "id":"ask-start",
        "parentId":null,
        "timestamp":"2026-09-01T04:30:21.270Z",
        "data":{
          "toolCallId":"ask-call",
          "toolName":"ask_user",
          "arguments":{
            "message":"Confirm the transfer",
            "requestedSchema":{
              "properties":{
                "confirmTransfer":{"type":"boolean","title":"Confirm","default":false}
              }
            }
          }
        }
      }
    ]`) as SessionEvent[]
    const terminal = {
      has: vi.fn(async () => true),
      send: vi.fn(
        async (_sessionId: string, _content: string, _enqueue: boolean) => true,
      ),
      cancel: vi.fn(async () => true),
      pendingPermission: vi.fn(async () => undefined),
      pendingUserInput: vi.fn(async () => undefined),
      replyUserInput: vi.fn(async () => true),
      // Escape never lands, so the tool stays open and the form keeps the
      // keyboard.
      dismissUserInput: vi.fn(async () => false),
      fillUserInputForm: vi.fn(async () => false),
    }
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [
        {
          id: client.session.sessionId,
          cwd: directory,
          title: 'Deploy the service',
          updatedAt: new Date().toISOString(),
        },
      ],
      async () => undefined,
      async () => events,
      async () => 'form-open-v1',
      terminal,
    )

    await service.start()
    const sessionId = client.session.sessionId
    const values = { confirmTransfer: true }

    await expect(
      service.replyUserInput(sessionId, 'persisted-user-input:ask-call', {
        answer: JSON.stringify(values),
        wasFreeform: false,
        values,
      }),
    ).rejects.toMatchObject({
      message: expect.stringContaining('still showing its prompt'),
      statusCode: 409,
    })

    expect(terminal.dismissUserInput).toHaveBeenCalledWith(sessionId, {
      question: 'Confirm the transfer',
      fields: ['Confirm'],
    }, 'decline', { deadline: expect.any(Number) })
    // Typing now would land in the open form and submit every other field at
    // its default, which is the corruption this path exists to avoid.
    expect(terminal.send).not.toHaveBeenCalled()
    await service.stop()
  })

  it.each([
    ['cancel', 'closed'],
    ['decline', 'closed'],
    ['cancel', 'mismatch'],
    ['cancel', 'unconfirmed'],
    ['cancel', 'already-complete'],
  ] as const)('handles %s of a persisted terminal question when %s', async (action, outcome) => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-question-cancel-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    client.models = [configurableModel()]
    const events: SessionEvent[] = [{
      type: 'tool.execution_start',
      id: 'question-start',
      parentId: null,
      timestamp: new Date().toISOString(),
      data: {
        toolCallId: 'question-call',
        toolName: 'ask_user',
        arguments: {
          message: 'Confirm the repository setup.',
          requestedSchema: {
            properties: {
              confirmed: { type: 'boolean', title: 'Confirmed', default: true },
            },
          },
        },
      },
    }]
    const complete = () => events.push({
      type: 'tool.execution_complete',
      id: 'question-end',
      parentId: null,
      timestamp: new Date().toISOString(),
      data: { toolCallId: 'question-call', success: true },
    })
    const terminal = {
      has: vi.fn(async () => true),
      send: vi.fn(async () => true),
      cancel: vi.fn(async () => true),
      dismissUserInput: vi.fn(async () => {
        if (outcome === 'closed') {
          complete()
        }
        return outcome !== 'mismatch'
      }),
    }
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [{
        id: client.session.sessionId,
        cwd: directory,
        title: 'Question reproduction',
        updatedAt: new Date().toISOString(),
      }],
      async () => undefined,
      async () => events,
      async () => `cancel-events-${events.length}`,
      terminal,
    )
    await service.start()
    try {
      const sessionId = client.session.sessionId
      const pending = service.getSession(sessionId)?.pendingUserInput
      expect(pending).toBeDefined()
      if (outcome === 'already-complete') {
        complete()
      }
      const reply = service.replyUserInput(sessionId, 'persisted-user-input:question-call', {
        action,
        answer: '',
        wasFreeform: false,
      })
      if (outcome === 'mismatch' || outcome === 'unconfirmed') {
        await expect(reply).rejects.toMatchObject({
          statusCode: 409,
          message: expect.stringContaining(outcome === 'unconfirmed'
            ? 'completion was not confirmed'
            : 'not dismissed'),
          ...(outcome === 'unconfirmed' ? { uncertainDelivery: true } : {}),
        })
        if (outcome === 'unconfirmed') {
          await expect(service.replyUserInput(sessionId, 'persisted-user-input:question-call', {
            action, answer: '', wasFreeform: false,
          })).rejects.toMatchObject({ uncertainDelivery: true })
          expect(terminal.dismissUserInput).toHaveBeenCalledOnce()
        }
        await service.refreshTranscripts()
        expect(service.getSession(sessionId)?.pendingUserInput).toEqual(pending)
        expect(service.getSession(sessionId)?.status).toBe('waiting')
      } else {
        expect((await reply).pendingUserInput).toBeUndefined()
      }
      if (outcome === 'already-complete') {
        expect(terminal.dismissUserInput).not.toHaveBeenCalled()
      } else {
        expect(terminal.dismissUserInput).toHaveBeenCalledWith(sessionId, {
          question: 'Confirm the repository setup.',
          fields: ['Confirmed'],
        }, action, { deadline: expect.any(Number) })
      }
      expect(terminal.send).not.toHaveBeenCalled()
    } finally {
      await service.stop()
    }
  })

  it('drops a reply to a request the agent already finished', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const events = JSON.parse(`[
      {
        "type":"tool.execution_start",
        "id":"ask-start",
        "parentId":null,
        "timestamp":"2026-09-01T04:30:21.270Z",
        "data":{
          "toolCallId":"ask-call",
          "toolName":"ask_user",
          "arguments":{
            "message":"Confirm the transfer",
            "requestedSchema":{
              "properties":{
                "confirmTransfer":{"type":"boolean","title":"Confirm","default":false}
              }
            }
          }
        }
      },
      {
        "type":"tool.execution_complete",
        "id":"unrelated-end",
        "parentId":null,
        "timestamp":"2026-09-01T04:30:22.000Z",
        "data":{"toolCallId":"unrelated-call"}
      }
    ]`) as SessionEvent[]
    const terminal = {
      has: vi.fn(async () => true),
      send: vi.fn(
        async (_sessionId: string, _content: string, _enqueue: boolean) => true,
      ),
      cancel: vi.fn(async () => true),
      pendingPermission: vi.fn(async () => undefined),
      pendingUserInput: vi.fn(async () => undefined),
      replyUserInput: vi.fn(async () => true),
      dismissUserInput: vi.fn(async () => true),
      fillUserInputForm: vi.fn(async () => true),
    }
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [
        {
          id: client.session.sessionId,
          cwd: directory,
          title: 'Deploy the service',
          updatedAt: new Date().toISOString(),
        },
      ],
      async () => undefined,
      async () => events,
      async () => 'form-answered-v1',
      terminal,
    )

    await service.start()
    const sessionId = client.session.sessionId
    const values = { confirmTransfer: true }
    // The prompt is answered in the attached terminal after the app synced it,
    // so the agent records the tool as finished while the reply is in flight.
    events.push(
      JSON.parse(`{
        "type":"tool.execution_complete",
        "id":"ask-end",
        "parentId":null,
        "timestamp":"2026-09-01T04:30:23.000Z",
        "data":{"toolCallId":"ask-call"}
      }`) as SessionEvent,
    )
    await service.replyUserInput(
      sessionId,
      'persisted-user-input:ask-call',
      { answer: JSON.stringify(values), wasFreeform: false, values },
    )

    // Whatever is on screen now belongs to something else, so it must not be
    // filled or typed into.
    expect(terminal.fillUserInputForm).not.toHaveBeenCalled()
    expect(terminal.send).not.toHaveBeenCalled()
    await service.stop()
  })

  it('maps answered fields onto the agent form, and refuses what it cannot', () => {
    const form: UserInputForm = {
      fields: [
        { name: 'name', title: 'Name', type: 'string', required: false },
        {
          name: 'scope',
          title: 'Scope',
          type: 'string',
          required: false,
          options: [
            { value: 'arm_only', label: 'ARM only' },
            { value: 'new_dev_service', label: 'New dev service' },
          ],
        },
        { name: 'confirm', title: 'Confirm', type: 'boolean', required: false },
      ],
    }
    expect(
      terminalFormSteps(form, {
        name: 'swec',
        scope: 'new_dev_service',
        confirm: false,
      }),
    ).toEqual([
      { kind: 'text', value: 'swec' },
      { kind: 'select', optionCount: 3, index: 1 },
      // Yes is first, so a declined confirmation lands on No.
      { kind: 'select', optionCount: 3, index: 1 },
    ])

    // An option the agent never offered must not be guessed at.
    expect(
      terminalFormSteps(form, { name: 'x', scope: 'other', confirm: true }),
    ).toBeUndefined()
    expect(
      terminalFormSteps(
        {
          fields: [
            { name: 'tags', title: 'Tags', type: 'array', required: false },
          ],
        },
        { tags: ['a'] },
      ),
    ).toBeUndefined()
  })

  it('carries the checklist rows that were chosen', () => {
    const form: UserInputForm = {
      fields: [
        {
          name: 'operations',
          title: 'Wiki operations to authorize',
          type: 'array',
          required: false,
          default: ['confirm_all'],
          options: [
            { value: 'confirm_all', label: 'Confirm all (Recommended)' },
            { value: 'child', label: 'Upsert child page' },
            { value: 'parent', label: 'Upsert parent index' },
            { value: 'cancel', label: 'Cancel' },
          ],
        },
      ],
    }

    // What has to be pressed depends on what the list is showing, which is
    // read from the screen, so what travels is only what was chosen.
    expect(terminalFormSteps(form, { operations: ['confirm_all'] })).toEqual([
      { kind: 'checklist', optionCount: 5, selected: [0] },
    ])
    expect(terminalFormSteps(form, { operations: ['child', 'parent'] })).toEqual(
      [{ kind: 'checklist', optionCount: 5, selected: [1, 2] }],
    )

    expect(terminalFormSteps(form, { operations: ['nope'] })).toBeUndefined()
  })

  it('recovers and answers a persisted SDK ask-user request', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const events = JSON.parse(`[
      {
        "type":"user.message",
        "id":"prompt",
        "parentId":null,
        "timestamp":"2026-07-22T00:00:00.000Z",
        "data":{"content":"Help prioritize my goals"}
      },
      {
        "type":"tool.execution_start",
        "id":"ask-start",
        "parentId":"prompt",
        "timestamp":"2026-07-22T00:00:01.000Z",
        "data":{
          "toolCallId":"ask-call",
          "toolName":"ask_user",
          "arguments":{
            "question":"Which goal matters most?",
            "choices":["Growth","Flexibility"]
          }
        }
      }
    ]`) as SessionEvent[]
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
      async () => events,
      async () => 'persisted-question-v1',
    )

    await service.start()
    await service.createSession(directory)
    await service.refreshTranscripts()

    expect(service.store.get(client.session.sessionId)).toMatchObject({
      status: 'waiting',
      pendingUserInput: {
        requestId: 'persisted-user-input:ask-call',
        question: 'Which goal matters most?',
      },
    })
    const answered = await service.replyUserInput(
      client.session.sessionId,
      'persisted-user-input:ask-call',
      { answer: 'Growth', wasFreeform: false },
    )
    expect(answered.pendingUserInput).toBeUndefined()
    expect(client.session.sentPrompts).toEqual(['Growth'])
    client.session.resolvePrompt()
    await vi.waitFor(() =>
      expect(service.store.get(client.session.sessionId)?.status).toBe('idle'),
    )
    await service.stop()
  })

  it('re-surfaces an ask-user request a stale sync gate hid', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    const events = JSON.parse(`[
      {
        "type":"user.message",
        "id":"prompt",
        "parentId":null,
        "timestamp":"2026-07-22T00:00:00.000Z",
        "data":{"content":"Plan the capacity move"}
      },
      {
        "type":"tool.execution_start",
        "id":"ask-start",
        "parentId":"prompt",
        "timestamp":"2026-07-22T00:00:01.000Z",
        "data":{
          "toolCallId":"ask-call",
          "toolName":"ask_user",
          "toolTitle":"Asking user",
          "arguments":{
            "message":"Choose the capacity path",
            "requestedSchema":{
              "properties":{
                "capacityPlan":{
                  "type":"string",
                  "title":"Capacity plan",
                  "oneOf":[
                    {"const":"use_default","title":"Use existing capacity"},
                    {"const":"wait","title":"Wait for quota"}
                  ]
                }
              }
            }
          }
        }
      }
    ]`) as SessionEvent[]
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [],
      async () => undefined,
      async () => events,
      // The agent stops writing while it waits, so the log never changes again.
      async () => 'hidden-question-v1',
    )

    await service.start()
    await service.createSession(directory)
    await service.refreshTranscripts()
    const sessionId = client.session.sessionId
    expect(service.store.get(sessionId)?.pendingUserInput).toBeDefined()

    // Reproduce the stuck session: the transcript kept the running ask-user
    // row, but the request itself never reached the session.
    await service.store.update(sessionId, (session) => {
      session.pendingUserInput = undefined
      session.status = 'running'
      session.activity = 'Sent to terminal'
    })
    expect(service.store.get(sessionId)?.messages.at(-1)).toMatchObject({
      role: 'activity',
      activityStatus: 'running',
      content: 'Ask User · Asking user',
    })

    // Every later poll short-circuits on the unchanged log, so recovery has to
    // happen there or the request stays invisible forever.
    await service.refreshTranscripts()

    expect(service.store.get(sessionId)).toMatchObject({
      status: 'waiting',
      pendingUserInput: {
        requestId: 'persisted-user-input:ask-call',
        question: 'Choose the capacity path',
      },
    })
    expect(
      service.store.get(sessionId)?.pendingUserInput?.form?.fields.map(
        (field) => field.name,
      ),
    ).toEqual(['capacityPlan'])

    // Answering must not be undone by the same recovery on the next poll,
    // because the log still has no completion for the call.
    const answered = await service.replyUserInput(
      sessionId,
      'persisted-user-input:ask-call',
      {
        answer: JSON.stringify({ capacityPlan: 'use_default' }),
        wasFreeform: false,
        values: { capacityPlan: 'use_default' },
      },
    )
    expect(answered.pendingUserInput).toBeUndefined()
    await service.refreshTranscripts()
    expect(service.store.get(sessionId)?.pendingUserInput).toBeUndefined()
    await service.stop()
  })

  it('surfaces session-use confirmation and sends only after an explicit resume', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-session-use-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    client.models = [configurableModel()]
    let pane = [
      'Session in use',
      'This session appears to be in use by another CLI or application.',
      '❯ 1. Resume anyway',
      '  2. Go back (Esc)',
      '↑/↓ to navigate · enter to select · esc to cancel',
    ].join('\n')
    const terminal = {
      has: vi.fn(async () => true),
      send: vi.fn(async () => true),
      cancel: vi.fn(async () => true),
      capture: vi.fn(async () => pane),
      pendingPermission: vi.fn(async () => parseTerminalPermission(pane)),
      replyPermission: vi.fn(async () => {
        pane = '╻▄▄▄▄▄▄▄▄\n┃\n╹▀▀▀▀▀▀▀▀\n / commands'
        return true
      }),
    }
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [{
        id: client.session.sessionId,
        cwd: directory,
        title: 'Resumed session',
        updatedAt: new Date().toISOString(),
      }],
      async () => undefined,
      async () => [],
      async () => undefined,
      terminal,
    )
    await service.start()
    try {
      const sessionId = client.session.sessionId
      const request = service.getSession(sessionId)?.pendingPermission
      if (!request) throw new Error('Resume permission was not exposed')
      expect(service.getSession(sessionId)?.status).toBe('waiting')
      expect(request.options.map((option) => option.name)).toEqual([
        'Resume anyway', 'Go back',
      ])
      await expect(service.sendMessage(sessionId, 'Continue')).rejects.toMatchObject({
        statusCode: 409,
        message: expect.stringContaining('Choose Resume anyway or Go back'),
      })
      expect(terminal.send).not.toHaveBeenCalled()
      expect(terminal.replyPermission).not.toHaveBeenCalled()

      const updated = await service.replyPermission(sessionId, request.requestId, 'terminal:allow')
      expect(updated.pendingPermission).toBeUndefined()
      expect(terminal.replyPermission).toHaveBeenCalledWith(
        sessionId, request, 'terminal:allow',
      )
      await service.sendMessage(sessionId, 'Continue')
      // The resumed pane is an idle composer, so there is no execution to
      // steer past: the stored status still says running only because nothing
      // has re-read the pane yet.
      expect(terminal.send).toHaveBeenCalledWith(
        sessionId,
        'Continue',
        false,
        { confirm: expect.any(Function) },
      )
    } finally {
      await service.stop()
    }
  })

  it('detects and answers terminal permission requests', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-test-'))
    directories.push(directory)
    const client = new FakeCopilotClient()
    client.nextSessionList = Promise.resolve([
      {
        sessionId: client.session.sessionId,
        startTime: new Date(),
        modifiedTime: new Date(),
        summary: 'External session',
        isRemote: false,
        context: { workingDirectory: directory },
      },
    ])
    const request = {
      requestId: 'terminal-permission:request',
      title: 'Check DNS and credential presence',
      kind: 'terminal',
      options: [
        { optionId: 'terminal:allow', name: 'Yes', kind: 'allow_once' },
        { optionId: 'terminal:stop', name: 'Stop', kind: 'reject_once' },
      ],
    }
    const terminal = {
      has: vi.fn(async () => true),
      send: vi.fn(async () => true),
      cancel: vi.fn(async () => true),
      pendingPermission: vi.fn(async () => request),
      replyPermission: vi.fn(async () => true),
    }
    const service = new AgentService(
      new SessionStore(path.join(directory, 'state')),
      client,
      async () => [
        {
          id: client.session.sessionId,
          cwd: directory,
          title: 'Active Copilot session',
          updatedAt: new Date().toISOString(),
        },
      ],
      async () => undefined,
      async () => [],
      async () => undefined,
      terminal,
    )

    await service.start()

    expect(
      service.store.get(client.session.sessionId)?.pendingPermission,
    ).toEqual(request)
    expect(service.store.get(client.session.sessionId)?.status).toBe('waiting')
    expect(service.store.isManagedOpen(client.session.sessionId)).toBe(false)
    const updated = await service.replyPermission(
      client.session.sessionId,
      request.requestId,
      'terminal:allow',
    )
    expect(terminal.replyPermission).toHaveBeenCalledWith(
      client.session.sessionId,
      request,
      'terminal:allow',
    )
    expect(updated.pendingPermission).toBeUndefined()
    expect(service.store.shouldRecoverTerminalSession(client.session.sessionId)).toBe(true)
    const checksAfterReply = terminal.pendingPermission.mock.calls.length
    await new Promise((resolve) => setTimeout(resolve, 2_100))
    await service.refreshTranscripts()
    expect(
      service.store.get(client.session.sessionId)?.pendingPermission,
    ).toBeUndefined()
    expect(terminal.pendingPermission.mock.calls.length).toBe(
      checksAfterReply + 1,
    )
    await service.stop()
  })
})

function messagesAsEvents(
  values: Array<{
    type: 'assistant.message'
    id: string
    timestamp: string
    content: string
  }>,
): SessionEvent[] {
  return JSON.parse(
    JSON.stringify(
      values.map((value) => ({
        type: value.type,
        id: value.id,
        parentId: null,
        timestamp: value.timestamp,
        data: {
          messageId: value.id,
          content: value.content,
        },
      })),
    ),
  ) as SessionEvent[]
}

describe('AgentService recoverable close', () => {
  async function closableService(options: {
    terminal?: Parameters<typeof terminalFake>[0]
    activeSessions?: () => Promise<{ id: string; cwd: string; title: string; updatedAt: string }[]>
    store?: SessionStore
    directory?: string
  } = {}) {
    const directory = options.directory ?? await mkdtemp(path.join(tmpdir(), 'agent-service-close-'))
    directories.push(directory)
    vi.stubEnv('COPILOT_HOME', path.join(directory, 'copilot'))
    const store = options.store ?? new SessionStore(path.join(directory, 'state'))
    const client = new FakeCopilotClient()
    client.models = [configurableModel()]
    const terminal = terminalFake(options.terminal)
    const stopper = vi.fn(async () => undefined)
    const service = new AgentService(
      store,
      client,
      options.activeSessions ?? (async () => []),
      stopper,
      async () => [],
      async () => undefined,
      terminal,
    )
    const events: ServerEvent[] = []
    service.on('event', (event) => events.push(event))
    await service.start()
    return { directory, store, client, terminal, stopper, service, events }
  }

  function terminalFake(overrides: Partial<{
    has: () => Promise<boolean>
  }> = {}) {
    return {
      create: vi.fn(async () => ({ sessionName: 'fixture', windowId: '@1' })),
      reopen: vi.fn(async () => ({ sessionName: 'fixture', windowId: '@2' })),
      has: vi.fn(overrides.has ?? (async () => false)),
      // Nothing to type into: a send falls through to the SDK owner.
      send: vi.fn(async () => false),
      cancel: vi.fn(async () => true),
      rename: vi.fn(async () => true),
    }
  }

  async function sessionState(directory: string, id: string) {
    const state = path.join(directory, 'copilot', 'session-state', id)
    await mkdir(state, { recursive: true })
    return state
  }

  it('stops an SDK session but keeps its record and provider data to reopen', async () => {
    const { client, service, store, events } = await closableService()
    const created = await service.createSession(tmpdir(), false)
    await store.addMessage(created.id, {
      id: 'ask', role: 'user', content: 'Draft the migration plan', createdAt: new Date().toISOString(),
    })

    const closed = await service.closeSession(created.id)

    expect(closed).toMatchObject({
      id: created.id,
      isOpen: false,
      closedAt: expect.any(String),
      closedContext: { prompts: ['Draft the migration plan'] },
    })
    expect(client.session.disconnectCount).toBe(1)
    expect(client.deletedSessionIds).toEqual([])
    expect(service['sessions'].has(created.id)).toBe(false)
    expect(service.listSessions()).toEqual([])
    expect(service.listClosedSessions()).toEqual([
      expect.objectContaining({ id: created.id, closedAt: closed.closedAt, messages: [] }),
    ])
    expect(events).toContainEqual({ type: 'session.removed', sessionId: created.id, closed: true })
  })

  it('aborts a running SDK turn and never reports the closed session again', async () => {
    const { client, service, store, events } = await closableService()
    const created = await service.createSession(tmpdir(), false)
    const abort = vi.spyOn(client.session, 'abort')
    await service.sendMessage(created.id, 'Keep working')
    await vi.waitFor(() => expect(client.session.sentPrompts).toEqual(['Keep working']))

    await service.closeSession(created.id)
    const after = events.length
    client.session.resolvePrompt()
    await new Promise((resolve) => setImmediate(resolve))

    expect(abort).toHaveBeenCalled()
    expect(store.get(created.id)).toMatchObject({ isOpen: false, closedAt: expect.any(String) })
    expect(events.slice(after).filter((event) =>
      event.type === 'session.upserted' && event.session.id === created.id)).toEqual([])
  })

  it('stops a terminal session, keeps its Copilot files, and reopens the same id without sending', async () => {
    const { directory, service, store, stopper, terminal } = await closableService({
      terminal: { has: async () => false },
    })
    const created = await service.createSession(directory, true)
    const files = await sessionState(directory, created.id)
    await store.enqueuePrompt(created.id, {
      id: 'queued', content: 'Queued before closing', createdAt: new Date().toISOString(),
    })

    await service.closeSession(created.id)

    expect(stopper).toHaveBeenCalledWith(created.id)
    expect(existsSync(files)).toBe(true)
    expect(store.isManagedOpen(created.id)).toBe(false)
    expect(service['externalSessionIds'].has(created.id)).toBe(false)

    const reopened = await service.activateSession(created.id)

    expect(terminal.reopen).toHaveBeenCalledWith(
      created.id, directory, created.title, true, expect.anything(),
    )
    expect(reopened).toMatchObject({ id: created.id, isOpen: true })
    expect(reopened.closedAt).toBeUndefined()
    expect(reopened.closedContext).toBeUndefined()
    expect(store.isManagedOpen(created.id)).toBe(true)
    expect(reopened.queuedPrompts).toEqual([])
    expect(terminal.send).not.toHaveBeenCalled()
  })

  it('lets no SDK owner attach while it closes', async () => {
    const { service, store } = await closableService()
    const created = await service.createSession(tmpdir(), false)
    await service.closeSession(created.id)
    await service.activateSession(created.id)
    const commit = store.closeSession.bind(store)
    let reading: Promise<unknown> | undefined
    vi.spyOn(store, 'closeSession').mockImplementationOnce(async (id) => {
      // A read that would attach the session arrives while the close is recorded.
      reading = service.openSession(id).catch((error: unknown) => error)
      await new Promise((resolve) => setImmediate(resolve))
      return commit(id)
    })

    await service.closeSession(created.id)
    await reading

    expect(service['sessions'].has(created.id)).toBe(false)
    expect(store.get(created.id)).toMatchObject({ isOpen: false, closedAt: expect.any(String) })
  })

  it('keeps a late SDK owner it could not detach where Close finds it', async () => {
    const { client, service } = await closableService()
    const created = await service.createSession(tmpdir(), false)
    await service.closeSession(created.id)
    await service.activateSession(created.id)
    let attach!: () => void
    const attaching = new Promise<void>((resolve) => { attach = resolve })
    const resume = client.resumeSession.bind(client)
    vi.spyOn(client, 'resumeSession').mockImplementationOnce(async (...args) => {
      await attaching
      return resume(...args)
    })
    const disconnect = vi.spyOn(client.session, 'disconnect').mockRejectedValueOnce(new Error('provider busy'))

    const reading = service.openSession(created.id).catch((error: unknown) => error)
    await vi.waitFor(() => expect(client.resumeSession).toHaveBeenCalled())
    const closing = service.closeSession(created.id)
    await vi.waitFor(() => expect(service['closingSessions'].has(created.id)).toBe(true))
    attach()

    await expect(closing).resolves.toMatchObject({ closedAt: expect.any(String) })
    await reading
    expect(disconnect).toHaveBeenCalledTimes(2)
    expect(service['sessions'].has(created.id)).toBe(false)
  })

  it('reopens an SDK session lazily under the same id', async () => {
    const { client, service } = await closableService()
    const created = await service.createSession(tmpdir(), false)
    await service.closeSession(created.id)

    const reopened = await service.activateSession(created.id)
    expect(reopened).toMatchObject({ id: created.id, isOpen: true })
    expect(reopened.closedAt).toBeUndefined()
    await service.openSession(created.id)

    expect(client.resumedSessionIds).toEqual([created.id])
    expect(client.session.sentPrompts).toEqual([])
  })

  it('lists a session an older release suspended as closed, and Reopen keeps its history and queue', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-retired-suspend-'))
    const seeded = new SessionStore(path.join(directory, 'state'))
    await seeded.initialize()
    await seeded.create({
      id: 'paused-sdk', cwd: tmpdir(), title: 'Paused review', updatedAt: '2026-11-20T00:00:00.000Z',
      status: 'idle', isOpen: true, queuedPrompts: [],
      messages: [{ id: 'ask', role: 'user', content: 'Review the parser', createdAt: '2026-11-20T00:00:00.000Z' }],
    }, { managedOpen: true, backend: 'sdk' })
    await seeded.enqueuePrompt('paused-sdk', {
      id: 'queued', content: 'Then run the tests', createdAt: '2026-11-20T00:01:00.000Z',
    })
    await seeded.close()
    const file = path.join(directory, 'state', 'state.json')
    const state = JSON.parse(await readFile(file, 'utf8'))
    // What an older release's Pause wrote.
    state.sessions['paused-sdk'].suspended = true
    await writeFile(file, JSON.stringify(state))

    const { service } = await closableService({ directory })

    expect(service.listSessions()).toEqual([])
    expect(service.listClosedSessions()).toEqual([expect.objectContaining({
      id: 'paused-sdk',
      isOpen: false,
      closedAt: expect.any(String),
      closedContext: expect.objectContaining({ prompts: ['Review the parser'] }),
      queuedPrompts: [expect.objectContaining({ id: 'queued' })],
    })])

    const reopened = await service.activateSession('paused-sdk')

    expect(reopened).toMatchObject({ id: 'paused-sdk', isOpen: true })
    expect(reopened.closedAt).toBeUndefined()
    expect(service.getSession('paused-sdk')).toMatchObject({
      messages: [expect.objectContaining({ id: 'ask', content: 'Review the parser' })],
      queuedPrompts: [expect.objectContaining({ id: 'queued', content: 'Then run the tests' })],
    })
  })

  it('refuses work on a closed session and reads it without starting a runtime', async () => {
    const { client, service } = await closableService()
    const created = await service.createSession(tmpdir(), false)
    await service.closeSession(created.id)

    await expect(service.sendMessage(created.id, 'Late follow-up'))
      .rejects.toMatchObject({ statusCode: 409, message: expect.stringMatching(/Reopen the closed session/) })
    await expect(service.restartSession(created.id))
      .rejects.toMatchObject({ statusCode: 409 })
    await expect(service.openSession(created.id))
      .resolves.toMatchObject({ isOpen: false, closedAt: expect.any(String) })
    expect(client.resumedSessionIds).toEqual([])
  })

  it('keeps a closed session closed when discovery still finds its process', async () => {
    let live: string | undefined
    const { service, store } = await closableService({
      terminal: { has: async () => false },
      activeSessions: async () => live
        ? [{ id: live, cwd: tmpdir(), title: 'Active Copilot session', updatedAt: new Date().toISOString() }]
        : [],
    })
    const created = await service.createSession(tmpdir(), true)
    await service.closeSession(created.id)
    live = created.id

    await service.refreshDiscovery()

    expect(service.listSessions()).toEqual([])
    expect(store.get(created.id)).toMatchObject({ isOpen: false, closedAt: expect.any(String) })
    expect(service['externalSessionIds'].has(created.id)).toBe(false)
  })

  it('does not recover a closed terminal session after a restart', async () => {
    const first = await closableService({ terminal: { has: async () => false } })
    const created = await first.service.createSession(first.directory, true)
    await first.service.closeSession(created.id)
    await first.service.stop()

    const restarted = await closableService({
      directory: first.directory,
      terminal: { has: async () => false },
    })

    expect(restarted.terminal.create).not.toHaveBeenCalled()
    expect(restarted.terminal.reopen).not.toHaveBeenCalled()
    expect(restarted.service.listSessions()).toEqual([])
    expect(restarted.service.listClosedSessions()).toEqual([
      expect.objectContaining({ id: created.id }),
    ])
  })

  it('deletes a closed session only once its retention has ended', async () => {
    const { service, store, client } = await closableService()
    const created = await service.createSession(tmpdir(), false)
    const closed = await service.closeSession(created.id)
    const closedAt = Date.parse(closed.closedAt!)

    await expect(service.deleteExpiredClosedSession(created.id, closedAt - 1)).resolves.toBe(false)
    expect(store.get(created.id)).toBeDefined()
    await expect(service.deleteExpiredClosedSession(created.id, closedAt)).resolves.toBe(true)
    expect(store.get(created.id)).toBeUndefined()
    expect(client.deletedSessionIds).toEqual([created.id])
  })

  it('never expires a session that was reopened', async () => {
    const { service, store } = await closableService()
    const created = await service.createSession(tmpdir(), false)
    await service.closeSession(created.id)
    await service.activateSession(created.id)

    await expect(service.deleteExpiredClosedSession(created.id, Date.now() + 1_000)).resolves.toBe(false)
    expect(store.get(created.id)).toMatchObject({ isOpen: true })
  })

  it('refuses a retained delete confirmed before the session reopened and closed again', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'agent-service-reclosed-'))
    let now = Date.now()
    const store = new SessionStore(path.join(directory, 'state'), () => now)
    const { service, client } = await closableService({ directory, store })
    const { id } = await service.createSession(tmpdir(), false)
    const first = await service.closeSession(id)
    await service.activateSession(id)
    now += 1_000
    await store.addMessage(id, { id: 'later', role: 'user', content: 'Keep this new work', createdAt: new Date(now).toISOString() })
    const second = await service.closeSession(id)
    expect(second.closedAt).not.toBe(first.closedAt)

    await expect(deleteRetainedSession(service, id, first.closedAt!)).rejects.toMatchObject({
      statusCode: 409, uncertainDelivery: false,
    })
    expect(store.get(id)).toMatchObject({ closedAt: second.closedAt, messages: [expect.objectContaining({ id: 'later' })] })
    expect(client.deletedSessionIds).toEqual([])
    await deleteRetainedSession(service, id, second.closedAt!)
    expect(client.deletedSessionIds).toEqual([id])
  })

  it('refuses permanent deletion behind a reopen in the owner lifecycle queue', async () => {
    const { service, store, client } = await closableService()
    const { id } = await service.createSession(tmpdir(), false)
    const closed = await service.closeSession(id)

    const reopening = service.activateSession(id)
    await expect(deleteRetainedSession(service, id, closed.closedAt!)).rejects.toMatchObject({ statusCode: 409 })
    await reopening

    expect(store.get(id)).toMatchObject({ isOpen: true })
    expect(client.deletedSessionIds).toEqual([])
  })

  it('acknowledges a retained delete retry from its durable retirement record without deleting twice', async () => {
    const { directory, service, client } = await closableService()
    const { id } = await service.createSession(tmpdir(), false)
    const closed = await service.closeSession(id)
    await deleteRetainedSession(service, id, closed.closedAt!)
    expect(client.deletedSessionIds).toEqual([id])
    await service.stop()

    const restarted = await closableService({ directory })
    await expect(deleteRetainedSession(restarted.service, id, closed.closedAt!)).resolves.toBeUndefined()
    expect(restarted.client.deletedSessionIds).toEqual([])
  })

  it('does not acknowledge deletion of an identity whose replacement still owns its metadata', async () => {
    const { service, store, client } = await closableService()
    const current = await service.createSession(tmpdir(), false)
    const previousId = randomUUID()
    const replacement = await store.create({ ...current, id: randomUUID(), replacedSessionIds: [previousId] })

    await expect(deleteRetainedSession(service, previousId, current.updatedAt)).rejects.toMatchObject({ statusCode: 409 })
    expect(store.get(replacement.id)?.replacedSessionIds).toEqual([previousId])
    expect(client.deletedSessionIds).toEqual([])
  })

  it('still deletes a session permanently, closed or not', async () => {
    const { directory, service, store } = await closableService({ terminal: { has: async () => false } })
    const created = await service.createSession(directory, true)
    const files = await sessionState(directory, created.id)
    await service.closeSession(created.id)

    await service.deleteSession(created.id)

    expect(store.get(created.id)).toBeUndefined()
    expect(existsSync(files)).toBe(false)
  })
})

describe('SessionEventProjection.placeOf', () => {
  const event = (type: string, index: number, carried = false) => Object.assign(
    { type, id: `${type}-${index}`, parentId: null, timestamp: new Date(1_000 + index).toISOString(), data: {} },
    carried ? { [CARRIED_FROM_BEFORE_WINDOW]: true } : {},
  ) as SessionEvent
  const placed = (events: SessionEvent[], id: string) => {
    const projection = new SessionEventProjection()
    projection.takeIn(events)
    return projection.placeOf(id, events)
  }

  it('places an event by its ID in the contiguous part only', () => {
    const events = [event('assistant.turn_start', 0, true), event('assistant.turn_end', 1), event('session.idle', 2)]

    expect(placed(events, 'session.idle-2')).toBe(2)
    expect(placed(events, 'assistant.turn_end-1')).toBe(1)
    // Carried from before the window: what followed it there is gone.
    expect(placed(events, 'assistant.turn_start-0')).toBeUndefined()
    expect(placed(events, 'gone-7')).toBeUndefined()
  })

  it('finds an event logged after it was first looked for', () => {
    const events = [event('session.start', 0), event('assistant.turn_start', 1)]
    const projection = new SessionEventProjection()
    projection.takeIn(events)
    expect(projection.placeOf('assistant.turn_end-2', events)).toBeUndefined()

    const grown = [...events, event('assistant.turn_end', 2)]
    projection.takeIn(grown)

    expect(projection.placeOf('assistant.turn_end-2', grown)).toBe(2)
  })

  it('places an empty log before every event only in a log read from its start', () => {
    expect(placed([event('session.start', 0), event('assistant.turn_start', 1)], '')).toBe(-1)
    expect(placed([event('session.start', 0, true), event('assistant.turn_start', 1)], '')).toBeUndefined()
    expect(placed([event('assistant.turn_start', 1)], '')).toBeUndefined()
  })
})

describe('foregroundTurnOpen', () => {
  const event = (type: string, agentId?: string): SessionEvent =>
    ({ type, ...(agentId ? { agentId } : {}), data: {} }) as unknown as SessionEvent

  it.each([
    ['a turn has started', ['assistant.turn_start'], true],
    ['a permission was answered mid-turn', ['assistant.turn_start', 'permission.requested', 'permission.completed'], true],
    ['tools run inside the turn', ['assistant.turn_start', 'tool.execution_start', 'tool.execution_complete'], true],
    ['nothing has happened', [], false],
    ['the turn ended', ['assistant.turn_start', 'assistant.turn_end'], false],
    ['the turn was interrupted', ['assistant.turn_start', 'abort'], false],
    ['a permission is waiting', ['assistant.turn_start', 'permission.requested'], false],
    ['the session shut down', ['assistant.turn_start', 'session.shutdown'], false],
    ['a new process resumed it', ['assistant.turn_start', 'session.resume', 'user.message'], false],
    ['a new process started it', ['assistant.turn_start', 'session.start'], false],
  ])('answers whether a foreground turn is open when %s', (_name, types, open) => {
    expect(foregroundTurnOpen(types.map((type) => event(type)))).toBe(open)
  })

  it('does not count background agents as the foreground turn', () => {
    expect(
      foregroundTurnOpen([
        event('assistant.turn_start'),
        event('subagent.started', 'agent-1'),
        event('assistant.turn_end'),
        event('assistant.turn_start', 'agent-1'),
      ]),
    ).toBe(false)
  })

  it.each(['session.start', 'session.resume'])('keeps the root turn open through an agent\'s %s', (type) => {
    expect(foregroundTurnOpen([event('assistant.turn_start'), event(type, 'agent-1')])).toBe(true)
  })
})

describe('statusFromEvents', () => {
  const event = (
    type: string,
    agentId?: string,
  ): SessionEvent =>
    ({
      type,
      ...(agentId ? { agentId } : {}),
      data: {},
    }) as unknown as SessionEvent

  it('keeps a session running while a background agent is still working', () => {
    // The turn ends as soon as the agents are launched: their work carries on
    // afterwards, and the session is still doing it.
    expect(
      statusFromEvents([
        event('assistant.turn_start'),
        event('subagent.started', 'agent-1'),
        event('subagent.started', 'agent-2'),
        event('assistant.turn_end'),
        event('subagent.completed', 'agent-1'),
      ]),
    ).toBe('running')
  })

  it('goes idle when a background agent fails rather than completes', () => {
    // Failing ends an agent too. Tracking only completions would leave the
    // session running for good after one failed.
    expect(
      statusFromEvents([
        event('assistant.turn_start'),
        event('subagent.started', 'agent-1'),
        event('assistant.turn_end'),
        event('subagent.failed', 'agent-1'),
      ]),
    ).toBe('idle')
  })

  it('goes idle once every background agent has finished', () => {
    expect(
      statusFromEvents([
        event('assistant.turn_start'),
        event('subagent.started', 'agent-1'),
        event('assistant.turn_end'),
        event('subagent.completed', 'agent-1'),
      ]),
    ).toBe('idle')
  })

  it('does not keep a stopped session running for agents it was waiting on', () => {
    expect(
      statusFromEvents([
        event('subagent.started', 'agent-1'),
        event('assistant.turn_end'),
        event('abort'),
      ]),
    ).toBe('idle')
  })

  it.each(['session.start', 'session.resume'])(
    'resets stale foreground and background state when a process emits %s',
    (type) => {
      expect(
        statusFromEvents([
          event('assistant.turn_start'),
          event('subagent.started', 'agent-1'),
          event('session.error'),
          event(type),
        ]),
      ).toBe('idle')
    },
  )

  it('still reports a question rather than the agents behind it', () => {
    expect(
      statusFromEvents([
        event('subagent.started', 'agent-1'),
        event('assistant.turn_end'),
        event('permission.requested'),
      ]),
    ).toBe('waiting')
  })

  describe('after a turn that returned nothing', () => {
    // A steer typed over a foreground command makes Copilot move the command
    // to the background and tell the model to wait for it, so the turn that
    // reads the steer often ends without a word and Copilot logs this notice.
    // Shapes as recorded from Copilot CLI 1.0.107.
    const emptyReply = 'No response was returned. Send your message again to retry.'
    let sequence = 0
    const logged = (
      type: string,
      data: Record<string, unknown> = {},
      agentId?: string,
    ): SessionEvent =>
      ({
        id: `event-${(sequence += 1)}`,
        timestamp: new Date(Date.UTC(2026, 10, 10, 15, 13, sequence)).toISOString(),
        type,
        ...(agentId ? { agentId } : {}),
        data,
      }) as unknown as SessionEvent
    const failed = (message = emptyReply, errorType = 'query') =>
      logged('session.error', { errorType, message })
    const silentTurn = () => [
      logged('assistant.turn_start'),
      logged('user.message', { content: 'steer' }),
      logged('assistant.message', { content: '' }),
      logged('assistant.turn_end'),
    ]
    const shellMovedByASteer = () => [
      logged('assistant.turn_start'),
      logged('tool.execution_start', {
        toolCallId: 'call-1',
        toolName: 'bash',
        arguments: { command: 'sleep 40', mode: 'sync' },
      }),
      logged('tool.execution_complete', {
        toolCallId: 'call-1',
        success: true,
        result: {
          content:
            '<command with shellId: 0 moved to background by the user. You will be automatically notified when it completes.>',
          structuredContent: { shellId: '0' },
        },
      }),
      logged('assistant.turn_end'),
      ...silentTurn(),
    ]
    const shellCompleted = () =>
      logged('system.notification', {
        kind: { type: 'shell_completed', shellId: '0', exitCode: 0 },
      })

    it('is not an error while the command it is waiting on still runs', () => {
      // Shown as an error until the command finished, when its completion
      // starts the turn that answers the steer. Retrying, as the notice says,
      // would send the steer twice.
      expect(statusFromEvents([...shellMovedByASteer(), failed()])).toBe('idle')
    })

    it('does not turn into an error when that command finishes', () => {
      const events = [...shellMovedByASteer(), failed(), shellCompleted()]

      expect(statusFromEvents(events)).toBe('idle')
      expect(statusFromEvents([...events, logged('assistant.turn_start')])).toBe('running')
    })

    it('stays running while a background agent works', () => {
      expect(
        statusFromEvents([
          logged('assistant.turn_start'),
          logged('subagent.started', {}, 'agent-1'),
          logged('assistant.turn_end'),
          ...silentTurn(),
          failed(),
        ]),
      ).toBe('running')
    })

    it('is an error when nothing is left running to answer it', () => {
      expect(statusFromEvents([...silentTurn(), failed()])).toBe('error')
      expect(
        statusFromEvents([
          ...shellMovedByASteer(),
          failed(),
          shellCompleted(),
          ...silentTurn(),
          failed(),
        ]),
      ).toBe('error')
    })

    it.each([
      [
        'a prompt too large for the model',
        "No response was returned because static system messages and tool definitions exceed this model's context budget.",
        'query',
      ],
      [
        'another notice with the same opening',
        'No response was returned. The model is unavailable.',
        'query',
      ],
      ['another failure', 'Follow-up disconnected', 'runtime'],
      ['the same words from another source', emptyReply, 'runtime'],
    ])('still reports %s while background work runs', (_name, message, errorType) => {
      expect(statusFromEvents([...shellMovedByASteer(), failed(message, errorType)])).toBe('error')
    })
  })
})
