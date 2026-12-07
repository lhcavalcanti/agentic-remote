import { mkdir, open, readFile, rename, unlink } from 'node:fs/promises'
import { createHash, createHmac, randomUUID } from 'node:crypto'
import path from 'node:path'
import type { PushSubscription, RequestOptions, SendResult } from 'web-push'
import * as webPush from 'web-push'
import type {
  HubEvent,
  ManagedSession,
  PushDeviceEnrollment,
  PushDeviceEnrollmentResult,
  PushDeviceSummary,
} from '../shared/contracts.js'
import type { ManagerEvent } from '../shared/manager.js'
import type { NotificationRecorder } from './notification-center-service.js'
import {
  alertNotification,
  notificationAllowed,
  notificationBrief,
  OracleNotifier,
  scheduleNotificationPayload,
  type NotificationCategory,
  type NotificationPayload,
  type NotificationScope,
} from '../shared/notifications.js'

interface HubEventSource {
  on(event: 'event', listener: (event: HubEvent) => void): unknown
  off(event: 'event', listener: (event: HubEvent) => void): unknown
  listSessions?(): Promise<ManagedSession[]>
}

function sameSubscription(
  left: PushSubscription | undefined,
  right: PushSubscription,
): boolean {
  return left !== undefined &&
    canonicalEndpoint(left.endpoint) === canonicalEndpoint(right.endpoint) &&
    left.keys.p256dh === right.keys.p256dh &&
    left.keys.auth === right.keys.auth
}

function endpointCollision(
  state: PushState,
  endpoint: string,
): 'active' | 'retired' | undefined {
  const endpointHash = hashEndpoint(endpoint)
  if (state.devices.some((device) =>
    !device.revokedAt &&
    device.endpointHash === endpointHash &&
    device.subscription,
  )) {
    return 'active'
  }
  return isKnownEndpoint(state, endpoint) ? 'retired' : undefined
}

interface OracleEventSource {
  on(event: 'event', listener: (event: ManagerEvent) => void): unknown
  off(event: 'event', listener: (event: ManagerEvent) => void): unknown
}

/** What the hub may send, read afresh for every notification. */
export interface PushPolicy {
  /** The settings profile's notification scope; unset sends everything. */
  scope?: () => NotificationScope | undefined
  /** Whether an open app is showing Oracle, which then needs no push. */
  oracleWatched?: () => boolean
  isScheduledSession?: (session: ManagedSession) => boolean
}

interface PushState {
  version: 2
  endpointIdentity?: 'transport'
  publicKey: string
  privateKey: string
  devices: PushDevice[]
  mutedSessions: string[]
}

interface LegacyPushState {
  publicKey: string
  privateKey: string
  subscriptions: PushSubscription[]
  mutedSessions: string[]
  checkpoint?: LegacyPushCheckpoint
}

interface LegacyPushCheckpoint {
  subscriptions: Record<string, string>
  mutedSessions: string[]
}

interface PushDevice {
  managementId: string
  label: string
  generic: boolean
  endpointHash: string
  retiredEndpointHashes: string[]
  grantHash?: string
  grantPending: boolean
  subscription?: PushSubscription
  revokedAt?: string
}

interface DeviceAdmission {
  managementId: string
  endpointHash: string
}

interface SessionDelivery {
  key: string
  mutedAtEvent: Promise<boolean>
  mutedAtRemoval?: boolean
  admit?: () => boolean
}

type PushSender = (
  subscription: PushSubscription,
  payload?: string | Buffer | null,
  options?: RequestOptions,
) => Promise<SendResult>

export class PushNotificationService {
  private readonly statePath: string
  private readonly migratedStatePath: string
  private state?: PushState
  private legacySnapshotDirty = false
  private writeQueue: Promise<void> = Promise.resolve()
  private manager?: HubEventSource
  private oracleSource?: OracleEventSource
  private scheduleSource?: HubEventSource
  private readonly oracle = new OracleNotifier()
  private policy: PushPolicy = {}
  private recorder?: NotificationRecorder
  private readonly actions = new Map<string, { notified: boolean }>()
  private readonly sessionStatuses = new Map<string, ManagedSession['status']>()
  private readonly pendingMutedSessions = new Map<string, symbol>()
  private readonly pendingSessionDeliveries = new Map<string, Set<SessionDelivery>>()

  constructor(
    dataDirectory: string,
    private readonly sender: PushSender = webPush.sendNotification,
    private readonly keyGenerator = webPush.generateVAPIDKeys,
  ) {
    this.statePath = path.join(dataDirectory, 'push-notifications.json')
    this.migratedStatePath = path.join(dataDirectory, 'push-notifications-v2.json')
  }

  async initialize(): Promise<void> {
    await mkdir(path.dirname(this.statePath), { recursive: true, mode: 0o700 })
    const current = await readSnapshot(this.migratedStatePath)
    const previous = await readSnapshot(this.statePath)
    const legacy = previous && previous.version !== 2 ? parseLegacyState(previous) : undefined
    // Early v2 builds could leave their state at the old path. Preserve it in
    // the companion file before restoring a readable v1 projection there.
    const state: PushState = current ? parseCurrentState(current)
      : legacy ? migrateLegacyState(legacy)
        : previous ? parseCurrentState(previous)
          : { version: 2, ...this.keyGenerator(), devices: [], mutedSessions: [] }
    const oldIdentities = state.endpointIdentity !== 'transport'
    const opaqueRetirements = oldIdentities && state.devices.some((device) =>
      device.revokedAt || device.retiredEndpointHashes.length > 0,
    )
    const normalized = normalizeDeviceIdentities(state)
    const reconciled = current && legacy && reconcileLegacyState(state, legacy)
    if (opaqueRetirements) {
      // Old raw hashes do not identify their canonical destination. Existing
      // grants cannot be carried forward safely when any may be an alias.
      for (const device of state.devices) {
        if (!device.revokedAt) revoke(device)
      }
    }
    state.endpointIdentity = 'transport'
    if (!current || normalized || reconciled || oldIdentities) {
      await this.persistSnapshot(state)
    }
    await this.persistLegacySnapshot(state)
    this.legacySnapshotDirty = false
    this.state = state
    webPush.setVapidDetails(
      process.env.AGENTIC_REMOTE_VAPID_SUBJECT?.trim() ||
        'https://example.com/agentic-remote',
      this.requireState().publicKey,
      this.requireState().privateKey,
    )
  }

  attach(manager: HubEventSource): void {
    this.manager = manager
    manager.on('event', this.handleEvent)
    void manager
      .listSessions?.()
      .then((sessions) => {
        for (const session of sessions) {
          if (this.recorder && !session.pendingPermission && !session.pendingUserInput) {
            void this.recorder.hub({ type: 'session.upserted', session }, true).catch((error: unknown) => {
              console.warn('Unable to seed notification center session state:', error)
            })
          }
          const key = this.sessionKey(session.computerId, session.id)
          if (!this.sessionStatuses.has(key)) {
            this.sessionStatuses.set(key, session.status)
          }
          if (session.pendingPermission || session.pendingUserInput) {
            this.handleEvent({ type: 'session.upserted', session })
          }
        }
      })
      .catch((error: unknown) => {
        console.warn('Unable to seed push notification session state:', error)
      })
  }

  setPolicy(policy: PushPolicy): void {
    this.policy = policy
  }

  setRecorder(recorder: NotificationRecorder | undefined): void {
    this.recorder = recorder
  }

  attachScheduleNotifications(source: HubEventSource): void {
    this.scheduleSource?.off('event', this.handleEvent)
    this.scheduleSource = source
    source.on('event', this.handleEvent)
  }

  /** Notifies Oracle's replies, failures, and requests for your OK. */
  attachOracle(source: OracleEventSource): void {
    this.oracleSource = source
    source.on('event', this.handleOracleEvent)
  }

  stop(): void {
    this.manager?.off('event', this.handleEvent)
    this.manager = undefined
    this.oracleSource?.off('event', this.handleOracleEvent)
    this.oracleSource = undefined
    this.scheduleSource?.off('event', this.handleEvent)
    this.scheduleSource = undefined
  }

  publicKey(): string {
    return this.requireState().publicKey
  }

  /** Compatibility for older browsers that only know endpoint subscriptions. */
  async subscribe(subscription: PushSubscription): Promise<void> {
    validateSubscription(subscription)
    const endpointHash = hashEndpoint(subscription.endpoint)
    await this.updateState((state) => {
      const existing = state.devices.find((device) =>
        !device.revokedAt && device.endpointHash === endpointHash,
      )
      if (existing) {
        if (!sameSubscription(existing.subscription, subscription)) {
          throw pushError('Push endpoint is already enrolled with different keys', 409)
        }
        return { changed: false, value: undefined }
      }
      if (isKnownEndpoint(state, subscription.endpoint)) {
        throw pushError('This push device has been revoked', 410)
      }
      state.devices.push(createDevice(subscription, 'Legacy device', false))
      return { changed: true, value: undefined }
    })
  }

  async unsubscribe(endpoint: string): Promise<void> {
    const endpointHash = hashEndpoint(endpoint)
    await this.updateState((state) => {
      let changed = false
      for (const device of state.devices) {
        if (device.revokedAt || device.endpointHash !== endpointHash) continue
        revoke(device)
        changed = true
      }
      return { changed, value: undefined }
    })
  }

  async enrollDevice(
    subscription: PushSubscription,
    label = 'This device',
  ): Promise<PushDeviceEnrollmentResult> {
    validateSubscription(subscription)
    const normalizedLabel = validateDeviceLabel(label)
    const endpointHash = hashEndpoint(subscription.endpoint)
    return this.updateState<PushDeviceEnrollmentResult>((state) => {
      const existing = state.devices.find((device) =>
        !device.revokedAt && device.endpointHash === endpointHash,
      )
      if (existing) {
        if (!sameSubscription(existing.subscription, subscription)) {
          throw pushError('Push endpoint is already enrolled with different keys', 409)
        }
        const grant = deviceGrant(state, existing.managementId)
        const grantHash = hashGrant(grant)
        const changed = existing.grantHash !== grantHash || existing.grantPending
        existing.subscription = subscription
        existing.endpointHash = endpointHash
        existing.grantHash = grantHash
        existing.grantPending = false
        return {
          changed,
          value: { managementId: existing.managementId, grant, created: false },
        }
      }
      if (isKnownEndpoint(state, subscription.endpoint)) {
        throw pushError('This push device has been revoked', 410)
      }
      const device = createDevice(subscription, normalizedLabel, false)
      const grant = deviceGrant(state, device.managementId)
      device.grantHash = hashGrant(grant)
      device.grantPending = false
      state.devices.push(device)
      return {
        changed: true,
        value: { managementId: device.managementId, grant, created: true },
      }
    })
  }

  async claimDevice(
    subscription: PushSubscription,
    label = 'This device',
  ): Promise<PushDeviceEnrollment | undefined> {
    validateSubscription(subscription)
    validateDeviceLabel(label)
    return this.updateState<PushDeviceEnrollment | undefined>((state) => {
      const device = state.devices.find((candidate) =>
        !candidate.revokedAt &&
        sameSubscription(candidate.subscription, subscription),
      )
      if (!device) return { changed: false, value: undefined }
      const grant = deviceGrant(state, device.managementId)
      const grantHash = hashGrant(grant)
      const changed = device.grantPending || device.grantHash !== grantHash
      device.subscription = subscription
      device.endpointHash = hashEndpoint(subscription.endpoint)
      device.grantHash = grantHash
      device.grantPending = false
      return {
        changed,
        value: { managementId: device.managementId, grant },
      }
    })
  }

  async refreshDevice(
    managementId: string,
    grant: string,
    subscription: PushSubscription,
  ): Promise<void> {
    validateSubscription(subscription)
    const suppliedGrantHash = hashGrant(grant)
    await this.updateState((state) => {
      const device = state.devices.find((candidate) =>
        candidate.managementId === managementId,
      )
      if (!device) throw pushError('Push device not found', 404)
      if (device.revokedAt) throw pushError('This push device has been revoked', 410)
      if (!device.grantHash || device.grantHash !== suppliedGrantHash) {
        throw pushError('Push device grant is invalid', 403)
      }
      const nextHash = hashEndpoint(subscription.endpoint)
      if (device.endpointHash !== nextHash) {
        const collision = endpointCollision(state, subscription.endpoint)
        if (collision === 'active') {
          throw pushError('Push endpoint is already enrolled', 409)
        }
        if (collision === 'retired') {
          throw pushError('This push endpoint has been retired', 410)
        }
        device.retiredEndpointHashes = [
          ...new Set([...device.retiredEndpointHashes, device.endpointHash]),
        ]
      }
      device.subscription = subscription
      device.endpointHash = nextHash
      return { changed: true, value: undefined }
    })
  }

  devices(): PushDeviceSummary[] {
    return this.requireState().devices
      .filter((device) => !device.revokedAt && device.subscription)
      .map(({ managementId, label, generic }) => ({ managementId, label, generic }))
      .sort((left, right) => left.label.localeCompare(right.label) ||
        left.managementId.localeCompare(right.managementId))
  }

  async updateDevice(
    managementId: string,
    updates: { label?: string; generic?: boolean },
  ): Promise<void> {
    const label = updates.label === undefined
      ? undefined
      : validateDeviceLabel(updates.label)
    await this.updateState((state) => {
      const device = state.devices.find((candidate) =>
        candidate.managementId === managementId && !candidate.revokedAt && candidate.subscription,
      )
      if (!device) throw pushError('Push device not found', 404)
      let changed = false
      if (label !== undefined && label !== device.label) {
        device.label = label
        changed = true
      }
      if (updates.generic !== undefined && updates.generic !== device.generic) {
        device.generic = updates.generic
        changed = true
      }
      return { changed, value: undefined }
    })
  }

  async revokeDevice(managementId: string): Promise<void> {
    await this.updateState((state) => {
      const device = state.devices.find((candidate) =>
        candidate.managementId === managementId,
      )
      if (!device || device.revokedAt) {
        return { changed: false, value: undefined }
      }
      revoke(device)
      return { changed: true, value: undefined }
    })
  }

  settings(): { mutedSessions: string[] } {
    return {
      mutedSessions: [...this.requireState().mutedSessions],
    }
  }

  async setSessionMuted(
    computerId: string,
    sessionId: string,
    muted: boolean,
  ): Promise<{ mutedSessions: string[] }> {
    const key = this.sessionKey(computerId, sessionId)
    const fallback = await this.updateState((state) => {
      const release = muted ? undefined : this.pendingMutedSessions.get(key)
      const mutedSessions = new Set(state.mutedSessions)
      if (muted) mutedSessions.add(key)
      else mutedSessions.delete(key)
      const next = [...mutedSessions].sort()
      if (next.length === state.mutedSessions.length &&
          next.every((session, index) => session === state.mutedSessions[index])) {
        return { changed: false, value: release }
      }
      state.mutedSessions = next
      return { changed: true, value: release }
    })
    if (fallback && this.pendingMutedSessions.get(key) === fallback) {
      this.pendingMutedSessions.delete(key)
    }
    return this.settings()
  }

  /** Sent whatever the scope: you asked for it, to check this device. */
  async sendTestNotification(): Promise<{ sent: number }> {
    const sent = await this.sendPayload({
      title: 'Agentic Remote notifications work',
      body: 'High priority for actions; low priority when work finishes.',
      tag: 'agentic-remote-test',
      priority: 'normal',
      data: { url: '/' },
    })
    return { sent }
  }

  private readonly handleOracleEvent = (event: ManagerEvent) => {
    const persisted = this.recorder?.oracle(event)
    if (persisted) {
      void persisted.catch((error: unknown) => {
        console.warn('Unable to persist Oracle notification:', error)
      })
    }
    this.deliverOracleEvent(event, persisted)
  }

  private readonly deliverOracleEvent = (event: ManagerEvent, persisted?: Promise<void>) => {
    // Classified even when it will not be sent, so a notification held while
    // you watched Oracle is not sent later.
    const payload = this.oracle.next(event)
    if (!payload || this.policy.oracleWatched?.()) return
    void this.sendPayload(payload, 'oracle', persisted).catch((error: unknown) => {
      console.warn('Unable to send Oracle push notification:', error)
    })
  }

  private readonly handleEvent = (event: HubEvent) => {
    const persisted = this.recorder?.hub(event)
    if (persisted) {
      void persisted.catch((error: unknown) => {
        console.warn('Unable to persist hub notification:', error)
      })
    }
    this.deliverEvent(event, persisted)
  }

  private readonly deliverEvent = (event: HubEvent, persisted?: Promise<void>) => {
    if (event.type === 'schedule.run.notification') {
      const record = event.notification
      const key = record.computerId && record.sessionId
        ? this.sessionKey(record.computerId, record.sessionId)
        : undefined
      if (record.muted) return
      const delivery = key ? this.sessionDelivery(key) : undefined
      void this.sendPayload(scheduleNotificationPayload(record), 'session', persisted, delivery).catch((error: unknown) => {
        console.warn('Unable to send schedule outcome notification:', error)
      })
      return
    }
    if (event.type === 'computer.removed') {
      const prefix = `${event.computerId}:`
      for (const key of this.actions.keys()) {
        if (key.startsWith(prefix)) {
          this.actions.delete(key)
        }
      }
      for (const key of this.sessionStatuses.keys()) {
        if (key.startsWith(prefix)) {
          this.sessionStatuses.delete(key)
        }
      }
      this.removeMutedSessions(prefix, false)
      return
    }
    if (event.type === 'session.removed') {
      const removedKey = this.sessionKey(event.computerId, event.sessionId)
      this.removeSessionQuestions(event.computerId, event.sessionId)
      this.sessionStatuses.delete(removedKey)
      if (event.replacedBy) {
        // Clearing replaces a session rather than ending it. The mute belongs
        // to the conversation, so silencing it must survive being cleared.
        this.moveMutedSession(
          removedKey,
          this.sessionKey(event.computerId, event.replacedBy),
        )
      } else {
        this.removeMutedSessions(removedKey, true)
      }
      return
    }
    if (event.type === 'error') {
      if (event.notify) {
        void this.notifyAlert(event.computerId, event.message, persisted).catch((error: unknown) => {
          console.warn('Unable to send alert push notification:', error)
        })
      }
      return
    }
    if (event.type !== 'session.upserted') {
      return
    }
    const session = event.session
    if (this.policy.isScheduledSession?.(session)) return
    const sessionKey = this.sessionKey(session.computerId, session.id)
    const previousStatus = this.sessionStatuses.get(sessionKey)
    this.sessionStatuses.set(sessionKey, session.status)
    const prefix = `${session.computerId}:${session.id}:`
    const action = session.pendingPermission
      ? {
          key: `${prefix}permission:${session.pendingPermission.requestId}`,
          brief: session.pendingPermission.title,
        }
      : session.pendingUserInput
        ? {
            key: `${prefix}question:${session.pendingUserInput.requestId}`,
            brief: session.pendingUserInput.question,
          }
        : undefined
    for (const key of this.actions.keys()) {
      if (key.startsWith(prefix) && key !== action?.key) {
        this.actions.delete(key)
      }
    }
    if (action) {
      const tracked = this.actions.get(action.key) ?? { notified: false }
      if (tracked.notified) return
      this.actions.set(action.key, tracked)
      const delivery = this.sessionDelivery(sessionKey, () => {
        if (tracked.notified || this.actions.get(action.key) !== tracked) return false
        tracked.notified = true
        return true
      })
      void this.notifyAction(session, action.brief, delivery, persisted).catch((error: unknown) => {
        console.warn('Unable to send action-needed push notification:', error)
      })
    }
    if (
      previousStatus === 'running' &&
      session.status === 'idle' &&
      !session.pendingPermission &&
      !session.pendingUserInput &&
      !session.queuedCount
    ) {
      void this.notifyCompletion(session, this.sessionDelivery(sessionKey), persisted).catch((error: unknown) => {
        console.warn('Unable to send completion push notification:', error)
      })
    }
  }

  private removeSessionQuestions(computerId: string, sessionId: string): void {
    const prefix = `${computerId}:${sessionId}:`
    for (const key of this.actions.keys()) {
      if (key.startsWith(prefix)) {
        this.actions.delete(key)
      }
    }
  }

  private sessionKey(computerId: string, sessionId: string): string {
    return `${computerId}:${sessionId}`
  }

  private moveMutedSession(fromKey: string, toKey: string): void {
    const sealDeliveries = this.sealPendingDeliveries((key) => key === fromKey)
    const transfer = Symbol()
    if (this.isSessionMuted(fromKey)) this.pendingMutedSessions.set(toKey, transfer)
    void this.updateState((state) => {
      sealDeliveries()
      // Earlier writes may not have installed the source mute when the
      // removal event arrived. Decide against the state at the queue head.
      if (!state.mutedSessions.includes(fromKey) && !this.pendingMutedSessions.has(fromKey)) {
        return { changed: false, value: undefined }
      }
      this.pendingMutedSessions.set(toKey, transfer)
      state.mutedSessions = [...new Set([
        ...state.mutedSessions.filter((session) => session !== fromKey),
        toKey,
      ])]
      return { changed: true, value: undefined }
    }).then(() => {
      if (this.pendingMutedSessions.get(toKey) === transfer) this.pendingMutedSessions.delete(toKey)
    }, (error: unknown) => {
      console.warn('Unable to persist notification mute transfer:', error)
    })
  }

  private isSessionMuted(sessionKey: string): boolean {
    return this.pendingMutedSessions.has(sessionKey) ||
      this.requireState().mutedSessions.includes(sessionKey)
  }

  private sessionDelivery(key: string, admit?: () => boolean): SessionDelivery {
    // Read after earlier mute changes but before later cleanup or unmute.
    return { key, mutedAtEvent: this.writeQueue.then(() => this.isSessionMuted(key)), admit }
  }

  private trackSessionDelivery(delivery: SessionDelivery): () => void {
    const deliveries = this.pendingSessionDeliveries.get(delivery.key) ?? new Set()
    deliveries.add(delivery)
    this.pendingSessionDeliveries.set(delivery.key, deliveries)
    return () => {
      deliveries.delete(delivery)
      if (!deliveries.size && this.pendingSessionDeliveries.get(delivery.key) === deliveries) {
        this.pendingSessionDeliveries.delete(delivery.key)
      }
    }
  }

  private sealPendingDeliveries(matches: (key: string) => boolean): () => void {
    const closed = [...this.pendingSessionDeliveries].filter(([key]) => matches(key))
    for (const [key] of closed) this.pendingSessionDeliveries.delete(key)
    return () => {
      for (const [key, deliveries] of closed) {
        if (!this.isSessionMuted(key)) continue
        for (const delivery of deliveries) delivery.mutedAtRemoval = true
      }
    }
  }

  private removeMutedSessions(value: string, exact: boolean): void {
    const matches = (key: string) => exact ? key === value : key.startsWith(value)
    const sealDeliveries = this.sealPendingDeliveries(matches)
    void this.updateState((state) => {
      sealDeliveries()
      for (const key of this.pendingMutedSessions.keys()) {
        if (matches(key)) this.pendingMutedSessions.delete(key)
      }
      const remaining = state.mutedSessions.filter((session) => !matches(session))
      if (remaining.length === state.mutedSessions.length) {
        return { changed: false, value: undefined }
      }
      state.mutedSessions = remaining
      return { changed: true, value: undefined }
    }).catch((error: unknown) => {
      console.warn('Unable to persist notification mute cleanup:', error)
    })
  }

  private async notifyAction(
    session: ManagedSession,
    action: string,
    delivery: SessionDelivery,
    persisted?: Promise<void>,
  ): Promise<void> {
    await this.sendPayload({
      title: `Action needed · ${session.title}`,
      body: `${session.computerName} · ${brief(action)}`,
      tag: `agentic-action-${session.computerId}-${session.id}`,
      priority: 'high',
      data: {
        url: `/?computer=${encodeURIComponent(session.computerId)}&session=${encodeURIComponent(session.id)}`,
      },
    }, 'session', persisted, delivery)
  }

  private async notifyAlert(
    computerId: string | undefined,
    message: string,
    persisted?: Promise<void>,
  ): Promise<void> {
    await this.sendPayload(alertNotification(computerId, message), 'alert', persisted)
  }

  private async notifyCompletion(
    session: ManagedSession,
    delivery: SessionDelivery,
    persisted?: Promise<void>,
  ): Promise<void> {
    await this.sendPayload({
      title: `Finished · ${session.title}`,
      body: `${session.computerName} · No action needed`,
      tag: `agentic-finished-${session.computerId}-${session.id}`,
      priority: 'low',
      data: {
        url: `/?computer=${encodeURIComponent(session.computerId)}&session=${encodeURIComponent(session.id)}`,
      },
    }, 'session', persisted, delivery)
  }

  /** Without a category, as for a test, the scope does not apply. */
  private sendPayload(
    payload: NotificationPayload,
    category?: NotificationCategory,
    persisted?: Promise<void>,
    delivery?: SessionDelivery,
  ): Promise<number> {
    const untrack = delivery ? this.trackSessionDelivery(delivery) : undefined
    const send = this.sendToDevices(payload, category, persisted, delivery)
    return untrack ? send.finally(untrack) : send
  }

  private async sendToDevices(
    payload: NotificationPayload,
    category?: NotificationCategory,
    persisted?: Promise<void>,
    delivery?: SessionDelivery,
  ): Promise<number> {
    if (category && !notificationAllowed(this.policy.scope?.(), category)) {
      return 0
    }
    const candidates = this.requireState().devices
      .filter((device) => !device.revokedAt && device.subscription)
      .map((device): DeviceAdmission => ({
        managementId: device.managementId,
        endpointHash: device.endpointHash,
      }))
    if (candidates.length === 0) {
      return 0
    }
    if (delivery && await delivery.mutedAtEvent) return 0
    if (persisted) await persisted
    await this.writeQueue
    if (delivery && (delivery.mutedAtRemoval || this.isSessionMuted(delivery.key))) return 0
    const expired: { candidate: DeviceAdmission; subscription: PushSubscription }[] = []
    const failures: unknown[] = []
    let sent = 0
    let admitted: boolean | undefined
    await Promise.all(
      candidates.map(async (candidate) => {
        const device = this.requireState().devices.find((entry) =>
          entry.managementId === candidate.managementId &&
          !entry.revokedAt &&
          entry.subscription &&
          entry.endpointHash === candidate.endpointHash,
        )
        if (!device?.subscription) return
        admitted ??= delivery?.admit?.() ?? true
        if (!admitted) return
        const { subscription } = device
        const devicePayload = device.generic
          ? genericPayload(payload)
          : payload
        try {
          await this.sender(subscription, JSON.stringify(devicePayload), {
            TTL: payload.priority === 'high' ? 3_600 : 900,
            urgency:
              payload.priority === 'high'
                ? 'high'
                : payload.priority === 'low'
                  ? 'low'
                  : 'normal',
          })
          sent += 1
        } catch (error) {
          const statusCode = (error as { statusCode?: number }).statusCode
          if (statusCode === 404 || statusCode === 410) {
            expired.push({ candidate, subscription })
            return
          }
          failures.push(new Error(
            typeof statusCode === 'number' && Number.isInteger(statusCode)
              ? `Push delivery failed with status ${statusCode}`
              : 'Push delivery failed',
          ))
        }
      }),
    )
    for (const { candidate, subscription } of expired) {
      await this.expireDevice(candidate, subscription)
    }
    if (failures.length > 0) {
      throw new AggregateError(
        failures,
        'Some push notifications could not be delivered',
      )
    }
    return sent
  }

  private async expireDevice(candidate: DeviceAdmission, subscription: PushSubscription): Promise<void> {
    await this.updateState((state) => {
      const device = state.devices.find((entry) =>
        entry.managementId === candidate.managementId &&
        !entry.revokedAt &&
        entry.endpointHash === candidate.endpointHash &&
        sameSubscription(entry.subscription, subscription),
      )
      if (!device) return { changed: false, value: undefined }
      revoke(device)
      return { changed: true, value: undefined }
    })
  }

  private requireState(): PushState {
    if (!this.state) {
      throw new Error('Push notification service is not initialized')
    }
    return this.state
  }

  private updateState<T>(
    update: (state: PushState) => { changed: boolean; value: T },
  ): Promise<T> {
    const task = this.writeQueue.then(async () => {
      const next = structuredClone(this.requireState())
      const outcome = update(next)
      if (outcome.changed) {
        await this.persistSnapshot(next)
        this.state = next
        this.legacySnapshotDirty = true
      }
      // A retry can already be reflected in v2 without having made rollback safe.
      if (this.legacySnapshotDirty) {
        await this.persistLegacySnapshot(this.requireState())
        this.legacySnapshotDirty = false
      }
      return outcome.value
    })
    this.writeQueue = task.then(() => undefined, () => undefined)
    return task
  }

  private async persistSnapshot(state: PushState): Promise<void> {
    await writeDurableSnapshot(this.migratedStatePath, state)
  }

  private async persistLegacySnapshot(state: PushState): Promise<void> {
    const subscriptions = legacySubscriptions(state)
    await writeDurableSnapshot(this.statePath, {
      version: 1,
      publicKey: state.publicKey,
      privateKey: state.privateKey,
      subscriptions,
      mutedSessions: state.mutedSessions,
      // v1 retains unknown top-level fields on writes. Keeping the projection
      // here lets the next v2 start distinguish v1 edits from a stale copy.
      checkpoint: legacyCheckpoint(subscriptions, state.mutedSessions),
    })
  }
}

async function writeDurableSnapshot(filePath: string, snapshot: unknown): Promise<void> {
  const temporaryPath = `${filePath}.${randomUUID()}.tmp`
  let renamed = false
  try {
    const file = await open(temporaryPath, 'wx', 0o600)
    try {
      await file.writeFile(JSON.stringify(snapshot, null, 2))
      await file.sync()
    } finally {
      await file.close()
    }
    await rename(temporaryPath, filePath)
    renamed = true
    const directory = await open(path.dirname(filePath), 'r')
    try {
      await directory.sync()
    } finally {
      await directory.close()
    }
  } catch (error) {
    if (!renamed) {
      try {
        await unlink(temporaryPath)
      } catch (cleanupError) {
        if ((cleanupError as NodeJS.ErrnoException).code !== 'ENOENT') {
          throw new AggregateError(
            [error, cleanupError],
            'Unable to persist or clean up push notification state',
          )
        }
      }
    }
    throw error
  }
}

function asRecord(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Unsupported push notification state format')
  }
  return value as Record<string, unknown>
}

async function readSnapshot(filePath: string): Promise<Record<string, unknown> | undefined> {
  try {
    return asRecord(JSON.parse(await readFile(filePath, 'utf8')) as unknown)
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
    return undefined
  }
}

function parseLegacyState(record: Record<string, unknown>): LegacyPushState {
  if (
    record.version !== 1 ||
    typeof record.publicKey !== 'string' || !record.publicKey ||
    typeof record.privateKey !== 'string' || !record.privateKey ||
    !Array.isArray(record.subscriptions) ||
    (record.mutedSessions !== undefined &&
      (!Array.isArray(record.mutedSessions) ||
        !record.mutedSessions.every((value) => typeof value === 'string')))
  ) {
    throw new Error('Unsupported push notification state format')
  }
  return {
    publicKey: record.publicKey,
    privateKey: record.privateKey,
    subscriptions: record.subscriptions.map(parseSubscription),
    mutedSessions: (record.mutedSessions as string[] | undefined) ?? [],
    checkpoint: record.checkpoint === undefined ? undefined : parseLegacyCheckpoint(record.checkpoint),
  }
}

function parseLegacyCheckpoint(value: unknown): LegacyPushCheckpoint {
  const record = asRecord(value)
  const subscriptions = Object.entries(asRecord(record.subscriptions))
  const hash = /^[a-f0-9]{64}$/
  if (
    !Array.isArray(record.mutedSessions) ||
    !record.mutedSessions.every((key) => typeof key === 'string') ||
    !subscriptions.every(([endpoint, details]) =>
      hash.test(endpoint) && typeof details === 'string' && hash.test(details))
  ) {
    throw new Error('Unsupported push notification state format')
  }
  return {
    subscriptions: Object.fromEntries(subscriptions) as Record<string, string>,
    mutedSessions: record.mutedSessions as string[],
  }
}

function migrateLegacyState(legacy: LegacyPushState): PushState {
  const endpoints = new Set<string>()
  return {
    version: 2,
    endpointIdentity: 'transport',
    publicKey: legacy.publicKey,
    privateKey: legacy.privateKey,
    mutedSessions: legacy.mutedSessions,
    devices: legacy.subscriptions.flatMap((subscription, index) => {
      const endpoint = hashEndpoint(subscription.endpoint)
      if (endpoints.has(endpoint)) return []
      endpoints.add(endpoint)
      return [createDevice(subscription, `Legacy device ${index + 1}`, false)]
    }),
  }
}

function legacySubscriptions(state: PushState): PushSubscription[] {
  return state.devices.flatMap((device) =>
    !device.revokedAt && !device.generic && device.subscription ? [device.subscription] : [])
}

function subscriptionFingerprint(subscription: PushSubscription): string {
  return createHash('sha256').update(JSON.stringify([
    subscription.keys.p256dh, subscription.keys.auth, subscription.expirationTime ?? null,
  ])).digest('hex')
}

function legacyCheckpoint(subscriptions: PushSubscription[], mutedSessions: string[]): LegacyPushCheckpoint {
  return {
    subscriptions: Object.fromEntries(subscriptions.map((subscription) =>
      [hashLegacyEndpoint(subscription.endpoint), subscriptionFingerprint(subscription)])),
    mutedSessions,
  }
}

function reconcileLegacyState(state: PushState, legacy: LegacyPushState): boolean {
  if (state.publicKey !== legacy.publicKey || state.privateKey !== legacy.privateKey) {
    throw new Error('Push notification state files use different VAPID keys')
  }
  const checkpoint = legacy.checkpoint ?? legacyCheckpoint(legacySubscriptions(state), state.mutedSessions)
  const subscriptions = new Map(legacy.subscriptions.map((subscription) =>
    [hashLegacyEndpoint(subscription.endpoint), subscription]))
  const previousMutes = new Set(checkpoint.mutedSessions)
  const legacyMutes = new Set(legacy.mutedSessions)
  const mergedMutes = new Set(state.mutedSessions)
  for (const key of previousMutes) {
    if (!legacyMutes.has(key)) mergedMutes.delete(key)
  }
  for (const key of legacyMutes) {
    if (!previousMutes.has(key)) mergedMutes.add(key)
  }
  const mutes = [...mergedMutes].sort()
  let changed = mutes.length !== state.mutedSessions.length ||
    mutes.some((key, index) => key !== state.mutedSessions[index])
  state.mutedSessions = mutes
  for (const device of state.devices) {
    if (device.revokedAt || !device.subscription) continue
    // The rollback snapshot still uses the original URL strings and hashes.
    const hash = hashLegacyEndpoint(device.subscription.endpoint)
    const subscription = subscriptions.get(hash)
    const before = checkpoint.subscriptions[hash]
    if (!subscription && before !== undefined) {
      revoke(device)
      changed = true
    } else if (subscription && subscriptionFingerprint(subscription) !== before &&
        (!sameSubscription(device.subscription, subscription) ||
          device.subscription?.expirationTime !== subscription.expirationTime)) {
      device.subscription = subscription
      changed = true
    }
  }
  for (const [hash, subscription] of subscriptions) {
    // The old release cannot know about tombstones or the v2 privacy setting.
    if (checkpoint.subscriptions[hash] !== undefined || isKnownEndpoint(state, subscription.endpoint)) continue
    state.devices.push(createDevice(subscription, `Legacy device ${state.devices.length + 1}`, false))
    changed = true
  }
  return changed
}

function parseCurrentState(record: Record<string, unknown>): PushState {
  if (
    record.version !== 2 ||
    (record.endpointIdentity !== undefined && record.endpointIdentity !== 'transport') ||
    typeof record.publicKey !== 'string' || !record.publicKey ||
    typeof record.privateKey !== 'string' || !record.privateKey ||
    !Array.isArray(record.devices) ||
    !Array.isArray(record.mutedSessions) ||
    !record.mutedSessions.every((value) => typeof value === 'string')
  ) {
    throw new Error('Unsupported push notification state format')
  }
  return {
    version: 2,
    endpointIdentity: record.endpointIdentity as PushState['endpointIdentity'],
    publicKey: record.publicKey,
    privateKey: record.privateKey,
    devices: record.devices.map((value) => {
      const device = asRecord(value)
      if (
        typeof device.managementId !== 'string' ||
        !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(device.managementId) ||
        typeof device.label !== 'string' ||
        typeof device.generic !== 'boolean' ||
        typeof device.endpointHash !== 'string' ||
        !/^[a-f0-9]{64}$/.test(device.endpointHash) ||
        !Array.isArray(device.retiredEndpointHashes) ||
        !device.retiredEndpointHashes.every((hash) =>
          typeof hash === 'string' && /^[a-f0-9]{64}$/.test(hash),
        ) ||
        typeof device.grantPending !== 'boolean' ||
        (device.grantPending && device.grantHash !== undefined) ||
        (device.grantHash !== undefined &&
          (typeof device.grantHash !== 'string' ||
            !/^[a-f0-9]{64}$/.test(device.grantHash))) ||
        (device.revokedAt !== undefined && typeof device.revokedAt !== 'string')
      ) {
        throw new Error('Unsupported push notification state format')
      }
      const subscription = device.subscription === undefined
        ? undefined
        : parseSubscription(device.subscription)
      if (
        (device.revokedAt && subscription) ||
        (!device.revokedAt && !subscription) ||
        (subscription && hashEndpoint(subscription.endpoint) !== device.endpointHash &&
          hashLegacyEndpoint(subscription.endpoint) !== device.endpointHash) ||
        (!device.revokedAt && !device.grantPending && !device.grantHash)
      ) {
        throw new Error('Unsupported push notification state format')
      }
      return {
        managementId: device.managementId,
        label: validateDeviceLabel(device.label),
        generic: device.generic,
        endpointHash: device.endpointHash,
        retiredEndpointHashes: device.retiredEndpointHashes as string[],
        grantHash: device.grantHash as string | undefined,
        grantPending: device.grantPending,
        subscription,
        revokedAt: device.revokedAt as string | undefined,
      }
    }),
    mutedSessions: record.mutedSessions as string[],
  }
}

function normalizeDeviceIdentities(state: PushState): boolean {
  const active = new Map<string, PushDevice[]>()
  const retired = new Set<string>()
  let changed = false
  for (const device of state.devices) {
    for (const hash of device.retiredEndpointHashes) retired.add(hash)
    if (!device.subscription) {
      retired.add(device.endpointHash)
      continue
    }
    const hash = hashEndpoint(device.subscription.endpoint)
    if (hash !== device.endpointHash) {
      device.endpointHash = hash
      changed = true
    }
    const devices = active.get(hash)
    if (devices) devices.push(device)
    else active.set(hash, [device])
  }
  for (const [hash, devices] of active) {
    // Do not guess which grant or privacy setting should win a preexisting conflict.
    if (devices.length === 1 && !retired.has(hash)) continue
    for (const device of devices) revoke(device)
    changed = true
  }
  return changed
}

function validateSubscription(subscription: PushSubscription): PushSubscription {
  if (
    !subscription ||
    typeof subscription.endpoint !== 'string' ||
    !subscription.endpoint ||
    typeof subscription.keys?.p256dh !== 'string' ||
    !subscription.keys.p256dh ||
    typeof subscription.keys?.auth !== 'string' ||
    !subscription.keys.auth
  ) {
    throw new Error('Invalid push subscription')
  }
  return subscription
}

function parseSubscription(value: unknown): PushSubscription {
  const record = asRecord(value)
  const keys = asRecord(record.keys)
  const { endpoint, expirationTime } = record
  if (
    typeof endpoint !== 'string' ||
    !endpoint ||
    (expirationTime !== undefined &&
      expirationTime !== null &&
      typeof expirationTime !== 'number') ||
    typeof keys.p256dh !== 'string' ||
    !keys.p256dh ||
    typeof keys.auth !== 'string' ||
    !keys.auth
  ) {
    throw new Error('Unsupported push notification state format')
  }
  return {
    endpoint,
    expirationTime: expirationTime as number | null | undefined,
    keys: { p256dh: keys.p256dh, auth: keys.auth },
  }
}

function validateDeviceLabel(value: string): string {
  const label = value.trim()
  if (
    !label ||
    [...label].length > 64 ||
    [...label].some((character) => {
      const codePoint = character.codePointAt(0) ?? -1
      return codePoint < 32 || (codePoint >= 127 && codePoint <= 159)
    })
  ) {
    throw pushError('Device labels must be 1–64 characters without control characters', 400)
  }
  return label
}

function createDevice(
  subscription: PushSubscription,
  label: string,
  generic: boolean,
  grantHash?: string,
): PushDevice {
  return {
    managementId: randomUUID(),
    label,
    generic,
    endpointHash: hashEndpoint(subscription.endpoint),
    retiredEndpointHashes: [],
    ...(grantHash ? { grantHash } : {}),
    grantPending: !grantHash,
    subscription,
  }
}

function revoke(device: PushDevice): void {
  if (device.subscription) {
    device.retiredEndpointHashes = [
      ...new Set([...device.retiredEndpointHashes, device.endpointHash]),
    ]
  }
  delete device.subscription
  delete device.grantHash
  device.grantPending = false
  device.revokedAt = new Date().toISOString()
}

function isKnownEndpoint(state: PushState, endpoint: string): boolean {
  const endpointHash = hashEndpoint(endpoint)
  const legacyHash = hashLegacyEndpoint(endpoint)
  return state.devices.some((device) =>
    device.endpointHash === endpointHash ||
    device.endpointHash === legacyHash ||
    device.retiredEndpointHashes.includes(endpointHash) ||
    device.retiredEndpointHashes.includes(legacyHash),
  )
}

function deviceGrant(state: PushState, managementId: string): string {
  return createHmac('sha256', state.privateKey)
    .update(`agentic-remote-push-device:${managementId}`)
    .digest('base64url')
}

function hashGrant(grant: string): string {
  if (!/^[A-Za-z0-9_-]{43}$/.test(grant)) {
    throw pushError('Invalid push device grant', 400)
  }
  return createHash('sha256').update(grant).digest('hex')
}

function hashEndpoint(endpoint: string): string {
  return hashLegacyEndpoint(canonicalEndpoint(endpoint))
}

function hashLegacyEndpoint(endpoint: string): string {
  return createHash('sha256').update(endpoint).digest('hex')
}

function canonicalEndpoint(endpoint: string): string {
  const url = new URL(endpoint)
  const port = url.port && url.port !== '443' ? `:${url.port}` : ''
  // web-push sends HTTPS to hostname/port with pathname + search, not href.
  return `https://${url.hostname.toLowerCase()}${port}${url.pathname || '/'}${url.search}`
}

function pushError(message: string, statusCode: number): Error & { statusCode: number } {
  return Object.assign(new Error(message), { statusCode })
}

function genericPayload(payload: NotificationPayload): NotificationPayload {
  return {
    ...payload,
    title: 'Agentic Remote',
    body: 'You have an update. Open Agentic Remote for details.',
  }
}

function brief(value: string): string {
  return notificationBrief(value)
}
