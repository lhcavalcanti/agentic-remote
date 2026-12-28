import { expect, test } from '@playwright/test'
import { createWorkspaceFixtureState, setupWorkspaceFixture } from './workspace-fixtures'

test('replaces a silent event socket and reconnects promptly on network return', async ({ page, baseURL }) => {
  await page.clock.install()
  const state = createWorkspaceFixtureState()
  const fixture = await setupWorkspaceFixture(page, { baseUrl: baseURL!, knowledgeMode: 'hidden', state })
  // Counts event-socket messages the page has dispatched. Added after the
  // fixture's socket route, so it wraps Playwright's mock rather than being replaced by it.
  await page.addInitScript(() => {
    const RoutedWebSocket = window.WebSocket
    const counted = Object.assign(window, { eventMessages: 0 })
    window.WebSocket = class extends RoutedWebSocket {
      constructor(...args: ConstructorParameters<typeof WebSocket>) {
        super(...args)
        this.addEventListener('message', () => { counted.eventMessages += 1 })
      }
    }
  })
  await page.goto(fixture.url)
  const composer = page.getByRole('textbox', { name: 'Message' })
  await composer.fill('Draft to keep')
  await expect.poll(() => state.eventSockets.size).toBe(1)
  const initial = [...state.eventSockets][0]!
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 500)

  await page.clock.fastForward(75_000)
  expect(state.eventSockets.has(initial)).toBe(true)
  const received = await page.evaluate(() => (window as unknown as { eventMessages: number }).eventMessages)
  initial.send('{"type":"keepalive"}')
  // The silence deadline starts from the keepalive only once the page has taken it in.
  await expect.poll(() => page.evaluate(() => (window as unknown as { eventMessages: number }).eventMessages))
    .toBe(received + 1)
  await page.clock.fastForward(30_000)
  expect(state.eventSockets.has(initial)).toBe(true)
  await page.clock.fastForward(6_000)
  await expect.poll(() => state.eventSockets.has(initial)).toBe(false)

  await page.evaluate(() => window.dispatchEvent(new Event('online')))
  await expect.poll(() => state.eventSockets.size).toBe(1)
  const reconnected = [...state.eventSockets][0]!
  expect(reconnected).not.toBe(initial)
  await page.clock.fastForward(2_000)
  await expect.poll(() => state.eventSockets.size).toBe(1)
  expect(state.eventSockets.has(reconnected)).toBe(true)
  await expect(composer).toHaveValue('Draft to keep')
  fixture.assertHealthy()
})

test('reports Oracle on screen when the replacement event socket opens', async ({ page, baseURL }) => {
  const fixture = await setupWorkspaceFixture(page, {
    baseUrl: baseURL!,
    knowledgeMode: 'hidden',
    manager: { available: true, status: 'idle', messages: [], queued: 0, managedSessions: [] },
  })
  const presence: boolean[][] = []
  await page.routeWebSocket(
    (url) => url.host === new URL(fixture.url).host && url.pathname === '/api/events',
    (socket) => {
      const reports: boolean[] = []
      presence.push(reports)
      socket.onMessage((data) => {
        const report = JSON.parse(String(data))
        if (report.type === 'presence' && typeof report.oracleVisible === 'boolean') reports.push(report.oracleVisible)
      })
    },
  )
  const setVisibility = (value: 'hidden' | 'visible') => page.evaluate((value) => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => value })
    document.dispatchEvent(new Event('visibilitychange'))
  }, value)
  await page.goto(fixture.url)
  await expect.poll(() => presence).toEqual([[false]])
  await page.getByRole('main').getByRole('button', { name: /^Oracle/ }).first().click()
  await expect.poll(() => presence).toEqual([[false, true]])
  await setVisibility('hidden')
  await expect.poll(() => presence).toEqual([[false, true, false]])
  await setVisibility('visible')
  await expect.poll(() => presence).toEqual([[false, true, false], [true]])
  fixture.assertHealthy()
})
