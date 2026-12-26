import { randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import type { Query } from '@anthropic-ai/claude-agent-sdk'
import type { SessionEvent } from '@github/copilot-sdk'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { SessionDetail, UserInputReplyInput } from '../shared/contracts.js'
import { AgentService, type CopilotClientLike, type CopilotSessionLike } from './agent-service.js'
import { ClaudeAgentService, type ClaudeSdk } from './claude-agent-service.js'
import { SessionStore } from './session-store.js'
import { terminalFormReplyBudget, TerminalFormReplyError } from './terminal-session.js'

vi.mock('node:fs/promises', async (importOriginal) => {
  const fs = await importOriginal<typeof import('node:fs/promises')>()
  return {
    ...fs,
    writeFile: vi.fn(fs.writeFile),
    rename: vi.fn(fs.rename),
  }
})

const disk = await vi.importActual<typeof import('node:fs/promises')>(
  'node:fs/promises',
)
const fixtures: {
  directory: string
  service: AgentService | ClaudeAgentService
}[] = []
const releases: (() => void)[] = []
const sessionId = 'reply-session'

function answer(value: string): UserInputReplyInput {
  return { answer: value, wasFreeform: false }
}

async function fixture(provider: 'copilot' | 'claude') {
  const directory = path.resolve('graphify/.cache', `reply-durability-${randomUUID()}`)
  await mkdir(directory, { recursive: true })
  const store = new SessionStore(directory)
  await store.initialize()
  await store.create({
    id: sessionId,
    provider,
    cwd: directory,
    title: 'Reply durability',
    updatedAt: '2026-09-06T00:00:00.000Z',
    status: 'running',
    isOpen: true,
    messages: [],
    runtime: { allowAllPermissions: false },
  }, { backend: 'sdk' })
  return {
    directory,
    store,
    contents: () => readFile(path.join(directory, 'state.json'), 'utf8'),
  }
}

async function copilotFixture() {
  const setup = await fixture('copilot')
  const client: CopilotClientLike = {
    start: vi.fn(async () => {}),
    stop: vi.fn(async () => []),
    createSession: vi.fn(),
    resumeSession: vi.fn(),
    listSessions: vi.fn(async () => []),
    deleteSession: vi.fn(async () => {}),
    rpc: {
      commands: { list: vi.fn(async () => ({ commands: [] })) },
      models: { list: vi.fn(async () => ({ models: [] })) },
    },
  }
  const service = new AgentService(
    setup.store,
    client,
    async () => [],
    async () => {},
    async () => [],
    async () => undefined,
    {
      has: vi.fn(async () => false),
      send: vi.fn(async () => false),
      cancel: vi.fn(async () => false),
    },
  )
  ownPrompt(service)
  fixtures.push({ directory: setup.directory, service })
  return { ...setup, service }
}

async function terminalFormFixture() {
  const setup = await copilotFixture()
  const requestId = 'persisted-user-input:form-call'
  await setup.store.update(sessionId, (session) => {
    session.status = 'waiting'
    session.pendingUserInput = {
      requestId, question: 'Confirm the full synthetic question?', choices: [], allowFreeform: false,
      form: { fields: [{ name: 'confirm', title: 'Confirm', type: 'boolean', required: true }] },
    }
  })
  const terminal = setup.service['terminalController']
  terminal.has = vi.fn(async () => true)
  const fill = vi.fn(async () => true)
  const dismiss = vi.fn(async () => true)
  terminal.fillUserInputForm = fill
  terminal.dismissUserInput = dismiss
  const complete = vi.fn(async () => false)
  setup.service['isToolCallComplete'] = complete
  const input = { answer: '{"confirm":true}', wasFreeform: false, values: { confirm: true } }
  const reply = (value: UserInputReplyInput = input) => setup.service.replyUserInput(sessionId, requestId, value)
  return { ...setup, terminal, fill, dismiss, complete, requestId, input, reply }
}

async function fallbackFormFixture() {
  const f = await terminalFormFixture()
  f.fill.mockResolvedValue(false)
  const wait = vi.fn(async () => false)
  f.service['waitForToolCompletion'] = wait
  // Write-ahead (#1083): the answer is saved on the card, and the clear of the
  // card queues it; the wakes are stubbed so nothing is typed here.
  const service = f.service as never as { resumeQueueAfterMutation: () => void, wakeDeferredQueue: () => void }
  vi.spyOn(service, 'resumeQueueAfterMutation').mockImplementation(() => {})
  vi.spyOn(service, 'wakeDeferredQueue').mockImplementation(() => {})
  const clear = f.store.clearPendingRequest.bind(f.store)
  const release = vi.spyOn(f.store, 'clearPendingRequest')
  const queued = () => f.store.get(sessionId)?.queuedPrompts?.map((prompt) => prompt.content) ?? []
  return { ...f, wait, clear, release, queued }
}

const emptyComposer = [
  '╭──────────────────────────────╮',
  '│ > Type a message…             │',
  '╰──────────────────────────────╯',
].join('\n')
const workingComposer = `${emptyComposer}\n ◉ Working · esc interrupt`
const retainedAnswer = 'Answering the question you just asked, from the Agentic Remote app:\n- confirm: true'

// The card outlived its terminal form: the parser no longer finds the form,
// and tmux shows an empty composer. Delivery runs the real send path.
async function staleFormFixture() {
  const f = await terminalFormFixture()
  f.fill.mockResolvedValue(false)
  f.dismiss.mockResolvedValue(false)
  const wait = vi.fn(async () => false)
  f.service['waitForToolCompletion'] = wait
  const capture = vi.fn(async (_id: string) => emptyComposer)
  const inputReady = vi.fn(async (_id: string) => true)
  f.terminal.capture = capture
  f.terminal.inputReady = inputReady
  const cardAtSend: (string | undefined)[] = []
  const send = vi.mocked(f.terminal.send).mockImplementation(async () => {
    cardAtSend.push(f.store.get(sessionId)?.pendingUserInput?.requestId)
    return true
  })
  f.service['terminalTurnOpen'] = vi.fn(async () => false)
  f.service['waitForTerminalEventLog'] = vi.fn(async () => true)
  f.service['awaitTranscriptEcho'] = vi.fn()
  return { ...f, wait, capture, inputReady, send, cardAtSend }
}

async function claudeFixture() {
  const setup = await fixture('claude')
  const sdk: ClaudeSdk = {
    query: vi.fn(),
    deleteSession: vi.fn(async () => {}),
    getSessionInfo: vi.fn(async () => undefined),
    renameSession: vi.fn(async () => {}),
  }
  const service = new ClaudeAgentService(setup.store, '/bin/true', sdk)
  ownPrompt(service)
  fixtures.push({ directory: setup.directory, service })
  return { ...setup, service, sdk }
}

function holdCompletion() {
  let finish = () => {}
  const done = new Promise<void>((resolve) => { finish = resolve })
  releases.push(finish)
  return { done, finish }
}

async function assistantFixture(store: SessionStore) {
  const assistantId = randomUUID()
  await store.update(sessionId, (session) => {
    session.messages.push({
      id: assistantId, role: 'assistant', content: '',
      createdAt: '2026-09-06T00:00:00.000Z', streaming: true,
    })
  })
  return assistantId
}

function ownPrompt(service: AgentService | ClaudeAgentService) {
  if (service instanceof AgentService) {
    const owner = { assistantMessageId: randomUUID() }
    service['activePrompts'].set(sessionId, owner)
    return owner
  }
  const owner = {
    abortController: new AbortController(),
    query: (async function* () {})() as unknown as Query,
    resourceOwner: Symbol(),
    resourceReads: service['resourceReads'],
    done: Promise.resolve(),
    finish: () => {},
  }
  service['active'].set(sessionId, owner)
  return owner
}

function releasePrompt(service: AgentService | ClaudeAgentService) {
  if (service instanceof AgentService) service['activePrompts'].delete(sessionId)
  else service['active'].delete(sessionId)
}

async function copilotRunFixture(outcome: 'idle' | 'error' = 'idle') {
  const setup = await copilotFixture()
  const assistantId = await assistantFixture(setup.store)
  const provider = holdCompletion()
  setup.service['activePrompts'].set(sessionId, { assistantMessageId: assistantId })
  const runtime: CopilotSessionLike = {
    sessionId,
    on: () => () => {},
    getEvents: async () => [],
    abort: async () => { provider.finish() },
    disconnect: async () => {},
    rpc: {
      commands: { list: async () => ({ commands: [] }), invoke: vi.fn(), enqueue: vi.fn() },
      name: { set: async () => {} },
      model: {
        getCurrent: async () => ({ modelId: 'fixture' }),
        switchTo: async () => ({ modelId: 'fixture' }),
      },
      mode: { set: async () => ({ status: 'applied', modelChanged: false }) },
    },
    sendAndWait: async () => {
      await provider.done
      if (outcome === 'error') throw new Error('Provider failed')
      return undefined
    },
  }
  const finished = setup.service['runPrompt'](runtime, 'fixture', assistantId)
    .catch((error: unknown) => error)
  return { ...setup, provider, finished }
}

async function claudeRunFixture() {
  const setup = await claudeFixture()
  const assistantId = await assistantFixture(setup.store)
  const provider = holdCompletion()
  releasePrompt(setup.service)
  vi.mocked(setup.sdk.query).mockImplementation(() =>
    (async function* () { await provider.done; yield* [] })() as unknown as Query)
  const finished = setup.service['runQuery'](sessionId, 'fixture', assistantId)
    .catch((error: unknown) => error)
  await vi.waitFor(() => expect(setup.service['active'].has(sessionId)).toBe(true))
  return { ...setup, provider, finished }
}

async function copilotRequest(
  service: AgentService,
  kind: 'permission' | 'input' | 'elicitation',
) {
  const response = kind === 'permission'
    ? service['requestPermission'](sessionId, {
        kind: 'shell',
        fullCommandText: 'echo fixture',
        intention: 'Run fixture',
        commands: [],
        possiblePaths: [],
        possibleUrls: [],
        hasWriteFileRedirection: false,
        canOfferSessionApproval: false,
      })
    : kind === 'input'
      ? service['requestUserInput'](sessionId, {
          question: 'Choose a direction',
          choices: ['Left', 'Right'],
          allowFreeform: false,
        })
      : service['requestElicitation']({
          sessionId,
          mode: 'form',
          message: 'Choose a direction',
          requestedSchema: {
            type: 'object',
            properties: {
              direction: { type: 'string' },
              detail: { type: 'string' },
            },
            required: ['direction'],
          },
        })
  await service.store.readAfterWrites(sessionId)
  const stored = service.store.get(sessionId)!
  const requestId = (kind === 'permission'
    ? stored.pendingPermission
    : stored.pendingUserInput)!.requestId
  const resolve = kind === 'permission'
    ? vi.spyOn(service['permissions'].get(requestId)!, 'resolve')
    : kind === 'input'
      ? vi.spyOn(service['userInputs'].get(requestId)!, 'resolve')
      : vi.spyOn(service['elicitations'].get(requestId)!, 'resolve')
  const reply = (choice = 'Left') => kind === 'permission'
    ? service.replyPermission(sessionId, requestId, choice === 'Left' ? 'allow-once' : 'reject')
    : service.replyUserInput(sessionId, requestId, {
        ...answer(choice),
        ...(kind === 'elicitation' ? { values: { direction: choice } } : {}),
      })
  return { requestId, response, resolve, reply }
}

async function claudeQuestions(service: ClaudeAgentService, count = 2, multiSelect = false) {
  const questions = ['First?', 'Second?', 'Third?'].slice(0, count).map((question) => ({
    question,
    options: [{ label: 'Left' }, { label: 'Right' }],
    multiSelect,
  }))
  const response = service['canUseTool'](sessionId, 'AskUserQuestion', { questions })
  await service.store.readAfterWrites(sessionId)
  const requestId = service.store.get(sessionId)!.pendingUserInput!.requestId
  const resolve = vi.spyOn(service['userInputs'].get(requestId)!, 'resolve')
  return { requestId, response, resolve }
}

async function claudeRequest(service: ClaudeAgentService, kind: 'permission' | 'input') {
  if (kind === 'input') {
    const pending = await claudeQuestions(service, 1)
    return {
      ...pending,
      reply: (choice = 'Left') => service.replyUserInput(sessionId, pending.requestId, answer(choice)),
    }
  }
  const response = service['canUseTool'](sessionId, 'Bash', { command: 'echo fixture' })
  await service.store.readAfterWrites(sessionId)
  const requestId = service.store.get(sessionId)!.pendingPermission!.requestId
  const resolve = vi.spyOn(service['permissions'].get(requestId)!, 'resolve')
  return {
    requestId,
    response,
    resolve,
    reply: (choice = 'Left') =>
      service.replyPermission(sessionId, requestId, choice === 'Left' ? 'allow-once' : 'deny'),
  }
}

function holdWrite() {
  let start = () => {}
  let finish = () => {}
  let fail: (error: unknown) => void = () => {}
  const started = new Promise<void>((resolve) => { start = resolve })
  const gate = new Promise<void>((resolve, reject) => {
    finish = resolve
    fail = reject
  })
  releases.push(finish)
  vi.mocked(writeFile).mockImplementationOnce(async (...args) => {
    start()
    await gate
    return disk.writeFile(...args)
  })
  return { started, finish, fail }
}

function refuseSdkSettlement(message = 'disk full') {
  vi.mocked(rename).mockImplementationOnce(disk.rename)
    .mockRejectedValueOnce(new Error(message))
}

async function nextTick() {
  await new Promise<void>((resolve) => setImmediate(resolve))
}

function requestInput(service: AgentService | ClaudeAgentService) {
  return service instanceof AgentService
    ? service['requestUserInput'](sessionId, {
        question: 'Choose', choices: ['Left', 'Right'], allowFreeform: false,
      })
    : service['canUseTool'](sessionId, 'AskUserQuestion', {
        questions: [{ question: 'Choose', options: [{ label: 'Left' }, { label: 'Right' }] }],
      })
}

beforeEach(() => {
  vi.mocked(writeFile).mockReset().mockImplementation(disk.writeFile)
  vi.mocked(rename).mockReset().mockImplementation(disk.rename)
})

afterEach(async () => {
  vi.useRealTimers()
  releases.splice(0).forEach((release) => release())
  for (const { directory, service } of fixtures.splice(0)) {
    await Promise.allSettled([service.stop()])
    await Promise.allSettled([service.store.flush()])
    await rm(directory, { recursive: true, force: true })
  }
  vi.restoreAllMocks()
})

describe('Reply durability regressions', () => {
  it('retains the accepted terminal answer across restoration and confirmation-write failures', async () => {
    const f = await terminalFormFixture()
    const notices: string[] = []
    f.service.on('event', (event) => {
      if (event.type === 'error') notices.push(event.message)
    })
    f.fill.mockRejectedValueOnce(new TerminalFormReplyError(
      'The terminal reply was submitted, but size restoration failed', 'submitted',
    ))
    vi.mocked(rename).mockRejectedValueOnce(new Error('disk full'))

    await expect(f.reply()).rejects.toMatchObject({
      statusCode: 503, message: expect.stringContaining('reply was accepted'),
    })
    expect(f.fill).toHaveBeenCalledOnce()
    expect(f.dismiss).not.toHaveBeenCalled()
    expect(f.terminal.send).not.toHaveBeenCalled()
    expect(notices).toContain('The terminal reply was submitted, but size restoration failed')

    await expect(f.reply()).resolves.toMatchObject({ pendingUserInput: undefined })
    expect(f.fill).toHaveBeenCalledOnce()
  })

  it('does not dismiss, resend, or claim non-delivery after an uncertain terminal Enter', async () => {
    const f = await terminalFormFixture()
    f.fill.mockRejectedValueOnce(new TerminalFormReplyError(
      'The terminal reply may have been submitted; do not resend it', 'uncertain',
    ))
    await expect(f.reply()).rejects.toMatchObject({ uncertainDelivery: true })
    await expect(f.reply()).rejects.toMatchObject({ uncertainDelivery: true })
    await expect(f.reply({ ...f.input, values: { confirm: false } })).rejects
      .toMatchObject({ statusCode: 409, uncertainDelivery: true })
    expect(f.fill).toHaveBeenCalledOnce()
    expect(f.dismiss).not.toHaveBeenCalled()
    expect(f.terminal.send).not.toHaveBeenCalled()
    expect(f.store.get(sessionId)?.pendingUserInput?.requestId).toBe(f.requestId)

    f.complete.mockResolvedValue(true)
    await expect(f.reply()).resolves.toMatchObject({ pendingUserInput: undefined })
    expect(f.fill).toHaveBeenCalledOnce()
  })

  it('retires terminal uncertainty even when no accepted SDK reply is present', async () => {
    const f = await terminalFormFixture()
    f.fill.mockRejectedValueOnce(new TerminalFormReplyError('Unconfirmed Enter', 'uncertain'))
    await expect(f.reply()).rejects.toMatchObject({ uncertainDelivery: true })
    expect(f.service['terminalFormUncertainty'].size).toBe(1)
    f.service['forgetSdkReplies'](sessionId)
    expect(f.service['terminalFormUncertainty'].size).toBe(0)
  })

  it.each(['uncertain error', 'completion timeout', 'cleanup error'] as const)(
    'continues the original fallback answer once after a delayed dismissal %s', async (failure) => {
      const f = await fallbackFormFixture()
      if (failure !== 'completion timeout') {
        f.dismiss.mockRejectedValueOnce(new TerminalFormReplyError(
          'Synthetic fallback dismissal', failure === 'cleanup error' ? 'submitted' : 'uncertain',
        ))
      }
      await expect(f.reply()).rejects.toMatchObject({ uncertainDelivery: true })
      await expect(f.reply()).rejects.toMatchObject({ uncertainDelivery: true })
      await expect(f.reply({ ...f.input, values: { confirm: false } })).rejects
        .toMatchObject({ statusCode: 409, uncertainDelivery: true })
      expect(f.queued()).toEqual([])

      f.complete.mockResolvedValue(true)
      await expect(f.reply()).resolves.toMatchObject({ pendingUserInput: undefined })
      expect(f.queued()).toEqual([retainedAnswer])
      expect(f.dismiss).toHaveBeenCalledExactlyOnceWith(sessionId, {
        question: 'Confirm the full synthetic question?', fields: ['Confirm'],
      }, 'decline', { deadline: expect.any(Number) })
      expect(f.fill).toHaveBeenCalledOnce()
      await expect(f.reply()).rejects.toThrow('no longer pending')
      expect(f.queued()).toEqual([retainedAnswer])
    },
  )

  it('continues a retained answer after the form parser misses a transition to an empty ready composer', async () => {
    const f = await staleFormFixture()

    await expect(f.reply()).resolves.toMatchObject({ pendingUserInput: undefined })

    expect(f.dismiss).toHaveBeenCalledOnce()
    expect(f.wait).not.toHaveBeenCalled()
    expect(f.inputReady).toHaveBeenCalledOnce()
    expect(f.send).toHaveBeenCalledExactlyOnceWith(sessionId, retainedAnswer, false, { idleOnly: true, confirm: expect.any(Function) })
    // Held until the terminal accepted the answer, so nothing could dispatch ahead of it.
    expect(f.cardAtSend).toEqual([f.requestId])
    expect(f.service['terminalFormContinuations'].size).toBe(0)
    // Typed directly, so the saved copy was withdrawn and the clear queues nothing.
    expect(f.store.get(sessionId)?.queuedPrompts ?? []).toEqual([])
    await expect(f.reply()).rejects.toThrow('no longer pending')
    expect(f.send).toHaveBeenCalledOnce()
  })

  it('does not send a continuation when the missed form completes before the empty-composer fallback', async () => {
    const f = await staleFormFixture()
    f.dismiss.mockImplementation(async () => {
      f.complete.mockResolvedValue(true)
      return false
    })

    await expect(f.reply()).resolves.toMatchObject({ pendingUserInput: undefined })

    expect(f.dismiss).toHaveBeenCalledOnce()
    expect(f.inputReady).toHaveBeenCalledOnce()
    expect(f.send).not.toHaveBeenCalled()
    expect(f.service['terminalFormContinuations'].size).toBe(0)
  })

  it('types nothing and drops the continuation when withdrawing the saved answer of a stale form fails', async () => {
    const f = await staleFormFixture()
    const save = f.store.saveAnswer.bind(f.store)
    vi.spyOn(f.store, 'saveAnswer').mockImplementation(async (id, request, content) => {
      if (content === undefined) throw new Error('disk full')
      return save(id, request, content)
    })

    await expect(f.reply()).rejects.toThrow('disk full')

    expect(f.send).not.toHaveBeenCalled()
    expect(f.service['terminalFormContinuations'].size).toBe(0)
    expect(f.service['answeredPersistedInputs'].has(sessionId)).toBe(false)
    expect(f.store.get(sessionId)?.pendingUserInput?.savedAnswer?.content).toBe(retainedAnswer)
  })

  it('does not send a continuation when the missed form completes after the readiness probe', async () => {
    const f = await staleFormFixture()
    f.inputReady.mockImplementation(async () => {
      f.complete.mockResolvedValue(true)
      return true
    })

    await expect(f.reply()).resolves.toMatchObject({ pendingUserInput: undefined })

    expect(f.send).not.toHaveBeenCalled()
    expect(f.service['terminalFormContinuations'].size).toBe(0)
  })

  it.each([
    ['a terminal draft', [
      '╭──────────────────────────────╮',
      '│ > Keep this terminal draft    │',
      '╰──────────────────────────────╯',
    ].join('\n'), true],
    ['a non-ready composer', emptyComposer, false],
    ['a visible form the parser missed', [
      'Confirm the full synthetic question?',
      '  Confirm  [ ] yes',
      '  Enter to submit · Esc to cancel',
    ].join('\n'), false],
  ] as const)('rejects a stale form answer when tmux has %s', async (_state, pane, ready) => {
    const f = await staleFormFixture()
    f.capture.mockResolvedValue(pane)
    f.inputReady.mockResolvedValue(ready)

    await expect(f.reply()).rejects.toMatchObject({
      message: expect.stringContaining('still showing its prompt'),
      statusCode: 409,
      uncertainDelivery: false,
    })

    expect(f.store.get(sessionId)?.pendingUserInput?.requestId).toBe(f.requestId)
    // A definite refusal withdraws the saved answer, so a later clear queues nothing.
    expect(f.store.get(sessionId)?.pendingUserInput?.savedAnswer).toBeUndefined()
    expect(f.send).not.toHaveBeenCalled()
    expect(f.service['terminalFormContinuations'].size).toBe(0)
    expect(f.service['answeredPersistedInputs'].has(sessionId)).toBe(false)
  })

  it.each([
    ['rejects', () => Promise.reject(new Error('capture failed'))],
    ['hangs past the reply budget', () => new Promise<string>(() => {})],
  ] as const)('keeps the question retryable when the readiness probe %s', async (_failure, probe) => {
    const f = await staleFormFixture()
    f.capture.mockImplementationOnce(probe)
    const realNow = Date.now
    // Spend the reply budget in the dismissal so a hung probe is cut short.
    f.dismiss.mockImplementationOnce(async () => {
      const shifted = realNow() + terminalFormReplyBudget(1) - 50
      vi.spyOn(Date, 'now').mockImplementation(() => shifted)
      return false
    })
    const started = realNow()
    try {
      await expect(f.reply()).rejects.toMatchObject({ statusCode: 409, uncertainDelivery: false })
    } finally {
      vi.mocked(Date.now).mockRestore?.()
    }
    expect(realNow() - started).toBeLessThan(2_000)
    expect(f.send).not.toHaveBeenCalled()
    expect(f.service['terminalFormContinuations'].size).toBe(0)
    expect(f.store.get(sessionId)?.pendingUserInput?.requestId).toBe(f.requestId)

    await expect(f.reply()).resolves.toMatchObject({ pendingUserInput: undefined })
    expect(f.send).toHaveBeenCalledExactlyOnceWith(sessionId, retainedAnswer, false, { idleOnly: true, confirm: expect.any(Function) })
  })

  it('bounds the read-only readiness probe by the reply deadline', async () => {
    const f = await staleFormFixture()
    f.capture.mockImplementation(() => new Promise<string>(() => {}))
    const started = Date.now()
    await expect(f.service['terminalHasEmptyReadyComposer'](sessionId, started + 30)).resolves.toBe(false)
    expect(Date.now() - started).toBeLessThan(1_000)
    await expect(f.service['terminalHasEmptyReadyComposer'](sessionId, started - 1)).resolves.toBe(false)
  })

  it('refuses instead of steering when a turn starts between the probe and delivery', async () => {
    const f = await staleFormFixture()
    // Idle for the stale-card probe, working by the time delivery inspects it.
    f.capture.mockResolvedValueOnce(emptyComposer).mockResolvedValue(workingComposer)

    await expect(f.reply()).rejects.toMatchObject({ statusCode: 409, uncertainDelivery: false })

    expect(f.send).not.toHaveBeenCalled()
    expect(f.store.get(sessionId)?.pendingUserInput?.requestId).toBe(f.requestId)
    expect(f.service['terminalFormContinuations'].size).toBe(0)

    f.capture.mockResolvedValue(emptyComposer)
    await expect(f.reply()).resolves.toMatchObject({ pendingUserInput: undefined })
    expect(f.send).toHaveBeenCalledOnce()
  })

  it.each([
    ['a draft', () => Object.assign(new Error('The terminal already has unsent text or a pending paste.'), {
      statusCode: 409, uncertainDelivery: false, terminalDraftConflict: true,
    })],
    ['a turn', () => Object.assign(new Error('The terminal started working before queued delivery; nothing was sent'), {
      statusCode: 409,
    })],
    ['a form', () => Object.assign(new Error('The terminal is waiting for user input. Answer it before sending a message.'), {
      statusCode: 409,
    })],
  ] as const)('keeps the question when the terminal lock finds %s at delivery', async (_state, refusal) => {
    const f = await staleFormFixture()
    f.send.mockRejectedValueOnce(refusal())

    await expect(f.reply()).rejects.toMatchObject({
      message: expect.stringContaining('the answer was not sent'),
      statusCode: 409,
      uncertainDelivery: false,
    })

    expect(f.send).toHaveBeenCalledOnce()
    expect(f.store.get(sessionId)?.pendingUserInput?.requestId).toBe(f.requestId)
    expect(f.service['terminalFormContinuations'].size).toBe(0)

    await expect(f.reply()).resolves.toMatchObject({ pendingUserInput: undefined })
    expect(f.send).toHaveBeenCalledTimes(2)
  })

  it.each([
    [413, 'This message is too long for the terminal (limit 20 KB). Attach it as a file instead.'],
    [422, 'The terminal did not accept this message, so nothing was typed. Shorten or edit it and try again.'],
  ] as const)('keeps the terminal\'s %s refusal of a stale answer so the reader knows what to change', async (statusCode, message) => {
    const f = await staleFormFixture()
    f.send.mockRejectedValueOnce(Object.assign(new Error(message), { statusCode, uncertainDelivery: false }))

    await expect(f.reply()).rejects.toMatchObject({ message, statusCode, uncertainDelivery: false })

    expect(f.store.get(sessionId)?.pendingUserInput?.requestId).toBe(f.requestId)
    expect(f.service['terminalFormContinuations'].size).toBe(0)
  })

  it.each([
    ['no queued prompts', []],
    ['queued prompts', [
      { id: 'queued-1', content: 'First queued follow-up', createdAt: '2026-09-06T00:00:01.000Z' },
    ]],
  ] as const)('keeps the question when the terminal declines the stale answer with %s', async (_state, queued) => {
    const f = await staleFormFixture()
    await f.store.update(sessionId, (session) => {
      session.queuedPrompts = [...queued] as never
    })
    // No turn owner: a fallthrough past the terminal would reach startMessage.
    releasePrompt(f.service)
    const start = vi.fn(async () => f.store.get(sessionId)!)
    f.service['startMessage'] = start as never
    f.send.mockResolvedValueOnce(false)

    await expect(f.reply()).rejects.toMatchObject({
      message: expect.stringContaining('the answer was not sent'),
      statusCode: 409,
      uncertainDelivery: false,
    })

    expect(f.send).toHaveBeenCalledOnce()
    expect(start).not.toHaveBeenCalled()
    expect(f.store.get(sessionId)?.pendingUserInput?.requestId).toBe(f.requestId)
    expect(f.store.get(sessionId)?.queuedPrompts?.map((prompt) => prompt.id))
      .toEqual(queued.map((prompt) => prompt.id))
    expect(f.service['terminalFormContinuations'].size).toBe(0)
  })

  it('never resends a stale answer whose terminal delivery is uncertain', async () => {
    const f = await staleFormFixture()
    f.send.mockRejectedValueOnce(Object.assign(new Error('paste outcome unknown'), {
      statusCode: 500, uncertainDelivery: true,
    }))

    await expect(f.reply()).rejects.toMatchObject({ uncertainDelivery: true })
    await expect(f.reply()).rejects.toMatchObject({ uncertainDelivery: true })
    await expect(f.reply({ ...f.input, values: { confirm: false } })).rejects
      .toMatchObject({ statusCode: 409, uncertainDelivery: true })

    expect(f.send).toHaveBeenCalledOnce()
    // The answer may be in the terminal; the card no longer invites a second copy.
    expect(f.store.get(sessionId)?.pendingUserInput).toBeUndefined()
  })

  it('keeps the question when the service stops before the stale answer is admitted', async () => {
    const f = await staleFormFixture()
    vi.spyOn(f.service['admissions'], 'run').mockRejectedValueOnce(
      Object.assign(new Error('The session service is stopping'), { statusCode: 503 }),
    )

    await expect(f.reply()).rejects.toMatchObject({ statusCode: 503, uncertainDelivery: false })

    expect(f.send).not.toHaveBeenCalled()
    expect(f.store.get(sessionId)?.pendingUserInput?.requestId).toBe(f.requestId)
    expect(f.service['terminalFormContinuations'].size).toBe(0)
  })

  it('re-clears the card on retry when an uncertain stale answer could not clear it', async () => {
    const f = await staleFormFixture()
    f.send.mockRejectedValueOnce(Object.assign(new Error('paste outcome unknown'), {
      statusCode: 500, uncertainDelivery: true,
    }))
    vi.spyOn(f.store, 'clearPendingRequest').mockRejectedValueOnce(new Error('disk full'))

    await expect(f.reply()).rejects.toMatchObject({ uncertainDelivery: true })
    expect(f.store.get(sessionId)?.pendingUserInput?.requestId).toBe(f.requestId)

    await expect(f.reply()).rejects.toMatchObject({ uncertainDelivery: true })
    expect(f.store.get(sessionId)?.pendingUserInput).toBeUndefined()
    expect(f.send).toHaveBeenCalledOnce()
  })

  it('only clears the card on retry after the delivered answer could not clear it', async () => {
    const f = await staleFormFixture()
    const clear = vi.spyOn(f.store, 'clearPendingRequest')
      .mockRejectedValueOnce(new Error('disk full'))

    await expect(f.reply()).rejects.toMatchObject({
      message: expect.stringContaining('will not be sent again'), uncertainDelivery: true,
    })
    expect(f.store.get(sessionId)?.pendingUserInput?.requestId).toBe(f.requestId)

    await expect(f.reply()).resolves.toMatchObject({ pendingUserInput: undefined })
    expect(f.send).toHaveBeenCalledOnce()
    expect(clear).toHaveBeenCalledTimes(2)
    expect(f.service['terminalFormContinuations'].size).toBe(0)
  })

  it('refuses when a permission arrives before the stale answer is delivered', async () => {
    const f = await staleFormFixture()
    f.inputReady.mockImplementationOnce(async () => {
      await f.store.update(sessionId, (session) => {
        session.pendingPermission = { requestId: 'permission-1', kind: 'shell', title: 'Run a command?' } as never
      })
      return true
    })

    await expect(f.reply()).rejects.toMatchObject({ statusCode: 409, uncertainDelivery: false })

    expect(f.send).not.toHaveBeenCalled()
    expect(f.store.get(sessionId)?.pendingUserInput?.requestId).toBe(f.requestId)
    expect(f.service['terminalFormContinuations'].size).toBe(0)
  })

  it('delivers the stale answer ahead of prompts queued behind its question', async () => {
    const f = await staleFormFixture()
    await f.store.update(sessionId, (session) => {
      session.queuedPrompts = [
        { id: 'queued-1', content: 'First queued follow-up', createdAt: '2026-09-06T00:00:01.000Z' },
        { id: 'queued-2', content: 'Second queued follow-up', createdAt: '2026-09-06T00:00:02.000Z' },
      ] as never
    })

    await expect(f.reply()).resolves.toMatchObject({ pendingUserInput: undefined })

    expect(f.send).toHaveBeenCalledExactlyOnceWith(sessionId, retainedAnswer, false, { idleOnly: true, confirm: expect.any(Function) })
    expect(f.store.get(sessionId)?.queuedPrompts?.map((prompt) => prompt.id)).toEqual(['queued-1', 'queued-2'])
  })

  it('does not let an ordinary send skip prompts queued behind a stale question', async () => {
    const f = await staleFormFixture()
    await f.store.update(sessionId, (session) => {
      session.pendingUserInput = undefined
      session.status = 'idle'
      session.queuedPrompts = [
        { id: 'queued-1', content: 'First queued follow-up', createdAt: '2026-09-06T00:00:01.000Z' },
      ] as never
    })

    await expect(f.service.sendMessage(sessionId, 'Jump the queue', false)).rejects
      .toThrow('Older prompts are waiting in the queue')
    expect(f.send).not.toHaveBeenCalled()
  })

  it('dismisses a stale card on cancel only when tmux shows an empty ready composer', async () => {
    const f = await staleFormFixture()
    const cancel = { ...f.input, action: 'cancel' as const }
    f.inputReady.mockResolvedValueOnce(false)

    await expect(f.reply(cancel)).rejects.toMatchObject({
      message: expect.stringContaining('still showing its prompt'), statusCode: 409, uncertainDelivery: false,
    })
    expect(f.store.get(sessionId)?.pendingUserInput?.requestId).toBe(f.requestId)

    await expect(f.reply(cancel)).resolves.toMatchObject({ pendingUserInput: undefined })
    expect(f.send).not.toHaveBeenCalled()
    expect(f.dismiss).toHaveBeenCalledTimes(2)
  })

  it.each(['immediate', 'delayed'] as const)(
    'retains the fallback answer after %s dismissal and a failed pending-card write', async (timing) => {
      const f = await fallbackFormFixture()
      if (timing === 'delayed') {
        f.dismiss.mockRejectedValueOnce(new TerminalFormReplyError('Unconfirmed fallback Escape', 'uncertain'))
        await expect(f.reply()).rejects.toMatchObject({ uncertainDelivery: true })
        f.complete.mockResolvedValue(true)
        vi.mocked(rename).mockRejectedValueOnce(new Error('disk full'))
      } else {
        f.wait.mockResolvedValue(true)
        // The answer is saved before the dismissal; the write that fails is the clear after it.
        f.dismiss.mockImplementationOnce(async () => {
          vi.mocked(rename).mockRejectedValueOnce(new Error('disk full'))
          return true
        })
      }
      await expect(f.reply()).rejects.toThrow('disk full')
      expect(f.store.get(sessionId)?.pendingUserInput?.requestId).toBe(f.requestId)
      expect(f.queued()).toEqual([])
      f.complete.mockResolvedValue(true)
      await expect(f.reply()).resolves.toMatchObject({ pendingUserInput: undefined })
      expect(f.queued()).toEqual([retainedAnswer])
      expect(f.dismiss).toHaveBeenCalledOnce()
      expect(f.fill).toHaveBeenCalledOnce()
    },
  )

  it('joins fallback continuation retries and preserves the captured fields and values', async () => {
    const f = await fallbackFormFixture()
    const values = { confirm: true, detail: '**Literal** `payload` > 1\nkeep: false' }
    await f.store.update(sessionId, (session) => {
      session.pendingUserInput!.form!.fields.push({ name: 'detail', title: 'Detail', type: 'string', required: true })
    })
    const original = { answer: JSON.stringify(values), wasFreeform: false, values: { ...values } }
    f.dismiss.mockRejectedValueOnce(new TerminalFormReplyError('Unconfirmed fallback Escape', 'uncertain'))
    await expect(f.reply(original)).rejects.toMatchObject({ uncertainDelivery: true })
    original.values.detail = 'changed after the first call'
    await expect(f.reply(original)).rejects.toMatchObject({ statusCode: 409, uncertainDelivery: true })
    const held = holdCompletion()
    f.release.mockImplementation(async (...args) => { await held.done; return f.clear(...args) })
    f.complete.mockResolvedValue(true)
    const retry = { ...original, values }
    const first = f.reply(retry)
    await vi.waitFor(() => expect(f.release).toHaveBeenCalledOnce())
    const second = f.reply(retry)
    await expect(f.reply(original)).rejects.toMatchObject({ statusCode: 409 })
    held.finish()
    await Promise.all([first, second])
    expect(f.release).toHaveBeenCalledOnce()
    expect(f.queued()).toEqual([
      'Answering the question you just asked, from the Agentic Remote app:\n- confirm: true\n- detail: **Literal** `payload` > 1\nkeep: false',
    ])
    expect(f.dismiss).toHaveBeenCalledOnce()
  })

  it('keeps the continuation and its saved answer when the clear fails, then queues it once', async () => {
    const f = await fallbackFormFixture()
    f.dismiss.mockRejectedValueOnce(new TerminalFormReplyError('Unconfirmed fallback Escape', 'uncertain'))
    await expect(f.reply()).rejects.toMatchObject({ uncertainDelivery: true })
    f.complete.mockResolvedValue(true)
    f.release.mockRejectedValueOnce(new Error('disk full'))
    await expect(f.reply()).rejects.toThrow('disk full')
    expect(f.store.get(sessionId)?.pendingUserInput).toMatchObject({
      requestId: f.requestId, savedAnswer: { content: retainedAnswer },
    })
    expect(f.queued()).toEqual([])
    expect(f.service['terminalFormContinuations'].size).toBe(1)
    await expect(f.reply()).resolves.toMatchObject({ pendingUserInput: undefined })
    expect(f.queued()).toEqual([retainedAnswer])
    expect(f.service['terminalFormContinuations'].size).toBe(0)
    expect(f.dismiss).toHaveBeenCalledOnce()
  })

  it('keeps an unclassified fallback dismissal uncertain until the tool completes, then queues the answer once', async () => {
    const f = await fallbackFormFixture()
    f.dismiss.mockRejectedValueOnce(new Error('Unknown owner/delivery failure'))
    await expect(f.reply()).rejects.toMatchObject({ uncertainDelivery: true })
    await expect(f.reply()).rejects.toMatchObject({ uncertainDelivery: true })
    expect(f.queued()).toEqual([])
    f.complete.mockResolvedValue(true)
    await expect(f.reply()).resolves.toMatchObject({ pendingUserInput: undefined })
    expect(f.queued()).toEqual([retainedAnswer])
    expect(f.dismiss).toHaveBeenCalledOnce()
    expect(f.service['terminalFormContinuations'].size).toBe(0)
  })

  it('queues the saved answer once when its card is cleared by another write before the retry', async () => {
    const f = await fallbackFormFixture()
    f.dismiss.mockRejectedValueOnce(new TerminalFormReplyError('Unconfirmed fallback Escape', 'uncertain'))
    await expect(f.reply()).rejects.toMatchObject({ uncertainDelivery: true })
    await f.store.clearPendingRequest(sessionId, 'pendingUserInput', f.requestId, { status: 'idle' })
    f.complete.mockResolvedValue(true)
    expect(f.queued()).toEqual([retainedAnswer])
    await expect(f.reply()).resolves.toMatchObject({ pendingUserInput: undefined })
    expect(f.queued()).toEqual([retainedAnswer])
    expect(f.dismiss).toHaveBeenCalledOnce()
  })

  it('answers, leaving the newer question alone, when the refresh that showed it queued the declined form\'s answer', async () => {
    const f = await fallbackFormFixture()
    f.dismiss.mockRejectedValueOnce(new TerminalFormReplyError('Unconfirmed fallback Escape', 'uncertain'))
    await expect(f.reply()).rejects.toMatchObject({ uncertainDelivery: true })
    const next = { requestId: 'persisted-user-input:next-form', question: 'A newer question?', choices: [], allowFreeform: true }
    await f.store.replaceTranscript(sessionId, (session) => session.messages, 'waiting', undefined, undefined, undefined, false, next)
    expect(f.queued()).toEqual([retainedAnswer])
    f.complete.mockResolvedValue(true)

    await expect(f.reply()).resolves.toMatchObject({ pendingUserInput: { requestId: next.requestId } })

    expect(f.queued()).toEqual([retainedAnswer])
    expect(f.service['terminalFormContinuations'].size).toBe(0)
    expect(f.dismiss).toHaveBeenCalledOnce()
  })

  it.each(['cancel', 'decline'] as const)('does not duplicate an uncertain terminal %s', async (action) => {
    const f = await terminalFormFixture()
    f.dismiss.mockRejectedValueOnce(new TerminalFormReplyError(
      'The terminal dismissal may have been submitted', 'uncertain',
    ))
    const input = { ...f.input, action }
    await expect(f.reply(input)).rejects.toMatchObject({ uncertainDelivery: true })
    await expect(f.reply(input)).rejects.toMatchObject({ uncertainDelivery: true })
    expect(f.dismiss).toHaveBeenCalledOnce()
    expect(f.fill).not.toHaveBeenCalled()
    f.complete.mockResolvedValue(true)
    await expect(f.reply(input)).resolves.toMatchObject({ pendingUserInput: undefined })
  })

  it.each(['cancel', 'decline'] as const)('retains accepted %s across a restoration error and failed confirmation write', async (action) => {
    const f = await terminalFormFixture()
    f.dismiss.mockImplementationOnce(async () => {
      f.complete.mockResolvedValue(true)
      throw new TerminalFormReplyError('Terminal dismissal was submitted, but cleanup failed', 'submitted')
    })
    vi.mocked(rename).mockRejectedValueOnce(new Error('disk full'))
    const input = { ...f.input, action }
    await expect(f.reply(input)).rejects.toMatchObject({ statusCode: 503 })
    await expect(f.reply(input)).resolves.toMatchObject({ pendingUserInput: undefined })
    expect(f.dismiss).toHaveBeenCalledOnce()
    expect(f.fill).not.toHaveBeenCalled()
    expect(f.terminal.send).not.toHaveBeenCalled()
  })

  it('joins concurrent identical terminal replies and refuses a conflicting answer', async () => {
    const f = await terminalFormFixture()
    const held = holdCompletion()
    f.fill.mockImplementation(async () => { await held.done; return true })
    const first = f.reply()
    await vi.waitFor(() => expect(f.fill).toHaveBeenCalledOnce())
    const second = f.reply()
    await expect(f.reply({ ...f.input, values: { confirm: false } })).rejects
      .toMatchObject({ statusCode: 409 })
    held.finish()
    await Promise.all([first, second])
    expect(f.fill).toHaveBeenCalledOnce()
    expect(f.dismiss).not.toHaveBeenCalled()
  })

  it('keeps sequential terminal form receipts and the second pending draft distinct', async () => {
    const f = await terminalFormFixture()
    const question = (stage: number) => [
      `Synthetic stage ${stage}; no operations will be executed.`,
      '```json',
      ...Array.from({ length: 48 }, (_, index) => `  "setting_${index}": "stage_${stage}",`),
      '```',
    ].join('\n')
    await f.store.update(sessionId, (session) => {
      session.pendingUserInput!.question = question(1)
    })
    vi.mocked(rename).mockRejectedValueOnce(new Error('first receipt write refused'))
    await expect(f.reply()).rejects.toMatchObject({ statusCode: 503 })
    expect(f.service['acceptedSdkReplies'].get(f.requestId)?.choice).toMatchObject({
      kind: 'elicitation', response: { action: 'accept', content: { confirm: true } },
    })

    const secondId = 'persisted-user-input:second-form-call'
    await f.store.update(sessionId, (session) => {
      session.pendingUserInput = { ...session.pendingUserInput!, requestId: secondId, question: question(2) }
    })
    const secondDraft = f.store.get(sessionId)!.pendingUserInput
    const secondInput = { answer: '{"confirm":false}', wasFreeform: false, values: { confirm: false } }
    const secondReply = (input = secondInput) => f.service.replyUserInput(sessionId, secondId, input)
    f.fill.mockRejectedValueOnce(new TerminalFormReplyError('Unconfirmed second Enter', 'uncertain'))
    await expect(secondReply()).rejects.toMatchObject({ uncertainDelivery: true })

    await expect(f.reply()).resolves.toMatchObject({ pendingUserInput: secondDraft })
    expect(f.store.get(sessionId)?.pendingUserInput).toEqual(secondDraft)
    expect(f.service['terminalFormUncertainty'].get(JSON.stringify([sessionId, secondId]))?.choice)
      .toMatchObject({ kind: 'elicitation', response: { action: 'accept', content: { confirm: false } } })
    await expect(f.reply()).rejects.toThrow('no longer pending')
    await expect(secondReply(f.input)).rejects.toMatchObject({ statusCode: 409, uncertainDelivery: true })
    expect(f.store.get(sessionId)?.pendingUserInput).toEqual(secondDraft)

    f.complete.mockResolvedValue(true)
    await expect(secondReply()).resolves.toMatchObject({ pendingUserInput: undefined })
    expect(f.complete).toHaveBeenLastCalledWith(sessionId, 'second-form-call')
    expect(f.fill).toHaveBeenCalledTimes(2)
    expect(f.fill).toHaveBeenNthCalledWith(1, sessionId, expect.any(Array), { question: question(1), fields: ['Confirm'] }, { deadline: expect.any(Number) })
    expect(f.fill).toHaveBeenNthCalledWith(2, sessionId, expect.any(Array), { question: question(2), fields: ['Confirm'] }, { deadline: expect.any(Number) })
    expect(f.dismiss).not.toHaveBeenCalled()
    expect(f.terminal.send).not.toHaveBeenCalled()
    expect(f.input.values).toEqual({ confirm: true })
    expect(secondInput.values).toEqual({ confirm: false })
  })

  it('surfaces a geometry refusal without falling back to dismissal or a message', async () => {
    const f = await terminalFormFixture()
    f.fill.mockRejectedValueOnce(new TerminalFormReplyError(
      'The terminal form could not be safely answered: owner changed', 'not-submitted',
    ))
    await expect(f.reply()).rejects.toMatchObject({ uncertainDelivery: false })
    expect(f.service['answeredPersistedInputs'].has(sessionId)).toBe(false)
    expect(f.dismiss).not.toHaveBeenCalled()
    expect(f.terminal.send).not.toHaveBeenCalled()
  })

  it('keeps the card pending after a timeout before commit and lets the same answer run again', async () => {
    const f = await terminalFormFixture()
    f.fill.mockRejectedValueOnce(new TerminalFormReplyError(
      'The terminal form reply timed out before it could be submitted. Nothing was submitted; try again.',
      'not-submitted',
    ))
    await expect(f.reply()).rejects.toMatchObject({
      statusCode: 409, uncertainDelivery: false, message: expect.stringMatching(/try again/i),
    })
    expect(f.store.get(sessionId)?.pendingUserInput?.requestId).toBe(f.requestId)
    expect(f.service['terminalFormUncertainty'].size).toBe(0)

    await expect(f.reply()).resolves.toMatchObject({ pendingUserInput: undefined })
    expect(f.fill).toHaveBeenCalledTimes(2)
    expect(f.dismiss).not.toHaveBeenCalled()
    expect(f.terminal.send).not.toHaveBeenCalled()
  })

  it.each(['accept', 'cancel', 'decline'] as const)(
    'gives every terminal step of one %s the deadline that started with the reply', async (action) => {
      vi.useFakeTimers({ toFake: ['Date'] })
      vi.setSystemTime(new Date('2026-10-15T00:00:00.000Z'))
      const deadline = Date.now() + terminalFormReplyBudget(1)
      const f = await fallbackFormFixture()
      f.wait.mockResolvedValue(true)
      f.fill.mockImplementation(async () => {
        vi.setSystemTime(Date.now() + 1_000)
        return false
      })
      const identity = { question: 'Confirm the full synthetic question?', fields: ['Confirm'] }

      await f.reply(action === 'accept' ? f.input : { ...f.input, action })

      if (action === 'accept') {
        expect(f.fill).toHaveBeenCalledExactlyOnceWith(sessionId, expect.any(Array), identity, { deadline })
        expect(f.dismiss).toHaveBeenCalledExactlyOnceWith(sessionId, identity, 'decline', { deadline })
      } else {
        expect(f.fill).not.toHaveBeenCalled()
        expect(f.dismiss).toHaveBeenCalledExactlyOnceWith(sessionId, identity, action, { deadline })
      }
      expect(f.wait).toHaveBeenCalledExactlyOnceWith(sessionId, 'form-call', deadline)
    },
  )

  it.each(['cancel', 'decline'] as const)(
    'stops waiting for %s completion at the reply deadline and keeps the card pending', async (action) => {
      vi.useFakeTimers({ toFake: ['Date'] })
      vi.setSystemTime(new Date('2026-10-15T00:00:00.000Z'))
      const deadline = Date.now() + terminalFormReplyBudget(1)
      const f = await terminalFormFixture()
      f.dismiss.mockImplementation(async () => {
        vi.setSystemTime(deadline)
        return true
      })
      const input = { ...f.input, action }

      await expect(f.reply(input)).rejects.toMatchObject({
        statusCode: 409, uncertainDelivery: true, message: expect.stringMatching(/do not resend/i),
      })
      expect(f.complete).toHaveBeenCalledTimes(2)
      expect(f.store.get(sessionId)?.pendingUserInput?.requestId).toBe(f.requestId)

      await expect(f.reply(input)).rejects.toMatchObject({ uncertainDelivery: true })
      expect(f.dismiss).toHaveBeenCalledOnce()
    },
  )

  it('keeps the original Claude question answerable when advancing its card is refused', async () => {
    const { service, store, contents } = await claudeFixture()
    const { requestId, response, resolve } = await claudeQuestions(service)
    const before = store.get(sessionId)
    const onDisk = await contents()
    vi.mocked(rename).mockRejectedValueOnce(new Error('disk full'))

    await expect(service.replyUserInput(sessionId, requestId, answer('Left')))
      .rejects.toThrow('disk full')
    expect(store.get(sessionId)).toEqual(before)
    expect(await contents()).toBe(onDisk)
    expect(resolve).not.toHaveBeenCalled()

    const next = await service.replyUserInput(sessionId, requestId, answer('Right'))
    expect(next.pendingUserInput?.question).toBe('Second?')
    await service.replyUserInput(sessionId, next.pendingUserInput!.requestId, answer('Left'))
    await expect(response).resolves.toMatchObject({
      behavior: 'allow',
      updatedInput: { answers: { 'First?': 'Right', 'Second?': 'Left' } },
    })
    expect(resolve).toHaveBeenCalledTimes(1)
  })

  it('retries only settlement after the final Claude answer was delivered', async () => {
    const { service, store, contents } = await claudeFixture()
    const { requestId, response, resolve } = await claudeQuestions(service, 1)
    const before = store.get(sessionId)
    const onDisk = await contents()
    vi.mocked(rename).mockRejectedValueOnce(new Error('disk full'))

    await expect(service.replyUserInput(sessionId, requestId, answer('Left')))
      .rejects.toThrow('disk full')
    await expect(response).resolves.toMatchObject({
      behavior: 'allow', updatedInput: { answers: { 'First?': 'Left' } },
    })
    expect(store.get(sessionId)).toEqual(before)
    expect(await contents()).toBe(onDisk)

    const settled = await service.replyUserInput(sessionId, requestId, answer('Left'))
    expect(settled.pendingUserInput).toBeUndefined()
    expect(resolve).toHaveBeenCalledTimes(1)
  })

  it.each(['permission', 'input', 'elicitation'] as const)(
    'retries only settlement after the Copilot %s callback was delivered',
    async (kind) => {
      const { service, store, contents } = await copilotFixture()
      const { response, resolve, reply } = await copilotRequest(service, kind)
      const before = store.get(sessionId)
      refuseSdkSettlement()

      await expect(reply()).rejects.toThrow('reply was accepted')
      await response
      expect(resolve).toHaveBeenCalledTimes(1)
      expect(store.get(sessionId)?.status).toBe(before?.status)
      expect(store.get(sessionId)?.pendingPermission).toEqual(before?.pendingPermission)
      expect(store.get(sessionId)?.pendingUserInput).toEqual(before?.pendingUserInput)
      const onDisk = await contents()
      expect(JSON.parse(onDisk).sdkAcceptedReplies[sessionId].requestId)
        .toBe(kind === 'permission'
          ? before?.pendingPermission?.requestId
          : before?.pendingUserInput?.requestId)

      await expect(reply('Right')).rejects.toMatchObject({ statusCode: 409 })
      vi.mocked(writeFile).mockRejectedValueOnce(new Error('disk still full'))
      await expect(reply()).rejects.toThrow('disk still full')
      expect(store.get(sessionId)?.pendingPermission).toEqual(before?.pendingPermission)
      expect(store.get(sessionId)?.pendingUserInput).toEqual(before?.pendingUserInput)
      expect(await contents()).toBe(onDisk)

      const settled = await reply()
      expect(settled.pendingPermission).toBeUndefined()
      expect(settled.pendingUserInput).toBeUndefined()
      expect(settled.status).toBe('running')
      expect(resolve).toHaveBeenCalledTimes(1)
    },
  )
})

describe('Concurrent Claude question advancement', () => {
  it('does not advance partial answers or keys while a write is pending or rejected', async () => {
    const { service, store, contents } = await claudeFixture()
    const original = await claudeQuestions(service, 3)
    const second = await service.replyUserInput(sessionId, original.requestId, answer('Left'))
    const requestId = second.pendingUserInput!.requestId
    const pending = service['userInputs'].get(requestId)!
    const before = store.get(sessionId)
    const onDisk = await contents()
    const gate = holdWrite()
    const first = service.replyUserInput(sessionId, requestId, answer('Left'))
    const firstRejected = expect(first).rejects.toThrow('disk full')
    await gate.started
    const duplicate = service.replyUserInput(sessionId, requestId, answer('Left'))
    const duplicateRejected = expect(duplicate).rejects.toThrow('disk full')
    await expect(service.replyUserInput(sessionId, requestId, answer('Right')))
      .rejects.toMatchObject({ statusCode: 409 })

    expect(store.get(sessionId)).toEqual(before)
    expect(await contents()).toBe(onDisk)
    expect(service['userInputs'].get(requestId)).toBe(pending)
    expect(pending).toMatchObject({ index: 1, answers: { 'First?': 'Left' }, requestId })
    expect([...service['userInputs'].keys()]).toEqual([requestId])
    expect(original.resolve).not.toHaveBeenCalled()
    gate.fail(new Error('disk full'))
    await Promise.all([firstRejected, duplicateRejected])
    expect(store.get(sessionId)).toEqual(before)
    expect(await contents()).toBe(onDisk)
    expect(service['userInputs'].get(requestId)).toBe(pending)
    expect(pending).toMatchObject({ index: 1, answers: { 'First?': 'Left' }, requestId })

    const third = await service.replyUserInput(sessionId, requestId, answer('Right'))
    expect(third.pendingUserInput?.question).toBe('Third?')
    await expect(service.replyUserInput(sessionId, requestId, answer('Right')))
      .rejects.toThrow('no longer pending')
    await service.replyUserInput(sessionId, third.pendingUserInput!.requestId, answer('Left'))
    await expect(original.response).resolves.toMatchObject({
      behavior: 'allow',
      updatedInput: { answers: { 'First?': 'Left', 'Second?': 'Right', 'Third?': 'Left' } },
    })
    expect(original.resolve).toHaveBeenCalledTimes(1)
  })

  it('joins duplicate replies at every question without skipping or duplicating answers', async () => {
    const { service, store } = await claudeFixture()
    const original = await claudeQuestions(service, 3)
    let requestId = original.requestId
    for (let index = 0; index < 3; index += 1) {
      const previous = store.get(sessionId)
      const writes = vi.mocked(writeFile).mock.calls.length
      const gate = holdWrite()
      const first = service.replyUserInput(sessionId, requestId, answer('Left'))
      await gate.started
      const duplicate = service.replyUserInput(sessionId, requestId, answer('Left'))
      await expect(service.replyUserInput(sessionId, requestId, answer('Right')))
        .rejects.toMatchObject({ statusCode: 409 })
      expect(store.get(sessionId)).toEqual(previous)
      expect(vi.mocked(writeFile).mock.calls).toHaveLength(writes + 1)
      expect(original.resolve).toHaveBeenCalledTimes(index === 2 ? 1 : 0)
      gate.finish()
      const [next, repeated] = await Promise.all([first, duplicate])
      expect(repeated).toEqual(next)
      if (index < 2) {
        expect(next.pendingUserInput?.question).toBe(index === 0 ? 'Second?' : 'Third?')
        expect(next.pendingUserInput?.requestId).not.toBe(requestId)
        requestId = next.pendingUserInput!.requestId
      } else {
        expect(next.pendingUserInput).toBeUndefined()
        expect(next.status).toBe('running')
      }
    }
    await expect(original.response).resolves.toMatchObject({
      behavior: 'allow',
      updatedInput: { answers: { 'First?': 'Left', 'Second?': 'Left', 'Third?': 'Left' } },
    })
    expect(original.resolve).toHaveBeenCalledTimes(1)
  })

  it('does not advance invalid multi-select answers and records each selection once', async () => {
    const { service, store } = await claudeFixture()
    const original = await claudeQuestions(service, 2, true)
    const before = store.get(sessionId)
    const writes = vi.mocked(writeFile).mock.calls.length
    await expect(service.replyUserInput(sessionId, original.requestId, {
      ...answer('Left'), answers: ['Left', 'Unknown'],
    })).rejects.toThrow('Unknown option')
    expect(store.get(sessionId)).toEqual(before)
    expect(vi.mocked(writeFile).mock.calls).toHaveLength(writes)
    const second = await service.replyUserInput(sessionId, original.requestId, {
      ...answer('Left'), answers: ['Left', 'Right', 'Left'],
    })
    vi.mocked(rename).mockRejectedValueOnce(new Error('disk full'))
    await expect(service.replyUserInput(sessionId, second.pendingUserInput!.requestId, answer('Right')))
      .rejects.toThrow('disk full')
    await expect(service.replyUserInput(sessionId, second.pendingUserInput!.requestId, answer('Left')))
      .rejects.toMatchObject({ statusCode: 409 })
    await service.replyUserInput(sessionId, second.pendingUserInput!.requestId, answer('Right'))
    await expect(original.response).resolves.toMatchObject({
      behavior: 'allow',
      updatedInput: { answers: { 'First?': 'Left, Right', 'Second?': 'Right' } },
    })
    expect(original.resolve).toHaveBeenCalledTimes(1)
  })

  it('does not overwrite a newer question admitted before advancement is prepared', async () => {
    const { service, store } = await claudeFixture()
    const original = await claudeQuestions(service, 2)
    const before = service['userInputs'].get(original.requestId)!
    const newer = claudeQuestions(service, 1)
    await expect(service.replyUserInput(sessionId, original.requestId, answer('Left')))
      .rejects.toThrow('no longer pending')
    const next = await newer
    expect(store.get(sessionId)).toMatchObject({
      pendingUserInput: { requestId: next.requestId }, status: 'waiting',
    })
    expect(service['userInputs'].get(original.requestId)).toBe(before)
    expect(before.index).toBe(0)
    expect(before.answers).toEqual({})
    expect(original.resolve).not.toHaveBeenCalled()
    await service.replyUserInput(sessionId, next.requestId, answer('Right'))
    expect(next.resolve).toHaveBeenCalledTimes(1)
    expect(original.resolve).not.toHaveBeenCalled()
  })
})

describe('Accepted reply ownership', () => {
  it.each(['permission', 'input', 'elicitation'] as const)(
    'persists the exact Copilot %s choice before its callback and keeps the card until settlement',
    async (kind) => {
      const { service, store, contents } = await copilotFixture()
      const pending = await copilotRequest(service, kind)
      const before = store.get(sessionId)
      vi.mocked(writeFile).mockImplementationOnce(disk.writeFile)
      const settlement = holdWrite()
      const reply = pending.reply('Right')
      await expect(pending.response).resolves.toEqual(kind === 'permission'
        ? { kind: 'reject', feedback: 'Rejected from Agentic Remote' }
        : kind === 'input'
          ? { answer: 'Right', wasFreeform: false }
          : { action: 'accept', content: { direction: 'Right' } })
      expect(pending.resolve).toHaveBeenCalledTimes(1)
      expect(store.get(sessionId)?.status).toBe(before?.status)
      expect(store.get(sessionId)?.pendingPermission).toEqual(before?.pendingPermission)
      expect(store.get(sessionId)?.pendingUserInput).toEqual(before?.pendingUserInput)
      const saved = JSON.parse(await contents())
      expect(saved.sdkAcceptedReplies[sessionId]).toMatchObject(kind === 'permission'
        ? { requestId: pending.requestId, generation: 0, kind, optionId: 'reject' }
        : kind === 'input'
          ? {
              requestId: pending.requestId, generation: 0, kind: 'user-input',
              input: { answer: 'Right', wasFreeform: false, action: 'accept' },
            }
          : {
              requestId: pending.requestId, generation: 0, kind,
              input: {
                answer: '', wasFreeform: false, action: 'accept',
                values: { direction: 'Right' },
              },
            })
      expect(saved.sessions[sessionId]).not.toHaveProperty('sdkAcceptedReply')
      await settlement.started
      const duplicate = pending.reply('Right')
      await expect(pending.reply('Left')).rejects.toMatchObject({ statusCode: 409 })
      settlement.finish()
      const [settled, repeated] = await Promise.all([reply, duplicate])
      expect(repeated).toEqual(settled)
      expect(settled).toMatchObject({ status: 'running' })
      expect(settled.pendingPermission).toBeUndefined()
      expect(settled.pendingUserInput).toBeUndefined()
      expect(store.sdkAcceptedReply(sessionId)).toBeUndefined()
      expect(pending.resolve).toHaveBeenCalledTimes(1)
    },
  )

  it.each(['permission', 'input', 'elicitation'] as const)(
    'does not deliver a Copilot %s choice when the acceptance write fails',
    async (kind) => {
      const { service, store, contents } = await copilotFixture()
      const pending = await copilotRequest(service, kind)
      const before = store.get(sessionId)
      const saved = await contents()
      vi.mocked(rename).mockRejectedValueOnce(new Error('disk full'))

      await expect(pending.reply('Right')).rejects.toThrow('disk full')
      expect(pending.resolve).not.toHaveBeenCalled()
      expect(store.get(sessionId)).toEqual(before)
      expect(await contents()).toBe(saved)
      expect(store.sdkAcceptedReply(sessionId)).toBeUndefined()

      await pending.reply('Left')
      expect(pending.resolve).toHaveBeenCalledTimes(1)
      await expect(pending.response).resolves.toEqual(kind === 'permission'
        ? { kind: 'approve-once' }
        : kind === 'input'
          ? { answer: 'Left', wasFreeform: false }
          : { action: 'accept', content: { direction: 'Left' } })
    },
  )

  it.each(['permission', 'input', 'elicitation'] as const)(
    'retains a Copilot %s choice after callback delivery when confirmation fails',
    async (kind) => {
      const { service, store, contents } = await copilotFixture()
      const pending = await copilotRequest(service, kind)
      vi.mocked(rename).mockImplementationOnce(disk.rename)
        .mockRejectedValueOnce(new Error('confirmation refused'))

      await expect(pending.reply('Right')).rejects.toMatchObject({
        statusCode: 503, message: expect.stringContaining('confirmation refused'),
      })
      expect(pending.resolve).toHaveBeenCalledTimes(1)
      const saved = JSON.parse(await contents())
      expect(saved.sdkAcceptedReplies[sessionId]?.requestId).toBe(pending.requestId)
      expect(saved.sessions[sessionId][kind === 'permission'
        ? 'pendingPermission' : 'pendingUserInput'].requestId).toBe(pending.requestId)
      await expect(pending.reply('Left')).rejects.toMatchObject({ statusCode: 409 })

      const settled = await pending.reply('Right')
      expect(settled).toMatchObject({ status: 'running' })
      expect(settled.pendingPermission).toBeUndefined()
      expect(settled.pendingUserInput).toBeUndefined()
      expect(store.sdkAcceptedReply(sessionId)).toBeUndefined()
      expect(pending.resolve).toHaveBeenCalledTimes(1)
    },
  )

  it('keeps a durable accepted choice when a live idle event precedes refused confirmation', async () => {
    const { service, store } = await copilotFixture()
    const pending = await copilotRequest(service, 'input')
    let report!: (event: SessionEvent) => void
    const owner = {
      sessionId,
      on: (callback: (event: SessionEvent) => void) => {
        report = callback
        return () => undefined
      },
      disconnect: async () => {},
    } as unknown as CopilotSessionLike
    service['installSdkOwner'](owner)
    vi.mocked(writeFile).mockImplementationOnce(disk.writeFile)
    const settlement = holdWrite()
    const reply = expect(pending.reply('Right')).rejects.toMatchObject({ statusCode: 503 })
    await settlement.started
    expect(pending.resolve).toHaveBeenCalledOnce()
    report({
      type: 'session.idle', id: 'recent-idle', parentId: null,
      timestamp: new Date().toISOString(), data: {}, ephemeral: true,
    } as SessionEvent)
    settlement.fail(new Error('confirmation refused'))
    await reply
    await store.readAfterWrites(sessionId)

    expect(store.sdkAcceptedReply(sessionId)?.requestId).toBe(pending.requestId)
    expect(store.get(sessionId)?.pendingUserInput?.requestId).toBe(pending.requestId)
    await pending.reply('Right')
    expect(store.sdkAcceptedReply(sessionId)).toBeUndefined()
    expect(pending.resolve).toHaveBeenCalledOnce()
  })

  it('does not overwrite one durable SDK choice with a concurrently accepted different request', async () => {
    const { service, store } = await copilotFixture()
    const permission = await copilotRequest(service, 'permission')
    const input = await copilotRequest(service, 'input')
    vi.mocked(writeFile).mockImplementationOnce(disk.writeFile)
    const settlement = holdWrite()
    const first = expect(permission.reply('Left')).rejects.toMatchObject({ statusCode: 503 })
    await settlement.started
    expect(permission.resolve).toHaveBeenCalledOnce()
    expect(store.sdkAcceptedReply(sessionId)?.requestId).toBe(permission.requestId)
    const competing = expect(input.reply('Right')).rejects.toMatchObject({ statusCode: 409 })
    settlement.fail(new Error('confirmation refused'))
    await Promise.all([first, competing])

    expect(store.sdkAcceptedReply(sessionId)).toMatchObject({
      requestId: permission.requestId,
      optionId: 'allow-once',
    })
    expect(input.resolve).not.toHaveBeenCalled()
    const settledPermission = await permission.reply('Left')
    expect(settledPermission.pendingPermission).toBeUndefined()
    expect(settledPermission.pendingUserInput?.requestId).toBe(input.requestId)
    expect(store.sdkAcceptedReply(sessionId)).toBeUndefined()
    await input.reply('Right')
    expect(input.resolve).toHaveBeenCalledOnce()
    expect(permission.resolve).toHaveBeenCalledOnce()
  })

  it.each(['permission', 'input', 'elicitation'] as const)(
    'joins concurrent Copilot %s replies and refuses a conflicting choice',
    async (kind) => {
      const { service, store } = await copilotFixture()
      const pending = await copilotRequest(service, kind)
      const before = store.get(sessionId)
      const writes = vi.mocked(writeFile).mock.calls.length
      const gate = holdWrite()
      const first = pending.reply('Right')
      await gate.started
      const duplicate = pending.reply('Right')
      await expect(pending.reply('Left')).rejects.toMatchObject({ statusCode: 409 })
      expect(store.get(sessionId)).toEqual(before)
      expect(pending.resolve).not.toHaveBeenCalled()
      expect(vi.mocked(writeFile).mock.calls).toHaveLength(writes + 1)
      gate.finish()
      const [settled, repeated] = await Promise.all([first, duplicate])
      expect(repeated).toEqual(settled)
      expect(settled.status).toBe('running')
      expect(pending.resolve).toHaveBeenCalledTimes(1)
      await expect(pending.response).resolves.toEqual(kind === 'permission'
        ? { kind: 'reject', feedback: 'Rejected from Agentic Remote' }
        : kind === 'input'
          ? { answer: 'Right', wasFreeform: false }
          : { action: 'accept', content: { direction: 'Right' } })
      await expect(pending.reply('Left')).rejects.toThrow('no longer pending')
      expect(pending.resolve).toHaveBeenCalledTimes(1)
    },
  )

  it.each(['permission', 'input'] as const)(
    'retains an accepted Claude %s through repeated settlement refusals',
    async (kind) => {
      const { service, store, contents } = await claudeFixture()
      const pending = await claudeRequest(service, kind)
      const before = store.get(sessionId)
      const onDisk = await contents()
      vi.mocked(rename).mockRejectedValueOnce(new Error('disk full'))
      await expect(pending.reply()).rejects.toThrow('accepted')
      await pending.response
      expect(pending.resolve).toHaveBeenCalledTimes(1)
      expect(store.get(sessionId)).toEqual(before)
      expect(await contents()).toBe(onDisk)
      await expect(pending.reply('Right')).rejects.toMatchObject({ statusCode: 409 })
      vi.mocked(writeFile).mockRejectedValueOnce(new Error('disk still full'))
      await expect(pending.reply()).rejects.toThrow('disk still full')
      expect(store.get(sessionId)).toEqual(before)
      expect(await contents()).toBe(onDisk)
      service['resolvePending'](sessionId, 'Provider finished')
      const settled = await pending.reply()
      expect(settled.status).toBe('running')
      expect(settled.pendingPermission).toBeUndefined()
      expect(settled.pendingUserInput).toBeUndefined()
      expect(pending.resolve).toHaveBeenCalledTimes(1)
    },
  )

  it.each([
    ['permission', 'permission'],
    ['permission', 'input'],
    ['input', 'permission'],
    ['input', 'input'],
    ['elicitation', 'permission'],
    ['elicitation', 'input'],
  ] as const)(
    'settles an older Copilot %s without consuming a newer %s',
    async (olderKind, newerKind) => {
      const { service, store } = await copilotFixture()
      const older = await copilotRequest(service, olderKind)
      vi.mocked(writeFile).mockImplementationOnce(disk.writeFile)
      const gate = holdWrite()
      const rejected = expect(older.reply()).rejects.toThrow('reply was accepted')
      await gate.started
      expect(older.resolve).toHaveBeenCalledTimes(1)
      const newerRequest = copilotRequest(service, newerKind)
      gate.fail(new Error('disk full'))
      await rejected
      const newer = await newerRequest
      const waiting = store.get(sessionId)!
      expect(store.sdkAcceptedReply(sessionId)?.requestId).toBe(older.requestId)
      const settled = await older.reply()
      expect(settled).toMatchObject({
        status: 'waiting',
        activity: newerKind === 'permission'
          ? waiting.pendingPermission!.title
          : waiting.pendingUserInput!.question,
        [newerKind === 'permission' ? 'pendingPermission' : 'pendingUserInput']: {
          requestId: newer.requestId,
        },
      })
      expect(store.sdkAcceptedReply(sessionId)).toBeUndefined()
      expect(newer.resolve).not.toHaveBeenCalled()
      expect(older.resolve).toHaveBeenCalledTimes(1)
      await newer.reply('Right')
      expect(newer.resolve).toHaveBeenCalledTimes(1)
      expect(older.resolve).toHaveBeenCalledTimes(1)
    },
  )

  it.each(['permission', 'input', 'elicitation'] as const)(
    'does not deliver an obsolete Copilot %s answer when a newer card commits first',
    async (kind) => {
      const { service, store } = await copilotFixture()
      const older = await copilotRequest(service, kind)
      const gate = holdWrite()
      const earlier = store.update(sessionId, (session) => { session.title = 'Earlier write' })
      await gate.started
      const newerRequest = copilotRequest(service, kind)
      const rejected = expect(older.reply()).rejects.toThrow('no longer pending')
      gate.finish()
      await earlier
      const newer = await newerRequest
      await rejected
      expect(older.resolve).not.toHaveBeenCalled()
      expect(store.sdkAcceptedReply(sessionId)).toBeUndefined()
      expect(store.get(sessionId)?.[kind === 'permission'
        ? 'pendingPermission' : 'pendingUserInput']?.requestId).toBe(newer.requestId)
      await newer.reply('Right')
      expect(newer.resolve).toHaveBeenCalledTimes(1)
    },
  )

  it.each([
    ['permission', 'permission'],
    ['permission', 'input'],
    ['input', 'permission'],
    ['input', 'input'],
  ] as const)(
    'settles an older Claude %s without consuming a newer %s',
    async (olderKind, newerKind) => {
      const { service, store } = await claudeFixture()
      const older = await claudeRequest(service, olderKind)
      const gate = holdWrite()
      const rejected = expect(older.reply()).rejects.toThrow('disk full')
      await gate.started
      const newerRequest = claudeRequest(service, newerKind)
      gate.fail(new Error('disk full'))
      await rejected
      const newer = await newerRequest
      const waiting = store.get(sessionId)!
      const settled = await older.reply()
      expect(settled).toMatchObject({
        status: 'waiting',
        activity: newerKind === 'permission'
          ? waiting.pendingPermission!.title
          : waiting.pendingUserInput!.question,
        [newerKind === 'permission' ? 'pendingPermission' : 'pendingUserInput']: {
          requestId: newer.requestId,
        },
      })
      expect(newer.resolve).not.toHaveBeenCalled()
      expect(older.resolve).toHaveBeenCalledTimes(1)
      await newer.reply('Right')
      expect(newer.resolve).toHaveBeenCalledTimes(1)
      expect(older.resolve).toHaveBeenCalledTimes(1)
    },
  )

  it('compares accepted elicitation values rather than mutable input objects or key order', async () => {
    const { service, store } = await copilotFixture()
    const pending = await copilotRequest(service, 'elicitation')
    const values = { direction: 'Left', detail: 'Original' }
    refuseSdkSettlement()
    await expect(service.replyUserInput(sessionId, pending.requestId, {
      ...answer('Left'), values,
    })).rejects.toThrow('disk full')
    values.direction = 'Right'
    await expect(service.replyUserInput(sessionId, pending.requestId, {
      ...answer('Left'), values,
    })).rejects.toMatchObject({ statusCode: 409 })
    await service.replyUserInput(sessionId, pending.requestId, {
      ...answer('Different display text'), values: { detail: 'Original', direction: 'Left' },
    })
    expect(store.get(sessionId)?.pendingUserInput).toBeUndefined()
    expect(pending.resolve).toHaveBeenCalledTimes(1)
  })

  it.each(['decline', 'cancel'] as const)(
    'settles a Copilot elicitation %s without delivering another action',
    async (action) => {
      const { service } = await copilotFixture()
      const pending = await copilotRequest(service, 'elicitation')
      const reply = { ...answer(''), action }
      refuseSdkSettlement()
      await expect(service.replyUserInput(sessionId, pending.requestId, reply))
        .rejects.toThrow('disk full')
      await expect(pending.response).resolves.toEqual({ action })
      await expect(pending.reply()).rejects.toMatchObject({ statusCode: 409 })
      await service.replyUserInput(sessionId, pending.requestId, reply)
      expect(pending.resolve).toHaveBeenCalledTimes(1)
    },
  )
})

describe('Reply lifecycle cleanup', () => {
  for (const provider of ['copilot', 'claude'] as const) {
    const setup = provider === 'copilot'
      ? async () => {
          const fixture = await copilotFixture()
          const pending = await copilotRequest(fixture.service, 'input')
          return { ...fixture, pending }
        }
      : async () => {
          const fixture = await claudeFixture()
          const pending = await claudeRequest(fixture.service, 'input')
          return { ...fixture, pending }
        }

    it.each(['stop', 'delete'] as const)(
      `does not schedule ${provider} accepted-reply retries after %s`,
      async (operation) => {
        const { service, store, pending } = await setup()
        if (provider === 'copilot') refuseSdkSettlement()
        else vi.mocked(rename).mockRejectedValueOnce(new Error('disk full'))
        await expect(pending.reply()).rejects.toThrow('disk full')
        if (provider === 'copilot') {
          expect(store.sdkAcceptedReply(sessionId)?.requestId).toBe(pending.requestId)
        }
        await store.readAfterWrites(sessionId)
        await (operation === 'stop' ? service.stop() : service.deleteSession(sessionId))
        const writes = vi.mocked(writeFile).mock.calls.length
        await expect(pending.reply()).rejects.toThrow('no longer available')
        await nextTick()
        await store.flush()
        expect(vi.mocked(writeFile).mock.calls).toHaveLength(writes)
        expect(pending.resolve).toHaveBeenCalledTimes(1)
        if (operation === 'delete') expect(store.get(sessionId)).toBeUndefined()
        expect(service instanceof AgentService
          ? service['acceptedSdkReplies'].size
          : service['pendingReplies'].size).toBe(0)
      },
    )

    it(`gives duplicate ${provider} replies the same refused settlement outcome`, async () => {
      const { service, store, pending } = await setup()
      const before = store.get(sessionId)
      if (provider === 'copilot') vi.mocked(writeFile).mockImplementationOnce(disk.writeFile)
      const gate = holdWrite()
      const first = expect(pending.reply()).rejects.toThrow('disk full')
      await gate.started
      const duplicate = expect(pending.reply()).rejects.toThrow('disk full')
      gate.fail(new Error('disk full'))
      await Promise.all([first, duplicate])
      if (provider === 'copilot') {
        expect(store.get(sessionId)?.pendingUserInput).toEqual(before?.pendingUserInput)
        expect(store.sdkAcceptedReply(sessionId)?.requestId).toBe(pending.requestId)
      } else {
        expect(store.get(sessionId)).toEqual(before)
      }
      expect(pending.resolve).toHaveBeenCalledTimes(1)
      const writes = vi.mocked(writeFile).mock.calls.length
      await nextTick()
      expect(vi.mocked(writeFile).mock.calls).toHaveLength(writes)
      await pending.reply()
      expect(pending.resolve).toHaveBeenCalledTimes(1)
      expect(service.store.get(sessionId)?.pendingUserInput).toBeUndefined()
    })

    it(`retains ${provider} settlement state when deleting the stored session fails`, async () => {
      const { service, store, pending } = await setup()
      if (provider === 'copilot') refuseSdkSettlement()
      else vi.mocked(rename).mockRejectedValueOnce(new Error('disk full'))
      await expect(pending.reply()).rejects.toThrow('disk full')
      if (provider === 'copilot') {
        expect(store.sdkAcceptedReply(sessionId)?.requestId).toBe(pending.requestId)
      }
      vi.mocked(rename).mockRejectedValueOnce(new Error('delete refused'))
      await expect(service.deleteSession(sessionId)).rejects.toThrow('delete refused')
      expect(store.get(sessionId)?.pendingUserInput?.requestId).toBe(pending.requestId)
      await pending.reply()
      expect(pending.resolve).toHaveBeenCalledTimes(1)
      expect(store.get(sessionId)?.pendingUserInput).toBeUndefined()
    })

    it.each(['stop', 'delete'] as const)(
      `drains an unpublished ${provider} request and refuses new registrations during %s`,
      async (operation) => {
        const { service, store } = provider === 'copilot'
          ? await copilotFixture()
          : await claudeFixture()
        const published = vi.fn()
        service.on('event', published)
        const gate = holdWrite()
        const response = requestInput(service)
        const owners = service instanceof AgentService
          ? service['userInputs']
          : service['userInputs']
        const owner = [...owners.values()][0]
        const resolve = vi.spyOn(owner, 'resolve')
        await gate.started
        let finished = false
        const closing = (operation === 'stop' ? service.stop() : service.deleteSession(sessionId))
          .then(() => { finished = true })
        await nextTick()
        expect(finished).toBe(false)
        await requestInput(service)
        expect(resolve).toHaveBeenCalledTimes(1)
        gate.finish()
        await closing
        await expect(response).resolves.toMatchObject(provider === 'copilot'
          ? { answer: '', wasFreeform: true }
          : { behavior: 'deny' })
        expect(resolve).toHaveBeenCalledTimes(1)
        expect(owners.size).toBe(0)
        expect(published.mock.calls.flatMap(([event]) => event.type === 'session.upserted' ? [event] : []))
          .toEqual([])
        const writes = vi.mocked(writeFile).mock.calls.length
        await requestInput(service)
        await nextTick()
        await store.flush()
        expect(vi.mocked(writeFile).mock.calls).toHaveLength(writes)
      },
    )

    it.each(['stop', 'delete'] as const)(
      `waits for an in-flight ${provider} reply write during %s`,
      async (operation) => {
        const { service, store, pending } = await setup()
        const published = vi.fn()
        service.on('event', published)
        const gate = holdWrite()
        const reply = provider === 'copilot'
          ? expect(pending.reply()).rejects.toThrow('no longer available')
          : pending.reply()
        await gate.started
        if (provider === 'copilot') expect(pending.resolve).not.toHaveBeenCalled()
        let finished = false
        const closing = (operation === 'stop' ? service.stop() : service.deleteSession(sessionId))
          .then(() => { finished = true })
        await nextTick()
        expect(finished).toBe(false)
        await expect(pending.reply()).rejects.toThrow('no longer available')
        gate.finish()
        await Promise.all([reply, closing])
        if (provider === 'copilot') {
          await expect(pending.response).resolves.toEqual({ answer: '', wasFreeform: true })
          if (operation === 'stop') {
            expect(store.sdkAcceptedReply(sessionId)?.requestId).toBe(pending.requestId)
            expect(store.get(sessionId)?.pendingUserInput?.requestId).toBe(pending.requestId)
          }
        }
        const writes = vi.mocked(writeFile).mock.calls.length
        await nextTick()
        await store.flush()
        expect(vi.mocked(writeFile).mock.calls).toHaveLength(writes)
        expect(pending.resolve).toHaveBeenCalledTimes(1)
        expect(published.mock.calls.flatMap(([event]) => event.type === 'session.upserted' ? [event] : []))
          .toEqual([])
        if (operation === 'delete') expect(store.get(sessionId)).toBeUndefined()
      },
    )
  }

  it.each(['stop', 'delete'] as const)(
    'does not adopt a new Claude question key while %s cancels an advancement',
    async (operation) => {
      const { service, store } = await claudeFixture()
      const original = await claudeQuestions(service, 3)
      const gate = holdWrite()
      const rejected = expect(service.replyUserInput(sessionId, original.requestId, answer('Left')))
        .rejects.toThrow('no longer pending')
      await gate.started
      let finished = false
      const closing = (operation === 'stop' ? service.stop() : service.deleteSession(sessionId))
        .then(() => { finished = true })
      await nextTick()
      expect(finished).toBe(false)
      gate.finish()
      await Promise.all([rejected, closing])
      await expect(original.response).resolves.toMatchObject({ behavior: 'deny' })
      expect(original.resolve).toHaveBeenCalledTimes(1)
      expect(service['userInputs'].size).toBe(0)
      expect(service['pendingReplies'].size).toBe(0)
      const writes = vi.mocked(writeFile).mock.calls.length
      await expect(service['canUseTool'](sessionId, 'Bash', {}))
        .resolves.toMatchObject({ behavior: 'deny' })
      await nextTick()
      await store.flush()
      expect(vi.mocked(writeFile).mock.calls).toHaveLength(writes)
    },
  )
})

describe('Reply continuation ownership', () => {
  for (const kind of ['permission', 'input', 'elicitation'] as const) {
    it.each([
      ['idle', 'before'],
      ['idle', 'after'],
      ['error', 'before'],
      ['error', 'after'],
    ] as const)(
      `keeps a Copilot ${kind} reply %s when the provider ends %s confirmation refusal`,
      async (outcome, timing) => {
        const { service, store, provider, finished } = await copilotRunFixture(outcome)
        const pending = await copilotRequest(service, kind)
        vi.mocked(writeFile).mockImplementationOnce(disk.writeFile)
        const gate = holdWrite()
        const refused = expect(pending.reply()).rejects.toThrow('disk full')
        await gate.started
        expect(pending.resolve).toHaveBeenCalledTimes(1)
        if (timing === 'before') {
          provider.finish()
          await nextTick()
        }
        gate.fail(new Error('disk full'))
        await refused
        provider.finish()
        expect(await finished).toBeUndefined()
        expect(store.get(sessionId)?.status).toBe(outcome)
        expect(service['activePrompts'].has(sessionId)).toBe(false)
        expect(kind === 'permission'
          ? store.get(sessionId)?.pendingPermission?.requestId
          : store.get(sessionId)?.pendingUserInput?.requestId).toBe(pending.requestId)
        expect(store.sdkAcceptedReply(sessionId)?.requestId).toBe(pending.requestId)
        await expect(pending.reply('Right')).rejects.toMatchObject({ statusCode: 409 })

        const settled = await pending.reply()
        expect(settled.status).toBe(outcome)
        expect(settled.activity).toBeUndefined()
        expect(settled.pendingPermission).toBeUndefined()
        expect(settled.pendingUserInput).toBeUndefined()
        expect(pending.resolve).toHaveBeenCalledTimes(1)
        const admitted = await store.beginPrompt(
          sessionId, 'Next prompt', randomUUID(), () => !service['activePrompts'].has(sessionId),
        )
        expect(admitted.status).toBe('running')
      },
    )
  }

  for (const providerName of ['copilot', 'claude'] as const) {
    const setup = providerName === 'copilot'
      ? async () => {
          const fixture = await copilotFixture()
          return { ...fixture, pending: await copilotRequest(fixture.service, 'input') }
        }
      : async () => {
          const fixture = await claudeFixture()
          return { ...fixture, pending: await claudeRequest(fixture.service, 'input') }
        }

    it.each(['before', 'after'] as const)(
      `does not revive ${providerName} when completion writes fail %s confirmation refusal`,
      async (timing) => {
      const { service, store, provider, finished } = providerName === 'copilot'
        ? await copilotRunFixture()
        : await claudeRunFixture()
      const pending = service instanceof AgentService
        ? await copilotRequest(service, 'input')
        : await claudeRequest(service, 'input')
      vi.mocked(writeFile).mockRejectedValue(new Error('disk full'))
      if (service instanceof AgentService) {
        vi.mocked(writeFile).mockImplementationOnce(disk.writeFile)
      }
      const gate = holdWrite()
      const refused = expect(pending.reply()).rejects.toThrow('disk full')
      await gate.started
      if (timing === 'before') {
        provider.finish()
        await nextTick()
      }
      gate.fail(new Error('disk full'))
      await refused
      provider.finish()
      expect(await finished).toEqual(new Error('disk full'))
      expect(service instanceof AgentService
        ? service['activePrompts'].has(sessionId)
        : service['active'].has(sessionId)).toBe(false)
      expect(store.get(sessionId)?.status).toBe('waiting')
      expect(store.get(sessionId)?.pendingUserInput?.requestId).toBe(pending.requestId)
      if (service instanceof AgentService) {
        expect(store.sdkAcceptedReply(sessionId)?.requestId).toBe(pending.requestId)
      }
      vi.mocked(writeFile).mockImplementation(disk.writeFile)
      await expect(pending.reply('Right')).rejects.toMatchObject({ statusCode: 409 })

      const settled = await pending.reply()
      expect(settled.status).toBe('idle')
      expect(settled.activity).toBeUndefined()
      expect(settled.pendingUserInput).toBeUndefined()
      expect(pending.resolve).toHaveBeenCalledTimes(1)
      const admitted = await store.beginPrompt(sessionId, 'Next prompt', randomUUID(), () => true)
      expect(admitted.status).toBe('running')
      },
    )

    it(`reads current ${providerName} ownership only when the reply mutation prepares`, async () => {
      const { service, store, pending } = await setup()
      const gate = holdWrite()
      const earlier = store.update(sessionId, (stored) => { stored.title = 'Earlier write' })
      await gate.started
      const settling = pending.reply()
      releasePrompt(service)
      gate.finish()
      await earlier
      const settled = await settling
      expect(settled.status).toBe('idle')
      expect(settled.activity).toBeUndefined()
      expect(pending.resolve).toHaveBeenCalledTimes(1)
    })

    it.each(['idle', 'error'] as const)(
      `preserves an admitted ${providerName} %s state while its owner is still tearing down`,
      async (status) => {
        const { store, pending } = await setup()
        const gate = holdWrite()
        const earlier = store.update(sessionId, (stored) => { stored.title = 'Earlier write' })
        await gate.started
        const completed = store.updateStatus(sessionId, status, `${status} outcome`)
        const settling = pending.reply()
        expect(store.get(sessionId)?.status).toBe('waiting')
        gate.finish()
        await Promise.all([earlier, completed])
        const settled = await settling
        expect(settled.status).toBe(status)
        expect(settled.activity).toBe(`${status} outcome`)
        expect(pending.resolve).toHaveBeenCalledTimes(1)
      },
    )

    it(`preserves a newer ${providerName} prompt that takes ownership before settlement prepares`, async () => {
      const { service, store, pending } = await setup()
      if (providerName === 'copilot') refuseSdkSettlement()
      else vi.mocked(rename).mockRejectedValueOnce(new Error('disk full'))
      await expect(pending.reply()).rejects.toThrow('disk full')
      const gate = holdWrite()
      const earlier = store.update(sessionId, (stored) => { stored.title = 'Earlier write' })
      await gate.started
      const changed = store.updateStatus(sessionId, 'running', 'Newer provider work')
      const settling = pending.reply()
      const nextOwner = ownPrompt(service)
      await expect(pending.reply('Right')).rejects.toMatchObject({ statusCode: 409 })
      gate.finish()
      await Promise.all([earlier, changed])
      const settled = await settling
      expect(settled).toMatchObject({ status: 'running', activity: 'Newer provider work' })
      expect(service instanceof AgentService
        ? service['activePrompts'].get(sessionId)
        : service['active'].get(sessionId)).toBe(nextOwner)
      expect(pending.resolve).toHaveBeenCalledTimes(1)
    })

    it.each(['permission', 'input'] as const)(
      `preserves a newer ${providerName} %s after the original provider owner ends`,
      async (kind) => {
        const { service, store, pending } = await setup()
        if (providerName === 'copilot') refuseSdkSettlement()
        else vi.mocked(rename).mockRejectedValueOnce(new Error('disk full'))
        await expect(pending.reply()).rejects.toThrow('disk full')
        releasePrompt(service)
        const newer = service instanceof AgentService
          ? await copilotRequest(service, kind)
          : await claudeRequest(service, kind)
        const field = kind === 'permission' ? 'pendingPermission' : 'pendingUserInput'
        const card = store.get(sessionId)?.[field]
        const settled = await pending.reply()
        expect(settled.status).toBe('waiting')
        expect(settled[field]).toEqual(card)
        expect(newer.resolve).not.toHaveBeenCalled()
        expect(pending.resolve).toHaveBeenCalledTimes(1)
        const ended = await newer.reply()
        expect(ended.status).toBe('idle')
        expect(newer.resolve).toHaveBeenCalledTimes(1)
      },
    )
  }
})

// #1083: write-ahead. The answer is saved on its question before the dismissal,
// and whichever write clears the question puts it first in the queue, which
// delivers it; nothing is sent directly.
const beside = {
  requestId: 'terminal-permission:request', title: 'Run the build', kind: 'terminal',
  options: [{ optionId: 'terminal:allow', name: 'Yes', kind: 'allow_once' }],
} as const

describe('Answers queued with the clear of their question', () => {
  const older = [
    { id: 'queued-1', content: 'First queued follow-up', createdAt: '2026-09-06T00:00:01.000Z' },
    { id: 'queued-2', content: 'Second queued follow-up', createdAt: '2026-09-06T00:00:02.000Z' },
  ]
  const olderContents = older.map((prompt) => prompt.content)
  const failedHead = {
    state: 'error', promptId: 'queued-1', updatedAt: '2026-09-06T00:00:03.000Z', message: 'Synthetic refusal',
  }
  const failedMessage = { content: 'Earlier failed message', failedAt: '2026-09-06T00:00:04.000Z' }

  // Escape is confirmed and the tool completes, so each site clears the card.
  async function clearedAnswerFixture(site: 'free-text' | 'form') {
    const f = await staleFormFixture()
    f.dismiss.mockResolvedValue(true)
    f.wait.mockResolvedValue(true)
    const requestId = site === 'form' ? f.requestId : 'persisted-user-input:ask-call'
    if (site === 'free-text') {
      await f.store.update(sessionId, (session) => {
        session.pendingUserInput = {
          requestId, question: 'Which branch?', choices: ['main'], allowFreeform: true,
        }
      })
    }
    const input: UserInputReplyInput = site === 'form' ? f.input : { answer: 'Use the release branch', wasFreeform: true }
    const content = site === 'form' ? retainedAnswer : 'Use the release branch'
    const reply = () => f.service.replyUserInput(sessionId, requestId, input)
    return { ...f, requestId, content, reply }
  }

  function queueOlder(f: { store: SessionStore }, extra: (session: never) => void = () => {}) {
    return f.store.update(sessionId, (session) => {
      session.queuedPrompts = structuredClone(older) as never
      session.queuedCount = older.length
      extra(session as never)
    })
  }

  function stubWake(f: { service: AgentService }) {
    const service = f.service as never as {
      resumeQueueAfterMutation: () => void, wakeDeferredQueue: () => void, wakeSdkQueue: () => void,
    }
    return {
      resume: vi.spyOn(service, 'resumeQueueAfterMutation').mockImplementation(() => {}),
      deferred: vi.spyOn(service, 'wakeDeferredQueue').mockImplementation(() => {}),
      sdk: vi.spyOn(service, 'wakeSdkQueue').mockImplementation(() => {}),
    }
  }

  const queuedContents = (f: { store: SessionStore }) =>
    f.store.get(sessionId)?.queuedPrompts?.map((prompt) => prompt.content)

  // Copilot's log once the question's tool has completed, its turn going on;
  // empty until `complete`. Reads wait for `gate`, so a pass can be held there.
  function questionLog(f: { service: AgentService }, toolCallId: string) {
    const at = (second: number) => `2026-09-06T00:00:${String(second).padStart(2, '0')}.000Z`
    let open = () => {}
    const log = {
      events: [] as SessionEvent[],
      gate: Promise.resolve(),
      hold() { log.gate = new Promise<void>((resolve) => { open = resolve }) },
      open: () => open(),
      reader: vi.fn(async () => { await log.gate; return log.events }),
      complete() {
        log.events = [
          { type: 'user.message', id: 'e1', parentId: null, timestamp: at(1), data: { content: 'Ask me' } },
          { type: 'assistant.turn_start', id: 'e2', parentId: 'e1', timestamp: at(2), data: { turnId: '1' } },
          { type: 'tool.execution_complete', id: 'e3', parentId: 'e2', timestamp: at(9), data: { toolCallId, success: true } },
        ] as never
      },
    }
    const internals = f.service as never as Record<'sessionEventReader' | 'sessionEventVersion', unknown>
    internals.sessionEventReader = log.reader
    internals.sessionEventVersion = async () => `events-v${log.events.length}`
    f.service['externalSessionIds'].add(sessionId)
    f.service['activePrompts'].delete(sessionId)
    return log
  }

  const deliveredCopies = (f: { store: SessionStore, send: { mock: { calls: unknown[][] } } }, content: string) =>
    [...queuedContents(f) ?? [], ...f.send.mock.calls.map((call) => call[1])].filter((text) => text === content).length

  it.each(['free-text', 'form'] as const)(
    'queues the %s answer first in the write that clears its card, and wakes the queue', async (site) => {
      const f = await clearedAnswerFixture(site)
      await queueOlder(f)
      const wake = stubWake(f)
      const clear = vi.spyOn(f.store, 'clearPendingRequest')

      await expect(f.reply()).resolves.toMatchObject({ pendingUserInput: undefined, status: 'idle' })

      expect(clear).toHaveBeenCalledOnce()
      expect(f.send).not.toHaveBeenCalled()
      expect(queuedContents(f)).toEqual([f.content, ...olderContents])
      expect(f.store.get(sessionId)?.queuedCount).toBe(3)
      expect(wake.resume).toHaveBeenCalledExactlyOnceWith(sessionId, expect.anything(), true)
      expect(wake.sdk).not.toHaveBeenCalled()
      expect(f.service['terminalFormContinuations'].size).toBe(0)
      // A retry of the same reply finds no question and queues nothing again.
      await expect(f.reply()).rejects.toThrow()
      expect(queuedContents(f)).toHaveLength(3)
    },
  )

  it('lets the woken queue type the answer before the older prompts', async () => {
    const f = await clearedAnswerFixture('free-text')
    f.service['externalSessionIds'].add(sessionId)
    await queueOlder(f)

    await expect(f.reply()).resolves.toMatchObject({ pendingUserInput: undefined })

    await vi.waitFor(() => expect(f.send).toHaveBeenCalled(), { timeout: 10_000 })
    expect(f.send.mock.calls[0]?.[1]).toBe(f.content)
    expect(f.send.mock.calls.filter((call) => call[1] === f.content)).toHaveLength(1)
  })

  it('types the answer at an idle prompt without waiting for any timer', async () => {
    const f = await clearedAnswerFixture('free-text')
    f.service['externalSessionIds'].add(sessionId)
    let typed = () => {}
    const delivered = new Promise<string>((resolve) => { typed = () => resolve('typed') })
    f.send.mockImplementation(async () => { typed(); return true })
    const realTimeout = globalThis.setTimeout
    vi.useFakeTimers({ toFake: ['setTimeout', 'setInterval'] })
    try {
      await f.reply()
      // No fake timer is advanced, so a polling interval or retry delay never fires.
      const waiting = new Promise<string>((resolve) => realTimeout(() => resolve('waiting'), 5_000))
      await expect(Promise.race([delivered, waiting])).resolves.toBe('typed')
      expect(f.send.mock.calls[0]?.[1]).toBe(f.content)
    } finally {
      vi.useRealTimers()
    }
  })

  it.each(['free-text', 'form'] as const)(
    'puts the %s answer behind a failed queue head, which keeps the queue shut', async (site) => {
      const f = await clearedAnswerFixture(site)
      await queueOlder(f, (session: { queueState?: unknown }) => { session.queueState = structuredClone(failedHead) })
      stubWake(f)

      await expect(f.reply()).resolves.toMatchObject({ pendingUserInput: undefined })

      expect(queuedContents(f)).toEqual([olderContents[0], f.content, olderContents[1]])
      expect(f.store.get(sessionId)?.queueState).toMatchObject({ state: 'error', promptId: 'queued-1' })
    },
  )

  it('queues a second answer of the same turn behind the first one, and both ahead of an older steer', async () => {
    const f = await clearedAnswerFixture('free-text')
    await queueOlder(f, (session: { queuedPrompts: unknown[], queuedCount: number }) => {
      session.queuedPrompts.unshift({ id: 'steer-0', content: 'An older steer', createdAt: '2026-09-06T00:00:00.500Z', steer: true })
      session.queuedCount += 1
    })
    stubWake(f)
    await expect(f.reply()).resolves.toMatchObject({ pendingUserInput: undefined })
    await f.store.update(sessionId, (session) => {
      session.pendingUserInput = { requestId: 'persisted-user-input:next', question: 'Which tag?', choices: [], allowFreeform: true }
    })

    await f.service.replyUserInput(sessionId, 'persisted-user-input:next', { answer: 'Use v2', wasFreeform: true })

    expect(queuedContents(f)).toEqual([f.content, 'Use v2', 'An older steer', ...olderContents])
  })

  it('queues the answer first behind a failed message, which keeps it waiting', async () => {
    const f = await clearedAnswerFixture('free-text')
    await queueOlder(f, (session: { failedPrompt?: unknown }) => {
      session.failedPrompt = structuredClone(failedMessage)
    })
    stubWake(f)

    await expect(f.reply()).resolves.toMatchObject({ pendingUserInput: undefined })

    expect(queuedContents(f)).toEqual([f.content, ...olderContents])
    expect(f.store.get(sessionId)?.failedPrompt).toEqual(failedMessage)
  })

  it.each(['interrupted', 'archived'] as const)(
    'keeps the answer in the queue of a session %s during the dismissal, for its reopen', async (state) => {
      const f = await clearedAnswerFixture('free-text')
      await queueOlder(f)
      stubWake(f)
      f.dismiss.mockImplementationOnce(async () => {
        await f.store.update(sessionId, (session) => {
          if (state === 'interrupted') session.interruption = { detectedAt: new Date().toISOString(), previousStatus: 'running', cause: 'restart' }
          else session.archivedAt = '2026-09-06T00:00:06.000Z'
        })
        return true
      })

      await expect(f.reply()).resolves.toMatchObject({ pendingUserInput: undefined })

      expect(queuedContents(f)).toEqual([f.content, ...olderContents])
    },
  )

  it('discards the answer with the rest of the queue when the session is closed during the dismissal', async () => {
    const f = await clearedAnswerFixture('free-text')
    await queueOlder(f)
    stubWake(f)
    f.dismiss.mockImplementationOnce(async () => {
      await f.store.closeSession(sessionId)
      return true
    })

    await Promise.allSettled([f.reply()])

    expect(f.store.get(sessionId)?.pendingUserInput).toBeUndefined()
    expect(queuedContents(f)).toEqual([])
  })

  it('keeps a free-text answer whose clear failed after the dismissal and queues it once the tool has completed', async () => {
    const f = await clearedAnswerFixture('free-text')
    await queueOlder(f)
    stubWake(f)
    vi.spyOn(f.store, 'clearPendingRequest').mockRejectedValueOnce(new Error('disk full'))

    await expect(f.reply()).rejects.toThrow('disk full')
    expect(f.store.get(sessionId)?.pendingUserInput).toMatchObject({
      requestId: f.requestId, savedAnswer: { content: f.content },
    })
    expect(queuedContents(f)).toEqual(olderContents)
    f.complete.mockResolvedValue(true)

    await expect(f.reply()).resolves.toMatchObject({ pendingUserInput: undefined })
    expect(queuedContents(f)).toEqual([f.content, ...olderContents])
    expect(f.dismiss).toHaveBeenCalledOnce()
    expect(f.service['terminalFormContinuations'].size).toBe(0)
  })

  it('dismisses again when the clear failed and the tool has not completed, then queues the answer once', async () => {
    const f = await clearedAnswerFixture('free-text')
    await queueOlder(f)
    stubWake(f)
    vi.spyOn(f.store, 'clearPendingRequest').mockRejectedValueOnce(new Error('disk full'))

    await expect(f.reply()).rejects.toThrow('disk full')
    await expect(f.reply()).resolves.toMatchObject({ pendingUserInput: undefined })

    expect(f.dismiss).toHaveBeenCalledTimes(2)
    expect(queuedContents(f)).toEqual([f.content, ...olderContents])
  })

  it('answers once the write is committed even if publishing it fails, and a retry queues nothing more', async () => {
    const f = await clearedAnswerFixture('form')
    await queueOlder(f)
    stubWake(f)
    const service = f.service as never as { publish: (session: SessionDetail) => void }
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {})
    const publish = service.publish.bind(f.service)
    let failed = false
    vi.spyOn(service, 'publish').mockImplementation((session) => {
      if (!failed && session.queuedPrompts?.some((prompt) => prompt.content === f.content)) {
        failed = true
        throw new Error('Synthetic listener failure')
      }
      publish(session)
    })

    await expect(f.reply()).resolves.toMatchObject({ pendingUserInput: undefined })
    expect(failed).toBe(true)
    expect(logged).toHaveBeenCalled()
    expect(f.service['terminalFormContinuations'].size).toBe(0)
    await expect(f.reply()).rejects.toThrow()
    expect(queuedContents(f)).toEqual([f.content, ...olderContents])
  })

  it.each(['stop', 'clear'] as const)(
    'refuses the answer and keeps its card when %s holds the session at the write', async (holder) => {
      const f = await clearedAnswerFixture('free-text')
      await queueOlder(f)
      const wake = stubWake(f)
      let release = () => {}
      const held = new Promise<void>((resolve) => { release = resolve })
      let clearing: Promise<unknown> | undefined
      f.dismiss.mockImplementationOnce(async () => {
        if (holder === 'stop') f.service['admissions'].blockLaunch(sessionId)
        else clearing = f.service['admissions'].exclusive(sessionId, () => held)
        return true
      })

      await expect(f.reply()).rejects.toMatchObject({ statusCode: 409 })

      expect(f.store.get(sessionId)?.pendingUserInput?.requestId).toBe(f.requestId)
      expect(queuedContents(f)).toEqual(olderContents)
      expect(wake.resume).not.toHaveBeenCalled()
      release()
      await clearing
    },
  )

  it('types the answer in the pane its reply probe found, even before discovery classifies the owner', async () => {
    const f = await clearedAnswerFixture('free-text')
    expect(f.service['externalSessionIds'].has(sessionId)).toBe(false)
    const sdkWake = vi.spyOn(f.service as never as { wakeSdkQueue: () => void }, 'wakeSdkQueue')

    await expect(f.reply()).resolves.toMatchObject({ pendingUserInput: undefined })

    await vi.waitFor(() => expect(f.send).toHaveBeenCalled(), { timeout: 10_000 })
    expect(f.send.mock.calls[0]?.[1]).toBe(f.content)
    expect(sdkWake).not.toHaveBeenCalled()
    expect(f.service['liveTerminalAdmissions'].has(sessionId)).toBe(true)
  })

  it('queues one answer when two tabs send the same reply at once', async () => {
    const f = await clearedAnswerFixture('free-text')
    await queueOlder(f)
    stubWake(f)

    const results = await Promise.allSettled([f.reply(), f.reply()])

    expect(results.map((result) => result.status)).toEqual(['fulfilled', 'fulfilled'])
    expect(queuedContents(f)).toEqual([f.content, ...olderContents])
  })

  it.each(['free-text', 'form'] as const)(
    'saves the %s answer on its question before the dismissal key is pressed', async (site) => {
      const f = await clearedAnswerFixture(site)
      stubWake(f)
      const atDismissal: unknown[] = []
      f.dismiss.mockImplementationOnce(async () => {
        atDismissal.push(f.store.get(sessionId)?.pendingUserInput?.savedAnswer)
        return true
      })

      await expect(f.reply()).resolves.toMatchObject({ pendingUserInput: undefined })

      expect(atDismissal).toEqual([{ content: f.content, at: expect.any(String) }])
      expect(queuedContents(f)).toEqual([f.content])
    },
  )

  it('queues the answer once, by the next pass, when the reply\'s write after the dismissal fails', async () => {
    const f = await clearedAnswerFixture('free-text')
    await queueOlder(f)
    stubWake(f)
    const log = questionLog(f, 'ask-call')
    f.dismiss.mockImplementationOnce(async () => {
      log.complete()
      await f.service.refreshTranscripts()
      vi.mocked(rename).mockRejectedValueOnce(new Error('disk full'))
      return true
    })

    await Promise.allSettled([f.reply()])
    expect(f.store.get(sessionId)?.pendingUserInput?.savedAnswer?.content).toBe(f.content)
    await f.service.refreshTranscripts()

    expect(f.store.get(sessionId)?.pendingUserInput).toBeUndefined()
    expect(queuedContents(f)).toEqual([f.content, ...olderContents])
  })

  it('keeps the saved answer when a refresh observes the same question again', async () => {
    const f = await clearedAnswerFixture('free-text')
    await queueOlder(f)
    const card = structuredClone(f.store.get(sessionId)!.pendingUserInput!)
    await f.store.saveAnswer(sessionId, f.requestId, f.content)

    await f.store.replaceTranscript(sessionId, (session) => session.messages, 'waiting', undefined, undefined, undefined, false, card)

    expect(f.store.get(sessionId)?.pendingUserInput).toMatchObject({ requestId: f.requestId, savedAnswer: { content: f.content } })
    expect(queuedContents(f)).toEqual(olderContents)
  })

  it('queues the saved answer of a stale question when the conversation is recovered', async () => {
    const f = await clearedAnswerFixture('free-text')
    await queueOlder(f)
    await f.store.update(sessionId, (session) => {
      session.status = 'idle'
      session.pendingUserInput = {
        ...session.pendingUserInput!, stale: true, savedAnswer: { content: f.content, at: '2026-09-06T00:00:05.000Z' },
      }
    })

    const replacement = await f.store.replaceWithRecoveredSession(sessionId, 'reply-replacement', 'manual', 0, false, 'Recovery seed')

    expect(replacement.pendingUserInput).toBeUndefined()
    expect(replacement.queuedPrompts?.map((prompt) => prompt.content)).toEqual([f.content, ...olderContents])
  })

  it('refuses to save an answer on anything but a persisted terminal question', async () => {
    const f = await clearedAnswerFixture('free-text')
    await f.store.update(sessionId, (session) => { session.pendingUserInput!.requestId = 'terminal:ask' })

    await expect(Promise.resolve().then(() => f.store.saveAnswer(sessionId, 'terminal:ask', f.content))).rejects
      .toThrow('only on a persisted terminal question')
    expect(f.store.get(sessionId)?.pendingUserInput?.savedAnswer).toBeUndefined()
  })

  it('withdraws the answer and keeps the question when it was not dismissed and the prompt is still showing', async () => {
    const f = await clearedAnswerFixture('free-text')
    await queueOlder(f)
    stubWake(f)
    f.dismiss.mockResolvedValueOnce(false)
    f.inputReady.mockResolvedValue(false)

    await expect(f.reply()).rejects.toMatchObject({ statusCode: 409, uncertainDelivery: false })

    expect(f.store.get(sessionId)?.pendingUserInput?.requestId).toBe(f.requestId)
    expect(f.store.get(sessionId)?.pendingUserInput?.savedAnswer).toBeUndefined()
    expect(queuedContents(f)).toEqual(olderContents)
  })

  it('drops the answer when it was not dismissed and the tool completed meanwhile', async () => {
    const f = await clearedAnswerFixture('free-text')
    await queueOlder(f)
    stubWake(f)
    f.dismiss.mockResolvedValueOnce(false)
    f.complete.mockResolvedValueOnce(false).mockResolvedValue(true)

    await expect(f.reply()).resolves.toMatchObject({ pendingUserInput: undefined })

    expect(queuedContents(f)).toEqual(olderContents)
  })

  it.each(['cancel', 'decline'] as const)('withdraws a saved answer nothing is delivering and goes on to %s the question', async (action) => {
    const f = await clearedAnswerFixture('free-text')
    stubWake(f)
    await f.store.saveAnswer(sessionId, f.requestId, f.content)
    const save = f.store.saveAnswer.bind(f.store)
    vi.spyOn(f.store, 'saveAnswer').mockRejectedValueOnce(new Error('disk full')).mockImplementation(save)
    const dismissal = () => f.service.replyUserInput(sessionId, f.requestId, { answer: '', wasFreeform: false, action })

    await expect(dismissal()).rejects.toThrow('disk full')
    expect(f.store.get(sessionId)?.pendingUserInput?.savedAnswer?.content).toBe(f.content)

    await expect(dismissal()).resolves.toMatchObject({ pendingUserInput: undefined })
    expect(queuedContents(f) ?? []).toEqual([])
    expect(f.dismiss).not.toHaveBeenCalled()
  })

  it('replaces a saved answer with a different free-text answer and queues only the new one', async () => {
    const f = await clearedAnswerFixture('free-text')
    stubWake(f)
    await f.store.update(sessionId, (session) => {
      session.pendingUserInput!.savedAnswer = { content: 'An older answer', at: '2026-09-06T00:00:05.000Z' }
    })

    await expect(f.reply()).resolves.toMatchObject({ pendingUserInput: undefined })

    expect(queuedContents(f)).toEqual([f.content])
  })

  it('does not fill a form again once its answer is saved, and queues it after the dismissal', async () => {
    const f = await clearedAnswerFixture('form')
    stubWake(f)
    await f.store.update(sessionId, (session) => {
      session.pendingUserInput!.savedAnswer = { content: f.content, at: '2026-09-06T00:00:05.000Z' }
    })

    await expect(f.reply()).resolves.toMatchObject({ pendingUserInput: undefined })

    expect(f.fill).not.toHaveBeenCalled()
    expect(queuedContents(f)).toEqual([f.content])
  })

  it('steers the answer into the turn that goes on after a declined form, once the pass after the reply takes it in', async () => {
    const f = await clearedAnswerFixture('form')
    const log = questionLog(f, 'form-call')
    let atPass: SessionDetail | undefined
    // Declining completes the tool and Copilot carries on with its turn; the
    // watcher's pass meanwhile leaves the card to the reply.
    f.dismiss.mockImplementationOnce(async () => {
      f.capture.mockResolvedValue(workingComposer)
      log.complete()
      await f.service.refreshTranscripts()
      atPass = structuredClone(f.store.get(sessionId))
      return true
    })

    await expect(f.reply()).resolves.toMatchObject({ pendingUserInput: undefined })
    expect(atPass?.pendingUserInput?.requestId).toBe(f.requestId)
    expect(f.store.get(sessionId)?.queuedPrompts?.[0]).toMatchObject({ content: f.content, steer: true })

    await f.service.refreshTranscripts()
    await vi.waitFor(() => expect(f.send).toHaveBeenCalledExactlyOnceWith(
      sessionId, f.content, false, { allowDuringAgentExecution: true },
    ), { timeout: 10_000 })
  })

  it.each([
    ['refresh', 'before'], ['refresh', 'during'], ['question', 'before'], ['question', 'during'],
    ['permission', 'before'], ['permission', 'during'],
  ] as const)('leaves the card to the reply when a %s pass starts %s it, and the next pass takes the change in', async (kind, when) => {
    const f = await clearedAnswerFixture('free-text')
    stubWake(f)
    const log = questionLog(f, 'ask-call')
    const shows = {
      question: { requestId: 'terminal:ask', question: 'Which branch next?', choices: ['main'], allowFreeform: true },
      permission: {
        requestId: 'terminal-permission:request', title: 'Run the build', kind: 'terminal',
        options: [{ optionId: 'terminal:allow', name: 'Yes', kind: 'allow_once' }],
      },
    }
    let shown: typeof kind | undefined
    let entered = false
    const probe = (card: 'question' | 'permission') => vi.fn(async () => {
      entered = true
      await log.gate
      return shown === card ? shows[card] : undefined
    })
    f.terminal.pendingUserInput = probe('question') as never
    f.terminal.pendingPermission = probe('permission') as never
    f.service['terminalApprovalRequests'] = vi.fn(async () => [])
    const pass = () => kind === 'refresh' ? f.service.refreshTranscripts() : f.service['syncTerminalUserInput'](sessionId)
    let running: Promise<void> | undefined
    if (when === 'before') {
      log.hold()
      running = pass()
      await vi.waitFor(() => expect(entered).toBe(true))
    }
    let atPass: SessionDetail | undefined
    f.dismiss.mockImplementationOnce(async () => {
      log.complete()
      f.complete.mockResolvedValue(true)
      shown = kind
      if (running) {
        log.open()
        await running
      } else await pass()
      atPass = structuredClone(f.store.get(sessionId))
      return true
    })

    await expect(f.reply()).resolves.toMatchObject({ pendingUserInput: undefined })

    expect(atPass).toMatchObject({ pendingUserInput: { requestId: f.requestId, savedAnswer: { content: f.content } } })
    expect(atPass?.pendingPermission).toBeUndefined()
    expect(deliveredCopies(f, f.content)).toBe(1)
    // The pane is looked at again once its two-second pause is over.
    f.service['terminalUserInputChecks'].delete(sessionId)
    await pass()
    if (kind === 'refresh') expect(f.service['eventLogVersions'].get(sessionId)).toBe('events-v3')
    if (kind === 'question') expect(f.store.get(sessionId)?.pendingUserInput?.requestId).toBe('terminal:ask')
    if (kind === 'permission') expect(f.store.get(sessionId)?.pendingPermission?.requestId).toBe('terminal-permission:request')
    expect(deliveredCopies(f, f.content)).toBe(1)
  })

  it('ends a reply whose terminal hangs at its 90 s deadline with the answer saved, and presses nothing when the lock comes free later', async () => {
    const f = await clearedAnswerFixture('free-text')
    stubWake(f)
    const log = questionLog(f, 'ask-call')
    f.wait.mockResolvedValue(false)
    let lockFree: (() => void) | undefined
    let pressed: boolean | undefined
    f.dismiss.mockImplementationOnce(async (...args: unknown[]) => {
      await new Promise<void>((resolve) => { lockFree = resolve })
      pressed = await (args[3] as { stillPending: () => Promise<boolean> }).stillPending()
      return pressed
    })
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] })
    let settled: unknown
    try {
      void f.reply().then(() => { settled = 'resolved' }, (error: unknown) => { settled = error })
      await vi.waitFor(() => expect(lockFree).toBeDefined())
      await vi.advanceTimersByTimeAsync(90_000)
      expect(settled).toMatchObject({ statusCode: 409, uncertainDelivery: true })
      // The abandoned dismissal gets the terminal after its deadline, the tool still open.
      lockFree!()
      await vi.waitFor(() => expect(pressed).toBeDefined())
      expect(pressed).toBe(false)
    } finally {
      lockFree?.()
      vi.useRealTimers()
    }
    expect(f.store.get(sessionId)?.pendingUserInput).toMatchObject({ requestId: f.requestId, savedAnswer: { content: f.content } })

    // The hold ended with the reply, so the next pass takes the log in.
    log.complete()
    await f.service.refreshTranscripts()
    expect(f.store.get(sessionId)?.pendingUserInput).toBeUndefined()
    expect(deliveredCopies(f, f.content)).toBe(1)
  })

  it('keeps a saved answer on its question beside a permission until the log closes the question', async () => {
    const f = await clearedAnswerFixture('free-text')
    stubWake(f)
    const log = questionLog(f, 'ask-call')
    await f.store.saveAnswer(sessionId, f.requestId, f.content)
    f.terminal.pendingPermission = vi.fn(async () => ({
      requestId: 'terminal-permission:request', title: 'Run the build', kind: 'terminal',
      options: [{ optionId: 'terminal:allow', name: 'Yes', kind: 'allow_once' }],
    })) as never
    f.service['terminalApprovalRequests'] = vi.fn(async () => [])

    await f.service['syncTerminalUserInput'](sessionId)

    expect(f.store.get(sessionId)).toMatchObject({
      status: 'waiting',
      pendingPermission: { requestId: 'terminal-permission:request' },
      pendingUserInput: { requestId: f.requestId, savedAnswer: { content: f.content } },
    })
    expect(queuedContents(f) ?? []).toEqual([])

    log.complete()
    f.complete.mockResolvedValue(true)
    await f.service.refreshTranscripts()

    expect(f.store.get(sessionId)).toMatchObject({
      status: 'waiting', pendingUserInput: undefined, pendingPermission: { requestId: 'terminal-permission:request' },
    })
    expect(queuedContents(f)).toEqual([f.content])
    expect(f.send).not.toHaveBeenCalled()
  })

  it('stays waiting when the pane sync clears a permission beside a question that remains', async () => {
    const f = await clearedAnswerFixture('free-text')
    stubWake(f)
    questionLog(f, 'ask-call')
    await f.store.saveAnswer(sessionId, f.requestId, f.content)
    let permission: object | undefined = {
      requestId: 'terminal-permission:request', title: 'Run the build', kind: 'terminal',
      options: [{ optionId: 'terminal:allow', name: 'Yes', kind: 'allow_once' }],
    }
    f.terminal.pendingPermission = vi.fn(async () => permission) as never
    f.service['terminalApprovalRequests'] = vi.fn(async () => [])
    f.service['terminalContinuationState'] = vi.fn(async () => ({ status: 'running', activity: 'Continuing' })) as never
    await f.service['syncTerminalUserInput'](sessionId)

    permission = undefined
    await f.service['syncTerminalUserInput'](sessionId)

    expect(f.store.get(sessionId)).toMatchObject({
      status: 'waiting', pendingPermission: undefined,
      pendingUserInput: { requestId: f.requestId, savedAnswer: { content: f.content } },
    })
    expect(f.store.get(sessionId)?.activity).toBe(f.store.get(sessionId)?.pendingUserInput?.question)
  })

  it('keeps a question beside the permission when its answer is saved while the permission probe runs', async () => {
    const f = await clearedAnswerFixture('free-text')
    stubWake(f)
    questionLog(f, 'ask-call')
    f.terminal.pendingPermission = vi.fn(async () => {
      await f.store.saveAnswer(sessionId, f.requestId, f.content)
      return {
        requestId: 'terminal-permission:request', title: 'Run the build', kind: 'terminal',
        options: [{ optionId: 'terminal:allow', name: 'Yes', kind: 'allow_once' }],
      }
    }) as never
    f.service['terminalApprovalRequests'] = vi.fn(async () => [])

    await f.service['syncTerminalUserInput'](sessionId)

    expect(f.store.get(sessionId)).toMatchObject({
      pendingPermission: { requestId: 'terminal-permission:request' },
      pendingUserInput: { requestId: f.requestId, savedAnswer: { content: f.content } },
    })
    expect(queuedContents(f) ?? []).toEqual([])
  })

  it('keeps the card when an uncertain reply saves its answer and ends while the pane probe runs', async () => {
    const f = await clearedAnswerFixture('free-text')
    stubWake(f)
    f.dismiss.mockRejectedValueOnce(new Error('tmux went away'))
    f.wait.mockResolvedValue(false)
    f.service['terminalApprovalRequests'] = vi.fn(async () => [])
    f.terminal.pendingUserInput = vi.fn(async () => {
      await expect(f.reply()).rejects.toMatchObject({ uncertainDelivery: true })
      return { requestId: 'terminal:ask', question: 'Which branch next?', choices: ['main'], allowFreeform: true }
    }) as never

    await f.service['syncTerminalUserInput'](sessionId)

    expect(f.store.get(sessionId)?.pendingUserInput).toMatchObject({ requestId: f.requestId, savedAnswer: { content: f.content } })
    expect(queuedContents(f) ?? []).toEqual([])
  })

  it('queues the newest answer when a retry with other text finds the tool completed', async () => {
    const f = await clearedAnswerFixture('free-text')
    stubWake(f)
    await f.store.saveAnswer(sessionId, f.requestId, 'An earlier answer')
    f.complete.mockResolvedValue(true)

    await expect(f.reply()).resolves.toMatchObject({ pendingUserInput: undefined })

    expect(queuedContents(f)).toEqual([f.content])
    expect(f.dismiss).not.toHaveBeenCalled()
  })

  it('withdraws a saved answer on Cancel beside a permission, so the completed tool queues nothing', async () => {
    const f = await clearedAnswerFixture('free-text')
    stubWake(f)
    const log = questionLog(f, 'ask-call')
    await f.store.saveAnswer(sessionId, f.requestId, f.content)
    await f.store.update(sessionId, (session) => { session.pendingPermission = structuredClone(beside) })

    await expect(f.service.replyUserInput(sessionId, f.requestId, { answer: '', wasFreeform: false, action: 'cancel' }))
      .rejects.toMatchObject({ statusCode: 409, uncertainDelivery: false, message: 'Answer the permission first. Your saved answer was withdrawn.' })
    expect(f.dismiss).not.toHaveBeenCalled()
    expect(f.store.get(sessionId)?.pendingUserInput?.savedAnswer).toBeUndefined()
    log.complete()
    f.complete.mockResolvedValue(true)
    await f.service.refreshTranscripts()

    expect(f.store.get(sessionId)?.pendingUserInput).toBeUndefined()
    expect(queuedContents(f) ?? []).toEqual([])
  })

  it('withdraws and presses nothing when a saved form is declined beside a permission after a restart', async () => {
    const f = await clearedAnswerFixture('form')
    stubWake(f)
    // Restored state: the answer and the permission are on record, no reply in memory.
    await f.store.saveAnswer(sessionId, f.requestId, f.content)
    await f.store.update(sessionId, (session) => { session.pendingPermission = structuredClone(beside) })

    await expect(f.service.replyUserInput(sessionId, f.requestId, { ...f.input, action: 'decline' }))
      .rejects.toMatchObject({ statusCode: 409, uncertainDelivery: false, message: 'Answer the permission first. Your saved answer was withdrawn.' })

    expect(f.dismiss).not.toHaveBeenCalled()
    expect(f.store.get(sessionId)?.pendingUserInput).toMatchObject({ requestId: f.requestId })
    expect(f.store.get(sessionId)?.pendingUserInput?.savedAnswer).toBeUndefined()
  })

  it('asks for the permission first when a form reply is retried beside it', async () => {
    const f = await clearedAnswerFixture('form')
    stubWake(f)
    f.wait.mockResolvedValue(false)
    await f.reply().catch(() => undefined)
    const presses = f.dismiss.mock.calls.length
    await f.store.update(sessionId, (session) => { session.pendingPermission = structuredClone(beside) })

    await expect(f.reply()).rejects.toMatchObject({ statusCode: 409, uncertainDelivery: false, message: 'Answer the permission first.' })
    expect(f.dismiss).toHaveBeenCalledTimes(presses)
  })

  it('asks for the permission first when the question is answered again beside it', async () => {
    const f = await clearedAnswerFixture('free-text')
    stubWake(f)
    questionLog(f, 'ask-call')
    await f.store.saveAnswer(sessionId, f.requestId, f.content)
    await f.store.update(sessionId, (session) => { session.pendingPermission = structuredClone(beside) })

    await expect(f.reply()).rejects.toMatchObject({ statusCode: 409, uncertainDelivery: false, message: 'Answer the permission first.' })
    expect(f.dismiss).not.toHaveBeenCalled()
  })

  it('queues nothing when a refresh runs while Cancel withdraws a saved answer', async () => {
    const f = await clearedAnswerFixture('free-text')
    stubWake(f)
    const log = questionLog(f, 'ask-call')
    await f.store.saveAnswer(sessionId, f.requestId, f.content)
    const save = f.store.saveAnswer.bind(f.store)
    vi.spyOn(f.store, 'saveAnswer').mockImplementationOnce(async (...args) => {
      log.complete()
      f.complete.mockResolvedValue(true)
      await f.service.refreshTranscripts()
      return save(...args)
    })

    await f.service.replyUserInput(sessionId, f.requestId, { answer: '', wasFreeform: false, action: 'cancel' })

    expect(f.store.get(sessionId)?.pendingUserInput).toBeUndefined()
    expect(queuedContents(f) ?? []).toEqual([])
  })

  it('presses no Escape when the tool completes while the free-text reply waits for the terminal', async () => {
    const f = await clearedAnswerFixture('free-text')
    stubWake(f)
    let pressed = false
    f.dismiss.mockImplementationOnce((async (...args: unknown[]) => {
      f.complete.mockResolvedValue(true)
      const options = args[3] as { stillPending?: () => Promise<boolean> } | undefined
      if (options?.stillPending && !(await options.stillPending())) return false
      pressed = true
      return true
    }) as never)

    await expect(f.reply()).resolves.toMatchObject({ pendingUserInput: undefined })

    expect(pressed).toBe(false)
    expect(queuedContents(f) ?? []).toEqual([])
  })

  it('drops the answer when nothing was dismissed and the tool completes while the prompt is probed', async () => {
    const f = await clearedAnswerFixture('free-text')
    stubWake(f)
    f.dismiss.mockResolvedValueOnce(false)
    f.inputReady.mockImplementation(async () => {
      f.complete.mockResolvedValue(true)
      return true
    })

    await expect(f.reply()).resolves.toMatchObject({ pendingUserInput: undefined })

    expect(queuedContents(f) ?? []).toEqual([])
    expect(f.send).not.toHaveBeenCalled()
  })

  it('keeps a question whose answer is saved while the log still waits on it, whatever the pane shows', async () => {
    const f = await clearedAnswerFixture('free-text')
    stubWake(f)
    await f.store.saveAnswer(sessionId, f.requestId, f.content)
    f.terminal.pendingUserInput = vi.fn(async () => ({
      requestId: 'terminal:ask', question: 'Which branch?', choices: ['main'], allowFreeform: true,
    })) as never
    f.service['terminalApprovalRequests'] = vi.fn(async () => [])

    await f.service['syncTerminalUserInput'](sessionId)
    expect(f.store.get(sessionId)?.pendingUserInput).toMatchObject({ requestId: f.requestId, savedAnswer: { content: f.content } })
    expect(queuedContents(f) ?? []).toEqual([])

    f.complete.mockResolvedValue(true)
    await f.service['syncTerminalUserInput'](sessionId)
    expect(f.store.get(sessionId)?.pendingUserInput?.requestId).toBe('terminal:ask')
    expect(queuedContents(f)).toEqual([f.content])
  })

  it('queues a saved answer behind the permission that replaced its question and sends nothing while it shows', async () => {
    const f = await clearedAnswerFixture('free-text')
    f.service['externalSessionIds'].add(sessionId)
    f.service['activePrompts'].delete(sessionId)
    await f.store.saveAnswer(sessionId, f.requestId, f.content)
    await f.store.update(sessionId, (session) => { session.status = 'running' })
    // The log has closed the question, so the permission replaces it.
    f.complete.mockResolvedValue(true)
    f.terminal.pendingPermission = vi.fn(async () => ({
      requestId: 'terminal-permission:request', title: 'Run the build', kind: 'terminal',
      options: [{ optionId: 'terminal:allow', name: 'Yes', kind: 'allow_once' }],
    })) as never
    f.service['terminalApprovalRequests'] = vi.fn(async () => [])

    await f.service['syncTerminalUserInput'](sessionId)

    expect(f.store.get(sessionId)).toMatchObject({
      status: 'waiting', pendingUserInput: undefined, pendingPermission: { requestId: 'terminal-permission:request' },
    })
    expect(queuedContents(f)).toEqual([f.content])
    expect(f.service['terminalSteerRetryDelay'](sessionId)).toBeUndefined()
    await f.service['drainTerminalQueue'](sessionId)
    expect(f.send).not.toHaveBeenCalled()
    expect(queuedContents(f)).toEqual([f.content])
  })

  it.each([
    ['free-text', false], ['free-text', true], ['form', false], ['form', true],
  ] as const)('presses no key when the tool completes during the %s save (saved earlier: %s)', async (site, savedEarlier) => {
    const f = await clearedAnswerFixture(site)
    stubWake(f)
    if (savedEarlier) await f.store.saveAnswer(sessionId, f.requestId, f.content)
    const save = f.store.saveAnswer.bind(f.store)
    vi.spyOn(f.store, 'saveAnswer').mockImplementationOnce(async (...args) => {
      const saved = await save(...args)
      f.complete.mockResolvedValue(true)
      return saved
    })

    await expect(f.reply()).resolves.toMatchObject({ pendingUserInput: undefined })

    expect(f.dismiss).not.toHaveBeenCalled()
    // An earlier attempt's key may have closed it; otherwise nothing of ours did.
    expect(queuedContents(f) ?? []).toEqual(savedEarlier ? [f.content] : [])
  })

  it('steers an answer queued behind a permission into the turn once a pass clears that permission', async () => {
    const f = await clearedAnswerFixture('free-text')
    const log = questionLog(f, 'ask-call')
    log.complete()
    f.complete.mockResolvedValue(true)
    await f.store.saveAnswer(sessionId, f.requestId, f.content)
    await f.store.update(sessionId, (session) => { session.status = 'running' })
    let permission: object | undefined = {
      requestId: 'terminal-permission:request', title: 'Run the build', kind: 'terminal',
      options: [{ optionId: 'terminal:allow', name: 'Yes', kind: 'allow_once' }],
    }
    f.terminal.pendingPermission = vi.fn(async () => permission) as never
    f.service['terminalApprovalRequests'] = vi.fn(async () => [])
    f.service['terminalContinuationState'] = vi.fn(async () => ({ status: 'running', activity: 'Continuing' })) as never
    await f.service['syncTerminalUserInput'](sessionId)
    expect(queuedContents(f)).toEqual([f.content])

    permission = undefined
    f.capture.mockResolvedValue(workingComposer)
    await f.service.refreshTranscripts()
    expect(f.store.get(sessionId)?.pendingPermission).toBeUndefined()

    await vi.waitFor(() => expect(f.send).toHaveBeenCalledExactlyOnceWith(
      sessionId, f.content, false, { allowDuringAgentExecution: true },
    ), { timeout: 10_000 })
  })

  it('refuses before saving anything when the terminal session\'s owner is not found', async () => {
    const f = await clearedAnswerFixture('free-text')
    f.service['externalSessionIds'].add(sessionId)
    vi.mocked(f.terminal.has).mockResolvedValue(false)
    stubWake(f)

    await expect(f.reply()).rejects.toMatchObject({ statusCode: 409, uncertainDelivery: false })

    expect(f.store.get(sessionId)?.pendingUserInput?.requestId).toBe(f.requestId)
    expect(f.store.get(sessionId)?.pendingUserInput?.savedAnswer).toBeUndefined()
    expect(queuedContents(f) ?? []).toEqual([])
    expect(f.dismiss).not.toHaveBeenCalled()
  })

  it('drops the answer in the one write that clears its question when the tool completed without a dismissal', async () => {
    const f = await clearedAnswerFixture('free-text')
    stubWake(f)
    // Not complete before the save nor right after it; complete after the dismissal.
    f.complete.mockResolvedValueOnce(false).mockResolvedValueOnce(false).mockResolvedValue(true)
    f.dismiss.mockImplementationOnce(async () => {
      vi.mocked(rename).mockRejectedValueOnce(new Error('disk full'))
      return false
    })

    await expect(f.reply()).rejects.toThrow('disk full')

    expect(f.store.get(sessionId)?.pendingUserInput?.requestId).toBe(f.requestId)
    expect(queuedContents(f) ?? []).toEqual([])
  })

  it('keeps the saved answer and says so when the dismissal throws and the tool does not complete', async () => {
    const f = await clearedAnswerFixture('free-text')
    stubWake(f)
    f.dismiss.mockRejectedValueOnce(new Error('tmux went away'))
    f.wait.mockResolvedValue(false)

    await expect(f.reply()).rejects.toMatchObject({
      statusCode: 409, uncertainDelivery: true, message: expect.stringContaining('answer is saved'),
    })

    expect(f.store.get(sessionId)?.pendingUserInput?.savedAnswer?.content).toBe(f.content)
    expect(queuedContents(f) ?? []).toEqual([])
  })

  it.each(['free-text', 'form'] as const)(
    'claims a Copilot started outside the app when the %s dismissal is unconfirmed, so the saved answer is sent', async (site) => {
      const f = await clearedAnswerFixture(site)
      stubWake(f)
      // A Copilot started outside the app: open, but never sent to by it.
      await f.store.setBackend(sessionId, 'terminal')
      await f.store.setOpen(sessionId, false, true)
      await f.store.setOpen(sessionId, true)
      f.dismiss.mockRejectedValueOnce(new TerminalFormReplyError('Unconfirmed Escape', 'uncertain'))
      f.wait.mockResolvedValue(false)

      await expect(f.reply()).rejects.toMatchObject({ uncertainDelivery: true })

      expect(f.store.get(sessionId)?.pendingUserInput?.savedAnswer?.content).toBe(f.content)
      expect(f.store.isManagedOpen(sessionId)).toBe(true)
    },
  )

  it('queues the saved answer when the dismissal throws but the tool completes', async () => {
    const f = await clearedAnswerFixture('free-text')
    stubWake(f)
    f.dismiss.mockRejectedValueOnce(new Error('tmux went away'))

    await expect(f.reply()).resolves.toMatchObject({ pendingUserInput: undefined })

    expect(queuedContents(f)).toEqual([f.content])
  })

  it('does not queue a saved answer into a launch that is stopping', async () => {
    const f = await clearedAnswerFixture('free-text')
    await f.store.saveAnswer(sessionId, f.requestId, f.content)
    await f.store.update(sessionId, (session) => { (session as { launchStopping?: boolean }).launchStopping = true })

    await f.store.replaceTranscript(sessionId, (session) => session.messages, 'idle', undefined, undefined, undefined, false, null)

    expect(f.store.get(sessionId)?.pendingUserInput).toBeUndefined()
    expect(queuedContents(f) ?? []).toEqual([])
  })

  it('wakes the SDK queue once discovery drops the admission of a terminal owner that left', async () => {
    const f = await clearedAnswerFixture('free-text')
    await queueOlder(f, (session: { pendingUserInput?: unknown, status?: string }) => {
      session.pendingUserInput = undefined
      session.status = 'idle'
    })
    f.service['liveTerminalAdmissions'].set(sessionId, 0)
    const sdk = vi.spyOn(f.service as never as { wakeSdkQueue: (id: string) => void }, 'wakeSdkQueue')
      .mockImplementation(() => {})

    await f.service.refreshDiscovery()

    expect(f.service['liveTerminalAdmissions'].has(sessionId)).toBe(false)
    expect(sdk).toHaveBeenCalledWith(sessionId)
  })

  it.each(['before', 'during'] as const)(
    'keeps the SDK drain from claiming a queue a live terminal owns %s the drain', async (when) => {
      const f = await clearedAnswerFixture('free-text')
      await queueOlder(f, (session: { pendingUserInput?: unknown, status?: string }) => {
        session.pendingUserInput = undefined
        session.status = 'idle'
      })
      const admit = () => f.service['liveTerminalAdmissions'].set(sessionId, 1)
      if (when === 'before') admit()
      else {
        const read = f.store.readAfterWrites.bind(f.store)
        vi.spyOn(f.store, 'readAfterWrites').mockImplementationOnce(async (id) => {
          admit()
          return read(id)
        })
      }

      await Promise.allSettled([f.service['drainSdkQueue'](sessionId)])

      const stored = f.store.get(sessionId)
      expect(stored?.queuedPrompts?.map((prompt) => prompt.id)).toEqual(older.map((prompt) => prompt.id))
      expect(f.store['state'].sessions[sessionId]?.queuedPromptReservation).toBeUndefined()
      expect(stored?.queueState).toBeUndefined()
      expect(stored?.failedPrompt).toBeUndefined()
    },
  )
})
