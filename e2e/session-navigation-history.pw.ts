import { expect, test } from '@playwright/test'
import { createWorkspaceFixtureState, setupWorkspaceFixture } from './workspace-fixtures'

test('Back visits the clicked session after a batched Alt+Down while its detail is still pending', async ({ page, baseURL }) => {
  const state = createWorkspaceFixtureState()
  const template = state.sessions[0]!
  const computerId = template.computerId
  state.sessions = [
    { ...template, id: 'history-origin', title: 'History origin', messages: [] },
    { ...template, id: 'history-middle', title: 'History middle', messages: [] },
    { ...template, id: 'history-next', title: 'History next', messages: [] },
  ]
  state.sessionOrder.order = {
    [computerId]: state.sessions.map((session) => `${computerId}:${session.id}`),
  }
  const fixture = await setupWorkspaceFixture(page, {
    baseUrl: baseURL!, state, knowledgeMode: 'hidden', selectedSessionId: 'history-origin', summaryListing: true,
  })
  const isMiddleDetail = (url: URL) => url.pathname.endsWith('/sessions/history-middle')
  let release: (() => void) | undefined
  const held = new Promise<void>((resolve) => { release = resolve })
  await page.route(isMiddleDetail, async (route) => {
    await held
    await route.fallback().catch(() => undefined)
  })
  try {
    await page.goto(fixture.url)
    const list = page.getByRole('navigation', { name: 'Sessions', exact: true })
    await expect(list.getByRole('button', { name: /^History origin,/ })).toHaveAttribute('aria-current', 'page')
    await list.getByRole('button', { name: /^History middle,/ }).evaluate((row) => {
      (row as HTMLButtonElement).click()
      window.dispatchEvent(new KeyboardEvent('keydown', {
        key: 'ArrowDown', code: 'ArrowDown', altKey: true, bubbles: true, cancelable: true,
      }))
    })
    await expect(page).toHaveURL(/session=history-next$/)
    const detailRequested = page.waitForRequest((request) => {
      const url = new URL(request.url())
      return isMiddleDetail(url) && !url.searchParams.has('passive')
    })
    await page.goBack()
    await detailRequested
    await expect(page).toHaveURL(/session=history-middle$/)
    await expect(list.getByRole('button', { name: /^History middle,/ })).toHaveAttribute('aria-current', 'page')
    await page.goBack()
    await expect(page).toHaveURL(/session=history-origin$/)
    await expect(list.getByRole('button', { name: /^History origin,/ })).toHaveAttribute('aria-current', 'page')
    fixture.assertHealthy()
  } finally {
    release?.()
  }
})
