import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it, vi, type MockInstance } from 'vitest'
import { queueStoppedAt, queueWaitsForSend, SessionStore } from './session-store.js'
import type { ChatMessage } from '../shared/contracts.js'
import { skippedMessageNotice } from '../shared/skipped-message.js'
import { filterSentMessages } from '../src/composer/composer-state.js'
import { queueHold } from '../src/queue-hold.js'

const temporaryDirectories: string[] = []

async function createStore(): Promise<{
  directory: string
  store: SessionStore
}> {
  const directory = await mkdtemp(path.join(tmpdir(), 'agentic-remote-test-'))
  temporaryDirectories.push(directory)
  const store = new SessionStore(directory)
  await store.initialize()
  return { directory, store }
}

afterEach(async () => {
  vi.restoreAllMocks()
  await Promise.all(
    temporaryDirectories.splice(0).map((directory) =>
      rm(directory, { recursive: true, force: true }),
    ),
  )
})

function lifecycleLines(info: MockInstance<typeof console.info>): unknown[] {
  return info.mock.calls.flatMap(([line]) => {
    if (typeof line !== 'string' || !line.startsWith('{')) return []
    const parsed = JSON.parse(line) as { sessionLifecycle?: string }
    return parsed.sessionLifecycle ? [parsed] : []
  })
}

describe('SessionStore', () => {
  it.each(['sdk', 'terminal'] as const)('keeps the generated recovery marker through %s transcript refresh and reload', async (backend) => {
    const { directory, store } = await createStore()
    const before: ChatMessage = {
      id: 'before', role: 'user', content: 'Keep my original goal', createdAt: '2026-01-01T00:00:00Z',
    }
    await store.create({
      id: 'original', cwd: directory, title: 'Recovery history', status: 'error',
      updatedAt: before.createdAt, messages: [before],
    }, { backend, managedOpen: true })
    const brief = 'Conversation recovery context\nExact app-created recovery brief.'
    await store.replaceWithRecoveredSession('original', 'recovered', 'provider-error', 1, false, brief)
    await store.claimRecoverySeed('recovered', brief)
    if (backend === 'sdk') {
      await store.beginPrompt('recovered', brief, 'seed-reply', () => true, undefined, { recoverySeedPrompt: brief })
      expect(store.get('recovered')?.messages.find((message) => message.role === 'user' && message.content === brief))
        .toMatchObject({ appGenerated: true })
      await store.finishMessage('recovered', 'seed-reply')
      await store.updateStatus('recovered', 'idle')
    }
    await store.admitRecoverySeed('recovered', brief)
    expect(store.recoverySeed('recovered')).toBeUndefined()
    const providerMessages: ChatMessage[] = [
      { id: 'provider-seed', role: 'user', content: brief, createdAt: '2026-02-01T00:00:00Z', deliveryConfirmed: true },
      // The exact same text is still a genuine prompt if the user sends it later.
      { id: 'after', role: 'user', content: brief, createdAt: '2026-02-01T00:01:00Z', deliveryConfirmed: true },
    ]
    if (backend === 'sdk') await store.replaceMessages('recovered', providerMessages)
    else await store.replaceTranscript('recovered', providerMessages, 'idle')
    expect(store.get('recovered')).not.toHaveProperty('generatedPrompt')
    expect(filterSentMessages(store.get('recovered')!.messages).map((message) => message.id)).toEqual(['after', 'before'])
    await store.close()
    const reopened = new SessionStore(directory)
    await reopened.initialize()
    expect(reopened.get('recovered')?.messages.find((message) => message.id === 'provider-seed')?.appGenerated).toBe(true)
    await reopened.replaceMessages('recovered', [providerMessages[1]])
    expect(filterSentMessages(reopened.get('recovered')!.messages).map((message) => message.id)).toEqual(['after', 'before'])
    await reopened.updateStatus('recovered', 'idle')
    await reopened.replaceWithClearedSession('recovered', 'cleared')
    await reopened.replaceMessages('cleared', [providerMessages[1]])
    expect(reopened.get('cleared')?.messages[0].appGenerated).toBeUndefined()
    await reopened.close()
  })

  it('names a session after its first prompt, but keeps the name it was given before that', async () => {
    const { directory, store } = await createStore()
    const create = (id: string) => store.create({
      id, cwd: directory, title: 'app', status: 'idle', updatedAt: new Date().toISOString(), messages: [],
    })
    await create('unnamed')
    await create('named')
    await store.renameSession('named', 'Billing')
    const prompt = `Look at the invoices ${'x'.repeat(60)}`
    for (const id of ['unnamed', 'named']) await store.beginPrompt(id, prompt, `${id}-reply`, () => true)
    expect(store.get('unnamed')?.title).toBe(`${prompt.slice(0, 52)}…`)
    expect(store.get('named')?.title).toBe('Billing')
    await store.close()
  })

  describe('prompt delivery confirmation', () => {
    it('does not confirm a provider-start refusal and persists only the acknowledged turn', async () => {
      const { directory, store } = await createStore()
      await store.create({
        id: 'delivery', cwd: directory, title: 'Delivery check', status: 'idle',
        updatedAt: new Date().toISOString(), messages: [],
      })
      await store.beginPrompt('delivery', 'Refused before provider start', 'refused', () => true)
      expect(store.get('delivery')?.messages[0].deliveryState).toBe('pending')
      await store.cancelPromptAdmission('delivery', 'refused', () => true, {
        message: 'Not sent: provider startup failed',
      })
      expect(store.get('delivery')?.messages[0].deliveryConfirmed).toBeUndefined()
      expect(store.get('delivery')?.messages[0].deliveryState).toBe('refused')
      await store.beginPrompt('delivery', 'Provider acknowledged', 'accepted', () => true)
      expect(await store.confirmPromptDelivery('delivery', 'accepted', {
        content: 'Different turn', createdAt: new Date().toISOString(),
      })).toBeUndefined()
      await store.confirmPromptDelivery('delivery', 'accepted')
      expect(store.get('delivery')?.messages.filter((message) => message.role === 'user')
        .map((message) => message.deliveryConfirmed)).toEqual([undefined, true])
      expect(store.get('delivery')?.messages.find((message) => message.content === 'Provider acknowledged')?.deliveryState)
        .toBeUndefined()
      expect(await store.confirmPromptDelivery('delivery', 'accepted')).toBeUndefined()
      await store.close()
      const reopened = new SessionStore(directory)
      await reopened.initialize()
      expect(reopened.get('delivery')?.messages.find((message) => message.content === 'Provider acknowledged'))
        .toMatchObject({ deliveryConfirmed: true })
      await reopened.close()
    })

    it('leaves an in-flight queued admission unconfirmed', async () => {
      const { directory, store } = await createStore()
      await store.create({
        id: 'delivery', cwd: directory, title: 'Delivery check', status: 'idle',
        updatedAt: new Date().toISOString(), messages: [],
        queuedPrompts: [{ id: 'queued', content: 'Waiting for the provider', createdAt: new Date().toISOString() }],
      })
      const { reservation } = await store.reserveQueuedPrompt('delivery', () => true)
      await store.beginPrompt('delivery', 'Waiting for the provider', 'assistant', () => true, reservation)
      const user = store.get('delivery')?.messages.find((message) => message.role === 'user')
      expect(user).toMatchObject({ content: 'Waiting for the provider' })
      expect(user?.deliveryConfirmed).toBeUndefined()
      expect(user?.deliveryState).toBe('pending')
      await store.close()
    })
  })

  it.each(['Clear', 'Recover'])('adopts launch identity a pre-identity release copied onto a %s replacement', async () => {
    const { directory, store } = await createStore()
    const at = '2026-11-17T10:00:00.000Z'
    await store.create({
      id: 'launched', cwd: directory, title: 'Launched', status: 'idle', updatedAt: at, launchId: 'launch-rollback',
      promptReceipts: [
        { deliveryId: 'delivery-done', sessionId: 'launched', acceptedAt: at, state: 'delivered', promptId: 'p1', outcome: 'succeeded' },
        { deliveryId: 'delivery-queued', sessionId: 'launched', acceptedAt: at, state: 'queued', promptId: 'p2' },
      ],
      messages: [],
    }, { backend: 'sdk', managedOpen: true })
    await store.close()
    // What 1.55 writes for Clear or Recover: the replacement spreads the predecessor, unknown fields
    // included, and the predecessor is retired; top-level launch data is kept unchanged.
    const filename = path.join(directory, 'state.json')
    const saved = JSON.parse(await readFile(filename, 'utf8'))
    saved.sessions.replacement = { ...saved.sessions.launched, id: 'replacement', replacedSessionIds: ['launched'], messages: [] }
    delete saved.sessions.launched
    saved.retiredSessionIds = [...(saved.retiredSessionIds || []), 'launched']
    await writeFile(filename, JSON.stringify(saved))

    const rolledForward = new SessionStore(directory)
    await rolledForward.initialize()
    expect(rolledForward.get('replacement')?.launchId).toBe('launch-rollback')
    expect(rolledForward.reconcileLaunch('launch-rollback')?.sessionId).toBe('replacement')
    expect(rolledForward.get('replacement')?.promptReceipts).toMatchObject([
      { deliveryId: 'delivery-done', sessionId: 'replacement', state: 'delivered' },
      { deliveryId: 'delivery-queued', sessionId: 'replacement', state: 'rejected', outcome: 'stopped' },
    ])
    await rolledForward.close()
    const again = new SessionStore(directory)
    await again.initialize()
    expect(again.reconcileLaunch('launch-rollback')?.sessionId).toBe('replacement')
    await again.close()
  })

  it('still refuses launch identity that the session lineage does not explain', async () => {
    const { directory, store } = await createStore()
    const at = '2026-11-17T10:00:00.000Z'
    await store.create({ id: 'owner', cwd: directory, title: 'Owner', status: 'idle', updatedAt: at, launchId: 'launch-owned', messages: [] })
    await store.create({ id: 'other', cwd: directory, title: 'Other', status: 'idle', updatedAt: at, messages: [] })
    await store.close()
    const filename = path.join(directory, 'state.json')
    const saved = JSON.parse(await readFile(filename, 'utf8'))
    saved.sessions.other.launchId = 'launch-owned'
    await writeFile(filename, JSON.stringify(saved))
    await expect(new SessionStore(directory).initialize()).rejects.toThrow('Invalid session launch identity')
  })

  describe('SDK restart recovery', () => {
    async function interruptedSdkStore() {
      const { directory, store } = await createStore()
      await store.create({
        id: 'sdk-recovery',
        cwd: '/tmp/project',
        title: 'SDK recovery',
        updatedAt: '2026-10-24T00:00:00.000Z',
        status: 'idle',
        isOpen: true,
        messages: [{
          id: 'history',
          role: 'user',
          content: 'Keep this turn',
          createdAt: '2026-10-24T00:00:00.000Z',
        }],
        queuedPrompts: [{
          id: 'queued',
          content: 'Send after recovery',
          createdAt: '2026-10-24T00:00:01.000Z',
        }],
        pendingUserInput: {
          requestId: 'question',
          question: 'Which option?',
          choices: ['first', 'second'],
          allowFreeform: false,
        },
      }, { backend: 'sdk', managedOpen: true })
      await store.update('sdk-recovery', (session) => {
        session.status = 'waiting'
        session.activity = 'Which option?'
      })
      await store.close()
      const reopened = new SessionStore(
        directory,
        () => Date.parse('2026-10-24T00:01:00.000Z'),
      )
      await reopened.initialize()
      return { directory, reopened }
    }

    it('persists a restart boundary and monotonically reclaims abandoned recovery', async () => {
      const { directory, reopened } = await interruptedSdkStore()

      expect(reopened.get('sdk-recovery')).toMatchObject({
        status: 'error',
        interruption: {
          detectedAt: '2026-10-24T00:01:00.000Z',
          previousStatus: 'waiting',
          cause: 'restart',
        },
        restartRecovery: {
          state: 'interrupted',
          detectedAt: '2026-10-24T00:01:00.000Z',
        },
        pendingUserInput: { requestId: 'question', stale: true },
        queuedPrompts: [{ id: 'queued', content: 'Send after recovery' }],
      })

      const first = await reopened.claimSdkRecovery('sdk-recovery')
      expect(first).toMatchObject({ generation: 1, state: 'recovering' })
      expect(reopened.get('sdk-recovery')?.restartRecovery?.state).toBe('recovering')
      await reopened.close()

      const reclaimed = new SessionStore(
        directory,
        () => Date.parse('2026-10-24T00:02:00.000Z'),
      )
      await reclaimed.initialize()
      const second = await reclaimed.claimSdkRecovery('sdk-recovery')
      expect(second).toMatchObject({ generation: 2, state: 'recovering' })
    })

    it('rejects stale generation settlement without changing the current owner', async () => {
      const { reopened } = await interruptedSdkStore()
      const first = await reopened.claimSdkRecovery('sdk-recovery')
      await reopened.settleSdkRecovery('sdk-recovery', first.generation, {
        state: 'interrupted',
        message: 'The model stream could not be restored.',
      })
      const second = await reopened.claimSdkRecovery('sdk-recovery')

      const stale = await reopened.settleSdkRecovery(
        'sdk-recovery',
        first.generation,
        { state: 'ready' },
      )

      expect(stale).toBeUndefined()
      expect(reopened.sdkRecovery('sdk-recovery')).toMatchObject({
        generation: second.generation,
        state: 'recovering',
      })
      expect(reopened.get('sdk-recovery')?.interruption).toBeDefined()
    })

    it('retains an accepted SDK answer until its exact generation settles', async () => {
      const { directory, reopened } = await interruptedSdkStore()
      const recovery = await reopened.claimSdkRecovery('sdk-recovery')
      await reopened.acceptSdkReply('sdk-recovery', recovery.generation, {
        requestId: 'question',
        kind: 'user-input',
        input: {
          answer: 'second',
          answers: ['second'],
          wasFreeform: false,
        },
      })
      await reopened.close()

      const reloaded = new SessionStore(directory)
      await reloaded.initialize()
      expect(reloaded.sdkAcceptedReply('sdk-recovery')).toMatchObject({
        generation: recovery.generation,
        requestId: 'question',
        kind: 'user-input',
        input: { answer: 'second', answers: ['second'], wasFreeform: false },
      })
      expect(reloaded.get('sdk-recovery')).not.toHaveProperty('sdkAcceptedReply')
      const reclaimed = await reloaded.claimSdkRecovery('sdk-recovery')
      expect(reloaded.sdkAcceptedReply('sdk-recovery')?.generation)
        .toBe(reclaimed.generation)
      expect(await reloaded.clearSdkReply(
        'sdk-recovery',
        recovery.generation,
        'question',
      )).toBeUndefined()
      expect(await reloaded.clearSdkReply(
        'sdk-recovery',
        reclaimed.generation,
        'question',
      )).toBeDefined()
      expect(reloaded.sdkAcceptedReply('sdk-recovery')).toBeUndefined()
    })

    it('keeps provider identities in rollback-safe root maps across an older writer', async () => {
      const { directory, reopened } = await interruptedSdkStore()
      const recovery = await reopened.claimSdkRecovery('sdk-recovery')
      await reopened.bindRecoveredPermission(
        'sdk-recovery', recovery.generation, 'public-permission', 'private-provider-id',
        {
          requestId: 'public-permission',
          title: 'Allow tool',
          options: [{ optionId: 'allow-once', name: 'Allow once', kind: 'allow_once' }],
        },
      )
      await reopened.acceptSdkReply('sdk-recovery', recovery.generation, {
        requestId: 'public-permission',
        kind: 'permission',
        optionId: 'allow-once',
        providerRequestId: 'private-provider-id',
      })
      await reopened.close()

      const filename = path.join(directory, 'state.json')
      const saved = JSON.parse(await readFile(filename, 'utf8'))
      expect(saved.sdkRestartRecoveries['sdk-recovery']).toMatchObject({
        generation: recovery.generation, providerRequestId: 'private-provider-id',
      })
      expect(saved.sdkAcceptedReplies['sdk-recovery']).toMatchObject({
        requestId: 'public-permission', providerRequestId: 'private-provider-id',
      })
      expect(saved.sessions['sdk-recovery']).not.toHaveProperty('sdkRestartRecovery')
      expect(saved.sessions['sdk-recovery']).not.toHaveProperty('sdkAcceptedReply')
      expect(JSON.stringify(saved.sessions)).not.toContain('private-provider-id')

      // An older release saves unknown top-level keys unchanged but projects
      // every unknown session field to clients. Its round trip must be safe.
      saved.sessions['sdk-recovery'].title = 'Renamed during rollback'
      await writeFile(filename, JSON.stringify(saved))
      const rolledForward = new SessionStore(directory)
      await rolledForward.initialize()
      expect(rolledForward.get('sdk-recovery')?.title).toBe('Renamed during rollback')
      expect(rolledForward.sdkRecovery('sdk-recovery')?.providerRequestId).toBe('private-provider-id')
      expect(rolledForward.sdkAcceptedReply('sdk-recovery')?.providerRequestId).toBe('private-provider-id')
      expect(JSON.stringify(rolledForward.get('sdk-recovery'))).not.toContain('private-provider-id')
    })

    it('keeps an accepted SDK reply explicitly interrupted when the turn became idle before restart', async () => {
      const { directory, store } = await createStore()
      await store.create({
        id: 'finished-before-reply-settlement',
        cwd: directory,
        title: 'Finished turn',
        updatedAt: '2026-10-24T00:00:00.000Z',
        status: 'waiting',
        isOpen: true,
        messages: [],
        pendingUserInput: {
          requestId: 'public-question', question: 'Choose?',
          choices: ['Left'], allowFreeform: false,
        },
      }, { backend: 'sdk', managedOpen: true })
      await store.acceptLiveSdkReply('finished-before-reply-settlement', {
        requestId: 'public-question',
        kind: 'user-input',
        input: { answer: 'Left', wasFreeform: false },
      }, 'pendingUserInput', () => false)
      await store.updateStatus('finished-before-reply-settlement', 'idle')
      await store.close()

      const restarted = new SessionStore(directory)
      await restarted.initialize()
      expect(restarted.get('finished-before-reply-settlement')).toMatchObject({
        status: 'error',
        interruption: { previousStatus: 'idle', cause: 'restart' },
        restartRecovery: { state: 'interrupted' },
        pendingUserInput: { requestId: 'public-question', stale: true },
      })
      expect(restarted.sdkAcceptedReply('finished-before-reply-settlement')).toMatchObject({
        requestId: 'public-question', input: { answer: 'Left' },
      })
    })

    it('migrates validated nested branch metadata to root maps on startup', async () => {
      const { directory, reopened } = await interruptedSdkStore()
      const recovery = await reopened.claimSdkRecovery('sdk-recovery')
      await reopened.bindRecoveredPermission(
        'sdk-recovery', recovery.generation, 'public-permission', 'private-provider-id',
        {
          requestId: 'public-permission',
          title: 'Allow tool',
          options: [{ optionId: 'reject', name: 'Reject', kind: 'reject_once' }],
        },
      )
      await reopened.acceptSdkReply('sdk-recovery', recovery.generation, {
        requestId: 'public-permission',
        kind: 'permission',
        optionId: 'reject',
        providerRequestId: 'private-provider-id',
      })
      await reopened.close()

      const filename = path.join(directory, 'state.json')
      const legacy = JSON.parse(await readFile(filename, 'utf8'))
      legacy.sessions['sdk-recovery'].sdkRestartRecovery =
        legacy.sdkRestartRecoveries['sdk-recovery']
      legacy.sessions['sdk-recovery'].sdkAcceptedReply =
        legacy.sdkAcceptedReplies['sdk-recovery']
      delete legacy.sdkRestartRecoveries
      delete legacy.sdkAcceptedReplies
      await writeFile(filename, JSON.stringify(legacy))

      const migrated = new SessionStore(directory)
      await migrated.initialize()
      expect(migrated.sdkRecovery('sdk-recovery')?.providerRequestId).toBe('private-provider-id')
      expect(migrated.sdkAcceptedReply('sdk-recovery')?.optionId).toBe('reject')
      const saved = JSON.parse(await readFile(filename, 'utf8'))
      expect(saved.sdkRestartRecoveries['sdk-recovery'].providerRequestId).toBe('private-provider-id')
      expect(saved.sdkAcceptedReplies['sdk-recovery'].optionId).toBe('reject')
      expect(saved.sessions['sdk-recovery']).not.toHaveProperty('sdkRestartRecovery')
      expect(saved.sessions['sdk-recovery']).not.toHaveProperty('sdkAcceptedReply')
    })

    it('prefers canonical root maps to conflicting but valid nested branch values', async () => {
      const { directory, reopened } = await interruptedSdkStore()
      const recovery = await reopened.claimSdkRecovery('sdk-recovery')
      await reopened.bindRecoveredPermission(
        'sdk-recovery', recovery.generation, 'public-permission', 'canonical-provider-id',
        {
          requestId: 'public-permission',
          title: 'Allow tool',
          options: [{ optionId: 'reject', name: 'Reject', kind: 'reject_once' }],
        },
      )
      await reopened.acceptSdkReply('sdk-recovery', recovery.generation, {
        requestId: 'public-permission',
        kind: 'permission',
        optionId: 'reject',
        providerRequestId: 'canonical-provider-id',
      })
      await reopened.close()
      const filename = path.join(directory, 'state.json')
      const saved = JSON.parse(await readFile(filename, 'utf8'))
      saved.sessions['sdk-recovery'].sdkRestartRecovery = {
        ...saved.sdkRestartRecoveries['sdk-recovery'],
        generation: recovery.generation + 2,
        providerRequestId: 'obsolete-provider-id',
      }
      saved.sessions['sdk-recovery'].sdkAcceptedReply = {
        ...saved.sdkAcceptedReplies['sdk-recovery'],
        optionId: 'allow-once',
      }
      await writeFile(filename, JSON.stringify(saved))
      const reloaded = new SessionStore(directory)
      await reloaded.initialize()
      expect(reloaded.sdkRecovery('sdk-recovery')?.providerRequestId).toBe('canonical-provider-id')
      expect(reloaded.sdkAcceptedReply('sdk-recovery')?.optionId).toBe('reject')
      const canonical = JSON.parse(await readFile(filename, 'utf8'))
      expect(JSON.stringify(canonical.sessions)).not.toContain('obsolete-provider-id')
      expect(canonical.sessions['sdk-recovery']).not.toHaveProperty('sdkAcceptedReply')
    })

    it.each([
      ['root', 'recovery'],
      ['nested', 'recovery'],
      ['root', 'reply'],
      ['nested', 'reply'],
    ] as const)(
      'rejects invalid %s SDK %s metadata without rewriting state',
      async (location, kind) => {
        const { directory, reopened } = await interruptedSdkStore()
        await reopened.close()
        const filename = path.join(directory, 'state.json')
        const saved = JSON.parse(await readFile(filename, 'utf8'))
        const invalid = kind === 'recovery'
          ? {
              generation: -1,
              state: 'waiting-permission',
              detectedAt: '2026-10-24T00:01:00.000Z',
              previousStatus: 'waiting',
              providerRequestId: 'private-provider-id',
            }
          : {
              generation: -1,
              requestId: 'public-permission',
              kind: 'permission',
              optionId: 'allow-once',
              acceptedAt: '2026-10-24T00:01:00.000Z',
            }
        const field = kind === 'recovery' ? 'sdkRestartRecovery' : 'sdkAcceptedReply'
        const map = kind === 'recovery' ? 'sdkRestartRecoveries' : 'sdkAcceptedReplies'
        if (location === 'root') {
          saved[map] = { 'sdk-recovery': invalid }
        } else {
          saved.sessions['sdk-recovery'][field] = invalid
        }
        const original = JSON.stringify(saved)
        await writeFile(filename, original)
        const reloaded = new SessionStore(directory)
        await expect(reloaded.initialize()).rejects.toThrow(
          kind === 'recovery'
            ? 'Invalid SDK restart recovery metadata'
            : 'Invalid SDK accepted reply metadata',
        )
        expect(await readFile(filename, 'utf8')).toBe(original)
        expect(reloaded.list()).toEqual([])
      },
    )

    it('cancels only the currently claimed SDK recovery generation', async () => {
      const { reopened } = await interruptedSdkStore()
      const first = await reopened.claimSdkRecovery('sdk-recovery')
      const second = await reopened.claimSdkRecovery('sdk-recovery')

      expect(await reopened.cancelSdkRecovery(
        'sdk-recovery',
        first.generation,
      )).toBeUndefined()

      const cancelled = await reopened.cancelSdkRecovery(
        'sdk-recovery',
        second.generation,
      )
      expect(cancelled).toMatchObject({
        status: 'error',
        pendingUserInput: undefined,
        interruption: {
          detectedAt: '2026-10-24T00:01:00.000Z',
          previousStatus: 'waiting',
          cause: 'recovery-cancelled',
        },
        restartRecovery: {
          state: 'interrupted',
          message: expect.stringMatching(/cancelled/i),
        },
      })
    })
  })

  describe('interruption causes', () => {
    const at = '2026-11-14T06:00:00.000Z'

    async function storeAt(directory?: string): Promise<{ directory: string; store: SessionStore }> {
      const owned = directory ?? await mkdtemp(path.join(tmpdir(), 'agentic-remote-test-'))
      if (!directory) temporaryDirectories.push(owned)
      const store = new SessionStore(owned, () => Date.parse(at))
      await store.initialize()
      return { directory: owned, store }
    }

    async function terminal(
      store: SessionStore,
      id: string,
      options: { managedOpen?: boolean; status?: 'idle' | 'running' } = {},
    ): Promise<void> {
      await store.create({
        id, cwd: `/tmp/${id}`, title: id, updatedAt: '2026-11-14T05:00:00.000Z',
        status: options.status ?? 'idle', isOpen: true, messages: [],
      }, { managedOpen: options.managedOpen ?? true, backend: 'terminal' })
    }

    it('keeps the first cause it records, across a reload', async () => {
      const { directory, store } = await storeAt()
      await terminal(store, 'stopped')

      const interrupted = await store.markInterrupted('stopped', 'terminal-stopped')
      await store.markInterrupted('stopped', 'queue-held', { message: 'Not the reason' })

      const expected = { detectedAt: at, previousStatus: 'idle', cause: 'terminal-stopped' }
      expect(interrupted.interruption).toEqual(expected)
      expect(store.get('stopped')?.interruption).toEqual(expected)
      await store.close()
      const reloaded = await storeAt(directory)
      expect(reloaded.store.get('stopped')?.interruption).toEqual(expected)
    })

    it('lets a failed relaunch explain an earlier interruption with its bounded error', async () => {
      const { store } = await storeAt()
      await terminal(store, 'relaunch')
      await store.markInterrupted('relaunch', 'terminal-stopped')

      const failed = await store.markInterrupted('relaunch', 'relaunch-failed', {
        message: `  tmux refused\n  ${'x'.repeat(400)}  `,
        replace: true,
      })

      expect(failed.interruption).toMatchObject({
        detectedAt: at, previousStatus: 'idle', cause: 'relaunch-failed',
        message: expect.stringMatching(/^tmux refused x+…$/),
      })
      expect(failed.interruption?.message?.length).toBeLessThanOrEqual(200)
    })

    it('says a live owner holding queued work waits for Reopen', async () => {
      const { store } = await storeAt()
      await terminal(store, 'held')
      await store.enqueuePrompt('held', {
        id: 'queued', content: 'Wait for Reopen', createdAt: '2026-11-14T05:00:01.000Z',
      })
      await store.setOpen('held', false, true)

      await store.syncOpen(['held'])

      expect(store.get('held')).toMatchObject({
        isOpen: true,
        interruption: { detectedAt: at, previousStatus: 'idle', cause: 'queue-held' },
      })
    })

    it('loads interruptions recorded before causes and rejects a malformed cause', async () => {
      const { directory, store } = await storeAt()
      await terminal(store, 'legacy')
      await store.close()
      const filename = path.join(directory, 'state.json')
      const saved = JSON.parse(await readFile(filename, 'utf8'))
      saved.sessions.legacy.interruption = { detectedAt: at, previousStatus: 'running' }
      await writeFile(filename, JSON.stringify(saved))

      const legacy = await storeAt(directory)
      expect(legacy.store.get('legacy')?.interruption).toEqual({ detectedAt: at, previousStatus: 'running' })
      await legacy.store.close()

      for (const malformed of [{ cause: 7 }, { cause: 'restart', message: { text: 'No' } }]) {
        saved.sessions.legacy.interruption = { detectedAt: at, previousStatus: 'running', ...malformed }
        await writeFile(filename, JSON.stringify(saved))
        await expect(new SessionStore(directory).initialize())
          .rejects.toThrow('Invalid session interruption metadata')
      }
    })

    it('logs one line for each interruption it records', async () => {
      const info = vi.spyOn(console, 'info').mockImplementation(() => undefined)
      const { directory, store } = await storeAt()
      await terminal(store, 'viewed', { managedOpen: false })
      await terminal(store, 'missing')
      await terminal(store, 'working', { status: 'running' })

      await store.markInterrupted('viewed', 'terminal-stopped')
      await store.markInterrupted('viewed', 'queue-held')
      await store.markInterrupted('viewed', 'relaunch-failed', { message: 'Launch refused', replace: true })
      await store.markInterrupted('viewed', 'relaunch-failed', { message: 'Launch refused', replace: true })
      await store.syncOpen(['viewed', 'working'])
      await store.syncOpen(['viewed', 'working'])
      await store.close()
      await storeAt(directory)

      expect(lifecycleLines(info)).toEqual([
        { sessionLifecycle: 'interrupted', sessionId: 'viewed', cause: 'terminal-stopped', at },
        {
          sessionLifecycle: 'interrupted', sessionId: 'viewed', cause: 'relaunch-failed', at,
          message: 'Launch refused',
        },
        { sessionLifecycle: 'interrupted', sessionId: 'missing', cause: 'terminal-stopped', at },
        { sessionLifecycle: 'interrupted', sessionId: 'working', cause: 'restart', at },
      ])
    })
  })

  it('keeps archived recovery history across transcript replacement and reload', async () => {
    const { directory, store } = await createStore()
    await store.create({
      id: 'before-recovery',
      cwd: '/project',
      title: 'Recovery project',
      updatedAt: '2026-09-09T00:00:00.000Z',
      status: 'error',
      messages: [
        {
          id: 'goal',
          role: 'user',
          content: 'Keep the original goal',
          createdAt: '2026-09-09T00:00:00.000Z',
        },
        {
          id: 'tool',
          role: 'activity',
          content: 'Old tool state',
          createdAt: '2026-09-09T00:00:01.000Z',
          activityStatus: 'running',
        },
      ],
      queuedPrompts: [{
        id: 'queued',
        content: 'Run after recovery',
        createdAt: '2026-09-09T00:00:02.000Z',
      }],
      runtime: {
        model: 'gpt-test',
        reasoningEffort: 'high',
        contextTier: 'long_context',
        mode: 'autopilot',
        allowAllPermissions: false,
        contextTokens: 123,
      },
    }, { backend: 'sdk', managedOpen: true })
    const upload = await store.saveUpload(
      'before-recovery',
      'recovery-notes.txt',
      Buffer.from('retained recovery attachment'),
    )

    const recovered = await store.replaceWithRecoveredSession(
      'before-recovery',
      'after-recovery',
      'provider-error',
      1,
      true,
      'Persisted recovery seed',
    )
    await store.replaceTranscript(
      recovered.id,
      [{
        id: 'fresh',
        role: 'assistant',
        content: 'Fresh provider response',
        createdAt: '2026-09-09T00:01:00.000Z',
      }],
      'idle',
    )

    const projected = store.get('after-recovery')!
    expect(projected.messages.map((entry) => entry.content)).toEqual([
      'Keep the original goal',
      'Old tool state',
      expect.stringContaining('Provider conversation was replaced'),
      'Fresh provider response',
    ])
    expect(projected.queuedPrompts?.map((entry) => entry.content)).toEqual([
      'Run after recovery',
    ])
    expect(projected.runtime).toMatchObject({
      model: 'gpt-test',
      reasoningEffort: 'high',
      contextTier: 'long_context',
      mode: 'autopilot',
      allowAllPermissions: false,
    })
    expect(projected.runtime?.contextTokens).toBeUndefined()
    expect(projected.messages[1]).toMatchObject({
      role: 'activity',
      streaming: false,
      activityStatus: 'failed',
      activityResult: 'Stopped when the provider conversation was recovered.',
    })
    await expect(readFile(upload.path, 'utf8')).resolves
      .toBe('retained recovery attachment')
    expect(projected.recovery).toMatchObject({
      archivedMessageCount: 2,
      contextMessageCount: 1,
      contextTruncated: true,
      reason: 'provider-error',
    })
    expect(projected).not.toHaveProperty('recoverySeed')
    expect(projected.recoverySeedState).toBe('pending')
    expect(projected.activity).toBe(
      'Waiting to rebuild provider context. Preserved queued work is blocked.',
    )
    expect(store.recoverySeed('after-recovery')).toEqual({
      prompt: 'Persisted recovery seed',
      state: 'pending',
    })

    await store.close()
    const reloaded = new SessionStore(directory)
    await reloaded.initialize()
    expect(reloaded.get('after-recovery')).toMatchObject({
      title: 'Recovery project',
      executionMode: 'sdk',
      queuedCount: 1,
      recovery: {
        archivedMessageCount: 2,
        contextMessageCount: 1,
        contextTruncated: true,
        reason: 'provider-error',
      },
    })
    expect(reloaded.get('after-recovery')?.messages.at(-1)?.content)
      .toBe('Fresh provider response')
    expect(reloaded.get('after-recovery')).not.toHaveProperty('recoverySeed')
    expect(reloaded.recoverySeed('after-recovery')).toEqual({
      prompt: 'Persisted recovery seed',
      state: 'pending',
    })
    await reloaded.close()
  })

  it('turns an interrupted recovery seed dispatch into a durable blocking failure', async () => {
    const { directory, store } = await createStore()
    await store.create({
      id: 'before', cwd: '/project', title: 'Recovery project',
      updatedAt: '2026-09-09T00:00:00.000Z', status: 'error', messages: [],
      queuedPrompts: [{
        id: 'preserved', content: 'Run only after seed',
        createdAt: '2026-09-09T00:00:01.000Z',
      }],
      failedPrompt: {
        content: 'Uncertain predecessor work',
        failedAt: '2026-09-09T00:00:02.000Z',
        uncertain: true,
      },
    }, { backend: 'sdk', managedOpen: true })
    await store.claimFailedPrompt(
      'before',
      store.get('before')!.failedPrompt!,
      'Edited uncertain predecessor work',
      '2026-09-09T00:00:03.000Z',
    )
    await store.replaceWithRecoveredSession(
      'before', 'after', 'provider-error', 0, false, 'Seed first',
    )
    expect(store.get('after')?.failedPrompt).toBeUndefined()
    expect(store.recoveryResend('after')).toBeUndefined()
    await store.claimRecoverySeed('after', 'Seed first')
    await store.close()

    const restarted = new SessionStore(directory)
    await restarted.initialize()

    expect(restarted.recoverySeed('after')).toMatchObject({
      prompt: 'Seed first',
      state: 'failed',
      error: expect.stringContaining('delivery is uncertain'),
    })
    expect(restarted.get('after')).toMatchObject({
      status: 'error',
      activity: expect.stringContaining('was not retried'),
      queuedPrompts: [{ content: 'Run only after seed' }],
    })
    expect(restarted.get('after')).not.toHaveProperty('recoverySeed')
    await expect(
      restarted.reserveQueuedPrompt('after', () => true),
    ).rejects.toMatchObject({ statusCode: 409 })
    await restarted.close()
  })

  it('drops a stale queue error when conversation recovery preserves its FIFO', async () => {
    const { store } = await createStore()
    await store.create({
      id: 'before', cwd: '/project', title: 'Recovery project',
      updatedAt: '2026-09-09T00:00:00.000Z', status: 'idle', messages: [],
      queuedPrompts: [{
        id: 'preserved', content: 'Run after recovery',
        createdAt: '2026-09-09T00:00:01.000Z',
      }],
      queueState: {
        state: 'error',
        promptId: 'preserved',
        message: 'The old runtime refused this prompt.',
        updatedAt: '2026-09-09T00:00:02.000Z',
      },
    }, { backend: 'sdk', managedOpen: true })

    const recovered = await store.replaceWithRecoveredSession(
      'before', 'after', 'provider-error', 0, false, 'Seed first',
    )

    expect(recovered.queuedPrompts).toMatchObject([{ id: 'preserved' }])
    expect(recovered.queueState).toBeUndefined()
    await store.close()
  })

  it('drops a queue error when clearing a conversation in place', async () => {
    const { store } = await createStore()
    await store.create({
      id: 'before', cwd: '/project', title: 'Clear project',
      updatedAt: '2026-09-09T00:00:00.000Z', status: 'idle', messages: [],
      queuedPrompts: [{
        id: 'blocked', content: 'Discard with conversation',
        createdAt: '2026-09-09T00:00:01.000Z',
      }],
      queueState: {
        state: 'error',
        promptId: 'blocked',
        message: 'The prompt was not sent.',
        updatedAt: '2026-09-09T00:00:02.000Z',
      },
    }, { backend: 'terminal', managedOpen: true })

    const cleared = await store.clearConversation('before')

    expect(cleared.queuedPrompts).toEqual([])
    expect(cleared.queueState).toBeUndefined()
    await store.close()
  })

  it.each([
    'pending',
    'dispatching',
    'failed',
    'deferred',
    'restarted',
  ] as const)(
    'removes the seed-owned legacy barrier when clearing a %s recovery',
    async (state) => {
      const { directory, store } = await createStore()
      await store.create({
        id: 'before-clear',
        cwd: '/project',
        title: 'Recovery project',
        updatedAt: '2026-09-09T00:00:00.000Z',
        status: 'error',
        messages: [],
        queuedPrompts: [{
          id: 'preserved',
          content: 'Run only after the brief',
          createdAt: '2026-09-09T00:00:01.000Z',
        }],
      }, { backend: 'sdk', managedOpen: true })
      await store.replaceWithRecoveredSession(
        'before-clear',
        'recovering',
        'provider-error',
        0,
        false,
        'Seed-owned context brief',
      )
      if (state === 'dispatching' || state === 'restarted') {
        await store.claimRecoverySeed('recovering', 'Seed-owned context brief')
      } else if (state === 'failed') {
        await store.failRecoverySeed(
          'recovering',
          'Seed-owned context brief',
          'Synthetic definite failure',
        )
      }

      let active = store
      if (state === 'deferred' || state === 'restarted') {
        await store.close()
        active = new SessionStore(directory)
        await active.initialize()
      }
      await active.update('recovering', (session) => {
        session.queueState = {
          state: 'error',
          promptId: 'preserved',
          message: 'The old runtime refused this prompt.',
          updatedAt: '2026-09-09T00:00:02.000Z',
        }
      })

      const cleared = await active.replaceWithClearedSession(
        'recovering',
        'cleared',
      )
      expect(cleared.failedPrompt).toBeUndefined()
      expect(cleared.queueState).toBeUndefined()
      expect(active.failedPrompt('cleared')).toBeUndefined()
      expect(active.recoverySeed('cleared')).toBeUndefined()
      const persisted = JSON.parse(
        await readFile(path.join(directory, 'state.json'), 'utf8'),
      )
      expect(persisted.sessions.cleared.failedPrompt).toBeUndefined()
      expect(persisted.sessions.cleared.queueState).toBeUndefined()

      await active.enqueuePrompt('cleared', {
        id: 'next',
        content: 'Next normal queue item',
        createdAt: '2026-09-09T00:01:00.000Z',
      })
      await expect(active.reserveQueuedPrompt('cleared', () => true)).resolves
        .toMatchObject({
          reservation: {
            prompt: { content: 'Next normal queue item' },
          },
        })
      if (active !== store) await active.close()
    },
  )

  it('removes a seed-owned barrier when clearing in place', async () => {
    const { store } = await createStore()
    await store.create({
      id: 'before-in-place',
      cwd: '/project',
      title: 'Recovery project',
      updatedAt: '2026-09-09T00:00:00.000Z',
      status: 'error',
      messages: [],
    }, { backend: 'sdk', managedOpen: true })
    await store.replaceWithRecoveredSession(
      'before-in-place',
      'recovering',
      'provider-error',
      0,
      false,
      'Seed-owned context brief',
    )

    const cleared = await store.clearConversation('recovering')

    expect(cleared.failedPrompt).toBeUndefined()
    expect(store.failedPrompt('recovering')).toBeUndefined()
    expect(store.recoverySeed('recovering')).toBeUndefined()
  })

  it.each(['in-place', 'replacement'] as const)(
    'preserves a same-content unrelated failed prompt during %s recovery clearing',
    async (operation) => {
      const { store } = await createStore()
      await store.create({
        id: 'before-unrelated',
        cwd: '/project',
        title: 'Recovery project',
        updatedAt: '2026-09-09T00:00:00.000Z',
        status: 'error',
        messages: [],
      }, { backend: 'sdk', managedOpen: true })
      await store.replaceWithRecoveredSession(
        'before-unrelated',
        'recovering',
        'provider-error',
        0,
        false,
        'Identical text',
      )
      await store.update('recovering', (session) => {
        session.failedPrompt = {
          content: 'Identical text',
          failedAt: '2026-09-09T00:05:00.000Z',
        }
      })

      const cleared = operation === 'in-place'
        ? await store.clearConversation('recovering')
        : await store.replaceWithClearedSession('recovering', 'cleared')

      expect(cleared.failedPrompt).toEqual({
        content: 'Identical text',
        failedAt: '2026-09-09T00:05:00.000Z',
      })
      expect(store.failedPrompt(cleared.id)).toEqual(cleared.failedPrompt)
      expect(store.recoverySeed(cleared.id)).toBeUndefined()
    },
  )

  it('retains recovery ownership when a clear replacement write fails', async () => {
    const { directory, store } = await createStore()
    await store.create({
      id: 'before-refused-clear',
      cwd: '/project',
      title: 'Recovery project',
      updatedAt: '2026-09-09T00:00:00.000Z',
      status: 'error',
      messages: [],
    }, { backend: 'sdk', managedOpen: true })
    await store.replaceWithRecoveredSession(
      'before-refused-clear',
      'recovering',
      'provider-error',
      0,
      false,
      'Seed-owned context brief',
    )
    const blockedWrite = path.join(directory, 'state.json.tmp')
    await mkdir(blockedWrite)

    await expect(
      store.replaceWithClearedSession('recovering', 'cleared'),
    ).rejects.toThrow(/EISDIR/)

    await rm(blockedWrite, { recursive: true })
    expect(store.get('cleared')).toBeUndefined()
    expect(store.recoverySeed('recovering')).toEqual({
      prompt: 'Seed-owned context brief',
      state: 'pending',
    })
    expect(store.failedPrompt('recovering')).toBeUndefined()

    const restarted = new SessionStore(directory)
    await restarted.initialize()
    expect(restarted.recoverySeed('recovering')).toEqual({
      prompt: 'Seed-owned context brief',
      state: 'pending',
    })
    expect(restarted.failedPrompt('recovering')).toBeUndefined()
    await restarted.close()
  })

  it('retains recovery ownership when a clear replacement loses its race', async () => {
    const { store } = await createStore()
    await store.create({
      id: 'before-race',
      cwd: '/project',
      title: 'Recovery project',
      updatedAt: '2026-09-09T00:00:00.000Z',
      status: 'error',
      messages: [],
    }, { backend: 'sdk', managedOpen: true })
    await store.replaceWithRecoveredSession(
      'before-race',
      'recovering',
      'provider-error',
      0,
      false,
      'Seed-owned context brief',
    )
    const observation = store.observeTranscript('recovering')
    await store.updateStatus('recovering', 'running', 'New work')

    await expect(
      store.replaceWithClearedSession('recovering', 'cleared', observation),
    ).rejects.toMatchObject({ statusCode: 409 })

    expect(store.get('cleared')).toBeUndefined()
    expect(store.recoverySeed('recovering')).toEqual({
      prompt: 'Seed-owned context brief',
      state: 'pending',
    })
    expect(store.failedPrompt('recovering')).toBeUndefined()
  })

  it('atomically marks persisted SDK interactions stale without changing terminal prompts', async () => {
    const { directory, store } = await createStore()
    await store.create({
      id: 'sdk-waiting',
      cwd: '/project',
      title: 'SDK waiting',
      updatedAt: '2026-09-09T00:00:00.000Z',
      status: 'waiting',
      messages: [],
      pendingPermission: {
        requestId: 'sdk-request',
        title: 'Allow tool',
        options: [{ optionId: 'allow-once', name: 'Allow once', kind: 'allow_once' }],
      },
    }, { backend: 'sdk', managedOpen: true })
    await store.create({
      id: 'terminal-waiting',
      cwd: '/project',
      title: 'Terminal waiting',
      updatedAt: '2026-09-09T00:00:00.000Z',
      status: 'waiting',
      messages: [],
      pendingPermission: {
        requestId: 'terminal-permission:1',
        title: 'Trust folder',
        options: [{ optionId: 'allow-once', name: 'Allow once', kind: 'allow_once' }],
      },
    }, { backend: 'terminal', managedOpen: true })
    await store.create({
      id: 'claude-waiting',
      provider: 'claude',
      cwd: '/project',
      title: 'Claude waiting',
      updatedAt: '2026-09-09T00:00:00.000Z',
      status: 'waiting',
      messages: [],
      pendingPermission: {
        requestId: 'claude-request',
        title: 'Allow Claude tool',
        options: [{ optionId: 'allow-once', name: 'Allow once', kind: 'allow_once' }],
      },
      pendingUserInput: {
        requestId: 'claude-input',
        question: 'Choose an option',
        choices: ['A'],
        allowFreeform: false,
      },
    }, { backend: 'sdk', managedOpen: true })
    await store.close()

    const restarted = new SessionStore(directory)
    await restarted.initialize()

    expect(restarted.get('sdk-waiting')).toMatchObject({
      status: 'error',
      pendingPermission: { requestId: 'sdk-request', stale: true },
    })
    expect(restarted.get('terminal-waiting')).toMatchObject({
      status: 'error',
      pendingPermission: { requestId: 'terminal-permission:1' },
      interruption: { previousStatus: 'waiting' },
    })
    expect(restarted.get('claude-waiting')).toMatchObject({
      status: 'error',
      pendingPermission: { requestId: 'claude-request', stale: true },
      pendingUserInput: { requestId: 'claude-input', stale: true },
    })
    const persisted = JSON.parse(
      await readFile(path.join(directory, 'state.json'), 'utf8'),
    )
    expect(persisted.sessions['sdk-waiting']).toMatchObject({
      status: 'error',
      pendingPermission: { stale: true },
    })
    await restarted.close()
  })

  it('keeps the usable store when later legacy-lineage validation rejects a document', async () => {
    const { directory, store } = await createStore()
    await store.create({
      id: 'kept', title: 'Keep this session', cwd: '/project',
      updatedAt: '2026-09-05T00:00:00.000Z', status: 'idle', messages: [],
    })
    const before = store.list()
    const invalid = JSON.stringify({
      version: 1,
      retiredSessionIds: ['kept'],
      sessions: {
        first: { id: 'first', messages: [], replacedSessionIds: ['older'] },
        malformed: { id: 'malformed', messages: [], replacedSessionIds: [null] },
      },
    })
    const filename = path.join(directory, 'state.json')
    await writeFile(filename, invalid)
    await expect(store.initialize()).rejects.toThrow('Invalid session retirement metadata')
    expect(store.list()).toEqual(before)
    expect(store.isRetiredSession('kept')).toBe(false)
    expect(store.isRetiredSession('older')).toBe(false)
    expect(await readFile(filename, 'utf8')).toBe(invalid)
    await store.renameSession('kept', 'Still usable')
    expect(JSON.parse(await readFile(filename, 'utf8')).sessions.kept.title).toBe('Still usable')
  })

  it.each([
    { name: 'null document', value: null },
    { name: 'array document', value: [] },
    { name: 'null sessions', value: { version: 1, sessions: null } },
    { name: 'array sessions', value: { version: 1, sessions: [] } },
    { name: 'populated array sessions', value: { version: 1, sessions: [{}] } },
  ])('rejects a $name without installing or rewriting it', async ({ value }) => {
    const { directory, store } = await createStore()
    const filename = path.join(directory, 'state.json')
    const contents = JSON.stringify(value)
    await writeFile(filename, contents)
    await expect(store.initialize()).rejects.toThrow('Unsupported Agentic Remote state format')
    expect(store.list()).toEqual([])
    expect(await readFile(filename, 'utf8')).toBe(contents)
  })

  it('persists sessions and protects the state file', async () => {
    const { directory, store } = await createStore()
    await store.create({
      id: 'session-1',
      cwd: '/tmp/project',
      title: 'Project',
      updatedAt: '2026-07-22T00:00:00.000Z',
      status: 'idle',
      messages: [],
    })

    const statePath = path.join(directory, 'state.json')
    const metadata = await stat(statePath)
    const contents = JSON.parse(await readFile(statePath, 'utf8')) as {
      sessions: Record<string, unknown>
    }

    expect(metadata.mode & 0o777).toBe(0o600)
    expect(contents.sessions['session-1']).toBeDefined()
  })

  it('persists terminal ownership for boot recovery', async () => {
    const { directory, store } = await createStore()
    await store.create(
      {
        id: 'terminal-session',
        cwd: '/tmp/terminal-project',
        title: 'Terminal project',
        updatedAt: '2026-07-22T00:00:00.000Z',
        status: 'idle',
        isOpen: true,
        messages: [],
      },
      { managedOpen: true, backend: 'terminal' },
    )
    await store.create(
      {
        id: 'sdk-session',
        cwd: '/tmp/sdk-project',
        title: 'SDK project',
        updatedAt: '2026-07-22T00:00:01.000Z',
        status: 'idle',
        isOpen: true,
        messages: [],
      },
      { managedOpen: true, backend: 'sdk' },
    )

    const restored = new SessionStore(directory)
    await restored.initialize()

    expect(restored.terminalRecoverySessions()).toEqual([
      expect.objectContaining({
        id: 'terminal-session',
        executionMode: 'tmux',
        isOpen: true,
      }),
    ])
    expect(restored.get('sdk-session')).toMatchObject({
      executionMode: 'sdk',
    })
  })

  it('shows discovered terminal sessions without granting boot recovery', async () => {
    const { directory, store } = await createStore()
    await store.create({
      id: 'history-session',
      cwd: '/tmp/history-project',
      title: 'History session',
      updatedAt: '2026-07-22T00:00:00.000Z',
      status: 'idle',
      isOpen: false,
      messages: [],
    })
    await store.syncDiscovered([{
      id: 'external-run',
      cwd: '/tmp/external-project',
      title: 'External run',
      updatedAt: '2026-07-22T00:00:01.000Z',
    }])

    await store.syncBackends(['history-session', 'external-run'], [])

    for (const id of ['history-session', 'external-run']) {
      expect(store.get(id)).toMatchObject({ isOpen: true, executionMode: 'tmux' })
      expect(store.isManagedOpen(id)).toBe(false)
      expect(store.shouldRecoverTerminalSession(id)).toBe(false)
    }
    expect(store.terminalRecoverySessions()).toEqual([])

    await store.syncOpen([])
    const restored = new SessionStore(directory)
    await restored.initialize()

    expect(restored.terminalRecoverySessions()).toEqual([])
    for (const id of ['history-session', 'external-run']) {
      expect(restored.get(id)).toMatchObject({ isOpen: false, executionMode: 'tmux' })
    }
  })

  it('keeps boot recovery for app-managed terminals rediscovered after a restart', async () => {
    const { directory, store } = await createStore()
    await store.create(
      {
        id: 'managed-terminal',
        cwd: '/tmp/managed-project',
        title: 'Managed terminal',
        updatedAt: '2026-07-22T00:00:00.000Z',
        status: 'idle',
        isOpen: true,
        messages: [],
      },
      { managedOpen: true, backend: 'terminal' },
    )

    const restarted = new SessionStore(directory)
    await restarted.initialize()
    await restarted.syncBackends(['managed-terminal'], [])
    expect(restarted.isManagedOpen('managed-terminal')).toBe(true)
    const revision = restarted.get('managed-terminal')!.revision
    await restarted.claimTerminalRecovery('managed-terminal')
    expect(restarted.get('managed-terminal')!.revision).toBe(revision)
    await restarted.syncOpen([])

    const rebooted = new SessionStore(directory)
    await rebooted.initialize()
    expect(rebooted.terminalRecoverySessions()).toEqual([
      expect.objectContaining({ id: 'managed-terminal', isOpen: true }),
    ])
  })

  it('keeps an unmanaged queued terminal interrupted while its owner is discovered', async () => {
    const { directory, store } = await createStore()
    await store.create(
      {
        id: 'closed-queued-terminal',
        cwd: '/tmp/closed-queued-project',
        title: 'Closed queued terminal',
        updatedAt: '2026-07-22T00:00:00.000Z',
        status: 'idle',
        isOpen: true,
        messages: [],
      },
      { managedOpen: true, backend: 'terminal' },
    )
    await store.enqueuePrompt('closed-queued-terminal', {
      id: 'queued-prompt',
      content: 'Wait for explicit Reopen',
      createdAt: '2026-07-22T00:00:01.000Z',
    })
    await store.setOpen('closed-queued-terminal', false, true)

    await store.syncBackends(['closed-queued-terminal'], [])

    expect(store.get('closed-queued-terminal')).toMatchObject({
      isOpen: true,
      interruption: { cause: 'queue-held' },
    })
    expect(store.isManagedOpen('closed-queued-terminal')).toBe(false)
    const revision = store.get('closed-queued-terminal')!.revision
    await store.syncOpen(['closed-queued-terminal'])
    await store.syncBackends(['closed-queued-terminal'], [])
    expect(store.get('closed-queued-terminal')!.revision).toBe(revision)

    const restarted = new SessionStore(directory)
    await restarted.initialize()
    await restarted.syncOpen(['closed-queued-terminal'])
    await restarted.syncBackends(['closed-queued-terminal'], [])

    expect(restarted.get('closed-queued-terminal')).toMatchObject({
      isOpen: true,
      interruption: { cause: 'queue-held' },
      queuedPrompts: [expect.objectContaining({ id: 'queued-prompt' })],
    })
    expect(restarted.isManagedOpen('closed-queued-terminal')).toBe(false)
  })

  it('grants boot recovery once the app sends work, or discovery lists an owner it queued work to', async () => {
    const { directory, store } = await createStore()
    const ids = ['sent', 'queued', 'answered', 'claimed', 'observed']
    await store.syncDiscovered(ids.map((id) => ({
      id,
      cwd: `/tmp/${id}`,
      title: id,
      updatedAt: '2026-07-22T00:00:00.000Z',
    })))
    await store.syncBackends(ids, [])
    const queued = {
      content: 'Queued from the app',
      createdAt: '2026-07-22T00:00:01.000Z',
    }

    await store.markTerminalPromptDispatched('sent', '2026-07-22T00:00:01.000Z', 'Sent to terminal')
    await store.enqueuePrompt('queued', { ...queued, id: 'queued-prompt' })
    await store.enqueueAnsweringPrompt('answered', { ...queued, id: 'answer-prompt' }, undefined)
    await store.claimTerminalRecovery('claimed')
    await store.update('observed', (session) => {
      session.activity = 'Observed in the terminal'
    })

    for (const id of ['sent', 'claimed']) expect(store.isManagedOpen(id)).toBe(true)
    // A queue write leaves the grant to the next pass whose snapshot lists the owner.
    for (const id of ['queued', 'answered']) expect(store.isManagedOpen(id)).toBe(false)
    await store.syncBackends(ids, [], undefined, (id) => id === 'queued' || id === 'answered')
    for (const id of ['queued', 'answered']) {
      expect(store.isManagedOpen(id)).toBe(true)
      expect(store.get(id)?.interruption).toBeUndefined()
    }
    expect(store.isManagedOpen('observed')).toBe(false)

    await store.syncOpen([])
    const restored = new SessionStore(directory)
    await restored.initialize()
    expect(restored.terminalRecoverySessions().map(({ id }) => id).sort()).toEqual(
      ['answered', 'claimed', 'queued', 'sent'],
    )
  })

  it('grants boot recovery with the receipt of a recovery resend to a discovered terminal', async () => {
    const { store } = await createStore()
    await store.syncDiscovered([{
      id: 'resent',
      cwd: '/tmp/resent',
      title: 'Resent',
      updatedAt: '2026-07-22T00:00:00.000Z',
    }])
    await store.syncBackends(['resent'], [])
    const failed = (await store.setFailedPrompt('resent', 'missing', 'Deploy it')).failedPrompt!
    await store.claimFailedPrompt('resent', failed, 'Deploy it', 'resend:receipt')
    expect(store.isManagedOpen('resent')).toBe(false)

    await store.acceptRecoveryResend('resent', 'resend:receipt')

    expect(store.recoveryResend('resent')?.accepted).toBe(true)
    expect(store.shouldRecoverTerminalSession('resent')).toBe(true)
  })

  it('does not grant boot recovery for work queued on a closed or SDK session', async () => {
    const { store } = await createStore()
    await store.syncDiscovered(['closed-terminal', 'history-sdk'].map((id) => ({
      id,
      cwd: `/tmp/${id}`,
      title: id,
      updatedAt: '2026-07-22T00:00:00.000Z',
    })))
    await store.syncBackends(['closed-terminal'], ['history-sdk'])
    await store.syncOpen([])

    for (const id of ['closed-terminal', 'history-sdk']) {
      await store.enqueuePrompt(id, {
        id: `${id}-prompt`,
        content: 'Queued while closed',
        createdAt: '2026-07-22T00:00:01.000Z',
      })
      await store.claimTerminalRecovery(id)
      expect(store.isManagedOpen(id)).toBe(false)
    }
  })

  it('streams and finishes an assistant message', async () => {
    const { store } = await createStore()
    await store.create({
      id: 'session-1',
      cwd: '/tmp/project',
      title: 'Project',
      updatedAt: '2026-07-22T00:00:00.000Z',
      status: 'idle',
      messages: [],
    })

    await store.addMessage('session-1', {
      id: 'message-1',
      role: 'assistant',
      content: '',
      createdAt: '2026-07-22T00:00:01.000Z',
      streaming: true,
    })

    store.streamMessage('session-1', 'message-1', 'Hello')
    store.streamMessage('session-1', 'message-1', ' world')
    await store.finishMessage('session-1', 'message-1')

    expect(store.get('session-1')?.messages[0]).toMatchObject({
      content: 'Hello world',
      streaming: false,
    })
  })

  it('keeps completed tool activities in conversation history', async () => {
    const { store } = await createStore()
    await store.create({
      id: 'session-1',
      cwd: '/tmp/project',
      title: 'Project',
      updatedAt: '2026-07-22T00:00:00.000Z',
      status: 'running',
      messages: [],
    })
    await store.startToolActivity(
      'session-1',
      'first',
      'Bash\n$ pnpm test',
      '2026-07-22T00:00:01.000Z',
    )
    await store.startToolActivity(
      'session-1',
      'second',
      'View\n/tmp/source.ts',
      '2026-07-22T00:00:02.000Z',
    )
    await store.finishToolActivity(
      'session-1',
      'second',
      false,
      '2026-07-22T00:00:03.000Z',
      'Permission denied',
    )
    await store.addMessage('session-1', {
      id: 'assistant',
      role: 'assistant',
      content: '',
      createdAt: '2026-07-22T00:00:03.000Z',
      streaming: true,
    })
    store.setMessageContent('session-1', 'assistant', 'Done')

    expect(store.get('session-1')?.messages).toEqual([
      expect.objectContaining({
        id: 'tool:first',
        activityStatus: 'completed',
      }),
      expect.objectContaining({
        id: 'tool:second',
        activityStatus: 'failed',
        activityResult: 'Permission denied',
        activityDurationMs: 1_000,
      }),
      expect.objectContaining({ id: 'assistant', content: 'Done' }),
    ])
  })

  it('moves a live task completion after its tool activity', async () => {
    const { store } = await createStore()
    await store.create({
      id: 'session-1',
      cwd: '/tmp/project',
      title: 'Project',
      updatedAt: '2026-07-22T00:00:00.000Z',
      status: 'running',
      messages: [],
    })
    await store.addMessage('session-1', {
      id: 'assistant',
      role: 'assistant',
      content: '',
      createdAt: '2026-07-22T00:00:01.000Z',
      streaming: true,
    })
    await store.startToolActivity(
      'session-1',
      'task',
      'Task Complete',
      '2026-07-22T00:00:02.000Z',
    )
    await store.finishTaskCompletion(
      'session-1',
      'task',
      '**Done.**',
      '2026-07-22T00:00:03.000Z',
      'assistant',
    )

    expect(store.get('session-1')?.messages).toEqual([
      {
        id: 'assistant',
        role: 'assistant',
        content: '**Done.**',
        createdAt: '2026-07-22T00:00:03.000Z',
        streaming: false,
        taskCompletion: {
          source: 'root-task-complete',
          toolCallId: 'task',
          completedAt: '2026-07-22T00:00:03.000Z',
        },
      },
    ])
  })

  it('keeps pending terminal requests waiting during transcript sync', async () => {
    const { store } = await createStore()
    await store.create({
      id: 'session-1',
      cwd: '/tmp/project',
      title: 'Project',
      updatedAt: '2026-07-22T00:00:00.000Z',
      status: 'running',
      messages: [],
    })

    await store.update('session-1', (session) => {
      session.pendingPermission = {
        requestId: 'terminal-permission:request',
        title: 'Run command',
        options: [],
      }
    })

    await store.replaceTranscript('session-1', [], 'running', 'Bash')

    expect(store.get('session-1')).toMatchObject({
      status: 'waiting',
      activity: 'Run command',
      pendingPermission: { requestId: 'terminal-permission:request' },
    })
  })

  it('replaces a transcript without copying the one it replaces', async () => {
    // A tmux session's transcript is replaced on every change to its log, and
    // copying the old one only to discard it cost as much as it was long.
    const { store } = await createStore()
    await store.create({
      id: 'session-1',
      cwd: '/tmp/project',
      title: 'Project',
      updatedAt: '2026-07-22T00:00:00.000Z',
      status: 'idle',
      messages: [
        { id: 'old', role: 'assistant', content: 'Old reply', createdAt: '2026-07-22T00:00:01.000Z' },
        { id: 'note', role: 'notice', content: 'Kept notice', createdAt: '2026-07-22T00:00:02.000Z' },
      ],
    })
    const clones = vi.spyOn(globalThis, 'structuredClone')

    const updated = await store.replaceTranscript(
      'session-1',
      (session) => [
        { id: 'new', role: 'assistant', content: 'New reply', createdAt: '2026-07-22T00:00:03.000Z' },
        ...session.messages.filter((message) => message.role === 'notice'),
      ],
      'idle',
    )

    expect(updated?.messages.map((message) => message.content)).toEqual(['New reply', 'Kept notice'])
    expect(store.get('session-1')?.messages.map((message) => message.content))
      .toEqual(['New reply', 'Kept notice'])
    const copied = clones.mock.calls.map(([value]) => JSON.stringify(value ?? null))
    expect(copied.filter((value) => value.includes('Old reply'))).toEqual([])
  })

  it('preserves a terminal dispatch that starts during transcript replacement', async () => {
    const { store } = await createStore()
    await store.create({
      id: 'session-1',
      cwd: '/tmp/project',
      title: 'Project',
      updatedAt: '2026-07-22T00:00:00.000Z',
      status: 'idle',
      messages: [],
    })
    const before = store.get('session-1')
    await store.markTerminalPromptDispatched(
      'session-1',
      '2026-07-22T00:00:02.000Z',
      'Sent to terminal',
    )

    const updated = await store.replaceTranscript(
      'session-1',
      [],
      'idle',
      undefined,
      undefined,
      undefined,
      false,
      undefined,
      undefined,
      undefined,
      false,
    )

    expect(updated).toMatchObject({
      status: 'running',
      activity: 'Sent to terminal',
      foregroundTurnActive: true,
    })
    expect(updated!.revision).toBeGreaterThan(before?.revision || 0)
  })

  it('quotes no notice for a replaced handoff whose start was already seen', async () => {
    const { store } = await createStore()
    await store.create({
      id: 'session-1', cwd: '/tmp/project', title: 'Project',
      updatedAt: '2026-07-22T00:00:00.000Z', status: 'idle', messages: [],
    })
    const handoff = (id: string, at: string) => ({
      id, dispatchedAt: at, content: `Synthetic ${id}`, handedAt: at, submitKey: 'queue' as const, keyAfter: '',
    })
    await store.markTerminalPromptDispatched('session-1', '2026-07-22T00:00:01.000Z', 'Sent', handoff('delivered', '2026-07-22T00:00:01.000Z'))
    await store.confirmTerminalHandoffStart('session-1', 'delivered', 'user.message-1')

    await store.markTerminalPromptDispatched('session-1', '2026-07-22T00:00:02.000Z', 'Sent', handoff('direct', '2026-07-22T00:00:02.000Z'))

    expect(store.get('session-1')?.messages.filter((message) => message.role === 'notice')).toEqual([])
    expect(store.terminalHandoff('session-1')).toMatchObject({ id: 'direct' })
  })

  it('does not clear a newer terminal dispatch with an older completion', async () => {
    const { store } = await createStore()
    await store.create({
      id: 'session-1',
      cwd: '/tmp/project',
      title: 'Project',
      updatedAt: '2026-07-22T00:00:00.000Z',
      status: 'idle',
      messages: [],
    })
    const older = '2026-07-22T00:00:01.000Z'
    const newer = '2026-07-22T00:00:02.000Z'
    await store.markTerminalPromptDispatched('session-1', older)
    await store.markTerminalPromptDispatched('session-1', newer)

    const updated = await store.clearQueueDispatch('session-1', older)

    expect(store.queueDispatchAt('session-1')).toBe(newer)
    expect(updated.status).toBe('running')
  })

  it('stores private session uploads and removes them on clear', async () => {
    const { store } = await createStore()
    await store.create({
      id: 'session-1',
      cwd: '/tmp/project',
      title: 'Project',
      updatedAt: '2026-07-22T00:00:00.000Z',
      status: 'idle',
      messages: [],
    })

    const upload = await store.saveUpload(
      'session-1',
      '../../statement.pdf',
      Buffer.from('financial data'),
    )

    expect(upload.name).toBe('statement.pdf')
    expect(await readFile(upload.path, 'utf8')).toBe('financial data')
    expect((await stat(upload.path)).mode & 0o777).toBe(0o600)

    await store.replaceWithClearedSession('session-1', 'session-2')
    await expect(stat(upload.path)).rejects.toMatchObject({ code: 'ENOENT' })

    await expect(
      store.saveUpload('__proto__', 'orphan.pdf', Buffer.from('data')),
    ).rejects.toThrow('Session __proto__ does not exist')

    const second = await store.saveUpload(
      'session-2',
      'second.pdf',
      Buffer.from('data'),
    )
    await store.remove('session-2')
    await expect(stat(second.path)).rejects.toMatchObject({ code: 'ENOENT' })
  })

  it.each(['clear', 'delete'] as const)(
    'removes inherited and current uploads after repeated recovery then %s',
    async (operation) => {
      const { store } = await createStore()
      await store.create({
        id: 'session-1', cwd: '/project', title: 'Project',
        updatedAt: '2026-09-09T00:00:00.000Z', status: 'error', messages: [],
      })
      const first = await store.saveUpload('session-1', 'first.txt', Buffer.from('first'))
      await store.replaceWithRecoveredSession(
        'session-1', 'session-2', 'provider-error', 0, false, 'Seed one',
      )
      const second = await store.saveUpload('session-2', 'second.txt', Buffer.from('second'))
      await store.replaceWithRecoveredSession(
        'session-2', 'session-3', 'provider-error', 0, false, 'Seed two',
      )
      const third = await store.saveUpload('session-3', 'third.txt', Buffer.from('third'))
      expect(store.get('session-3')).not.toHaveProperty('uploadOwnerIds')

      if (operation === 'clear') {
        await store.replaceWithClearedSession('session-3', 'session-4')
      } else {
        await store.remove('session-3')
      }

      await Promise.all([first, second, third].map((upload) =>
        expect(stat(upload.path)).rejects.toMatchObject({ code: 'ENOENT' })))
    },
  )

  it('keeps the whole ancestry of a session cleared many times', async () => {
    // A browser that was away long enough to miss dozens of clears is exactly
    // the one still holding the oldest id, and what it is holding has no
    // expiry of its own. Forgetting the far end of the lineage is what leaves
    // that draft with no way back to the session it belongs to.
    const { store } = await createStore()
    await store.create({
      id: 'session-0',
      cwd: '/tmp/project',
      title: 'Project',
      updatedAt: '2026-07-22T00:00:00.000Z',
      status: 'idle',
      messages: [],
    })

    for (let index = 0; index < 40; index += 1) {
      await store.replaceWithClearedSession(
        `session-${index}`,
        `session-${index + 1}`,
      )
    }

    const latest = store.get('session-40')
    expect(latest?.replacedSessionIds).toHaveLength(40)
    // The very first id is still reachable from the newest session.
    expect(latest?.replacedSessionIds?.[0]).toBe('session-0')
  })

  it('resets interrupted transient state when reloaded', async () => {
    const { directory, store } = await createStore()
    await store.create({
      id: 'session-1',
      cwd: '/tmp/project',
      title: 'Project',
      updatedAt: '2026-07-22T00:00:00.000Z',
      status: 'running',
      activity: 'Thinking',
      messages: [
        {
          id: 'message-1',
          role: 'assistant',
          content: 'Partial',
          createdAt: '2026-07-22T00:00:01.000Z',
          streaming: true,
        },
      ],
    })
    const reloaded = new SessionStore(directory)
    await reloaded.initialize()

    expect(reloaded.get('session-1')).toMatchObject({
      status: 'idle',
      activity: undefined,
      messages: [{ streaming: false }],
    })
  })

  it('keeps managed SDK and missing terminal records open independently of their process', async () => {
    const { directory, store } = await createStore()
    await store.create(
      {
        id: 'managed-sdk-session',
        cwd: '/tmp/project',
        title: 'Managed SDK project',
        updatedAt: '2026-07-22T00:00:00.000Z',
        status: 'idle',
        isOpen: true,
        messages: [],
      },
      { managedOpen: true, backend: 'sdk' },
    )
    await store.create(
      {
        id: 'managed-terminal-session',
        cwd: '/tmp/project',
        title: 'Managed terminal project',
        updatedAt: '2026-07-22T00:00:00.000Z',
        status: 'idle',
        isOpen: true,
        messages: [],
      },
      { managedOpen: true, backend: 'terminal' },
    )

    const reloaded = new SessionStore(directory)
    await reloaded.initialize()
    await reloaded.syncOpen([])

    expect(reloaded.get('managed-sdk-session')).toMatchObject({
      isOpen: true,
    })
    expect(reloaded.get('managed-terminal-session')).toMatchObject({
      isOpen: true,
      interruption: { cause: 'terminal-stopped' },
    })
    expect(reloaded.get('managed-sdk-session')).not.toHaveProperty('managedOpen')
  })

  it('discovers sessions without replacing locally stored history', async () => {
    const { store } = await createStore()
    await store.create({
      id: 'existing',
      cwd: '/tmp/old-project',
      title: 'Old title',
      updatedAt: '2026-07-21T00:00:00.000Z',
      status: 'idle',
      messages: [
        {
          id: 'message-1',
          role: 'user',
          content: 'Keep me',
          createdAt: '2026-07-21T00:00:00.000Z',
        },
      ],
    })
    await store.create({
      id: 'stale',
      cwd: '/tmp/deleted-project',
      title: 'Deleted elsewhere',
      updatedAt: '2026-07-21T00:00:00.000Z',
      status: 'idle',
      messages: [],
    })

    await store.syncDiscovered([
      {
        id: 'existing',
        cwd: '/tmp/project',
        title: 'Updated title',
        updatedAt: '2026-07-22T00:00:00.000Z',
      },
      {
        id: 'discovered',
        cwd: '/tmp/another-project',
        title: 'Discovered session',
        updatedAt: '2026-07-22T01:00:00.000Z',
      },
    ])

    expect(store.get('existing')).toMatchObject({
      cwd: '/tmp/project',
      title: 'Updated title',
      messages: [{ content: 'Keep me' }],
    })
    expect(store.get('discovered')).toMatchObject({
      title: 'Discovered session',
      messages: [],
    })
    expect(store.get('stale')).toMatchObject({
      title: 'Deleted elsewhere',
      messages: [],
    })
  })

  it('does not revise or persist unchanged discovery metadata at scale', async () => {
    const { directory, store } = await createStore()
    const discovered = Array.from({ length: 128 }, (_unused, index) => ({
      id: `session-${index}`,
      cwd: `/tmp/project-${index}`,
      title: `Project ${index}`,
      updatedAt: '2026-07-22T00:00:00.000Z',
    }))
    await Promise.all(discovered.map((session) =>
      store.create({
        ...session,
        status: 'idle',
        isOpen: false,
        messages: [],
      }, { backend: 'sdk' }),
    ))
    const statePath = path.join(directory, 'state.json')
    const before = await readFile(statePath, 'utf8')
    const revisions = new Map(
      store.list().map((session) => [session.id, session.revision]),
    )

    await store.syncDiscovered(discovered)
    await store.syncBackends([], discovered.map((session) => session.id))
    await store.syncOpen([])

    expect(await readFile(statePath, 'utf8')).toBe(before)
    expect(
      store.list().map((session) => [session.id, session.revision]),
    ).toEqual([...revisions])
  })

  it('revises only sessions whose discovered ownership metadata changes', async () => {
    const { store } = await createStore()
    for (const id of ['unchanged', 'changed']) {
      await store.create({
        id,
        cwd: '/tmp/project',
        title: 'Project',
        updatedAt: '2026-07-22T00:00:00.000Z',
        status: 'idle',
        isOpen: false,
        messages: [],
      }, { backend: 'sdk' })
    }
    const unchangedRevision = store.get('unchanged')!.revision!
    const changedRevision = store.get('changed')!.revision!

    await store.syncDiscovered([
      {
        id: 'unchanged',
        cwd: '/tmp/project',
        title: 'Project',
        updatedAt: '2026-07-22T00:00:00.000Z',
      },
      {
        id: 'changed',
        cwd: '/tmp/next-project',
        title: 'Next project',
        updatedAt: '2026-07-23T00:00:00.000Z',
      },
    ])

    expect(store.get('unchanged')?.revision).toBe(unchangedRevision)
    expect(store.get('changed')).toMatchObject({
      cwd: '/tmp/next-project',
      title: 'Next project',
      updatedAt: '2026-07-23T00:00:00.000Z',
      revision: changedRevision + 1,
    })

    await store.syncBackends(['changed'], [])
    const terminalRevision = store.get('changed')!.revision!
    expect(store.get('changed')).toMatchObject({
      isOpen: true,
    })
    expect(store.backend('changed')).toBe('terminal')
    expect(store.isManagedOpen('changed')).toBe(false)
    expect(store.get('unchanged')?.revision).toBe(unchangedRevision)

    await store.syncOpen(['changed'])
    expect(store.get('changed')?.revision).toBe(terminalRevision)
    await store.syncOpen([])
    expect(store.get('changed')).toMatchObject({
      isOpen: false,
      revision: terminalRevision + 1,
    })
  })

  it('preserves a custom title across discovery and reloads', async () => {
    const { directory, store } = await createStore()
    await store.create({
      id: 'custom-title',
      cwd: '/tmp/project',
      title: 'Generated title',
      updatedAt: '2026-07-22T00:00:00.000Z',
      status: 'idle',
      messages: [],
    })
    await store.renameSession('custom-title', 'My project')
    await store.syncDiscovered([
      {
        id: 'custom-title',
        cwd: '/tmp/project',
        title: 'New generated title',
        updatedAt: '2026-07-23T00:00:00.000Z',
      },
    ])
    const reloaded = new SessionStore(directory)
    await reloaded.initialize()

    expect(reloaded.get('custom-title')).toMatchObject({
      title: 'My project',
    })
    expect(reloaded.get('custom-title')).not.toHaveProperty('customTitle')
  })

  it.each(['interrupted', 'archived'] as const)('refuses queue rewrites and context-brief claims on an %s record', async (state) => {
    const { store } = await createStore()
    await store.create({
      id: 'retained', cwd: '/tmp/project', title: 'Retained', updatedAt: '2026-07-25T01:00:00.000Z',
      status: 'idle', messages: [],
    })
    for (const id of ['first', 'second']) {
      await store.enqueuePrompt('retained', { id, content: id, createdAt: '2026-07-25T01:00:01.000Z' })
    }
    await store.update('retained', (session) => {
      Object.assign(session, { recoverySeed: { prompt: 'Brief', state: 'pending' } })
      if (state === 'archived') Object.assign(session, { isOpen: false, archivedAt: '2026-07-26T00:00:00.000Z' })
    })
    if (state === 'interrupted') await store.markInterrupted('retained', 'terminal-stopped')
    const refused = { statusCode: 409, message: expect.stringMatching(/Reopen/) }
    await expect(store.removeQueuedPrompt('retained', 'first')).rejects.toMatchObject(refused)
    await expect(store.updateQueuedPrompt('retained', 'first', 'Rewritten')).rejects.toMatchObject(refused)
    await expect(store.reorderQueuedPrompts('retained', ['second', 'first'])).rejects.toMatchObject(refused)
    await expect(store.claimRecoverySeed('retained', 'Brief')).rejects.toMatchObject(refused)
    expect(store.get('retained')?.queuedPrompts?.map((prompt) => prompt.content)).toEqual(['first', 'second'])
    expect(store.recoverySeed('retained')).toMatchObject({ state: 'pending' })
  })

  it.each(['interrupted', 'archived'] as const)('refuses every queue-head claim on an %s record and keeps the FIFO', async (state) => {
    const { store } = await createStore()
    await store.create({
      id: 'retained', cwd: '/tmp/project', title: 'Retained', updatedAt: '2026-07-25T01:00:00.000Z',
      status: 'idle', messages: [],
    })
    const queued = ['first', 'second'].map((id) => ({ id, content: id, createdAt: '2026-07-25T01:00:01.000Z' }))
    for (const prompt of queued) await store.enqueuePrompt('retained', prompt)
    if (state === 'interrupted') await store.markInterrupted('retained', 'terminal-stopped')
    else await store.update('retained', (session) => { session.archivedAt = '2026-07-26T00:00:00.000Z' })
    const refused = { statusCode: 409, message: expect.stringMatching(/Reopen/) }
    await expect(store.claimTerminalQueuedPrompt('retained', queued[0], () => true)).rejects.toMatchObject(refused)
    await expect(store.reserveQueuedPrompt('retained', () => true)).rejects.toMatchObject(refused)
    await expect(store.shiftQueuedPrompt('retained')).rejects.toMatchObject(refused)
    expect(store.get('retained')?.queuedPrompts).toEqual(queued)
    expect(store.terminalQueueDispatch('retained')).toBeUndefined()
    expect(store['state'].sessions.retained?.queuedPromptReservation).toBeUndefined()
  })

  it('persists queued prompts and removes a selected entry', async () => {
    const { directory, store } = await createStore()
    await store.create({
      id: 'queued-session',
      cwd: '/tmp/project',
      title: 'Queued project',
      updatedAt: '2026-07-25T01:00:00.000Z',
      status: 'running',
      messages: [],
    })
    await store.enqueuePrompt('queued-session', {
      id: 'first',
      content: 'First prompt',
      createdAt: '2026-07-25T01:00:01.000Z',
    })
    await store.enqueuePrompt('queued-session', {
      id: 'second',
      content: 'Second prompt',
      createdAt: '2026-07-25T01:00:02.000Z',
    })

    const removed = await store.removeQueuedPrompt('queued-session', 'first')
    await store.markTerminalPromptDispatched(
      'queued-session',
      '2026-07-25T01:00:03.000Z',
    )
    const reloaded = new SessionStore(directory)
    await reloaded.initialize()

    expect(removed.prompt?.content).toBe('First prompt')
    expect(reloaded.get('queued-session')).toMatchObject({
      status: 'running',
      queuedCount: 1,
      queuedPrompts: [{ id: 'second', content: 'Second prompt' }],
    })
    expect(reloaded.queueDispatchAt('queued-session')).toBe(
      '2026-07-25T01:00:03.000Z',
    )

    await reloaded.clearUntrackedTerminalDispatch(
      'queued-session',
      'older-dispatch',
    )
    expect(reloaded.get('queued-session')?.status).toBe('running')
    await reloaded.clearUntrackedTerminalDispatch(
      'queued-session',
      '2026-07-25T01:00:03.000Z',
    )
    expect(reloaded.get('queued-session')?.status).toBe('idle')
    expect(reloaded.queueDispatchAt('queued-session')).toBeUndefined()
  })

  it('keeps only currently active sessions open', async () => {
    const { store } = await createStore()
    for (const id of ['running', 'stopped']) {
      await store.create({
        id,
        cwd: `/tmp/${id}`,
        title: id,
        updatedAt: '2026-07-22T00:00:00.000Z',
        status: 'idle',
        isOpen: true,
        messages: [],
      })
    }

    await store.syncOpen(['running'])

    expect(store.get('running')?.isOpen).toBe(true)
    expect(store.get('stopped')?.isOpen).toBe(false)
  })

  it('leaves the queue alone when recording a failed prompt cannot be written', async () => {
    const { directory, store } = await createStore()
    await store.create({
      id: 'session-failed',
      cwd: '/tmp/project',
      title: 'Project',
      updatedAt: '2026-07-22T00:00:00.000Z',
      status: 'idle',
      messages: [],
    })
    await store.enqueuePrompt('session-failed', {
      id: 'prompt-1',
      content: 'Deploy it',
      createdAt: '2026-07-22T00:00:01.000Z',
    })
    const queued = store.get('session-failed')?.queuedPrompts?.[0]
    expect(queued).toBeDefined()

    const blockedWrite = path.join(directory, 'state.json.tmp')
    await mkdir(blockedWrite)

    // The caller reports the send as unrecovered when this rejects. Leaving
    // the queue entry removed and the prompt recorded as needing recovery
    // handed the reader a draft while the queued copy was still on disk, and
    // a restart delivered it beside the draft.
    await expect(
      store.setFailedPrompt('session-failed', queued!.id, 'Deploy it'),
    ).rejects.toThrow(/EISDIR/)

    await rm(blockedWrite, { recursive: true })
    const after = store.get('session-failed')
    expect(after?.failedPrompt).toBeUndefined()
    expect(after?.queuedPrompts?.map((prompt) => prompt.id)).toEqual([
      queued!.id,
    ])
    expect(after?.queuedCount).toBe(1)
  })

  it('keeps the failed prompt when clearing it cannot be written', async () => {
    const { directory, store } = await createStore()
    await store.create({
      id: 'session-clear',
      cwd: '/tmp/project',
      title: 'Project',
      updatedAt: '2026-07-22T00:00:00.000Z',
      status: 'idle',
      messages: [],
    })
    await store.setFailedPrompt('session-clear', 'missing', 'Deploy it')

    const blockedWrite = path.join(directory, 'state.json.tmp')
    await mkdir(blockedWrite)

    // A submission that had already succeeded was reported as failed and
    // handed back as a draft, while the marker stayed on disk to be found
    // again after a restart and delivered a second time.
    await expect(store.clearFailedPrompt('session-clear')).rejects.toThrow(
      /EISDIR/,
    )

    await rm(blockedWrite, { recursive: true })
    expect(store.get('session-clear')?.failedPrompt?.content).toBe('Deploy it')
  })

  describe('Skip it on a held queue (#1052)', () => {
    async function held(uncertain = false) {
      const { store } = await createStore()
      await store.create({
        id: 'held', cwd: '/tmp/project', title: 'Project',
        updatedAt: '2026-07-22T00:00:00.000Z', status: 'idle', messages: [],
      })
      for (const id of ['failed', 'behind']) {
        await store.enqueuePrompt('held', { id, content: `${id} text`, createdAt: '2026-07-22T00:00:01.000Z' })
      }
      await store.setFailedPrompt('held', 'failed', 'Ship ``` it', uncertain)
      return { store, failedAt: store.get('held')!.failedPrompt!.failedAt }
    }

    it('drops the failure it names, quotes its text, and leaves the queue behind it', async () => {
      const { store, failedAt } = await held()
      const skipped = await store.skipFailedPrompt('held', failedAt)
      expect(skipped.failedPrompt).toBeUndefined()
      expect(skipped.queuedPrompts?.map((prompt) => prompt.id)).toEqual(['behind'])
      const notice = skipped.messages.at(-1)!
      expect(notice.role).toBe('notice')
      expect(notice.content).toBe(
        'You skipped a message that was not sent. Its text, in case you need it:\n\n````text\nShip ``` it\n````',
      )
      // A provider transcript replacing the conversation keeps the notice.
      await store.replaceMessages('held', [])
      expect(store.get('held')?.messages.map((message) => message.id)).toEqual([notice.id])
    })

    it('quotes a text with more backtick runs than a call takes arguments', () => {
      const text = 'a`'.repeat(200_000)
      expect(skippedMessageNotice(text, false).endsWith(`\n${text}\n\`\`\``)).toBe(true)
    })

    it('says a skipped message may already have arrived when its delivery was unconfirmed', async () => {
      const { store, failedAt } = await held(true)
      const skipped = await store.skipFailedPrompt('held', failedAt)
      expect(skipped.messages.at(-1)?.content).toMatch(/^You skipped a message that may already have arrived\./)
    })

    it('refuses a failure somebody has already answered, and changes nothing', async () => {
      const { store, failedAt } = await held()
      await expect(store.skipFailedPrompt('held', 'another failure')).rejects.toMatchObject({ statusCode: 409 })
      await store.clearFailedPrompt('held')
      await expect(store.skipFailedPrompt('held', failedAt)).rejects.toMatchObject({ statusCode: 409 })
      expect(store.get('held')?.messages).toEqual([])
      expect(store.get('held')?.queuedPrompts?.map((prompt) => prompt.id)).toEqual(['behind'])
    })

    it('settles an error status so the queue can drain, and keeps a running turn running', async () => {
      for (const running of [false, true]) {
        const { store, failedAt } = await held()
        await store.update('held', (session) => { session.status = 'error' })
        expect((await store.skipFailedPrompt('held', failedAt, running)).status).toBe(running ? 'running' : 'idle')
      }
    })

    it.each(['interrupted', 'archived', 'closed'] as const)('refuses on a retained record (%s)', async (state) => {
      const { store, failedAt } = await held()
      if (state === 'interrupted') await store.markInterrupted('held', 'terminal-stopped')
      else await store.update('held', (session) => {
        if (state === 'archived') session.archivedAt = '2026-07-26T00:00:00.000Z'
        else session.closedAt = '2026-07-26T00:00:00.000Z'
      })
      await expect(store.skipFailedPrompt('held', failedAt)).rejects.toMatchObject({ statusCode: 409, message: expect.stringMatching(/Reopen/) })
      expect(store['state'].sessions.held?.failedPrompt?.failedAt).toBe(failedAt)
    })

    // The hub's list and the client's (src/queue-hold.ts) are the same: the
    // line never offers a Skip the hub refuses as still delivering.
    it.each([
      ['a recovery brief', () => ({ recoverySeed: { prompt: 'Brief', state: 'pending' } })],
      ['a claimed terminal head', (startedAt: string, prompt: object) => ({ terminalQueueDispatch: { id: 'claim', startedAt, prompt } })],
      ['an SDK admission', (startedAt: string, prompt: object) => ({ sdkQueueAdmission: { assistantId: 'a', userId: 'u', startedAt, prompt } })],
      ['a dispatch intent', (startedAt: string) => ({
        queuedDispatch: { promptId: 'behind', attemptId: 'attempt', state: 'uncertain', content: 'behind text', startedAt },
      })],
    ] as const)('refuses while %s is still settling, and the client shows no hold', async (_, delivering) => {
      const { store, failedAt } = await held()
      expect(queueHold(store.get('held')!)).toMatchObject({ acknowledges: failedAt })
      const prompt = store.get('held')!.queuedPrompts![0]
      // Started after the failure, so the projection keeps it and the client's list decides.
      await store.update('held', (session) => { Object.assign(session, delivering('2026-07-22T00:00:09.000Z', prompt)) })
      expect(store.get('held')!.failedPrompt?.failedAt).toBe(failedAt)
      expect(queueHold(store.get('held')!)).toBeUndefined()
      await expect(store.skipFailedPrompt('held', failedAt)).rejects.toMatchObject({ statusCode: 409 })
      expect(store['state'].sessions.held?.failedPrompt?.failedAt).toBe(failedAt)
    })

    it('refuses while the queue head it names is still being delivered, as clearing it is', async () => {
      const { store } = await createStore()
      await store.create({
        id: 'delivering', cwd: '/tmp/project', title: 'Project',
        updatedAt: '2026-07-22T00:00:00.000Z', status: 'idle', messages: [],
      })
      for (const id of ['head', 'behind']) {
        await store.enqueuePrompt('delivering', { id, content: `${id} text`, createdAt: '2026-07-22T00:00:01.000Z' })
      }
      const { dispatch } = await store.claimTerminalQueuedPrompt(
        'delivering', store.get('delivering')!.queuedPrompts![0], () => true,
      )
      await expect(store.skipFailedPrompt('delivering', dispatch.startedAt)).rejects.toMatchObject({ statusCode: 409 })
      expect(store['state'].sessions.delivering?.failedPrompt?.failedAt).toBe(dispatch.startedAt)
      expect(store.get('delivering')?.messages).toEqual([])
    })
  })

  it('persists every mutation in a burst that shares one write', async () => {
    const { directory, store } = await createStore()
    await store.create({
      id: 'session-burst',
      cwd: '/tmp/project',
      title: 'Project',
      updatedAt: '2026-07-22T00:00:00.000Z',
      status: 'idle',
      messages: [],
    })

    await Promise.all(
      Array.from({ length: 25 }, (_unused, index) =>
        store.addMessage('session-burst', {
          id: `message-${index}`,
          role: 'assistant',
          content: `chunk ${index}`,
          createdAt: '2026-07-22T00:00:01.000Z',
        }),
      ),
    )

    const persisted = JSON.parse(
      await readFile(path.join(directory, 'state.json'), 'utf8'),
    ) as {
      sessions: Record<string, { messages: { id: string }[] }>
    }
    expect(persisted.sessions['session-burst'].messages).toHaveLength(25)
  })

  it('refuses a write that arrives after it has been closed', async () => {
    const { directory, store } = await createStore()
    await store.create({
      id: 'session-late',
      cwd: '/tmp/project',
      title: 'Project',
      updatedAt: '2026-07-22T00:00:00.000Z',
      status: 'idle',
      messages: [],
    })

    await store.close()
    // What a caller does once stopping has resolved: the directory is its own
    // again. A prompt still finishing writes from its own completion path, and
    // that write is not held by whoever stopped the service.
    await rm(directory, { recursive: true, force: true })

    await expect(
      store.renameSession('session-late', 'Renamed after closing'),
    ).rejects.toThrow('Session store is closed')
    await store.flush()
    expect(store.get('session-late')?.title).toBe('Project')
    expect(existsSync(directory)).toBe(false)
  })

  // Stop holds the hub's queue until the reader lets it go (#1170).
  describe('a queue Stop holds', () => {
    const queued = async (ids = ['first', 'second']) => {
      const { directory, store } = await createStore()
      await store.create({
        id: 'stopped', cwd: directory, title: 'Stopped', status: 'running',
        updatedAt: '2026-07-22T00:00:00.000Z', messages: [],
      })
      for (const id of ids) {
        await store.enqueuePrompt('stopped', { id, content: `Synthetic ${id}`, createdAt: '2026-07-22T00:00:01.000Z' })
      }
      return { directory, store }
    }
    const marks = (store: SessionStore) => store.get('stopped')!.queuedPrompts!.map((prompt) => prompt.stoppedAt)

    it('marks every waiting message, and a Send no longer waits behind them', async () => {
      const { store } = await queued()
      expect(queueWaitsForSend(store.get('stopped')!)).toBe(true)

      const held = await store.holdQueueAtStop('stopped')

      const at = held?.queuedPrompts?.[0]?.stoppedAt
      expect(at).toEqual(expect.any(String))
      expect(marks(store)).toEqual([at, at])
      expect(queueStoppedAt(store.get('stopped')!)).toBe(at)
      expect(queueWaitsForSend(store.get('stopped')!)).toBe(false)
    })

    it('writes nothing when nothing is waiting or claimed', async () => {
      const { store } = await queued([])
      const revision = store.get('stopped')!.revision

      await expect(store.holdQueueAtStop('stopped')).resolves.toBeUndefined()

      expect(store.get('stopped')!.revision).toBe(revision)
      expect(store.get('stopped')!.queuedPrompts ?? []).toEqual([])
    })

    it('marks a head already claimed, so a refused delivery puts it back held', async () => {
      const { store } = await queued(['head'])
      await store.update('stopped', (session) => { session.status = 'idle' })
      const { dispatch } = await store.claimTerminalQueuedPrompt('stopped', store.get('stopped')!.queuedPrompts![0], () => true)
      expect(store.get('stopped')!.queuedPrompts).toEqual([])

      const held = await store.holdQueueAtStop('stopped')
      expect(held).toBeDefined()
      await store.settleTerminalQueuedPrompt('stopped', dispatch.id, { kind: 'failed', uncertain: false })

      const at = store['state'].sessions.stopped!.terminalQueueDispatch
      expect(at).toBeUndefined()
      expect(store.get('stopped')!.queuedPrompts).toEqual([expect.objectContaining({ id: 'head', stoppedAt: expect.any(String) })])
      expect(queueWaitsForSend(store.get('stopped')!)).toBe(false)
    })

    it('refuses to claim a held head, as when Stop lands between the check and the claim', async () => {
      const { store } = await queued(['head'])
      await store.update('stopped', (session) => { session.status = 'idle' })
      const head = store.get('stopped')!.queuedPrompts![0]
      await store.holdQueueAtStop('stopped')

      await expect(store.claimTerminalQueuedPrompt('stopped', head, () => true)).rejects.toMatchObject({ statusCode: 409 })
      expect(store.get('stopped')!.queuedPrompts).toEqual([expect.objectContaining({ id: 'head' })])
    })

    it('holds a later Queue too, while what must go first goes in at the head, unmarked', async () => {
      const { store } = await queued(['first'])
      await store.holdQueueAtStop('stopped')
      const at = queueStoppedAt(store.get('stopped')!)

      await store.enqueuePrompt('stopped', { id: 'later', content: 'Synthetic later', createdAt: '2026-07-22T00:00:02.000Z' })
      expect(marks(store)).toEqual([at, at])

      await store.enqueuePrompt('stopped', { id: 'steer', content: 'Synthetic steer', createdAt: '2026-07-22T00:00:03.000Z', steer: true }, true)
      expect(store.get('stopped')!.queuedPrompts!.map((prompt) => [prompt.id, prompt.stoppedAt]))
        .toEqual([['steer', undefined], ['first', at], ['later', at]])
      expect(queueWaitsForSend(store.get('stopped')!)).toBe(true)
    })

    it('puts a steer, a model switch and an identified Send before the held messages, unmarked', async () => {
      const { store } = await queued(['first'])
      await store.update('stopped', (session) => { session.status = 'idle' })
      await store.holdQueueAtStop('stopped')
      const at = queueStoppedAt(store.get('stopped')!)

      await store.enqueuePrompt('stopped', { id: 'model', content: '/model fixture-model', createdAt: '2026-07-22T00:00:02.000Z', command: true })
      await store.enqueuePrompt('stopped', { id: 'steer', content: 'Synthetic steer', createdAt: '2026-07-22T00:00:03.000Z', steer: true })
      await store.acceptIdentifiedPrompt('stopped', 'synthetic-send', 'Synthetic send', false)
      await store.acceptIdentifiedPrompt('stopped', 'synthetic-queue', 'Synthetic queue', true)

      expect(store.get('stopped')!.queuedPrompts!.map((prompt) => [prompt.content, prompt.stoppedAt])).toEqual([
        ['/model fixture-model', undefined], ['Synthetic steer', undefined], ['Synthetic send', undefined],
        ['Synthetic first', at], ['Synthetic queue', at],
      ])
      expect(queueStoppedAt(store.get('stopped')!)).toBe(at)
      expect(queueWaitsForSend(store.get('stopped')!)).toBe(true)
    })

    it('keeps its marks when the queue is reordered or its head deleted', async () => {
      const { store } = await queued(['first', 'second', 'third'])
      await store.holdQueueAtStop('stopped')
      const at = queueStoppedAt(store.get('stopped')!)

      await store.reorderQueuedPrompts('stopped', ['third', 'first', 'second'])
      expect(queueStoppedAt(store.get('stopped')!)).toBe(at)
      await store.removeQueuedPrompt('stopped', 'third')
      expect(queueStoppedAt(store.get('stopped')!)).toBe(at)
      expect(marks(store)).toEqual([at, at])
    })

    it('lets go of the marks through a reorder naming its Stop, and refuses an older Stop', async () => {
      const { store } = await queued()
      await store.holdQueueAtStop('stopped')
      const older = queueStoppedAt(store.get('stopped')!)!
      await new Promise((resolve) => setTimeout(resolve, 2))
      await store.holdQueueAtStop('stopped')
      const latest = queueStoppedAt(store.get('stopped')!)!
      expect(latest).not.toBe(older)

      await expect(store.reorderQueuedPrompts('stopped', ['first', 'second'], older)).rejects.toMatchObject({ statusCode: 409 })
      expect(marks(store)).toEqual([latest, latest])

      await store.reorderQueuedPrompts('stopped', ['first', 'second'], latest)
      expect(marks(store)).toEqual([undefined, undefined])
      expect(queueWaitsForSend(store.get('stopped')!)).toBe(true)
    })

    it('survives a release that does not know the mark, which saves the session as it is', async () => {
      const { directory, store } = await queued(['first'])
      await store.holdQueueAtStop('stopped')
      const at = queueStoppedAt(store.get('stopped')!)
      await store.close()
      const filename = path.join(directory, 'state.json')
      const saved = JSON.parse(await readFile(filename, 'utf8'))
      expect(saved.sessions.stopped.queuedPrompts[0].stoppedAt).toBe(at)
      // 3.19.x renames the session and writes it back with the field it ignores.
      saved.sessions.stopped.title = 'Renamed by an older release'
      await writeFile(filename, JSON.stringify(saved))

      const reopened = new SessionStore(directory)
      await reopened.initialize()
      expect(reopened.get('stopped')?.title).toBe('Renamed by an older release')
      expect(queueStoppedAt(reopened.get('stopped')!)).toBe(at)
      await reopened.close()
    })
  })
})

describe('SessionStore transcript windows', () => {
  const at = '2026-11-24T00:00:00.000Z'
  const line = (index: number): ChatMessage => ({
    id: `m${index}`, role: 'assistant', content: `line ${index}`, createdAt: at,
  })
  const ids = (messages: readonly ChatMessage[] | undefined) => messages?.map((message) => message.id)

  it('reads the latest window without copying the rest of the transcript', async () => {
    const { store } = await createStore()
    const messages = Array.from({ length: 1_000 }, (_, index) => line(index))
    messages[10] = { ...messages[10], role: 'activity', activityStatus: 'running' }
    await store.create({ id: 'long', cwd: '/project', title: 'Long', updatedAt: at, status: 'idle', messages })
    const copied: number[] = []
    const clone = globalThis.structuredClone
    vi.spyOn(globalThis, 'structuredClone').mockImplementation((value, options) => {
      const held = value as { messages?: unknown[]; archivedMessages?: unknown[] } | unknown[]
      copied.push(Array.isArray(held)
        ? held.length
        : (held?.messages?.length ?? 0) + (held?.archivedMessages?.length ?? 0))
      return clone(value, options)
    })

    const window = store.get('long', { window: 50 })!
    const read = await store.readAfterWrites('long', { window: 50 })

    expect(window).toMatchObject({ messagesStart: 950, messagesTotal: 1_000 })
    expect(ids(window.messages)).toEqual(ids(messages.slice(950)))
    expect(ids(window.carriedMessages)).toEqual(['m10'])
    expect(read).toEqual(window)
    expect(Math.max(...copied)).toBeLessThanOrEqual(50)
    // A copy all the same: what a reader does with it changes nothing kept.
    window.messages[0].content = 'changed'
    expect(store.get('long', { window: 50 })!.messages[0].content).toBe('line 950')
    expect(store.get('long')!.messages).toHaveLength(1_000)
  })

  it('pages older messages across recovered history, only where the boundary still is', async () => {
    const { store } = await createStore()
    await store.create({
      id: 'before', cwd: '/project', title: 'Recovered', updatedAt: at, status: 'idle',
      messages: [line(0), line(1), line(2)],
    }, { backend: 'sdk', managedOpen: true })
    await store.replaceWithRecoveredSession('before', 'after', 'provider-error', 1, true, 'Seed')
    await store.replaceTranscript('after', [line(3), line(4)], 'idle')
    const whole = store.get('after')!.messages
    const last = whole.length - 1

    expect(store.readMessages('after', { before: last, beforeId: whole[last].id, limit: 3 })).toEqual({
      messages: whole.slice(last - 3, last), messagesStart: last - 3, messagesTotal: whole.length,
    })
    expect(() => store.readMessages('after', { before: last, beforeId: 'm0', limit: 3 }))
      .toThrow(expect.objectContaining({ statusCode: 409 }))
    expect(store.readMessages('missing', { before: 1, beforeId: 'm1', limit: 3 })).toBeUndefined()
  })
})
