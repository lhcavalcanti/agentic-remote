import { expect, test } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'
import { settledBox, settledLayout } from './settled-layout'
import { uiContextOptions, uiViewports } from './ui-scenes'
import {
  FIXTURE_NOW,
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
          const toggle = viewer.getByRole('button', { name: 'Show source' })
          const phone = name === 'phone'
          // A phone gets the native apps' compact header: one row, one toggle.
          const views = phone ? [toggle] : [preview, source]
          for (const control of [...views, zoomIn, zoomOut, copy, expand]) await expectTarget(control, hasTouch ? 44 : 32)
          if (phone) {
            await expect(preview).toBeHidden()
            expect((await viewer.locator('.mermaid-viewer__toolbar').boundingBox())!.height).toBeLessThanOrEqual(56)
          } else {
            await expect(toggle).toBeHidden()
          }

          // Preview / Source, by keyboard.
          if (phone) {
            await toggle.focus()
            await page.keyboard.press('Enter')
            await expect(toggle).toHaveAttribute('aria-pressed', 'true')
            await expect(viewer.locator('.mermaid-source')).toHaveText(DIAGRAM)
            await expect(drawing).toBeHidden()
            await page.keyboard.press('Space')
            await expect(toggle).toHaveAttribute('aria-pressed', 'false')
          } else {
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
          }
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
          await settledLayout(page)
          const zoomed = await canvas.evaluate((element) => ({
            scrollWidth: element.scrollWidth,
            clientWidth: element.clientWidth,
            drawn: element.querySelector('svg')!.getBoundingClientRect().width,
          }))
          expect(zoomed.drawn).toBeCloseTo(fitted * 3, 0)
          expect(zoomed.scrollWidth).toBeGreaterThan(zoomed.clientWidth)
          expect(zoomed.scrollWidth).toBeGreaterThanOrEqual(Math.floor(zoomed.drawn))
          // The frame grows with the zoomed drawing, but never past half the
          // screen, so the conversation around it can still be scrolled.
          expect((await canvas.boundingBox())!.height).toBeGreaterThan(frame.height)
          expect((await canvas.boundingBox())!.height).toBeLessThanOrEqual(viewport.height / 2 + 1)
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
          // The dialog's controls fit one row on a phone as well.
          const rowTop = (await dialog.getByRole('button', { name: 'Preview', exact: true }).boundingBox())!.y
          expect(Math.abs((await dialog.getByRole('button', { name: 'Copy source' }).boundingBox())!.y - rowTop)).toBeLessThanOrEqual(8)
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

  test('shows and describes a node\'s tooltip in the expanded dialog, and puts it away on close', async ({ page, baseURL }) => {
    const fixture = await setupWorkspaceFixture(page, { baseUrl: baseURL!, knowledgeMode: 'docked' })
    await page.route('**/api/knowledge/roots/*/file*', (route) => {
      const path = new URL(route.request().url()).searchParams.get('path') ?? ''
      if (path !== KNOWLEDGE_FILE_PATH) return route.fallback()
      const content = `# Release flow\n\n${fence(`${DIAGRAM}\n  click Review "https://example.com/review" "Open the review notes"`)}\n`
      return route.fulfill({ json: {
        name: 'agent-workspace.md', path, kind: 'markdown', mimeType: 'text/markdown', size: content.length, content,
      } })
    })
    try {
      await page.goto('/')
      const viewer = page.locator('.workspace-preview__content.markdown-body').getByRole('group', { name: 'Mermaid diagram' })
      await expect(viewer.locator('.mermaid-diagram svg')).toBeVisible({ timeout: 30_000 })
      await viewer.getByRole('button', { name: 'Expand diagram' }).click()
      const dialog = page.getByRole('dialog', { name: 'Mermaid diagram' })
      const link = dialog.locator('.mermaid-diagram a')
      await expect(link).toHaveAccessibleDescription('Open the review notes', { timeout: 30_000 })
      await expect(link.locator('g.node')).toHaveAttribute('role', 'none')

      await dialog.locator('.mermaid-diagram g.node[title]').hover()
      const tooltip = page.locator('.mermaidTooltip')
      await expect(tooltip).toHaveText('Open the review notes')
      await expect(tooltip).toHaveAttribute('aria-hidden', 'true')
      await expect.poll(() => tooltip.evaluate((element) => Number(getComputedStyle(element).opacity))).toBeGreaterThan(0.5)
      // Over the dialog, not under it. Hit-testing skips it while it ignores the pointer.
      expect(await tooltip.evaluate((element) => {
        const box = element.getBoundingClientRect()
        element.style.pointerEvents = 'auto'
        const top = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)
        element.style.pointerEvents = 'none'
        return element.contains(top)
      })).toBe(true)

      await page.keyboard.press('Escape')
      await expect(dialog).toBeHidden()
      await expect.poll(() => tooltip.evaluate((element) =>
        getComputedStyle(element).visibility === 'hidden' || Number(getComputedStyle(element).opacity) === 0)).toBe(true)
    } finally {
      fixture.assertHealthy()
    }
  })
})

// The first diagram's node raises a tooltip; the second's either does too, or
// is drawn by hand, which titles its nodes without giving them one.
const TIPPED = ['graph LR', '  Ask[Ask] --> Answer[Answer]', '  click Answer "https://example.com/answer" "First tip"'].join('\n')
const OTHER_TIPPED = ['graph LR', '  Hint[Hint] --> Rest[Rest]', '  click Hint "https://example.com/hint" "Second tip"'].join('\n')
const HAND_DRAWN = [
  '%%{init: {"look": "handDrawn"}}%%',
  'graph LR',
  '  Plain[Plain] --> Rest[Rest]',
  '  click Plain "https://example.com/plain" "Never shown"',
].join('\n')
const SWAPPED = ['graph LR', '  Swapped[Swapped] --> Done[Done]'].join('\n')

/** A conversation whose two replies each hold a diagram; the first can be replaced while it is on screen. */
async function openTwoDiagrams(page: Page, baseURL: string, second: string) {
  const state = createWorkspaceFixtureState()
  const session = state.sessions.find(({ id }) => id === SELECTED_SESSION_ID)!
  const reply = (id: string, diagram: string, minute: number) =>
    ({ id, role: 'assistant' as const, content: fence(diagram), createdAt: `2026-09-04T16:${minute}:00.000Z` })
  session.messages.push(reply('first-diagram', TIPPED, 17), reply('second-diagram', second, 18))
  const fixture = await setupWorkspaceFixture(page, { baseUrl: baseURL, state, knowledgeMode: 'hidden' })
  await page.goto('/')
  const viewers = page.locator('.timeline').getByRole('group', { name: 'Mermaid diagram' })
  await expect(viewers.nth(1).locator('.mermaid-diagram svg')).toBeVisible({ timeout: 30_000 })
  let revision = session.revision ?? 1
  const replaceFirst = () => {
    revision += 1
    const messages = session.messages.map((message) =>
      message.id === 'first-diagram' ? { ...message, content: fence(SWAPPED) } : message)
    fixture.emit({ type: 'session.upserted', session: { ...structuredClone(session), messages, revision, updatedAt: FIXTURE_NOW } })
  }
  return { fixture, first: viewers.nth(0), second: viewers.nth(1), replaceFirst }
}

const tooltip = (page: Page) => page.locator('.mermaidTooltip')

async function expectTooltipUp(page: Page, text: string) {
  await expect(tooltip(page)).toHaveText(text)
  await expect.poll(() => tooltip(page).evaluate((element) => Number(getComputedStyle(element).opacity))).toBeGreaterThan(0.5)
}

/**
 * Samples the tooltip every frame from now until `selector` matches (or
 * stops matching), and reports it in that frame and in the frame before. The
 * frame before tells that it was still on its way out rather than faded.
 */
async function watchTooltipUntil(page: Page, selector: string, present: boolean) {
  await page.evaluate(([selector, present]) => {
    const sample = () => {
      const element = document.querySelector('.mermaidTooltip')
      const style = element && getComputedStyle(element)
      return {
        shown: !!style && style.visibility !== 'hidden' && Number(style.opacity) > 0,
        text: element?.textContent ?? '',
      }
    }
    ;(window as unknown as { tooltipWatch: Promise<unknown> }).tooltipWatch = new Promise((resolve) => {
      let before = sample()
      const frame = () => {
        if (!!document.querySelector(selector) === present) return resolve({ before, after: sample() })
        before = sample()
        requestAnimationFrame(frame)
      }
      requestAnimationFrame(frame)
    })
  }, [selector, present] as const)
  return () => page.evaluate(() => (window as unknown as {
    tooltipWatch: Promise<{ before: { shown: boolean, text: string }, after: { shown: boolean, text: string } }>
  }).tooltipWatch)
}

// Real pointer input throughout: a trusted event runs the page's pending
// observers between listeners, which synthetic dispatch does not.
test.describe('Mermaid viewer tooltip lifecycle under a real pointer', () => {
  test.use({ viewport: uiViewports[0].viewport })
  const answer = '.timeline g.node[title][id*="-Answer-"]'

  test('puts away a fading tooltip when its diagram is replaced after the pointer left', async ({ page, baseURL }) => {
    const { fixture, first, replaceFirst } = await openTwoDiagrams(page, baseURL!, OTHER_TIPPED)
    try {
      await first.locator('g.node[title]').hover()
      await expectTooltipUp(page, 'First tip')
      const watched = await watchTooltipUntil(page, answer, false)
      await page.mouse.move(2, 2)
      replaceFirst()
      const { before, after } = await watched()
      expect(before.shown).toBe(true)
      expect(after.shown).toBe(false)
    } finally {
      fixture.assertHealthy()
    }
  })

  test('still puts it away after the pointer crossed a titled node without a tooltip in another diagram', async ({ page, baseURL }) => {
    const { fixture, first, second, replaceFirst } = await openTwoDiagrams(page, baseURL!, HAND_DRAWN)
    try {
      const plain = second.locator('g[title]').first()
      await expect(plain).toHaveAttribute('title', 'Never shown')
      await first.locator('g.node[title]').hover()
      await expectTooltipUp(page, 'First tip')
      const watched = await watchTooltipUntil(page, answer, false)
      await plain.hover()
      replaceFirst()
      const { before, after } = await watched()
      expect(before).toEqual({ shown: true, text: 'First tip' })
      expect(after.shown).toBe(false)
    } finally {
      fixture.assertHealthy()
    }
  })

  test('leaves another diagram\'s tooltip up when one is replaced', async ({ page, baseURL }) => {
    const { fixture, first, second, replaceFirst } = await openTwoDiagrams(page, baseURL!, OTHER_TIPPED)
    try {
      await first.locator('g.node[title]').hover()
      await expectTooltipUp(page, 'First tip')
      await second.locator('g.node[title]').hover()
      await expectTooltipUp(page, 'Second tip')
      const watched = await watchTooltipUntil(page, answer, false)
      replaceFirst()
      expect((await watched()).after).toEqual({ shown: true, text: 'Second tip' })
      await expect(first.locator('g.node[id*="-Swapped-"]')).toBeAttached({ timeout: 30_000 })
      await expectTooltipUp(page, 'Second tip')
    } finally {
      fixture.assertHealthy()
    }
  })

  test('puts away a fading tooltip when the expanded dialog closes after the pointer left the node', async ({ page, baseURL }) => {
    const { fixture, first } = await openTwoDiagrams(page, baseURL!, OTHER_TIPPED)
    try {
      await first.getByRole('button', { name: 'Expand diagram' }).click()
      const dialog = page.getByRole('dialog', { name: 'Mermaid diagram' })
      const node = dialog.locator('.mermaid-diagram g.node[title]')
      await node.hover()
      await expectTooltipUp(page, 'First tip')
      const watched = await watchTooltipUntil(page, '[role="dialog"] .mermaid-diagram', false)
      const box = (await dialog.boundingBox())!
      await page.mouse.move(box.x + 4, box.y + box.height - 4)
      await page.keyboard.press('Escape')
      const { before, after } = await watched()
      expect(before.shown).toBe(true)
      expect(after.shown).toBe(false)
    } finally {
      fixture.assertHealthy()
    }
  })
})

const WIDE = [
  'graph LR',
  '  Draft --> Review --> Gate --> Train --> Rollout --> Verify --> Promote --> Production --> Done',
].join('\n')
const LONG = ['graph TD', ...Array.from({ length: 14 }, (_, index) => `  S${index + 1}[Step ${index + 1}] --> S${index + 2}[Step ${index + 2}]`)].join('\n')

const fence = (diagram: string) => `\`\`\`mermaid\n${diagram}\n\`\`\``

async function openConversation(
  page: Page,
  baseURL: string,
  { uiV2, content, appearance, role = 'assistant' }: {
    uiV2: boolean, content: string, appearance?: 'graphite' | 'light', role?: 'assistant' | 'user'
  },
) {
  const state = createWorkspaceFixtureState()
  if (uiV2) state.settings.values.previewFeatures = { uiV2: true }
  state.sessions.find(({ id }) => id === SELECTED_SESSION_ID)!.messages.push({
    id: 'fixture-mermaid-reply',
    role,
    content,
    createdAt: '2026-09-04T16:19:00.000Z',
  })
  const fixture = await setupWorkspaceFixture(page, { baseUrl: baseURL, state, knowledgeMode: 'hidden', appearance })
  await page.goto('/')
  return fixture
}

/** A one-finger swipe, sent as touch input the way a phone sends it. */
async function swipe(page: Page, from: { x: number, y: number }, to: { x: number, y: number }) {
  const client = await page.context().newCDPSession(page)
  const at = (step: number) => ({
    x: Math.round(from.x + (to.x - from.x) * step / 10),
    y: Math.round(from.y + (to.y - from.y) * step / 10),
  })
  await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [at(0)] })
  for (let step = 1; step <= 10; step += 1) {
    await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [at(step)] })
  }
  await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await client.detach()
}

test.describe('Mermaid viewer gestures on a classic phone', () => {
  test.use({ viewport: uiViewports[2].viewport, isMobile: true, hasTouch: true })

  test('a sideways swipe over a diagram scrolls it and leaves Sessions closed', async ({ page, baseURL }) => {
    const fixture = await openConversation(page, baseURL!, { uiV2: false, content: fence(DIAGRAM) })
    try {
      const viewer = page.locator('.timeline').getByRole('group', { name: 'Mermaid diagram' })
      await expect(viewer.locator('.mermaid-diagram svg')).toBeVisible({ timeout: 30_000 })
      const sidebar = page.locator('.sidebar')

      // Scrolled to its right end, then swiped back towards its start: the
      // swipe belongs to the drawing, not to the drawer behind it.
      async function swipeBack(scope: Locator) {
        const canvas = scope.locator('.mermaid-viewer__canvas')
        const zoomIn = scope.getByRole('button', { name: 'Zoom in' })
        for (let step = 0; step < 8; step += 1) await zoomIn.click()
        await expect(scope.getByRole('status', { name: 'Zoom level' })).toHaveText('300%')
        await settledLayout(page)
        await canvas.evaluate((element) => {
          element.scrollIntoView({ block: 'center' })
          element.scrollLeft = element.scrollWidth
        })
        const before = await canvas.evaluate((element) => element.scrollLeft)
        expect(before).toBeGreaterThan(220)
        const box = (await canvas.boundingBox())!
        const y = Math.round(box.y + box.height / 2)
        await swipe(page, { x: box.x + 40, y }, { x: box.x + 260, y })
        await expect.poll(() => canvas.evaluate((element) => element.scrollLeft)).toBeLessThan(before)
        await page.waitForTimeout(300)
        await expect(sidebar).not.toHaveClass(/sidebar--open/)
      }

      await swipeBack(viewer)
      const expand = viewer.getByRole('button', { name: 'Expand diagram' })
      await expand.click()
      const dialog = page.getByRole('dialog', { name: 'Mermaid diagram' })
      await expect(dialog.locator('.mermaid-diagram svg')).toBeVisible()
      await swipeBack(dialog)
      await dialog.getByRole('button', { name: 'Close' }).click()
      await expect(dialog).toBeHidden()
      await expect(expand).toBeFocused()
      // Nothing came up over the control the focus went back to.
      expect(await expand.evaluate((element) => {
        const box = element.getBoundingClientRect()
        return element.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2))
      })).toBe(true)
    } finally {
      fixture.assertHealthy()
    }
  })
})

for (const { name, viewport, isMobile, hasTouch } of uiViewports) {
  for (const uiV2 of [false, true]) {
    test.describe(`Mermaid viewer sizing, ${uiV2 ? 'UI v2' : 'classic'} ${name}`, () => {
      test.use({ viewport, isMobile, hasTouch })

      test('keeps a wide diagram legible and a long one out of the conversation\'s way', async ({ page, baseURL }) => {
        const content = `A wide one:\n\n${fence(WIDE)}\n\nAnd a long one:\n\n${fence(LONG)}\n\nThat is all.\n`
        const fixture = await openConversation(page, baseURL!, { uiV2, content })
        try {
          const viewers = page.locator('.timeline').getByRole('group', { name: 'Mermaid diagram' })
          const wide = viewers.nth(0)
          const long = viewers.nth(1)
          await expect(wide.locator('.mermaid-diagram svg')).toBeVisible({ timeout: 30_000 })
          await expect(long.locator('.mermaid-diagram svg')).toBeVisible({ timeout: 30_000 })

          if (name !== 'desktop') {
            // In the phone layout, a foldable's included: drawn at its own
            // size and scrolled sideways, as the native phone app does, rather
            // than shrunk to the width of the screen.
            const wideCanvas = wide.locator('.mermaid-viewer__canvas')
            const label = await wide.locator('.mermaid-diagram > svg').evaluate((svg) => {
              const scale = svg.getBoundingClientRect().width / (svg as SVGSVGElement).viewBox.baseVal.width
              const text = svg.querySelector('.nodeLabel') ?? svg.querySelector('text')
              return Number.parseFloat(getComputedStyle(text!).fontSize) * scale
            })
            expect(label).toBeGreaterThanOrEqual(12)
            expect(await wideCanvas.evaluate((element) => element.scrollWidth > element.clientWidth)).toBe(true)
          }

          // A long diagram fits a frame shorter than the visible conversation,
          // with no scroller of its own to catch the reader's scrolling.
          const canvas = long.locator('.mermaid-viewer__canvas')
          const fit = await canvas.evaluate((element) => {
            element.scrollIntoView({ block: 'center' })
            let scroller = element.parentElement
            while (scroller && !(/(auto|scroll)/.test(getComputedStyle(scroller).overflowY) && scroller.scrollHeight > scroller.clientHeight)) {
              scroller = scroller.parentElement
            }
            scroller?.setAttribute('data-test-scroller', '')
            return {
              frame: element.getBoundingClientRect().height,
              visible: scroller?.getBoundingClientRect().height ?? 0,
              overflow: element.scrollHeight - element.clientHeight,
            }
          })
          expect(fit.visible).toBeGreaterThan(0)
          expect(fit.frame).toBeLessThan(fit.visible)
          expect(fit.overflow).toBeLessThanOrEqual(1)

          const scroller = page.locator('[data-test-scroller]')
          const before = await scroller.evaluate((element) => element.scrollTop)
          const box = (await canvas.boundingBox())!
          const x = box.x + box.width / 2
          const y = box.y + box.height / 2
          if (hasTouch) await swipe(page, { x, y: y - 100 }, { x, y: y + 100 })
          else {
            await page.mouse.move(x, y)
            await page.mouse.wheel(0, -300)
          }
          await expect.poll(() => scroller.evaluate((element) => element.scrollTop)).toBeLessThan(before)
        } finally {
          fixture.assertHealthy()
        }
      })
    })
  }
}

/** WCAG contrast between two `rgb()` colours. */
function contrast(first: string, second: string): number {
  const luminance = (color: string) => {
    const [r, g, b] = color.match(/[\d.]+/g)!.slice(0, 3).map((part) => {
      const channel = Number(part) / 255
      return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  const [light, dark] = [luminance(first), luminance(second)].sort((a, b) => b - a)
  return (light + 0.05) / (dark + 0.05)
}

for (const appearance of ['graphite', 'light'] as const) {
  for (const uiV2 of [false, true]) {
    test.describe(`Mermaid viewer view switch, ${uiV2 ? 'UI v2' : 'classic'} ${appearance}`, () => {
      test.use({ viewport: uiViewports[0].viewport })

      test('marks the selected view at 3:1 against its track', async ({ page, baseURL }) => {
        const fixture = await openConversation(page, baseURL!, { uiV2, content: fence(DIAGRAM), appearance })
        try {
          const viewer = page.locator('.timeline').getByRole('group', { name: 'Mermaid diagram' })
          await expect(viewer.locator('.mermaid-diagram svg')).toBeVisible({ timeout: 30_000 })
          const { edge, track } = await viewer.getByRole('button', { name: 'Preview', exact: true }).evaluate((element) => {
            const shadow = getComputedStyle(element).boxShadow.match(/rgba?\([^)]*\)/)?.[0]
            let ground: Element | null = element.parentElement
            while (ground && /rgba\(0, 0, 0, 0\)|transparent/.test(getComputedStyle(ground).backgroundColor)) {
              ground = ground.parentElement
            }
            return { edge: shadow ?? 'rgb(0, 0, 0, 0)', track: ground ? getComputedStyle(ground).backgroundColor : '' }
          })
          expect(edge, 'the selected segment has an edge').not.toBe('rgb(0, 0, 0, 0)')
          expect(contrast(edge, track)).toBeGreaterThanOrEqual(3)
        } finally {
          fixture.assertHealthy()
        }
      })
    })
  }
}

const LINKED = ['graph LR', '  Draft --> Review', '  click Review href "https://example.com/review"'].join('\n')

test.describe('Mermaid viewer links in the expanded dialog', () => {
  test.use({ viewport: uiViewports[0].viewport })

  test('opens a diagram\'s external link in a new tab, inline and expanded, leaving the app in place', async ({ page, baseURL }) => {
    const fixture = await openConversation(page, baseURL!, { uiV2: false, content: fence(LINKED) })
    try {
      await page.context().route('https://example.com/**', (route) => route.fulfill({ body: 'Review page' }))
      const viewer = page.locator('.timeline').getByRole('group', { name: 'Mermaid diagram' })
      const inline = viewer.locator('.mermaid-diagram svg a')
      await expect(inline).toHaveAttribute('target', '_blank', { timeout: 30_000 })
      await expect(inline).toHaveAttribute('rel', 'noopener noreferrer')
      const app = page.url()
      const [popup] = await Promise.all([page.waitForEvent('popup'), inline.click()])
      await expect.poll(() => popup.url()).toBe('https://example.com/review')
      expect(await popup.evaluate(() => window.opener)).toBeNull()
      await popup.close()
      expect(page.url()).toBe(app)

      await viewer.getByRole('button', { name: 'Expand diagram' }).click()
      const dialog = page.getByRole('dialog', { name: 'Mermaid diagram' })
      await expect.poll(() => dialog.locator('.mermaid-diagram > svg').getAttribute('id')).toMatch(/^mermaid-.*\d$/)
      await expect(dialog.locator('.mermaid-diagram svg a')).toHaveAttribute('target', '_blank')
    } finally {
      fixture.assertHealthy()
    }
  })

  test('opens a Gantt task\'s external link once in a new tab, leaving the app in place', async ({ page, baseURL }) => {
    const gantt = [
      'gantt',
      '  dateFormat YYYY-MM-DD',
      // Only a description: Mermaid links nothing for it.
      '  accDescr {',
      '    click b href "https://example.com/gantt"',
      '  }',
      '  section Release',
      '  Review :a, 2026-01-01, 3d',
      '  Hold :b, 2026-01-04, 3d',
      '  Ship :c, 2026-01-07, 3d',
      '  click a href "https://example.com/gantt"',
      '  CLICK c HREF "https://example.com/gantt"',
      // Over Mermaid's 50,000-character limit only with its comments.
      `%% ${'x'.repeat(50_000)}`,
    ].join('\n')
    const fixture = await openConversation(page, baseURL!, { uiV2: false, content: fence(gantt) })
    try {
      await page.context().route('https://example.com/**', (route) => route.fulfill({ body: 'Gantt page' }))
      const popups: Page[] = []
      page.context().on('page', (opened) => popups.push(opened))
      const viewer = page.locator('.timeline').getByRole('group', { name: 'Mermaid diagram' })
      const bar = viewer.locator('.mermaid-diagram svg rect[id$="-a"]')
      await expect(bar).toHaveCount(1, { timeout: 30_000 })
      const app = page.url()
      // The bar's label covers its middle, so the edge reaches the bar itself.
      const task = (id: string) => viewer.locator(`.mermaid-diagram svg rect[id$="-${id}"]`)
      const clicks = [
        () => bar.click({ position: { x: 4, y: 4 } }),
        () => viewer.locator('.mermaid-diagram svg text[id$="-a-text"]').click(),
        () => task('c').click({ position: { x: 4, y: 4 } }),
      ]
      for (const [index, click] of clicks.entries()) {
        const [popup] = await Promise.all([page.waitForEvent('popup'), click()])
        await expect.poll(() => popup.url()).toBe('https://example.com/gantt')
        expect(page.url()).toBe(app)
        expect(popups).toHaveLength(index + 1)
      }
      const [none] = await Promise.all([
        page.waitForEvent('popup', { timeout: 2_000 }).catch(() => null),
        task('b').click({ position: { x: 4, y: 4 } }),
      ])
      expect(none).toBeNull()
      expect(popups).toHaveLength(clicks.length)
      expect(page.url()).toBe(app)
    } finally {
      fixture.assertHealthy()
    }
  })

  test('Tab reaches a link in the drawing before it wraps to Close', async ({ page, baseURL }) => {
    const fixture = await openConversation(page, baseURL!, { uiV2: false, content: fence(LINKED) })
    try {
      const viewer = page.locator('.timeline').getByRole('group', { name: 'Mermaid diagram' })
      await expect(viewer.locator('.mermaid-diagram svg a')).toHaveCount(1, { timeout: 30_000 })
      await viewer.getByRole('button', { name: 'Expand diagram' }).click()
      const dialog = page.getByRole('dialog', { name: 'Mermaid diagram' })
      // The dialog shows a copy of the inline drawing, its ids suffixed
      // -expanded, until its own is drawn, which would take a focused link
      // away with it.
      await expect.poll(() => dialog.locator('.mermaid-diagram > svg').getAttribute('id')).toMatch(/^mermaid-.*\d$/)
      const link = dialog.locator('.mermaid-diagram svg a')
      await expect(link).toHaveCount(1)
      await dialog.locator('.mermaid-viewer__canvas').focus()
      await page.keyboard.press('Tab')
      await expect(link).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(dialog.getByRole('button', { name: 'Close' })).toBeFocused()
      await page.keyboard.press('Shift+Tab')
      await expect(link).toBeFocused()
    } finally {
      fixture.assertHealthy()
    }
  })
})

test.describe('Mermaid viewer on a narrow UI v2 phone', () => {
  test.use({ viewport: { width: 320, height: 640 }, isMobile: true, hasTouch: true })

  test('confirms a copy without breaking the compact header\'s row', async ({ page, baseURL }) => {
    await recordCopies(page)
    const fixture = await openConversation(page, baseURL!, { uiV2: true, content: fence(DIAGRAM) })
    try {
      const viewer = page.locator('.timeline').getByRole('group', { name: 'Mermaid diagram' })
      await expect(viewer.locator('.mermaid-diagram svg')).toBeVisible({ timeout: 30_000 })
      const toolbar = viewer.locator('.mermaid-viewer__toolbar')
      const before = (await toolbar.boundingBox())!.height
      expect(before).toBeLessThanOrEqual(56)
      await viewer.getByRole('button', { name: 'Copy source' }).click()
      await expect(viewer.locator('.mermaid-viewer__copy-status')).toHaveText('Copied')
      expect(await page.evaluate(() => (window as unknown as { copied: string }).copied)).toBe(DIAGRAM)
      expect((await toolbar.boundingBox())!.height).toBe(before)
    } finally {
      fixture.assertHealthy()
    }
  })
})

test.describe('Mermaid viewer canvas on desktop', () => {
  test.use({ viewport: uiViewports[0].viewport })

  test('ArrowUp on a focused drawing stays with it rather than recalling a prompt', async ({ page, baseURL }) => {
    const fixture = await openConversation(page, baseURL!, { uiV2: false, content: fence(LONG) })
    try {
      const viewer = page.locator('.timeline').getByRole('group', { name: 'Mermaid diagram' })
      await expect(viewer.locator('.mermaid-diagram svg')).toBeVisible({ timeout: 30_000 })
      const canvas = viewer.getByRole('group', { name: 'Scrollable diagram' })
      await canvas.focus()
      await page.keyboard.press('ArrowUp')
      await expect(canvas).toBeFocused()
      await expect(page.getByRole('textbox', { name: 'Message', exact: true })).toHaveValue('')
    } finally {
      fixture.assertHealthy()
    }
  })

  test('Enter pressed past a zoom limit stops there, with the focus still on the button', async ({ page, baseURL }) => {
    const fixture = await openConversation(page, baseURL!, { uiV2: false, content: fence(DIAGRAM) })
    try {
      const viewer = page.locator('.timeline').getByRole('group', { name: 'Mermaid diagram' })
      await expect(viewer.locator('.mermaid-diagram svg')).toBeVisible({ timeout: 30_000 })
      const level = viewer.getByRole('status', { name: 'Zoom level' })
      const zoomIn = viewer.getByRole('button', { name: 'Zoom in' })
      const zoomOut = viewer.getByRole('button', { name: 'Zoom out' })
      const limits = [
        { button: zoomIn, other: zoomOut, presses: 10, limit: '300%' },
        { button: zoomOut, other: zoomIn, presses: 12, limit: '50%' },
      ]
      for (const { button, other, presses, limit } of limits) {
        await button.focus()
        for (let press = 0; press < presses; press += 1) await page.keyboard.press('Enter')
        await expect(level).toHaveText(limit)
        await expect(button).toBeFocused()
        await expect(button).toHaveAttribute('aria-disabled', 'true')
        await expect(other).not.toHaveAttribute('aria-disabled', 'true')
        // Only the icon dims, so the focus ring around the button keeps its contrast.
        await expect(button).toHaveCSS('opacity', '1')
        await expect(button).toHaveCSS('outline-style', 'solid')
        await expect(button.locator('svg')).toHaveCSS('opacity', '0.4')
      }
    } finally {
      fixture.assertHealthy()
    }
  })

  test('zooms a drawing Mermaid sized without a viewBox', async ({ page, baseURL }) => {
    const fixture = await openConversation(page, baseURL!, { uiV2: false, content: fence('info') })
    try {
      const viewer = page.locator('.timeline').getByRole('group', { name: 'Mermaid diagram' })
      const svg = viewer.locator('.mermaid-diagram > svg')
      await expect(svg).toBeVisible({ timeout: 30_000 })
      // Boxing it gives it its fitted size, which is a resize of its own.
      await expect(svg).toHaveAttribute('viewBox', /./)
      const before = await settledBox(svg)
      for (let step = 0; step < 4; step += 1) await viewer.getByRole('button', { name: 'Zoom in' }).click()
      await expect(viewer.getByRole('status', { name: 'Zoom level' })).toHaveText('200%')
      const after = await settledBox(svg)
      expect(after.width).toBeCloseTo(before.width * 2, 0)
      expect(after.height).toBeCloseTo(before.height * 2, 0)
    } finally {
      fixture.assertHealthy()
    }
  })
})

/** The drawn size of a drawing's first label, in CSS pixels. */
function labelSize(drawing: Locator) {
  return drawing.evaluate((svg) => {
    const scale = svg.getBoundingClientRect().width / (svg as SVGSVGElement).viewBox.baseVal.width
    const text = svg.querySelector('.nodeLabel') ?? svg.querySelector('text')
    return Number.parseFloat(getComputedStyle(text!).fontSize) * scale
  })
}

for (const { name, viewport, isMobile, hasTouch } of [uiViewports[0], uiViewports[2]]) {
  test.describe(`Mermaid viewer expanded, ${name}`, () => {
    test.use({ viewport, isMobile, hasTouch })

    test('draws a long diagram legibly and scrolls it down', async ({ page, baseURL }) => {
      const content = `${fence(LONG)}\n\nAnd a wide one:\n\n${fence(WIDE)}\n`
      const fixture = await openConversation(page, baseURL!, { uiV2: false, content })
      try {
        const viewers = page.locator('.timeline').getByRole('group', { name: 'Mermaid diagram' })
        const dialog = page.getByRole('dialog', { name: 'Mermaid diagram' })
        const drawing = dialog.locator('.mermaid-diagram > svg')
        const canvas = dialog.locator('.mermaid-viewer__canvas')
        const expand = async (viewer: Locator) => {
          await expect(viewer.locator('.mermaid-diagram svg')).toBeVisible({ timeout: 30_000 })
          await viewer.getByRole('button', { name: 'Expand diagram' }).click()
          await expect.poll(() => drawing.getAttribute('id')).toMatch(/^mermaid-.*\d$/)
          return canvas.evaluate((element) => ({
            down: element.scrollHeight - element.clientHeight,
            across: element.scrollWidth - element.clientWidth,
          }))
        }

        // Fitted to the dialog's height, a 15-step flow had 6 px labels.
        const long = await expand(viewers.nth(0))
        expect(await labelSize(drawing)).toBeGreaterThanOrEqual(12)
        expect(long.down).toBeGreaterThan(0)
        expect(long.across).toBeLessThanOrEqual(1)
        await page.keyboard.press('Escape')
        await expect(dialog).toBeHidden()

        const wide = await expand(viewers.nth(1))
        if (name === 'desktop') {
          // A wide one still fits the dialog's width.
          expect(wide.across).toBeLessThanOrEqual(1)
        } else {
          expect(await labelSize(drawing)).toBeGreaterThanOrEqual(12)
          expect(wide.down).toBeLessThanOrEqual(1)
        }
      } finally {
        fixture.assertHealthy()
      }
    })
  })
}

test.describe('Mermaid viewer in a docked reader on desktop', () => {
  test.use({ viewport: uiViewports[0].viewport })

  for (const uiV2 of [false, true]) {
    test(`keeps its header in one row, ${uiV2 ? 'UI v2' : 'classic'}`, async ({ page, baseURL }) => {
      const state = createWorkspaceFixtureState()
      if (uiV2) state.settings.values.previewFeatures = { uiV2: true }
      const fixture = await setupWorkspaceFixture(page, { baseUrl: baseURL!, knowledgeMode: 'docked', state })
      await page.route('**/api/knowledge/roots/*/file*', (route) => {
        const path = new URL(route.request().url()).searchParams.get('path') ?? ''
        if (path !== KNOWLEDGE_FILE_PATH) return route.fallback()
        const content = `# Release flow\n\n${fence(WIDE)}\n`
        return route.fulfill({ json: {
          name: 'agent-workspace.md', path, kind: 'markdown', mimeType: 'text/markdown', size: content.length, content,
        } })
      })
      try {
        await page.goto('/')
        const viewer = page.locator('.workspace-preview__content.markdown-body').getByRole('group', { name: 'Mermaid diagram' })
        const drawing = viewer.locator('.mermaid-diagram > svg')
        await expect(drawing).toBeVisible({ timeout: 30_000 })
        const button = (await viewer.getByRole('button', { name: 'Expand diagram' }).boundingBox())!
        expect((await viewer.locator('.mermaid-viewer__toolbar').boundingBox())!.height).toBeLessThan(button.height * 2)
        if (uiV2) {
          // v2 docks the reader in a frame as narrow as a phone's (325 px):
          // the phone's compact header, and the drawing at its own size,
          // scrolled sideways, rather than 5 px labels.
          await expect(viewer.getByRole('button', { name: 'Show source' })).toBeVisible()
          expect(await labelSize(drawing)).toBeGreaterThanOrEqual(12)
          expect(await viewer.locator('.mermaid-viewer__canvas').evaluate((element) => element.scrollWidth > element.clientWidth)).toBe(true)
        }
      } finally {
        fixture.assertHealthy()
      }
    })
  }
})

for (const { name, viewport, isMobile, hasTouch } of [uiViewports[0], uiViewports[2]]) {
  test.describe(`Mermaid viewer in a sent message, ${name}`, () => {
    test.use({ viewport, isMobile, hasTouch })

    for (const uiV2 of [false, true]) {
      test(`keeps the bubble wide enough to read it, ${uiV2 ? 'UI v2' : 'classic'}`, async ({ page, baseURL }) => {
        const fixture = await openConversation(page, baseURL!, { uiV2, role: 'user', content: `Here is the flow:\n\n${fence(DIAGRAM)}` })
        try {
          const bubble = page.locator('.timeline .message--user').filter({ hasText: 'Here is the flow' })
          const viewer = bubble.getByRole('group', { name: 'Mermaid diagram' })
          await expect(viewer.locator('.mermaid-diagram > svg')).toBeVisible({ timeout: 30_000 })
          // A bubble sizes to its content, and a frame sized by its container
          // has none of its own, so the bubble shrank to the text beside it.
          // It takes its widest (88% up to 620 px, or 94% on a phone and in
          // UI v2), and the frame all of its content's width.
          const stack = (await page.locator('.timeline .message-stack').boundingBox())!
          expect((await bubble.boundingBox())!.width).toBeGreaterThanOrEqual(Math.min(stack.width * 0.88, 620) - 1)
          const content = (await bubble.locator('.message__content').boundingBox())!
          const frame = (await viewer.boundingBox())!
          expect(frame.width).toBeGreaterThanOrEqual(content.width - 1)
          expect(frame.width).toBeGreaterThan(200)
          const button = (await viewer.getByRole('button', { name: 'Expand diagram' }).boundingBox())!
          expect((await viewer.locator('.mermaid-viewer__toolbar').boundingBox())!.height).toBeLessThan(button.height * 2)
          expect((await viewer.locator('.mermaid-diagram > svg').boundingBox())!.width).toBeGreaterThan(frame.width / 2)
          if (uiV2) await expectDiagramRow(bubble)
        } finally {
          fixture.assertHealthy()
        }
      })
    }

    test('gives a pending message\'s diagram the bubble\'s width, UI v2', async ({ page, baseURL }) => {
      const state = createWorkspaceFixtureState()
      state.settings.values.previewFeatures = { uiV2: true }
      const session = state.sessions.find(({ id }) => id === SELECTED_SESSION_ID)!
      const fixture = await setupWorkspaceFixture(page, { baseUrl: baseURL!, state, knowledgeMode: 'hidden' })
      // The terminal takes the message, and Copilot has not logged it yet.
      await page.route('**/api/computers/*/sessions/*/messages', (route) => route.fulfill({ json: {
        session: { ...structuredClone(session), status: 'running', activity: 'Thinking', revision: (session.revision ?? 1) + 1 },
      } }))
      try {
        await page.goto('/')
        await page.getByRole('textbox', { name: 'Message', exact: true }).fill(`Here is the flow:\n\n${fence(DIAGRAM)}`)
        await page.getByRole('button', { name: 'Send message', exact: true }).click()
        const bubble = page.locator('.timeline .message--pending')
        await expect(bubble).toContainText('Pending in terminal')
        const viewer = bubble.getByRole('group', { name: 'Mermaid diagram' })
        await expect(viewer.locator('.mermaid-diagram > svg')).toBeVisible({ timeout: 30_000 })
        await expectDiagramRow(bubble)
        // The wider details beside it used to squeeze the frame into two rows.
        const button = (await viewer.getByRole('button', { name: 'Expand diagram' }).boundingBox())!
        expect((await viewer.locator('.mermaid-viewer__toolbar').boundingBox())!.height).toBeLessThan(button.height * 2)
      } finally {
        fixture.assertHealthy()
      }
    })
  })
}

/**
 * In UI v2 a sent message's details sit in a column beside its text; beside a
 * diagram they take a row of their own above it, and the diagram the bubble's
 * whole width.
 */
async function expectDiagramRow(bubble: Locator) {
  const inner = await bubble.evaluate((element) => {
    const style = getComputedStyle(element)
    return element.clientWidth - Number.parseFloat(style.paddingLeft) - Number.parseFloat(style.paddingRight)
  })
  const content = (await bubble.locator('.message__content').boundingBox())!
  const details = (await bubble.locator('.message__metadata').boundingBox())!
  expect(content.width).toBeGreaterThanOrEqual(inner - 1)
  expect(details.y + details.height).toBeLessThanOrEqual(content.y + 1)
}
