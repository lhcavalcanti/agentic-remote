import { expect, test } from '@playwright/test'
import { createWorkspaceFixtureState, setupWorkspaceFixture } from './workspace-fixtures'
import { uiContextOptions } from './ui-scenes'

test.use(uiContextOptions)

const parentTitle = 'Plan the knowledge workspace'

for (const viewport of [
  { name: 'desktop', viewport: { width: 1440, height: 900 }, isMobile: false, hasTouch: false },
  { name: 'phone', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
] as const) {
  test.describe(viewport.name, () => {
    test.use({ viewport: viewport.viewport, isMobile: viewport.isMobile, hasTouch: viewport.hasTouch })

    test('forks from the header, opens the child, and links back to its parent', async ({ page, baseURL }) => {
      const state = createWorkspaceFixtureState()
      state.settings.values.previewFeatures = { uiV2: true }
      const fixture = await setupWorkspaceFixture(page, {
        baseUrl: baseURL!, state, knowledgeMode: 'hidden', sessionForks: true,
      })
      try {
        await page.goto(fixture.url)
        await expect(page.locator('.app-shell')).toHaveAttribute('data-ui', 'v2')
        const actions = page.getByRole('button', { name: 'Session actions', exact: true })
        await actions.click()
        await page.getByRole('button', { name: 'Fork session…', exact: true }).click()
        const dialog = page.getByRole('dialog', { name: 'Fork session', exact: true })
        const name = dialog.getByRole('textbox', { name: 'Name' })
        await expect(name).toHaveValue(`${parentTitle} (fork)`)
        await expect(dialog.getByRole('radio', { name: /^Same folder/ })).toBeChecked()
        await expect(dialog.getByRole('combobox', { name: 'Model' })).toHaveValue('fixture-model')
        await expect(dialog.getByRole('combobox', { name: 'Effort' })).toHaveValue('medium')
        await expect(dialog).toContainText('Tools require approval')

        await page.keyboard.press('Escape')
        await expect(dialog).toBeHidden()
        await expect(actions).toBeFocused()
        await actions.click()
        await page.getByRole('button', { name: 'Fork session…', exact: true }).click()
        await name.fill('Prototype the search panel')
        await dialog.getByRole('radio', { name: /^New worktree/ }).check()
        const request = page.waitForRequest((request) =>
          request.method() === 'POST' && new URL(request.url()).pathname.endsWith('/fork'))
        await dialog.getByRole('button', { name: 'Fork', exact: true }).click()
        expect((await request).postDataJSON()).toEqual({ title: 'Prototype the search panel', workspace: 'worktree' })
        await expect(page.locator('.conversation-header')).toContainText('Prototype the search panel')
        const origin = page.getByRole('link', { name: `Forked from ${parentTitle}`, exact: true })
        await expect(origin).toBeVisible()
        await origin.click()
        await expect(page.locator('.conversation-header')).toContainText(parentTitle)

        await actions.click()
        await page.getByRole('group', { name: 'Session actions' })
          .getByRole('button', { name: 'Close session', exact: true }).click()
        await expect(page.getByRole('dialog', { name: /^Close “/ })).toContainText('One fork will stay open')
      } finally { fixture.assertHealthy() }
    })
  })
}
