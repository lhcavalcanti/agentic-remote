import { expect, test, type Locator, type Page } from '@playwright/test'
import { createWorkspaceFixtureState, FIXTURE_NOW, SELECTED_SESSION_ID, setupWorkspaceFixture } from './workspace-fixtures'
import { uiContextOptions } from './ui-scenes'

test.use(uiContextOptions)

const parentTitle = 'Plan the knowledge workspace'

/** WCAG contrast of an element's text against everything painted behind it. */
async function textContrast(element: Locator) {
  return element.evaluate((node) => {
    const canvas = document.createElement('canvas')
    canvas.width = 1
    canvas.height = 1
    const context = canvas.getContext('2d', { willReadFrequently: true })
    if (!context) throw new Error('No canvas context')
    const luminance = () => {
      const [r, g, b] = Array.from(context.getImageData(0, 0, 1, 1).data.slice(0, 3)).map((value) => {
        const channel = value / 255
        return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
      })
      return 0.2126 * r + 0.7152 * g + 0.0722 * b
    }
    const layers: Element[] = []
    for (let layer: Element | null = node; layer; layer = layer.parentElement) layers.unshift(layer)
    for (const layer of layers) {
      context.fillStyle = getComputedStyle(layer).backgroundColor
      context.fillRect(0, 0, 1, 1)
    }
    const behind = luminance()
    context.fillStyle = getComputedStyle(node).color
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

    for (const ui of ['classic', 'v2'] as const) {
      const setup = async (page: Page, baseURL: string, appearance?: 'light') => {
        const state = createWorkspaceFixtureState()
        if (ui === 'v2') state.settings.values.previewFeatures = { uiV2: true }
        state.models[0] = {
          ...state.models[0], contextTiers: ['default', 'long_context'],
          contextTokenLimits: { default: 128_000, long_context: 1_000_000 },
        }
        state.models.push({ ...state.models[0], id: 'alternate-model', name: 'Alternate model', contextTiers: ['default'] })
        const parent = state.sessions.find(({ id }) => id === SELECTED_SESSION_ID)!
        parent.runtime = { ...parent.runtime, contextTier: 'long_context', contextTokenLimit: 1_000_000 }
        const fixture = await setupWorkspaceFixture(page, { baseUrl: baseURL, state, knowledgeMode: 'hidden', sessionForks: true, appearance })
        let release = () => {}
        const held = new Promise<void>((resolve) => { release = resolve })
        const answers: ('hold' | 'refuse')[] = []
        await page.route((url) => url.pathname.endsWith('/fork'), async (route) => {
          const answer = answers.shift()
          if (answer === 'refuse') return route.fulfill({ status: 409, json: { error: 'The parent folder is busy. Try again.' } })
          if (answer === 'hold') await held
          return route.fallback()
        })
        await page.goto(fixture.url)
        if (ui === 'v2') await expect(page.locator('.app-shell')).toHaveAttribute('data-ui', 'v2')
        else await expect(page.locator('.app-shell')).not.toHaveAttribute('data-ui', 'v2')
        const list = page.getByRole('navigation', { name: 'Sessions', exact: true })
        const showList = async () => {
          if (!viewport.isMobile) return
          if (ui === 'v2') await page.getByRole('navigation', { name: 'Phone navigation' }).getByRole('button', { name: 'Sessions', exact: true }).click()
          else await page.getByRole('button', { name: 'Open sessions', exact: true }).click()
          await expect(list).toBeVisible()
        }
        return { fixture, list, showList, answers, release }
      }

      const openForkDialog = async (page: Page) => {
        await page.getByRole('button', { name: 'Session actions', exact: true }).click()
        await page.getByRole('button', { name: 'Fork session…', exact: true }).click()
        return page.getByRole('dialog', { name: 'Fork session', exact: true })
      }

      test(`${ui}: forks in the background, under the parent, with the parent’s context size`, async ({ page, baseURL }) => {
        const { fixture, list, showList, answers, release } = await setup(page, baseURL!)
        try {
          const actions = page.getByRole('button', { name: 'Session actions', exact: true })
          let dialog = await openForkDialog(page)
          const name = dialog.getByRole('textbox', { name: 'Name' })
          const size = dialog.getByRole('combobox', { name: 'Context size' })
          await expect(name).toHaveValue(`${parentTitle} (fork)`)
          await expect(dialog.getByRole('radio', { name: /^Same folder/ })).toBeChecked()
          await expect(dialog.getByRole('combobox', { name: 'Model' })).toHaveValue('fixture-model')
          await expect(dialog.getByRole('combobox', { name: 'Effort' })).toHaveValue('medium')
          await expect(size).toHaveValue('long_context')
          await expect(size.getByRole('option')).toHaveText(['128k tokens', '1.0m tokens'])
          await dialog.getByRole('combobox', { name: 'Model' }).selectOption('alternate-model')
          await expect(size).toHaveValue('default')
          await expect(size.getByRole('option')).toHaveText(['128k tokens'])
          await expect(dialog).toContainText('Tools require approval')

          await page.keyboard.press('Escape')
          await expect(dialog).toBeHidden()
          await expect(actions).toBeFocused()

          dialog = await openForkDialog(page)
          await name.fill('Prototype the search panel')
          await dialog.getByRole('radio', { name: /^New worktree/ }).check()
          answers.push('hold')
          const request = page.waitForRequest((sent) => sent.method() === 'POST' && new URL(sent.url()).pathname.endsWith('/fork'))
          await dialog.getByRole('button', { name: 'Fork', exact: true }).click()
          await expect(dialog).toBeHidden()
          await expect(actions).toBeFocused()
          const body = (await request).postDataJSON()
          // The parent's size, kept, is the computer's to carry over.
          expect(body).toEqual({
            title: 'Prototype the search panel', workspace: 'worktree',
            launchId: expect.stringMatching(/^[A-Za-z0-9]/),
          })
          await expect(page.locator('.conversation-header')).toContainText(parentTitle)

          await showList()
          const forks = list.getByRole('group', { name: `Forks of ${parentTitle}`, exact: true })
          const starting = forks.getByRole('status', { name: `Forking ${parentTitle} as Prototype the search panel on Studio`, exact: true })
          await expect(starting).toContainText('Prototype the search panel')
          await expect(starting.locator('.session-creation-dot')).toHaveCount(3)
          const parentBounds = (await list.getByRole('button', { name: /^Plan the knowledge workspace,/ }).boundingBox())!
          const startingBounds = (await starting.boundingBox())!
          expect(startingBounds.x).toBeGreaterThan(parentBounds.x)
          expect(startingBounds.y).toBeGreaterThanOrEqual(parentBounds.y + parentBounds.height)

          release()
          const child = forks.getByRole('button', { name: /^Prototype the search panel,/ })
          await expect(child).toHaveCount(1)
          await expect(starting).toHaveCount(0)
          await expect(page.locator('.session-category-announcement')).toHaveText('Prototype the search panel is ready')
          await expect(list.getByRole('button', { name: /^Plan the knowledge workspace,/ })).toHaveAttribute('aria-current', 'page')

          await child.click()
          await expect(page.locator('.conversation-header')).toContainText('Prototype the search panel')
          const origin = page.getByRole('link', { name: `Forked from ${parentTitle}`, exact: true })
          await expect(origin).toBeVisible()
          await origin.click()
          await expect(page.locator('.conversation-header')).toContainText(parentTitle)
          if (ui === 'v2') {
            await actions.click()
            await page.getByRole('group', { name: 'Session actions' })
              .getByRole('button', { name: 'Close session', exact: true }).click()
            await expect(page.getByRole('dialog', { name: /^Close “/ })).toContainText('One fork will stay open')
          }
        } finally {
          release()
          fixture.assertHealthy()
        }
      })

      test(`${ui}: keeps a refused fork under its parent to try again`, async ({ page, baseURL }) => {
        const { fixture, list, showList, answers, release } = await setup(page, baseURL!)
        try {
          const dialog = await openForkDialog(page)
          await dialog.getByRole('textbox', { name: 'Name' }).fill('Prototype the search panel')
          answers.push('refuse')
          await dialog.getByRole('textbox', { name: 'Name' }).press('Enter')
          await expect(dialog).toBeHidden()
          await expect(page.locator('.session-category-announcement'))
            .toHaveText(`Couldn’t fork ${parentTitle}: The parent folder is busy. Try again.`)
          await expect(page.getByRole('alert')).toHaveCount(0)
          await expect(page.locator('.conversation-header')).toContainText(parentTitle)

          await showList()
          const failed = list.getByRole('group', { name: `Forks of ${parentTitle}`, exact: true })
            .getByRole('status', { name: `Could not fork ${parentTitle} as Prototype the search panel on Studio`, exact: true })
          await expect(failed).toContainText('Failed')
          await expect(failed).not.toContainText('Could not fork')
          await failed.getByRole('button').click()
          await expect(page.locator('.conversation-header')).toContainText('Prototype the search panel')
          await expect(page.locator('.conversation-header')).not.toContainText('New session')
          const start = page.getByRole('main').getByRole('region', { name: 'Fork', exact: true })
          await expect(start.getByRole('heading', { name: 'Couldn’t start the fork' })).toBeVisible()
          await expect(page.getByRole('alert')).toHaveCount(0)
          await expect(start).toContainText('The parent folder is busy. Try again.')
          const composer = page.getByRole('textbox', { name: 'Message', exact: true })
          await expect(composer).toBeFocused()
          await start.getByRole('button', { name: 'Try again', exact: true }).click()
          await expect(start).toHaveCount(0)
          await expect(page.locator('.conversation-header')).toContainText('Prototype the search panel')
          await expect(composer).toBeFocused()
        } finally {
          release()
          fixture.assertHealthy()
        }
      })

      if (ui === 'classic') {
        test('classic: a starting fork’s label is legible in Light', async ({ page, baseURL }) => {
          const { fixture, list, showList, answers, release } = await setup(page, baseURL!, 'light')
          try {
            await expect(page.locator('.app-shell')).toHaveAttribute('data-appearance', 'light')
            const dialog = await openForkDialog(page)
            answers.push('hold')
            await dialog.getByRole('button', { name: 'Fork', exact: true }).click()
            await expect(dialog).toBeHidden()
            await showList()
            const label = list.getByRole('status', { name: `Forking ${parentTitle} as ${parentTitle} (fork) on Studio`, exact: true })
              .locator('.session-state--running')
            await expect(label).toHaveText('Forking')
            expect(await textContrast(label)).toBeGreaterThanOrEqual(4.5)
          } finally {
            release()
            fixture.assertHealthy()
          }
        })
      }
    }
  })
}
