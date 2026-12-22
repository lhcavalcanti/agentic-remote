import { expect, test } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'
import { uiContextOptions, uiViewports } from './ui-scenes'
import {
  KNOWLEDGE_FILE_PATH,
  SELECTED_SESSION_ID,
  createWorkspaceFixtureState,
  setupWorkspaceFixture,
} from './workspace-fixtures'

const DIAGRAM = [
  'graph LR',
  '  Draft[Draft the change] --> Review[Supervisor review]',
  '  Review --> Gate[Full gate on the exact head]',
  '  Gate --> Train[Merge train]',
  '  Train --> Deploy[Development rollout]',
].join('\n')
const UNFINISHED = 'graph TD; Draft--'
const ARCHITECTURE = [
  'architecture-beta',
  '  group api(cloud)[API]',
  '  service db(database)[Database] in api',
  '  service server(server)[Server] in api',
  '  db:L -- R:server',
].join('\n')

test.use(uiContextOptions)

/** Records what the page copies, without asking the browser for clipboard access. */
async function recordCopies(page: Page) {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: async (text: string) => { (window as unknown as { copied: string }).copied = text } },
    })
  })
}

async function expectTarget(control: Locator, size: number) {
  const box = await control.boundingBox()
  expect(box?.width).toBeGreaterThanOrEqual(size)
  expect(box?.height).toBeGreaterThanOrEqual(size)
}

for (const { name, viewport, isMobile, hasTouch } of [uiViewports[0], uiViewports[2]]) {
  for (const uiV2 of [false, true]) {
    test.describe(`Mermaid viewer, ${uiV2 ? 'UI v2' : 'classic'} ${name}`, () => {
      test.use({ viewport, isMobile, hasTouch })

      test('operates by keyboard and falls back to the source', async ({ page, baseURL }) => {
        const state = createWorkspaceFixtureState()
        if (uiV2) state.settings.values.previewFeatures = { uiV2: true }
        const session = state.sessions.find(({ id }) => id === SELECTED_SESSION_ID)!
        session.messages.push({
          id: 'fixture-mermaid-reply',
          role: 'assistant',
          content: `Here is how a change reaches development:\n\n\`\`\`mermaid\n${DIAGRAM}\n\`\`\`\n\nAnd one still being written:\n\n\`\`\`mermaid\n${UNFINISHED}\n\`\`\`\n`,
          createdAt: '2026-09-04T16:19:00.000Z',
        })
        await recordCopies(page)
        const fixture = await setupWorkspaceFixture(page, { baseUrl: baseURL!, state, knowledgeMode: 'hidden' })
        try {
          await page.goto('/')
          const viewers = page.locator('.timeline').getByRole('group', { name: 'Mermaid diagram' })
          await expect(viewers).toHaveCount(2)
          const viewer = viewers.first()
          const drawing = viewer.locator('.mermaid-diagram svg')
          await expect(drawing).toBeVisible({ timeout: 30_000 })
          await viewer.scrollIntoViewIfNeeded()
          // Laid out under reduced motion, five 150 px nodes in a row still
          // measure about 940 px, not spread apart to thousands.
          const laidOut = Number((await drawing.getAttribute('viewBox'))!.split(' ')[2])
          expect(laidOut).toBeGreaterThan(700)
          expect(laidOut).toBeLessThan(1_200)

          const preview = viewer.getByRole('button', { name: 'Preview', exact: true })
          const source = viewer.getByRole('button', { name: 'Source', exact: true })
          const zoomIn = viewer.getByRole('button', { name: 'Zoom in' })
          const zoomOut = viewer.getByRole('button', { name: 'Zoom out' })
          const level = viewer.getByRole('status', { name: 'Zoom level' })
          const copy = viewer.getByRole('button', { name: 'Copy source' })
          const expand = viewer.getByRole('button', { name: 'Expand diagram' })
          if (hasTouch) {
            for (const control of [preview, source, zoomIn, zoomOut, copy, expand]) await expectTarget(control, 44)
          }

          // Preview / Source, by keyboard.
          await preview.focus()
          await page.keyboard.press('Tab')
          await expect(source).toBeFocused()
          await page.keyboard.press('Enter')
          await expect(source).toHaveAttribute('aria-pressed', 'true')
          await expect(viewer.locator('.mermaid-source')).toHaveText(DIAGRAM)
          await expect(drawing).toBeHidden()
          await page.keyboard.press('Shift+Tab')
          await expect(preview).toBeFocused()
          await page.keyboard.press('Space')
          await expect(preview).toHaveAttribute('aria-pressed', 'true')
          await expect(drawing).toBeVisible()

          // Zoom: wider each step, scrolled inside the frame, never clipped.
          const canvas = viewer.locator('.mermaid-viewer__canvas')
          const fitted = (await drawing.boundingBox())!.width
          const frame = (await canvas.boundingBox())!
          await zoomIn.focus()
          await page.keyboard.press('Enter')
          await expect(level).toHaveText('125%')
          await expect.poll(async () => (await drawing.boundingBox())!.width).toBeCloseTo(fitted * 1.25, 0)
          for (let step = 0; step < 7; step += 1) await page.keyboard.press('Enter')
          await expect(level).toHaveText('300%')
          await expect(zoomIn).toBeDisabled()
          const zoomed = await canvas.evaluate((element) => ({
            scrollWidth: element.scrollWidth,
            clientWidth: element.clientWidth,
            drawn: element.querySelector('svg')!.getBoundingClientRect().width,
          }))
          expect(zoomed.drawn).toBeCloseTo(fitted * 3, 0)
          expect(zoomed.scrollWidth).toBeGreaterThan(zoomed.clientWidth)
          expect(zoomed.scrollWidth).toBeGreaterThanOrEqual(Math.floor(zoomed.drawn))
          // The frame grows to show the zoomed drawing's whole height, up to
          // three quarters of the screen, and scrolls only sideways here.
          expect((await canvas.boundingBox())!.height).toBeGreaterThan(frame.height)
          expect(await canvas.evaluate((element) => element.scrollHeight - element.clientHeight)).toBeLessThanOrEqual(1)
          await canvas.evaluate((element) => { element.scrollLeft = element.scrollWidth })
          await expect.poll(() => canvas.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0)
          for (let step = 0; step < 10; step += 1) await zoomOut.click()
          await expect(level).toHaveText('50%')
          await expect(zoomOut).toBeDisabled()

          // Copy source, announced politely.
          await copy.click()
          await expect(viewer.getByText('Copied', { exact: true })).toBeVisible()
          expect(await page.evaluate(() => (window as unknown as { copied: string }).copied)).toBe(DIAGRAM)

          // Expand, then back by Escape and by Close, focus returning each time.
          await expand.focus()
          await page.keyboard.press('Enter')
          const dialog = page.getByRole('dialog', { name: 'Mermaid diagram' })
          await expect(dialog.locator('.mermaid-diagram svg')).toBeVisible()
          await expect(dialog.getByRole('status', { name: 'Zoom level' })).toHaveText('100%')
          if (hasTouch) await expectTarget(dialog.getByRole('button', { name: 'Close' }), 44)
          const dialogBox = (await dialog.boundingBox())!
          expect(dialogBox.width).toBeGreaterThan(viewport.width * 0.9)
          expect(dialogBox.height).toBeGreaterThan(viewport.height * 0.85)
          await dialog.getByRole('button', { name: 'Zoom in' }).click()
          await expect(dialog.getByRole('status', { name: 'Zoom level' })).toHaveText('125%')
          await page.keyboard.press('Escape')
          await expect(dialog).toBeHidden()
          await expect(expand).toBeFocused()
          // Escape put away only the dialog.
          await expect(viewer).toBeVisible()

          await expand.click()
          await expect(dialog).toBeVisible()
          await dialog.getByRole('button', { name: 'Close' }).click()
          await expect(dialog).toBeHidden()
          await expect(expand).toBeFocused()

          // A diagram that does not parse shows its source, and nothing to zoom.
          const unfinished = viewers.nth(1)
          await expect(unfinished.getByText('Preview unavailable. Showing the source.')).toBeVisible({ timeout: 15_000 })
          await expect(unfinished.locator('.mermaid-source')).toHaveText(UNFINISHED)
          await expect(unfinished.getByRole('button', { name: 'Zoom in' })).toBeDisabled()

          // In a frame as narrow as a phone's message bubble, the tools wrap
          // rather than being cut off at its edge.
          await unfinished.evaluate((element) => { element.style.width = '180px' })
          const narrow = (await unfinished.boundingBox())!
          for (const tool of ['Zoom out', 'Zoom in', 'Copy source', 'Expand diagram']) {
            const box = (await unfinished.getByRole('button', { name: tool }).boundingBox())!
            expect(box.x + box.width).toBeLessThanOrEqual(narrow.x + narrow.width)
          }
        } finally {
          fixture.assertHealthy()
        }
      })
    })
  }
}

test.describe('Mermaid viewer in a Knowledge document', () => {
  test.use({ viewport: uiViewports[0].viewport })

  test('expands over the reader and returns to it on Escape', async ({ page, baseURL }) => {
    const fixture = await setupWorkspaceFixture(page, { baseUrl: baseURL!, knowledgeMode: 'docked' })
    await page.route('**/api/knowledge/roots/*/file*', (route) => {
      const path = new URL(route.request().url()).searchParams.get('path') ?? ''
      if (path !== KNOWLEDGE_FILE_PATH) return route.fallback()
      const content = `# Release flow\n\n\`\`\`mermaid\n${DIAGRAM}\n\`\`\`\n\n\`\`\`mermaid\n${ARCHITECTURE}\n\`\`\`\n`
      return route.fulfill({ json: {
        name: 'agent-workspace.md', path, kind: 'markdown', mimeType: 'text/markdown', size: content.length, content,
      } })
    })
    try {
      await page.goto('/')
      const reader = page.locator('.workspace-preview__content.markdown-body')
      const viewer = reader.getByRole('group', { name: 'Mermaid diagram' }).first()
      await expect(viewer.locator('.mermaid-diagram svg')).toBeVisible({ timeout: 30_000 })

      // An architecture diagram's icons are SVGs inside the drawing, sized by
      // their own attributes. Only the drawing itself is sized to the frame:
      // WebKit and Gecko apply a CSS width to a nested SVG, and an icon given
      // the drawing's 100% fills its row.
      const architecture = reader.getByRole('group', { name: 'Mermaid diagram' }).nth(1)
      const icons = architecture.locator('.mermaid-diagram > svg svg')
      await expect(icons.first()).toBeAttached({ timeout: 30_000 })
      expect(await icons.evaluateAll((elements) => elements.map((icon) => getComputedStyle(icon).width)))
        .not.toContain('100%')

      const expand = viewer.getByRole('button', { name: 'Expand diagram' })
      await expand.focus()
      await page.keyboard.press('Enter')
      const dialog = page.getByRole('dialog', { name: 'Mermaid diagram' })
      await expect(dialog.locator('.mermaid-diagram svg')).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(dialog).toBeHidden()
      await expect(expand).toBeFocused()
      await expect(reader).toBeVisible()
    } finally {
      fixture.assertHealthy()
    }
  })
})
