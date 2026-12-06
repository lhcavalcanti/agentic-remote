import { expect, test } from '@playwright/test'
import { createWorkspaceFixtureState, setupWorkspaceFixture } from './workspace-fixtures'

test('replaces a silent event socket and reconnects promptly on network return', async ({ page, baseURL }) => {
  await page.clock.install()
  const state = createWorkspaceFixtureState()
  const fixture = await setupWorkspaceFixture(page, { baseUrl: baseURL!, knowledgeMode: 'hidden', state })
  await page.goto(fixture.url)
  const composer = page.getByRole('textbox', { name: 'Message' })
  await composer.fill('Draft to keep')
  await expect.poll(() => state.eventSockets.size).toBe(1)
  const initial = [...state.eventSockets][0]!
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 500)

  await page.clock.fastForward(75_000)
  expect(state.eventSockets.has(initial)).toBe(true)
  initial.send('{"type":"keepalive"}')
  await page.evaluate(() => undefined)
  await page.clock.fastForward(40_000)
  expect(state.eventSockets.has(initial)).toBe(true)
  await page.clock.fastForward(21_000)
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
