import { expect, test, type Page } from '@playwright/test'
import { createWorkspaceFixtureState, setupWorkspaceFixture } from './workspace-fixtures'

async function open(page: Page, baseUrl: string) {
  await page.setViewportSize({ width: 1440, height: 900 })
  const state = createWorkspaceFixtureState()
  state.settings.values.previewFeatures = { uiV2: true }
  const fixture = await setupWorkspaceFixture(page, {
    baseUrl,
    state,
    knowledgeMode: 'hidden',
    manager: { available: true, status: 'idle', queued: 0, managedSessions: [], messages: [] },
  })
  await page.goto(fixture.url)
  await expect(page.locator('.app-shell')).toHaveAttribute('data-ui', 'v2')
  return { fixture, state }
}

function rail(page: Page) {
  return page.getByRole('navigation', { name: 'App navigation' })
}

async function railOrder(page: Page) {
  return rail(page).locator('.v2-rail__primary').getByRole('button')
    .evaluateAll((buttons) => buttons.map((button) => button.getAttribute('aria-label')))
}

async function openSettings(page: Page) {
  const settings = page.getByRole('main', { name: 'App settings' })
  if (!await settings.isVisible()) await rail(page).getByRole('button', { name: 'App settings' }).click()
  await expect(settings).toBeVisible()
  return settings
}

async function openRailOrder(page: Page) {
  const settings = await openSettings(page)
  await settings.getByRole('button', { name: /^Interface/ }).click()
  await expect(settings.getByRole('heading', { name: 'Interface', exact: true })).toBeFocused()
  return settings.getByRole('list', { name: 'Rail order' })
}

test('the desktop rail puts Oracle after Sessions, and Rail order reorders it, persists, and resets', async ({ page, baseURL }) => {
  const { state } = await open(page, baseURL!)
  await expect.poll(() => railOrder(page)).toEqual(['Sessions', 'Oracle', 'Knowledge', 'Recently closed'])
  const footer = rail(page).locator('.shell-rail__footer').getByRole('button')
  expect(await footer.evaluateAll((buttons) => buttons.map((button) => button.getAttribute('aria-label'))))
    .toEqual(['Manage computers', 'App settings'])

  const settings = await openSettings(page)
  await settings.getByRole('button', { name: /^App\s*This device/ }).click()
  await expect(settings.getByRole('heading', { name: 'Settings sync' }).locator('..'))
    .toContainText('session sort, computer and rail order, Oracle')

  const list = await openRailOrder(page)
  const up = list.getByRole('button', { name: 'Move Knowledge up' })
  await up.click()
  await expect(up).toBeFocused()
  await expect(page.getByRole('status').filter({ hasText: 'Knowledge moved to position 2 of 7.' })).toBeAttached()
  // The rail follows at once, while Settings is still open.
  await expect.poll(() => railOrder(page)).toEqual(['Sessions', 'Knowledge', 'Oracle', 'Recently closed'])
  await up.press('Enter')
  // At the top, Move up keeps focus but does nothing, so a quick repeat press
  // cannot land on Move down and undo the move.
  await expect(up).toBeFocused()
  await expect(up).toHaveAttribute('aria-disabled', 'true')
  // Only the chevron dims, so the focus ring around the button keeps its contrast.
  await expect(up).toHaveCSS('opacity', '1')
  await expect(up.locator('svg')).toHaveCSS('opacity', '0.45')
  await expect.poll(() => railOrder(page)).toEqual(['Knowledge', 'Sessions', 'Oracle', 'Recently closed'])
  await up.press('Enter')
  await up.press('Enter')
  await expect(up).toBeFocused()
  await expect.poll(() => railOrder(page)).toEqual(['Knowledge', 'Sessions', 'Oracle', 'Recently closed'])
  await expect.poll(() => state.settings.values.railOrder).toEqual([
    'knowledge', 'sessions', 'oracle', 'recentlyClosed', 'host', 'notifications', 'scheduler',
  ])

  await page.reload()
  await expect(page.locator('.app-shell')).toHaveAttribute('data-ui', 'v2')
  await expect.poll(() => railOrder(page)).toEqual(['Knowledge', 'Sessions', 'Oracle', 'Recently closed'])

  const reopened = await openRailOrder(page)
  await reopened.locator('..').getByRole('button', { name: 'Reset to default' }).click()
  await expect.poll(() => railOrder(page)).toEqual(['Sessions', 'Oracle', 'Knowledge', 'Recently closed'])
  await expect.poll(() => state.settings.values.railOrder).toBeUndefined()
})
