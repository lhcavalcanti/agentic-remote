import { EventEmitter } from 'node:events'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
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
        url: '/?computer=computer&session=session',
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
      data: { url: '/?computer=computer&session=session' },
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
      data: { url: '/?computer=computer&session=session' },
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
    await service.setSessionMuted('computer', 'before-clear', true)
    const hub = new EventEmitter<{ event: [HubEvent] }>()
    service.attach(hub)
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

    expect(sender).not.toHaveBeenCalled()
    await vi.waitFor(() =>
      expect(service.settings()).toEqual({
        mutedSessions: ['computer:after-clear'],
      }),
    )
    service.stop()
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
