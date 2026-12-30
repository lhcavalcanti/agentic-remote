import { EventEmitter } from 'node:events'
import { mkdir, mkdtemp, readFile, rename, rm, rmdir, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import type { PushSubscription, RequestOptions } from 'web-push'
import * as webPush from 'web-push'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { HubEvent, ManagedSession } from '../shared/contracts.js'
import type { ManagerEvent } from '../shared/manager.js'
import type { NotificationScope } from '../shared/notifications.js'
import { PushNotificationService } from './push-notification-service.js'

const directories: string[] = []

afterEach(async () => {
  await Promise.all(
    directories.splice(0).map((directory) =>
      rm(directory, { recursive: true, force: true }),
    ),
  )
})

function pushSubscriptionFor(name: string): PushSubscription {
  return {
    endpoint: `https://push.example.test/${name}`,
    keys: { p256dh: `${name}-key`, auth: `${name}-auth` },
  }
}

async function pushFixture() {
  const directory = await mkdtemp(path.join(tmpdir(), 'push-service-test-'))
  directories.push(directory)
  const sender = vi.fn(async (_subscription: PushSubscription, _payload?: string | Buffer | null) => ({
    statusCode: 201, headers: {}, body: '',
  }))
  const service = new PushNotificationService(directory, sender)
  await service.initialize()
  return { directory, sender, service }
}

async function legacySnapshot(directory: string) {
  const snapshot = JSON.parse(await readFile(path.join(directory, 'push-notifications.json'), 'utf8')) as {
    version: number
    subscriptions: PushSubscription[]
    mutedSessions: string[]
  }
  // An older hub accepts only this version at this path.
  expect(snapshot.version).toBe(1)
  return snapshot
}

async function openRollbackSnapshot(
  directory: string,
  sender: NonNullable<ConstructorParameters<typeof PushNotificationService>[1]>,
) {
  const rollbackDirectory = await mkdtemp(path.join(tmpdir(), 'push-service-rollback-'))
  directories.push(rollbackDirectory)
  await writeFile(path.join(rollbackDirectory, 'push-notifications.json'), JSON.stringify(await legacySnapshot(directory)))
  const service = new PushNotificationService(rollbackDirectory, sender)
  await service.initialize()
  return service
}

describe('PushNotificationService', () => {
  it('notifies alerts that ask for it, and only those errors', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'push-service-alert-test-'))
    directories.push(directory)
    const sender = vi.fn(
      async (
        _subscription: PushSubscription,
        _payload?: string | Buffer | null,
        _options?: RequestOptions,
      ) => ({ statusCode: 201, headers: {}, body: '' }),
    )
    const service = new PushNotificationService(directory, sender)
    await service.initialize()
    await service.subscribe({
      endpoint: 'https://push.example.test/subscription',
      expirationTime: null,
      keys: { p256dh: 'public-key', auth: 'auth-key' },
    })
    const events = new EventEmitter<{ event: [HubEvent] }>()
    await service.attach(events)

    events.emit('event', { type: 'error', computerId: 'computer', message: 'A send failed' })
    events.emit('event', {
      type: 'error',
      computerId: 'computer',
      message: 'Copilot CLI 1.0.98 did not start in a way Agentic Remote can use, so new terminal sessions may fail: Copilot did not become ready for terminal input',
      notify: true,
    })

    await vi.waitFor(() => expect(sender).toHaveBeenCalledOnce())
    expect(JSON.parse(sender.mock.calls[0]?.[1] as string)).toEqual({
      title: 'Agentic Remote needs attention',
      body: 'Copilot CLI 1.0.98 did not start in a way Agentic Remote can use, so new terminal sessions may fail: Copilot did not become ready for termi…',
      tag: 'agentic-alert-computer',
      priority: 'high',
      data: { url: '/' },
    })
    expect(sender.mock.calls[0]?.[2]).toMatchObject({ urgency: 'high' })
    service.stop()
  })

  it('prioritizes action notifications and deduplicates requests', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'push-service-test-'))
    directories.push(directory)
    const sender = vi.fn(
      async (
        _subscription: PushSubscription,
        _payload?: string | Buffer | null,
        _options?: RequestOptions,
      ) => ({
        statusCode: 201,
        headers: {},
        body: '',
      }),
    )
    const service = new PushNotificationService(directory, sender)
    await service.initialize()
    const subscription = {
      endpoint: 'https://push.example.test/subscription',
      expirationTime: null,
      keys: { p256dh: 'public-key', auth: 'auth-key' },
    }
    await service.subscribe(subscription)
    const events = new EventEmitter<{ event: [HubEvent] }>()
    await service.attach(events)
    const event: HubEvent = {
      type: 'session.upserted',
      session: {
        id: 'session',
        computerId: 'computer',
        computerName: 'development',
        cwd: '/tmp',
        title: 'Project',
        updatedAt: new Date().toISOString(),
        status: 'waiting',
        isOpen: true,
        messages: [],
        pendingUserInput: {
          requestId: 'question',
          question: 'Hidden question text',
          choices: [],
          allowFreeform: true,
        },
      },
    }

    events.emit('event', event)
    events.emit('event', event)
    await vi.waitFor(() => expect(sender).toHaveBeenCalledOnce())
    const payloadText = sender.mock.calls[0]?.[1]
    if (typeof payloadText !== 'string') {
      throw new Error('Push payload was not sent')
    }
    const payload = JSON.parse(payloadText) as {
      title: string
      body: string
      data: { url: string }
    }
    expect(payload).toEqual({
      title: 'Action needed · Project',
      body: 'development · Hidden question text',
      data: {
        url: '/?computer=computer&session=session&open=1',
      },
      priority: 'high',
      tag: 'agentic-action-computer-session',
    })
    expect(sender.mock.calls[0]?.[2]).toEqual({
      TTL: 3_600,
      urgency: 'high',
    })

    events.emit('event', {
      ...event,
      session: {
        ...event.session,
        pendingUserInput: undefined,
        pendingPermission: {
          requestId: 'permission',
          title: 'Run deployment command',
          options: [],
        },
      },
    })
    await vi.waitFor(() => expect(sender).toHaveBeenCalledTimes(2))
    expect(JSON.parse(sender.mock.calls[1]?.[1] as string)).toMatchObject({
      title: 'Action needed · Project',
      body: 'development · Run deployment command',
      priority: 'high',
    })

    await service.setSessionMuted('computer', 'session', true)
    expect(service.settings()).toEqual({
      mutedSessions: ['computer:session'],
    })

    // Clearing replaces a session rather than ending it, and the mute belongs
    // to the conversation, so silence has to survive being cleared.
    events.emit('event', {
      type: 'session.removed',
      computerId: 'computer',
      sessionId: 'session',
      replacedBy: 'session-cleared',
    })
    await vi.waitFor(() =>
      expect(service.settings()).toEqual({
        mutedSessions: ['computer:session-cleared'],
      }),
    )
    await service.setSessionMuted('computer', 'session-cleared', false)
    await service.setSessionMuted('computer', 'session', true)
    events.emit('event', {
      ...event,
      session: {
        ...event.session,
        pendingUserInput: {
          ...event.session.pendingUserInput!,
          requestId: 'muted-question',
        },
      },
    })
    await new Promise((resolve) => setImmediate(resolve))
    expect(sender).toHaveBeenCalledTimes(2)

    await service.setSessionMuted('computer', 'session', false)
    events.emit('event', {
      ...event,
      session: {
        ...event.session,
        pendingUserInput: {
          ...event.session.pendingUserInput!,
          requestId: 'unmuted-question',
        },
      },
    })
    await vi.waitFor(() => expect(sender).toHaveBeenCalledTimes(3))

    events.emit('event', { type: 'computer.removed', computerId: 'computer' })
    events.emit('event', event)
    await vi.waitFor(() => expect(sender).toHaveBeenCalledTimes(4))

    events.emit('event', {
      ...event,
      session: {
        ...event.session,
        pendingUserInput: undefined,
        status: 'running',
      },
    })
    events.emit('event', {
      ...event,
      session: {
        ...event.session,
        pendingUserInput: undefined,
        queuedCount: 0,
        status: 'idle',
      },
    })
    await vi.waitFor(() => expect(sender).toHaveBeenCalledTimes(5))
    const completionPayload = JSON.parse(
      sender.mock.calls[4]?.[1] as string,
    ) as { title: string; body: string; data: { url: string } }
    expect(completionPayload).toMatchObject({
      title: 'Finished · Project',
      body: 'development · No action needed',
      priority: 'low',
      data: { url: '/?computer=computer&session=session&open=1' },
    })
    expect(sender.mock.calls[4]?.[2]).toEqual({
      TTL: 900,
      urgency: 'low',
    })

    events.emit('event', {
      ...event,
      session: {
        ...event.session,
        pendingUserInput: undefined,
        status: 'running',
      },
    })
    events.emit('event', {
      ...event,
      session: {
        ...event.session,
        pendingUserInput: undefined,
        queuedCount: 1,
        status: 'idle',
      },
    })
    await new Promise((resolve) => setImmediate(resolve))
    expect(sender).toHaveBeenCalledTimes(5)

    await expect(service.sendTestNotification()).resolves.toEqual({ sent: 1 })
    expect(JSON.parse(sender.mock.calls[5]?.[1] as string)).toMatchObject({
      title: 'Agentic Remote notifications work',
      priority: 'normal',
      data: { url: '/' },
    })
    expect(sender.mock.calls[5]?.[2]).toEqual({
      TTL: 900,
      urgency: 'normal',
    })

    service.stop()
    const reloaded = new PushNotificationService(directory, sender)
    await reloaded.initialize()
    expect(reloaded.publicKey()).toBe(service.publicKey())
    await reloaded.unsubscribe(subscription.endpoint)
  })

  it('prunes expired subscriptions even when another endpoint fails', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'push-service-test-'))
    directories.push(directory)
    const sender = vi.fn(
      async (
        subscription: PushSubscription,
        _payload?: string | Buffer | null,
        _options?: RequestOptions,
      ) => {
        if (subscription.endpoint.includes('gone')) {
          throw Object.assign(new Error('Gone'), { statusCode: 410 })
        }
        if (subscription.endpoint.includes('missing')) {
          throw Object.assign(new Error('Not found'), { statusCode: 404 })
        }
        if (subscription.endpoint.includes('flaky')) {
          throw Object.assign(new Error('Server error'), { statusCode: 500 })
        }
        return { statusCode: 201, headers: {}, body: '' }
      },
    )
    const service = new PushNotificationService(directory, sender)
    await service.initialize()
    const keys = { p256dh: 'public-key', auth: 'auth-key' }
    for (const endpoint of [
      'https://push.example.test/gone',
      'https://push.example.test/missing',
      'https://push.example.test/flaky',
      'https://push.example.test/healthy',
    ]) {
      await service.subscribe({ endpoint, expirationTime: null, keys })
    }

    await expect(service.sendTestNotification()).rejects.toThrow(AggregateError)
    service.stop()

    sender.mockClear()
    const reloaded = new PushNotificationService(directory, sender)
    await reloaded.initialize()
    await expect(reloaded.sendTestNotification()).rejects.toThrow(
      AggregateError,
    )
    const endpoints = sender.mock.calls.map((call) => call[0].endpoint)
    expect(endpoints).toEqual([
      'https://push.example.test/flaky',
      'https://push.example.test/healthy',
    ])
    reloaded.stop()
  })

  it('sends completion notifications with an urgency FCM accepts', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'push-service-test-'))
    directories.push(directory)
    // FCM rejects RFC 8030's `very-low` with
    // "invalid urgency header defined. Valid options are: high, normal and low."
    const accepted = new Set(['high', 'normal', 'low'])
    const sender = vi.fn(
      async (
        _subscription: PushSubscription,
        _payload?: string | Buffer | null,
        options?: RequestOptions,
      ) => {
        if (!accepted.has(String(options?.urgency))) {
          throw Object.assign(new Error('Received unexpected response code'), {
            statusCode: 400,
          })
        }
        return { statusCode: 201, headers: {}, body: '' }
      },
    )
    const service = new PushNotificationService(directory, sender)
    await service.initialize()
    await service.subscribe({
      endpoint: 'https://fcm.googleapis.com/fcm/send/token',
      expirationTime: null,
      keys: { p256dh: 'public-key', auth: 'auth-key' },
    })
    const events = new EventEmitter<{ event: [HubEvent] }>()
    await service.attach(events)
    const running: HubEvent = {
      type: 'session.upserted',
      session: {
        id: 'session',
        computerId: 'computer',
        computerName: 'development',
        cwd: '/tmp',
        title: 'Project',
        updatedAt: new Date().toISOString(),
        status: 'running',
        isOpen: true,
        messages: [],
      },
    }

    events.emit('event', running)
    events.emit('event', {
      ...running,
      session: { ...running.session, queuedCount: 0, status: 'idle' },
    })

    await vi.waitFor(() => expect(sender).toHaveBeenCalledOnce())
    expect(sender.mock.calls[0]?.[2]?.urgency).toBe('low')
    expect(JSON.parse(sender.mock.calls[0]?.[1] as string)).toMatchObject({
      title: 'Finished · Project',
      priority: 'low',
    })
    service.stop()
  })

  it('migrates legacy subscriptions once and keeps grants revoked across restart', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'push-service-migration-'))
    directories.push(directory)
    const keys = webPush.generateVAPIDKeys()
    const legacySubscriptions = [
      {
        endpoint: 'https://push.example.test/legacy-phone',
        expirationTime: null,
        keys: { p256dh: 'phone-key', auth: 'phone-auth' },
      },
      {
        endpoint: 'https://push.example.test/legacy-tablet',
        expirationTime: null,
        keys: { p256dh: 'tablet-key', auth: 'tablet-auth' },
      },
    ]
    await writeFile(path.join(directory, 'push-notifications.json'), JSON.stringify({
      version: 1,
      publicKey: keys.publicKey,
      privateKey: keys.privateKey,
      subscriptions: legacySubscriptions,
      mutedSessions: ['computer:session'],
    }))
    const sender = vi.fn(async (
      _subscription: PushSubscription,
      _payload?: string | Buffer | null,
      _options?: RequestOptions,
    ) => ({ statusCode: 201, headers: {}, body: '' }))
    const service = new PushNotificationService(directory, sender)
    await service.initialize()
    const migrated = service.devices()
    expect(migrated.map((device) => device.label)).toEqual([
      'Legacy device 1',
      'Legacy device 2',
    ])
    expect(service.settings()).toEqual({ mutedSessions: ['computer:session'] })
    await service.updateDevice(migrated[0]!.managementId, { label: 'Admin renamed' })
    const claims = await Promise.all([
      service.claimDevice(legacySubscriptions[0]!),
      service.claimDevice(legacySubscriptions[0]!),
    ])
    const credentials = claims[0]
    if (!credentials) throw new Error('Legacy push device was not claimed')
    expect(claims[1]).toEqual(credentials)
    expect(credentials.managementId).toBe(migrated[0]?.managementId)
    expect(service.devices()).toContainEqual({
      managementId: credentials.managementId,
      label: 'Admin renamed',
      generic: false,
    })
    await service.updateDevice(credentials.managementId, { label: 'Work phone' })
    await service.updateDevice(credentials.managementId, { generic: true })
    service.stop()

    const restarted = new PushNotificationService(directory, sender)
    await restarted.initialize()
    expect(restarted.devices()).toContainEqual({
      managementId: credentials.managementId,
      label: 'Work phone',
      generic: true,
    })
    await restarted.revokeDevice(credentials.managementId)
    await restarted.revokeDevice(credentials.managementId)
    restarted.stop()

    const afterRevoke = new PushNotificationService(directory, sender)
    await afterRevoke.initialize()
    await expect(
      afterRevoke.refreshDevice(
        credentials.managementId,
        credentials.grant,
        legacySubscriptions[0]!,
      ),
    ).rejects.toMatchObject({ statusCode: 410 })
    await expect(afterRevoke.subscribe(legacySubscriptions[0]!)).rejects.toMatchObject({
      statusCode: 410,
    })
    await expect(afterRevoke.enrollDevice(legacySubscriptions[0]!)).rejects.toMatchObject({
      statusCode: 410,
    })
    await expect(afterRevoke.claimDevice(legacySubscriptions[0]!)).resolves.toBeUndefined()
    await expect(afterRevoke.sendTestNotification()).resolves.toEqual({ sent: 1 })
    expect(sender.mock.calls.at(-1)?.[0].endpoint).toBe(legacySubscriptions[1]?.endpoint)
    const savedLegacy = JSON.parse(
      await readFile(path.join(directory, 'push-notifications.json'), 'utf8'),
    ) as { version: number; subscriptions: unknown[] }
    const savedCurrent = JSON.parse(
      await readFile(path.join(directory, 'push-notifications-v2.json'), 'utf8'),
    ) as { version: number }
    expect(savedLegacy.version).toBe(1)
    expect(savedLegacy.subscriptions).toHaveLength(1)
    expect(savedCurrent.version).toBe(2)
    afterRevoke.stop()
  })

  it('delivers to the same legacy endpoint when its claim commits before delivery', async () => {
    const { directory, sender, service } = await pushFixture()
    const subscription = pushSubscriptionFor('legacy')
    await service.subscribe(subscription)
    const migrated = await openRollbackSnapshot(directory, sender)

    const claim = migrated.claimDevice(subscription)
    const queuedDelivery = migrated.sendTestNotification()
    await expect(claim).resolves.toMatchObject({ managementId: migrated.devices()[0]?.managementId })
    await expect(queuedDelivery).resolves.toEqual({ sent: 1 })
    expect(sender).toHaveBeenCalledWith(subscription, expect.any(String), expect.any(Object))
  })

  it('delivers a completion emitted during a pending unmute', async () => {
    const { sender, service } = await pushFixture()
    await service.subscribe(pushSubscriptionFor('finished'))
    await service.setSessionMuted('computer', 'session', true)
    const hub = new EventEmitter<{ event: [HubEvent] }>()
    service.attach(hub)
    const session: ManagedSession = {
      id: 'session', computerId: 'computer', computerName: 'development',
      cwd: '/tmp', title: 'Project', updatedAt: new Date().toISOString(),
      status: 'running', isOpen: true, messages: [],
    }

    hub.emit('event', { type: 'session.upserted', session })
    const unmute = service.setSessionMuted('computer', 'session', false)
    hub.emit('event', { type: 'session.upserted', session: { ...session, status: 'idle' } })
    await unmute

    await vi.waitFor(() => expect(sender).toHaveBeenCalledOnce())
    expect(sender).toHaveBeenCalledWith(
      expect.any(Object), expect.stringContaining('"tag":"agentic-finished-computer-session"'), expect.any(Object),
    )
    service.stop()
  })

  it.each(['already muted', 'late mute then close', 'late mute then clear'])(
    'does not deliver a queued completion after cleanup (%s)', async (mode) => {
    const { sender, service } = await pushFixture()
    await service.subscribe(pushSubscriptionFor('finished'))
    if (mode === 'already muted') await service.setSessionMuted('computer', 'session', true)
    const hub = new EventEmitter<{ event: [HubEvent] }>()
    service.attach(hub)
    const session: ManagedSession = {
      id: 'session', computerId: 'computer', computerName: 'development',
      cwd: '/tmp', title: 'Project', updatedAt: new Date().toISOString(),
      status: 'running', isOpen: true, messages: [],
    }
    let finishRecording!: () => void
    const recording = new Promise<void>((resolve) => { finishRecording = resolve })
    service.setRecorder({
      hub: async (event) => {
        if (event.type === 'session.upserted' && event.session.status === 'idle') await recording
      },
      oracle: async () => undefined,
    })
    try {
      hub.emit('event', { type: 'session.upserted', session })
      hub.emit('event', { type: 'session.upserted', session: { ...session, status: 'idle' } })
      if (mode !== 'already muted') await service.setSessionMuted('computer', 'session', true)
      const replacedBy = mode === 'late mute then clear' ? 'replacement' : undefined
      hub.emit('event', { type: 'session.removed', computerId: 'computer', sessionId: 'session', replacedBy })
      await vi.waitFor(() => expect(service.settings().mutedSessions)
        .toEqual(replacedBy ? ['computer:replacement'] : []))
      finishRecording()
      await service.sendTestNotification()
      expect(sender).toHaveBeenCalledExactlyOnceWith(
        expect.any(Object), expect.stringContaining('"tag":"agentic-remote-test"'), expect.any(Object),
      )
    } finally {
      finishRecording()
      service.stop()
    }
  })

  it.each([
    { retirement: 'close', muted: true, revokeDevice: false },
    { retirement: 'clear', muted: true, revokeDevice: false },
    { retirement: 'unpair', muted: true, revokeDevice: false },
    { retirement: 'close', muted: false, revokeDevice: false },
    { retirement: 'close', muted: false, revokeDevice: true },
  ])('checks retirement during a queued completion ($retirement, muted: $muted, revoke: $revokeDevice)', async ({
    retirement, muted, revokeDevice,
  }) => {
    const { sender, service } = await pushFixture()
    const existing = await service.enrollDevice(pushSubscriptionFor('existing'))
    const hub = new EventEmitter<{ event: [HubEvent] }>()
    service.attach(hub)
    const session: ManagedSession = {
      id: 'session', computerId: 'computer', computerName: 'development',
      cwd: '/tmp', title: 'Project', updatedAt: new Date().toISOString(),
      status: 'running', isOpen: true, messages: [],
    }

    let started!: () => void
    let finish!: () => void
    const writing = new Promise<void>((resolve) => { started = resolve })
    const release = new Promise<void>((resolve) => { finish = resolve })
    const writer = service as unknown as { persistSnapshot(state: unknown): Promise<void> }
    const persist = writer.persistSnapshot.bind(writer)
    vi.spyOn(writer, 'persistSnapshot').mockImplementationOnce(async (state) => {
      started()
      await release
      await persist(state)
    })
    const write = service.subscribe(pushSubscriptionFor('new-device'))
    try {
      await writing
      hub.emit('event', { type: 'session.upserted', session })
      hub.emit('event', { type: 'session.upserted', session: { ...session, status: 'idle' } })
      // Let the completion reach push admission while the device write is held.
      await new Promise<void>((resolve) => { setImmediate(resolve) })
      expect(sender).not.toHaveBeenCalled()
      const mute = service.setSessionMuted(session.computerId, session.id, muted)
      hub.emit('event', retirement === 'unpair'
        ? { type: 'computer.removed', computerId: session.computerId }
        : {
            type: 'session.removed', computerId: session.computerId, sessionId: session.id,
            ...(retirement === 'clear' ? { replacedBy: 'replacement' } : {}),
          })
      const revoke = revokeDevice ? service.revokeDevice(existing.managementId) : undefined
      finish()
      await mute
      await revoke
      await service.sendTestNotification()
      const tags = sender.mock.calls.map(([, payload]) => JSON.parse(String(payload)).tag as string)
      expect(tags).toEqual([
        ...(muted || revokeDevice ? [] : ['agentic-finished-computer-session']),
        'agentic-remote-test',
        ...(revokeDevice ? [] : ['agentic-remote-test']),
      ])
    } finally {
      finish()
      await write
      service.stop()
    }
  })

  it.each([false, true])('classifies an action after the pending mute change (mute: %s)', async (muted) => {
    const { sender, service } = await pushFixture()
    await service.subscribe(pushSubscriptionFor('action'))
    await service.setSessionMuted('computer', 'session', !muted)
    const hub = new EventEmitter<{ event: [HubEvent] }>()
    service.attach(hub)
    const question: HubEvent = {
      type: 'session.upserted',
      session: {
        id: 'session', computerId: 'computer', computerName: 'development',
        cwd: '/tmp', title: 'Project', updatedAt: new Date().toISOString(),
        status: 'waiting', isOpen: true, messages: [],
        pendingUserInput: { requestId: 'question', question: 'Choose a destination', choices: [], allowFreeform: true },
      },
    }
    const change = service.setSessionMuted('computer', 'session', muted)
    hub.emit('event', question)
    await change
    if (muted) {
      expect(sender).not.toHaveBeenCalled()
      await service.setSessionMuted('computer', 'session', false)
      hub.emit('event', question)
    }
    await vi.waitFor(() => expect(sender).toHaveBeenCalledExactlyOnceWith(
      expect.any(Object), expect.stringContaining('"tag":"agentic-action-computer-session"'), expect.any(Object),
    ))
    service.stop()
  })

  it('uses one destination for enrollment, refresh and retirement across a v1 rollback', async () => {
    const { directory, sender, service } = await pushFixture()
    const original = pushSubscriptionFor('phone')
    const equivalent = { ...original, endpoint: 'https://PUSH.example.test:443/phone?#unused' }
    const phone = await service.enrollDevice(original, 'Phone')
    const tablet = await service.enrollDevice(pushSubscriptionFor('tablet'), 'Tablet')

    await expect(service.enrollDevice(equivalent)).resolves.toMatchObject({
      managementId: phone.managementId, created: false,
    })
    await expect(service.claimDevice(equivalent)).resolves.toMatchObject({
      managementId: phone.managementId,
    })
    await service.refreshDevice(phone.managementId, phone.grant, equivalent)
    await expect(service.refreshDevice(tablet.managementId, tablet.grant, equivalent))
      .rejects.toMatchObject({ statusCode: 409 })
    await service.revokeDevice(phone.managementId)

    // v1 has no retirement records and may contain a different spelling of
    // the same destination. Re-upgrade must not send to it again.
    const legacy = await legacySnapshot(directory)
    await writeFile(path.join(directory, 'push-notifications.json'), JSON.stringify({
      ...legacy, subscriptions: [...legacy.subscriptions, original],
    }))
    const restarted = new PushNotificationService(directory, sender)
    await restarted.initialize()
    await expect(restarted.enrollDevice(equivalent)).rejects.toMatchObject({ statusCode: 410 })
    await expect(restarted.subscribe(original)).rejects.toMatchObject({ statusCode: 410 })
    await expect(restarted.claimDevice(equivalent)).resolves.toBeUndefined()
    await expect(restarted.refreshDevice(tablet.managementId, tablet.grant, equivalent))
      .rejects.toMatchObject({ statusCode: 410 })
    await expect(restarted.sendTestNotification()).resolves.toEqual({ sent: 1 })
    expect(sender.mock.calls.map(([subscription]) => subscription.endpoint))
      .toEqual([pushSubscriptionFor('tablet').endpoint])
  })

  it('migrates only one device for equivalent legacy destinations', async () => {
    const { directory, sender, service } = await pushFixture()
    const original = pushSubscriptionFor('phone')
    const equivalent = { ...original, endpoint: 'https://PUSH.example.test:443/phone?' }
    const legacy = path.join(directory, 'push-notifications.json')
    await writeFile(legacy, JSON.stringify({
      ...await legacySnapshot(directory), subscriptions: [original, equivalent],
    }))
    const migrated = await openRollbackSnapshot(directory, sender)
    const [device] = migrated.devices()
    expect(migrated.devices()).toHaveLength(1)
    await expect(migrated.claimDevice(equivalent)).resolves.toMatchObject({
      managementId: device?.managementId,
    })
    await expect(migrated.sendTestNotification()).resolves.toEqual({ sent: 1 })
    service.stop()
    migrated.stop()
  })

  it('keeps an active enrollment when v1 changes only the endpoint spelling', async () => {
    const { directory, sender, service } = await pushFixture()
    const original = pushSubscriptionFor('phone')
    const phone = await service.enrollDevice(original, 'Phone')
    const equivalent = { ...original, endpoint: 'https://PUSH.example.test:443/phone?#rollback' }
    await writeFile(path.join(directory, 'push-notifications.json'), JSON.stringify({
      ...await legacySnapshot(directory), subscriptions: [equivalent],
    }))

    const restarted = new PushNotificationService(directory, sender)
    await restarted.initialize()
    expect(restarted.devices()).toEqual([{ managementId: phone.managementId, label: 'Phone', generic: false }])
    await expect(restarted.claimDevice(equivalent)).resolves.toMatchObject({ managementId: phone.managementId })
    await expect(restarted.sendTestNotification()).resolves.toEqual({ sent: 1 })
  })

  it('applies a v1 unsubscribe after an equivalent v2 refresh left the projection unchanged', async () => {
    const { directory, sender, service } = await pushFixture()
    const original = pushSubscriptionFor('phone')
    const phone = await service.enrollDevice(original, 'Phone')
    const retained = pushSubscriptionFor('tablet')
    await service.enrollDevice(retained, 'Tablet')
    const legacy = path.join(directory, 'push-notifications.json')
    const checkpoint = await legacySnapshot(directory)
    await rename(legacy, `${legacy}.before-refresh`)
    await mkdir(legacy)
    const equivalent = { ...original, endpoint: 'https://PUSH.example.test:443/phone?#refresh' }
    await expect(service.refreshDevice(phone.managementId, phone.grant, equivalent)).rejects.toThrow()
    await rmdir(legacy)
    await writeFile(legacy, JSON.stringify({ ...checkpoint, subscriptions: [retained] }))

    const restarted = new PushNotificationService(directory, sender)
    await restarted.initialize()
    await expect(restarted.enrollDevice(equivalent)).rejects.toMatchObject({ statusCode: 410 })
    await expect(restarted.sendTestNotification()).resolves.toEqual({ sent: 1 })
    expect(sender.mock.calls.map(([subscription]) => subscription.endpoint)).toEqual([retained.endpoint])
  })

  it('does not try to migrate an unsupported snapshot from the legacy path', async () => {
    const { directory, sender } = await pushFixture()
    const legacy = path.join(directory, 'push-notifications.json')
    const current = path.join(directory, 'push-notifications-v2.json')
    const unsupported = await readFile(current, 'utf8')
    await rm(current)
    await writeFile(legacy, unsupported)

    const upgraded = new PushNotificationService(directory, sender)
    await expect(upgraded.initialize()).rejects.toThrow('Unsupported push notification state format')
    expect(await readFile(legacy, 'utf8')).toBe(unsupported)
    await expect(readFile(current, 'utf8')).rejects.toMatchObject({ code: 'ENOENT' })
  })

  it('does not acknowledge revoke retries until the rollback snapshot also excludes the device', async () => {
    const { directory, sender, service } = await pushFixture()
    const removed = await service.enrollDevice(pushSubscriptionFor('removed'), 'Removed')
    const retained = pushSubscriptionFor('retained')
    await service.enrollDevice(retained, 'Retained')
    const legacy = path.join(directory, 'push-notifications.json')
    await rename(legacy, `${legacy}.before-revoke`)
    await mkdir(legacy)

    await expect(service.revokeDevice(removed.managementId)).rejects.toThrow()
    expect(service.devices().map(({ label }) => label)).toEqual(['Retained'])
    await expect(service.revokeDevice(removed.managementId)).rejects.toThrow()
    await rmdir(legacy)
    await rename(`${legacy}.before-revoke`, legacy)
    await service.revokeDevice(removed.managementId)

    const rollback = await openRollbackSnapshot(directory, sender)
    await expect(rollback.sendTestNotification()).resolves.toEqual({ sent: 1 })
    expect(sender.mock.calls.map(([subscription]) => subscription.endpoint)).toEqual([retained.endpoint])
  })

  it('never sends to a generic-only device from the legacy rollback snapshot', async () => {
    const { directory, sender, service } = await pushFixture()
    const detailed = pushSubscriptionFor('detailed')
    await service.enrollDevice(detailed, 'Detailed')
    const generic = await service.enrollDevice(pushSubscriptionFor('generic'), 'Generic')
    await service.updateDevice(generic.managementId, { generic: true })

    const rollback = await openRollbackSnapshot(directory, sender)
    await expect(rollback.sendTestNotification()).resolves.toEqual({ sent: 1 })
    expect(sender.mock.calls.map(([subscription]) => subscription.endpoint)).toEqual([detailed.endpoint])
  })

  it('reconciles legacy mutes and unsubscriptions on re-upgrade without undoing a revoke', async () => {
    const { directory, sender, service } = await pushFixture()
    const removed = pushSubscriptionFor('unsubscribed-on-rollback')
    await service.enrollDevice(removed, 'Removed on rollback')
    const retained = pushSubscriptionFor('retained')
    const keep = await service.enrollDevice(retained, 'Retained')
    const revoked = pushSubscriptionFor('revoked')
    const retired = await service.enrollDevice(revoked, 'Revoked')
    await service.revokeDevice(retired.managementId)
    const generic = await service.enrollDevice(pushSubscriptionFor('generic'), 'Generic')
    await service.updateDevice(generic.managementId, { generic: true })
    await service.setSessionMuted('computer', 'unmuted-on-rollback', true)
    const added = pushSubscriptionFor('added-on-rollback')
    await writeFile(path.join(directory, 'push-notifications.json'), JSON.stringify({
      ...await legacySnapshot(directory),
      subscriptions: [retained, revoked, added],
      mutedSessions: ['computer:muted-on-rollback'],
    }))

    const upgraded = new PushNotificationService(directory, sender)
    await upgraded.initialize()
    expect(upgraded.settings()).toEqual({ mutedSessions: ['computer:muted-on-rollback'] })
    expect(upgraded.devices()).toEqual(expect.arrayContaining([
      { managementId: keep.managementId, label: 'Retained', generic: false },
      { managementId: generic.managementId, label: 'Generic', generic: true },
    ]))
    await expect(upgraded.enrollDevice(removed)).rejects.toMatchObject({ statusCode: 410 })
    await expect(upgraded.enrollDevice(revoked)).rejects.toMatchObject({ statusCode: 410 })
    await expect(upgraded.sendTestNotification()).resolves.toEqual({ sent: 3 })
    expect(sender.mock.calls.map(([subscription]) => subscription.endpoint).sort()).toEqual([
      added.endpoint, pushSubscriptionFor('generic').endpoint, retained.endpoint,
    ].sort())
  })

  it('recovers a refresh and mute committed before the legacy write failed, with legacy edits intact', async () => {
    const { directory, sender, service } = await pushFixture()
    const old = pushSubscriptionFor('old')
    const refreshed = pushSubscriptionFor('refreshed')
    const device = await service.enrollDevice(old)
    const other = pushSubscriptionFor('removed-during-rollback')
    await service.enrollDevice(other)
    const stale = await legacySnapshot(directory)
    const legacy = path.join(directory, 'push-notifications.json')
    await rename(legacy, `${legacy}.before-interruption`)
    await mkdir(legacy)
    await expect(service.refreshDevice(device.managementId, device.grant, refreshed)).rejects.toThrow()
    await expect(service.setSessionMuted('computer', 'committed', true)).rejects.toThrow()
    await rmdir(legacy)
    // The old release can run off the stale copy and retain its opaque
    // checkpoint while changing only a different mute and subscription.
    await writeFile(legacy, JSON.stringify({
      ...stale,
      subscriptions: [old],
      mutedSessions: ['computer:added-on-rollback'],
    }))

    const restarted = new PushNotificationService(directory, sender)
    await restarted.initialize()
    expect(restarted.settings().mutedSessions).toEqual([
      'computer:added-on-rollback', 'computer:committed',
    ])
    expect(restarted.devices().map(({ managementId }) => managementId)).toEqual([device.managementId])
    await expect(restarted.sendTestNotification()).resolves.toEqual({ sent: 1 })
    expect(sender.mock.calls.map(([subscription]) => subscription.endpoint)).toEqual([refreshed.endpoint])
    expect((await legacySnapshot(directory)).subscriptions).toEqual([refreshed])
  })

  it('retires both endpoints when a refresh is immediately followed by revocation', async () => {
    const { directory, sender, service } = await pushFixture()
    const old = pushSubscriptionFor('old')
    const refreshed = pushSubscriptionFor('refreshed')
    const device = await service.enrollDevice(old)
    const other = pushSubscriptionFor('other')
    await service.enrollDevice(other)

    await Promise.all([
      service.refreshDevice(device.managementId, device.grant, refreshed),
      service.revokeDevice(device.managementId),
    ])
    await expect(service.refreshDevice(device.managementId, device.grant, pushSubscriptionFor('late')))
      .rejects.toMatchObject({ statusCode: 410 })
    for (const subscription of [old, refreshed]) {
      await expect(service.enrollDevice(subscription)).rejects.toMatchObject({ statusCode: 410 })
    }
    const rollback = await openRollbackSnapshot(directory, sender)
    await expect(rollback.sendTestNotification()).resolves.toEqual({ sent: 1 })
    const restarted = new PushNotificationService(directory, sender)
    await restarted.initialize()
    await expect(restarted.sendTestNotification()).resolves.toEqual({ sent: 1 })
    expect(sender.mock.calls.map(([subscription]) => subscription.endpoint)).toEqual([other.endpoint, other.endpoint])
  })

  it('keeps detailed and generic delivery per-device without changing urgency', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'push-service-privacy-'))
    directories.push(directory)
    const sender = vi.fn(async (
      _subscription: PushSubscription,
      _payload?: string | Buffer | null,
      _options?: RequestOptions,
    ) => ({ statusCode: 201, headers: {}, body: '' }))
    const service = new PushNotificationService(directory, sender)
    await service.initialize()
    const detailed = {
      endpoint: 'https://push.example.test/detailed',
      expirationTime: null,
      keys: { p256dh: 'detailed-key', auth: 'detailed-auth' },
    }
    const generic = {
      endpoint: 'https://push.example.test/generic',
      expirationTime: null,
      keys: { p256dh: 'generic-key', auth: 'generic-auth' },
    }
    const detailedDevice = await service.enrollDevice(detailed, 'Desk')
    const genericDevice = await service.enrollDevice(generic, 'Phone')
    await service.updateDevice(genericDevice.managementId, { generic: true })
    const hub = new EventEmitter<{ event: [HubEvent] }>()
    service.attach(hub)
    hub.emit('event', {
      type: 'session.upserted',
      session: {
        id: 'session',
        computerId: 'computer',
        computerName: 'development',
        cwd: '/tmp',
        title: 'Private project',
        updatedAt: new Date().toISOString(),
        status: 'waiting',
        isOpen: true,
        messages: [],
        pendingUserInput: {
          requestId: 'question',
          question: 'Choose the production database',
          choices: [],
          allowFreeform: true,
        },
      },
    })

    await vi.waitFor(() => expect(sender).toHaveBeenCalledTimes(2))
    const sentTo = (endpoint: string) => {
      const call = sender.mock.calls.find(([subscription]) =>
        subscription.endpoint === endpoint,
      )
      return {
        payload: JSON.parse(String(call?.[1])) as {
          title: string
          body: string
          priority: string
          data: { url: string }
        },
        options: call?.[2],
      }
    }
    expect(sentTo(detailed.endpoint).payload).toMatchObject({
      title: 'Action needed · Private project',
      body: 'development · Choose the production database',
      priority: 'high',
    })
    expect(sentTo(generic.endpoint).payload).toEqual({
      title: 'Agentic Remote',
      body: 'You have an update. Open Agentic Remote for details.',
      tag: 'agentic-action-computer-session',
      priority: 'high',
      data: { url: '/?computer=computer&session=session&open=1' },
    })
    expect(sentTo(detailed.endpoint).options).toMatchObject({ TTL: 3_600, urgency: 'high' })
    expect(sentTo(generic.endpoint).options).toMatchObject({ TTL: 3_600, urgency: 'high' })
    expect(service.devices()).toContainEqual({
      managementId: detailedDevice.managementId,
      label: 'Desk',
      generic: false,
    })
    service.stop()
  })

  it('skips a send held before admission until after durable revocation', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'push-service-race-'))
    directories.push(directory)
    let enterPersistence: (() => void) | undefined
    let finishPersistence: (() => void) | undefined
    const persistenceStarted = new Promise<void>((resolve) => {
      enterPersistence = resolve
    })
    const persistenceGate = new Promise<void>((resolve) => {
      finishPersistence = resolve
    })
    const sender = vi.fn(async (
      _subscription: PushSubscription,
      _payload?: string | Buffer | null,
      _options?: RequestOptions,
    ) => ({ statusCode: 201, headers: {}, body: '' }))
    const service = new PushNotificationService(directory, sender)
    await service.initialize()
    const device = await service.enrollDevice({
      endpoint: 'https://push.example.test/race',
      expirationTime: null,
      keys: { p256dh: 'race-key', auth: 'race-auth' },
    })

    const originalPersist = Reflect.get(service, 'persistSnapshot') as (
      state: unknown,
    ) => Promise<void>
    Reflect.set(service, 'persistSnapshot', async (state: unknown) => {
      enterPersistence?.()
      await persistenceGate
      await originalPersist.call(service, state)
    })
    const revocation = service.revokeDevice(device.managementId)
    await persistenceStarted
    const waitingSend = service.sendTestNotification()
    finishPersistence?.()
    await revocation
    await expect(waitingSend).resolves.toEqual({ sent: 0 })
    expect(sender).not.toHaveBeenCalled()
    service.stop()
  })

  it('lets a sender call admitted before revocation finish', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'push-service-admitted-send-'))
    directories.push(directory)
    let finishSend: (() => void) | undefined
    const sender = vi.fn(async (
      _subscription: PushSubscription,
      _payload?: string | Buffer | null,
      _options?: RequestOptions,
    ) => new Promise<{ statusCode: number; headers: Record<string, string>; body: string }>(
      (resolve) => {
        finishSend = () => resolve({ statusCode: 201, headers: {}, body: '' })
      },
    ))
    const service = new PushNotificationService(directory, sender)
    await service.initialize()
    const device = await service.enrollDevice({
      endpoint: 'https://push.example.test/admitted',
      expirationTime: null,
      keys: { p256dh: 'admitted-key', auth: 'admitted-auth' },
    })

    const admitted = service.sendTestNotification()
    await vi.waitFor(() => expect(sender).toHaveBeenCalledOnce())
    await service.revokeDevice(device.managementId)
    await expect(service.sendTestNotification()).resolves.toEqual({ sent: 0 })
    finishSend?.()
    await expect(admitted).resolves.toEqual({ sent: 1 })
    service.stop()
  })

  it('does not let a late expiry from an old endpoint revoke a refreshed device', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'push-service-refresh-expiry-'))
    directories.push(directory)
    let rejectOldSend: ((error: Error) => void) | undefined
    const sender = vi.fn(async (
      subscription: PushSubscription,
      _payload?: string | Buffer | null,
      _options?: RequestOptions,
    ) => {
      if (subscription.endpoint.endsWith('/old')) {
        return new Promise<{ statusCode: number; headers: Record<string, string>; body: string }>(
          (_resolve, reject) => {
            rejectOldSend = reject
          },
        )
      }
      return { statusCode: 201, headers: {}, body: '' }
    })
    const service = new PushNotificationService(directory, sender)
    await service.initialize()
    const oldSubscription = {
      endpoint: 'https://push.example.test/old',
      expirationTime: null,
      keys: { p256dh: 'refresh-key', auth: 'refresh-auth' },
    }
    const replacement = {
      endpoint: 'https://push.example.test/replacement',
      expirationTime: null,
      keys: { p256dh: 'refresh-key-2', auth: 'refresh-auth-2' },
    }
    const device = await service.enrollDevice(oldSubscription)
    const oldDelivery = service.sendTestNotification()
    await vi.waitFor(() => expect(sender).toHaveBeenCalledOnce())
    await service.refreshDevice(device.managementId, device.grant, replacement)
    rejectOldSend?.(Object.assign(new Error('Gone'), { statusCode: 410 }))
    await expect(oldDelivery).resolves.toEqual({ sent: 0 })

    await expect(service.sendTestNotification()).resolves.toEqual({ sent: 1 })
    expect(sender.mock.calls.at(-1)?.[0].endpoint).toBe(replacement.endpoint)
    service.stop()
  })

  it('rejects refreshes onto active or retired endpoints', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'push-service-endpoint-collision-'))
    directories.push(directory)
    const sender = vi.fn(async (
      _subscription: PushSubscription,
      _payload?: string | Buffer | null,
      _options?: RequestOptions,
    ) => ({ statusCode: 201, headers: {}, body: '' }))
    const service = new PushNotificationService(directory, sender)
    await service.initialize()
    const firstSubscription = {
      endpoint: 'https://push.example.test/first',
      expirationTime: null,
      keys: { p256dh: 'first-key', auth: 'first-auth' },
    }
    const secondSubscription = {
      endpoint: 'https://push.example.test/second',
      expirationTime: null,
      keys: { p256dh: 'second-key', auth: 'second-auth' },
    }
    const first = await service.enrollDevice(firstSubscription)
    await service.enrollDevice(secondSubscription)
    await expect(service.refreshDevice(
      first.managementId,
      first.grant,
      secondSubscription,
    )).rejects.toMatchObject({ statusCode: 409 })

    const replacement = {
      endpoint: 'https://push.example.test/replacement',
      expirationTime: null,
      keys: { p256dh: 'replacement-key', auth: 'replacement-auth' },
    }
    await service.refreshDevice(first.managementId, first.grant, replacement)
    await expect(service.refreshDevice(
      first.managementId,
      first.grant,
      firstSubscription,
    )).rejects.toMatchObject({ statusCode: 410 })
    service.stop()
  })

  it('mutes a replacement session immediately while mute persistence is queued', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'push-service-mute-transfer-'))
    directories.push(directory)
    const sender = vi.fn(async (
      _subscription: PushSubscription,
      _payload?: string | Buffer | null,
      _options?: RequestOptions,
    ) => ({ statusCode: 201, headers: {}, body: '' }))
    const service = new PushNotificationService(directory, sender)
    await service.initialize()
    await service.enrollDevice({
      endpoint: 'https://push.example.test/mute-transfer',
      expirationTime: null,
      keys: { p256dh: 'mute-key', auth: 'mute-auth' },
    })
    const hub = new EventEmitter<{ event: [HubEvent] }>()
    service.attach(hub)
    const mute = service.setSessionMuted('computer', 'before-clear', true)
    hub.emit('event', {
      type: 'session.removed',
      computerId: 'computer',
      sessionId: 'before-clear',
      replacedBy: 'after-clear',
    })
    hub.emit('event', {
      type: 'session.upserted',
      session: {
        id: 'after-clear',
        computerId: 'computer',
        computerName: 'development',
        cwd: '/tmp',
        title: 'Private project',
        updatedAt: new Date().toISOString(),
        status: 'waiting',
        isOpen: true,
        messages: [],
        pendingUserInput: {
          requestId: 'question',
          question: 'Choose a destination',
          choices: [],
          allowFreeform: true,
        },
      },
    })

    await mute
    await vi.waitFor(() =>
      expect(service.settings()).toEqual({
        mutedSessions: ['computer:after-clear'],
      }),
    )
    expect(sender).not.toHaveBeenCalled()
    service.stop()
  })

  it('lets an explicit unmute clear a fallback left by a failed mute transfer', async () => {
    const { directory, sender, service } = await pushFixture()
    await service.enrollDevice(pushSubscriptionFor('mute-transfer'))
    await service.setSessionMuted('computer', 'before-clear', true)
    const hub = new EventEmitter<{ event: [HubEvent] }>()
    service.attach(hub)
    const current = path.join(directory, 'push-notifications-v2.json')
    await rename(current, `${current}.before-clear`)
    await mkdir(current)
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    try {
      hub.emit('event', {
        type: 'session.removed', computerId: 'computer',
        sessionId: 'before-clear', replacedBy: 'after-clear',
      })
      await vi.waitFor(() => expect(warn).toHaveBeenCalledWith(
        'Unable to persist notification mute transfer:', expect.any(Error),
      ))
      await rmdir(current)
      await rename(`${current}.before-clear`, current)
      await service.setSessionMuted('computer', 'after-clear', false)
      hub.emit('event', {
        type: 'session.upserted',
        session: {
          id: 'after-clear', computerId: 'computer', computerName: 'development',
          cwd: '/tmp', title: 'Replacement', updatedAt: new Date().toISOString(),
          status: 'waiting', isOpen: true, messages: [],
          pendingPermission: { requestId: 'question', title: 'Choose a destination', options: [] },
        },
      })
      await vi.waitFor(() => expect(sender).toHaveBeenCalledOnce())
    } finally {
      warn.mockRestore()
      service.stop()
    }
  })

  describe('notification scope', () => {
    async function scoped(policy: Parameters<PushNotificationService['setPolicy']>[0] = {}) {
      const directory = await mkdtemp(path.join(tmpdir(), 'push-service-scope-'))
      directories.push(directory)
      const sender = vi.fn(async (
        _subscription: PushSubscription,
        _payload?: string | Buffer | null,
        _options?: RequestOptions,
      ) => ({ statusCode: 201, headers: {}, body: '' }))
      const service = new PushNotificationService(directory, sender)
      await service.initialize()
      await service.subscribe({
        endpoint: 'https://push.example.test/scope',
        expirationTime: null,
        keys: { p256dh: 'public-key', auth: 'auth-key' },
      })
      service.setPolicy(policy)
      const hub = new EventEmitter<{ event: [HubEvent] }>()
      const oracle = new EventEmitter<{ event: [ManagerEvent] }>()
      service.attach(hub)
      service.attachOracle(oracle)
      const titles = () => sender.mock.calls.map(([, payload]) => JSON.parse(String(payload)).title as string)
      return { service, sender, hub, oracle, titles }
    }

    const session = (id: string, change: Partial<ManagedSession> = {}): ManagedSession => ({
      id, computerId: 'computer', computerName: 'development', cwd: '/tmp', title: `Session ${id}`,
      updatedAt: '2026-10-18T00:00:00.000Z', status: 'running', isOpen: true, messages: [], ...change,
    })

    /** One of each: a question, a finish, a hub alert, and Oracle's reply. */
    function everything(hub: EventEmitter<{ event: [HubEvent] }>, oracle: EventEmitter<{ event: [ManagerEvent] }>, id: string) {
      hub.emit('event', { type: 'session.upserted', session: session(`${id}-q`, {
        status: 'waiting',
        pendingUserInput: { requestId: `${id}-r`, question: 'Which folder?', choices: [], allowFreeform: true },
      }) })
      hub.emit('event', { type: 'session.upserted', session: session(`${id}-f`) })
      hub.emit('event', { type: 'session.upserted', session: session(`${id}-f`, { status: 'idle' }) })
      hub.emit('event', { type: 'error', computerId: 'computer', message: 'Copilot CLI failed its check', notify: true })
      oracle.emit('event', { type: 'manager.message', message: {
        id: `${id}-a`, role: 'assistant', replyTo: `${id}-u`, content: 'All done.', createdAt: 't',
      } })
      oracle.emit('event', { type: 'manager.message', message: {
        id: `${id}-u`, role: 'user', content: 'Status?', createdAt: 't', state: 'done',
      } })
    }

    const all = [
      'Action needed · Session 1-q', 'Finished · Session 1-f', 'Agentic Remote needs attention', 'Oracle replied',
    ]

    it('admits unrecorded pushes in event order without waiting for the first provider response', async () => {
      const { hub, oracle, titles, service, sender } = await scoped()
      let finish!: () => void
      const firstResponse = new Promise<void>((resolve) => { finish = resolve })
      sender.mockImplementationOnce(async () => {
        await firstResponse
        return { statusCode: 201, headers: {}, body: '' }
      })
      try {
        everything(hub, oracle, '1')
        await vi.waitFor(() => expect(titles()).toEqual(all))
      } finally {
        finish()
        service.stop()
      }
    })

    it('does not delay ready pushes for another event still awaiting its notification record', async () => {
      const { hub, oracle, titles, service } = await scoped()
      let finish!: () => void
      const recording = new Promise<void>((resolve) => { finish = resolve })
      service.setRecorder({
        hub: (event) => event.type === 'session.upserted' && event.session.id === '1-q'
          ? recording : Promise.resolve(),
        oracle: async () => undefined,
      })
      try {
        everything(hub, oracle, '1')
        await vi.waitFor(() => expect(titles().sort()).toEqual(all.slice(1).sort()))
        finish()
        await vi.waitFor(() => expect(titles().at(-1)).toBe(all[0]))
      } finally {
        finish()
        service.stop()
      }
    })

    it.each([
      ['unset, as on a hub that never chose', undefined, all],
      ['All activity', 'all', all],
      ['Oracle only', 'oracle', ['Oracle replied']],
      ['Disabled', 'off', []],
    ] as const)('sends what %s allows', async (_name, scope, expected) => {
      const { hub, oracle, titles, service } = await scoped({ scope: () => scope as NotificationScope | undefined })
      everything(hub, oracle, '1')
      await new Promise((resolve) => setTimeout(resolve, 20))
      expect(titles().sort()).toEqual([...expected].sort())
      service.stop()
    })

    it('applies a change of scope to the very next notification', async () => {
      let scope: NotificationScope = 'all'
      const { hub, oracle, titles, service } = await scoped({ scope: () => scope })
      everything(hub, oracle, '1')
      await vi.waitFor(() => expect(titles()).toHaveLength(4))
      scope = 'oracle'
      everything(hub, oracle, '2')
      await vi.waitFor(() => expect(titles()).toHaveLength(5))
      expect(titles().at(-1)).toBe('Oracle replied')
      scope = 'off'
      everything(hub, oracle, '3')
      await new Promise((resolve) => setTimeout(resolve, 20))
      expect(titles()).toHaveLength(5)
      service.stop()
    })

    it('still sends a test you asked for, whatever the scope', async () => {
      const { service, titles } = await scoped({ scope: () => 'off' })
      await expect(service.sendTestNotification()).resolves.toEqual({ sent: 1 })
      expect(titles()).toEqual(['Agentic Remote notifications work'])
      service.stop()
    })

    it("holds Oracle's notifications while you are watching Oracle, and never sends one twice", async () => {
      let watching = true
      const { oracle, titles, sender, service } = await scoped({ oracleWatched: () => watching })
      const done = { type: 'manager.message', message: {
        id: 'u1', role: 'user', content: 'Status?', createdAt: 't', state: 'done',
      } } as const
      oracle.emit('event', done)
      await new Promise((resolve) => setTimeout(resolve, 20))
      expect(titles()).toEqual([])
      // Watched when it happened, so it is not sent later either.
      watching = false
      oracle.emit('event', done)
      oracle.emit('event', { type: 'manager.message', message: {
        id: 'c1', role: 'activity', content: 'Close "Docs"? This permanently deletes it and its history.',
        createdAt: 't', confirmation: { kind: 'close-session', computerId: 'computer', sessionId: 's', title: 'Docs', state: 'pending' },
      } })
      await vi.waitFor(() => expect(titles()).toEqual(['Oracle needs your OK']))
      expect(sender.mock.calls[0]?.[2]).toMatchObject({ urgency: 'high' })
      expect(JSON.parse(String(sender.mock.calls[0]?.[1])).data).toEqual({ url: '/?oracle=open' })
      service.stop()
    })

    it("keeps Oracle's notifications out of a hub whose Oracle is off", async () => {
      const { hub, titles, service } = await scoped({ scope: () => 'oracle' })
      hub.emit('event', { type: 'session.upserted', session: session('q', {
        status: 'waiting',
        pendingUserInput: { requestId: 'r', question: 'Which folder?', choices: [], allowFreeform: true },
      }) })
      await new Promise((resolve) => setTimeout(resolve, 20))
      expect(titles()).toEqual([])
      service.stop()
    })
  })
})
