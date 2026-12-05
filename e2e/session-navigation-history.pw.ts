import { expect, test } from '@playwright/test'
import { createWorkspaceFixtureState, setupWorkspaceFixture } from './workspace-fixtures'

test('Back visits the clicked session even when Alt+Down moves on before it finishes loading', async ({ page, baseURL }) => {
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
    const detailRequested = page.waitForRequest((request) =>
      isMiddleDetail(new URL(request.url())) && !new URL(request.url()).searchParams.has('passive'))
    await list.getByRole('button', { name: /^History middle,/ }).click()
    await detailRequested
    await page.keyboard.press('Alt+ArrowDown')
    await expect(page).toHaveURL(/session=history-next$/)
    await page.goBack()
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
