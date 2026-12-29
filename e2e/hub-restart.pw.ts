import { expect, test } from '@playwright/test'
import { setupWorkspaceFixture } from './workspace-fixtures'

test('recovers the session list from a release-time gateway failure without losing the draft', async ({ page, baseURL }) => {
  const fixture = await setupWorkspaceFixture(page, { baseUrl: baseURL!, knowledgeMode: 'hidden' })
  await page.goto(fixture.url)
  const composer = page.getByRole('textbox', { name: 'Message' })
  await composer.fill('Draft during the restart')
  const refresh = page.getByRole('button', { name: 'Refresh sessions and Oracle' })
  await expect(refresh).toBeEnabled()
  let unavailable = true
  await page.route((url) => url.pathname === '/api/sessions', (route) =>
    unavailable ? route.fulfill({ status: 502, body: 'Bad Gateway' }) : route.fallback())

  await refresh.click()
  const freshness = page.getByRole('status', { name: 'Session data freshness' })
  await expect(freshness).toContainText('reconnecting to the hub')
  await expect(page.getByText(/may be restarting|check the hub service and tunnel/i)).toHaveCount(0)
  await expect(composer).toHaveValue('Draft during the restart')
  unavailable = false
  await expect(freshness).toHaveCount(0, { timeout: 6_000 })
  await expect(composer).toHaveValue('Draft during the restart')
  fixture.assertHealthy()
})

test('shows one error, in the bottom row, when the hub is down at first load', async ({ page, baseURL }) => {
  const fixture = await setupWorkspaceFixture(page, { baseUrl: baseURL!, knowledgeMode: 'hidden' })
  // Every read the first load makes, not only the list, meets the gateway.
  await page.route((url) => url.pathname.startsWith('/api/'), (route) =>
    route.request().method() === 'GET' ? route.fulfill({ status: 502, body: 'Bad Gateway' }) : route.fallback())
  await page.goto(fixture.url)
  await page.waitForTimeout(6_000)
  const errors = page.locator('.bottom-notices .update-toast--error')
  await expect(errors).toHaveCount(1)
  await expect(errors).toContainText("The hub isn't answering. It may be restarting.")
  await expect(page.getByRole('button', { name: 'Retry loading sessions' })).toBeVisible()
  await expect(page.locator('.error-banner')).toHaveCount(0)
  await expect(page.getByText(/The gateway could not reach/)).toHaveCount(0)
})
