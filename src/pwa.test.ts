// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  activatePwaUpdate,
  activePushSubscription,
  claimPushDeviceSubscription,
  checkForPwaUpdate,
  clearSessionPushNotifications,
  disablePushNotifications,
  enablePushNotifications,
  PWA_UPDATE_EVENT,
  pushDeviceManagementId,
  registerPwa,
  refreshPushDeviceSubscription,
  revokePushDeviceForBrowser,
  runningAppVersion,
} from './pwa'
import { HubSignInExpiredError, hubSignInExpired, setHubSignInExpired } from './hub-sign-in'

// The release that served this page, as its index.html records it.
const running = { version: '3.1.4', buildId: 'running-build' }

function servePage(identity: { version?: string, buildId?: string }) {
  for (const [name, content] of [
    ['agentic-remote-version', identity.version],
    ['agentic-remote-build', identity.buildId],
  ]) {
    document.head.querySelector(`meta[name="${name}"]`)?.remove()
    if (content !== undefined) {
      document.head.append(Object.assign(document.createElement('meta'), { name, content }))
    }
  }
}

describe('running app version', () => {
  it('reads the build from the page that loaded the bundle', () => {
    servePage(running)
    expect(runningAppVersion()).toEqual(running)
    servePage({ version: '3.1.5', buildId: 'next-build' })
    expect(runningAppVersion()).toEqual({ version: '3.1.5', buildId: 'next-build' })
  })

  it.each([
    {},
    { version: running.version },
    { buildId: running.buildId },
    { version: ' ', buildId: running.buildId },
    { version: running.version, buildId: '../private/path' },
  ])('reports no identity for a page that does not record a valid one: %j', (identity) => {
    servePage(identity)
    expect(runningAppVersion()).toBeUndefined()
  })
})

describe('PWA updates', () => {
  beforeEach(() => servePage(running))

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  function mockUpdateCheck(payload: unknown) {
    const registration = {
      installing: null,
      waiting: null,
      update: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    } as unknown as ServiceWorkerRegistration
    const serviceWorker = Object.assign(new EventTarget(), {
      getRegistration: vi.fn().mockResolvedValue(registration),
      register: vi.fn().mockResolvedValue(registration),
    })
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: serviceWorker,
    })
    const fetch = vi.fn(async () => Response.json(payload))
    vi.stubGlobal('fetch', fetch)
    return { registration, serviceWorker, fetch }
  }

  it('asks the waiting worker to activate and reloads after controller change', async () => {
    const serviceWorkerEvents = new EventTarget()
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: serviceWorkerEvents,
    })
    const postMessage = vi.fn(() => {
      queueMicrotask(() =>
        serviceWorkerEvents.dispatchEvent(new Event('controllerchange')),
      )
    })
    const registration = {
      waiting: { postMessage },
      update: vi.fn(),
    } as unknown as ServiceWorkerRegistration
    Object.assign(serviceWorkerEvents, {
      register: vi.fn().mockResolvedValue(registration),
    })
    vi.stubGlobal('fetch', vi.fn(async () =>
      Response.json({ version: running.version, buildId: 'new-bundle' }),
    ))
    const reload = vi.fn()

    await activatePwaUpdate(reload)

    expect(postMessage).toHaveBeenCalledWith({ type: 'SKIP_WAITING' })
    expect(reload).toHaveBeenCalledOnce()
  })

  it('reloads a bundle-only update when no worker is waiting', async () => {
    const { registration } = mockUpdateCheck({
      version: running.version, buildId: 'new-bundle',
    })
    const reload = vi.fn()

    await activatePwaUpdate(reload)

    expect(registration.update).toHaveBeenCalledOnce()
    expect(reload).toHaveBeenCalledOnce()
  })

  it('reports a waiting app update after checking the registration', async () => {
    const registration = {
      installing: null,
      waiting: { postMessage: vi.fn() },
      update: vi.fn(),
    } as unknown as ServiceWorkerRegistration
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: {
        getRegistration: vi.fn().mockResolvedValue(registration),
        register: vi.fn().mockResolvedValue(registration),
      },
    })
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        Response.json({ version: running.version }),
      ),
    )

    await expect(checkForPwaUpdate()).resolves.toEqual({
      registration,
      version: running.version,
    })
    expect(registration.update).toHaveBeenCalledOnce()
  })

  it('detects a deployed bundle update when the worker bytes are unchanged', async () => {
    const currentRegistration = {
      installing: null,
      waiting: null,
      update: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    } as unknown as ServiceWorkerRegistration
    const deployedRegistration = {
      ...currentRegistration,
      update: vi.fn(),
    } as unknown as ServiceWorkerRegistration
    const register = vi.fn().mockResolvedValue(deployedRegistration)
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: {
        getRegistration: vi.fn().mockResolvedValue(currentRegistration),
        register,
      },
    })
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(Response.json({ version: '99.0.0' })),
    )

    await expect(checkForPwaUpdate()).resolves.toEqual({
      registration: deployedRegistration,
      version: '99.0.0',
    })
    expect(register).toHaveBeenCalledWith('/sw.js?v=99.0.0', {
      scope: '/',
      updateViaCache: 'none',
    })
    expect(deployedRegistration.update).toHaveBeenCalledOnce()
  })

  it('detects a new build without a package-version or worker-byte change', async () => {
    const registration = {
      installing: null,
      waiting: null,
      update: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    } as unknown as ServiceWorkerRegistration
    const register = vi.fn().mockResolvedValue(registration)
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: {
        getRegistration: vi.fn().mockResolvedValue(registration),
        register,
      },
    })
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        Response.json({ version: running.version, buildId: 'new-bundle' }),
      ),
    )

    await expect(checkForPwaUpdate()).resolves.toMatchObject({
      registration,
      version: running.version,
      buildId: 'new-bundle',
    })
    expect(register).toHaveBeenCalledWith('/sw.js?v=new-bundle', {
      scope: '/',
      updateViaCache: 'none',
    })
  })

  it('does not offer an update for the currently running build', async () => {
    const { registration, serviceWorker, fetch } = mockUpdateCheck({
      version: running.version,
      buildId: running.buildId,
    })

    await expect(checkForPwaUpdate()).resolves.toBeUndefined()
    expect(fetch).toHaveBeenCalledWith('/api/version', expect.objectContaining({ cache: 'no-store' }))
    expect(serviceWorker.register).toHaveBeenCalledWith(
      `/sw.js?v=${running.buildId}`,
      { scope: '/', updateViaCache: 'none' },
    )
    expect(registration.update).toHaveBeenCalledOnce()
  })

  it('compares the deployed build with the one the page records', async () => {
    const { fetch } = mockUpdateCheck({ version: running.version, buildId: 'build-b' })

    servePage({ version: running.version, buildId: 'build-a' })
    await expect(checkForPwaUpdate()).resolves.toMatchObject({ buildId: 'build-b' })
    // The same bundle, reloaded from build B's index.html, is current.
    servePage({ version: running.version, buildId: 'build-b' })
    await expect(checkForPwaUpdate()).resolves.toBeUndefined()
    expect(fetch).toHaveBeenCalledTimes(2)
  })

  it('refuses to judge updates from a page that does not record its build', async () => {
    const { serviceWorker } = mockUpdateCheck({ version: running.version, buildId: running.buildId })
    serviceWorker.getRegistration.mockResolvedValue(undefined)
    servePage({})

    await expect(checkForPwaUpdate()).rejects.toThrow('does not record its build')
    await expect(registerPwa()).rejects.toThrow('does not record its build')
    expect(serviceWorker.register).not.toHaveBeenCalled()
  })

  it('keeps version-only legacy hubs compatible', async () => {
    const { serviceWorker } = mockUpdateCheck({ version: running.version })

    await expect(checkForPwaUpdate()).resolves.toBeUndefined()
    expect(serviceWorker.register).toHaveBeenCalledWith(
      `/sw.js?v=${running.version}`,
      { scope: '/', updateViaCache: 'none' },
    )
  })

  it('does not report a changed build as current when no worker is registered yet', async () => {
    const { registration, serviceWorker } = mockUpdateCheck({
      version: running.version,
      buildId: 'new-bundle',
    })
    serviceWorker.getRegistration.mockResolvedValue(undefined)

    await expect(checkForPwaUpdate()).resolves.toEqual({
      registration,
      version: running.version,
      buildId: 'new-bundle',
    })
  })

  it('retargets a persistent registration after a same-version rollback', async () => {
    const { registration, serviceWorker } = mockUpdateCheck({
      version: running.version,
      buildId: running.buildId,
    })
    const staleRegistration = {
      waiting: { scriptURL: 'https://example.test/sw.js?v=rolled-back-build' },
      update: vi.fn(),
    }
    serviceWorker.getRegistration.mockResolvedValue(staleRegistration)

    await expect(checkForPwaUpdate()).resolves.toBeUndefined()
    expect(serviceWorker.register).toHaveBeenCalledWith(
      `/sw.js?v=${running.buildId}`,
      { scope: '/', updateViaCache: 'none' },
    )
    expect(staleRegistration.update).not.toHaveBeenCalled()
    expect(registration.update).toHaveBeenCalledOnce()
  })

  it('rechecks the deployment before activating a prompt left over from a rollback', async () => {
    const { serviceWorker } = mockUpdateCheck({
      version: running.version, buildId: running.buildId,
    })
    const postMessage = vi.fn(() => queueMicrotask(() =>
      serviceWorker.dispatchEvent(new Event('controllerchange')),
    ))
    const obsolete = {
      waiting: { postMessage }, update: vi.fn(),
    } as unknown as ServiceWorkerRegistration
    serviceWorker.getRegistration.mockResolvedValue(obsolete)
    const reload = vi.fn()

    await activatePwaUpdate(reload)

    expect(serviceWorker.register).toHaveBeenCalledWith(
      `/sw.js?v=${running.buildId}`, { scope: '/', updateViaCache: 'none' },
    )
    expect(postMessage).not.toHaveBeenCalled()
    expect(reload).toHaveBeenCalledOnce()
  })

  it('leaves the current app in place when the activation recheck fails', async () => {
    const { fetch, serviceWorker } = mockUpdateCheck({
      version: running.version, buildId: 'new-bundle',
    })
    fetch.mockResolvedValue(new Response('Unavailable', { status: 503 }))
    const reload = vi.fn()
    await expect(activatePwaUpdate(reload)).rejects.toThrow('(503)')
    expect(serviceWorker.register).not.toHaveBeenCalled()
    expect(reload).not.toHaveBeenCalled()
  })

  it.each([
    null,
    [],
    {},
    { version: '' },
    { version: running.version, buildId: '' },
    { version: running.version, buildId: null },
    { version: running.version, buildId: 123 },
    { version: running.version, buildId: '../private/path' },
    { version: running.version, buildId: 'x'.repeat(129) },
  ])('rejects invalid version metadata instead of reporting up to date: %j', async (payload) => {
    const { serviceWorker } = mockUpdateCheck(payload)

    await expect(checkForPwaUpdate()).rejects.toThrow('invalid app')
    expect(serviceWorker.register).not.toHaveBeenCalled()
  })

  it('reports an expired hub sign-in from the update check', async () => {
    const { fetch } = mockUpdateCheck({})
    fetch.mockResolvedValueOnce(new Response(null, {
      status: 401,
      headers: { 'www-authenticate': 'Cloudflare-Access resource_metadata="https://hub.example/"' },
    }))
    try {
      await expect(checkForPwaUpdate()).rejects.toBeInstanceOf(HubSignInExpiredError)
      expect(hubSignInExpired()).toBe(true)
    } finally {
      setHubSignInExpired(false)
    }
  })

  it('surfaces HTTP and worker registration failures', async () => {
    const { fetch, serviceWorker } = mockUpdateCheck({
      version: running.version,
      buildId: 'new-bundle',
    })
    fetch.mockResolvedValueOnce(new Response('Unavailable', { status: 503 }))
    await expect(checkForPwaUpdate()).rejects.toThrow('(503)')
    serviceWorker.register.mockRejectedValueOnce(new Error('Worker unavailable'))
    await expect(checkForPwaUpdate()).rejects.toThrow('Worker unavailable')
  })

  it('registers a first-time worker with the build identity of the page', async () => {
    vi.useFakeTimers()
    const { serviceWorker } = mockUpdateCheck({
      version: running.version,
      buildId: running.buildId,
    })
    serviceWorker.getRegistration.mockResolvedValueOnce(undefined)
    vi.spyOn(document, 'addEventListener').mockImplementation(() => undefined)

    await registerPwa()
    await vi.advanceTimersByTimeAsync(751)

    expect(serviceWorker.register).toHaveBeenNthCalledWith(
      1,
      `/sw.js?v=${running.buildId}`,
      { scope: '/', updateViaCache: 'none' },
    )
  })

  it('announces successive same-version builds on startup and foreground return', async () => {
    vi.useFakeTimers()
    const { registration, serviceWorker, fetch } = mockUpdateCheck({
      version: running.version,
      buildId: 'bundle-b',
    })
    let foreground: (() => void) | undefined
    vi.spyOn(document, 'addEventListener').mockImplementation((type, listener) => {
      if (type === 'visibilitychange') {
        foreground = listener as () => void
      }
    })
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible')
    const dispatch = vi.spyOn(window, 'dispatchEvent')
    const updateEvents = () => dispatch.mock.calls.filter(
      ([event]) => event.type === PWA_UPDATE_EVENT,
    )

    await registerPwa()
    await vi.advanceTimersByTimeAsync(751)
    expect(updateEvents()).toHaveLength(1)
    // Do not overwrite an existing worker with this old page's build ID.
    expect(serviceWorker.register).toHaveBeenNthCalledWith(
      1, '/sw.js?v=bundle-b', { scope: '/', updateViaCache: 'none' },
    )
    expect((updateEvents()[0][0] as CustomEvent).detail).toBe(registration)

    foreground?.()
    await vi.advanceTimersByTimeAsync(751)
    expect(serviceWorker.register).toHaveBeenCalledTimes(2)
    expect(updateEvents()).toHaveLength(1)

    fetch.mockImplementation(async () => Response.json({
      version: running.version,
      buildId: 'bundle-c',
    }))
    foreground?.()
    await vi.advanceTimersByTimeAsync(751)
    expect(updateEvents()).toHaveLength(2)
  })

  it('asks the worker to close notifications for an opened session', async () => {
    const postMessage = vi.fn()
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: {
        ready: Promise.resolve({
          active: { postMessage },
        }),
      },
    })

    await clearSessionPushNotifications('computer', 'session')

    expect(postMessage).toHaveBeenCalledWith({
      type: 'CLEAR_SESSION_NOTIFICATIONS',
      tags: [
        'agentic-action-computer-session',
        'agentic-question-computer-session',
        'agentic-finished-computer-session',
      ],
    })
  })
})

describe('push subscriptions across a hub change', () => {
  const OLD_KEY = 'BFhKxls-Uy_DZlfDG5dJJN3kRBUJ'
  const NEW_KEY = 'BNCEMkMlgyZAHlgRhKG0K3bCWoGW'
  const enrollment = {
    managementId: 'c0d8c156-6c8c-4c48-b5a3-5474ea06cd8b',
    grant: 'a'.repeat(43),
  }
  const claimed = {
    managementId: '5c21fb2b-dad8-4942-b695-4f084025f205',
    grant: 'b'.repeat(43),
  }

  beforeEach(() => localStorage.clear())

  function keyBuffer(value: string): ArrayBuffer {
    const padding = '='.repeat((4 - (value.length % 4)) % 4)
    const decoded = atob(
      (value + padding).replaceAll('-', '+').replaceAll('_', '/'),
    )
    const bytes = new Uint8Array(new ArrayBuffer(decoded.length))
    for (let index = 0; index < decoded.length; index += 1) {
      bytes[index] = decoded.charCodeAt(index)
    }
    return bytes.buffer
  }

  function install(existingKey: string | undefined, serverKey: string, created = true) {
    const unsubscribe = vi.fn(async () => true)
    const existing = existingKey
      ? ({
          endpoint: 'https://push.example.test/old',
          options: { applicationServerKey: keyBuffer(existingKey) },
          unsubscribe,
          toJSON: () => ({ endpoint: 'https://push.example.test/old' }),
        } as unknown as PushSubscription)
      : null
    const fresh = {
      endpoint: 'https://push.example.test/new',
      options: { applicationServerKey: keyBuffer(serverKey) },
      toJSON: () => ({ endpoint: 'https://push.example.test/new' }),
    } as unknown as PushSubscription
    const subscribe = vi.fn(async () => fresh)
    const getSubscription = vi.fn(async () => existing)

    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: {
        ready: Promise.resolve({
          pushManager: {
            getSubscription,
            subscribe,
          },
        }),
      },
    })
    Object.defineProperty(window, 'PushManager', {
      configurable: true,
      value: function PushManager() {},
    })
    Object.defineProperty(window, 'Notification', {
      configurable: true,
      value: { permission: 'granted', requestPermission: async () => 'granted' },
    })
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.includes('/api/push/public-key')) {
        return new Response(JSON.stringify({ publicKey: serverKey }), {
          headers: { 'content-type': 'application/json' },
        })
      }
      if (url.endsWith('/api/push/devices')) {
        return new Response(JSON.stringify({ ...enrollment, created }), {
          headers: { 'content-type': 'application/json' },
        })
      }
      if (url.endsWith('/api/push/devices/claim')) {
        return new Response(JSON.stringify({ enrollment: claimed }), {
          headers: { 'content-type': 'application/json' },
        })
      }
      if (url.includes('/api/push/devices/') && url.endsWith('/refresh')) {
        return new Response(null, { status: 410 })
      }
      return new Response('{}', {
        headers: { 'content-type': 'application/json' },
      })
    }))
    return { subscribe, unsubscribe, fresh, existing, getSubscription }
  }

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('reports a subscription from a previous hub as not enabled', async () => {
    install(OLD_KEY, NEW_KEY)
    await expect(activePushSubscription()).resolves.toBeNull()
  })

  it('reports a matching subscription as enabled', async () => {
    const { existing } = install(NEW_KEY, NEW_KEY)
    await expect(activePushSubscription()).resolves.toBe(existing)
  })

  it('replaces a subscription minted for a different hub key', async () => {
    const { subscribe, unsubscribe, fresh } = install(OLD_KEY, NEW_KEY)

    await expect(enablePushNotifications()).resolves.toBe(fresh)

    expect(unsubscribe).toHaveBeenCalledOnce()
    expect(subscribe).toHaveBeenCalledOnce()
  })

  it('keeps a subscription that already matches the current hub', async () => {
    const { subscribe, unsubscribe, existing } = install(NEW_KEY, NEW_KEY)

    await expect(enablePushNotifications()).resolves.toBe(existing)

    expect(unsubscribe).not.toHaveBeenCalled()
    expect(subscribe).not.toHaveBeenCalled()
  })

  it('replaces a matching-key subscription explicitly enabled after remote revocation', async () => {
    const { subscribe, unsubscribe, existing, fresh } = install(NEW_KEY, NEW_KEY)
    const fetch = vi.mocked(globalThis.fetch)
    const respond = fetch.getMockImplementation()!
    const attempted: string[] = []
    fetch.mockImplementation(async (input, init) => {
      if (String(input).endsWith('/api/push/devices')) {
        const request = JSON.parse(String(init?.body)) as { subscription: { endpoint: string } }
        attempted.push(request.subscription.endpoint)
        if (request.subscription.endpoint === existing?.endpoint) {
          return Response.json({ error: 'This push device has been revoked' }, { status: 410 })
        }
      }
      return respond(input, init)
    })

    await expect(enablePushNotifications()).resolves.toBe(fresh)
    expect(attempted).toEqual([existing?.endpoint, fresh.endpoint])
    expect(unsubscribe).toHaveBeenCalledOnce()
    expect(subscribe).toHaveBeenCalledOnce()
    expect(pushDeviceManagementId()).toBe(enrollment.managementId)
  })

  it('stores the returned management grant in this browser', async () => {
    const { existing } = install(NEW_KEY, NEW_KEY)
    await expect(enablePushNotifications()).resolves.toBe(existing)
    expect(pushDeviceManagementId()).toBe(enrollment.managementId)
    expect(JSON.parse(localStorage.getItem('agentic-remote.push-device.v1')!)).toEqual(enrollment)
  })

  it('claims a migrated active subscription without making a new enrollment', async () => {
    const { existing } = install(NEW_KEY, NEW_KEY)
    await expect(claimPushDeviceSubscription(existing!)).resolves.toBe(claimed.managementId)
    expect(pushDeviceManagementId()).toBe(claimed.managementId)
    const urls = vi.mocked(globalThis.fetch).mock.calls.map(([input]) => String(input))
    expect(urls.some((url) => url.endsWith('/api/push/devices/claim'))).toBe(true)
    expect(urls.some((url) => url.endsWith('/api/push/devices'))).toBe(false)
  })

  it('claims a v1 re-enrollment in place of its stale saved grant without enrolling again', async () => {
    const { existing } = install(NEW_KEY, NEW_KEY)
    localStorage.setItem('agentic-remote.push-device.v1', JSON.stringify(enrollment))

    await expect(claimPushDeviceSubscription(existing!, enrollment.managementId)).resolves.toBe(claimed.managementId)
    expect(pushDeviceManagementId()).toBe(claimed.managementId)
    const urls = vi.mocked(globalThis.fetch).mock.calls.map(([input]) => String(input))
    expect(urls).toEqual(['/api/push/devices/claim'])
  })

  it('does not clear a newer grant when an old re-claim finds no active subscription', async () => {
    const { existing } = install(NEW_KEY, NEW_KEY)
    localStorage.setItem('agentic-remote.push-device.v1', JSON.stringify(enrollment))
    let releaseClaim!: (response: Response) => void
    const fetch = vi.mocked(globalThis.fetch)
    fetch.mockReturnValueOnce(new Promise((resolve) => { releaseClaim = resolve }))
    const claim = claimPushDeviceSubscription(existing!, enrollment.managementId)
    try {
      await vi.waitFor(() => expect(fetch).toHaveBeenCalledOnce())
      localStorage.setItem('agentic-remote.push-device.v1', JSON.stringify(claimed))
      releaseClaim(Response.json({ enrollment: null }))
      await expect(claim).resolves.toBeUndefined()
      expect(pushDeviceManagementId()).toBe(claimed.managementId)
    } finally {
      releaseClaim(Response.json({ enrollment: null }))
      await claim.catch(() => undefined)
    }
  })

  it.each([null, undefined])('forgets a stale grant only on a confirmed no-match response (%s)', async (result) => {
    const { existing } = install(NEW_KEY, NEW_KEY)
    localStorage.setItem('agentic-remote.push-device.v1', JSON.stringify(enrollment))
    vi.mocked(globalThis.fetch).mockResolvedValueOnce(Response.json({ enrollment: result }))

    await expect(claimPushDeviceSubscription(existing!, enrollment.managementId)).resolves.toBe(result)
    expect(pushDeviceManagementId()).toBe(result === null ? undefined : enrollment.managementId)
  })

  it('does not revoke a claimed legacy enrollment when local storage is full', async () => {
    const { existing } = install(NEW_KEY, NEW_KEY)
    const store = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Storage is full', 'QuotaExceededError')
    })

    await expect(claimPushDeviceSubscription(existing!)).rejects.toThrow('Storage is full')

    const urls = vi.mocked(globalThis.fetch).mock.calls.map(([input]) => String(input))
    expect(urls.some((url) => url.endsWith('/api/push/devices/claim'))).toBe(true)
    expect(vi.mocked(globalThis.fetch).mock.calls.some(([input, init]) =>
      String(input).includes('/api/push/devices/') &&
      init?.method === 'DELETE',
    )).toBe(false)
    store.mockRestore()
  })

  it('does not overwrite a newer enrollment with a delayed legacy claim', async () => {
    const { existing } = install(NEW_KEY, NEW_KEY)
    let releaseClaim!: (response: Response) => void
    const delayed = new Promise<Response>((resolve) => { releaseClaim = resolve })
    const fetch = vi.mocked(globalThis.fetch)
    fetch.mockReturnValueOnce(delayed)
    const claim = claimPushDeviceSubscription(existing!)
    try {
      await vi.waitFor(() => expect(fetch.mock.calls[0]?.[0]).toBe('/api/push/devices/claim'))
      await enablePushNotifications()
      releaseClaim(Response.json({ enrollment: claimed }))
      await claim
      expect(pushDeviceManagementId()).toBe(enrollment.managementId)
    } finally {
      releaseClaim(Response.json({ enrollment: null }))
      await claim.catch(() => undefined)
    }
  })

  it('does not store a delayed legacy claim after explicit local Disable', async () => {
    const { existing, getSubscription, unsubscribe } = install(NEW_KEY, NEW_KEY)
    let releaseClaim!: (response: Response) => void
    const fetch = vi.mocked(globalThis.fetch)
    fetch.mockReturnValueOnce(new Promise((resolve) => { releaseClaim = resolve }))
    unsubscribe.mockImplementation(async () => {
      getSubscription.mockResolvedValue(null)
      return true
    })
    const claiming = claimPushDeviceSubscription(existing!)
    try {
      await vi.waitFor(() => expect(fetch.mock.calls[0]?.[0]).toBe('/api/push/devices/claim'))
      await disablePushNotifications()
      releaseClaim(Response.json({ enrollment: claimed }))
      await expect(claiming).resolves.toBeUndefined()
      expect(pushDeviceManagementId()).toBeUndefined()
    } finally {
      releaseClaim(Response.json({ enrollment: null }))
      await claiming.catch(() => undefined)
    }
  })

  it('reuses the same legacy grant when another tab saved it first', async () => {
    const { existing } = install(NEW_KEY, NEW_KEY)
    let releaseClaim!: (response: Response) => void
    const fetch = vi.mocked(globalThis.fetch)
    fetch.mockReturnValueOnce(new Promise((resolve) => { releaseClaim = resolve }))
    const claim = claimPushDeviceSubscription(existing!)
    try {
      await vi.waitFor(() => expect(fetch.mock.calls[0]?.[0]).toBe('/api/push/devices/claim'))
      localStorage.setItem('agentic-remote.push-device.v1', JSON.stringify(claimed))
      releaseClaim(Response.json({ enrollment: claimed }))
      await expect(claim).resolves.toBe(claimed.managementId)
      expect(pushDeviceManagementId()).toBe(claimed.managementId)
    } finally {
      releaseClaim(Response.json({ enrollment: null }))
      await claim.catch(() => undefined)
    }
  })

  it.each([false, true])('compensates a storage failure only for a newly created device: %s', async (created) => {
    install(NEW_KEY, NEW_KEY, created)
    const store = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Storage is full', 'QuotaExceededError')
    })
    try {
      await expect(enablePushNotifications()).rejects.toThrow('Storage is full')
      const revokes = vi.mocked(globalThis.fetch).mock.calls.filter(([input, init]) =>
        String(input).endsWith(`/api/push/devices/${enrollment.managementId}`) &&
        init?.method === 'DELETE')
      expect(revokes).toHaveLength(created ? 1 : 0)
    } finally {
      store.mockRestore()
    }
  })

  it('revokes the selected management ID without unsubscribing a newer local enrollment', async () => {
    const { unsubscribe } = install(NEW_KEY, NEW_KEY)
    const newerEnrollment = {
      managementId: '5c21fb2b-dad8-4942-b695-4f084025f205',
      grant: 'c'.repeat(43),
    }
    localStorage.setItem('agentic-remote.push-device.v1', JSON.stringify(newerEnrollment))

    await revokePushDeviceForBrowser(enrollment.managementId)

    const fetch = vi.mocked(globalThis.fetch)
    expect(fetch.mock.calls.some(([input, init]) =>
      String(input).endsWith(`/api/push/devices/${enrollment.managementId}`) &&
      init?.method === 'DELETE',
    )).toBe(true)
    expect(unsubscribe).not.toHaveBeenCalled()
    expect(pushDeviceManagementId()).toBe(newerEnrollment.managementId)
  })

  it('does not call registration-wide unsubscribe after hub revocation', async () => {
    const { fresh, existing, getSubscription } = install(NEW_KEY, NEW_KEY)
    const replacement = { ...fresh, unsubscribe: vi.fn(async () => true) }
    // A native subscription object can still report the old endpoint even
    // when an unsubscribe would act on the replacement registration.
    getSubscription.mockResolvedValueOnce({
      ...existing!, unsubscribe: replacement.unsubscribe,
    })
    localStorage.setItem('agentic-remote.push-device.v1', JSON.stringify({
      ...enrollment, endpoint: existing?.endpoint,
    }))

    await revokePushDeviceForBrowser(enrollment.managementId)

    expect(getSubscription).not.toHaveBeenCalled()
    expect(replacement.unsubscribe).not.toHaveBeenCalled()
    expect(pushDeviceManagementId()).toBeUndefined()
  })

  it.each([false, true])('unsubscribes on explicit Disable only if there is no replacement grant: %s',
    async (replaced) => {
      const { existing, getSubscription, unsubscribe } = install(NEW_KEY, NEW_KEY)
      let releaseLookup!: (value: PushSubscription | null) => void
      getSubscription.mockReturnValueOnce(new Promise((resolve) => { releaseLookup = resolve }))
      localStorage.setItem('agentic-remote.push-device.v1', JSON.stringify(enrollment))
      const disabling = disablePushNotifications()
      try {
        await vi.waitFor(() => expect(getSubscription).toHaveBeenCalledOnce())
        if (replaced) localStorage.setItem('agentic-remote.push-device.v1', JSON.stringify(claimed))
        releaseLookup(existing)
        await disabling
        expect(unsubscribe).toHaveBeenCalledTimes(replaced ? 0 : 1)
        expect(pushDeviceManagementId()).toBe(replaced ? claimed.managementId : undefined)
        const endpointDeletes = vi.mocked(globalThis.fetch).mock.calls.filter(([input, init]) =>
          String(input) === '/api/push/subscriptions' && init?.method === 'DELETE',
        )
        expect(endpointDeletes).toHaveLength(replaced ? 0 : 1)
      } finally {
        releaseLookup(existing)
        await disabling.catch(() => undefined)
      }
    },
  )

  it.each(['malformed', 'blocked', 'blocked on recheck'] as const)(
    'can disable the actual endpoint when the saved grant is %s', async (failure) => {
      const { existing, unsubscribe } = install(NEW_KEY, NEW_KEY)
      const key = 'agentic-remote.push-device.v1'
      localStorage.setItem(key, failure === 'malformed' ? '{invalid' : JSON.stringify(enrollment))
      if (failure !== 'malformed') {
        const getItem = Storage.prototype.getItem
        let grantReads = 0
        vi.spyOn(Storage.prototype, 'getItem').mockImplementation(function (this: Storage, name) {
          if (name === key && (++grantReads > 1 || failure === 'blocked')) {
            throw new DOMException('Storage blocked', 'SecurityError')
          }
          return getItem.call(this, name)
        })
      }

      await disablePushNotifications()

      expect(unsubscribe).toHaveBeenCalledOnce()
      expect(fetch).toHaveBeenCalledWith(
        '/api/push/subscriptions',
        expect.objectContaining({ method: 'DELETE', body: JSON.stringify({ endpoint: existing!.endpoint }) }),
      )
    },
  )

  it('retires the v1 re-enrolled endpoint even while revoking a stale saved management ID', async () => {
    const { existing, unsubscribe } = install(NEW_KEY, NEW_KEY)
    localStorage.setItem('agentic-remote.push-device.v1', JSON.stringify(enrollment))
    const devices = new Map([
      [enrollment.managementId, 'https://push.example.test/retired'],
      [claimed.managementId, existing!.endpoint],
    ])
    let finish!: () => void
    const savedGrantDeletion = new Promise<void>((resolve) => { finish = resolve })
    vi.mocked(globalThis.fetch).mockImplementation(async (input, init) => {
      if (String(input) === `/api/push/devices/${enrollment.managementId}`) {
        await savedGrantDeletion
        devices.delete(enrollment.managementId)
      } else if (String(input) === '/api/push/subscriptions' && init?.method === 'DELETE') {
        const endpoint = (JSON.parse(String(init.body)) as { endpoint: string }).endpoint
        for (const [id, subscribed] of devices) if (subscribed === endpoint) devices.delete(id)
      }
      return new Response(null, { status: 204 })
    })
    const disabling = disablePushNotifications()
    try {
      await vi.waitFor(() => expect(devices.has(claimed.managementId)).toBe(false))
      expect(devices.has(enrollment.managementId)).toBe(true)
      expect(unsubscribe).toHaveBeenCalledOnce()
    } finally {
      finish()
      await disabling
    }
    expect(devices.size).toBe(0)
    expect(pushDeviceManagementId()).toBeUndefined()
  })

  it.each([false, true])('unsubscribes even if the hub is unreachable (saved grant: %s)', async (savedGrant) => {
    const { unsubscribe } = install(NEW_KEY, NEW_KEY)
    if (savedGrant) localStorage.setItem('agentic-remote.push-device.v1', JSON.stringify(enrollment))
    vi.mocked(globalThis.fetch).mockRejectedValueOnce(new TypeError('Hub is unreachable'))

    await expect(disablePushNotifications()).rejects.toThrow('Hub is unreachable')
    expect(unsubscribe).toHaveBeenCalledOnce()
  })

  it.each([false, true])('unsubscribes before a stalled hub DELETE (saved grant: %s)', async (savedGrant) => {
    const { unsubscribe } = install(NEW_KEY, NEW_KEY)
    if (savedGrant) localStorage.setItem('agentic-remote.push-device.v1', JSON.stringify(enrollment))
    let releaseRevoke!: (value: Response) => void
    const fetch = vi.mocked(globalThis.fetch)
    fetch.mockReturnValueOnce(new Promise((resolve) => { releaseRevoke = resolve }))
    const disabling = disablePushNotifications()
    try {
      await vi.waitFor(() => expect(fetch.mock.calls[0]?.[1]?.method).toBe('DELETE'))
      expect(unsubscribe).toHaveBeenCalledOnce()
    } finally {
      releaseRevoke(new Response(null, { status: 204 }))
      await disabling
    }
  })

  it('revokes the saved device even if native subscription lookup fails', async () => {
    const { getSubscription } = install(NEW_KEY, NEW_KEY)
    localStorage.setItem('agentic-remote.push-device.v1', JSON.stringify(enrollment))
    getSubscription.mockRejectedValueOnce(new Error('Native subscription lookup failed'))

    await expect(disablePushNotifications()).rejects.toThrow('Native subscription lookup failed')
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining(`/api/push/devices/${enrollment.managementId}`),
      expect.objectContaining({ method: 'DELETE' }),
    )
    expect(pushDeviceManagementId()).toBeUndefined()
  })

  it('lets an in-flight Enable finish storing its grant before another tab can Disable', async () => {
    const { fresh, getSubscription, subscribe } = install(undefined, NEW_KEY)
    let queuedDisable!: () => void
    let nativeUnsubscribed!: () => void
    let releaseEnrollment!: (response: Response) => void
    const queued = new Promise<void>((resolve) => { queuedDisable = resolve })
    const unsubscribed = new Promise<void>((resolve) => { nativeUnsubscribed = resolve })
    const enrolling = new Promise<Response>((resolve) => { releaseEnrollment = resolve })
    const replacement = { ...fresh, unsubscribe: vi.fn(async () => { nativeUnsubscribed(); return true }) }
    let active: PushSubscription | null = null
    subscribe.mockImplementation(async () => { active = replacement; return replacement })
    getSubscription.mockImplementation(async () => active)
    const fetch = vi.mocked(globalThis.fetch)
    const respond = fetch.getMockImplementation()!
    fetch.mockImplementation((input, init) =>
      String(input).endsWith('/api/push/devices') ? enrolling : respond(input, init))
    let tail = Promise.resolve()
    let requests = 0
    const previousLocks = Object.getOwnPropertyDescriptor(navigator, 'locks')
    Object.defineProperty(navigator, 'locks', {
      configurable: true,
      value: {
        request: (_name: string, operation: () => Promise<unknown>) => {
          const task = tail.then(operation)
          tail = task.then(() => undefined, () => undefined)
          if (++requests === 2) queuedDisable()
          return task
        },
      },
    })

    const enabling = enablePushNotifications()
    let disabling: Promise<void> | undefined
    try {
      await vi.waitFor(() => expect(fetch.mock.calls.some(([input]) =>
        String(input).endsWith('/api/push/devices'))).toBe(true))
      disabling = disablePushNotifications()
      await Promise.race([queued, unsubscribed])
      expect(replacement.unsubscribe).not.toHaveBeenCalled()
      releaseEnrollment(Response.json({ ...enrollment, created: true }))
      await Promise.all([enabling, disabling])
      expect(replacement.unsubscribe).toHaveBeenCalledOnce()
      expect(pushDeviceManagementId()).toBeUndefined()
      expect(fetch.mock.calls.some(([input, init]) =>
        String(input).endsWith(`/api/push/devices/${enrollment.managementId}`) &&
        init?.method === 'DELETE')).toBe(true)
    } finally {
      releaseEnrollment(Response.json({ ...enrollment, created: true }))
      await Promise.allSettled([enabling, disabling])
      if (previousLocks) Object.defineProperty(navigator, 'locks', previousLocks)
      else Reflect.deleteProperty(navigator, 'locks')
    }
  })

  it('preserves a replacement grant saved while the hub revokes the old one', async () => {
    const { getSubscription } = install(NEW_KEY, NEW_KEY)
    const fetch = vi.mocked(globalThis.fetch)
    let releaseRevoke!: (value: Response) => void
    fetch.mockReturnValueOnce(new Promise((resolve) => { releaseRevoke = resolve }))
    localStorage.setItem('agentic-remote.push-device.v1', JSON.stringify(enrollment))
    const revoking = revokePushDeviceForBrowser(enrollment.managementId)
    try {
      await vi.waitFor(() => expect(fetch.mock.calls[0]?.[1]?.method).toBe('DELETE'))
      localStorage.setItem('agentic-remote.push-device.v1', JSON.stringify(claimed))
      releaseRevoke(new Response(null, { status: 204 }))
      await revoking
      expect(getSubscription).not.toHaveBeenCalled()
      expect(pushDeviceManagementId()).toBe(claimed.managementId)
    } finally {
      releaseRevoke(new Response(null, { status: 204 }))
      await revoking.catch(() => undefined)
    }
  })

  it('does not turn a stale refresh into a new enrollment', async () => {
    const { existing } = install(NEW_KEY, NEW_KEY)
    localStorage.setItem('agentic-remote.push-device.v1', JSON.stringify(enrollment))
    await expect(refreshPushDeviceSubscription(existing!)).rejects.toThrow()
    const fetch = vi.mocked(globalThis.fetch)
    expect(fetch.mock.calls.some(([input]) =>
      String(input).endsWith('/api/push/devices'),
    )).toBe(false)
  })
})
