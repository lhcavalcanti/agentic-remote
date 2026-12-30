const VERSION =
  self.AGENTIC_REMOTE_BUILD_ID ||
  new URL(self.location.href).searchParams.get('v') ||
  'dev'
const CACHE_NAME = `agentic-remote-shell-${VERSION}`
const SHELL = [
  '/',
  '/manifest.webmanifest',
  '/icons/relay-icon-192.png',
  '/icons/relay-icon-512.png',
  '/icons/relay-icon-1024.png',
]

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      cache.addAll(SHELL.map((url) => new Request(url, { cache: 'reload' }))),
    ),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    Promise.all([
      self.clients.claim(),
      caches
        .keys()
        .then((keys) =>
          Promise.all(
            keys
              .filter(
                (key) =>
                  key.startsWith('agentic-remote-shell-') &&
                  key !== CACHE_NAME,
              )
              .map((key) => caches.delete(key)),
          ),
        ),
    ]),
  )
})

self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') {
    event.waitUntil(self.skipWaiting())
  } else if (
    event.data?.type === 'CLEAR_SESSION_NOTIFICATIONS' &&
    Array.isArray(event.data.tags)
  ) {
    const tags = new Set(
      event.data.tags.filter(
        (tag) => typeof tag === 'string' && tag.length <= 1024,
      ),
    )
    event.waitUntil(
      self.registration.getNotifications().then((notifications) => {
        for (const notification of notifications) {
          if (tags.has(notification.tag)) {
            notification.close()
          }
        }
      }),
    )
  }
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') {
    return
  }
  const url = new URL(request.url)
  if (
    url.origin !== self.location.origin ||
    url.pathname.startsWith('/api/') ||
    url.pathname.startsWith('/node-api/')
  ) {
    return
  }
  if (request.mode === 'navigate') {
    // The installed shell belongs to this build. A navigation can already be
    // served by a newer release, before its worker has been activated.
    event.respondWith(
      fetch(request)
        .catch(() => caches.open(CACHE_NAME).then((cache) => cache.match('/'))),
    )
    return
  }
  if (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/icons/')) {
    event.respondWith(
      caches.open(CACHE_NAME).then((cache) => cache.match(request)).then(
        (cached) =>
          cached ||
          fetch(request).then((response) => {
            if (response.ok) {
              const copy = response.clone()
              caches.open(CACHE_NAME).then((cache) => cache.put(request, copy))
            }
            return response
          }),
      ),
    )
  }
})

self.addEventListener('push', (event) => {
  const payload = event.data?.json() || {}
  event.waitUntil(
    self.registration.showNotification(
      payload.title || 'Agentic Remote',
      {
        body: payload.body || 'Open Agentic Remote for details.',
        icon: '/icons/icon-192.png',
        badge: '/icons/icon-192.png',
        tag: payload.tag || 'agentic-remote-question',
        data: payload.data || { url: '/' },
        renotify: payload.priority === 'high',
        requireInteraction: payload.priority === 'high',
      },
    ),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  let target = new URL('/', self.location.origin).href
  try {
    const value = event.notification.data?.url
    const url = new URL(typeof value === 'string' ? value : '/', self.location.origin)
    if (url.origin === self.location.origin && (url.protocol === 'https:' || url.protocol === 'http:')) {
      // The reader asks for it, unlike the address of a page left on a session.
      if (url.searchParams.has('session')) url.searchParams.set('open', '1')
      target = url.href
    }
  } catch {
    // A malformed or off-origin notification link opens the app instead.
  }
  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then(async (clients) => {
        for (const client of clients) {
          if ('navigate' in client) {
            await client.navigate(target)
          }
          if ('focus' in client) {
            return client.focus()
          }
        }
        return self.clients.openWindow(target)
      }),
  )
})
