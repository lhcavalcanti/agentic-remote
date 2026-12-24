import { expect, test } from '@playwright/test'
import { createWorkspaceFixtureState, FIXTURE_NOW, SELECTED_SESSION_ID, setupWorkspaceFixture } from './workspace-fixtures'
import { uiContextOptions } from './ui-scenes'

test.use(uiContextOptions)

const parentTitle = 'Plan the knowledge workspace'

for (const viewport of [
  { name: 'desktop', viewport: { width: 1440, height: 900 }, isMobile: false, hasTouch: false },
  { name: 'phone', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
] as const) {
  test.describe(viewport.name, () => {
    test.use({ viewport: viewport.viewport, isMobile: viewport.isMobile, hasTouch: viewport.hasTouch })

    test('nests both forks together and keeps a matching child visible without its parent', async ({ page, baseURL }) => {
      const state = createWorkspaceFixtureState()
      state.settings.values.previewFeatures = { uiV2: true }
      const parent = state.sessions.find(({ id }) => id === SELECTED_SESSION_ID)!
      for (const [id, title] of [['fork-search', 'Prototype the search panel'], ['fork-index', 'Review source indexing']]) {
        state.sessions.push({
          ...parent, id, title, isOpen: true, updatedAt: FIXTURE_NOW,
          forkedFrom: { sessionId: parent.id, title: parent.title, forkedAt: FIXTURE_NOW },
        })
      }
      const fixture = await setupWorkspaceFixture(page, {
        baseUrl: baseURL!, state, knowledgeMode: 'hidden', sessionForks: true,
      })
      try {
        await page.goto(fixture.url)
        await expect(page.locator('.app-shell')).toHaveAttribute('data-ui', 'v2')
        if (viewport.isMobile) {
          await page.getByRole('navigation', { name: 'Phone navigation' }).getByRole('button', { name: 'Sessions', exact: true }).click()
        }
        const list = page.getByRole('navigation', { name: 'Sessions', exact: true })
        const group = list.getByRole('group', { name: `Forks of ${parentTitle}`, exact: true })
        const parentRow = list.getByRole('button', { name: /^Plan the knowledge workspace,/ })
        const searchFork = group.getByRole('button', { name: /^Prototype the search panel,/ })
        const indexFork = group.getByRole('button', { name: /^Review source indexing,/ })
        await expect(searchFork).toBeVisible()
        await expect(indexFork).toBeVisible()
        const parentBounds = (await parentRow.boundingBox())!
        const childBounds = (await searchFork.boundingBox())!
        expect(childBounds.x).toBeGreaterThan(parentBounds.x)
        expect(childBounds.y).toBeGreaterThanOrEqual(parentBounds.y + parentBounds.height)

        await list.getByRole('searchbox', { name: 'Search sessions' }).fill('Prototype the search panel')
        await expect(parentRow).toBeHidden()
        await expect(group).toHaveCount(0)
        const standaloneFork = list.getByRole('button', { name: /^Prototype the search panel, Forked from Plan the knowledge workspace,/ })
        await expect(standaloneFork).toBeVisible()
        await expect(standaloneFork.locator('.session-fork-row-icon')).toBeVisible()
      } finally { fixture.assertHealthy() }
    })

    for (const ui of ['classic', 'v2'] as const) {
      test(`${ui}: forks in the background from the header, then opens the child and links back`, async ({ page, baseURL }) => {
        const state = createWorkspaceFixtureState()
        if (ui === 'v2') state.settings.values.previewFeatures = { uiV2: true }
        state.models.push({ ...state.models[0], id: 'alternate-model', name: 'Alternate model' })
        const fixture = await setupWorkspaceFixture(page, {
          baseUrl: baseURL!, state, knowledgeMode: 'hidden', sessionForks: true,
        })
        let release = () => {}
        const held = new Promise<void>((resolve) => { release = resolve })
        await page.route((url) => url.pathname.endsWith('/fork'), async (route) => {
          await held
          await route.fallback()
        })
        try {
          await page.goto(fixture.url)
          if (ui === 'v2') await expect(page.locator('.app-shell')).toHaveAttribute('data-ui', 'v2')
          else await expect(page.locator('.app-shell')).not.toHaveAttribute('data-ui', 'v2')
          const header = page.locator('.conversation-header')
          const actions = page.getByRole('button', { name: 'Session actions', exact: true })
          await actions.click()
          await page.getByRole('button', { name: 'Fork session…', exact: true }).click()
          const dialog = page.getByRole('dialog', { name: 'Fork session', exact: true })
          const name = dialog.getByRole('textbox', { name: 'Name' })
          await expect(name).toHaveValue(`${parentTitle} (fork)`)
          await expect(dialog.getByRole('radio', { name: /^Same folder/ })).toBeChecked()
          await expect(dialog.getByRole('combobox', { name: 'Model' })).toHaveValue('fixture-model')
          await expect(dialog.getByRole('combobox', { name: 'Effort' })).toHaveValue('medium')
          await expect(dialog.getByRole('combobox', { name: 'Context size' })).toBeVisible()
          await expect(dialog).toContainText('Tools require approval')

          await page.keyboard.press('Escape')
          await expect(dialog).toBeHidden()
          await expect(actions).toBeFocused()
          await actions.click()
          await page.getByRole('button', { name: 'Fork session…', exact: true }).click()
          await name.fill('Prototype the search panel')
          await dialog.getByRole('radio', { name: /^New worktree/ }).check()
          if (!viewport.isMobile) {
            await dialog.getByRole('combobox', { name: 'Model' }).selectOption('alternate-model')
            await dialog.getByRole('combobox', { name: 'Effort' }).selectOption('medium')
          }
          const request = page.waitForRequest((request) =>
            request.method() === 'POST' && new URL(request.url()).pathname.endsWith('/fork'))
          await dialog.getByRole('button', { name: 'Fork', exact: true }).click()
          expect((await request).postDataJSON()).toEqual({
            title: 'Prototype the search panel', workspace: 'worktree',
            ...(!viewport.isMobile ? { model: 'alternate-model', reasoningEffort: 'medium', contextTier: 'default' } : {}),
          })

          // The dialog is gone while the fork runs, and the parent stays open.
          await expect(dialog).toBeHidden()
          await expect(actions).toBeFocused()
          await expect(header).toContainText(parentTitle)
          await expect(header.getByText('Forking…', { exact: true })).toBeVisible()
          if (!viewport.isMobile) {
            await expect(page.getByRole('navigation', { name: 'Sessions', exact: true })
              .getByRole('button', { name: /^Plan the knowledge workspace,/ })).toHaveAccessibleName(/Forking…/)
          }
          await actions.click()
          await expect(page.getByRole('button', { name: /^Fork session…/ })).toBeDisabled()
          await expect(page.getByRole('button', { name: /^Fork session…/ })).toHaveAccessibleDescription('A fork of this session is still starting.')
          await page.keyboard.press('Escape')

          release()
          const notices = page.getByRole('region', { name: 'Fork notices' })
          await expect(notices).toContainText('Prototype the search panel is ready')
          await expect(header.getByText('Forking…', { exact: true })).toHaveCount(0)
          await expect(header).toContainText(parentTitle)
          await notices.getByRole('button', { name: 'Open', exact: true }).click()
          await expect(notices).toBeHidden()
          await expect(header).toContainText('Prototype the search panel')
          const origin = page.getByRole('link', { name: `Forked from ${parentTitle}`, exact: true })
          await expect(origin).toBeVisible()
          await origin.click()
          await expect(header).toContainText(parentTitle)

          await actions.click()
          await page.getByRole('group', { name: 'Session actions' })
            .getByRole('button', { name: 'Close session', exact: true }).click()
          await expect(page.getByRole('dialog', { name: /^Close (“|session$)/ })).toContainText('One fork will stay open')
        } finally {
          release()
          fixture.assertHealthy()
        }
      })
    }

    test('says when a fork is unconfirmed or refused, and Try again reopens the same choices', async ({ page, baseURL }) => {
      const state = createWorkspaceFixtureState()
      state.settings.values.previewFeatures = { uiV2: true }
      const fixture = await setupWorkspaceFixture(page, {
        baseUrl: baseURL!, state, knowledgeMode: 'hidden', sessionForks: true,
      })
      let requests = 0
      await page.route((url) => url.pathname.endsWith('/fork'), async (route) => {
        if (++requests === 1) return route.abort('connectionreset')
        if (requests === 2) return route.fulfill({ status: 409, json: { error: 'The parent folder is busy.' } })
        return route.fallback()
      })
      try {
        await page.goto(fixture.url)
        const actions = page.getByRole('button', { name: 'Session actions', exact: true })
        const dialog = page.getByRole('dialog', { name: 'Fork session', exact: true })
        const notices = page.getByRole('region', { name: 'Fork notices' })
        const fork = async () => {
          await actions.click()
          await page.getByRole('button', { name: 'Fork session…', exact: true }).click()
          await dialog.getByRole('textbox', { name: 'Name' }).fill('Prototype the search panel')
          await dialog.getByRole('radio', { name: /^New worktree/ }).check()
          await dialog.getByRole('button', { name: 'Fork', exact: true }).click()
        }

        await fork()
        await expect(notices).toHaveText('Couldn’t confirm the fork. Check the session list before trying again.')
        await expect(notices.getByRole('button', { name: 'Try again' })).toHaveCount(0)
        await notices.getByRole('button', { name: /^Dismiss/ }).click()
        await expect(notices).toBeHidden()

        await fork()
        await expect(notices).toContainText(`Couldn’t fork ${parentTitle}: The parent folder is busy.`)
        await notices.getByRole('button', { name: 'Try again', exact: true }).click()
        await expect(dialog.getByRole('textbox', { name: 'Name' })).toHaveValue('Prototype the search panel')
        await expect(dialog.getByRole('radio', { name: /^New worktree/ })).toBeChecked()
        await dialog.getByRole('button', { name: 'Fork', exact: true }).click()
        await expect(dialog).toBeHidden()
        await expect(notices).toHaveText(/^Prototype the search panel is ready/)
        await expect(page.locator('.conversation-header')).toContainText(parentTitle)
        expect(requests).toBe(3)
      } finally { fixture.assertHealthy() }
    })

    for (const ui of ['classic', 'v2'] as const) {
      test(`${ui}: offers the parent’s context size and forks with a chosen one`, async ({ page, baseURL }) => {
        const state = createWorkspaceFixtureState()
        if (ui === 'v2') state.settings.values.previewFeatures = { uiV2: true }
        state.models[0] = {
          ...state.models[0], contextTiers: ['default', 'long_context'],
          contextTokenLimits: { default: 128_000, long_context: 1_000_000 },
        }
        state.models.push({ ...state.models[0], id: 'alternate-model', name: 'Alternate model', contextTiers: ['default'] })
        const parent = state.sessions.find(({ id }) => id === SELECTED_SESSION_ID)!
        parent.runtime = { ...parent.runtime, contextTier: 'long_context', contextTokenLimit: 1_000_000 }
        const fixture = await setupWorkspaceFixture(page, {
          baseUrl: baseURL!, state, knowledgeMode: 'hidden', sessionForks: true,
        })
        try {
          await page.goto(fixture.url)
          if (ui === 'v2') await expect(page.locator('.app-shell')).toHaveAttribute('data-ui', 'v2')
          else await expect(page.locator('.app-shell')).not.toHaveAttribute('data-ui', 'v2')
          await page.getByRole('button', { name: 'Session actions', exact: true }).click()
          await page.getByRole('button', { name: 'Fork session…', exact: true }).click()
          const dialog = page.getByRole('dialog', { name: 'Fork session', exact: true })
          const model = dialog.getByRole('combobox', { name: 'Model' })
          const size = dialog.getByRole('combobox', { name: 'Context size' })
          await expect(size).toHaveValue('long_context')
          await expect(size.getByRole('option')).toHaveText(['128k tokens', '1.0m tokens'])
          await model.selectOption('alternate-model')
          await expect(size).toHaveValue('default')
          await expect(size.getByRole('option')).toHaveText(['128k tokens'])
          await model.selectOption('fixture-model')
          await expect(size).toHaveValue('long_context')
          await size.selectOption('default')

          const request = page.waitForRequest((sent) =>
            sent.method() === 'POST' && new URL(sent.url()).pathname.endsWith('/fork'))
          await dialog.getByRole('button', { name: 'Fork', exact: true }).click()
          expect((await request).postDataJSON()).toEqual({
            title: `${parentTitle} (fork)`, workspace: 'same-folder', contextTier: 'default',
          })
          await expect(dialog).toBeHidden()
          await expect(page.getByRole('region', { name: 'Fork notices' })).toContainText(`${parentTitle} (fork) is ready`)
        } finally { fixture.assertHealthy() }
      })
    }
  })
}
