import { expect, test, type Locator, type Page } from '@playwright/test'
import {
  createWorkspaceFixtureState, FIXTURE_NOW, fixtureComputers, IDLE_SESSION_ID, OFFLINE_SESSION_ID, SELECTED_SESSION_ID, setupWorkspaceFixture,
} from './workspace-fixtures'
import { uiContextOptions } from './ui-scenes'
import { PWA_UPDATE_EVENT } from '../src/pwa'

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
    // The reason names the session's computer, as the header's does.
    offline.computerName = name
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
      const reason = row.getByText(`${name} is offline.`, { exact: true })
      await expect(reason).toBeVisible()
      await expect(row.getByRole('button', { name: `Fork ${offline.title}`, exact: true })).toBeDisabled()
      const bounds = (await row.boundingBox())!
      const box = (await reason.boundingBox())!
      expect(box.x).toBeGreaterThanOrEqual(bounds.x)
      expect(box.x + box.width).toBeLessThanOrEqual(bounds.x + bounds.width + 0.5)
      expect(await reason.evaluate((element) => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(0)
      // Still held once focus leaves the open row, with nothing hovering it: only
      // its icon dims, so the focus ring it gets from the keyboard keeps its contrast.
      await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
      await page.mouse.move(bounds.x + bounds.width + 200, bounds.y)
      const fork = row.getByRole('button', { name: `Fork ${offline.title}`, exact: true })
      await expect(fork).toBeVisible()
      expect(await row.evaluate((element) => element.matches(':hover, :focus-within'))).toBe(false)
      await expect(fork.locator('svg')).toHaveCSS('opacity', '0.35')
      await expect(fork).toHaveCSS('opacity', '1')
      await row.getByRole('button', { name: `Session actions for ${offline.title}`, exact: true }).focus()
      for (let step = 0; step < 6 && !(await fork.evaluate((element) => element === document.activeElement)); step++) {
        await page.keyboard.press('Tab')
      }
      await expect(fork).toBeFocused()
      await expect(fork).toHaveCSS('opacity', '1')
      await expect(fork).toHaveCSS('outline-style', 'solid')
    } finally { fixture.assertHealthy() }
  })
})

/** How far the timeline's end lies below what the reader can see. */
function belowView(page: Page) {
  return page.locator('.timeline').evaluate((timeline) =>
    Math.round(timeline.scrollHeight - timeline.scrollTop - timeline.clientHeight))
}

/** Whether a tap at the element's centre reaches it rather than something drawn over it. */
function tappable(target: Locator) {
  return target.evaluate((element) => {
    const box = element.getBoundingClientRect()
    const top = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)
    return Boolean(top && element.contains(top))
  })
}

/** Waits until a frame has been painted, so a measurement shows what the reader saw. */
function afterPaint(page: Page) {
  return page.evaluate(() => new Promise<void>((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()))))
}

/** WCAG contrast of an element's text against everything painted behind it. */
function textContrast(scope: Locator) {
  return scope.evaluate((element) => {
    const canvas = document.createElement('canvas')
    canvas.width = 1
    canvas.height = 1
    const context = canvas.getContext('2d', { willReadFrequently: true })!
    const luminance = () => {
      const [r, g, b] = Array.from(context.getImageData(0, 0, 1, 1).data.slice(0, 3)).map((value) => {
        const channel = value / 255
        return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
      })
      return 0.2126 * r + 0.7152 * g + 0.0722 * b
    }
    const layers: Element[] = []
    for (let node: Element | null = element; node; node = node.parentElement) layers.unshift(node)
    for (const layer of layers) {
      context.fillStyle = getComputedStyle(layer).backgroundColor
      context.fillRect(0, 0, 1, 1)
    }
    const behind = luminance()
    context.fillStyle = getComputedStyle(element).color
    context.fillRect(0, 0, 1, 1)
    const front = luminance()
    return (Math.max(behind, front) + 0.05) / (Math.min(behind, front) + 0.05)
  })
}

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
      test('forks another session from its row in the background, leaving the reader in the list', async ({ page, baseURL }) => {
        const { fixture, row, fork } = await openRow(page, baseURL)
        let release = () => {}
        const held = new Promise<void>((resolve) => { release = resolve })
        await page.route((url) => url.pathname.endsWith('/fork'), async (route) => {
          await held
          await route.fallback()
        })
        try {
          const list = page.getByRole('navigation', { name: 'Sessions', exact: true })
          const rowButton = row.getByRole('button', { name: new RegExp(`^${rowTitle},`) })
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
          // The dialog closes and the reader stays in the list, on the row's Fork.
          await expect(dialog).toBeHidden()
          await expect(list).toBeVisible()
          await expect(fork).toBeFocused()
          await expect(rowButton).toHaveAccessibleName(/Forking…/)
          await expect(page.locator('.conversation-header')).toContainText(parentTitle)
          // A second fork of the same parent waits for the first.
          await expect(fork).toBeDisabled()
          await expect(fork).toHaveAccessibleDescription('A fork of this session is still starting.')
          await fork.click({ force: true })
          await expect(dialog).toBeHidden()

          release()
          await expect(page.locator('.fork-announcement')).toHaveText(`Forked ${rowTitle} as ${rowTitle} (fork).`)
          await expect(fork).toBeEnabled()
          // The parent keeps the outcome for when it is opened.
          await rowButton.click()
          const status = page.locator('.session-line')
          await expect(status).toContainText(`Forked as ${rowTitle} (fork).`)
          await status.getByRole('button', { name: 'Open', exact: true }).click()
          await expect(page.locator('.conversation-header')).toContainText(`${rowTitle} (fork)`)
          await expect(page.getByRole('link', { name: `Forked from ${rowTitle}`, exact: true })).toBeVisible()
        } finally {
          release()
          fixture.assertHealthy()
        }
      })
      for (const { outcome, label, message } of [
        { outcome: 'refused', label: 'Fork failed', message: 'Couldn’t fork: The parent folder is busy.' },
        { outcome: 'unclear', label: 'Check fork', message: 'Couldn’t confirm the fork. Check the session list before trying again.' },
      ] as const) {
        test(`says on the row when its fork is ${outcome}, and the strip says why once it is opened`, async ({ page, baseURL }) => {
          const { fixture, row, fork } = await openRow(page, baseURL)
          await page.route((url) => url.pathname.endsWith('/fork'), (route) => outcome === 'refused'
            ? route.fulfill({ status: 409, json: { error: 'The parent folder is busy.' } })
            : route.abort('connectionreset'))
          try {
            const rowButton = row.getByRole('button', { name: new RegExp(`^${rowTitle},`) })
            await row.getByRole('button', { name: `Session actions for ${rowTitle}`, exact: true }).click()
            await fork.click()
            await page.getByRole('dialog', { name: 'Fork session', exact: true }).getByRole('button', { name: 'Fork', exact: true }).click()
            await expect(row.locator('.session-state')).toHaveText(label)
            await expect(rowButton).toHaveAccessibleName(new RegExp(label))
            await rowButton.click()
            const status = page.locator('.session-line')
            await expect(status).toContainText(message)
            await expect(status.getByRole('button', { name: 'Try again', exact: true })).toHaveCount(outcome === 'refused' ? 1 : 0)
          } finally { fixture.assertHealthy() }
        })
      }
    } else {
      test('offers Fork with the row actions a mouse reaches, its tooltip saying why it is held', async ({ page, baseURL }) => {
        const { fixture, row, fork } = await openRow(page, baseURL)
        let release = () => {}
        const held = new Promise<void>((resolve) => { release = resolve })
        await page.route((url) => url.pathname.endsWith('/fork'), async (route) => {
          await held
          await route.fallback()
        })
        try {
          await row.locator('.session-state').hover()
          await expect(fork).toBeVisible()
          await expect(fork).toHaveAttribute('title', 'Fork into a new session')
          if (process.env.FORK_SCREENSHOT) {
            await page.screenshot({ animations: 'disabled', path: `${process.env.FORK_SCREENSHOT}-${viewport.name}-row.png` })
          }
          await fork.click()
          const dialog = page.getByRole('dialog', { name: 'Fork session', exact: true })
          await dialog.getByRole('button', { name: 'Fork', exact: true }).click()
          await expect(dialog).toBeHidden()
          await expect(fork).toBeFocused()
          // A pointer shows the reason as the tooltip; the overlay has no line for it.
          const reason = 'A fork of this session is still starting.'
          await expect(fork).toHaveAttribute('title', reason)
          await expect(fork).toHaveAccessibleDescription(reason)
          await expect(row.getByText(reason, { exact: true })).toBeHidden()
          await expect(fork.locator('svg')).toHaveCSS('opacity', '0.35')
          await page.mouse.move(0, 0)
          await page.keyboard.press('Shift+Tab')
          await page.keyboard.press('Tab')
          await expect(fork).toBeFocused()
          await expect(fork).toHaveCSS('opacity', '1')
          await expect(fork).toHaveCSS('outline-style', 'solid')
          // Drawn inside the 24px target, so the overlay's edge doesn't clip it.
          await expect(fork).toHaveCSS('outline-offset', '-2px')
          if (process.env.FORK_SCREENSHOT) {
            await page.screenshot({ animations: 'disabled', path: `${process.env.FORK_SCREENSHOT}-${viewport.name}-held.png` })
          }
          release()
          await expect(page.locator('.fork-announcement')).toHaveText(`Forked ${rowTitle} as ${rowTitle} (fork).`)
          await expect(fork).toBeEnabled()
        } finally {
          release()
          fixture.assertHealthy()
        }
      })
    }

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
          const status = page.locator('.session-line')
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
          await expect(status).toHaveText('Forking this session…')
          await expect(header.getByText('Forking…', { exact: true })).toHaveCount(0)
          if (!viewport.isMobile) {
            await expect(page.getByRole('navigation', { name: 'Sessions', exact: true })
              .getByRole('button', { name: /^Plan the knowledge workspace,/ })).toHaveAccessibleName(/Forking…/)
          }
          await actions.click()
          await expect(page.getByRole('button', { name: /^Fork session…/ })).toBeDisabled()
          await expect(page.getByRole('button', { name: /^Fork session…/ })).toHaveAccessibleDescription('A fork of this session is still starting.')
          await page.keyboard.press('Escape')

          release()
          await expect(status).toContainText('Forked as Prototype the search panel.')
          await expect(header).toContainText(parentTitle)
          await status.getByRole('button', { name: 'Open', exact: true }).click()
          await expect(status).toBeHidden()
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

    test('says when a fork is unconfirmed or refused, and Try again reopens the dialog', async ({ page, baseURL }) => {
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
        const status = page.locator('.session-line')
        const fork = async () => {
          await actions.click()
          await page.getByRole('button', { name: 'Fork session…', exact: true }).click()
          await dialog.getByRole('textbox', { name: 'Name' }).fill('Prototype the search panel')
          await dialog.getByRole('radio', { name: /^New worktree/ }).check()
          await dialog.getByRole('button', { name: 'Fork', exact: true }).click()
        }

        await fork()
        await expect(status).toHaveText('Couldn’t confirm the fork. Check the session list before trying again.')
        await expect(status.getByRole('button', { name: 'Try again' })).toHaveCount(0)
        await status.getByRole('button', { name: 'Dismiss fork status', exact: true }).click()
        await expect(status).toBeHidden()

        await fork()
        await expect(status).toContainText('Couldn’t fork: The parent folder is busy.')
        if (viewport.hasTouch) {
          expect((await status.getByRole('button', { name: 'Try again', exact: true }).boundingBox())!.height).toBeGreaterThanOrEqual(40)
        }
        await status.getByRole('button', { name: 'Try again', exact: true }).click()
        // Afresh, as Fork in the menu opens it.
        await expect(dialog.getByRole('textbox', { name: 'Name' })).toHaveValue(`${parentTitle} (fork)`)
        await expect(dialog.getByRole('radio', { name: /^Same folder/ })).toBeChecked()
        await dialog.getByRole('textbox', { name: 'Name' }).fill('Prototype the search panel')
        await dialog.getByRole('button', { name: 'Fork', exact: true }).click()
        await expect(dialog).toBeHidden()
        await expect(status).toContainText('Forked as Prototype the search panel.')
        await expect(page.locator('.conversation-header')).toContainText(parentTitle)
        expect(requests).toBe(3)
      } finally { fixture.assertHealthy() }
    })

    for (const ui of ['classic', 'v2'] as const) {
      test(`${ui}: keeps the transcript where the reader left it as the fork strip comes and goes`, async ({ page, baseURL }) => {
        const state = createWorkspaceFixtureState()
        if (ui === 'v2') state.settings.values.previewFeatures = { uiV2: true }
        const parent = state.sessions.find((session) => session.id === SELECTED_SESSION_ID)!
        const start = Date.parse(FIXTURE_NOW) - 60 * 60_000
        parent.messages = Array.from({ length: 30 }, (_, index) => ({
          id: `long-${index}`,
          role: index % 2 ? 'assistant' as const : 'user' as const,
          content: index % 2
            ? `Checked the plan. ${'Every step is on track and the checks pass. '.repeat(6)}`
            : `What changed in round ${index / 2 + 1}?`,
          createdAt: new Date(start + index * 60_000).toISOString(),
        }))
        const fixture = await setupWorkspaceFixture(page, {
          baseUrl: baseURL!, state, knowledgeMode: 'hidden', sessionForks: true, appearance: 'light',
        })
        let release = () => {}
        const held = new Promise<void>((resolve) => { release = resolve })
        await page.route((url) => url.pathname.endsWith('/fork'), async (route) => {
          await held
          await route.fallback()
        })
        const timeline = page.locator('.timeline')
        const status = page.locator('.session-line')
        const dialog = page.getByRole('dialog', { name: 'Fork session', exact: true })
        const fork = async (name: string) => {
          await page.getByRole('button', { name: 'Session actions', exact: true }).click()
          await page.getByRole('button', { name: 'Fork session…', exact: true }).click()
          await dialog.getByRole('textbox', { name: 'Name' }).fill(name)
          await dialog.getByRole('button', { name: 'Fork', exact: true }).click()
          await expect(dialog).toBeHidden()
        }
        // The line in the middle of the transcript, and where it is on screen.
        const markReading = () => timeline.evaluate((element) => {
          const box = element.getBoundingClientRect()
          const line = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)!
          ;(window as unknown as { reading: Element }).reading = line
          return Math.round(line.getBoundingClientRect().top)
        })
        const readingTop = () => page.evaluate(() =>
          Math.round((window as unknown as { reading: Element }).reading.getBoundingClientRect().top))
        try {
          await page.goto(fixture.url)
          await expect(timeline).toContainText('round 15')
          // The reader goes to the latest message, which the view then follows.
          await timeline.evaluate((element) => { element.scrollTop = element.scrollHeight })
          await expect(page.getByRole('button', { name: 'Scroll to latest' })).toBeHidden()
          await expect.poll(() => belowView(page)).toBeLessThanOrEqual(1)

          // At the latest message, the end stays in view as the strip comes and changes.
          await fork('Prototype the search panel')
          await expect(status).toHaveText('Forking this session…')
          await afterPaint(page)
          expect(await belowView(page)).toBeLessThanOrEqual(1)
          expect(await textContrast(status.locator('span').first())).toBeGreaterThanOrEqual(4.5)
          // Directly above the message box, after the transcript in reading and tab order.
          const message = page.getByRole('textbox', { name: 'Message', exact: true })
          await expect(page.locator('.composer-area .session-line')).toBeVisible()
          expect((await status.boundingBox())!.y + (await status.boundingBox())!.height)
            .toBeLessThanOrEqual((await message.boundingBox())!.y)
          expect(await status.evaluate((strip) => {
            const following = Node.DOCUMENT_POSITION_FOLLOWING
            const timeline = document.querySelector('.timeline')!
            const box = document.querySelector('textarea[aria-label="Message"]')!
            return Boolean(timeline.compareDocumentPosition(strip) & following)
              && Boolean(strip.compareDocumentPosition(box) & following)
              && document.querySelectorAll('[tabindex]:not([tabindex="0"]):not([tabindex="-1"])').length === 0
          })).toBe(true)
          release()
          await expect(status).toContainText('Forked as Prototype the search panel.')
          await afterPaint(page)
          expect(await belowView(page)).toBeLessThanOrEqual(1)
          const open = status.getByRole('button', { name: 'Open', exact: true })
          const dismiss = status.getByRole('button', { name: 'Dismiss fork status', exact: true })
          expect(await textContrast(status.locator('span').first())).toBeGreaterThanOrEqual(4.5)
          expect(await textContrast(open)).toBeGreaterThanOrEqual(4.5)
          if (viewport.hasTouch) {
            expect((await open.boundingBox())!.height).toBeGreaterThanOrEqual(40)
            const close = (await dismiss.boundingBox())!
            expect(Math.min(close.width, close.height)).toBeGreaterThanOrEqual(40)
          }

          // Scrolled up, what the reader is looking at stays put.
          await timeline.evaluate((element) => { element.scrollTop = element.scrollHeight / 3 })
          await expect(page.getByRole('button', { name: 'Scroll to latest' })).toBeVisible()
          const reading = await markReading()
          await dismiss.click()
          await expect(status).toBeHidden()
          await afterPaint(page)
          expect(Math.abs(await readingTop() - reading)).toBeLessThanOrEqual(1)
          await fork('Try a cache')
          await expect(status).toContainText('Forked as Try a cache.')
          await afterPaint(page)
          expect(Math.abs(await readingTop() - reading)).toBeLessThanOrEqual(1)

          // Back at the end, a scroll up that lands as the strip goes stays
          // where the reader took it, though its scroll event comes later.
          await timeline.evaluate((element) => { element.scrollTop = element.scrollHeight })
          await expect(page.getByRole('button', { name: 'Scroll to latest' })).toBeHidden()
          await afterPaint(page)
          const left = await dismiss.evaluate((button) => {
            const element = document.querySelector('.timeline')!
            element.scrollTop -= 600
            ;(button as HTMLButtonElement).click()
            return element.scrollTop
          })
          await expect(status).toBeHidden()
          await afterPaint(page)
          expect(Math.abs(await timeline.evaluate((element) => element.scrollTop) - left)).toBeLessThanOrEqual(1)
          await expect(page.getByRole('button', { name: 'Scroll to latest' })).toBeVisible()

        } finally {
          release()
          fixture.assertHealthy()
        }
      })

      test(`${ui}: on short screens the strip waits for the keyboard, and in v2 takes the status row’s place`, async ({ page, baseURL }) => {
        test.skip(!viewport.hasTouch, 'Phone sizes, an on-screen keyboard and short windows')
        const state = createWorkspaceFixtureState()
        if (ui === 'v2') state.settings.values.previewFeatures = { uiV2: true }
        const parent = state.sessions.find(({ id }) => id === SELECTED_SESSION_ID)!
        parent.status = 'waiting'
        parent.pendingUserInput = {
          requestId: 'fork-question', question: 'Which index should I rebuild first?',
          choices: ['Sources', 'Notes'], allowFreeform: true,
        }
        // The app's keyboard focus gap expires by the clock, so the clock has to run.
        const fixture = await setupWorkspaceFixture(page, {
          baseUrl: baseURL!, state, knowledgeMode: 'hidden', sessionForks: true, realClock: true,
        })
        const reason = 'The parent folder is busy with another checkout. '.repeat(5).trim()
        await page.route((url) => url.pathname.endsWith('/fork'), (route) =>
          route.fulfill({ status: 409, json: { error: reason } }))
        const status = page.locator('.session-line')
        const shell = page.locator('.app-shell')
        const message = page.getByRole('textbox', { name: 'Message', exact: true })
        const send = page.getByRole('button', { name: 'Send message', exact: true })
        const statusRow = page.locator('.conversation > :is(.phone-statusline, .web-statusline)')
        const timeline = page.locator('.timeline')
        const box = async (target: Locator) => {
          const { x, y, width, height } = (await target.boundingBox())!
          return [x, y, width, height].map(Math.round)
        }
        const actionsReachable = async () => {
          for (const target of [send, ...['Try again', 'Dismiss fork status']
            .map((name) => status.getByRole('button', { name, exact: true }))]) {
            await expect(target).toBeInViewport({ ratio: 1 })
            expect(await tappable(target)).toBe(true)
          }
        }
        const fork = async () => {
          await page.getByRole('button', { name: 'Session actions', exact: true }).click()
          await page.getByRole('button', { name: 'Fork session…', exact: true }).click()
          await page.getByRole('dialog', { name: 'Fork session', exact: true })
            .getByRole('button', { name: 'Fork', exact: true }).click()
          await expect(status).toContainText(reason)
          await afterPaint(page)
        }
        const dismiss = async () => {
          await status.getByRole('button', { name: 'Dismiss fork status', exact: true }).click()
          await expect(status).toHaveCount(0)
          await afterPaint(page)
        }
        // The keyboard opens as the message box takes focus and the viewport shrinks.
        const keyboard = async (width: number, height: number) => {
          await message.blur()
          await page.setViewportSize({ width, height: 844 })
          await message.focus()
          await page.setViewportSize({ width, height })
          await expect(shell).toHaveClass(/app-shell--keyboard-open/)
          await afterPaint(page)
        }
        const closeKeyboard = async (width: number) => {
          await message.blur()
          await page.setViewportSize({ width, height: 844 })
          await expect(shell).not.toHaveClass(/app-shell--keyboard-open/)
          await afterPaint(page)
        }
        try {
          await page.goto(fixture.url)
          await expect(page.locator('.user-input-card')).toBeVisible()
          await message.fill('Rebuild the sources first')

          // With the keyboard open the strip waits, leaving the message box and Send where they were.
          const keyboardSizes = [[390, 470], [320, 300]] as const
          const withoutStrip: number[][][] = []
          for (const [width, height] of keyboardSizes) {
            await keyboard(width, height)
            withoutStrip.push([await box(message), await box(send)])
          }
          await closeKeyboard(390)
          await fork()
          for (const [index, [width, height]] of keyboardSizes.entries()) {
            await keyboard(width, height)
            await expect(status).toBeHidden()
            expect([await box(message), await box(send)]).toEqual(withoutStrip[index])
            await closeKeyboard(width)
            await expect(status).toBeVisible()
            await expect(status.locator('.session-line__text')).toHaveText(`Couldn’t fork: ${reason}`)
          }

          // A narrow phone of normal height puts the actions on their own row under the text.
          await page.setViewportSize({ width: 320, height: 568 })
          await expect(shell).not.toHaveClass(/app-shell--keyboard-open/)
          await afterPaint(page)
          await actionsReachable()
          const text = (await status.locator('.session-line__text').boundingBox())!
          const actions = (await status.locator('.session-line__actions').boundingBox())!
          expect(actions.y).toBeGreaterThanOrEqual(text.y + text.height - 1)
          await dismiss()

          // A short window keeps the text to one line beside the actions; in v2 the strip takes
          // the status row's cell, so nothing else moves, and Session actions offers the tasks.
          for (const [width, height] of [[844, 390], [1200, 400]] as const) {
            await page.setViewportSize({ width, height })
            await expect(shell).not.toHaveClass(/app-shell--keyboard-open/)
            const scrollTop = () => timeline.evaluate((element) => Math.round(element.scrollTop))
            const layout = async () => [await box(timeline), await scrollTop(), await box(message), await box(send)]
            // Read mid-transcript, away from the end the timeline follows, so only the strip could move it.
            await timeline.evaluate((element) => {
              element.scrollTop = Math.floor((element.scrollHeight - element.clientHeight) / 2)
            })
            let before = await layout()
            await expect.poll(async () => {
              const previous = JSON.stringify(before)
              await page.waitForTimeout(600)
              before = await layout()
              return JSON.stringify(before) === previous
            }, { timeout: 10_000 }).toBe(true)
            const row = ui === 'v2' ? await box(statusRow) : undefined
            if (ui === 'v2') await expect(statusRow).toBeVisible()
            await fork()
            await actionsReachable()
            const strip = status.locator('.session-line__text')
            const line = await strip.evaluate((element) => parseFloat(getComputedStyle(element).lineHeight) || 18)
            const oneLine = (await strip.boundingBox())!
            expect(oneLine.height).toBeLessThanOrEqual(line * 1.5)
            await expect(strip).toContainText(reason)
            if (ui === 'v2') {
              await expect(statusRow).toBeHidden()
              const [, stripY, , stripHeight] = await box(status)
              expect(Math.abs(stripY - row![1])).toBeLessThanOrEqual(1)
              expect(Math.abs(stripHeight - row![3])).toBeLessThanOrEqual(1)
              expect(await layout()).toEqual(before)
              await page.getByRole('button', { name: 'Session actions', exact: true }).click()
              await expect(page.getByRole('button', { name: 'Background tasks', exact: true })).toBeVisible()
              await page.getByRole('button', { name: 'Session actions', exact: true }).click()
            }
            await dismiss()
            if (ui === 'v2') {
              await expect(statusRow).toBeVisible()
              expect(await layout()).toEqual(before)
            }
          }
        } finally { fixture.assertHealthy() }
      })

      test(`${ui}: without the tasks count, a short window's strip still stays within the status row`, async ({ page, baseURL }) => {
        test.skip(ui !== 'v2' || !viewport.hasTouch, 'The v2 status row on a touch screen')
        const state = createWorkspaceFixtureState()
        state.settings.values.previewFeatures = { uiV2: true }
        state.settings.values.statusline = { enabled: true, backgroundTasks: false }
        const fixture = await setupWorkspaceFixture(page, {
          baseUrl: baseURL!, state, knowledgeMode: 'hidden', sessionForks: true,
        })
        await page.route((url) => url.pathname.endsWith('/fork'), (route) =>
          route.fulfill({ status: 409, json: { error: 'The parent folder is busy.' } }))
        const status = page.locator('.session-line')
        const statusRow = page.locator('.conversation > .phone-statusline')
        const timeline = page.locator('.timeline')
        const layout = async () => [
          await timeline.evaluate((element) => Math.round(element.scrollTop)),
          ...await Promise.all([timeline, page.getByRole('textbox', { name: 'Message', exact: true })].map(async (target) => {
            const { y, height } = (await target.boundingBox())!
            return [Math.round(y), Math.round(height)]
          })),
        ]
        try {
          await page.setViewportSize({ width: 844, height: 390 })
          await page.goto(fixture.url)
          await expect(statusRow).toBeVisible()
          await expect(statusRow.locator('.web-statusline__tasks')).toHaveCount(0)
          const row = (await statusRow.boundingBox())!
          const before = await layout()
          await page.getByRole('button', { name: 'Session actions', exact: true }).click()
          await page.getByRole('button', { name: 'Fork session…', exact: true }).click()
          await page.getByRole('dialog', { name: 'Fork session', exact: true })
            .getByRole('button', { name: 'Fork', exact: true }).click()
          await expect(status).toContainText('The parent folder is busy.')
          await afterPaint(page)
          const strip = (await status.boundingBox())!
          expect(Math.round(strip.y)).toBeGreaterThanOrEqual(Math.round(row.y))
          expect(Math.round(strip.y + strip.height)).toBeLessThanOrEqual(Math.round(row.y + row.height))
          for (const name of ['Try again', 'Dismiss fork status']) {
            const button = status.getByRole('button', { name, exact: true })
            expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(40)
            expect(await tappable(button)).toBe(true)
          }
          expect(await layout()).toEqual(before)
          await status.getByRole('button', { name: 'Dismiss fork status', exact: true }).click()
          await expect(status).toHaveCount(0)
          await afterPaint(page)
          expect(await layout()).toEqual(before)

          // With the keyboard up the strip is hidden, so the row keeps only its own height.
          const message = page.getByRole('textbox', { name: 'Message', exact: true })
          await page.setViewportSize({ width: 844, height: 844 })
          await message.focus()
          await page.setViewportSize({ width: 844, height: 390 })
          await expect(page.locator('.app-shell')).toHaveClass(/app-shell--keyboard-open/)
          await afterPaint(page)
          expect(Math.round((await statusRow.boundingBox())!.height)).toBeLessThan(Math.round(row.height))
        } finally { fixture.assertHealthy() }
      })

      // #1052: a held queue's line sits outside the context's scroll, so
      // neither a fork strip nor the queue can push it out of sight; in a
      // short v2 window it takes the status row's room. Copilot's own wait
      // (#1127) says so in the same place, and leaves the row.
      for (const kind of ['answers', 'wait'] as const) for (const [width, height] of [[844, 390], [320, 568]] as const) {
        test(`${ui}: at ${width}x${height} a ${kind === 'answers' ? 'held queue keeps both answers' : 'background-command wait keeps Send'} in reach, also beside a failed fork`, async ({ page, baseURL }) => {
          test.skip(!viewport.hasTouch, 'The phone layouts the hold line was measured in')
          const state = createWorkspaceFixtureState()
          if (ui === 'v2') state.settings.values.previewFeatures = { uiV2: true }
          const held = state.sessions.find(({ id }) => id === SELECTED_SESSION_ID)!
          // The longest quote: an unbroken URL, cut at 30 graphemes.
          const content = 'https://synthetic.example.invalid/a/long/unbroken/path'
          Object.assign(held, kind === 'answers' ? {
            status: 'idle',
            activity: undefined,
            failedPrompt: { content, failedAt: 'synthetic-hold', uncertain: true },
            queuedPrompts: [
              { id: 'synthetic-q1', content: 'Synthetic queued message one', createdAt: FIXTURE_NOW },
              { id: 'synthetic-q2', content: 'Synthetic queued message two', createdAt: FIXTURE_NOW },
            ],
            queuedCount: 2,
          } : {
            status: 'idle',
            activity: undefined,
            deliveryHeldBy: 'background-commands',
          })
          const fixture = await setupWorkspaceFixture(page, {
            baseUrl: baseURL!, state, knowledgeMode: 'hidden', sessionForks: true, skipFailedPrompt: true,
          })
          await page.route((url) => url.pathname.endsWith('/fork'), (route) =>
            route.fulfill({ status: 409, json: { error: 'The parent folder is busy with another checkout.' } }))
          const line = page.getByRole('group', { name: kind === 'answers' ? 'Queue on hold' : 'Message held' })
          const statusRow = page.locator('.conversation > :is(.phone-statusline, .web-statusline)')
          // Every corner of each, not just its centre, reaches it rather than
          // something drawn over it: the point nearest each corner that lies
          // inside the rounded shape, since hit testing follows the radius.
          const fully = (target: Locator) => target.evaluate((element) => {
            const { left, right, top, bottom } = element.getBoundingClientRect()
            const inset = parseFloat(getComputedStyle(element).borderTopLeftRadius) * (1 - Math.SQRT1_2) + 2
            return [[left + inset, top + inset], [right - inset, top + inset], [left + inset, bottom - inset], [right - inset, bottom - inset]]
              .every(([x, y]) => { const hit = document.elementFromPoint(x, y); return Boolean(hit && element.contains(hit)) })
          })
          const inReach = async (answers: readonly string[] = kind === 'answers' ? ['Send again', 'Skip it'] : []) => {
            await afterPaint(page)
            expect(await fully(line)).toBe(true)
            for (const name of answers) {
              const button = line.getByRole('button', { name, exact: true })
              expect(await fully(button), name).toBe(true)
              expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(40)
            }
            expect(await tappable(page.getByRole('button', { name: 'Send message', exact: true }).first())).toBe(true)
            // The message box's bottom row, with the restored copy above it.
            expect(await fully(page.getByLabel('Message', { exact: true }))).toBe(true)
            // The quote wraps inside the line; it never widens it.
            expect(await line.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true)
          }
          try {
            await page.setViewportSize({ width, height })
            await page.goto(fixture.url)
            await expect(line).toBeVisible()
            if (kind === 'answers') {
              // The restored copy is in the box, so the line points there and
              // offers only Skip it; it says what the red warning would have.
              const message = page.getByLabel('Message', { exact: true })
              await expect(message).toHaveValue(content)
              await expect(page.getByText(/may still be in the terminal/)).toHaveCount(0)
              await expect(line).toContainText('2 messages are waiting behind the one in the message box, which may not have arrived. Sending it again may deliver it twice: send it from the message box, or skip it.')
              await expect(line.locator('bdi')).toHaveCount(0)
              await expect(line.getByRole('button')).toHaveText(['Skip it'])
              await inReach(['Skip it'])
              // Emptied, the box no longer holds it: the quote and both answers.
              await message.fill('')
              await expect(line.locator('bdi')).toHaveText('https://synthetic.example.inva…')
            } else {
              await expect(line).toHaveText('Copilot is holding the last message sent from the queue until its background commands end.')
            }
            await inReach()
            // Only a line with answers takes the short v2 window's status row.
            if (await statusRow.count()) {
              if (ui === 'v2' && height <= 420 && kind === 'answers') await expect(statusRow).toBeHidden()
              else await expect(statusRow).toBeVisible()
            }
            await page.getByRole('button', { name: 'Session actions', exact: true }).click()
            await page.getByRole('button', { name: 'Fork session…', exact: true }).click()
            await page.getByRole('dialog', { name: 'Fork session', exact: true })
              .getByRole('button', { name: 'Fork', exact: true }).click()
            await expect(page.locator('.session-line')).toContainText('busy with another checkout')
            await inReach()
          } finally { fixture.assertHealthy() }
        })
      }

      // #1052: Skip it stays at the line's right edge when Send again goes,
      // wrapped under the text on a phone or beside it on a desktop.
      for (const [width, height] of [[320, 568], [1280, 800]] as const) {
        test(`${ui}: at ${width}x${height} a held queue's Skip it keeps its place when Send again goes`, async ({ page, baseURL }) => {
          test.skip(viewport.hasTouch !== (width === 320), 'One phone and one desktop width')
          const state = createWorkspaceFixtureState()
          if (ui === 'v2') state.settings.values.previewFeatures = { uiV2: true }
          const held = state.sessions.find(({ id }) => id === SELECTED_SESSION_ID)!
          const content = 'Synthetic held message'
          Object.assign(held, {
            status: 'idle',
            activity: undefined,
            failedPrompt: { content, failedAt: 'synthetic-hold', uncertain: true },
            queuedPrompts: [{ id: 'synthetic-q1', content: 'Synthetic queued message one', createdAt: FIXTURE_NOW }],
            queuedCount: 1,
          })
          const fixture = await setupWorkspaceFixture(page, {
            baseUrl: baseURL!, state, knowledgeMode: 'hidden', sessionForks: true, skipFailedPrompt: true,
          })
          const line = page.getByRole('group', { name: 'Queue on hold' })
          const skip = line.getByRole('button', { name: 'Skip it', exact: true })
          const edges = async () => {
            await afterPaint(page)
            const [own, outer] = await Promise.all([skip.boundingBox(), line.boundingBox()])
            return { skip: Math.round(own!.x + own!.width), line: Math.round(outer!.x + outer!.width) }
          }
          try {
            await page.setViewportSize({ width, height })
            await page.goto(fixture.url)
            const message = page.getByLabel('Message', { exact: true })
            // The box holds the copy: Skip it alone.
            await expect(message).toHaveValue(content)
            await expect(line.getByRole('button')).toHaveText(['Skip it'])
            const alone = await edges()
            // Emptied: Send again comes back beside it.
            await message.fill('')
            await expect(line.getByRole('button')).toHaveText(['Send again', 'Skip it'])
            const both = await edges()
            expect(Math.abs(both.skip - alone.skip)).toBeLessThanOrEqual(1)
            expect(alone.line - alone.skip).toBeLessThan(24)
          } finally { fixture.assertHealthy() }
        })
      }

      // The open keyboard hides either line; what a held queue's line stood
      // for, the box's note then says instead, and the page's red warning
      // stays away; both go when it closes.
      for (const kind of ['answers', 'wait'] as const) {
        test(`${ui}: with the keyboard open the ${kind === 'answers' ? 'held queue' : 'background-command wait'} line waits, leaving its warning to the box's note`, async ({ page, baseURL }) => {
          test.skip(!viewport.hasTouch, 'Phone sizes and an on-screen keyboard')
          const state = createWorkspaceFixtureState()
          if (ui === 'v2') state.settings.values.previewFeatures = { uiV2: true }
          const held = state.sessions.find(({ id }) => id === SELECTED_SESSION_ID)!
          const content = 'Ship the synthetic report'
          Object.assign(held, kind === 'answers' ? {
            status: 'idle',
            activity: undefined,
            failedPrompt: { content, failedAt: 'synthetic-hold', uncertain: true },
            queuedPrompts: [
              { id: 'synthetic-q1', content: 'Synthetic queued message one', createdAt: FIXTURE_NOW },
            ],
            queuedCount: 1,
          } : {
            status: 'idle',
            activity: undefined,
            deliveryHeldBy: 'background-commands',
          })
          // The app's keyboard focus gap expires by the clock, so the clock has to run.
          const fixture = await setupWorkspaceFixture(page, {
            baseUrl: baseURL!, state, knowledgeMode: 'hidden', sessionForks: true, skipFailedPrompt: true, realClock: true,
          })
          const shell = page.locator('.app-shell')
          const message = page.getByRole('textbox', { name: 'Message', exact: true })
          const lines = page.locator('.queue-hold')
          const line = page.getByRole('group', { name: kind === 'answers' ? 'Queue on hold' : 'Message held' })
          const warning = page.getByText(/may still be in the terminal/)
          const note = page.getByText(/Delivery could not be confirmed/)
          try {
            await page.setViewportSize({ width: 390, height: 844 })
            await page.goto(fixture.url)
            await expect(line).toBeVisible()
            if (kind === 'answers') await expect(message).toHaveValue(content)
            await expect(warning).toHaveCount(0)
            await expect(note).toHaveCount(0)
            for (const [width, height] of [[390, 470], [320, 300]] as const) {
              await message.blur()
              await page.setViewportSize({ width, height: 844 })
              await message.focus()
              await page.setViewportSize({ width, height })
              await expect(shell).toHaveClass(/app-shell--keyboard-open/)
              await afterPaint(page)
              for (const each of await lines.all()) await expect(each).toBeHidden()
              await expect(warning).toHaveCount(0)
              if (kind === 'answers') await expect(note).toBeVisible()
              else await expect(note).toHaveCount(0)
              // A red banner above the box pushes v2's Send below a 320x300
              // keyboard window; main does the same without a hold, so only
              // the line is held to it here.
              if (!(ui === 'v2' && width === 320 && kind === 'answers')) {
                await expect(page.getByRole('button', { name: 'Send message', exact: true }).first()).toBeInViewport()
              }
              await message.blur()
              await page.setViewportSize({ width, height: 844 })
              await expect(shell).not.toHaveClass(/app-shell--keyboard-open/)
              await afterPaint(page)
              await expect(line).toBeVisible()
              await expect(warning).toHaveCount(0)
              await expect(note).toHaveCount(0)
            }
          } finally { fixture.assertHealthy() }
        })
      }

      test(`${ui}: in a short window beside a docked panel, the strip fills the taller status row`, async ({ page, baseURL }) => {
        test.skip(ui !== 'v2' || viewport.hasTouch, 'The v2 desktop status row beside a docked panel')
        const state = createWorkspaceFixtureState()
        state.settings.values.previewFeatures = { uiV2: true }
        const fixture = await setupWorkspaceFixture(page, {
          baseUrl: baseURL!, state, knowledgeMode: 'docked', sessionForks: true,
        })
        await page.route((url) => url.pathname.endsWith('/fork'), (route) =>
          route.fulfill({ status: 409, json: { error: 'The parent folder is busy.' } }))
        const status = page.locator('.session-line')
        const statusRow = page.locator('.conversation > .web-statusline')
        const fillsRow = async () => {
          await afterPaint(page)
          const row = (await page.locator('.conversation > :is(.phone-statusline, .web-statusline)').boundingBox())!
          const strip = (await status.boundingBox())!
          expect(Math.abs(strip.y - row.y)).toBeLessThanOrEqual(1)
          expect(Math.abs(strip.height - row.height)).toBeLessThanOrEqual(1)
        }
        try {
          await page.setViewportSize({ width: 1200, height: 400 })
          await page.goto(fixture.url)
          await expect(statusRow.locator('.web-statusline__tasks')).toBeVisible()
          const row = (await statusRow.boundingBox())!
          await page.getByRole('button', { name: 'Session actions', exact: true }).click()
          await page.getByRole('button', { name: 'Fork session…', exact: true }).click()
          await page.getByRole('dialog', { name: 'Fork session', exact: true })
            .getByRole('button', { name: 'Fork', exact: true }).click()
          await expect(status).toContainText('The parent folder is busy.')
          await afterPaint(page)
          const strip = (await status.boundingBox())!
          expect(Math.abs(strip.y - row.y)).toBeLessThanOrEqual(1)
          expect(Math.abs(strip.height - row.height)).toBeLessThanOrEqual(1)

          // Crossing 960 px swaps the row for the phone one and back; the strip follows each.
          // There the docked panel takes the screen, so it is closed to show the session.
          await page.setViewportSize({ width: 900, height: 400 })
          await expect(page.locator('.conversation')).toBeHidden()
          await page.keyboard.press('Escape')
          await expect(page.locator('.conversation')).toBeVisible()
          await expect(page.locator('.conversation > .phone-statusline')).toHaveCount(1)
          await fillsRow()
          await page.setViewportSize({ width: 1200, height: 400 })
          await expect(statusRow).toHaveCount(1)
          await fillsRow()
        } finally { fixture.assertHealthy() }
      })

      test(`${ui}: when the window becomes short with a strip showing, focus leaves the status row it hides`, async ({ page, baseURL }) => {
        test.skip(ui !== 'v2' || viewport.hasTouch, 'The v2 desktop status row and its Tasks button')
        const state = createWorkspaceFixtureState()
        state.settings.values.previewFeatures = { uiV2: true }
        const fixture = await setupWorkspaceFixture(page, {
          baseUrl: baseURL!, state, knowledgeMode: 'hidden', sessionForks: true,
        })
        await page.route((url) => url.pathname.endsWith('/fork'), (route) =>
          route.fulfill({ status: 409, json: { error: 'The parent folder is busy.' } }))
        const status = page.locator('.session-line')
        const statusRow = page.locator('.conversation > .web-statusline')
        const tasks = statusRow.locator('.web-statusline__tasks')
        try {
          await page.setViewportSize({ width: 1200, height: 700 })
          await page.goto(fixture.url)
          await page.getByRole('button', { name: 'Session actions', exact: true }).click()
          await page.getByRole('button', { name: 'Fork session…', exact: true }).click()
          await page.getByRole('dialog', { name: 'Fork session', exact: true })
            .getByRole('button', { name: 'Fork', exact: true }).click()
          await expect(status).toContainText('The parent folder is busy.')
          await expect(statusRow).toBeVisible()
          await tasks.focus()
          await expect(tasks).toBeFocused()

          await page.setViewportSize({ width: 1200, height: 400 })
          await expect(statusRow).toBeHidden()
          const sessionActions = page.getByRole('button', { name: 'Session actions', exact: true })
          await expect(sessionActions).toBeFocused()

          // Background tasks opened from that button, and closed once the row is hidden.
          await page.setViewportSize({ width: 1200, height: 700 })
          await expect(statusRow).toBeVisible()
          await tasks.click()
          const dialog = page.getByRole('dialog', { name: /^Background tasks/ })
          await expect(dialog).toBeVisible()
          await page.setViewportSize({ width: 1200, height: 400 })
          await expect(statusRow).toBeHidden()
          await page.keyboard.press('Escape')
          await expect(dialog).toBeHidden()
          await expect(sessionActions).toBeFocused()
        } finally { fixture.assertHealthy() }
      })

      test(`${ui}: a held queue's line that hides the status row moves focus off its Tasks button`, async ({ page, baseURL }) => {
        test.skip(ui !== 'v2' || viewport.hasTouch, 'The v2 desktop status row and its Tasks button')
        const state = createWorkspaceFixtureState()
        state.settings.values.previewFeatures = { uiV2: true }
        const session = state.sessions.find(({ id }) => id === SELECTED_SESSION_ID)!
        const fixture = await setupWorkspaceFixture(page, {
          baseUrl: baseURL!, state, knowledgeMode: 'hidden', sessionForks: true,
        })
        let revision = (session.revision ?? 1) + 100
        const hold = (held: boolean) => fixture.emit({ type: 'session.upserted', session: {
          ...structuredClone(session), status: 'idle', activity: undefined, revision: ++revision,
          ...(held ? {
            failedPrompt: { content: 'Synthetic held message', failedAt: `synthetic-hold-${revision}`, uncertain: true },
            queuedPrompts: [{ id: 'synthetic-q1', content: 'Synthetic queued message', createdAt: FIXTURE_NOW }],
            queuedCount: 1,
          } : {}),
        } })
        const statusRow = page.locator('.conversation > .web-statusline')
        const tasks = statusRow.locator('.web-statusline__tasks')
        const line = page.getByRole('group', { name: 'Queue on hold' })
        const sessionActions = page.getByRole('button', { name: 'Session actions', exact: true })
        try {
          // The line appears in a short window.
          await page.setViewportSize({ width: 1200, height: 400 })
          await page.goto(fixture.url)
          await expect(statusRow).toBeVisible()
          await tasks.focus()
          await expect(tasks).toBeFocused()
          hold(true)
          await expect(line).toBeVisible()
          await expect(statusRow).toBeHidden()
          await expect(sessionActions).toBeFocused()

          // The window becomes short while the line shows.
          await page.setViewportSize({ width: 1200, height: 700 })
          await expect(statusRow).toBeVisible()
          await tasks.focus()
          await expect(tasks).toBeFocused()
          await page.setViewportSize({ width: 1200, height: 400 })
          await expect(statusRow).toBeHidden()
          await expect(sessionActions).toBeFocused()
        } finally { fixture.assertHealthy() }
      })

      test(`${ui}: Copilot's own wait leaves the status row and its Tasks button's focus alone`, async ({ page, baseURL }) => {
        test.skip(ui !== 'v2' || viewport.hasTouch, 'The v2 desktop status row and its Tasks button')
        const state = createWorkspaceFixtureState()
        state.settings.values.previewFeatures = { uiV2: true }
        const session = state.sessions.find(({ id }) => id === SELECTED_SESSION_ID)!
        const fixture = await setupWorkspaceFixture(page, {
          baseUrl: baseURL!, state, knowledgeMode: 'hidden', sessionForks: true,
        })
        let revision = (session.revision ?? 1) + 100
        const wait = (held: boolean) => fixture.emit({ type: 'session.upserted', session: {
          ...structuredClone(session), status: 'idle', activity: undefined, revision: ++revision,
          ...(held ? { deliveryHeldBy: 'background-commands' } : {}),
        } })
        const statusRow = page.locator('.conversation > .web-statusline')
        const tasks = statusRow.locator('.web-statusline__tasks')
        const line = page.getByRole('group', { name: 'Message held' })
        try {
          await page.setViewportSize({ width: 1200, height: 400 })
          await page.goto(fixture.url)
          await expect(statusRow).toBeVisible()
          await tasks.focus()
          wait(true)
          await expect(line).toBeVisible()
          await expect(statusRow).toBeVisible()
          await expect(tasks).toBeFocused()
          await page.setViewportSize({ width: 1200, height: 700 })
          await page.setViewportSize({ width: 1200, height: 400 })
          await expect(tasks).toBeFocused()
          wait(false)
          await expect(line).toBeHidden()
          await expect(tasks).toBeFocused()
        } finally { fixture.assertHealthy() }
      })

      test(`${ui}: in a short phone window, the strip fills each session’s own status row`, async ({ page, baseURL }) => {
        test.skip(ui !== 'v2' || !viewport.isMobile, 'The v2 phone status row, replaced per session')
        const state = createWorkspaceFixtureState()
        state.settings.values.previewFeatures = { uiV2: true }
        const fixture = await setupWorkspaceFixture(page, {
          baseUrl: baseURL!, state, knowledgeMode: 'hidden', sessionForks: true,
        })
        await page.route((url) => url.pathname.endsWith('/fork'), (route) =>
          route.fulfill({ status: 409, json: { error: 'The parent folder is busy.' } }))
        const status = page.locator('.session-line')
        const statusRow = page.locator('.conversation > .phone-statusline')
        const fillsRow = async () => {
          await expect(status).toContainText('The parent folder is busy.')
          await afterPaint(page)
          const row = (await statusRow.boundingBox())!
          const strip = (await status.boundingBox())!
          expect(Math.abs(strip.y - row.y)).toBeLessThanOrEqual(1)
          expect(Math.abs(strip.height - row.height)).toBeLessThanOrEqual(1)
        }
        const forkHere = async () => {
          await page.getByRole('button', { name: 'Session actions', exact: true }).click()
          await page.getByRole('button', { name: 'Fork session…', exact: true }).click()
          await page.getByRole('dialog', { name: 'Fork session', exact: true })
            .getByRole('button', { name: 'Fork', exact: true }).click()
          await fillsRow()
        }
        const open = async (title: string) => {
          await page.getByRole('navigation', { name: 'Phone navigation' })
            .getByRole('button', { name: 'Sessions', exact: true }).click()
          await page.getByRole('navigation', { name: 'Sessions', exact: true })
            .getByRole('button', { name: new RegExp(`^${title},`) }).click()
          await expect(statusRow).toHaveCount(1)
        }
        try {
          await page.setViewportSize({ width: 844, height: 390 })
          await page.goto(fixture.url)
          await expect(statusRow).toHaveCount(1)
          await forkHere()
          await open('Draft the weekly summary')
          await forkHere()
          // Each session gets its own row element; a taller one must still be filled exactly.
          await page.addStyleTag({ content: '.conversation > .phone-statusline { min-block-size: 76px !important }' })
          await fillsRow()
          await open('Plan the knowledge workspace')
          await fillsRow()
        } finally { fixture.assertHealthy() }
      })

      // #1190: on its side a stopped session's retained queue waits for
      // Reopen, so the line isn't squeezed into the context's scroller.
      for (const statusline of [true, false]) {
        test(`${ui}: on its side${statusline ? '' : ' without the status row'}, a stopped session with a retained queue keeps Reopen in sight`, async ({ page, baseURL }) => {
          test.skip(ui !== 'v2' || !viewport.isMobile, 'The v2 phone on its side')
          const state = createWorkspaceFixtureState()
          state.settings.values.previewFeatures = { uiV2: true }
          if (!statusline) state.settings.values.statusline = { enabled: false }
          Object.assign(state.sessions.find(({ id }) => id === SELECTED_SESSION_ID)!, {
            status: 'idle',
            activity: undefined,
            interruption: { detectedAt: FIXTURE_NOW, previousStatus: 'idle' },
            queuedPrompts: [
              { id: 'synthetic-q1', content: 'Synthetic queued message one', createdAt: FIXTURE_NOW },
              { id: 'synthetic-q2', content: 'Synthetic queued message two', createdAt: FIXTURE_NOW },
            ],
            queuedCount: 2,
          })
          const fixture = await setupWorkspaceFixture(page, {
            baseUrl: baseURL!, state, knowledgeMode: 'hidden',
          })
          const reopen = page.getByRole('button', { name: 'Reopen session', exact: true })
          const retained = page.getByRole('region', { name: 'Retained prompts' })
          try {
            await page.setViewportSize({ width: 844, height: 390 })
            await page.goto(fixture.url)
            await expect(reopen).toBeVisible()
            await expect(retained).toBeHidden()
            await afterPaint(page)
            const box = (await reopen.boundingBox())!
            expect(box.height).toBeGreaterThanOrEqual(44)
            expect(box.y).toBeGreaterThanOrEqual(0)
            expect(box.y + box.height).toBeLessThanOrEqual(390)
            const context = (await page.locator('.composer-context').boundingBox())!
            if (await reopen.evaluate((button) => Boolean(button.closest('.composer-context')) &&
                getComputedStyle(button.closest('.session-line')!).position !== 'absolute')) {
              expect(box.y).toBeGreaterThanOrEqual(context.y - 0.5)
              expect(box.y + box.height).toBeLessThanOrEqual(context.y + context.height + 0.5)
            }
            expect(await tappable(reopen)).toBe(true)

            // Taller, the retained queue shows again beside the line.
            await page.setViewportSize({ width: 844, height: 700 })
            await expect(retained).toBeVisible()
          } finally { fixture.assertHealthy() }
        })
      }

      // #1190: on its side with two notices, the bar leaves room for the
      // open session's line as well as the message box and Send.
      for (const line of ['expired', 'stopped'] as const) {
        test(`${ui}: on its side with two notices, ${line === 'expired' ? 'an expired request' : 'a stopped session without the status row'} keeps ${line === 'expired' ? 'Send' : 'Reopen and Send'} in sight`, async ({ page, baseURL }) => {
          test.skip(ui !== 'v2' || !viewport.isMobile, 'The v2 phone on its side')
          const state = createWorkspaceFixtureState()
          state.settings.values.previewFeatures = { uiV2: true }
          const selected = state.sessions.find(({ id }) => id === SELECTED_SESSION_ID)!
          if (line === 'expired') {
            const permission = state.sessions.find(({ pendingPermission }) => pendingPermission)!.pendingPermission!
            Object.assign(selected, { pendingPermission: { ...permission, stale: true } })
          } else {
            state.settings.values.statusline = { enabled: false }
            Object.assign(selected, {
              status: 'idle',
              activity: undefined,
              interruption: { detectedAt: FIXTURE_NOW, previousStatus: 'idle' },
            })
          }
          const fixture = await setupWorkspaceFixture(page, {
            baseUrl: baseURL!, state, knowledgeMode: 'hidden',
          })
          const send = page.getByRole('button', { name: 'Send message', exact: true })
          const reopen = page.getByRole('button', { name: 'Reopen session', exact: true })
          const reason = line === 'expired'
            ? 'The hub could not hand the message to the session.'
            : 'The hub could not reopen the session.'
          try {
            await page.setViewportSize({ width: 844, height: 390 })
            await page.goto(fixture.url)
            await expect(line === 'expired'
              ? page.locator('.session-line').filter({ hasText: 'Previous request expired' })
              : page.locator('.session-line--stopped')).toBeVisible()
            await page.evaluate((event) => window.dispatchEvent(new CustomEvent(event, { detail: {} })), PWA_UPDATE_EVENT)
            // The stopped session's box waits for Reopen, so there the error
            // is a refused Reopen, and Reopen stays in reach to try again.
            await page.route((url) => url.pathname.endsWith(line === 'expired' ? '/messages' : '/open'), async (route) => {
              if (route.request().method() !== 'POST') return route.fallback()
              await route.fulfill({ status: 500, json: { error: reason, uncertainDelivery: false } })
            })
            if (line === 'expired') {
              await page.getByRole('textbox', { name: 'Message', exact: true }).fill('A synthetic message the hub refuses.')
              await send.click()
            } else await reopen.click()
            await expect(page.locator('.bottom-notices').getByRole('alert').filter({ hasText: reason })).toHaveCount(1)
            await expect(page.locator('.bottom-notices > .update-toast')).toHaveCount(2)
            await afterPaint(page)
            const barTop = await page.locator('.bottom-notices').evaluate((element) => element.getBoundingClientRect().top)
            for (const [control, name] of (line === 'stopped' ? [[send, 'Send'], [reopen, 'Reopen']] : [[send, 'Send']]) as [Locator, string][]) {
              const box = (await control.boundingBox())!
              expect(box.y, `${name} below the top`).toBeGreaterThanOrEqual(0)
              expect(box.y + box.height, `${name} above the bar`).toBeLessThanOrEqual(barTop + 0.5)
              expect(await tappable(control), `${name} tappable`).toBe(true)
            }
          } finally { fixture.assertHealthy() }
        })
      }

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
          await expect(page.locator('.session-line')).toContainText(`Forked as ${parentTitle} (fork).`)
        } finally { fixture.assertHealthy() }
      })
    }
  })
}
