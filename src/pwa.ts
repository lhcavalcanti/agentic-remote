import {
  claimPushDevice,
  deletePushSubscription,
  enrollPushDevice,
  getPushPublicKey,
  refreshPushDevice,
  revokePushDevice,
} from './api'
import type { PushDeviceEnrollment, PushDeviceEnrollmentResult } from '../shared/contracts'
import { parseAppVersion, type AppVersion } from '../shared/app-version'
import { SubmissionError } from '../shared/submission-error'
import { hubFetch } from './hub-sign-in'

export const PWA_UPDATE_EVENT = 'agentic-remote:update-ready'
let announcedUpdateIdentity: string | undefined
const PUSH_DEVICE_STORAGE_KEY = 'agentic-remote.push-device.v1'

/**
 * The release this page was loaded from, which vite.config.ts writes into
 * index.html rather than the bundle, so unchanged chunks keep their names.
 */
export function runningAppVersion(): AppVersion | undefined {
  const content = (name: string) =>
    document.querySelector<HTMLMetaElement>(`meta[name="${name}"]`)?.content
  const version = content('agentic-remote-version')
  const buildId = content('agentic-remote-build')
  if (version === undefined || buildId === undefined) {
    return undefined
  }
  try {
    return parseAppVersion({ version, buildId })
  } catch {
    return undefined
  }
}

function pageVersion(): AppVersion {
  const running = runningAppVersion()
  if (!running) {
    throw new Error('This page does not record its build; reload Agentic Remote')
  }
  return running
}

function workerUrl(version: AppVersion): string {
  return `/sw.js?v=${encodeURIComponent(version.buildId ?? version.version)}`
}

const workerOptions: RegistrationOptions = {
  scope: '/',
  updateViaCache: 'none',
}

function applicationServerKey(value: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (value.length % 4)) % 4)
  const decoded = atob((value + padding).replaceAll('-', '+').replaceAll('_', '/'))
  const bytes = new Uint8Array(new ArrayBuffer(decoded.length))
  for (let index = 0; index < decoded.length; index += 1) {
    bytes[index] = decoded.charCodeAt(index)
  }
  return bytes
}

function encodeServerKey(value: ArrayBuffer): string {
  const bytes = new Uint8Array(value)
  let binary = ''
  for (const byte of bytes) {
    binary += String.fromCharCode(byte)
  }
  return btoa(binary)
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '')
}

function normalizeServerKey(value: string): string {
  return value.replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
}

function subscriptionUsesKey(
  subscription: PushSubscription,
  serverKey: string,
): boolean {
  const applied = subscription.options?.applicationServerKey
  if (!applied) {
    return false
  }
  return encodeServerKey(applied) === normalizeServerKey(serverKey)
}

export function pushNotificationsSupported(): boolean {
  return (
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  )
}

export function installedAsApp(): boolean {
  return (
    (typeof window.matchMedia === 'function' &&
      window.matchMedia('(display-mode: standalone)').matches) ||
    ('standalone' in navigator &&
      (navigator as Navigator & { standalone?: boolean }).standalone === true)
  )
}

/** Whether this is an iPhone or iPad; an iPad calls itself a Mac with a touch screen. */
export function onIPhoneOrIPad(): boolean {
  return /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1)
}

export async function pushSubscription(): Promise<PushSubscription | null> {
  if (!pushNotificationsSupported()) {
    return null
  }
  return (await navigator.serviceWorker.ready).pushManager.getSubscription()
}

function storedPushDevice(): PushDeviceEnrollment | undefined {
  const value = window.localStorage.getItem(PUSH_DEVICE_STORAGE_KEY)
  if (!value) return undefined
  let parsed: unknown
  try {
    parsed = JSON.parse(value) as unknown
  } catch {
    throw new Error('This browser’s saved push-device grant is unreadable. Disable and re-enable notifications.')
  }
  if (
    !parsed ||
    typeof parsed !== 'object' ||
    Array.isArray(parsed)
  ) {
    throw new Error('This browser’s saved push-device grant is invalid. Disable and re-enable notifications.')
  }
  const record = parsed as Record<string, unknown>
  if (
    typeof record.managementId !== 'string' ||
    !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(record.managementId) ||
    typeof record.grant !== 'string' ||
    !/^[A-Za-z0-9_-]{43}$/.test(record.grant)
  ) {
    throw new Error('This browser’s saved push-device grant is invalid. Disable and re-enable notifications.')
  }
  return { managementId: record.managementId, grant: record.grant }
}

export function pushDeviceManagementId(): string | undefined {
  return storedPushDevice()?.managementId
}

export async function refreshPushDeviceSubscription(
  subscription: PushSubscription,
  expectedManagementId?: string,
): Promise<boolean> {
  const device = storedPushDevice()
  if (!device || (expectedManagementId !== undefined && device.managementId !== expectedManagementId)) return false
  await refreshPushDevice(device.managementId, device.grant, subscription.toJSON())
  return true
}

/** Null confirms no active match; undefined means the result is inconclusive. */
export async function claimPushDeviceSubscription(
  subscription: PushSubscription,
  previousManagementId?: string,
): Promise<string | null | undefined> {
  const previous = storedPushDevice()
  if (previous?.managementId !== previousManagementId) return undefined
  const serialized = subscription.toJSON()
  const enrollment = await claimPushDevice(serialized)
  if (enrollment === undefined) return undefined
  return withPushSubscriptionLock(async () => {
    const native = await pushSubscription()
    if (native?.endpoint !== subscription.endpoint) return undefined
    const keys = native.toJSON().keys
    if (keys?.p256dh !== serialized.keys?.p256dh || keys?.auth !== serialized.keys?.auth) return undefined
    const saved = storedPushDevice()
    if (enrollment && saved?.managementId === enrollment.managementId && saved.grant === enrollment.grant) {
      return enrollment.managementId
    }
    if (saved?.managementId !== previous?.managementId || saved?.grant !== previous?.grant) return undefined
    if (enrollment === null) {
      if (previous) forgetPushDevice(previous.managementId)
      return null
    }
    storePushDevice(enrollment)
    return enrollment.managementId
  })
}

function storePushDevice({ managementId, grant }: PushDeviceEnrollment): void {
  window.localStorage.setItem(PUSH_DEVICE_STORAGE_KEY, JSON.stringify({ managementId, grant }))
}

async function storePushDeviceOrRevoke(
  enrollment: PushDeviceEnrollmentResult,
): Promise<void> {
  try {
    storePushDevice(enrollment)
  } catch (error) {
    if (enrollment.created !== true) throw error
    try {
      await revokePushDevice(enrollment.managementId)
    } catch (revokeError) {
      throw new AggregateError(
        [error, revokeError],
        'Could not save this browser’s push-device grant or revoke its enrollment',
      )
    }
    throw error
  }
}

function forgetPushDevice(managementId: string): void {
  const current = storedPushDevice()
  if (current?.managementId === managementId) {
    window.localStorage.removeItem(PUSH_DEVICE_STORAGE_KEY)
  }
}

// A subscription is bound to the VAPID key of the hub that minted it, so one
// left over from a different hub can never receive a push. Treat it as absent
// rather than reporting notifications as enabled.
export async function activePushSubscription(
  subscription?: PushSubscription | null,
): Promise<PushSubscription | null> {
  if (subscription === undefined) subscription = await pushSubscription()
  if (!subscription) {
    return null
  }
  try {
    const serverKey = await getPushPublicKey()
    return subscriptionUsesKey(subscription, serverKey) ? subscription : null
  } catch {
    return subscription
  }
}

function withPushSubscriptionLock<T>(operation: () => Promise<T>): Promise<T> {
  // The registration can outlive an enrollment. Do not let another tab
  // unsubscribe between subscribe() and saving the new hub grant.
  return navigator.locks?.request('agentic-remote.push-subscription', operation) ?? operation()
}

export async function enablePushNotifications(): Promise<PushSubscription> {
  if (!pushNotificationsSupported()) {
    throw new Error('Push notifications are not supported in this browser')
  }
  const permission = await Notification.requestPermission()
  if (permission !== 'granted') {
    throw new Error('Notification permission was not granted')
  }
  return withPushSubscriptionLock(enableBrowserPush)
}

async function enableBrowserPush(): Promise<PushSubscription> {
  const registration = await navigator.serviceWorker.ready
  const serverKey = await getPushPublicKey()
  let subscription = await registration.pushManager.getSubscription()
  if (subscription && !subscriptionUsesKey(subscription, serverKey)) {
    const previousDevice = storedPushDevice()
    if (previousDevice) {
      await revokePushDevice(previousDevice.managementId)
      forgetPushDevice(previousDevice.managementId)
    } else {
      await deletePushSubscription(subscription.endpoint)
    }
    await subscription.unsubscribe()
    subscription = null
  }
  const subscribe = () => registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: applicationServerKey(serverKey),
  })
  const replacingExisting = subscription !== null
  subscription ??= await subscribe()
  let enrollment: PushDeviceEnrollmentResult
  try {
    enrollment = await enrollPushDevice(subscription.toJSON())
  } catch (error) {
    if (!replacingExisting || !(error instanceof SubmissionError) || error.statusCode !== 410) {
      throw error
    }
    // Explicit enable can replace a retired subscription; refresh cannot.
    await subscription.unsubscribe()
    subscription = await subscribe()
    enrollment = await enrollPushDevice(subscription.toJSON())
  }
  await storePushDeviceOrRevoke(enrollment)
  return subscription
}

export function disablePushNotifications(): Promise<void> {
  return withPushSubscriptionLock(disableBrowserPush)
}

function readablePushDevice(): PushDeviceEnrollment | undefined {
  try {
    return storedPushDevice()
  } catch {
    return undefined
  }
}

async function disableBrowserPush(): Promise<void> {
  const device = readablePushDevice()
  const hasReplacement = () => {
    const saved = readablePushDevice()
    return saved && (saved.managementId !== device?.managementId || saved.grant !== device?.grant)
  }
  let endpoint: string | undefined
  const failures: unknown[] = []
  try {
    const subscription = await pushSubscription()
    if (subscription && !hasReplacement()) {
      endpoint = subscription.endpoint
      await subscription.unsubscribe()
    }
  } catch (error) {
    failures.push(error)
  }

  const retirements: Promise<void>[] = []
  if (device) retirements.push(revokePushDeviceForBrowser(device.managementId))
  // After a v1 re-enrollment, the saved ID can belong to a different endpoint.
  if (endpoint && !hasReplacement()) retirements.push(deletePushSubscription(endpoint))
  for (const result of await Promise.allSettled(retirements)) {
    if (result.status === 'rejected') failures.push(result.reason)
  }
  if (failures.length === 1) throw failures[0]
  if (failures.length > 1) throw new AggregateError(failures, 'Could not finish disabling push notifications')
}

export async function revokePushDeviceForBrowser(
  managementId: string,
): Promise<void> {
  await revokePushDevice(managementId)
  try {
    await cleanupRevokedPushDevice(managementId)
  } catch {
    // The confirmed hub revocation does not depend on writable local storage.
  }
}

export async function cleanupRevokedPushDevice(managementId: string): Promise<void> {
  // Chromium unsubscribes the registration, not necessarily this endpoint.
  // The hub has already stopped delivery; leave the native subscription alone.
  forgetPushDevice(managementId)
}

export function sessionNotificationTags(
  computerId: string,
  sessionId: string,
): string[] {
  return [
    `agentic-action-${computerId}-${sessionId}`,
    `agentic-question-${computerId}-${sessionId}`,
    `agentic-finished-${computerId}-${sessionId}`,
  ]
}

export async function clearSessionPushNotifications(
  computerId: string,
  sessionId: string,
): Promise<void> {
  await clearPushNotifications(sessionNotificationTags(computerId, sessionId))
}

/** Withdraws this device's notifications with these tags. */
export async function clearPushNotifications(tags: readonly string[]): Promise<void> {
  if (!('serviceWorker' in navigator)) {
    return
  }
  const registration = await navigator.serviceWorker.ready
  registration.active?.postMessage({
    type: 'CLEAR_SESSION_NOTIFICATIONS',
    tags: [...tags],
  })
}

export async function registerPwa(): Promise<void> {
  if (!('serviceWorker' in navigator)) {
    return
  }
  const running = pageVersion()
  const registration =
    (await navigator.serviceWorker.getRegistration()) ??
    (await navigator.serviceWorker.register(
      workerUrl(running),
      workerOptions,
    ))
  const announceUpdate = () => {
    window.dispatchEvent(
      new CustomEvent(PWA_UPDATE_EVENT, { detail: registration }),
    )
  }
  if (registration.waiting && navigator.serviceWorker.controller) {
    announceUpdate()
  }
  registration.addEventListener('updatefound', () => {
    const worker = registration.installing
    worker?.addEventListener('statechange', () => {
      if (
        worker.state === 'installed' &&
        navigator.serviceWorker.controller
      ) {
        announceUpdate()
      }
    })
  })
  const update = () =>
    void checkForPwaUpdate()
      .then((available) => {
        if (!available) {
          announcedUpdateIdentity = undefined
          return
        }
        const updateIdentity = available.buildId ?? available.version
        if (updateIdentity !== announcedUpdateIdentity) {
          announcedUpdateIdentity = updateIdentity
          window.dispatchEvent(
            new CustomEvent(PWA_UPDATE_EVENT, {
              detail: available.registration,
            }),
          )
        }
      })
      .catch(() => undefined)
  update()
  window.setInterval(update, 60 * 60 * 1_000)
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      update()
    }
  })
}

export async function checkForPwaUpdate(): Promise<
  ({ registration: ServiceWorkerRegistration } & AppVersion) | undefined
> {
  if (!('serviceWorker' in navigator)) {
    return undefined
  }
  const running = pageVersion()
  const versionResponse = await hubFetch('/api/version', { cache: 'no-store' })
  if (!versionResponse.ok) {
    throw new Error(`Unable to check app version (${versionResponse.status})`)
  }
  const deployed = parseAppVersion(await versionResponse.json())
  const bundleUpdate =
    deployed.version !== running.version ||
    (deployed.buildId !== undefined && deployed.buildId !== running.buildId)
  // Retarget even when this page is current: a waiting worker can belong to a
  // release that has since been rolled back.
  const registration = await navigator.serviceWorker.register(
    workerUrl(deployed),
    workerOptions,
  )
  await registration.update()
  if (registration.waiting) {
    return { registration, ...deployed }
  }
  const worker =
    registration.installing || (await waitForInstallingWorker(registration))
  if (worker) {
    await waitForWorkerInstalled(worker)
  }
  return registration.waiting || bundleUpdate
    ? { registration, ...deployed }
    : undefined
}

function waitForInstallingWorker(
  registration: ServiceWorkerRegistration,
): Promise<ServiceWorker | undefined> {
  return new Promise((resolve) => {
    const handleUpdateFound = () => {
      window.clearTimeout(timeout)
      resolve(registration.installing || undefined)
    }
    const timeout = window.setTimeout(() => {
      registration.removeEventListener('updatefound', handleUpdateFound)
      resolve(undefined)
    }, 750)
    registration.addEventListener('updatefound', handleUpdateFound, {
      once: true,
    })
  })
}

function waitForWorkerInstalled(
  worker: ServiceWorker,
): Promise<void> {
  if (worker.state === 'installed' || worker.state === 'activated') {
    return Promise.resolve()
  }
  return new Promise((resolve, reject) => {
    const timeout = window.setTimeout(
      () => reject(new Error('Timed out while preparing the update')),
      10_000,
    )
    worker.addEventListener('statechange', () => {
      if (worker.state === 'installed' || worker.state === 'activated') {
        window.clearTimeout(timeout)
        resolve()
      } else if (worker.state === 'redundant') {
        window.clearTimeout(timeout)
        reject(new Error('The update worker became unavailable'))
      }
    })
  })
}

export async function activatePwaUpdate(
  reload: () => void = () => window.location.reload(),
): Promise<void> {
  // A toast can outlive the release it advertised, especially after rollback.
  const latest = await checkForPwaUpdate()
  const worker = latest?.registration.waiting
  if (!worker) {
    reload()
    return
  }
  const controllerChanged = new Promise<void>((resolve) => {
    navigator.serviceWorker.addEventListener(
      'controllerchange',
      () => resolve(),
      { once: true },
    )
  })
  worker.postMessage({ type: 'SKIP_WAITING' })
  await Promise.race([
    controllerChanged,
    new Promise<void>((resolve) => window.setTimeout(resolve, 4_000)),
  ])
  reload()
}
