import { randomUUID } from 'node:crypto'
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import type { SessionEvent } from '@github/copilot-sdk'
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest'
import type { ServerEvent, SessionDetail } from '../shared/contracts.js'
import { AgentService, confirmTerminalNativeQueue, type CopilotClientLike, type CopilotSessionLike } from './agent-service.js'
import { SessionStore } from './session-store.js'
import type { TerminalSendOptions, TerminalSessionController } from './terminal-session.js'
import { readyComposer } from './terminal-test-fixtures.js'

const fixtures: { directory: string; service: AgentService }[] = []
const releases: (() => void)[] = []
const timestamp = '2026-09-06T00:00:00.000Z'

it('retains interrupted SDK queues across restart and requires explicit continuation without a false running state', async () => {
  const f = await fixture(['pending'], 'sdk')
  f.ownership.aggregateError = undefined
  f.terminal.send.mockResolvedValue(false)
  await f.store.update('pending', (session) => {
    session.status = 'running'
    session.queuedPrompts = [prompt('first'), prompt('second')]
  })
  const owner = sdkSession('pending')
  f.client.resumeSession = vi.fn(async () => owner)
  await f.service.start()
  expect(f.service.getSession('pending')).toMatchObject({
    isOpen: true, status: 'error', interruption: { previousStatus: 'running', cause: 'restart' },
    restartRecovery: { state: 'interrupted' },
    queuedPrompts: [prompt('first'), prompt('second')],
  })
  expect(owner.send).not.toHaveBeenCalled()
  const readable = await f.service.openSession('pending')
  expect(readable.messages.map((message) => message.content)).toEqual(['Retain pending'])
  expect(await f.service.listCommands('pending')).toEqual([])
  await f.service['discoverSessions']()
  expect(f.service.getSession('pending')?.interruption).toBeDefined()
  expect(f.client.resumeSession).toHaveBeenCalledTimes(1)
  await expect(f.service.sendMessage('pending', 'Not yet reopened')).rejects.toMatchObject({ statusCode: 409 })
  const reopened = await f.service.activateSession('pending')
  expect(reopened.status).toBe('error')
  expect(reopened.interruption).toBeUndefined()
  expect(reopened.restartRecovery).toBeUndefined()
  expect(reopened.queuedPrompts).toEqual([prompt('first'), prompt('second')])
  expect(owner.send).not.toHaveBeenCalled()
  await f.service.sendMessage('pending', 'Explicit continuation')
  await vi.waitFor(() => {
    expect(f.service.getSession('pending')?.status).toBe('idle')
    expect(f.service.getSession('pending')?.queuedPrompts).toEqual([])
    expect(owner.send).toHaveBeenCalledTimes(3)
  })
  expect(vi.mocked(owner.send)?.mock.calls.map(([input]) => input.prompt)).toEqual([
    'first', 'second', 'Explicit continuation',
  ])
})

it('does not count unconfirmed boot recovery candidates as live owners or archive unfinished work', async () => {
  const f = await fixture()
  f.ownership.aggregateError = undefined
  await f.store.update('pending', (session) => { session.status = 'running' })
  await f.store.configureRetention('pending', { pinned: false, idleDays: 7 })
  f.terminal.create.mockRejectedValue(new Error('Synthetic unavailable runtime'))
  await f.service.start()
  const interrupted = f.service.getSession('pending')
  expect(interrupted).toMatchObject({ isOpen: true, interruption: { previousStatus: 'running' } })
  await f.service['discoverSessions']()
  await f.service['discoverSessions']()
  expect(f.service.getSession('pending')).toMatchObject({
    isOpen: true, interruption: interrupted!.interruption,
  })
})

it('ignores events from a stale SDK owner generation even when the session object is reused', async () => {
  const f = await fixture(['pending'], 'sdk')
  await f.store.update('pending', (session) => {
    session.messages.push({
      id: 'assistant',
      role: 'assistant',
      content: '',
      createdAt: timestamp,
      streaming: true,
    })
    session.status = 'running'
  })
  const listeners: Array<(event: SessionEvent) => void> = []
  const owner = {
    ...sdkSession('pending'),
    on: (listener: (event: SessionEvent) => void) => {
      listeners.push(listener)
      return () => undefined
    },
  }
  f.service['sessions'].set('pending', owner)
  Reflect.set(f.service, 'sdkOwnerGenerations', new Map([['pending', 1]]))
  f.service['activePrompts'].set('pending', { assistantMessageId: 'assistant' })
  f.service['attachSession'](owner, 'pending', 1)
  const staleListener = listeners[0]!

  Reflect.get(f.service, 'sdkOwnerGenerations').set('pending', 2)
  f.service['attachSession'](owner, 'pending', 2)
  staleListener({
    type: 'assistant.message_delta',
    id: 'stale-delta',
    parentId: null,
    timestamp,
    data: { messageId: 'assistant', deltaContent: 'stale' },
  } as SessionEvent)
  expect(f.store.get('pending')?.messages.at(-1)?.content).toBe('')

  listeners[1]!({
    type: 'assistant.message_delta',
    id: 'current-delta',
    parentId: null,
    timestamp,
    data: { messageId: 'assistant', deltaContent: 'current' },
  } as SessionEvent)
  expect(f.store.get('pending')?.messages.at(-1)?.content).toBe('current')
})

it('requires durable completion before a live idle event clears an accepted SDK reply', async () => {
  const f = await fixture(['pending'], 'sdk')
  await f.store.update('pending', (session) => {
    session.status = 'waiting'
    session.pendingUserInput = {
      requestId: 'public-question',
      question: 'Choose?',
      choices: ['Left'], allowFreeform: false,
    }
  })
  await f.store.acceptLiveSdkReply('pending', {
    requestId: 'public-question', kind: 'user-input',
    input: { answer: 'Left', wasFreeform: false },
  }, 'pendingUserInput', () => false)
  await f.store.markInterrupted('pending', 'restart')
  const recovery = await f.store.claimSdkRecovery('pending')
  const callbacks: Array<(event: SessionEvent) => void> = []
  const owner: CopilotSessionLike = {
    ...sdkSession('pending'),
    on: (callback) => {
      callbacks.push(callback)
      return () => undefined
    },
    getEvents: vi.fn(async () => sdkRecoveryEvents(true)),
  }
  f.service['installSdkOwner'](owner, 'pending', recovery.generation)
  callbacks[0]!({
    type: 'session.idle',
    id: 'recent-but-ephemeral',
    parentId: null,
    timestamp: new Date(
      Date.parse(f.store.sdkAcceptedReply('pending')!.acceptedAt) + 1_000,
    ).toISOString(),
    data: {},
    ephemeral: true,
  } as SessionEvent)
  await f.store.readAfterWrites('pending')

  expect(f.store.sdkRecovery('pending')).toMatchObject({
    generation: recovery.generation, state: 'recovering',
  })
  expect(f.store.sdkAcceptedReply('pending')?.requestId).toBe('public-question')
  expect(f.store.get('pending')?.pendingUserInput?.requestId).toBe('public-question')
})

it('does not let a worker idle event settle foreground SDK recovery', async () => {
  const f = await fixture(['pending'], 'sdk')
  await f.store.update('pending', (session) => {
    session.status = 'running'
    session.queuedPrompts = [prompt('wait for the foreground turn')]
  })
  await f.store.markInterrupted('pending', 'restart')
  const recovery = await f.store.claimSdkRecovery('pending')
  const callbacks: Array<(event: SessionEvent) => void> = []
  const owner: CopilotSessionLike = {
    ...sdkSession('pending'),
    on: (callback) => {
      callbacks.push(callback)
      return () => undefined
    },
    getEvents: vi.fn(async () => sdkRecoveryEvents(false)),
  }
  f.service['installSdkOwner'](owner, 'pending', recovery.generation)

  callbacks[0]!({
    type: 'session.idle',
    id: 'worker-idle',
    parentId: null,
    timestamp,
    data: { agentId: 'worker-1' },
    ephemeral: true,
  } as SessionEvent)
  await f.store.readAfterWrites('pending')

  expect(f.store.sdkRecovery('pending')).toMatchObject({
    generation: recovery.generation,
    state: 'recovering',
  })
  expect(f.store.get('pending')?.queuedPrompts).toEqual([
    prompt('wait for the foreground turn'),
  ])
})

it('does not settle unattached SDK recovery from stale completion on Stop', async () => {
  const f = await fixture(['pending'], 'sdk')
  await f.store.update('pending', (session) => {
    session.status = 'running'
    session.activity = 'Recovering the interrupted turn'
  })
  await f.store.markInterrupted('pending', 'restart')
  const recovery = f.store.sdkRecovery('pending')!
  const before = f.store.get('pending')
  f.terminal.cancel.mockResolvedValue(false)
  f.readEvents.mockResolvedValue(sdkRecoveryEvents(true))

  await f.service.cancel('pending')

  expect(f.terminal.cancel).toHaveBeenCalledOnce()
  expect(f.readEvents).not.toHaveBeenCalled()
  expect(f.store.sdkRecovery('pending')).toMatchObject({
    generation: recovery.generation,
    state: 'pending',
  })
  expect(f.store.get('pending')).toMatchObject({
    status: before?.status,
    activity: before?.activity,
    interruption: before?.interruption,
  })
})

it('recovers a completed SDK turn under the same provider identity during startup', async () => {
  const f = await fixture(['pending'], 'sdk')
  f.ownership.aggregateError = undefined
  await f.store.update('pending', (session) => {
    session.status = 'running'
  })
  const owner = sdkSession('pending')
  owner.getEvents = vi.fn(async () => sdkRecoveryEvents(true))
  f.client.resumeSession = vi.fn(async () => owner)

  await f.service.start()

  expect(f.client.resumeSession).toHaveBeenCalledWith(
    'pending',
    expect.objectContaining({
      suppressResumeEvent: true,
      continuePendingWork: true,
    }),
  )
  expect(f.service.getSession('pending')).toMatchObject({
    status: 'idle',
    isOpen: true,
  })
  expect(f.service.getSession('pending')?.interruption).toBeUndefined()
  expect(f.service.getSession('pending')?.restartRecovery).toBeUndefined()
  expect(f.service.getSession('pending')?.messages.map((message) => message.content))
    .toEqual(['Retain pending', 'Recovered answer'])
})

it('keeps stale user input and queued work blocked when resumed history is idle', async () => {
  const f = await fixture(['pending'], 'sdk')
  f.ownership.aggregateError = undefined
  await f.store.update('pending', (session) => {
    session.status = 'waiting'
    session.pendingUserInput = {
      requestId: 'stale-question',
      question: 'Choose a direction',
      choices: ['Left'],
      allowFreeform: false,
    }
    session.queuedPrompts = [prompt('wait for explicit recovery')]
  })
  const owner = sdkSession('pending')
  owner.getEvents = vi.fn(async () => sdkRecoveryEvents(true))
  f.client.resumeSession = vi.fn(async () => owner)

  await f.service.start()

  expect(f.service.getSession('pending')).toMatchObject({
    status: 'error',
    restartRecovery: {
      state: 'interrupted',
      message: expect.stringMatching(/question.*pending/i),
    },
    pendingUserInput: {
      requestId: 'stale-question',
      stale: true,
    },
    queuedPrompts: [prompt('wait for explicit recovery')],
  })
  expect(owner.send).not.toHaveBeenCalled()
})

it('keeps an open SDK model turn explicitly interrupted after startup recovery', async () => {
  const f = await fixture(['pending'], 'sdk')
  f.ownership.aggregateError = undefined
  await f.store.update('pending', (session) => {
    session.status = 'running'
    session.queuedPrompts = [prompt('first'), prompt('second')]
  })
  const owner = sdkSession('pending')
  owner.getEvents = vi.fn(async () => sdkRecoveryEvents(false))
  f.client.resumeSession = vi.fn(async () => owner)

  await f.service.start()

  expect(f.service.getSession('pending')).toMatchObject({
    status: 'error',
    interruption: { previousStatus: 'running' },
    restartRecovery: {
      state: 'interrupted',
      message: expect.stringMatching(/stream|turn/i),
    },
    queuedPrompts: [prompt('first'), prompt('second')],
  })
  expect(owner.send).not.toHaveBeenCalled()
})

it('fails closed when a populated SDK provider identity is missing', async () => {
  const f = await fixture(['pending'], 'sdk')
  f.ownership.aggregateError = undefined
  await f.store.update('pending', (session) => {
    session.status = 'running'
  })
  f.client.resumeSession = vi.fn(async () => {
    throw new Error('Session not found')
  })

  await f.service.start()

  expect(f.client.createSession).not.toHaveBeenCalled()
  expect(f.service.getSession('pending')).toMatchObject({
    status: 'error',
    restartRecovery: {
      state: 'failed',
      message: expect.stringMatching(/provider identity/i),
    },
  })
  expect(f.events).toContainEqual({
    type: 'error',
    sessionId: 'pending',
    message: 'SDK restart recovery failed. The saved provider identity could not be resumed.',
  })
})

it('coalesces duplicate SDK startup recovery attempts into one provider resume', async () => {
  const f = await fixture(['pending'], 'sdk')
  await f.store.update('pending', (session) => {
    session.status = 'running'
  })
  await f.store.markInterrupted('pending', 'restart')
  const events = gate<SessionEvent[]>(sdkRecoveryEvents(true))
  const entered = gate(undefined)
  const owner = sdkSession('pending')
  owner.getEvents = vi.fn(async () => {
    entered.finish(undefined)
    return events.pending
  })
  f.client.resumeSession = vi.fn(async () => owner)

  const first = f.service['recoverSdkSessionOnce']('pending')
  await entered.pending
  const second = f.service['recoverSdkSessionOnce']('pending')
  events.finish(sdkRecoveryEvents(true))
  await Promise.all([first, second])

  expect(f.client.resumeSession).toHaveBeenCalledTimes(1)
  expect(f.service.getSession('pending')?.restartRecovery).toBeUndefined()
})

it('skips repeated SDK recovery triggers while this node already owns the runtime', async () => {
  const f = await fixture(['pending'], 'sdk')
  await f.store.update('pending', (session) => {
    session.status = 'running'
  })
  await f.store.markInterrupted('pending', 'restart')
  const owner = sdkSession('pending')
  f.service['installSdkOwner'](owner, 'pending', 0)
  f.client.resumeSession = vi.fn(async () => sdkSession('pending'))

  await Promise.all([
    f.service['recoverSdkSessions'](),
    f.service['recoverSdkSessions'](),
  ])

  expect(f.client.resumeSession).not.toHaveBeenCalled()
  expect(f.service['sessions'].get('pending')).toBe(owner)
})

it('releases a preserved SDK FIFO in order only after completed-turn recovery', async () => {
  const f = await fixture(['pending'], 'sdk')
  f.ownership.aggregateError = undefined
  await f.store.update('pending', (session) => {
    session.status = 'running'
    session.queuedPrompts = [prompt('first'), prompt('second')]
    session.queuedCount = 2
  })
  const owner = sdkSession('pending')
  owner.getEvents = vi.fn(async () => sdkRecoveryEvents(true))
  f.client.resumeSession = vi.fn(async () => owner)

  await f.service.start()

  await vi.waitFor(() => {
    expect(vi.mocked(owner.send)?.mock.calls.map(([input]) => input.prompt))
      .toEqual(['first', 'second'])
  })
  expect(f.service.getSession('pending')).toMatchObject({
    status: 'idle',
    queuedPrompts: [],
    queuedCount: 0,
  })
})

it('does not treat provider shutdown during a model turn as completed recovery', async () => {
  const f = await fixture(['pending'], 'sdk')
  f.ownership.aggregateError = undefined
  await f.store.update('pending', (session) => {
    session.status = 'running'
  })
  const owner = sdkSession('pending')
  owner.getEvents = vi.fn(async () => [
    ...sdkRecoveryEvents(false),
    {
      type: 'session.shutdown',
      id: 'shutdown',
      parentId: 'turn-start',
      timestamp: '2026-10-24T00:00:03.000Z',
      data: {},
    } as SessionEvent,
  ])
  f.client.resumeSession = vi.fn(async () => owner)

  await f.service.start()

  expect(f.service.getSession('pending')).toMatchObject({
    status: 'error',
    restartRecovery: { state: 'interrupted' },
  })
})

it('reconstructs and answers a durable SDK permission after restart', async () => {
  const f = await fixture(['pending'], 'sdk')
  f.ownership.aggregateError = undefined
  await f.store.update('pending', (session) => {
    session.status = 'waiting'
    session.pendingPermission = {
      requestId: 'agentic-permission',
      title: 'Old permission',
      kind: 'shell',
      options: [
        { optionId: 'allow-once', name: 'Allow once', kind: 'allow_once' },
        { optionId: 'reject', name: 'Reject', kind: 'reject_once' },
      ],
    }
  })
  let events = sdkPermissionEvents()
  let pending = [{
    requestId: 'provider-permission',
    request: {
      kind: 'commands',
      fullCommandText: 'printf safe',
      intention: 'Run a controlled command',
      commandIdentifiers: ['printf'],
      canOfferSessionApproval: false,
    },
  }]
  const owner = sdkSession('pending')
  owner.getEvents = vi.fn(async () => events)
  const handlePendingPermissionRequest = vi.fn(async () => {
    pending = []
    events = sdkRecoveryEvents(true)
    return { success: true }
  })
  Object.assign(owner.rpc, {
    permissions: {
      pendingRequests: vi.fn(async () => ({ items: pending })),
      handlePendingPermissionRequest,
    },
  })
  f.client.resumeSession = vi.fn(async () => owner)

  await f.service.start()

  const waiting = f.service.getSession('pending')!
  expect(waiting).toMatchObject({
    status: 'waiting',
    restartRecovery: { state: 'waiting-permission' },
    pendingPermission: {
      stale: false,
    },
  })
  const recoveredRequestId = waiting.pendingPermission!.requestId
  expect(recoveredRequestId).not.toBe('agentic-permission')
  expect(JSON.stringify(waiting)).not.toContain('provider-permission')

  const answered = await f.service.replyPermission(
    'pending',
    recoveredRequestId,
    'allow-once',
  )

  expect(handlePendingPermissionRequest).toHaveBeenCalledWith({
    requestId: 'provider-permission',
    result: { kind: 'approve-once', approvedInteractively: true },
  })
  expect(answered).toMatchObject({ status: 'idle' })
  expect(answered.pendingPermission).toBeUndefined()
  expect(answered.interruption).toBeUndefined()
  expect(answered.restartRecovery).toBeUndefined()
  expect(f.store.sdkAcceptedReply('pending')).toBeUndefined()
})

it('keeps a recovered permission interrupted when its low-level RPC is unavailable', async () => {
  const f = await fixture(['pending'], 'sdk')
  f.ownership.aggregateError = undefined
  await f.store.update('pending', (session) => {
    session.status = 'waiting'
    session.pendingPermission = {
      requestId: 'agentic-permission',
      title: 'Old permission',
      options: [
        { optionId: 'allow-once', name: 'Allow once', kind: 'allow_once' },
        { optionId: 'reject', name: 'Reject', kind: 'reject_once' },
      ],
    }
  })
  const owner = sdkSession('pending')
  owner.getEvents = vi.fn(async () => sdkPermissionEvents())
  f.client.resumeSession = vi.fn(async () => owner)

  await f.service.start()

  expect(f.service.getSession('pending')).toMatchObject({
    status: 'error',
    pendingPermission: { requestId: 'agentic-permission', stale: true },
    restartRecovery: {
      state: 'interrupted',
      message: expect.stringMatching(/permission.*not available/i),
    },
  })
})

it('retains a saved recovered permission after its provider RPC disappears on restart', async () => {
  const f = await fixture(['pending'], 'sdk')
  f.ownership.aggregateError = undefined
  const requestId = 'public-permission'
  await f.store.update('pending', (session) => {
    session.status = 'waiting'
    session.pendingPermission = {
      requestId,
      title: 'Allow tool',
      options: [{ optionId: 'reject', name: 'Reject', kind: 'reject_once' }],
    }
  })
  await f.store.markInterrupted('pending', 'restart')
  const recovery = await f.store.claimSdkRecovery('pending')
  await f.store.bindRecoveredPermission('pending', recovery.generation, requestId, 'provider-permission', {
    requestId,
    title: 'Allow tool',
    options: [{ optionId: 'reject', name: 'Reject', kind: 'reject_once' }],
  })
  await f.store.acceptSdkReply('pending', recovery.generation, {
    requestId, kind: 'permission', optionId: 'reject',
    providerRequestId: 'provider-permission',
  })
  await f.store.clearPendingRequest('pending', 'pendingPermission', requestId, { status: 'idle' })
  const owner = sdkSession('pending')
  owner.getEvents = vi.fn(async () => sdkRecoveryEvents(true))
  f.client.resumeSession = vi.fn(async () => owner)

  await f.service.start()

  expect(f.service.getSession('pending')).toMatchObject({
    status: 'error',
    restartRecovery: { state: 'interrupted', message: expect.stringMatching(/uncertain/i) },
  })
  expect(f.store.sdkAcceptedReply('pending')?.providerRequestId).toBe('provider-permission')
  expect(JSON.stringify(f.service.getSession('pending'))).not.toContain('provider-permission')
})

it('retains an accepted recovered permission reply until provider delivery is confirmed', async () => {
  const f = await fixture(['pending'], 'sdk')
  f.ownership.aggregateError = undefined
  await f.store.update('pending', (session) => {
    session.status = 'waiting'
    session.pendingPermission = {
      requestId: 'agentic-permission',
      title: 'Old permission',
      options: [
        { optionId: 'allow-once', name: 'Allow once', kind: 'allow_once' },
        { optionId: 'reject', name: 'Reject', kind: 'reject_once' },
      ],
    }
  })
  let pending = [{
    requestId: 'provider-permission',
    request: {
      kind: 'commands',
      fullCommandText: 'printf safe',
      intention: 'Run a controlled command',
      commandIdentifiers: ['printf'],
      canOfferSessionApproval: false,
    },
  }]
  const owner = sdkSession('pending')
  owner.getEvents = vi.fn(async () => sdkPermissionEvents())
  const handlePendingPermissionRequest = vi.fn()
    .mockRejectedValueOnce(new Error('synthetic provider outage'))
    .mockImplementationOnce(async () => {
      pending = []
      return { success: true }
    })
  Object.assign(owner.rpc, {
    permissions: {
      pendingRequests: vi.fn(async () => ({ items: pending })),
      handlePendingPermissionRequest,
    },
  })
  f.client.resumeSession = vi.fn(async () => owner)
  await f.service.start()
  const recoveredRequestId =
    f.service.getSession('pending')!.pendingPermission!.requestId

  await expect(f.service.replyPermission(
    'pending',
    recoveredRequestId,
    'reject',
  )).rejects.toThrow('synthetic provider outage')
  expect(f.store.sdkAcceptedReply('pending')).toMatchObject({
    requestId: recoveredRequestId,
    kind: 'permission',
    optionId: 'reject',
  })
  await expect(f.service.replyPermission(
    'pending',
    recoveredRequestId,
    'allow-once',
  )).rejects.toMatchObject({ statusCode: 409 })

  await f.service.replyPermission('pending', recoveredRequestId, 'reject')

  expect(handlePendingPermissionRequest).toHaveBeenLastCalledWith({
    requestId: 'provider-permission',
    result: { kind: 'reject', feedback: 'Rejected from Agentic Remote' },
  })
  expect(f.store.sdkAcceptedReply('pending')).toBeUndefined()
})

it('keeps a recovered permission decision uncertain if the provider does not confirm its delivery', async () => {
  const f = await fixture(['pending'], 'sdk')
  f.ownership.aggregateError = undefined
  await f.store.update('pending', (session) => {
    session.status = 'waiting'
    session.pendingPermission = {
      requestId: 'public-permission',
      title: 'Allow tool',
      options: [
        { optionId: 'allow-once', name: 'Allow once', kind: 'allow_once' },
        { optionId: 'reject', name: 'Reject', kind: 'reject_once' },
      ],
    }
    session.queuedPrompts = [prompt('not replayed')]
  })
  let pending = [{ requestId: 'provider-permission', request: { kind: 'commands' } }]
  let events = sdkPermissionEvents()
  const owner = sdkSession('pending')
  owner.getEvents = vi.fn(async () => events)
  const handlePendingPermissionRequest = vi.fn(async () => {
    pending = []
    const completedAt = new Date(
      Date.parse(f.store.sdkAcceptedReply('pending')!.acceptedAt) + 1_000,
    ).toISOString()
    events = sdkRecoveryEvents(true).map((event) =>
      event.type === 'assistant.turn_end' ? { ...event, timestamp: completedAt } : event)
    return { success: false }
  })
  Object.assign(owner.rpc, {
    permissions: {
      pendingRequests: vi.fn(async () => ({ items: pending })),
      handlePendingPermissionRequest,
    },
  })
  f.client.resumeSession = vi.fn(async () => owner)
  await f.service.start()
  const requestId = f.service.getSession('pending')!.pendingPermission!.requestId

  const interrupted = await f.service.replyPermission('pending', requestId, 'reject')

  expect(interrupted).toMatchObject({
    status: 'error',
    restartRecovery: { state: 'interrupted', message: expect.stringMatching(/unconfirmed|uncertain/i) },
    pendingPermission: { requestId, stale: true },
    queuedPrompts: [prompt('not replayed')],
  })
  expect(f.store.sdkAcceptedReply('pending')).toMatchObject({
    requestId, optionId: 'reject', providerRequestId: 'provider-permission',
  })
  expect(handlePendingPermissionRequest).toHaveBeenCalledOnce()
  expect(owner.send).not.toHaveBeenCalled()
})

it.each(['permission', 'user-input', 'elicitation'] as const)(
  'retains an accepted live SDK %s choice as uncertain without replaying its lost callback',
  async (kind) => {
    const f = await fixture(['pending'], 'sdk')
    f.ownership.aggregateError = undefined
    const requestId = 'public-reply'
    await f.store.update('pending', (session) => {
      session.status = 'waiting'
      session.queuedPrompts = [prompt('still queued')]
      if (kind === 'permission') {
        session.pendingPermission = {
          requestId, title: 'Allow tool',
          options: [{ optionId: 'reject', name: 'Reject', kind: 'reject_once' }],
        }
      } else {
        session.pendingUserInput = {
          requestId, question: 'Choose a direction', choices: ['Left'],
          allowFreeform: false,
          ...(kind === 'elicitation'
            ? { form: { fields: [{ name: 'direction', title: 'Direction', type: 'string', required: true }] } }
            : {}),
        }
      }
    })
    await f.store.acceptLiveSdkReply(
      'pending',
      kind === 'permission'
        ? { requestId, kind, optionId: 'reject' }
        : kind === 'user-input'
          ? { requestId, kind, input: { answer: 'Left', wasFreeform: false } }
          : {
              requestId, kind,
              input: {
                answer: '', wasFreeform: false, action: 'accept',
                values: { direction: 'Left' },
              },
            },
      kind === 'permission' ? 'pendingPermission' : 'pendingUserInput',
      () => false,
    )
    const owner = sdkSession('pending')
    owner.getEvents = vi.fn(async () =>
      kind === 'permission' ? sdkPermissionEvents() : sdkRecoveryEvents(false))
    const handlePendingPermissionRequest = vi.fn(async () => ({ success: true }))
    if (kind === 'permission') {
      Object.assign(owner.rpc, {
        permissions: {
          pendingRequests: vi.fn(async () => ({
            items: [{ requestId: 'provider-permission', request: { kind: 'commands' } }],
          })),
          handlePendingPermissionRequest,
        },
      })
    }
    f.client.resumeSession = vi.fn(async () => owner)

    await f.service.start()

    const interrupted = f.service.getSession('pending')!
    expect(interrupted).toMatchObject({
      status: 'error',
      interruption: { previousStatus: 'waiting' },
      restartRecovery: {
        state: 'interrupted',
        message: expect.stringMatching(/saved.*(uncertain|not sent again)/i),
      },
      [kind === 'permission' ? 'pendingPermission' : 'pendingUserInput']: {
        requestId, stale: true,
      },
      queuedPrompts: [prompt('still queued')],
    })
    expect(f.store.sdkAcceptedReply('pending')).toMatchObject({
      requestId, kind, generation: 1,
    })
    expect(owner.send).not.toHaveBeenCalled()
    expect(handlePendingPermissionRequest).not.toHaveBeenCalled()
    if (kind === 'permission') {
      await expect(f.service.replyPermission('pending', requestId, 'reject'))
        .rejects.toMatchObject({ statusCode: 409 })
    } else {
      await expect(f.service.replyUserInput('pending', requestId, {
        answer: 'Left', wasFreeform: false,
        ...(kind === 'elicitation' ? { values: { direction: 'Left' } } : {}),
      })).rejects.toMatchObject({ statusCode: 409 })
    }
    expect(handlePendingPermissionRequest).not.toHaveBeenCalled()
    expect(f.store.sdkAcceptedReply('pending')?.requestId).toBe(requestId)
  },
)

it('retains answer-delivery uncertainty even when a later SDK turn completion is durable', async () => {
  const f = await fixture(['pending'], 'sdk')
  f.ownership.aggregateError = undefined
  await f.store.update('pending', (session) => {
    session.status = 'waiting'
    session.queuedPrompts = [prompt('still queued')]
    session.pendingUserInput = {
      requestId: 'public-question',
      question: 'Which direction?',
      choices: ['Left'], allowFreeform: false,
    }
  })
  await f.store.acceptLiveSdkReply('pending', {
    requestId: 'public-question',
    kind: 'user-input',
    input: { answer: 'Left', wasFreeform: false },
  }, 'pendingUserInput', () => false)
  await f.store.updateStatus('pending', 'idle')
  const completedAt = new Date(
    Date.parse(f.store.sdkAcceptedReply('pending')!.acceptedAt) + 1_000,
  ).toISOString()
  const owner = sdkSession('pending')
  owner.getEvents = vi.fn(async () => sdkRecoveryEvents(true).map((event) =>
    event.type === 'assistant.turn_end' ? { ...event, timestamp: completedAt } : event))
  f.client.resumeSession = vi.fn(async () => owner)

  await f.service.start()

  expect(f.service.getSession('pending')).toMatchObject({
    status: 'error',
    interruption: { previousStatus: 'idle' },
    restartRecovery: { state: 'interrupted', message: expect.stringMatching(/uncertain/i) },
    pendingUserInput: { requestId: 'public-question', stale: true },
    queuedPrompts: [prompt('still queued')],
  })
  expect(f.store.sdkAcceptedReply('pending')?.requestId).toBe('public-question')
  expect(f.service.getSession('pending')?.messages.map((message) => message.content))
    .toEqual(['Retain pending', 'Recovered answer'])
  expect(owner.send).not.toHaveBeenCalled()
})

it('does not treat a terminal SDK event older than an accepted answer as its confirmation', async () => {
  const f = await fixture(['pending'], 'sdk')
  f.ownership.aggregateError = undefined
  await f.store.update('pending', (session) => {
    session.status = 'waiting'
    session.pendingUserInput = {
      requestId: 'public-question',
      question: 'Which direction?',
      choices: ['Left'], allowFreeform: false,
    }
    session.queuedPrompts = [prompt('not replayed')]
  })
  await f.store.acceptLiveSdkReply('pending', {
    requestId: 'public-question', kind: 'user-input',
    input: { answer: 'Left', wasFreeform: false },
  }, 'pendingUserInput', () => false)
  await f.store.updateStatus('pending', 'idle')
  const completedBeforeChoice = new Date(
    Date.parse(f.store.sdkAcceptedReply('pending')!.acceptedAt) - 1_000,
  ).toISOString()
  const owner = sdkSession('pending')
  owner.getEvents = vi.fn(async () => sdkRecoveryEvents(true).map((event) =>
    event.type === 'assistant.turn_end'
      ? { ...event, timestamp: completedBeforeChoice }
      : event))
  f.client.resumeSession = vi.fn(async () => owner)

  await f.service.start()

  expect(f.service.getSession('pending')).toMatchObject({
    status: 'error',
    restartRecovery: { state: 'interrupted', message: expect.stringMatching(/uncertain/i) },
    pendingUserInput: { requestId: 'public-question', stale: true },
    queuedPrompts: [prompt('not replayed')],
  })
  expect(f.store.sdkAcceptedReply('pending')?.requestId).toBe('public-question')
  expect(owner.send).not.toHaveBeenCalled()
})

it('does not mistake an ephemeral provider idle event for durable answer completion', async () => {
  const f = await fixture(['pending'], 'sdk')
  f.ownership.aggregateError = undefined
  await f.store.update('pending', (session) => {
    session.status = 'waiting'
    session.pendingUserInput = {
      requestId: 'public-question',
      question: 'Which direction?',
      choices: ['Left'], allowFreeform: false,
    }
  })
  await f.store.acceptLiveSdkReply('pending', {
    requestId: 'public-question', kind: 'user-input',
    input: { answer: 'Left', wasFreeform: false },
  }, 'pendingUserInput', () => false)
  const acceptedAt = Date.parse(f.store.sdkAcceptedReply('pending')!.acceptedAt)
  const owner = sdkSession('pending')
  owner.getEvents = vi.fn(async () => [
    ...sdkRecoveryEvents(false),
    {
      type: 'session.idle', id: 'transient-idle', parentId: null,
      timestamp: new Date(acceptedAt + 1_000).toISOString(),
      data: {}, ephemeral: true,
    } as SessionEvent,
  ])
  f.client.resumeSession = vi.fn(async () => owner)

  await f.service.start()

  expect(f.service.getSession('pending')).toMatchObject({
    status: 'error',
    restartRecovery: { state: 'interrupted', message: expect.stringMatching(/uncertain/i) },
    pendingUserInput: { requestId: 'public-question', stale: true },
  })
  expect(f.store.sdkAcceptedReply('pending')?.requestId).toBe('public-question')
  expect(owner.send).not.toHaveBeenCalled()
})

it('does not replace an accepted recovered permission with a different provider request', async () => {
  const f = await fixture(['pending'], 'sdk')
  f.ownership.aggregateError = undefined
  const permission = {
    requestId: 'public-permission',
    title: 'Allow old tool',
    options: [{ optionId: 'reject', name: 'Reject', kind: 'reject_once' }],
  }
  await f.store.update('pending', (session) => {
    session.status = 'waiting'
    session.pendingPermission = permission
  })
  await f.store.markInterrupted('pending', 'restart')
  const previous = await f.store.claimSdkRecovery('pending')
  await f.store.bindRecoveredPermission(
    'pending', previous.generation,
    permission.requestId, 'provider-old', permission,
  )
  await f.store.acceptSdkReply('pending', previous.generation, {
    requestId: permission.requestId,
    kind: 'permission',
    optionId: 'reject',
    providerRequestId: 'provider-old',
  })
  const owner = sdkSession('pending')
  owner.getEvents = vi.fn(async () => sdkPermissionEvents())
  const handlePendingPermissionRequest = vi.fn()
  Object.assign(owner.rpc, {
    permissions: {
      pendingRequests: vi.fn(async () => ({
        items: [{ requestId: 'provider-new', request: { kind: 'commands' } }],
      })),
      handlePendingPermissionRequest,
    },
  })
  f.client.resumeSession = vi.fn(async () => owner)

  await f.service.start()

  expect(f.service.getSession('pending')).toMatchObject({
    status: 'error',
    restartRecovery: { state: 'interrupted', message: expect.stringMatching(/uncertain|unconfirmed/i) },
    pendingPermission: { requestId: permission.requestId, stale: true },
  })
  expect(f.store.sdkAcceptedReply('pending')).toMatchObject({
    requestId: permission.requestId,
    optionId: 'reject',
    providerRequestId: 'provider-old',
  })
  expect(handlePendingPermissionRequest).not.toHaveBeenCalled()
})

it('fails closed when multiple provider permissions are pending after restart', async () => {
  const f = await fixture(['pending'], 'sdk')
  f.ownership.aggregateError = undefined
  await f.store.update('pending', (session) => {
    session.status = 'waiting'
    session.pendingPermission = {
      requestId: 'agentic-permission',
      title: 'Old permission',
      options: [
        { optionId: 'allow-once', name: 'Allow once', kind: 'allow_once' },
        { optionId: 'reject', name: 'Reject', kind: 'reject_once' },
      ],
    }
  })
  const owner = sdkSession('pending')
  owner.getEvents = vi.fn(async () => sdkPermissionEvents())
  Object.assign(owner.rpc, {
    permissions: {
      pendingRequests: vi.fn(async () => ({
        items: [
          { requestId: 'provider-permission-1', request: { kind: 'commands' } },
          { requestId: 'provider-permission-2', request: { kind: 'commands' } },
        ],
      })),
      handlePendingPermissionRequest: vi.fn(),
    },
  })
  f.client.resumeSession = vi.fn(async () => owner)

  await f.service.start()

  expect(f.service.getSession('pending')).toMatchObject({
    status: 'error',
    restartRecovery: {
      state: 'failed',
      message: expect.stringMatching(/more than one provider permission/i),
    },
  })
})

it('cancels only the active SDK recovery generation', async () => {
  const f = await fixture(['pending'], 'sdk')
  f.ownership.aggregateError = undefined
  await f.store.update('pending', (session) => {
    session.status = 'waiting'
    session.pendingPermission = {
      requestId: 'agentic-permission',
      title: 'Old permission',
      options: [
        { optionId: 'allow-once', name: 'Allow once', kind: 'allow_once' },
        { optionId: 'reject', name: 'Reject', kind: 'reject_once' },
      ],
    }
  })
  const owner = sdkSession('pending')
  owner.abort = vi.fn(async () => {})
  owner.getEvents = vi.fn(async () => sdkPermissionEvents())
  Object.assign(owner.rpc, {
    permissions: {
      pendingRequests: vi.fn(async () => ({
        items: [{
          requestId: 'provider-permission',
          request: { kind: 'commands', intention: 'Run a controlled command' },
        }],
      })),
      handlePendingPermissionRequest: vi.fn(),
    },
  })
  f.client.resumeSession = vi.fn(async () => owner)
  await f.service.start()
  f.terminal.cancel.mockResolvedValue(false)

  await f.service.cancel('pending')

  expect(owner.abort).toHaveBeenCalledOnce()
  expect(f.service.getSession('pending')).toMatchObject({
    status: 'error',
    pendingPermission: undefined,
    restartRecovery: {
      state: 'interrupted',
      message: expect.stringMatching(/cancelled/i),
    },
  })
})

function sdkPermissionEvents(): SessionEvent[] {
  return [
    ...sdkRecoveryEvents(false),
    {
      type: 'permission.requested',
      id: 'permission',
      parentId: 'turn-start',
      timestamp: '2026-10-24T00:00:03.000Z',
      data: {
        requestId: 'provider-permission',
        permissionRequest: {
          kind: 'shell',
          fullCommandText: 'printf safe',
          intention: 'Run a controlled command',
          commandIdentifiers: ['printf'],
          canOfferSessionApproval: false,
          commands: [{ identifier: 'printf', readOnly: true }],
          hasWriteFileRedirection: false,
          possiblePaths: [],
          possibleUrls: [],
        },
        promptRequest: {
          kind: 'commands',
          fullCommandText: 'printf safe',
          intention: 'Run a controlled command',
          commandIdentifiers: ['printf'],
          canOfferSessionApproval: false,
        },
      },
    } as SessionEvent,
  ]
}

function sdkRecoveryEvents(completed: boolean): SessionEvent[] {
  const events = [
    {
      type: 'session.start',
      id: 'start',
      parentId: null,
      timestamp: '2026-10-24T00:00:00.000Z',
      data: { context: { cwd: '/tmp/project' } },
    },
    {
      type: 'user.message',
      id: 'user',
      parentId: 'start',
      timestamp: '2026-10-24T00:00:01.000Z',
      data: { content: 'Retain pending' },
    },
    {
      type: 'assistant.turn_start',
      id: 'turn-start',
      parentId: 'user',
      timestamp: '2026-10-24T00:00:02.000Z',
      data: { turnId: 'turn' },
    },
  ] as SessionEvent[]
  if (completed) {
    events.push(
      {
        type: 'assistant.message',
        id: 'assistant',
        parentId: 'turn-start',
        timestamp: '2026-10-24T00:00:03.000Z',
        data: { messageId: 'assistant', content: 'Recovered answer' },
      } as SessionEvent,
      {
        type: 'assistant.turn_end',
        id: 'turn-end',
        parentId: 'assistant',
        timestamp: '2026-10-24T00:00:04.000Z',
        data: { turnId: 'turn' },
      } as SessionEvent,
    )
  }
  return events
}

function prompt(id: string) {
  return { id, content: id, createdAt: timestamp }
}

function gate<T>(fallback: T) {
  let finish!: (result: T) => void
  let fail!: (error: Error) => void
  const pending = new Promise<T>((resolve, reject) => { finish = resolve; fail = reject })
  releases.push(() => finish(fallback))
  return { pending, finish, fail }
}

function sdkSession(sessionId: string): CopilotSessionLike {
  const listeners = new Set<Parameters<CopilotSessionLike['on']>[0]>()
  return {
    sessionId,
    on: (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    send: vi.fn(async () => {
      queueMicrotask(() => {
        for (const listener of listeners) {
          listener({
            id: randomUUID(), type: 'session.idle', data: {},
            timestamp: new Date().toISOString(), ephemeral: true, parentId: null,
          })
        }
      })
      return randomUUID()
    }),
    sendAndWait: vi.fn(async () => undefined),
    getEvents: async () => [],
    abort: async () => {},
    disconnect: async () => {},
    rpc: {
      commands: {
        list: async () => ({ commands: [] }),
        invoke: async () => ({ kind: 'text', text: 'Unused' }),
        enqueue: async () => ({ queued: true as const, queueId: 'queued-command' }),
      },
      name: { set: async () => {} },
      model: {
        getCurrent: async () => ({ modelId: 'fixture-model' }),
        switchTo: async () => ({ modelId: 'fixture-model' }),
      },
      mode: { set: async () => ({ status: 'applied', modelChanged: false }) },
    },
  }
}

async function fixture(ids = ['pending'], backend: 'terminal' | 'sdk' = 'terminal') {
  const directory = path.resolve(`.pr167-recovery-${randomUUID()}`)
  const stateDirectory = path.join(directory, 'state')
  const store = new SessionStore(stateDirectory)
  await store.initialize()
  vi.stubEnv('COPILOT_HOME', path.join(directory, 'copilot'))
  for (const id of ids) {
    await store.create({
      id, cwd: directory, title: id, updatedAt: timestamp,
      status: 'idle', isOpen: true,
      messages: [{
        id: `${id}-history`, role: 'user', content: `Retain ${id}`,
        createdAt: timestamp,
      }],
      runtime: {
        allowAllPermissions: false, model: 'fixture-model',
        reasoningEffort: 'high', contextTier: 'long_context', mode: 'autopilot',
      },
    }, { backend, managedOpen: true })
  }
  const ownership = {
    aggregateError: new Error('Aggregate discovery unavailable') as Error | undefined,
    probeErrors: new Map<string, Error>(),
    owners: new Set<string>(),
  }
  const attach = vi.fn<CopilotClientLike['resumeSession']>(async () => {
    throw new Error('An unconfirmed terminal must not acquire an SDK owner')
  })
  const client: CopilotClientLike = {
    start: vi.fn(async () => {}),
    stop: vi.fn(async () => []),
    listSessions: vi.fn(async () => []),
    deleteSession: vi.fn(async () => {}),
    resumeSession: attach,
    createSession: vi.fn(async () => { throw new Error('Unexpected SDK creation') }),
    rpc: {
      commands: { list: async () => ({ commands: [] }) },
      models: { list: async () => ({ models: [] }) },
    },
  }
  const active = vi.fn(async () => {
    if (ownership.aggregateError) throw ownership.aggregateError
    return [...ownership.owners].map((id) => ({
      id, cwd: directory, title: id, updatedAt: timestamp,
    }))
  })
  const terminal = {
    has: vi.fn<TerminalSessionController['has']>(async (id) => {
      const error = ownership.probeErrors.get(id)
      if (error) throw error
      return ownership.owners.has(id)
    }),
    create: vi.fn<NonNullable<TerminalSessionController['create']>>(async (id) => {
      expect(ownership.owners.has(id)).toBe(false)
      ownership.owners.add(id)
      return { sessionName: 'fixture', windowId: '@1' }
    }),
    reopen: vi.fn(async (id: string) => {
      expect(ownership.owners.has(id)).toBe(false)
      ownership.owners.add(id)
      return { sessionName: 'fixture', windowId: '@2' }
    }),
    inputReady: vi.fn(async () => true),
    send: vi.fn(async () => true),
    capture: vi.fn<NonNullable<TerminalSessionController['capture']>>(async () => undefined),
    cancel: vi.fn(async () => true),
  }
  const stopper = vi.fn(async (id: string) => {
    const error = ownership.probeErrors.get(id)
    if (error) throw error
    ownership.owners.delete(id)
  })
  const events: ServerEvent[] = []
  const readEvents = vi.fn<NonNullable<ConstructorParameters<typeof AgentService>[4]>>(async () => [])
  const eventVersion = vi.fn<NonNullable<ConstructorParameters<typeof AgentService>[5]>>(async () => undefined)
  const service = new AgentService(
    store, client, active, stopper, readEvents, eventVersion,
    terminal, async () => undefined, async () => undefined,
  )
  service.on('event', (event) => events.push(event))
  fixtures.push({ directory, service })
  vi.spyOn(console, 'warn').mockImplementation(() => undefined)
  const blockedWrite = path.join(stateDirectory, 'state.json.tmp')
  function holdProbe(id = 'pending') {
    const entered = gate(undefined)
    const result = gate(false)
    const original = terminal.has.getMockImplementation()!
    let held = true
    terminal.has.mockImplementation(async (sessionId) => {
      if (sessionId !== id || !held) return original(sessionId)
      held = false
      entered.finish(undefined)
      return result.pending
    })
    return { entered: entered.pending, finish: result.finish, fail: result.fail }
  }
  return {
    directory, stateDirectory, store, client, service, terminal, active, stopper,
    ownership, events, readEvents, eventVersion,
    holdProbe,
    drainNow: async (id = 'pending') => {
      const retry = service['pendingTerminalQueueClaims'].get(id)
      if (retry) retry.retryAt = 0
      await service['drainTerminalQueue'](id)
    },
    blockWrites: () => mkdir(blockedWrite),
    unblockWrites: () => rm(blockedWrite, { recursive: true, force: true }),
    persisted: async () => JSON.parse(await readFile(path.join(stateDirectory, 'state.json'), 'utf8')),
  }
}

afterEach(async () => {
  releases.splice(0).forEach((release) => release())
  try {
    await Promise.all(fixtures.splice(0).map(async ({ directory, service }) => {
      try {
        await rm(path.join(directory, 'state', 'state.json.tmp'), { recursive: true, force: true })
        await service.stop()
      } finally {
        await rm(directory, { recursive: true, force: true })
      }
    }))
  } finally {
    vi.restoreAllMocks()
    vi.unstubAllEnvs()
  }
})

describe('Messages typed into Copilot\'s own queue', () => {
  const content = 'Synthetic natively queued request'

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-09-06T01:00:00Z'))
  })

  afterEach(() => { vi.useRealTimers() })

  async function queueNatively() {
    const f = await fixture()
    f.ownership.aggregateError = undefined
    f.ownership.owners.add('pending')
    await f.service.start()
    await f.store.update('pending', (session) => {
      session.status = 'running'
      session.foregroundTurnActive = true
    })
    const handedAt = Date.now()
    const queued = await f.service.sendMessage('pending', content, true)
    expect(f.terminal.send).toHaveBeenCalledOnce()
    expect(f.terminal.send).toHaveBeenCalledWith('pending', content, true, expect.anything())
    expect(queued).toMatchObject({ activity: 'Queued in terminal', unconfirmedDeliveries: 1 })
    expect((await f.persisted()).sessions.pending.terminalNativeQueue).toHaveLength(1)
    const at = (ms: number) => new Date(handedAt + ms).toISOString()
    let serial = 0
    return {
      ...f,
      at,
      advance: (ms: number) => vi.setSystemTime(handedAt + ms),
      log: (events: SessionEvent[]) => {
        f.readEvents.mockResolvedValue(events)
        f.eventVersion.mockResolvedValue(`native-${(serial += 1)}`)
      },
      event: (id: string, ms: number, type: string, data: Record<string, unknown> = {}) =>
        ({ id, parentId: null, timestamp: at(ms), type, data }) as unknown as SessionEvent,
    }
  }

  it('stops tracking a message once Copilot logs it', async () => {
    const f = await queueNatively()
    f.log([
      f.event('start', -5_000, 'assistant.turn_start', { turnId: 'one' }),
      f.event('end', 4_000, 'assistant.turn_end', { turnId: 'one' }),
      f.event('queued', 4_100, 'user.message', { content: `  ${content}\n` }),
      f.event('next-start', 4_200, 'assistant.turn_start', { turnId: 'two' }),
      f.event('next-end', 9_000, 'assistant.turn_end', { turnId: 'two' }),
      f.event('idle', 9_100, 'session.idle'),
    ])
    f.advance(10_000)
    await f.service.refreshTranscripts()
    expect(f.service.getSession('pending')?.unconfirmedDeliveries).toBeUndefined()
    f.advance(200_000)
    await f.service.refreshTranscripts()
    const session = f.service.getSession('pending')
    expect(session?.failedPrompt).toBeUndefined()
    expect(session?.messages.some((message) => message.role === 'notice')).toBe(false)
  })

  it('counts a message Copilot logs between the submit keystroke and the hub recording it', async () => {
    const f = await fixture()
    f.ownership.aggregateError = undefined
    f.ownership.owners.add('pending')
    await f.service.start()
    await f.store.update('pending', (session) => {
      session.status = 'running'
      session.foregroundTurnActive = true
    })
    const sentAt = Date.now()
    const at = (ms: number) => new Date(sentAt + ms).toISOString()
    f.terminal.send.mockImplementationOnce(async (...args: unknown[]) => {
      const options = args[3] as TerminalSendOptions | undefined
      vi.setSystemTime(sentAt + 100)
      options?.onSubmitted?.(undefined, sentAt + 100)
      // A loaded hub takes in the send well after Copilot has logged it.
      vi.setSystemTime(sentAt + 2_000)
      return true
    })
    await f.service.sendMessage('pending', content, true)
    const event = (id: string, ms: number, type: string, data: Record<string, unknown> = {}) =>
      ({ id, parentId: null, timestamp: at(ms), type, data }) as unknown as SessionEvent
    f.readEvents.mockResolvedValue([
      event('start', -5_000, 'assistant.turn_start', { turnId: 'one' }),
      event('end', 120, 'assistant.turn_end', { turnId: 'one' }),
      event('queued', 150, 'user.message', { content }),
      event('next-start', 160, 'assistant.turn_start', { turnId: 'two' }),
      event('next-end', 1_000, 'assistant.turn_end', { turnId: 'two' }),
      event('idle', 1_100, 'session.idle'),
    ])
    f.eventVersion.mockResolvedValue('native-early')
    vi.setSystemTime(sentAt + 3_000)
    await f.service.refreshTranscripts()
    vi.setSystemTime(sentAt + 200_000)
    await f.service.refreshTranscripts()
    const session = f.service.getSession('pending')
    expect(session?.unconfirmedDeliveries).toBeUndefined()
    expect(session?.failedPrompt).toBeUndefined()
    expect(f.terminal.send).toHaveBeenCalledOnce()
  })

  it('reports an uncertain delivery, never resending, when the work ends without it', async () => {
    const f = await queueNatively()
    f.log([
      f.event('start', -5_000, 'assistant.turn_start', { turnId: 'one' }),
      f.event('early', -1_000, 'user.message', { content }),
      f.event('other', 2_000, 'user.message', { content: 'Synthetic unrelated steer' }),
      f.event('end', 4_000, 'assistant.turn_end', { turnId: 'one' }),
      f.event('idle', 4_100, 'session.idle'),
    ])
    f.advance(5_000)
    await f.service.refreshTranscripts()
    expect(f.service.getSession('pending')).toMatchObject({ unconfirmedDeliveries: 1 })
    expect(f.service.getSession('pending')?.failedPrompt).toBeUndefined()
    f.advance(30_000)
    await f.service.refreshTranscripts()
    expect(f.service.getSession('pending')?.failedPrompt).toBeUndefined()

    f.advance(70_000)
    await f.service.refreshTranscripts()
    const session = f.service.getSession('pending')
    expect(session).toMatchObject({
      status: 'error',
      failedPrompt: { content, uncertain: true },
      messages: expect.arrayContaining([
        expect.objectContaining({ role: 'notice', content: expect.stringMatching(/queued in the terminal.*not resent/i) }),
      ]),
    })
    expect(session?.unconfirmedDeliveries).toBeUndefined()
    expect((await f.persisted()).sessions.pending).toMatchObject({ failedPrompt: { content, uncertain: true } })
    expect(f.terminal.send).toHaveBeenCalledOnce()
  })

  it('counts the wait from the end of a turn that ran between two looks', async () => {
    const f = await queueNatively()
    const first = [
      f.event('start', -5_000, 'assistant.turn_start', { turnId: 'one' }),
      f.event('end', 4_000, 'assistant.turn_end', { turnId: 'one' }),
      f.event('idle', 4_100, 'session.idle'),
    ]
    f.log(first)
    f.advance(5_000)
    await f.service.refreshTranscripts()
    // A turn for other work starts and ends before the next look.
    f.log([
      ...first,
      f.event('other', 40_000, 'user.message', { content: 'Synthetic unrelated request' }),
      f.event('other-start', 40_100, 'assistant.turn_start', { turnId: 'two' }),
      f.event('other-end', 50_000, 'assistant.turn_end', { turnId: 'two' }),
      f.event('other-idle', 50_100, 'session.idle'),
    ])
    f.advance(80_000)
    await f.service.refreshTranscripts()
    expect(f.service.getSession('pending')?.failedPrompt).toBeUndefined()

    f.advance(111_000)
    await f.service.refreshTranscripts()
    expect(f.service.getSession('pending')?.failedPrompt).toMatchObject({ content, uncertain: true })
  })

  it('counts the wait across a hub restart from the log, not from when the hub first looked', async () => {
    const f = await queueNatively()
    f.log([
      f.event('start', -5_000, 'assistant.turn_start', { turnId: 'one' }),
      f.event('end', 4_000, 'assistant.turn_end', { turnId: 'one' }),
      f.event('idle', 4_100, 'session.idle'),
    ])
    f.advance(5_000)
    await f.service.refreshTranscripts()
    await f.service.stop()
    f.advance(65_000)
    const next = new AgentService(new SessionStore(f.stateDirectory), f.client, f.active,
      f.stopper, f.readEvents, f.eventVersion, f.terminal, async () => undefined, async () => undefined)
    try {
      await next.start()
      await next.refreshDiscovery()
      await next.refreshTranscripts()
      expect(next.getSession('pending')?.failedPrompt).toMatchObject({ content, uncertain: true })
    } finally {
      await next.stop()
    }
  })

  it('keeps waiting while a background shell still runs, since Copilot holds its queue for it', async () => {
    const f = await queueNatively()
    f.log([
      f.event('start', -5_000, 'assistant.turn_start', { turnId: 'one' }),
      f.event('shell', -4_000, 'tool.execution_start', {
        toolCallId: 'sleep-call', toolName: 'bash', arguments: { command: 'sleep 300', mode: 'async' },
      }),
      f.event('end', 4_000, 'assistant.turn_end', { turnId: 'one' }),
      f.event('idle', 4_100, 'session.idle'),
    ])
    f.advance(5_000)
    await f.service.refreshTranscripts()
    f.advance(200_000)
    await f.service.refreshTranscripts()
    expect(f.service.getSession('pending')).toMatchObject({ unconfirmedDeliveries: 1 })
    expect(f.service.getSession('pending')?.failedPrompt).toBeUndefined()
  })

  it('reports once the work ends, though a detached shell from before a resume never logged its end', async () => {
    const f = await queueNatively()
    f.log([
      f.event('old-start', -9_000, 'assistant.turn_start', { turnId: 'old' }),
      f.event('server', -8_000, 'tool.execution_start', {
        toolCallId: 'server-call', toolName: 'bash',
        arguments: { command: 'node synthetic-server.js', mode: 'async', detach: true },
      }),
      f.event('old-end', -7_000, 'assistant.turn_end', { turnId: 'old' }),
      f.event('resume', -6_000, 'session.resume'),
      f.event('start', -5_000, 'assistant.turn_start', { turnId: 'one' }),
      f.event('end', 4_000, 'assistant.turn_end', { turnId: 'one' }),
      f.event('idle', 4_100, 'session.idle'),
    ])
    f.advance(5_000)
    await f.service.refreshTranscripts()
    f.advance(200_000)
    await f.service.refreshTranscripts()
    expect(f.service.getSession('pending')).toMatchObject({ failedPrompt: { content, uncertain: true } })
    expect(f.terminal.send).toHaveBeenCalledOnce()
  })

  it('keeps waiting while a background agent still runs, and reports once nothing does', async () => {
    const f = await queueNatively()
    const running = [
      f.event('start', -5_000, 'assistant.turn_start', { turnId: 'one' }),
      { ...f.event('agent', -4_000, 'subagent.started', {
        toolCallId: 'agent-call', agentType: 'explore', description: 'Synthetic background work',
      }), agentId: 'background-agent' } as SessionEvent,
      f.event('end', 4_000, 'assistant.turn_end', { turnId: 'one' }),
      f.event('idle', 4_100, 'session.idle'),
    ]
    f.log(running)
    f.advance(5_000)
    await f.service.refreshTranscripts()
    f.advance(200_000)
    await f.service.refreshTranscripts()
    expect(f.service.getSession('pending')).toMatchObject({ unconfirmedDeliveries: 1 })
    expect(f.service.getSession('pending')?.failedPrompt).toBeUndefined()

    f.log([...running, { ...f.event('agent-done', 200_000, 'subagent.completed', {
      toolCallId: 'agent-call', agentType: 'explore',
    }), agentId: 'background-agent' } as SessionEvent])
    await f.service.refreshTranscripts()
    expect(f.service.getSession('pending')?.failedPrompt).toBeUndefined()
    f.advance(270_000)
    await f.service.refreshTranscripts()
    expect(f.service.getSession('pending')).toMatchObject({ failedPrompt: { content, uncertain: true } })
    expect(f.terminal.send).toHaveBeenCalledOnce()
  })

  it('lets one logged message confirm several queued together, but a repeat needs its own', async () => {
    const f = await queueNatively()
    await f.service.sendMessage('pending', 'Synthetic second request', true)
    await f.service.sendMessage('pending', content, true)
    expect(f.service.getSession('pending')).toMatchObject({ unconfirmedDeliveries: 3 })
    f.log([
      f.event('start', -5_000, 'assistant.turn_start', { turnId: 'one' }),
      f.event('end', 4_000, 'assistant.turn_end', { turnId: 'one' }),
      f.event('queued', 4_100, 'user.message', { content: `${content}\n\nSynthetic second request` }),
      f.event('next-start', 4_200, 'assistant.turn_start', { turnId: 'two' }),
    ])
    f.advance(5_000)
    await f.service.refreshTranscripts()
    expect(f.service.getSession('pending')).toMatchObject({ unconfirmedDeliveries: 1 })
    // The record that confirmed the first copy does not confirm the repeat on
    // a later pass, whether or not the log changed meanwhile.
    await f.service.refreshTranscripts()
    expect(f.service.getSession('pending')).toMatchObject({ unconfirmedDeliveries: 1 })
    f.log([
      f.event('start', -5_000, 'assistant.turn_start', { turnId: 'one' }),
      f.event('end', 4_000, 'assistant.turn_end', { turnId: 'one' }),
      f.event('queued', 4_100, 'user.message', { content: `${content}\n\nSynthetic second request` }),
      f.event('next-start', 4_200, 'assistant.turn_start', { turnId: 'two' }),
      f.event('progress', 4_300, 'assistant.message', { content: 'Synthetic progress' }),
    ])
    await f.service.refreshTranscripts()
    expect(f.service.getSession('pending')).toMatchObject({ unconfirmedDeliveries: 1 })
  })

  it('needs the whole message, not text that merely contains it', async () => {
    const f = await queueNatively()
    f.log([
      f.event('start', -5_000, 'assistant.turn_start', { turnId: 'one' }),
      f.event('end', 4_000, 'assistant.turn_end', { turnId: 'one' }),
      f.event('other', 4_100, 'user.message', { content: `Before: ${content}, and more` }),
      f.event('next-start', 4_200, 'assistant.turn_start', { turnId: 'two' }),
    ])
    f.advance(5_000)
    await f.service.refreshTranscripts()
    expect(f.service.getSession('pending')).toMatchObject({ unconfirmedDeliveries: 1 })
  })

  it.each([
    ['an agent id on the record', { agentId: 'synthetic-agent' }, {}],
    ['an agent id in its data', {}, { agentId: 'synthetic-agent' }],
    ['an agent source', {}, { source: 'agent-synthetic' }],
  ])('is not confirmed by a background agent\'s message with the same text (%s)', async (_shape, record, data) => {
    const f = await queueNatively()
    f.log([
      f.event('start', -5_000, 'assistant.turn_start', { turnId: 'one' }),
      { ...f.event('agent', 2_000, 'user.message', { content, ...data }), ...record } as SessionEvent,
      f.event('end', 4_000, 'assistant.turn_end', { turnId: 'one' }),
    ])
    f.advance(5_000)
    await f.service.refreshTranscripts()
    expect(f.service.getSession('pending')).toMatchObject({ unconfirmedDeliveries: 1 })
  })

  it('is not confirmed by the same text logged while it was still being typed in', async () => {
    const f = await fixture()
    f.ownership.aggregateError = undefined
    f.ownership.owners.add('pending')
    await f.service.start()
    await f.store.update('pending', (session) => {
      session.status = 'running'
      session.foregroundTurnActive = true
    })
    const startedAt = Date.now()
    const at = (ms: number) => new Date(startedAt + ms).toISOString()
    f.terminal.send.mockImplementationOnce(async () => {
      vi.setSystemTime(startedAt + 1_000)
      return true
    })
    await f.service.sendMessage('pending', content, true)
    f.readEvents.mockResolvedValue([
      { id: 'start', parentId: null, timestamp: at(-5_000), type: 'assistant.turn_start', data: { turnId: 'one' } },
      { id: 'typed', parentId: null, timestamp: at(500), type: 'user.message', data: { content } },
    ] as unknown as SessionEvent[])
    f.eventVersion.mockResolvedValue('native-early')
    vi.setSystemTime(startedAt + 2_000)
    await f.service.refreshTranscripts()
    expect(f.service.getSession('pending')).toMatchObject({ unconfirmedDeliveries: 1 })
  })

  it('stays visibly queued while the log updates the activity', async () => {
    const f = await queueNatively()
    f.log([
      f.event('start', -5_000, 'assistant.turn_start', { turnId: 'one' }),
      f.event('tool', 1_000, 'tool.execution_start', { toolCallId: 'tool', toolName: 'bash', arguments: {} }),
    ])
    f.advance(2_000)
    await f.service.refreshTranscripts()
    expect(f.service.getSession('pending')).toMatchObject({ terminalNativeQueued: 1 })
  })

  it('reports an uncertain delivery when the turn ended in an error', async () => {
    const f = await queueNatively()
    f.log([
      f.event('start', -5_000, 'assistant.turn_start', { turnId: 'one' }),
      f.event('failed', 4_000, 'session.error', { errorType: 'synthetic', message: 'Synthetic failure' }),
    ])
    f.advance(5_000)
    await f.service.refreshTranscripts()
    f.advance(70_000)
    await f.service.refreshTranscripts()
    expect(f.service.getSession('pending')).toMatchObject({ failedPrompt: { content, uncertain: true } })
    expect(f.terminal.send).toHaveBeenCalledOnce()
  })

  it('reports an uncertain delivery once the terminal is gone', async () => {
    const f = await queueNatively()
    f.log([f.event('start', -5_000, 'assistant.turn_start', { turnId: 'one' })])
    f.ownership.owners.delete('pending')
    await f.service['discoverSessions']()
    f.advance(5_000)
    await f.service.refreshTranscripts()
    expect(f.service.getSession('pending')?.failedPrompt).toBeUndefined()
    f.advance(70_000)
    await f.service.refreshTranscripts()
    expect(f.service.getSession('pending')).toMatchObject({ failedPrompt: { content, uncertain: true } })
    expect(f.terminal.send).toHaveBeenCalledOnce()
  })

  it('keeps the uncertain message through Restart', async () => {
    const f = await queueNatively()
    Object.assign(f.terminal, { restart: vi.fn(async () => true) })
    f.log([
      f.event('start', -5_000, 'assistant.turn_start', { turnId: 'one' }),
      f.event('end', 4_000, 'assistant.turn_end', { turnId: 'one' }),
      f.event('idle', 4_100, 'session.idle'),
    ])
    f.advance(5_000)
    await f.service.refreshTranscripts()
    f.advance(70_000)
    await f.service.refreshTranscripts()
    expect(f.service.getSession('pending')).toMatchObject({ failedPrompt: { content, uncertain: true } })
    await f.service.restartSession('pending')
    expect(f.service.getSession('pending')).toMatchObject({ failedPrompt: { content, uncertain: true } })
    expect(f.terminal.send).toHaveBeenCalledOnce()
  })

  it('waits while Copilot is still working through its queue', async () => {
    const f = await queueNatively()
    f.log([f.event('start', -5_000, 'assistant.turn_start', { turnId: 'one' })])
    f.advance(600_000)
    await f.service.refreshTranscripts()
    f.advance(1_200_000)
    await f.service.refreshTranscripts()
    expect(f.service.getSession('pending')).toMatchObject({ unconfirmedDeliveries: 1 })
    expect(f.service.getSession('pending')?.failedPrompt).toBeUndefined()
  })
})

describe('Terminal handoff start deadline', () => {
  const content = 'Review the recovery report'

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-09-06T01:00:00Z'))
  })

  afterEach(() => { vi.useRealTimers() })

  async function prepare(log: 'idle' | 'missing' | 'old-turn' = 'idle') {
    const f = await fixture()
    f.ownership.aggregateError = undefined
    f.ownership.owners.add('pending')
    const restart = vi.fn(async () => true)
    Object.assign(f.terminal, { restart })
    const previous: SessionEvent[] = log === 'missing' ? [] : log === 'old-turn' ? [{
      id: 'old-start', parentId: null, timestamp, type: 'assistant.turn_start', data: { turnId: 'old' },
    }] : [{
      id: 'previous-idle', parentId: null, timestamp, type: 'session.idle', data: {}, ephemeral: true,
    }]
    if (log === 'old-turn') f.terminal.capture.mockResolvedValue(readyComposer())
    f.readEvents.mockResolvedValue(previous)
    f.eventVersion.mockResolvedValue(log === 'missing' ? undefined : 'initial-version')
    await f.service.start()
    function append(event: SessionEvent) {
      f.readEvents.mockResolvedValue([...previous, event])
      f.eventVersion.mockResolvedValue(`with-${event.id}`)
    }
    return { ...f, restart, append }
  }

  async function deliver(enqueue = false, onSend?: () => void, log?: Parameters<typeof prepare>[0]) {
    const f = await prepare(log)
    if (onSend) f.terminal.send.mockImplementationOnce(async () => { onSend(); return true })
    const sentAt = Date.now()
    const delivered = await f.service.sendMessage('pending', content, enqueue)
    if (log !== 'missing') expect(delivered).toMatchObject({ status: 'running', foregroundTurnActive: true })
    expect(f.terminal.send).toHaveBeenCalledOnce()
    const dispatchedAt = f.store.queueDispatchAt('pending') ?? new Date(sentAt).toISOString()
    return { ...f, advance: (ms: number) => vi.setSystemTime(sentAt + ms), dispatchedAt }
  }

  it('carries one message id from a direct send through its handoff to the failed send it becomes', async () => {
    const f = await deliver()
    const handoff = f.store['state'].sessions.pending!.terminalHandoff!
    expect(handoff.messageId).toBe(handoff.id)
    f.advance(62_000)
    await f.service.refreshTranscripts()
    expect(f.store['state'].sessions.pending!.failedPrompt).toMatchObject({ content, messageId: handoff.id })
    expect(f.service.getSession('pending')).toMatchObject({ undeliveredMessages: 1 })
  })

  it.each(['direct', 'queued and stopped'] as const)(
    'keeps a %s unstarted handoff recoverable after in-place Restart', async (mode) => {
      const f = await deliver(mode === 'queued and stopped')
      f.advance(10_000)
      if (mode === 'queued and stopped') {
        await f.service.sendMessage('pending', 'Later queued work', true)
        await f.service.cancel('pending')
        f.append({
          id: 'stop-with-no-turn',
          parentId: null,
          timestamp: new Date(Date.now()).toISOString(),
          type: 'abort',
          data: {},
        } as SessionEvent)
      }
      await f.service.refreshTranscripts()
      expect(f.service.getSession('pending')?.failedPrompt).toBeUndefined()
      f.advance(61_000)
      await f.service.refreshTranscripts()

      const recovery = f.service.getSession('pending')
      expect(recovery).toMatchObject({
        isOpen: true,
        status: 'error',
        foregroundTurnActive: false,
        failedPrompt: { content, uncertain: true },
        messages: expect.arrayContaining([
          expect.objectContaining({ role: 'notice', content: expect.stringMatching(/delivered.*did not start/i) }),
        ]),
      })
      expect(f.store.queueDispatchAt('pending')).toBeUndefined()
      expect((await f.persisted()).sessions.pending.failedPrompt).toEqual(recovery?.failedPrompt)

      const restarted = await f.service.restartSession('pending')
      expect(f.restart).toHaveBeenCalledWith('pending', f.directory)
      expect(restarted).toMatchObject({
        isOpen: true, status: 'idle', failedPrompt: recovery?.failedPrompt,
        queuedPrompts: mode === 'queued and stopped' ? [expect.objectContaining({ content: 'Later queued work' })] : [],
      })
      expect(f.store.queueDispatchAt('pending')).toBeUndefined()
      expect(f.terminal.send).toHaveBeenCalledOnce()
    },
  )

  it('gives a delayed handoff a full start wait after the terminal confirms delivery', async () => {
    const f = await deliver(false, () => vi.setSystemTime(Date.now() + 50_000))
    f.advance(61_000)
    await f.service.refreshTranscripts()
    expect(f.service.getSession('pending')).toMatchObject({ status: 'running' })
    expect(f.service.getSession('pending')?.failedPrompt).toBeUndefined()
    f.advance(111_000)
    await f.service.refreshTranscripts()
    expect(f.service.getSession('pending')?.failedPrompt).toMatchObject({ content, uncertain: true })
  })

  it('recovers confirmed text even if there is no event log yet', async () => {
    const f = await deliver(false, undefined, 'missing')
    f.advance(61_000)
    await f.service.refreshTranscripts()
    expect(f.service.getSession('pending')).toMatchObject({
      status: 'error', failedPrompt: { content, uncertain: true },
    })
    expect(f.terminal.send).toHaveBeenCalledOnce()
  })

  it('keeps already delivered text when Restart is requested before an event log exists', async () => {
    const f = await deliver(false, undefined, 'missing')
    await expect(f.service.restartSession('pending')).resolves.toMatchObject({
      status: 'idle', failedPrompt: { content, uncertain: true },
    })
    expect(f.terminal.send).toHaveBeenCalledOnce()
  })

  it.each([false, true])('preserves both unstarted messages even if the second pane looks busy (%s)', async (busy) => {
    const f = await deliver()
    f.advance(1_000)
    if (busy) f.terminal.capture.mockResolvedValue(readyComposer('', true))
    await f.service.sendMessage('pending', 'Another immediate message')
    f.advance(62_000)
    await f.service.refreshTranscripts()
    expect(f.service.getSession('pending')).toMatchObject({
      status: 'error',
      failedPrompt: { content: 'Another immediate message', uncertain: true },
      messages: expect.arrayContaining([
        expect.objectContaining({ role: 'notice', content: expect.stringContaining(content) }),
      ]),
    })
    expect(f.terminal.send).toHaveBeenCalledTimes(2)
  })

  it('keeps a genuinely active earlier turn running if a later busy-pane handoff never logs', async () => {
    const f = await deliver()
    f.advance(1_000)
    f.append({
      id: 'first-actual-turn', parentId: null, timestamp: new Date().toISOString(),
      type: 'assistant.turn_start', data: { turnId: 'foreground' },
    })
    f.advance(2_000)
    f.terminal.capture.mockResolvedValue(readyComposer('', true))
    await f.service.sendMessage('pending', 'A busy-pane follow-up')
    f.advance(63_000)
    await f.service.refreshTranscripts()
    expect(f.service.getSession('pending')).toMatchObject({
      status: 'running', failedPrompt: { content: 'A busy-pane follow-up', uncertain: true },
    })
    await expect(f.service.restartSession('pending')).rejects.toMatchObject({ reasonCode: 'restart.not-idle' })
  })

  it('tracks a new unlogged message when the busy pane became idle before submission', async () => {
    const f = await deliver()
    f.advance(1_000)
    f.append({
      id: 'previous-confirmed-turn', parentId: null, timestamp: new Date().toISOString(),
      type: 'assistant.turn_start', data: { turnId: 'foreground' },
    })
    await f.service.refreshTranscripts()
    f.advance(2_000)
    f.terminal.capture.mockResolvedValue(readyComposer('', true))
    f.terminal.send.mockImplementationOnce(async (...args: unknown[]) => {
      f.terminal.capture.mockResolvedValue(readyComposer())
      const options = args[3] as { onSubmitted?: (working: boolean) => void }
      options.onSubmitted?.(false)
      return true
    })
    await f.service.sendMessage('pending', 'This became a new turn')
    f.advance(63_000)
    await f.service.refreshTranscripts()
    expect(f.service.getSession('pending')).toMatchObject({
      status: 'error', failedPrompt: { content: 'This became a new turn', uncertain: true },
    })
    await expect(f.service.restartSession('pending')).resolves.toMatchObject({ status: 'idle' })
  })

  it('settles a newer command completion while an earlier handoff expires in the same poll', async () => {
    const f = await deliver()
    f.advance(1_000)
    await f.store.markTerminalPromptDispatched('pending', new Date().toISOString(), 'Sent command')
    f.advance(61_000)
    f.append({
      id: 'command-idle', parentId: null, timestamp: new Date().toISOString(),
      type: 'session.idle', data: {}, ephemeral: true,
    })
    await f.service.refreshTranscripts()
    expect(f.store.queueDispatchAt('pending')).toBeUndefined()
    expect(f.service.getSession('pending')).toMatchObject({
      status: 'idle', failedPrompt: { content, uncertain: true },
    })
  })

  it('uses a logged start even when a newer live reply protects the transcript', async () => {
    const f = await deliver()
    f.advance(1_000)
    f.append({
      id: 'logged-before-live-reply', parentId: null, timestamp: new Date().toISOString(),
      type: 'user.message', data: { content },
    })
    f.advance(2_000)
    f.service['liveTranscriptWatermarks'].set('pending', new Date().toISOString())
    await f.service.refreshTranscripts()

    f.advance(3_000)
    const next = await f.service.sendMessage('pending', 'Another immediate message')
    expect(next.messages.some((message) => message.role === 'notice' && message.content.includes(content))).toBe(false)
    expect(f.terminal.send).toHaveBeenCalledTimes(2)
  })

  it('allows Restart when the idle pane took a message but only an older turn is in the log', async () => {
    const f = await deliver(false, undefined, 'old-turn')
    f.advance(61_000)
    await f.service.refreshTranscripts()
    expect(f.service.getSession('pending')?.failedPrompt).toMatchObject({ content, uncertain: true })
    await expect(f.service.restartSession('pending')).resolves.toMatchObject({ status: 'idle' })
    expect(f.restart).toHaveBeenCalledOnce()
  })

  it('leaves a legacy completion marker without a tracked message alone', async () => {
    const f = await prepare()
    const at = new Date().toISOString()
    await f.store.markTerminalPromptDispatched('pending', at, 'Sent command')
    vi.setSystemTime(Date.now() + 61_000)
    await f.service.refreshTranscripts()
    expect(f.store.queueDispatchAt('pending')).toBe(at)
    expect(f.service.getSession('pending')?.failedPrompt).toBeUndefined()
    expect(f.service.getSession('pending')?.messages.some(({ role }) => role === 'notice')).toBe(false)
  })

  it('keeps the timeout notice when Restart falls back to the SDK and the session is opened', async () => {
    const f = await deliver()
    f.advance(61_000)
    await f.service.refreshTranscripts()
    f.restart.mockImplementationOnce(async () => {
      f.ownership.owners.delete('pending')
      return false
    })
    Object.assign(f.terminal, { ownerStopped: async () => true })
    f.client.resumeSession = vi.fn(async () => sdkSession('pending'))
    await f.service.restartSession('pending')
    expect(await f.service.openSession('pending')).toMatchObject({
      failedPrompt: { content, uncertain: true },
      messages: expect.arrayContaining([
        expect.objectContaining({ role: 'notice', content: expect.stringMatching(/delivered.*did not start/i) }),
      ]),
    })
  })

  it('restores the accepted handoff text after the service restarts before timeout', async () => {
    const f = await deliver(true)
    await f.service.stop()
    f.advance(61_000)
    const next = new AgentService(new SessionStore(f.stateDirectory), f.client, f.active,
      f.stopper, f.readEvents, f.eventVersion, f.terminal, async () => undefined, async () => undefined)
    try {
      await next.start()
      await next.refreshTranscripts()
      expect(next.getSession('pending')).toMatchObject({
        failedPrompt: { content, uncertain: true }, queuedPrompts: [],
      })
      expect(next.getSession('pending')?.status).not.toBe('running')
      expect(next.store.queueDispatchAt('pending')).toBeUndefined()
      expect(f.terminal.send).toHaveBeenCalledOnce()
    } finally {
      await next.stop()
    }
  })

  it.each([
    ['user.message', { content }],
    ['assistant.turn_start', { turnId: 'foreground' }],
  ] as const)('does not expire a handoff after a logged %s', async (type, data) => {
    const f = await deliver()
    f.advance(3_000)
    f.append({
      id: 'recorded-start', parentId: null,
      timestamp: new Date(Date.now()).toISOString(), type, data,
    } as SessionEvent)
    await f.service.refreshTranscripts()
    f.service['eventProjections'].delete('pending')
    const reads = f.readEvents.mock.calls.length
    f.advance(61_000)
    await f.service.refreshTranscripts()

    expect(f.readEvents).toHaveBeenCalledTimes(reads)
    expect(f.service.getSession('pending')).toMatchObject({ status: 'running', foregroundTurnActive: true })
    expect(f.service.getSession('pending')?.failedPrompt).toBeUndefined()
    expect(f.store.queueDispatchAt('pending')).toBe(f.dispatchedAt)
  })
})

describe('Closed terminal activation', () => {
  it('reopens the same provider session and starts its preserved FIFO', async () => {
    const f = await fixture()
    await f.store.setOpen('pending', false, true)
    await f.store.enqueuePrompt('pending', prompt('first'))
    await f.store.enqueuePrompt('pending', prompt('second'))
    const before = f.store.get('pending')!

    const reopened = await f.service.activateSession('pending')

    expect(f.terminal.reopen).toHaveBeenCalledExactlyOnceWith(
      'pending',
      f.directory,
      'pending',
      false,
      {
        allowAllPermissions: false,
        model: 'fixture-model',
        reasoningEffort: 'high',
        contextTier: 'long_context',
        mode: 'autopilot',
      },
    )
    expect(f.terminal.send).toHaveBeenCalledExactlyOnceWith(
      'pending',
      'first',
      false,
    )
    expect(reopened).toMatchObject({
      id: 'pending',
      isOpen: true,
      messages: before.messages,
      queuedPrompts: [prompt('second')],
    })
    expect(f.store.isManagedOpen('pending')).toBe(true)
  })

  it('does not duplicate a terminal owner when two opens arrive together', async () => {
    const f = await fixture()
    await f.store.setOpen('pending', false, true)
    const started = gate(undefined)
    const release = gate(undefined)
    f.terminal.reopen.mockImplementationOnce(async (id: string) => {
      started.finish(undefined)
      await release.pending
      f.ownership.owners.add(id)
      return { sessionName: 'fixture', windowId: '@2' }
    })

    const first = f.service.activateSession('pending')
    await started.pending
    const second = f.service.activateSession('pending')
    release.finish(undefined)

    await expect(Promise.all([first, second])).resolves.toEqual([
      expect.objectContaining({ id: 'pending', isOpen: true }),
      expect.objectContaining({ id: 'pending', isOpen: true }),
    ])
    expect(f.terminal.reopen).toHaveBeenCalledOnce()
  })

  it('does not register admission while activation waits behind lifecycle work', async () => {
    const f = await fixture()
    await f.store.setOpen('pending', false, true)
    const entered = gate(undefined)
    const release = gate(undefined)
    vi.spyOn(
      f.service as unknown as {
        deleteSerialized: (id: string) => Promise<void>
      },
      'deleteSerialized',
    ).mockImplementationOnce(async () => {
      entered.finish(undefined)
      await release.pending
    })

    const deletion = f.service.deleteSession('pending')
    await entered.pending
    const activation = f.service.activateSession('pending')
    const admissions = f.service['admissions'] as unknown as {
      pending: Map<string, Set<unknown>>
    }
    const pendingAdmissions = admissions.pending.get('pending')?.size ?? 0
    release.finish(undefined)
    await expect(deletion).resolves.toBeUndefined()
    await expect(activation).resolves.toMatchObject({
      id: 'pending',
      isOpen: true,
    })
    expect(pendingAdmissions).toBe(0)
  })

  it('does not attach an SDK owner while terminal reopening is in flight', async () => {
    const f = await fixture()
    await f.store.setOpen('pending', false, true)
    const started = gate(undefined)
    const release = gate(undefined)
    f.terminal.reopen.mockImplementationOnce(async (id: string) => {
      started.finish(undefined)
      await release.pending
      f.ownership.owners.add(id)
      return { sessionName: 'fixture', windowId: '@2' }
    })
    vi.mocked(f.client.resumeSession).mockResolvedValueOnce(
      sdkSession('pending'),
    )

    const activation = f.service.activateSession('pending')
    await started.pending
    const competing = await Promise.allSettled([
      f.service.listCommands('pending'),
      f.service.sendMessage('pending', 'Do not attach another owner'),
    ])
    release.finish(undefined)
    await expect(activation).resolves.toMatchObject({
      id: 'pending',
      isOpen: true,
    })
    expect(competing).toEqual([
      expect.objectContaining({
        status: 'rejected',
        reason: expect.objectContaining({ statusCode: 409 }),
      }),
      expect.objectContaining({
        status: 'rejected',
        reason: expect.objectContaining({ statusCode: 409 }),
      }),
    ])
    expect(f.client.resumeSession).not.toHaveBeenCalled()
  })

  it('retires an SDK load that began before terminal reopening', async () => {
    const f = await fixture()
    await f.store.setOpen('pending', false, true)
    const sdk = sdkSession('pending')
    const disconnect = vi.spyOn(sdk, 'disconnect')
    const started = gate(undefined)
    const loading = gate<CopilotSessionLike>(sdk)
    vi.mocked(f.client.resumeSession).mockImplementationOnce(async () => {
      started.finish(undefined)
      return loading.pending
    })

    const commands = f.service.listCommands('pending')
    await started.pending
    const activation = f.service.activateSession('pending')
    await vi.waitFor(() => {
      expect(f.service['terminalActivations'].has('pending')).toBe(true)
    })
    loading.finish(sdk)
    const [commandResult, activationResult] = await Promise.allSettled([
      commands,
      activation,
    ])

    expect(commandResult).toMatchObject({
      status: 'rejected',
      reason: expect.objectContaining({ statusCode: 409 }),
    })
    expect(activationResult).toMatchObject({
      status: 'fulfilled',
      value: expect.objectContaining({ id: 'pending', isOpen: true }),
    })
    expect(disconnect).toHaveBeenCalledOnce()
    expect(f.service['sessions'].has('pending')).toBe(false)
    expect(f.terminal.reopen).toHaveBeenCalledOnce()
  })

  it('does not reopen when an in-flight SDK owner cannot disconnect', async () => {
    const f = await fixture()
    await f.store.setOpen('pending', false, true)
    const sdk = sdkSession('pending')
    const disconnectFailure = new Error('SDK disconnect failed')
    const disconnect = vi
      .spyOn(sdk, 'disconnect')
      .mockRejectedValueOnce(disconnectFailure)
      .mockResolvedValue(undefined)
    const started = gate(undefined)
    const loading = gate<CopilotSessionLike>(sdk)
    vi.mocked(f.client.resumeSession).mockImplementationOnce(async () => {
      started.finish(undefined)
      return loading.pending
    })

    const commands = f.service.listCommands('pending')
    await started.pending
    const activation = f.service.activateSession('pending')
    await vi.waitFor(() => {
      expect(f.service['terminalActivations'].has('pending')).toBe(true)
    })
    loading.finish(sdk)
    const [commandResult, activationResult] = await Promise.allSettled([
      commands,
      activation,
    ])

    expect(commandResult.status).toBe('rejected')
    expect(activationResult).toMatchObject({
      status: 'rejected',
      reason: expect.objectContaining({ statusCode: 409 }),
    })
    expect(disconnect).toHaveBeenCalledOnce()
    expect(f.service['sessions'].get('pending')).toBe(sdk)
    expect(f.terminal.reopen).not.toHaveBeenCalled()
  })

  it('waits for SDK runtime configuration and reopens with the committed settings', async () => {
    const f = await fixture()
    const sdk = sdkSession('pending')
    const disconnect = vi.spyOn(sdk, 'disconnect')
    vi.mocked(f.client.resumeSession).mockResolvedValueOnce(sdk)
    await f.service.listCommands('pending')
    await f.store.setOpen('pending', false, true)
    const refresh = vi.spyOn(
      f.service as unknown as {
        refreshRuntimeModels: () => Promise<void>
      },
      'refreshRuntimeModels',
    ).mockResolvedValue(undefined)
    f.service['runtimeModels'].set('updated-model', {
      id: 'updated-model',
      name: 'Updated model',
      reasoningEfforts: ['high'],
      contextTiers: ['long_context'],
      contextTokenLimits: {},
    })
    const switchStarted = gate(undefined)
    const releaseSwitch = gate({
      modelId: 'updated-model',
      reasoningEffort: 'high',
      contextTier: 'long_context' as const,
    })
    vi.spyOn(sdk.rpc.model, 'switchTo').mockImplementationOnce(async () => {
      switchStarted.finish(undefined)
      return releaseSwitch.pending
    })

    const configuration = f.service.configureRuntime('pending', {
      model: 'updated-model',
      reasoningEffort: 'high',
      contextTier: 'long_context',
      mode: 'autopilot',
    })
    await switchStarted.pending
    const serializedConfiguration = f.service['lifecycleLocks'].has('pending')
    const activation = f.service.activateSession('pending')
    await new Promise<void>((resolve) => setImmediate(resolve))
    expect(disconnect).not.toHaveBeenCalled()
    expect(f.terminal.reopen).not.toHaveBeenCalled()
    releaseSwitch.finish({
      modelId: 'updated-model',
      reasoningEffort: 'high',
      contextTier: 'long_context',
    })

    await expect(configuration).resolves.toMatchObject({
      runtime: {
        model: 'updated-model',
        reasoningEffort: 'high',
        contextTier: 'long_context',
        mode: 'autopilot',
      },
    })
    await expect(activation).resolves.toMatchObject({
      id: 'pending',
      isOpen: true,
    })
    expect(serializedConfiguration).toBe(true)
    expect(f.terminal.reopen).toHaveBeenCalledWith(
      'pending',
      f.directory,
      'pending',
      false,
      expect.objectContaining({
        model: 'updated-model',
        reasoningEffort: 'high',
        contextTier: 'long_context',
        mode: 'autopilot',
      }),
    )
    refresh.mockRestore()
  })

  it.each(['running', 'error'] as const)(
    'drains preserved work after a ready owner resumes from stale %s state',
    async (status) => {
      const f = await fixture()
      await f.store.setOpen('pending', false, true)
      await f.store.update('pending', (session) => {
        session.status = status
        session.activity = `Stale ${status}`
      })
      await f.store.enqueuePrompt('pending', prompt(`after ${status}`))

      await expect(f.service.activateSession('pending')).resolves.toMatchObject({
        isOpen: true,
        queuedPrompts: [],
      })

      expect(f.terminal.inputReady).toHaveBeenCalledWith('pending')
      expect(f.terminal.send).toHaveBeenCalledExactlyOnceWith(
        'pending',
        `after ${status}`,
        false,
      )
    },
  )

  it('keeps transcript polling from restoring stale status before the first queue claim', async () => {
    const f = await fixture()
    await f.store.setOpen('pending', false, true)
    await f.store.update('pending', (session) => {
      session.status = 'running'
      session.activity = 'Historical turn'
    })
    await f.store.enqueuePrompt('pending', prompt('after stale history'))
    f.eventVersion.mockResolvedValue('1:1')
    f.readEvents.mockResolvedValue([{
      id: 'historical-turn',
      type: 'assistant.turn_start',
      parentId: null,
      timestamp,
      data: {},
    }] as SessionEvent[])
    const captureStarted = gate(undefined)
    const capture = gate('Ready composer')
    f.terminal.capture.mockImplementationOnce(async () => {
      captureStarted.finish(undefined)
      return capture.pending
    })

    const activation = f.service.activateSession('pending')
    await captureStarted.pending
    await f.service.refreshTranscripts()
    capture.finish('Ready composer')

    await expect(activation).resolves.toMatchObject({
      isOpen: true,
      queuedPrompts: [],
    })
    expect(f.terminal.send).toHaveBeenCalledExactlyOnceWith(
      'pending',
      'after stale history',
      false,
    )
  })

  it('preserves a permission that arrives while resumed readiness is checked', async () => {
    const f = await fixture()
    await f.store.setOpen('pending', false, true)
    await f.store.update('pending', (session) => {
      session.status = 'running'
      session.activity = 'Historical turn'
    })
    const readinessStarted = gate(undefined)
    const readiness = gate(true)
    f.terminal.inputReady.mockImplementationOnce(async () => {
      readinessStarted.finish(undefined)
      return readiness.pending
    })

    const activation = f.service.activateSession('pending')
    await readinessStarted.pending
    await f.store.update('pending', (session) => {
      session.pendingPermission = {
        requestId: 'permission',
        kind: 'tool',
        title: 'Allow tool',
        options: [],
      }
      session.status = 'waiting'
      session.activity = 'Allow tool'
    })
    readiness.finish(true)

    await expect(activation).resolves.toMatchObject({
      status: 'waiting',
      activity: 'Allow tool',
      pendingPermission: { requestId: 'permission' },
    })
  })

  it('keeps history and queued work closed when saved provider state cannot resume', async () => {
    const f = await fixture()
    await f.store.setOpen('pending', false)
    await f.store.enqueuePrompt('pending', prompt('still waiting'))
    const before = f.store.get('pending')!
    f.terminal.reopen.mockRejectedValueOnce(
      new Error('Copilot saved session is unavailable or corrupt'),
    )

    await expect(f.service.activateSession('pending')).rejects.toMatchObject({
      statusCode: 409,
      message: expect.stringMatching(/saved Copilot state/i),
    })

    expect(f.store.get('pending')).toMatchObject({
      isOpen: false,
      messages: before.messages,
      queuedPrompts: before.queuedPrompts,
    })
    expect(f.store.isManagedOpen('pending')).toBe(true)
    expect(f.terminal.send).not.toHaveBeenCalled()
  })

  it('releases admission and remains retryable when the open-state write fails', async () => {
    const f = await fixture()
    await f.store.setOpen('pending', false, true)
    await f.store.enqueuePrompt('pending', prompt('deliver after retry'))
    await f.blockWrites()

    await expect(f.service.activateSession('pending')).rejects.toMatchObject({
      code: 'EISDIR',
    })

    await f.unblockWrites()
    expect(f.service['admissionClosed'].has('pending')).toBe(false)
    await expect(f.service.activateSession('pending')).resolves.toMatchObject({
      id: 'pending',
      isOpen: true,
      queuedPrompts: [],
    })
    expect(f.terminal.reopen).toHaveBeenCalledOnce()
    expect(f.terminal.send).toHaveBeenCalledExactlyOnceWith(
      'pending',
      'deliver after retry',
      false,
    )
  })
})

describe('PR167 reviewed-parent composition', () => {
  const emptyComposer = ['Synthetic idle owner', '╻▄▄▄▄▄▄▄▄▄▄', '┃ ', '╹▀▀▀▀▀▀▀▀▀▀', ' / commands'].join('\n')

  it.each(['aggregate', 'owner'])(
    'reconsiders a pending terminal seed after deferred %s discovery without duplicate dispatch',
    async (deferred) => {
      const f = await fixture()
      await f.store.enqueuePrompt('pending', prompt('Preserved FIFO'))
      await f.store.replaceWithRecoveredSession(
        'pending', 'replacement', 'manual', 1, false, 'Deferred terminal seed',
      )
      f.ownership.owners.add('replacement')
      if (deferred === 'owner') f.ownership.aggregateError = undefined
      f.ownership.probeErrors.set('replacement', new Error('Ownership unreadable'))
      f.terminal.capture.mockResolvedValue(emptyComposer)

      await f.service.start()

      expect(f.store.recoverySeed('replacement')?.state).toBe('pending')
      expect(f.terminal.send).not.toHaveBeenCalled()
      f.ownership.aggregateError = undefined
      await f.service.refreshDiscovery()
      expect(f.store.recoverySeed('replacement')?.state).toBe('pending')
      expect(f.terminal.send).not.toHaveBeenCalled()

      const claim = f.store.claimRecoverySeed.bind(f.store)
      const claiming = gate(undefined)
      const claimSpy = vi.spyOn(f.store, 'claimRecoverySeed').mockImplementation(async (...args) => {
        await claiming.pending
        return claim(...args)
      })
      f.ownership.probeErrors.clear()
      await f.service.refreshDiscovery()
      await vi.waitFor(() => expect(claimSpy).toHaveBeenCalledOnce())
      // Discovery must remain responsive while the durable claim is pending.
      await f.service.refreshDiscovery()
      expect(claimSpy).toHaveBeenCalledOnce()
      claiming.finish(undefined)
      await vi.waitFor(() => expect(f.terminal.send)
        .toHaveBeenCalledExactlyOnceWith('replacement', 'Deferred terminal seed', false))
      await vi.waitFor(() => expect(f.store.recoverySeed('replacement')).toBeUndefined())
      expect(f.store.get('replacement')?.queuedPrompts).toEqual([prompt('Preserved FIFO')])
      await f.service.refreshDiscovery()
      expect(claimSpy).toHaveBeenCalledOnce()
      expect(f.terminal.create).not.toHaveBeenCalled()
      expect(f.client.resumeSession).not.toHaveBeenCalled()

      await f.store.clearUntrackedTerminalDispatch('replacement', f.store.queueDispatchAt('replacement')!)
      await f.drainNow('replacement')
      expect(f.terminal.send.mock.calls).toEqual([
        ['replacement', 'Deferred terminal seed', false],
        ['replacement', 'Preserved FIFO', false],
      ])
    },
  )

  it('explicitly reopens queued demand while aggregate discovery is indeterminate', async () => {
    const f = await fixture()
    await f.store.enqueuePrompt('pending', prompt('Persisted native work'))
    const retained = f.store.get('pending')!
    f.terminal.capture.mockResolvedValue(emptyComposer)
    await expect(f.service.start()).resolves.toBeUndefined()

    expect(f.service['startupTerminalQueues'].has('pending')).toBe(true)
    expect(f.terminal.has).not.toHaveBeenCalled()
    expect(f.terminal.capture).not.toHaveBeenCalled()
    expect(f.terminal.send).not.toHaveBeenCalled()
    expect(f.terminal.create).not.toHaveBeenCalled()
    await expect(f.service.openSession('pending')).resolves.toMatchObject({
      isOpen: true, messages: retained.messages, queuedPrompts: retained.queuedPrompts,
    })
    expect((await f.persisted()).sessions.pending.managedOpen).toBe(true)
    await expect(f.service.activateSession('pending')).resolves.toMatchObject({
      isOpen: true,
      queuedPrompts: [],
    })
    expect(f.terminal.reopen).toHaveBeenCalledOnce()
    expect(f.terminal.send).toHaveBeenCalledExactlyOnceWith(
      'pending',
      'Persisted native work',
      false,
    )
    expect(f.client.resumeSession).not.toHaveBeenCalled()
  })

  it('does not auto-create an absent queued owner but explicitly reopens it', async () => {
    const f = await fixture()
    await f.store.enqueuePrompt('pending', prompt('Wait for a positive owner'))
    f.ownership.aggregateError = undefined
    f.terminal.capture.mockResolvedValue(emptyComposer)
    await f.service.start()
    await f.service.refreshDiscovery()
    await f.drainNow()

    expect(f.terminal.create).not.toHaveBeenCalled()
    expect(f.terminal.send).not.toHaveBeenCalled()
    expect(f.store.get('pending')).toMatchObject({ isOpen: true, queuedCount: 1, interruption: expect.any(Object) })
    await expect(f.service.openSession('pending')).resolves.toMatchObject({
      isOpen: true, queuedPrompts: [prompt('Wait for a positive owner')],
    })
    expect(f.store.shouldRecoverTerminalSession('pending')).toBe(true)
    expect(f.service['startupTerminalQueues'].has('pending')).toBe(true)
    await expect(f.service.activateSession('pending')).resolves.toMatchObject({
      isOpen: true,
      queuedPrompts: [],
    })
    expect(f.terminal.reopen).toHaveBeenCalledOnce()
    expect(f.terminal.send).toHaveBeenCalledExactlyOnceWith(
      'pending',
      'Wait for a positive owner',
      false,
    )
  })

  it('names the queued message in the handoff its Send now edit leaves', async () => {
    const f = await fixture()
    f.ownership.aggregateError = undefined
    f.ownership.owners.add('pending')
    f.terminal.capture.mockResolvedValue(emptyComposer)
    await f.service.start()
    await f.service.refreshDiscovery()
    await f.store.update('pending', (session) => { session.status = 'running' })
    await f.store.enqueuePrompt('pending', prompt('edited'))
    await f.store.update('pending', (session) => { session.status = 'idle' })

    await f.service.dispatchQueuedPrompt('pending', 'edited', 'Synthetic edited request')

    expect(f.terminal.send).toHaveBeenCalledExactlyOnceWith('pending', 'Synthetic edited request', false)
    expect(f.store['state'].sessions.pending!.terminalHandoff).toMatchObject({
      content: 'Synthetic edited request', messageId: 'edited',
    })
  })

  it('does not let the new queue pump bypass a still-deferred per-session probe', async () => {
    const f = await fixture()
    await f.store.enqueuePrompt('pending', prompt('Deliver after recovery settles'))
    await f.service.start()
    f.ownership.aggregateError = undefined
    f.ownership.owners.add('pending')
    f.ownership.probeErrors.set('pending', new Error('Ownership unreadable'))
    f.terminal.capture.mockResolvedValue(emptyComposer)
    await f.service.refreshDiscovery()
    f.ownership.probeErrors.clear()
    const probed = f.terminal.has.mock.calls.length

    await f.drainNow()
    expect(f.terminal.has).toHaveBeenCalledTimes(probed)
    expect(f.terminal.send).not.toHaveBeenCalled()
    expect(f.store.get('pending')?.queuedCount).toBe(1)
    expect(f.service['startupTerminalQueues'].has('pending')).toBe(true)

    await f.service.refreshDiscovery()
    await f.drainNow()
    expect(f.terminal.send).toHaveBeenCalledExactlyOnceWith('pending', 'Deliver after recovery settles', false)
    expect(f.store.get('pending')?.queuedCount).toBe(0)
    await f.service.refreshDiscovery()
    await f.drainNow()
    expect(f.terminal.send).toHaveBeenCalledOnce()
    expect(f.terminal.create).not.toHaveBeenCalled()
  })

  it('continues a healthy startup FIFO while the other queued identity remains deferred', async () => {
    const f = await fixture(['pending', 'healthy'])
    await f.store.enqueuePrompt('pending', prompt('Wait for ownership'))
    await f.store.enqueuePrompt('healthy', prompt('Healthy queued work'))
    await f.service.start()
    f.ownership.aggregateError = undefined
    f.ownership.owners.add('healthy')
    f.ownership.probeErrors.set('pending', new Error('Ownership unreadable'))
    f.terminal.capture.mockResolvedValue(emptyComposer)
    await f.service.refreshDiscovery()
    await f.drainNow('healthy')

    expect(f.terminal.send).toHaveBeenCalledExactlyOnceWith('healthy', 'Healthy queued work', false)
    expect(f.store.get('pending')).toMatchObject({ isOpen: true, queuedCount: 1 })
    expect(f.store.shouldRecoverTerminalSession('pending')).toBe(true)
    await expect(f.service.activateSession('healthy')).resolves.toMatchObject({ isOpen: true })
    await expect(f.service.activateSession('pending')).rejects.toMatchObject({ statusCode: 409 })
    expect(f.client.resumeSession).not.toHaveBeenCalled()
  })

  it('joins late ownership recovery to the parent Clear admission and transcript boundary', async () => {
    const f = await fixture()
    await f.store.enqueuePrompt('pending', prompt('Retain through failed Clear'))
    await f.service.start()
    f.ownership.aggregateError = undefined
    const probe = f.holdProbe()
    const refreshing = f.service.refreshDiscovery()
    await probe.entered
    expect.soft(f.service['admissions'].protectsTranscript('pending')).toBe(true)
    const clearing = f.service.clearConversation('pending')
    const refused = expect(clearing).rejects.toMatchObject({ statusCode: 409 })
    expect(f.service['admissions'].canEnter('pending')).toBe(false)
    probe.fail(new Error('Ownership still unreadable'))
    await Promise.all([refreshing, refused])

    expect(f.service['admissions'].canEnter('pending')).toBe(true)
    expect(f.service['admissions'].protectsTranscript('pending')).toBe(false)
    expect(f.store.get('pending')).toMatchObject({ isOpen: true, queuedCount: 1 })
    expect(f.store.shouldRecoverTerminalSession('pending')).toBe(true)
    expect(f.terminal.create).not.toHaveBeenCalled()
    expect(f.terminal.send).not.toHaveBeenCalled()
    f.ownership.owners.add('pending')
    f.terminal.capture.mockResolvedValue(emptyComposer)
    await f.service.refreshDiscovery()
    await f.drainNow()
    expect(f.terminal.send).toHaveBeenCalledExactlyOnceWith('pending', 'Retain through failed Clear', false)
  })

  it('does not turn dropped uncertain startup demand into permission to create a missing owner', async () => {
    const f = await fixture()
    await f.store.enqueuePrompt('pending', prompt('Held behind uncertain recovery'))
    await f.service.start()
    await f.store.update('pending', (session) => {
      session.failedPrompt = { content: 'An uncertain attempt', failedAt: timestamp, uncertain: true }
    })
    await f.drainNow()
    expect(f.service['startupTerminalQueues'].has('pending')).toBe(false)
    f.ownership.aggregateError = undefined
    await f.service.refreshDiscovery()
    await f.drainNow()
    expect(f.terminal.create).not.toHaveBeenCalled()
    expect(f.terminal.send).not.toHaveBeenCalled()
    expect(f.store.get('pending')).toMatchObject({
      isOpen: true, queuedCount: 1,
      failedPrompt: { content: 'An uncertain attempt', uncertain: true },
    })
    expect(f.store.shouldRecoverTerminalSession('pending')).toBe(true)
  })

  it.each(['stop', 'delete'] as const)(
    'retains lifecycle safety for %s during deferred recovery with native queue demand',
    async (operation) => {
      const f = await fixture()
      await f.store.enqueuePrompt('pending', prompt('Do not cross teardown'))
      await f.service.start()
      f.ownership.aggregateError = undefined
      const probe = f.holdProbe()
      const refreshing = f.service.refreshDiscovery()
      await probe.entered
      const changing = operation === 'stop'
        ? f.service.stop()
        : f.service.deleteSession('pending')
      probe.fail(new Error('Ownership unreadable'))
      await Promise.all([refreshing, changing])
      expect(f.terminal.create).not.toHaveBeenCalled()
      expect(f.terminal.send).not.toHaveBeenCalled()
      expect(f.client.resumeSession).not.toHaveBeenCalled()
      if (operation === 'delete') {
        await f.service.refreshDiscovery()
        expect(f.store.get('pending')).toBeUndefined()
        expect(f.service['startupTerminalQueues'].has('pending')).toBe(false)
      } else {
        const stored = (await f.persisted()).sessions.pending
        expect(stored.managedOpen).toBe(true)
        expect(stored.queuedPrompts).toEqual([prompt('Do not cross teardown')])
      }
    },
  )

  it('restores accepted recovery ownership before deferred startup queue cleanup can drop its intent', async () => {
    const f = await fixture()
    const accepted = 'Already delivered before restart'
    const token = `resend:${randomUUID()}`
    const failed = { content: accepted, failedAt: timestamp, uncertain: true }
    await f.store.enqueuePrompt('pending', prompt('FIFO behind accepted recovery'))
    await f.store.update('pending', (session) => { session.failedPrompt = failed })
    await f.store.claimFailedPrompt('pending', failed, accepted, token)
    await f.store.acceptRecoveryResend('pending', token)
    const entered = gate(undefined)
    const acknowledgement = gate(undefined)
    const clear = f.store.clearFailedPrompt.bind(f.store)
    vi.spyOn(f.store, 'clearFailedPrompt').mockImplementationOnce(async (...args) => {
      entered.finish(undefined)
      await acknowledgement.pending
      return clear(...args)
    })
    f.terminal.capture.mockResolvedValue(emptyComposer)
    await f.service.start()
    await entered.pending
    expect(f.service.getSession('pending')?.failedPrompt).toBeUndefined()
    expect(f.service['startupTerminalQueues'].has('pending')).toBe(true)
    await f.drainNow()
    expect(f.service['startupTerminalQueues'].has('pending')).toBe(true)
    expect(f.store.recoveryResend('pending')?.accepted).toBe(true)
    expect(f.terminal.send).not.toHaveBeenCalled()

    acknowledgement.finish(undefined)
    await vi.waitFor(() => { expect(f.store.get('pending')?.failedPrompt).toBeUndefined() })
    expect(f.service['startupTerminalQueues'].has('pending')).toBe(true)
    expect(f.terminal.send).not.toHaveBeenCalled()
    f.ownership.aggregateError = undefined
    f.ownership.owners.add('pending')
    await f.service.refreshDiscovery()
    await f.drainNow()
    expect(f.terminal.send).toHaveBeenCalledExactlyOnceWith('pending', 'FIFO behind accepted recovery', false)
    expect(f.terminal.create).not.toHaveBeenCalled()
  })
})

describe('Deferred terminal ownership recovery', () => {
  it.each([false, true])('retries an indeterminate per-session probe after aggregate discovery recovers (queued: %s)', async (queued) => {
    const f = await fixture()
    if (queued) await f.store.enqueuePrompt('pending', prompt('Retain the queue'))
    await f.service.start()
    const retained = f.store.get('pending')!
    f.ownership.aggregateError = undefined
    f.ownership.probeErrors.set('pending', new Error('Transient socket/proc probe failure'))

    await f.service.refreshDiscovery()

    expect.soft(f.store.get('pending')).toMatchObject({
      isOpen: true, status: 'error', interruption: { previousStatus: retained.status }, messages: retained.messages,
      queuedPrompts: retained.queuedPrompts, runtime: retained.runtime,
    })
    expect.soft(f.store.shouldRecoverTerminalSession('pending')).toBe(true)
    expect.soft((await f.persisted()).sessions.pending.managedOpen).toBe(true)
    expect(f.terminal.create).not.toHaveBeenCalled()
    expect(f.terminal.send).not.toHaveBeenCalled()
    expect(f.client.resumeSession).not.toHaveBeenCalled()
    expect(f.events).toContainEqual({
      type: 'error', sessionId: 'pending',
      message: 'Terminal ownership probe deferred: Transient socket/proc probe failure',
    })
    await expect(f.service.openSession('pending')).resolves.toMatchObject({
      isOpen: true, messages: retained.messages, queuedPrompts: retained.queuedPrompts,
    })
    await expect(f.service.activateSession('pending')).rejects.toThrow(/discovery/)
    await expect(f.service.listCommands('pending')).rejects.toThrow(/discovery/)
    await expect(f.service.sendMessage('pending', 'Do not assume absence')).rejects.toThrow(/discovery/)
    expect(f.client.createSession).not.toHaveBeenCalled()
    expect(f.store.shouldRecoverTerminalSession('pending')).toBe(true)

    f.ownership.probeErrors.clear()
    await expect(f.service.listCommands('pending')).rejects.toThrow(/discovery/)
    expect(f.client.resumeSession).not.toHaveBeenCalled()
    await f.service.refreshDiscovery()
    if (queued) {
      expect(f.terminal.create).not.toHaveBeenCalled()
      expect(f.store.get('pending')?.isOpen).toBe(true)
      expect(f.store.shouldRecoverTerminalSession('pending')).toBe(true)
      f.ownership.owners.add('pending')
      await f.service.refreshDiscovery()
    } else {
      expect(f.terminal.create).toHaveBeenCalledExactlyOnceWith(
        'pending', f.directory, 'pending', false, retained.runtime,
      )
    }
    await expect(f.service.activateSession('pending')).resolves.toMatchObject({ isOpen: true })
    await f.service.refreshDiscovery()
    expect(f.terminal.create).toHaveBeenCalledTimes(queued ? 0 : 1)
    expect(f.client.resumeSession).not.toHaveBeenCalled()
  })

  it('keeps deferred ownership eligible in the real persisted state across restart', async () => {
    const f = await fixture()
    await f.store.enqueuePrompt('pending', prompt('Durable pending work'))
    await f.service.start()
    f.ownership.aggregateError = undefined
    f.ownership.probeErrors.set('pending', new Error('Socket unreadable'))
    await f.service.refreshDiscovery()
    await f.service.stop()

    const restartedStore = new SessionStore(f.stateDirectory)
    await restartedStore.initialize()
    expect(restartedStore.shouldRecoverTerminalSession('pending')).toBe(true)
    expect(restartedStore.get('pending')).toMatchObject({
      isOpen: true, messages: [expect.objectContaining({ content: 'Retain pending' })],
      queuedPrompts: [prompt('Durable pending work')],
    })
    f.ownership.probeErrors.clear()
    const restarted = new AgentService(
      restartedStore, f.client, f.active, f.stopper,
      async () => [], async () => undefined,
      f.terminal, async () => undefined, async () => undefined,
    )
    fixtures.find((entry) => entry.service === f.service)!.service = restarted
    await restarted.start()
    expect(f.terminal.create).not.toHaveBeenCalled()
    expect(restartedStore.shouldRecoverTerminalSession('pending')).toBe(true)
    await expect(restarted.activateSession('pending')).resolves.toMatchObject({
      isOpen: true,
      queuedPrompts: [],
    })
    expect(f.terminal.reopen).toHaveBeenCalledOnce()
    expect(f.terminal.send).toHaveBeenCalledExactlyOnceWith(
      'pending',
      'Durable pending work',
      false,
    )
    await restarted.refreshDiscovery()
    await expect(restarted.activateSession('pending')).resolves.toMatchObject({ isOpen: true })
    expect(f.terminal.reopen).toHaveBeenCalledOnce()
  })

  it('recovers and admits healthy sessions while a different ownership probe remains unreadable', async () => {
    const f = await fixture(['pending', 'healthy'])
    await f.service.start()
    f.ownership.aggregateError = undefined
    f.ownership.probeErrors.set('pending', new Error('Socket unreadable'))
    await f.service.refreshDiscovery()

    expect(f.terminal.create).toHaveBeenCalledExactlyOnceWith(
      'healthy', f.directory, 'healthy', false, f.store.get('healthy')!.runtime,
    )
    expect(f.store.shouldRecoverTerminalSession('pending')).toBe(true)
    await expect(f.service.activateSession('healthy')).resolves.toMatchObject({ isOpen: true })
    await expect(f.service.sendMessage('healthy', 'Use the healthy owner')).resolves.toMatchObject({
      isOpen: true,
    })
    expect(f.terminal.send).toHaveBeenCalledOnce()
    await expect(f.service.activateSession('pending')).rejects.toThrow(/discovery/)
    await expect(f.service.listCommands('pending')).rejects.toThrow(/discovery/)
    await expect(f.service.sendMessage('pending', 'Do not attach')).rejects.toThrow(/discovery/)
    const retained: SessionDetail = f.store.get('pending')!
    await expect(f.service.openSession('pending')).resolves.toEqual(retained)
    expect(f.client.resumeSession).not.toHaveBeenCalled()
  })

  it('admits a healthy recovered owner while another probe is still in flight', async () => {
    const f = await fixture(['pending', 'healthy'])
    await f.service.start()
    f.ownership.aggregateError = undefined
    const probe = f.holdProbe()
    let finished = false
    const refreshing = f.service.refreshDiscovery().then(() => { finished = true })
    await probe.entered

    expect(f.store.get('pending')?.isOpen).toBe(true)
    await vi.waitFor(async () => {
      await expect(f.service.activateSession('healthy')).resolves.toMatchObject({ isOpen: true })
    })
    expect(finished).toBe(false)
    await expect(f.service.sendMessage('healthy', 'Use the confirmed owner')).resolves.toMatchObject({
      isOpen: true,
    })
    expect(f.terminal.send).toHaveBeenCalledOnce()
    expect(f.terminal.create).toHaveBeenCalledExactlyOnceWith(
      'healthy', f.directory, 'healthy', false, f.store.get('healthy')!.runtime,
    )
    probe.fail(new Error('Probe timed out'))
    await refreshing
    expect(f.store.shouldRecoverTerminalSession('pending')).toBe(true)
  })

  it('continues independent persisted SDK startup without attaching the deferred terminal', async () => {
    const f = await fixture()
    await f.store.enqueuePrompt('pending', prompt('Terminal work'))
    await f.store.create({
      ...f.store.get('pending')!, id: 'sdk',
      queuedPrompts: [prompt('SDK work')], queuedCount: 1,
    }, { backend: 'sdk', managedOpen: true })
    const sdk = sdkSession('sdk')
    vi.mocked(f.client.resumeSession).mockImplementation(async (id) => {
      expect(id).toBe('sdk')
      return sdk
    })
    await f.service.start()
    f.ownership.aggregateError = undefined
    f.ownership.probeErrors.set('pending', new Error('Socket unreadable'))

    await f.service.refreshDiscovery()
    await vi.waitFor(() => { expect(sdk.send).toHaveBeenCalledOnce() })
    expect(f.client.resumeSession).toHaveBeenCalledExactlyOnceWith('sdk', expect.any(Object))
    expect(f.store.get('pending')?.queuedPrompts).toEqual([prompt('Terminal work')])
    expect(f.terminal.send).not.toHaveBeenCalled()
    await f.service.refreshDiscovery()
    expect(sdk.send).toHaveBeenCalledOnce()
  })

  it.each([true, false])(
    'adopts a retained native owner without a duplicate launch (listed: %s)',
    async (listed) => {
      const f = await fixture()
      await f.service.start()
      f.ownership.aggregateError = undefined
      f.ownership.owners.add('pending')
      f.ownership.probeErrors.set('pending', new Error('Unreadable process owner'))
      if (!listed) f.active.mockResolvedValue([])
      await f.service.refreshDiscovery()
      await f.service.refreshTranscripts()

      expect(f.terminal.create).not.toHaveBeenCalled()
      await expect(f.service.activateSession('pending')).rejects.toThrow(/discovery/)
      expect(f.store.get('pending')).toMatchObject({ isOpen: true, status: listed ? 'idle' : 'error' })
      f.ownership.probeErrors.clear()
      await f.service.refreshDiscovery()
      await expect(f.service.activateSession('pending')).resolves.toMatchObject({ isOpen: true })
      expect(f.terminal.create).not.toHaveBeenCalled()
      expect(f.client.resumeSession).not.toHaveBeenCalled()
    },
  )

  it('does not relaunch a settled owner that exits while a different recovery remains pending', async () => {
    const f = await fixture(['pending', 'healthy'])
    await f.service.start()
    f.ownership.aggregateError = undefined
    f.ownership.probeErrors.set('pending', new Error('Socket unreadable'))
    await f.service.refreshDiscovery()
    expect(f.terminal.create).toHaveBeenCalledOnce()

    f.ownership.owners.delete('healthy')
    await f.service.refreshDiscovery()
    expect(f.terminal.create).toHaveBeenCalledOnce()
    expect(f.store.get('healthy')).toMatchObject({ isOpen: true, interruption: expect.any(Object) })
    expect(f.store.get('pending')?.isOpen).toBe(true)
    f.ownership.probeErrors.clear()
    await f.service.refreshDiscovery()
    expect(f.terminal.create.mock.calls.map(([id]) => id)).toEqual(['healthy', 'pending'])
  })

  it('keeps the unconfirmed transcript and runtime view until its own probe succeeds', async () => {
    const f = await fixture()
    await f.store.update('pending', (session) => {
      session.runtime!.updateAvailable = 'Retained update notice'
    })
    await f.service.start()
    const retained = f.store.get('pending')!
    f.ownership.aggregateError = undefined
    f.ownership.owners.add('pending')
    f.ownership.probeErrors.set('pending', new Error('Socket unreadable'))
    f.eventVersion.mockResolvedValue('changed-events')
    f.readEvents.mockResolvedValue([{
      id: 'new-message', parentId: null, timestamp,
      type: 'user.message', data: { content: 'Confirmed transcript' },
    }])

    await f.service.refreshDiscovery()
    await f.service.refreshTranscripts()
    f.active.mockResolvedValue([])
    await f.service.refreshDiscovery()
    expect(f.readEvents).not.toHaveBeenCalled()
    expect(f.store.get('pending')).toMatchObject({
      messages: retained.messages, runtime: retained.runtime,
      isOpen: true, status: 'error', interruption: { previousStatus: retained.status },
    })

    f.ownership.probeErrors.clear()
    await f.service.refreshDiscovery()
    expect(f.store.get('pending')?.messages).toEqual([
      expect.objectContaining({ content: 'Confirmed transcript' }),
    ])
    expect(f.terminal.create).not.toHaveBeenCalled()
  })

  it('reconciles only the newly confirmed startup dispatches on each retry', async () => {
    const f = await fixture(['pending', 'healthy'])
    await f.store.markTerminalPromptDispatched('pending', timestamp)
    await f.store.markTerminalPromptDispatched('healthy', timestamp)
    await f.service.start()
    f.ownership.aggregateError = undefined
    f.ownership.probeErrors.set('pending', new Error('Socket unreadable'))

    await f.service.refreshDiscovery()
    expect(f.store.queueDispatchAt('pending')).toBe(timestamp)
    expect(f.store.get('pending')).toMatchObject({
      isOpen: true, status: 'error', interruption: { previousStatus: 'running' },
    })
    expect(f.store.queueDispatchAt('healthy')).toBeUndefined()

    const laterDispatch = '2026-09-06T01:00:00.000Z'
    await f.store.markTerminalPromptDispatched('healthy', laterDispatch)
    await f.service.refreshDiscovery()
    expect(f.store.queueDispatchAt('healthy')).toBe(laterDispatch)
    expect(f.store.queueDispatchAt('pending')).toBe(timestamp)

    f.ownership.probeErrors.clear()
    await f.service.refreshDiscovery()
    expect(f.store.queueDispatchAt('pending')).toBeUndefined()
    expect(f.store.queueDispatchAt('healthy')).toBe(laterDispatch)
    expect(f.terminal.create.mock.calls.map(([id]) => id)).toEqual(['healthy', 'pending'])
  })

  it.each(['stop', 'delete'] as const)(
    'orders %s behind a failed pending probe without launching a runtime',
    async (operation) => {
      const f = await fixture()
      await f.service.start()
      f.ownership.aggregateError = undefined
      const probe = f.holdProbe()
      const refreshing = f.service.refreshDiscovery()
      await probe.entered
      const changing = operation === 'stop'
        ? f.service.stop()
        : f.service.deleteSession('pending')
      const changed = expect(changing).resolves.toBeUndefined()
      expect(f.stopper).not.toHaveBeenCalled()
      probe.fail(new Error('Probe became unreadable'))
      await Promise.all([refreshing, changed])
      expect(f.terminal.create).not.toHaveBeenCalled()
      expect(f.client.resumeSession).not.toHaveBeenCalled()
      if (operation === 'delete') {
        expect(f.store.get('pending')).toBeUndefined()
        await f.service.refreshDiscovery()
        expect(f.terminal.create).not.toHaveBeenCalled()
      } else {
        expect((await f.persisted()).sessions.pending.managedOpen).toBe(true)
      }
    },
  )

  it('preserves strict deletion refusal while an unresolved owner cannot be stopped', async () => {
    const f = await fixture()
    await f.service.start()
    f.ownership.aggregateError = undefined
    const failure = new Error('Destructive ownership check unreadable')
    f.ownership.probeErrors.set('pending', failure)
    await f.service.refreshDiscovery()
    const retained = f.store.get('pending')

    await expect(f.service.deleteSession('pending')).rejects.toBe(failure)
    expect(f.store.get('pending')).toEqual(retained)
    expect(f.store.shouldRecoverTerminalSession('pending')).toBe(true)
    expect(f.terminal.create).not.toHaveBeenCalled()
    f.ownership.probeErrors.clear()
    await f.service.refreshDiscovery()
    expect(f.terminal.create).toHaveBeenCalledOnce()
  })

  it('uses committed configuration changes made while a recovery probe is pending', async () => {
    const f = await fixture()
    await f.service.start()
    f.ownership.aggregateError = undefined
    const probe = f.holdProbe()
    const refreshing = f.service.refreshDiscovery()
    await probe.entered
    const latest = await f.store.update('pending', (session) => {
      session.cwd = path.join(f.directory, 'changed')
      session.title = 'Changed while probing'
      session.runtime = {
        allowAllPermissions: true, model: 'changed-model',
        reasoningEffort: 'low', contextTier: 'default', mode: 'plan',
      }
    })
    probe.finish(false)
    await refreshing

    expect(f.terminal.create).toHaveBeenCalledExactlyOnceWith(
      'pending', latest.cwd, latest.title, true, latest.runtime,
    )
  })

  it.each(['closed', 'deleted'] as const)(
    'rechecks %s eligibility after a pending ownership probe',
    async (change) => {
      const f = await fixture()
      await f.service.start()
      f.ownership.aggregateError = undefined
      const probe = f.holdProbe()
      const refreshing = f.service.refreshDiscovery()
      await probe.entered
      if (change === 'closed') await f.store.setOpen('pending', false, true)
      else await f.store.remove('pending')
      probe.finish(false)
      await refreshing
      await f.service.refreshDiscovery()

      expect(f.terminal.create).not.toHaveBeenCalled()
      expect(f.store.shouldRecoverTerminalSession('pending')).toBe(false)
    },
  )

  it('reports a genuine launch failure and retains that candidate for explicit recovery', async () => {
    const f = await fixture(['pending', 'healthy'])
    await f.service.start()
    f.ownership.aggregateError = undefined
    const create = f.terminal.create.getMockImplementation()!
    f.terminal.create.mockImplementation(async (...args) => {
      if (args[0] === 'pending') throw new Error('Launch refused')
      return create(...args)
    })
    await f.service.refreshDiscovery()

    expect(f.store.get('pending')).toMatchObject({
      isOpen: true, status: 'error',
      interruption: { previousStatus: 'idle', cause: 'relaunch-failed', message: 'Launch refused' },
    })
    expect((await f.persisted()).sessions.pending.managedOpen).toBe(true)
    expect(f.events).toContainEqual({
      type: 'error', sessionId: 'pending', message: 'Unable to recover terminal session: Launch refused',
    })
    await expect(f.service.activateSession('healthy')).resolves.toMatchObject({ isOpen: true })
    await f.service.refreshDiscovery()
    expect(f.terminal.create.mock.calls.filter(([id]) => id === 'pending')).toHaveLength(1)
  })

  it('does not swallow real discovery persistence refusal before probing ownership', async () => {
    const f = await fixture()
    f.ownership.aggregateError = undefined
    await f.blockWrites()
    await expect(f.service.start()).rejects.toMatchObject({ code: 'EISDIR' })
    expect(f.terminal.has).not.toHaveBeenCalled()
    expect(f.terminal.create).not.toHaveBeenCalled()
    expect(f.store.shouldRecoverTerminalSession('pending')).toBe(true)
    expect(f.events.filter((event) => event.type === 'error')).toEqual([])
    await f.unblockWrites()
    await f.service.refreshDiscovery()
    expect(f.terminal.create).toHaveBeenCalledOnce()
  })

  it('proves persistence before recovering a terminal whose discovery was deferred at startup', async () => {
    const f = await fixture()
    await expect(f.service.start()).resolves.toBeUndefined()
    expect(f.terminal.create).not.toHaveBeenCalled()
    f.ownership.aggregateError = undefined
    await f.blockWrites()
    const seen = f.events.length

    await f.service.refreshDiscovery()
    expect(f.terminal.has).not.toHaveBeenCalled()
    expect(f.terminal.create).not.toHaveBeenCalled()
    expect(f.store.shouldRecoverTerminalSession('pending')).toBe(true)
    expect(f.events.slice(seen)).toContainEqual({
      type: 'error', sessionId: '', message: expect.stringContaining('EISDIR'),
    })

    await f.unblockWrites()
    await f.service.refreshDiscovery()
    expect(f.terminal.create).toHaveBeenCalledOnce()
    await expect(f.service.activateSession('pending')).resolves.toMatchObject({ isOpen: true })
  })

  it('runs an unchanged periodic discovery cycle without copying histories or writing state', async () => {
    const f = await fixture([])
    f.ownership.aggregateError = undefined
    const history = Array.from({ length: 50 }, (_unused, index) => ({
      id: `message-${index}`, role: 'user' as const, content: `Retained history ${index}`,
      createdAt: timestamp,
    }))
    const ids = Array.from({ length: 128 }, (_unused, index) => `listed-${index}`)
    for (const id of ids) {
      await f.store.create({
        id, cwd: f.directory, title: id, updatedAt: timestamp,
        status: 'idle', isOpen: false, messages: history,
      }, { backend: 'sdk' })
    }
    // A live terminal too, so the per-terminal title lookup runs every cycle.
    await f.store.create({
      id: 'live-terminal', cwd: f.directory, title: 'live-terminal', updatedAt: timestamp,
      status: 'idle', isOpen: true, messages: history,
    }, { backend: 'terminal', managedOpen: true })
    f.ownership.owners.add('live-terminal')
    const rename = vi.fn(async () => {})
    Object.assign(f.terminal, { rename })
    vi.mocked(f.client.listSessions).mockResolvedValue(ids.map((id) => ({
      sessionId: id,
      summary: id,
      startTime: new Date(timestamp),
      modifiedTime: new Date(timestamp),
      isRemote: false,
      context: { cwd: f.directory, workingDirectory: f.directory },
    })) as unknown as Awaited<ReturnType<CopilotClientLike['listSessions']>>)
    await f.service.start()
    await f.service.refreshDiscovery()
    const statePath = path.join(f.stateDirectory, 'state.json')
    const before = await readFile(statePath, 'utf8')
    const revisions = Object.fromEntries(ids.map((id) => [id, f.store.get(id)!.revision]))
    const list = vi.spyOn(f.store, 'list')
    const get = vi.spyOn(f.store, 'get')
    const recoverable = vi.spyOn(f.store, 'terminalRecoverySessions')

    for (let cycle = 0; cycle < 3; cycle += 1) await f.service.refreshDiscovery()

    expect(f.client.listSessions).toHaveBeenCalled()
    expect(rename).toHaveBeenCalledWith('live-terminal', 'live-terminal')
    expect(list).not.toHaveBeenCalled()
    expect(get).not.toHaveBeenCalled()
    expect(recoverable).not.toHaveBeenCalled()
    expect(await readFile(statePath, 'utf8')).toBe(before)
    list.mockRestore()
    get.mockRestore()
    expect(Object.fromEntries(ids.map((id) => [id, f.store.get(id)!.revision]))).toEqual(revisions)
  })

  it('does not reclassify a refused post-launch state write as a launch failure', async () => {
    const f = await fixture()
    f.ownership.aggregateError = undefined
    const create = f.terminal.create.getMockImplementation()!
    f.terminal.create.mockImplementationOnce(async (...args) => {
      const owner = await create(...args)
      await f.blockWrites()
      return owner
    })
    await expect(f.service.start()).rejects.toMatchObject({ code: 'EISDIR' })
    expect(f.store.shouldRecoverTerminalSession('pending')).toBe(true)
    expect((await f.persisted()).sessions.pending.managedOpen).toBe(true)
    expect(f.events.filter((event) => event.type === 'error')).toEqual([])
    await f.unblockWrites()
    await f.service.refreshDiscovery()

    await expect(f.service.activateSession('pending')).resolves.toMatchObject({ isOpen: true })
    expect(f.terminal.create).toHaveBeenCalledOnce()
    expect(f.client.resumeSession).not.toHaveBeenCalled()
  })

  it('surfaces persistence refusal before attempting recovery without a durable interruption', async () => {
    const f = await fixture()
    f.ownership.aggregateError = undefined
    await f.blockWrites()
    await expect(f.service.start()).rejects.toMatchObject({ code: 'EISDIR' })
    expect(f.terminal.create).not.toHaveBeenCalled()
    expect((await f.persisted()).sessions.pending.managedOpen).toBe(true)
    await f.unblockWrites()
    await f.store.readAfterWrites('pending')
  })

  it('reports a genuine launch failure when its cause cannot be recorded over a durable interruption', async () => {
    const f = await fixture()
    f.ownership.aggregateError = undefined
    f.terminal.create.mockImplementationOnce(async () => {
      await f.blockWrites()
      throw new Error('Launch refused')
    })
    await expect(f.service.start()).resolves.toBeUndefined()
    expect(f.events).toContainEqual({
      type: 'error', sessionId: 'pending', message: 'Unable to recover terminal session: Launch refused',
    })
    expect((await f.persisted()).sessions.pending.managedOpen).toBe(true)
    // Discovery's durable interruption stands; only the more specific cause was lost.
    expect((await f.persisted()).sessions.pending.interruption)
      .toMatchObject({ previousStatus: 'idle', cause: 'terminal-stopped' })
    await f.unblockWrites()
    await f.store.readAfterWrites('pending')
  })

  it('rejects invalid stored state instead of treating it as an ownership problem', async () => {
    const f = await fixture()
    await writeFile(path.join(f.stateDirectory, 'state.json'), '{"version":2,"sessions":{}}')
    await expect(f.service.start()).rejects.toThrow('Unsupported Agentic Remote state format')
    expect(f.client.start).not.toHaveBeenCalled()
    expect(f.active).not.toHaveBeenCalled()
  })

  it.each(['start', 'listSessions'] as const)(
    'does not swallow SDK %s errors during startup',
    async (method) => {
      const f = await fixture()
      f.ownership.aggregateError = undefined
      const failure = new Error('SDK socket unavailable')
      vi.mocked(f.client[method]).mockRejectedValue(failure)
      await expect(f.service.start()).rejects.toBe(failure)
      expect(f.terminal.has).not.toHaveBeenCalled()
      expect(f.terminal.create).not.toHaveBeenCalled()
      expect((await f.persisted()).sessions.pending.managedOpen).toBe(true)
    },
  )
})

describe('External terminal recovery intent', () => {
  async function restart(f: Awaited<ReturnType<typeof fixture>>) {
    await f.service.stop()
    const store = new SessionStore(f.stateDirectory)
    await store.initialize()
    const service = new AgentService(
      store, f.client, f.active, f.stopper,
      async () => [], async () => undefined,
      f.terminal, async () => undefined, async () => undefined,
    )
    fixtures.find((entry) => entry.service === f.service)!.service = service
    await service.start()
    return { store, service }
  }

  it('does not relaunch finished external runs after a restart', async () => {
    const f = await fixture([])
    f.ownership.aggregateError = undefined
    const runs = Array.from({ length: 10 }, (_, index) => `external-run-${index}`)
    for (const id of runs) f.ownership.owners.add(id)

    await f.service.start()
    for (const id of runs) {
      expect(f.store.get(id)).toMatchObject({ isOpen: true, executionMode: 'tmux' })
      expect(f.store.shouldRecoverTerminalSession(id)).toBe(false)
    }

    f.ownership.owners.clear()
    await f.service.refreshDiscovery()
    for (const id of runs) {
      expect(f.store.get(id)?.isOpen).toBe(false)
      expect((await f.persisted()).sessions[id].managedOpen).not.toBe(true)
    }

    const restarted = await restart(f)
    expect(f.terminal.create).not.toHaveBeenCalled()
    expect(restarted.store.terminalRecoverySessions()).toEqual([])
    for (const id of runs) {
      expect(restarted.store.get(id)).toMatchObject({ isOpen: false, executionMode: 'tmux' })
    }
  })

  it('keeps managed recovery for app-owned and app-driven terminals only', async () => {
    const f = await fixture(['managed'])
    f.ownership.aggregateError = undefined
    for (const id of ['managed', 'driven', 'observed']) f.ownership.owners.add(id)

    await f.service.start()
    expect(f.terminal.create).not.toHaveBeenCalled()
    expect(f.store.shouldRecoverTerminalSession('managed')).toBe(true)
    expect(f.store.shouldRecoverTerminalSession('driven')).toBe(false)
    await expect(f.service.sendMessage('driven', 'Continue from the app')).resolves.toMatchObject({
      isOpen: true,
    })
    expect(f.terminal.send).toHaveBeenCalledOnce()
    expect(f.store.shouldRecoverTerminalSession('driven')).toBe(true)
    expect(f.store.shouldRecoverTerminalSession('observed')).toBe(false)

    f.ownership.owners.clear()
    await f.service.refreshDiscovery()
    await restart(f)
    expect(f.terminal.create.mock.calls.map(([id]) => id).sort()).toEqual(['driven', 'managed'])
  })
})

describe('Session retention safety', () => {
  it('does not archive an expired managed terminal before startup recovery probes its unlisted live owner', async () => {
    const f = await fixture()
    f.ownership.aggregateError = undefined
    await f.store.configureRetention('pending', { pinned: false, idleDays: 7 })
    f.ownership.owners.add('pending')
    f.active.mockResolvedValue([])
    await f.service.start()
    expect(f.service.getSession('pending')).toMatchObject({ isOpen: true })
    expect(f.service.getSession('pending')?.archivedAt).toBeUndefined()
    expect(f.store.isManagedOpen('pending')).toBe(true)
    expect(f.terminal.has).toHaveBeenCalledWith('pending')
    expect(f.terminal.create).not.toHaveBeenCalled()
    await f.service['discoverSessions']()
    expect(f.service.getSession('pending')?.archivedAt).toBeUndefined()
    expect(f.store.isManagedOpen('pending')).toBe(true)
  })

  it('does not archive an expired managed terminal while its owner probe is uncertain', async () => {
    const f = await fixture()
    f.ownership.aggregateError = undefined
    await f.store.configureRetention('pending', { pinned: false, idleDays: 7 })
    f.ownership.probeErrors.set('pending', new Error('Synthetic uncertain owner'))
    await f.service.start()
    await f.service['discoverSessions']()
    expect(f.service.getSession('pending')).toMatchObject({ isOpen: true })
    expect(f.service.getSession('pending')?.archivedAt).toBeUndefined()
    expect(f.store.isManagedOpen('pending')).toBe(true)
    f.ownership.probeErrors.clear()
  })

  it('archives an expired managed terminal only after recovery confirms its owner is absent', async () => {
    const f = await fixture()
    f.ownership.aggregateError = undefined
    await f.store.configureRetention('pending', { pinned: false, idleDays: 7 })
    await f.service.start()
    expect(f.terminal.has).toHaveBeenCalledWith('pending')
    expect(f.terminal.create).not.toHaveBeenCalled()
    expect(f.service.getSession('pending')).toMatchObject({ isOpen: false, archivedAt: expect.any(String) })
    expect(f.store.get('pending')?.messages.map((message) => message.content)).toEqual(['Retain pending'])
  })

  it('re-validates SDK ownership when archival commits after discovery snapshotted owners', async () => {
    const f = await fixture(['pending'], 'sdk')
    f.ownership.aggregateError = undefined
    await f.service.start()
    await f.store.configureRetention('pending', { pinned: false, idleDays: 7 })
    const owner = sdkSession('pending')
    const syncOpen = f.store.syncOpen.bind(f.store)
    vi.spyOn(f.store, 'syncOpen').mockImplementationOnce(async (...args) => {
      f.service['sessions'].set('pending', owner)
      return syncOpen(...args)
    })
    await f.service['discoverSessions']()
    expect(f.service.getSession('pending')).toMatchObject({ isOpen: true })
    expect(f.service.getSession('pending')?.archivedAt).toBeUndefined()
  })

  it('does not archive a session whose admitted send is still attaching its SDK owner', async () => {
    const f = await fixture(['pending'], 'sdk')
    f.ownership.aggregateError = undefined
    f.terminal.send.mockResolvedValue(false)
    await f.service.start()
    await f.store.configureRetention('pending', { pinned: false, idleDays: 7 })
    const owner = sdkSession('pending')
    const started = gate(undefined)
    const loading = gate<CopilotSessionLike>(owner)
    vi.mocked(f.client.resumeSession).mockImplementationOnce(async () => {
      started.finish(undefined)
      return loading.pending
    })
    const send = f.service.sendMessage('pending', 'Keep this send')
    await started.pending
    await f.service['discoverSessions']()
    loading.finish(owner)
    await expect(send).resolves.toMatchObject({ id: 'pending', status: 'running' })
    expect(f.service['sessions'].get('pending')).toBe(owner)
    await vi.waitFor(() => {
      expect(owner.sendAndWait).toHaveBeenCalledWith('Keep this send', expect.any(Number))
      expect(f.service.getSession('pending')?.status).toBe('idle')
    })
    expect(f.service.getSession('pending')).toMatchObject({ isOpen: true })
    expect(f.service.getSession('pending')?.archivedAt).toBeUndefined()
  })

  it.each([
    ['queued send', (f: Awaited<ReturnType<typeof fixture>>) => f.service.sendMessage('pending', 'Lost', true, 'token-1')],
    ['queued command', (f: Awaited<ReturnType<typeof fixture>>) => f.service.executeCommand('pending', '/lost', true, 'token-1')],
    ['immediate command', (f: Awaited<ReturnType<typeof fixture>>) => f.service.executeCommand('pending', '/lost', false, 'token-1')],
  ])('rejects a %s on an interrupted session without consuming its durable recovery token', async (_name, submit) => {
    const f = await fixture(['pending'], 'sdk')
    f.ownership.aggregateError = undefined
    await f.service.start()
    const content = _name.includes('command') ? '/lost' : 'Lost'
    await f.store.update('pending', (session) => {
      session.status = 'error'
      session.failedPrompt = { content, failedAt: 'token-1' }
    })
    await f.store.markInterrupted('pending', 'restart')
    await expect(submit(f)).rejects.toMatchObject({ statusCode: 409 })
    await f.store.flush()
    const persisted = (await f.persisted()).sessions.pending
    expect(persisted.failedPrompt).toEqual({ content, failedAt: 'token-1' })
    expect(persisted.recoveryResend).toBeUndefined()
    expect(persisted.queuedPrompts ?? []).toEqual([])
    expect(f.client.resumeSession).not.toHaveBeenCalled()
  })

  it('refuses the durable claim itself when the session became retained after the precheck', async () => {
    const f = await fixture(['pending'], 'sdk')
    await f.store.update('pending', (session) => {
      session.failedPrompt = { content: 'Lost', failedAt: 'token-1' }
    })
    await f.store.markInterrupted('pending', 'restart')
    await expect(f.store.claimFailedPrompt('pending', { content: 'Lost', failedAt: 'token-1' }, 'Lost', 'resend:x'))
      .rejects.toMatchObject({ statusCode: 409, uncertainDelivery: false })
    expect(f.store.get('pending')?.failedPrompt).toEqual({ content: 'Lost', failedAt: 'token-1' })
  })

  it.each([
    ['restart', (f: Awaited<ReturnType<typeof fixture>>) => f.service.restartSession('pending')],
    ['move to tmux', (f: Awaited<ReturnType<typeof fixture>>) => f.service.moveToTerminal('pending')],
    ['configure runtime', (f: Awaited<ReturnType<typeof fixture>>) => f.service.configureRuntime('pending', { model: 'fixture-model' } as never)],
    ['clear', (f: Awaited<ReturnType<typeof fixture>>) => f.service.clearConversation('pending')],
    ['recover', (f: Awaited<ReturnType<typeof fixture>>) => f.service.recoverConversation('pending', 'manual')],
  ])('refuses to %s an archived session instead of attaching a hidden owner', async (_name, act) => {
    const f = await fixture(['pending'], 'sdk')
    f.ownership.aggregateError = undefined
    await f.service.start()
    await f.store.update('pending', (session) => {
      session.isOpen = false
      session.archivedAt = timestamp
    })
    await expect(act(f)).rejects.toMatchObject({ statusCode: 409, message: expect.stringMatching(/Reopen/) })
    expect(f.client.resumeSession).not.toHaveBeenCalled()
    expect(f.client.createSession).not.toHaveBeenCalled()
    expect(f.terminal.create).not.toHaveBeenCalled()
    expect(f.store.get('pending')).toMatchObject({ isOpen: false, archivedAt: timestamp })
  })

  it('publishes discovery changes only for open or newly archived and interrupted records', async () => {
    const f = await fixture(['pending'], 'sdk')
    f.ownership.aggregateError = undefined
    await f.service.start()
    await f.store.update('pending', (session) => {
      session.retention = { pinned: false, idleDays: 7 }
    })
    vi.mocked(f.client.listSessions).mockResolvedValue([{
      sessionId: 'cli-only', summary: 'CLI history', modifiedTime: new Date(timestamp),
      startTime: new Date(timestamp), isRemote: false, context: { workingDirectory: f.directory },
    }] as never)
    f.events.length = 0
    await f.service.refreshDiscovery()
    expect(f.store.get('cli-only')).toMatchObject({ isOpen: false })
    expect(f.store.get('cli-only')?.archivedAt).toBeUndefined()
    const upserted = f.events.flatMap((event) => event.type === 'session.upserted' ? [event.session.id] : [])
    expect(upserted).not.toContain('cli-only')
    expect(f.store.get('pending')?.archivedAt).toBeDefined()
    expect(upserted).toContain('pending')
  })

  it('refuses to restart an interrupted SDK session until it is reopened', async () => {
    const f = await fixture(['pending'], 'sdk')
    f.ownership.aggregateError = undefined
    await f.service.start()
    await f.store.markInterrupted('pending', 'restart')
    await expect(f.service.restartSession('pending')).rejects.toMatchObject({ statusCode: 409 })
    expect(f.client.resumeSession).not.toHaveBeenCalled()
  })

  it('keeps a pending context brief pending when startup recovery interrupts its session, and sends it once after Reopen', async () => {
    const f = await fixture()
    f.ownership.aggregateError = undefined
    await f.store.update('pending', (session) => {
      Object.assign(session, { recoverySeed: { prompt: 'Context brief', state: 'pending' } })
      session.failedPrompt = { content: 'Context brief', failedAt: timestamp }
    })
    f.terminal.create.mockRejectedValue(new Error('Synthetic unavailable runtime'))
    await f.service.start()
    expect(f.service.getSession('pending')?.interruption).toBeDefined()
    await f.service['discoverSessions']()
    await Promise.all(f.service['recoverySeedDispatches'].values())
    expect(f.store.recoverySeed('pending')).toMatchObject({ state: 'pending', prompt: 'Context brief' })
    expect(f.terminal.send).not.toHaveBeenCalled()
    await f.service.activateSession('pending')
    await vi.waitFor(() => expect(f.store.recoverySeed('pending')).toBeUndefined())
    expect((f.terminal.send.mock.calls as unknown[][]).filter((call) => call[1] === 'Context brief')).toHaveLength(1)
  })

  it.each([
    ['interrupted', (f: Awaited<ReturnType<typeof fixture>>) => f.store.markInterrupted('pending', 'restart')],
    ['archived', (f: Awaited<ReturnType<typeof fixture>>) => f.store.update('pending', (session) => {
      session.isOpen = false
      session.archivedAt = timestamp
    })],
  ])('refuses to rewrite, discard, reorder or dispatch the queue of an %s Copilot session', async (_label, retain) => {
    const f = await fixture(['pending'], 'sdk')
    f.ownership.aggregateError = undefined
    await f.service.start()
    await f.store.update('pending', (session) => {
      session.queuedPrompts = [prompt('first'), prompt('second')]
      session.queuedCount = 2
    })
    await retain(f)
    const attempts = [
      () => f.service.updateQueuedPrompt('pending', 'first', 'Rewritten'),
      () => f.service.removeQueuedPrompt('pending', 'second'),
      () => f.service.reorderQueuedPrompts('pending', ['second', 'first']),
      () => f.service.dispatchQueuedPrompt('pending', 'first', 'Dispatched'),
    ]
    for (const attempt of attempts) {
      await expect(attempt()).rejects.toMatchObject({ statusCode: 409, message: expect.stringMatching(/Reopen/) })
    }
    await f.store.flush()
    expect((await f.persisted()).sessions.pending.queuedPrompts).toEqual([prompt('first'), prompt('second')])
    expect(f.client.resumeSession).not.toHaveBeenCalled()
  })

  it('does not archive an ownerless session while a tracked background task is still running', async () => {
    const f = await fixture(['pending'], 'sdk')
    f.ownership.aggregateError = undefined
    await f.service.start()
    await f.store.configureRetention('pending', { pinned: false, idleDays: 7 })
    const task = {
      id: 'detached-build', type: 'shell' as const, description: 'Detached build',
      startedAt: timestamp, status: 'running' as const, canCancel: true,
      executionMode: 'background' as const, attachmentMode: 'detached' as const,
    }
    f.service['backgroundTaskTracker'].replace('pending', [task], true)
    await f.service['discoverSessions']()
    expect(f.service.getSession('pending')).toMatchObject({ isOpen: true })
    expect(f.service.getSession('pending')?.archivedAt).toBeUndefined()
    f.service['backgroundTaskTracker'].replace('pending', [{ ...task, status: 'completed', canCancel: false }], true)
    await f.service['discoverSessions']()
    expect(f.service.getSession('pending')).toMatchObject({ isOpen: false, archivedAt: expect.any(String) })
  })

  const idleComposer = ['Synthetic idle owner', '╻▄▄▄▄▄▄▄▄▄▄', '┃ ', '╹▀▀▀▀▀▀▀▀▀▀', ' / commands'].join('\n')

  it.each(['interrupted', 'archived'] as const)('leaves an %s terminal FIFO untouched by automatic drains and drains it once, in order, after Reopen', async (state) => {
    const f = await fixture()
    f.ownership.aggregateError = undefined
    f.terminal.capture.mockResolvedValue(idleComposer)
    await f.service.start()
    await f.store.enqueuePrompt('pending', prompt('first'))
    await f.store.enqueuePrompt('pending', prompt('second'))
    await f.store.update('pending', (session) => {
      session.status = 'idle'
      session.interruption = undefined
      session.failedPrompt = undefined
    })
    f.service['externalSessionIds'].add('pending')
    f.service['settleTerminalRecoveryForActivation']('pending')
    if (state === 'interrupted') await f.store.markInterrupted('pending', 'restart')
    else await f.store.update('pending', (session) => { session.archivedAt = timestamp })
    f.service['wakeTerminalQueue']('pending')
    await Promise.all(f.service['terminalQueueWakeups'].values())
    await f.drainNow()
    f.service['wakeSdkQueue']('pending')
    await Promise.all(f.service['sdkQueueWakeups'].values())
    expect(f.terminal.send).not.toHaveBeenCalled()
    expect(f.store.get('pending')?.queuedPrompts).toEqual([prompt('first'), prompt('second')])
    expect(f.store.terminalQueueDispatch('pending')).toBeUndefined()

    await f.service.activateSession('pending')
    await f.drainNow()
    expect(f.terminal.send).toHaveBeenCalledExactlyOnceWith('pending', 'first', false)
    expect(f.store.get('pending')?.queuedPrompts).toEqual([prompt('second')])
  })

  it('refuses a terminal queue claim when retention lands between the drain check and the claim', async () => {
    const f = await fixture()
    f.ownership.aggregateError = undefined
    f.terminal.capture.mockResolvedValue(idleComposer)
    await f.service.start()
    await f.store.enqueuePrompt('pending', prompt('first'))
    await f.store.enqueuePrompt('pending', prompt('second'))
    await f.store.update('pending', (session) => {
      session.status = 'idle'
      session.interruption = undefined
      session.failedPrompt = undefined
    })
    f.service['externalSessionIds'].add('pending')
    f.service['settleTerminalRecoveryForActivation']('pending')
    const claim = f.store.claimTerminalQueuedPrompt.bind(f.store)
    const claimed = vi.spyOn(f.store, 'claimTerminalQueuedPrompt').mockImplementationOnce(async (...args) => {
      await f.store.markInterrupted('pending', 'restart')
      return claim(...args)
    })
    await f.drainNow()
    expect(claimed).toHaveBeenCalledOnce()
    expect(f.terminal.send).not.toHaveBeenCalled()
    expect(f.store.get('pending')).toMatchObject({
      queuedPrompts: [prompt('first'), prompt('second')], interruption: expect.any(Object),
    })
    expect(f.store.terminalQueueDispatch('pending')).toBeUndefined()
    expect(f.store.get('pending')?.failedPrompt).toBeUndefined()
    expect(f.events.filter((event) => event.type === 'error')).toEqual([])
    expect(f.service['pendingTerminalQueueClaims'].has('pending')).toBe(false)

    await f.service.activateSession('pending')
    await f.drainNow()
    expect(f.terminal.send).toHaveBeenCalledExactlyOnceWith('pending', 'first', false)
    expect(f.store.get('pending')?.queuedPrompts).toEqual([prompt('second')])
  })

  it('refuses an automatic SDK queue claim when retention lands at claim time', async () => {
    const f = await fixture(['pending'], 'sdk')
    f.ownership.aggregateError = undefined
    const owner = sdkSession('pending')
    f.client.resumeSession = vi.fn(async () => owner)
    await f.service.start()
    await f.store.update('pending', (session) => {
      session.status = 'idle'
      session.interruption = undefined
      session.failedPrompt = undefined
      session.queuedPrompts = [prompt('first'), prompt('second')]
      session.queuedCount = 2
    })
    const update = f.store.update.bind(f.store)
    vi.spyOn(f.store, 'update').mockImplementation(async (id, ...rest) => {
      const current = f.store.get(id)
      // Retention commits just before the queue claim's own write.
      if (!current?.interruption && !current?.queuedDispatch) await f.store.markInterrupted(id, 'restart')
      return update(id, ...rest)
    })
    f.service['wakeSdkQueue']('pending')
    await Promise.all(f.service['sdkQueueWakeups'].values())
    expect(owner.send).not.toHaveBeenCalled()
    expect(f.store.get('pending')).toMatchObject({
      queuedPrompts: [prompt('first'), prompt('second')], interruption: expect.any(Object),
    })
    expect(f.store.get('pending')?.queuedDispatch).toBeUndefined()
    expect(f.store.get('pending')?.failedPrompt).toBeUndefined()
    expect(f.events.filter((event) => event.type === 'error')).toEqual([])
  })

  it('re-checks tracked background tasks when the archival write commits', async () => {
    const f = await fixture(['pending'], 'sdk')
    f.ownership.aggregateError = undefined
    await f.service.start()
    await f.store.configureRetention('pending', { pinned: false, idleDays: 7 })
    const syncOpen = f.store.syncOpen.bind(f.store)
    vi.spyOn(f.store, 'syncOpen').mockImplementationOnce(async (...args) => {
      f.service['backgroundTaskTracker'].replace('pending', [{
        id: 'late-task', type: 'agent', description: 'Late agent', startedAt: timestamp,
        status: 'running', canCancel: true, executionMode: 'background',
      }], true)
      return syncOpen(...args)
    })
    await f.service['discoverSessions']()
    expect(f.service.getSession('pending')?.archivedAt).toBeUndefined()
  })
})

describe('A steer persisted across a restart', () => {
  const workingComposer = ['Synthetic busy owner', '╻▄▄▄▄▄▄▄▄▄▄', '┃ ', '╹▀▀▀▀▀▀▀▀▀▀', ' ◉ Working · esc interrupt'].join('\n')

  it('is typed into the turn still running once its composer is ready, not held until idle', async () => {
    const f = await fixture()
    await f.store.enqueuePrompt('pending', { ...prompt('Steer after restart'), steer: true })
    f.ownership.aggregateError = undefined
    f.ownership.owners.add('pending')
    f.terminal.capture.mockResolvedValue(workingComposer)
    // The provider's log still has the turn open when the hub comes back.
    f.eventVersion.mockResolvedValue('1:1')
    f.readEvents.mockResolvedValue([{
      id: 'unfinished-turn', type: 'assistant.turn_start', parentId: null, timestamp, data: {},
    }] as SessionEvent[])
    await f.service.start()
    await f.service.refreshDiscovery()
    await f.service.refreshTranscripts()
    expect(f.store.get('pending')?.status).toBe('running')
    await f.drainNow()

    expect(f.terminal.send).toHaveBeenCalledExactlyOnceWith(
      'pending', 'Steer after restart', false, { allowDuringAgentExecution: true },
    )
    expect(f.store.get('pending')).toMatchObject({ status: 'running', queuedCount: 0 })
    expect(f.store.get('pending')?.failedPrompt).toBeUndefined()
    expect(f.store.terminalQueueDispatch('pending')).toBeUndefined()
    await f.drainNow()
    expect(f.terminal.send).toHaveBeenCalledOnce()
  })
})

describe('Interruption causes', () => {
  function interruptions(info: MockInstance<typeof console.info>): unknown[] {
    return info.mock.calls.flatMap(([line]) => {
      if (typeof line !== 'string' || !line.startsWith('{')) return []
      const parsed = JSON.parse(line) as { sessionLifecycle?: string }
      return parsed.sessionLifecycle === 'interrupted' ? [parsed] : []
    })
  }

  it('says a viewed terminal session had stopped, and logs it once', async () => {
    const f = await fixture()
    await f.store.setOpen('pending', false, true)
    f.ownership.aggregateError = undefined
    await f.service.start()
    const info = vi.spyOn(console, 'info').mockImplementation(() => undefined)

    const viewed = await f.service.openSession('pending')
    await f.service.openSession('pending')

    expect(viewed.interruption).toEqual({
      detectedAt: expect.any(String), previousStatus: 'idle', cause: 'terminal-stopped',
    })
    expect(interruptions(info)).toEqual([{
      sessionLifecycle: 'interrupted', sessionId: 'pending', cause: 'terminal-stopped',
      at: viewed.interruption!.detectedAt,
    }])
  })

  it('logs a managed terminal discovery found stopped once', async () => {
    const f = await fixture()
    f.ownership.aggregateError = undefined
    const info = vi.spyOn(console, 'info').mockImplementation(() => undefined)

    await f.service.start()

    expect(interruptions(info)).toEqual([{
      sessionLifecycle: 'interrupted', sessionId: 'pending', cause: 'terminal-stopped',
      at: expect.any(String),
    }])
    // Recovery started its terminal again.
    expect(f.store.get('pending')?.interruption).toBeUndefined()
  })
})

describe('confirmTerminalNativeQueue', () => {
  const handedAt = '2026-01-01T00:00:00.000Z'
  const entry = (id: string, content: string) => ({ id, content, handedAt })
  const logged = (...contents: string[]) => contents.map((content, index) => ({
    id: `record-${index}`, parentId: null, timestamp: '2026-01-01T00:00:05.000Z',
    type: 'user.message', data: { content },
  }) as unknown as SessionEvent)

  it.each([
    ['one space', '"Synthetic a b"', '"Synthetic a  b"'],
    ['two spaces', '"Synthetic a  b"', '"Synthetic a b"'],
    ['a line break', 'Synthetic first\nsecond', 'Synthetic first second'],
  ])('does not let a message differing only in whitespace confirm one with %s', (_shape, typed, other) => {
    expect(confirmTerminalNativeQueue([entry('a', typed)], logged(other)).confirmed).toEqual([])
  })

  it('confirms an indented multi-line message by its exact text', () => {
    const content = 'Synthetic plan:\n  - step one\n      nested  detail\n\nend'
    expect(confirmTerminalNativeQueue([entry('a', content)], logged(content)).confirmed).toEqual(['a'])
  })

  // Probed with Copilot 1.0.129 through the same tmux paste: a tab is logged
  // as four spaces, CR and LF each as a line break, and outer space trimmed.
  it('allows only the conversions Copilot makes to pasted text', () => {
    const typed = '  Synthetic\ttab\r\nnext\n\tindented  '
    expect(confirmTerminalNativeQueue([entry('a', typed)], logged('Synthetic    tab\n\nnext\n    indented')).confirmed)
      .toEqual(['a'])
    expect(confirmTerminalNativeQueue([entry('a', typed)], logged('Synthetic tab\nnext\n indented')).confirmed)
      .toEqual([])
  })

  it('confirms messages sent together, in order, with only whitespace between them', () => {
    const first = 'Synthetic  first'
    const second = 'Synthetic\n  second'
    expect(confirmTerminalNativeQueue([entry('a', first), entry('b', second)], logged(`${first}\n\n${second}`)).confirmed)
      .toEqual(['a', 'b'])
    for (const record of [`${second}\n\n${first}`, `${first}x${second}`, `${first}${second}`]) {
      expect(confirmTerminalNativeQueue([entry('a', first), entry('b', second)], logged(record)).confirmed).toEqual([])
    }
  })

  it('does not confirm messages sent together whose inner spacing differs', () => {
    expect(confirmTerminalNativeQueue(
      [entry('a', 'Synthetic  first'), entry('b', 'Synthetic second')],
      logged('Synthetic first\n\nSynthetic  second'),
    ).confirmed).toEqual([])
  })
})
