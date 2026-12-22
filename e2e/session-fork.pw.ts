import { expect, test, type Page } from '@playwright/test'
import {
  createWorkspaceFixtureState, FIXTURE_NOW, fixtureComputers, IDLE_SESSION_ID, OFFLINE_SESSION_ID, SELECTED_SESSION_ID, setupWorkspaceFixture,
} from './workspace-fixtures'
import { uiContextOptions } from './ui-scenes'

test.use(uiContextOptions)

const parentTitle = 'Plan the knowledge workspace'

test.describe('a touch screen at desktop width', () => {
  test.use({ viewport: { width: 1280, height: 800 }, isMobile: true, hasTouch: true })

  test('wraps a row\'s four actions in a 220px list instead of clipping them', async ({ page, baseURL }) => {
    const state = createWorkspaceFixtureState()
    state.settings.values.previewFeatures = { uiV2: true }
    const fixture = await setupWorkspaceFixture(page, {
      baseUrl: baseURL!, state, knowledgeMode: 'hidden', sessionForks: true,
    })
    try {
      await page.goto(fixture.url)
      await expect(page.locator('.app-shell')).toHaveAttribute('data-ui', 'v2')
      const list = page.getByRole('navigation', { name: 'Sessions', exact: true })
      const resizer = page.getByRole('separator', { name: 'Resize sidebar' })
      for (let step = 0; step < 3; step++) await resizer.press('Shift+ArrowLeft')
      await expect(resizer).toHaveAttribute('aria-valuenow', '220')
      // A classic scrollbar takes its width from the list.
      await page.addStyleTag({
        content: '.session-list__scroll { transition-property: none; border-inline-end: 17px solid transparent; }',
      })
      const title = 'Draft the weekly summary'
      const row = list.locator('.session-item').filter({ has: page.getByRole('button', { name: new RegExp(`^${title},`) }) })
      await row.getByRole('button', { name: `Session actions for ${title}`, exact: true }).tap()
      const bounds = (await row.boundingBox())!
      for (const name of [`Close ${title}`, `Hide ${title} from the list`, `Mark ${title} as unread`, `Fork ${title}`]) {
        const box = (await row.getByRole('button', { name, exact: true }).boundingBox())!
        expect(Math.min(box.width, box.height), name).toBeGreaterThanOrEqual(44)
        expect(box.x, `${name} left`).toBeGreaterThanOrEqual(bounds.x)
        expect(box.x + box.width, `${name} right`).toBeLessThanOrEqual(bounds.x + bounds.width + 0.5)
      }
    } finally { fixture.assertHealthy() }
  })

  test('wraps a disabled Fork\'s reason in a 220px list, however long the computer\'s name', async ({ page, baseURL }) => {
    const state = createWorkspaceFixtureState()
    state.settings.values.previewFeatures = { uiV2: true }
    const fixture = await setupWorkspaceFixture(page, {
      baseUrl: baseURL!, state, knowledgeMode: 'hidden', sessionForks: true,
    })
    const offline = state.sessions.find(({ id }) => id === OFFLINE_SESSION_ID)!
    const name = 'Travellaptopwithaverylongunbrokenname'
    // This replaces the fixture's own answer, so it keeps fork support too.
    await page.route('**/api/computers', (route) => route.fulfill({
      json: { computers: fixtureComputers.map((computer) => ({
        ...computer,
        ...(computer.id === offline.computerId ? { name } : {}),
        providers: computer.providers?.map((provider) =>
          provider.id === 'copilot' ? { ...provider, supportsSessionFork: true } : provider),
      })) },
    }))
    try {
      await page.goto(fixture.url)
      const list = page.getByRole('navigation', { name: 'Sessions', exact: true })
      const resizer = page.getByRole('separator', { name: 'Resize sidebar' })
      for (let step = 0; step < 3; step++) await resizer.press('Shift+ArrowLeft')
      await expect(resizer).toHaveAttribute('aria-valuenow', '220')
      await page.addStyleTag({
        content: '.session-list__scroll { transition-property: none; border-inline-end: 17px solid transparent; }',
      })
      const row = list.locator('.session-item').filter({
        has: page.getByRole('button', { name: new RegExp(`^${offline.title},`) }),
      })
      await row.getByRole('button', { name: `Session actions for ${offline.title}`, exact: true }).tap()
      const reason = row.getByText(`Reconnect ${name} to fork this session`, { exact: true })
      await expect(reason).toBeVisible()
      await expect(row.getByRole('button', { name: `Fork ${offline.title}`, exact: true })).toBeDisabled()
      const bounds = (await row.boundingBox())!
      const box = (await reason.boundingBox())!
      expect(box.x).toBeGreaterThanOrEqual(bounds.x)
      expect(box.x + box.width).toBeLessThanOrEqual(bounds.x + bounds.width + 0.5)
      expect(await reason.evaluate((element) => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(0)
    } finally { fixture.assertHealthy() }
  })
})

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

    test('forks from the header, opens the child, and links back to its parent', async ({ page, baseURL }) => {
      const state = createWorkspaceFixtureState()
      state.settings.values.previewFeatures = { uiV2: true }
      state.models.push({ ...state.models[0], id: 'alternate-model', name: 'Alternate model' })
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
        if (!viewport.isMobile) {
          await dialog.getByRole('combobox', { name: 'Model' }).selectOption('alternate-model')
          await dialog.getByRole('combobox', { name: 'Effort' }).selectOption('medium')
        }
        const request = page.waitForRequest((request) =>
          request.method() === 'POST' && new URL(request.url()).pathname.endsWith('/fork'))
        await dialog.getByRole('button', { name: 'Fork', exact: true }).click()
        expect((await request).postDataJSON()).toEqual({
          title: 'Prototype the search panel', workspace: 'worktree',
          ...(!viewport.isMobile ? { model: 'alternate-model', reasoningEffort: 'medium' } : {}),
        })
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

    const rowTitle = 'Draft the weekly summary'
    const openRow = async (page: Page, baseURL: string | undefined) => {
      const state = createWorkspaceFixtureState()
      state.settings.values.previewFeatures = { uiV2: true }
      const fixture = await setupWorkspaceFixture(page, {
        baseUrl: baseURL!, state, knowledgeMode: 'hidden', sessionForks: true,
      })
      await page.goto(fixture.url)
      await expect(page.locator('.app-shell')).toHaveAttribute('data-ui', 'v2')
      if (viewport.isMobile) {
        await page.getByRole('navigation', { name: 'Phone navigation' }).getByRole('button', { name: 'Sessions', exact: true }).click()
      }
      const row = page.getByRole('navigation', { name: 'Sessions', exact: true }).locator('.session-item').filter({
        has: page.getByRole('button', { name: new RegExp(`^${rowTitle},`) }),
      })
      return { fixture, row, fork: row.getByRole('button', { name: `Fork ${rowTitle}`, exact: true }) }
    }

    if (viewport.isMobile) {
      test('forks another session from its row and opens the child', async ({ page, baseURL }) => {
        const { fixture, row, fork } = await openRow(page, baseURL)
        try {
          await row.getByRole('button', { name: `Session actions for ${rowTitle}`, exact: true }).click()
          await expect(fork).toBeVisible()
          if (process.env.FORK_SCREENSHOT) {
            await page.screenshot({ animations: 'disabled', path: `${process.env.FORK_SCREENSHOT}-${viewport.name}-row.png` })
          }
          const { width, height } = (await fork.boundingBox())!
          expect(Math.min(width, height)).toBeGreaterThanOrEqual(44)
          await fork.click()
          const dialog = page.getByRole('dialog', { name: 'Fork session', exact: true })
          await expect(dialog.getByRole('textbox', { name: 'Name' })).toHaveValue(`${rowTitle} (fork)`)
          await page.keyboard.press('Escape')
          await expect(dialog).toBeHidden()
          await expect(fork).toBeFocused()

          await fork.click()
          const request = page.waitForRequest((request) => request.method() === 'POST' &&
            new URL(request.url()).pathname.endsWith(`/sessions/${IDLE_SESSION_ID}/fork`))
          await dialog.getByRole('button', { name: 'Fork', exact: true }).click()
          await request
          await expect(page.locator('.conversation-header')).toContainText(`${rowTitle} (fork)`)
          await expect(page.getByRole('link', { name: `Forked from ${rowTitle}`, exact: true })).toBeVisible()
        } finally { fixture.assertHealthy() }
      })
    } else {
      test('keeps Fork out of the row actions a mouse reaches, beside the labels', async ({ page, baseURL }) => {
        const { fixture, row, fork } = await openRow(page, baseURL)
        try {
          await row.hover()
          await expect(row.getByRole('button', { name: `Close ${rowTitle}`, exact: true })).toBeVisible()
          await expect(row.locator('.session-item__controls').getByRole('button')).toHaveCount(3)
          await expect(fork).toHaveCount(0)
          if (process.env.FORK_SCREENSHOT) {
            await page.screenshot({ animations: 'disabled', path: `${process.env.FORK_SCREENSHOT}-${viewport.name}-row.png` })
          }
        } finally { fixture.assertHealthy() }
      })
    }

    for (const submitFrom of ['Fork', 'Name'] as const) {
      test(`keeps keyboard focus on ${submitFrom} when the first request is refused`, async ({ page, baseURL }) => {
        const state = createWorkspaceFixtureState()
        state.settings.values.previewFeatures = { uiV2: true }
        const fixture = await setupWorkspaceFixture(page, {
          baseUrl: baseURL!, state, knowledgeMode: 'hidden', sessionForks: true,
        })
        let release = () => {}
        const pending = new Promise<void>((resolve) => { release = resolve })
        let requests = 0
        await page.route((url) => url.pathname.endsWith('/fork'), async (route) => {
          if (++requests > 1) return route.fallback()
          await pending
          await route.fulfill({ status: 409, json: { error: 'The parent folder is busy. Try again.' } })
        })
        try {
          await page.goto(fixture.url)
          await page.getByRole('button', { name: 'Session actions', exact: true }).click()
          await page.getByRole('button', { name: 'Fork session…', exact: true }).click()
          const dialog = page.getByRole('dialog', { name: 'Fork session', exact: true })
          const name = dialog.getByRole('textbox', { name: 'Name' })
          await name.fill('Prototype the search panel')
          const fork = dialog.getByRole('button', { name: /^Fork(?:ing…)?$/ })
          const submitter = submitFrom === 'Name' ? name : fork
          await submitter.focus()
          await page.keyboard.press('Enter')
          await expect(fork).toBeDisabled()
          if (submitFrom === 'Name') await page.keyboard.type('X')
          await page.keyboard.press('Enter')
          release()

          await expect(dialog.getByRole('alert')).toHaveText('The parent folder is busy. Try again.')
          await expect(submitter).toBeFocused()
          await expect(name).toHaveValue('Prototype the search panel')
          expect(requests).toBe(1)
          await page.keyboard.press('Enter')
          await expect(page.locator('.conversation-header')).toContainText('Prototype the search panel')
          expect(requests).toBe(2)
        } finally {
          release()
          fixture.assertHealthy()
        }
      })
    }
  })
}
