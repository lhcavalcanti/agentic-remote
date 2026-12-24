import { expect, test, type Locator, type Page } from '@playwright/test'
import type { ManagerSnapshot } from '../shared/manager'
import { PWA_UPDATE_EVENT } from '../src/pwa'
import {
  FIXTURE_NOW,
  PENDING_SESSION_ID,
  SELECTED_SESSION_ID,
  createWorkspaceFixtureState,
  fixtureComputers,
  setupWorkspaceFixture,
} from './workspace-fixtures'

// The update, settings and refused-move notices share a bar in the app's own
// layout: the full width of a phone, above its navigation, or the workspace's
// width on a desktop. Everything else lays out above it, so no control is
// ever under a notice, nor the keyboard's focus (WCAG 2.4.11).
const devices = [
  { name: 'phone', viewport: { width: 390, height: 844 }, hasTouch: true },
  // A phone on its side leaves the panes little height to give up.
  { name: 'short phone', viewport: { width: 667, height: 375 }, hasTouch: true },
  { name: 'desktop', viewport: { width: 1440, height: 900 }, hasTouch: false },
]

const studio = (id: string) => `fixture-studio:${id}`

type Box = { x: number; y: number; width: number; height: number }

async function bounds(locator: Locator): Promise<Box> {
  const box = await locator.boundingBox()
  if (!box) throw new Error('Expected a laid-out element')
  return box
}

function overlap(a: Box, b: Box) {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height
}

/**
 * Fails when any part of the control is under a bottom notice or off screen.
 * With `reveal`, the control is first scrolled into view, as a reader would.
 */
async function expectClearOfNotices(page: Page, control: Locator, name: string, reveal = false) {
  await expectInSight(control, name, reveal)
  const box = await bounds(control)
  const notices = page.locator('.update-toast')
  expect(await notices.count()).toBeGreaterThan(0)
  for (const notice of await notices.all()) {
    expect.soft(overlap(box, await bounds(notice)), `${name} is under ${await notice.innerText()}`).toBe(false)
  }
}

/** Fails when any part of the control is off screen, after revealing it with `reveal`. */
async function expectInSight(control: Locator, name: string, reveal = false) {
  if (reveal) {
    await control.scrollIntoViewIfNeeded()
    // A script can scroll a clipping box that a reader cannot.
    const clipped = await control.evaluate((element) => {
      const moved: string[] = []
      for (let node = element.parentElement; node; node = node.parentElement) {
        const { overflowY } = getComputedStyle(node)
        if (node.scrollTop > 0 && overflowY !== 'auto' && overflowY !== 'scroll') moved.push(node.className || node.tagName)
      }
      return moved
    })
    expect(clipped, `${name} is reachable only by scrolling a clipping box`).toEqual([])
  }
  // Whole-pixel scroll offsets may leave a fraction of a pixel out of sight.
  await expect(control, name).toBeInViewport({ ratio: 1 - 1 / (await bounds(control)).height })
  // Nor may anything of the app's own, such as a sticky heading, cover it.
  const covered = await control.evaluate((element) => {
    const { left, top, width, height } = element.getBoundingClientRect()
    const hit = document.elementFromPoint(left + width / 2, top + height / 2)
    return !hit || element.contains(hit) || hit.closest('.update-toast') ? undefined : (hit.className || hit.tagName)
  })
  expect(covered, `${name} is covered`).toBeUndefined()
}

/** Presses Tab, at most `limit` times, until `control` has the focus. */
async function tabTo(page: Page, control: Locator, limit = 12) {
  for (let press = 0; press < limit; press += 1) {
    if (await control.evaluate((element) => element === document.activeElement)) return
    await page.keyboard.press('Tab')
  }
  await expect(control).toBeFocused()
}

/** Scrolls the list, and whatever scrolls around it, to its start or end. */
async function scrollList(list: Locator, to: 'start' | 'end') {
  await list.evaluate((element, end) => {
    const nodes = [...element.querySelectorAll('*')]
    for (let node: Element | null = element; node; node = node.parentElement) nodes.push(node)
    for (const node of nodes) node.scrollTop = end ? node.scrollHeight : 0
  }, to === 'end')
}

function withReviewsCategory(state: ReturnType<typeof createWorkspaceFixtureState>) {
  state.sessionOrder.unread = []
  state.sessionCategories = {
    revision: 1,
    categories: [{ id: 'reviews', name: 'Reviews', collapsed: true, sessions: [studio(PENDING_SESSION_ID)] }],
  }
}

async function refuseCategoryMoves(page: Page) {
  await page.route('**/api/session-categories/move', (route) =>
    route.fulfill({ status: 500, json: { error: 'The hub could not save the categories.' } }))
}

/** Drags a session into Reviews by keyboard; with moves refused, a notice says so. */
async function moveIntoReviews(page: Page, list: Locator) {
  // Hovered long enough, the category opens onto its session; either drop
  // moves the session into it.
  const overReviews = page.getByRole('status')
    .filter({ hasText: /^Draft the weekly summary is over (the Reviews category|Review session recovery)\.$/ })
  await list.getByRole('button', { name: 'Reorder Draft the weekly summary', exact: true }).focus()
  await page.keyboard.press('Space')
  for (let step = 0; step < 10 && await overReviews.count() === 0; step += 1) {
    await page.keyboard.press('ArrowUp')
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  }
  await expect(overReviews).toHaveCount(1)
  await page.keyboard.press('Space')
  await expect(page.locator('.category-refusal-toast')).toContainText('Could not move Draft the weekly summary to Reviews')
}

/** Opens the session list, a layer of its own on a phone; returns how to put it away. */
async function openList(page: Page, ui: 'classic' | 'v2') {
  const opener = ui === 'v2'
    ? page.getByRole('navigation', { name: 'Phone navigation' }).getByRole('button', { name: 'Sessions', exact: true })
    : page.getByRole('button', { name: 'Open sessions', exact: true })
  const layered = await opener.isVisible()
  if (layered) await opener.click()
  const list = page.getByRole('navigation', { name: 'Sessions' })
  await expect(list.locator('.session-item').first()).toBeVisible()
  return {
    list,
    close: async () => {
      if (!layered) return
      if (ui === 'v2') await opener.click()
      else await page.locator('.sidebar__close').click()
    },
  }
}

/** Widens the session list as far as it goes. */
async function widenList(page: Page) {
  const resizer = page.getByRole('separator', { name: 'Resize sidebar' })
  // A narrow v2 window starts with the list folded into the rail.
  if (await resizer.isHidden()) await page.locator('.shell-rail__entry[title="Sessions"]').click()
  await resizer.focus()
  for (let press = 0; press < 12; press += 1) await page.keyboard.press('Shift+ArrowRight')
}

/** Moves a finger 60 px up from (x, y), as a reader scrolls on a touch screen. */
async function swipeUp(page: Page, x: number, y: number) {
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
  for (let step = 1; step <= 10; step += 1) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y - 6 * step }] })
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await cdp.detach()
}

async function screenshot(page: Page, name: string) {
  if (process.env.NOTICES_SCREENSHOT) {
    await page.screenshot({ animations: 'disabled', path: `${process.env.NOTICES_SCREENSHOT}-${name}.png` })
  }
}

for (const device of devices) {
  test.describe(`on a ${device.name}`, () => {
    test.use({ hasTouch: device.hasTouch, viewport: device.viewport })

    for (const ui of ['classic', 'v2'] as const) for (const appearance of ['graphite', 'light'] as const) {
      test(`keeps Send, the composer's actions and the list's last row clear of the bottom notices, in ${ui} ${appearance}`, async ({ page }, testInfo) => {
        const state = createWorkspaceFixtureState()
        if (ui === 'v2') state.settings.values.previewFeatures = { uiV2: true }
        withReviewsCategory(state)
        const fixture = await setupWorkspaceFixture(page, {
          baseUrl: testInfo.project.use.baseURL!, knowledgeMode: 'hidden', appearance, state,
        })
        await page.goto(fixture.url)
        const message = page.getByRole('textbox', { name: 'Message', exact: true })
        await expect(message).toBeVisible()
        await refuseCategoryMoves(page)
        try {
          await page.evaluate((event) => window.dispatchEvent(new CustomEvent(event, { detail: {} })), PWA_UPDATE_EVENT)
          const update = page.locator('.update-toast').filter({ hasText: 'An Agentic Remote update is ready.' })
          await expect(update).toBeVisible()

          // The list, on a phone a layer of its own.
          const opener = ui === 'v2'
            ? page.getByRole('navigation', { name: 'Phone navigation' }).getByRole('button', { name: 'Sessions', exact: true })
            : page.getByRole('button', { name: 'Open sessions', exact: true })
          if (await opener.isVisible()) await opener.click()
          const list = page.getByRole('navigation', { name: 'Sessions' })
          await expect(list.locator('.session-item').first()).toBeVisible()

          // A refused move stacks its notice above the update's.
          await moveIntoReviews(page, list)
          await expect(page.locator('.update-toast')).toHaveCount(2)

          // Scrolled to its end, the list's last row is in sight.
          const lastRow = list.locator('.session-item').last()
          await scrollList(list, 'end')
          await expectClearOfNotices(page, lastRow, 'the last row')
          await screenshot(page, `${device.name}-${ui}-${appearance}-list`)

          // Reached by keyboard from the top of the list, it is too.
          await scrollList(list, 'start')
          const lastOpen = lastRow.locator('.session-item__open')
          const rows = list.locator('.session-item')
          await rows.nth(await rows.count() - 2).locator('.session-item__open')
            .evaluate((element: HTMLElement) => element.focus({ preventScroll: true }))
          await tabTo(page, lastOpen)
          await expectClearOfNotices(page, lastOpen, 'the focused last row')

          // With the list put away on a phone, the message box's whole action row.
          if (device.hasTouch) {
            if (ui === 'v2') await opener.click()
            else await page.locator('.sidebar__close').click()
          }
          await message.fill('A synthetic message for the notice check.')
          const send = page.getByRole('button', { name: 'Send message', exact: true })
          await expectClearOfNotices(page, send, 'Send', true)
          for (const action of await page.locator('.composer-actions').getByRole('button').all()) {
            if (await action.isVisible()) await expectClearOfNotices(page, action, await action.getAttribute('aria-label') ?? 'an action', true)
          }
          await screenshot(page, `${device.name}-${ui}-${appearance}-composer`)

          // And tabbing onto Send from the message box keeps it in sight.
          await message.evaluate((element: HTMLElement) => element.focus({ preventScroll: true }))
          await tabTo(page, send, 20)
          await expectClearOfNotices(page, send, 'the focused Send')
        } finally {
          fixture.assertHealthy()
        }
      })
    }
  })
}

test.describe('on a desktop with Knowledge beside the conversation', () => {
  test.use({ viewport: { width: 1440, height: 900 } })

  for (const ui of ['classic', 'v2'] as const) test(`keeps Knowledge's actions clear of the update notice, in ${ui}`, async ({ page }, testInfo) => {
    const state = createWorkspaceFixtureState()
    if (ui === 'v2') state.settings.values.previewFeatures = { uiV2: true }
    const fixture = await setupWorkspaceFixture(page, { baseUrl: testInfo.project.use.baseURL!, knowledgeMode: 'docked', state })
    await page.goto(fixture.url)
    await expect(page.getByRole('textbox', { name: 'Message', exact: true })).toBeVisible()
    try {
      await page.evaluate((event) => window.dispatchEvent(new CustomEvent(event, { detail: {} })), PWA_UPDATE_EVENT)
      await expect(page.locator('.update-toast')).toBeVisible()
      const ask = page.getByRole('button', { name: 'Ask agent about file' })
      await expect(ask.first()).toBeVisible()
      for (const control of await ask.all()) {
        if (await control.isVisible()) await expectClearOfNotices(page, control, 'Ask agent about file')
      }
      expectAbove(await bounds(page.locator('.workspace .knowledge-panel').first()), await barBounds(page), 'Knowledge')
      await screenshot(page, `desktop-${ui}-knowledge`)
    } finally {
      fixture.assertHealthy()
    }
  })
})

async function openWorkspace(
  page: Page,
  baseUrl: string,
  ui: 'classic' | 'v2',
  prepare?: (state: ReturnType<typeof createWorkspaceFixtureState>) => void,
  { oracle = false, knowledgeMode = 'hidden' }: { oracle?: boolean | ManagerSnapshot; knowledgeMode?: 'hidden' | 'docked' } = {},
) {
  const state = createWorkspaceFixtureState()
  if (ui === 'v2') state.settings.values.previewFeatures = { uiV2: true }
  prepare?.(state)
  const fixture = await setupWorkspaceFixture(page, {
    baseUrl,
    knowledgeMode,
    state,
    ...(oracle === true ? { manager: { available: true, status: 'idle' as const, messages: [], queued: 0, managedSessions: [] } } : {}),
    ...(typeof oracle === 'object' ? { manager: oracle } : {}),
  })
  await page.goto(fixture.url)
  await expect(page.getByRole('textbox', { name: 'Message', exact: true })).toBeVisible()
  return fixture
}

// Several screens tall, so Oracle's transcript scrolls.
function longOracleConversation(): ManagerSnapshot {
  const start = Date.parse(FIXTURE_NOW) - 60 * 60_000
  return {
    available: true,
    status: 'idle',
    messages: Array.from({ length: 24 }, (_, index) => ({
      id: `notice-${index}`,
      role: index % 2 ? 'assistant' as const : 'user' as const,
      content: index % 2
        ? `Checked the sessions. ${'The plan is on track and its checks pass. '.repeat(8)}`
        : `What changed in round ${index / 2 + 1}?`,
      createdAt: new Date(start + index * 60_000).toISOString(),
    })),
    queued: 0,
    managedSessions: [],
  }
}

async function openOracle(page: Page, ui: 'classic' | 'v2', { dock = false } = {}) {
  if (ui === 'v2' && (page.viewportSize()?.width ?? 0) > 960) {
    // v2's desktop keeps Oracle in the workspace's side panel.
    const tab = page.getByRole('tab', { name: 'Oracle' })
    if (!await tab.isVisible()) await page.getByRole('button', { name: 'Show side panel' }).click()
    await tab.click()
  } else if (ui === 'v2') {
    await page.getByRole('navigation', { name: 'Phone navigation' }).getByRole('button', { name: 'Oracle', exact: true }).click()
  } else {
    await page.locator('main').getByRole('button', { name: /^Oracle/ }).first().click()
  }
  if (dock) {
    await page.getByRole('button', { name: 'Dock Oracle', exact: true }).click()
    await expect(page.locator('#oracle-panel')).toHaveAttribute('data-placement', 'docked')
  }
  const transcript = page.getByRole('list', { name: 'Oracle conversation' })
  await expect(transcript).toBeVisible()
  return transcript
}

async function expectOracleFollowsWhenNoticeArrives(page: Page, transcript: Locator) {
  const distanceFromEnd = () => transcript.evaluate((element) =>
    element.scrollHeight - element.scrollTop - element.clientHeight)
  expect(await transcript.evaluate((element) => element.scrollHeight > element.clientHeight)).toBe(true)
  await expect.poll(distanceFromEnd).toBeLessThanOrEqual(1)
  await showUpdate(page)
  // Most layouts shorten the transcript; a short phone scrolls Oracle whole.
  await expect(page.locator('.app-shell')).toHaveClass(/app-shell--bottom-notices/)
  await expect.poll(distanceFromEnd, "Oracle's transcript keeps following its latest message").toBeLessThanOrEqual(1)
  await expect(page.locator('#oracle-panel').getByRole('button', { name: 'Scroll to latest' })).toHaveCount(0)
}

/** Focuses the topmost control wholly in sight in `scroller`, the one a pin to its end would push out. */
async function focusTopmostControl(page: Page, scroller: Locator) {
  const focused = await scroller.evaluate((element) => {
    const sight = element.getBoundingClientRect()
    const controls = [...element.querySelectorAll<HTMLElement>('a[href], button, [tabindex="0"]')]
      .filter((control) => {
        const box = control.getBoundingClientRect()
        return box.height > 0 && box.top >= sight.top && box.bottom <= sight.bottom
      })
    controls[0]?.setAttribute('data-probe-focus', '')
    controls[0]?.focus({ preventScroll: true })
    return controls.length
  })
  expect(focused, 'a control in sight in the transcript').toBeGreaterThan(0)
  const control = page.locator('[data-probe-focus]')
  await expect(control).toBeFocused()
  return control
}

async function showUpdate(page: Page) {
  await page.evaluate((event) => window.dispatchEvent(new CustomEvent(event, { detail: {} })), PWA_UPDATE_EVENT)
  await expect(page.locator('.update-toast')).toBeVisible()
}

for (const ui of ['classic', 'v2'] as const) {
  for (const device of devices) {
    test.describe(`on a ${device.name}`, () => {
      test.use({ hasTouch: device.hasTouch, viewport: device.viewport })

      test(`keeps the focused last row in sight when a notice arrives, in ${ui}`, async ({ page }, testInfo) => {
        const fixture = await openWorkspace(page, testInfo.project.use.baseURL!, ui)
        try {
          const opener = ui === 'v2'
            ? page.getByRole('navigation', { name: 'Phone navigation' }).getByRole('button', { name: 'Sessions', exact: true })
            : page.getByRole('button', { name: 'Open sessions', exact: true })
          if (await opener.isVisible()) await opener.click()
          const list = page.getByRole('navigation', { name: 'Sessions' })
          const lastOpen = list.locator('.session-item').last().locator('.session-item__open')
          await scrollList(list, 'end')
          await lastOpen.focus()
          await expect(lastOpen).toBeInViewport({ ratio: 1 })
          await showUpdate(page)
          await expect(lastOpen).toBeFocused()
          await expectClearOfNotices(page, lastOpen, 'the focused last row')
        } finally {
          fixture.assertHealthy()
        }
      })

      // Only the short phone's fixture transcript overflows.
      if (device.name === 'short phone') test(`keeps following the latest message when a notice arrives, in ${ui}`, async ({ page }, testInfo) => {
        const fixture = await openWorkspace(page, testInfo.project.use.baseURL!, ui)
        try {
          const timeline = page.locator('.timeline')
          const distanceFromEnd = () => timeline.evaluate((element) =>
            element.scrollHeight - element.scrollTop - element.clientHeight)
          expect(await timeline.evaluate((element) => element.scrollHeight > element.clientHeight)).toBe(true)
          await expect.poll(distanceFromEnd).toBeLessThanOrEqual(1)
          await showUpdate(page)
          await expect(page.locator('.app-shell')).toHaveClass(/app-shell--bottom-notices/)
          expect(await distanceFromEnd()).toBeLessThanOrEqual(1)
        } finally {
          fixture.assertHealthy()
        }
      })

      // Following the transcript must not scroll the focus out of it.
      if (device.name === 'phone') test(`keeps a focused control in the transcript in sight when a notice arrives, in ${ui}`, async ({ page }, testInfo) => {
        // A link in every paragraph puts one near the top of any screenful.
        let state!: ReturnType<typeof createWorkspaceFixtureState>
        const fixture = await openWorkspace(page, testInfo.project.use.baseURL!, ui, (prepared) => {
          state = prepared
          const reply = prepared.sessions[0].messages.at(-1)!
          for (let part = 1; part <= 16; part += 1) {
            reply.content += `\n\nSee [part ${part}](https://example.com/field-guide/${part}) of the field guide.`
          }
        })
        try {
          const timeline = page.locator('.timeline')
          expect(await timeline.evaluate((element) => element.scrollHeight > element.clientHeight)).toBe(true)
          await expect.poll(() => timeline.evaluate((element) =>
            element.scrollHeight - element.scrollTop - element.clientHeight)).toBeLessThanOrEqual(1)
          const control = await focusTopmostControl(page, timeline)
          await showUpdate(page)
          await expect(page.locator('.app-shell')).toHaveClass(/app-shell--bottom-notices/)
          await expect(control).toBeFocused()
          await expectClearOfNotices(page, control, 'the focused control in the transcript')
          // Nor does the next update to the session, which keeps it following.
          await expect.poll(() => state.eventSockets.size).toBeGreaterThan(0)
          const session = state.sessions[0]
          session.messages.push({ id: 'streamed', role: 'assistant', content: `Streaming. ${'More of the reply arrives. '.repeat(20)}`, createdAt: FIXTURE_NOW })
          fixture.emit({ type: 'session.upserted', session: { ...structuredClone(session), revision: (session.revision ?? 1) + 1, updatedAt: FIXTURE_NOW } })
          await expect(timeline).toContainText('More of the reply arrives.')
          await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
          await expect(control).toBeFocused()
          await expectClearOfNotices(page, control, 'the focused control in the transcript after an update')
        } finally {
          fixture.assertHealthy()
        }
      })

      if (device.hasTouch) test(`keeps the session's last action clear of a notice, in ${ui}`, async ({ page }, testInfo) => {
        const fixture = await openWorkspace(page, testInfo.project.use.baseURL!, ui)
        try {
          await showUpdate(page)
          await page.locator('.conversation-header').getByRole('button', { name: 'Session actions', exact: true }).click()
          const actions = page.locator('.conversation-header .session-actions__panel').getByRole('button')
          await expect(actions.first()).toBeVisible()
          const last = actions.last()
          await expectClearOfNotices(page, last, `${await last.innerText()}`, true)
        } finally {
          fixture.assertHealthy()
        }
      })

      // A dialog covers the app, so the notices give way to it until it closes.
      if (device.hasTouch) test(`keeps a dialog's controls clear of the notices, in ${ui}`, async ({ page }, testInfo) => {
        const fixture = await openWorkspace(page, testInfo.project.use.baseURL!, ui)
        try {
          await showUpdate(page)
          await page.locator('.conversation-header').getByRole('button', { name: 'Session actions', exact: true }).click()
          await page.locator('.conversation-header .session-actions__panel')
            .getByRole('button', { name: 'Rename session', exact: true }).click()
          const dialog = page.getByRole('dialog', { name: 'Rename session' })
          await expect(dialog).toBeVisible()
          // It takes the whole screen, the bar's and the navigation's rows too,
          // so a taller dialog has all of it.
          const backdrop = await bounds(page.locator('.dialog-backdrop'))
          const viewport = page.viewportSize()!
          expect(backdrop.y, "the dialog's backdrop starts at the top").toBeCloseTo(0, 0)
          expect(backdrop.y + backdrop.height, "the dialog's backdrop reaches the bottom").toBeCloseTo(viewport.height, 0)
          for (const control of [dialog.getByRole('textbox'), dialog.getByRole('button', { name: 'Rename session', exact: true })]) {
            await expect(control).toBeInViewport()
            const reached = await control.evaluate((element) => {
              const box = element.getBoundingClientRect()
              const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)
              return hit !== null && element.contains(hit)
            })
            expect(reached, `${await control.getAttribute('aria-label') ?? await control.innerText()} is under something`).toBe(true)
          }
          await expect(page.locator('.update-toast')).toBeHidden()
          await page.keyboard.press('Escape')
          await expect(dialog).toBeHidden()
          await expect(page.locator('.update-toast')).toBeVisible()
        } finally {
          fixture.assertHealthy()
        }
      })

      // Classic App settings is a dialog, which the notices wait behind, so it
      // reports a refused setting itself.
      if (ui === 'classic') test('reports a refused setting inside App settings, in classic', async ({ page }, testInfo) => {
        const fixture = await openWorkspace(page, testInfo.project.use.baseURL!, ui)
        try {
          // Below 961 px the button is in the sessions drawer.
          if (device.viewport.width <= 960) await page.getByRole('button', { name: 'Open sessions', exact: true }).click()
          await page.getByRole('button', { name: 'App settings', exact: true }).click()
          const settings = page.getByRole('dialog', { name: 'App settings', exact: true })
          await settings.getByRole('button', { name: /^Interface/ }).click()
          await page.route('**/api/settings', (route) => route.request().method() === 'PATCH'
            ? route.fulfill({ status: 400, json: { error: 'Appearance light is not allowed here' } })
            : route.fallback())
          await settings.getByRole('radio', { name: 'Light appearance' }).check({ force: true })
          const notice = settings.getByRole('alert').filter({ hasText: 'Appearance wasn’t saved: Appearance light is not allowed here' })
          await expect(notice).toBeVisible()
          await expect(notice).toBeInViewport({ ratio: 1 })
          expect(await notice.evaluate((element) => {
            const box = element.getBoundingClientRect()
            return element.contains(document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2))
          }), 'the refusal in App settings is under something').toBe(true)
          await screenshot(page, `${device.name}-classic-settings-refusal`)
          await notice.getByRole('button', { name: 'Dismiss settings notice' }).click()
          await expect(settings.getByText(/wasn’t saved/)).toHaveCount(0)
          // The focus stays in the dialog, where the dismissed notice was.
          expect(await settings.evaluate((dialog) => dialog.contains(document.activeElement)),
            'the focus after dismissing the notice').toBe(true)
          await page.keyboard.press('Escape')
          await expect(settings).toBeHidden()
          await expect(page.locator('.settings-toast')).toHaveCount(0)
        } finally {
          fixture.assertHealthy()
        }
      })

      if (device.hasTouch) test(`keeps Oracle's Send clear of the stacked notices, in ${ui}`, async ({ page }, testInfo) => {
        const fixture = await openWorkspace(page, testInfo.project.use.baseURL!, ui, withReviewsCategory, { oracle: true })
        await refuseCategoryMoves(page)
        try {
          await showUpdate(page)
          const { list, close } = await openList(page, ui)
          await moveIntoReviews(page, list)
          await close()
          if (ui === 'v2') {
            await page.getByRole('navigation', { name: 'Phone navigation' }).getByRole('button', { name: 'Oracle', exact: true }).click()
          } else {
            await page.locator('main').getByRole('button', { name: /^Oracle/ }).first().click()
          }
          const panel = page.locator('#oracle-panel')
          await panel.getByRole('textbox', { name: 'Message Oracle' }).fill('A synthetic question for the notice check.')
          await expect(page.locator('.update-toast')).toHaveCount(2)
          await expectClearOfNotices(page, panel.getByRole('button', { name: /^Send/ }), 'Oracle Send', true)
          // Short of room, the panel scrolls rather than pile its parts up.
          expect(
            overlap(await bounds(panel.getByRole('heading', { name: 'Ask about your sessions' })), await bounds(panel.locator('.manager-composer'))),
            "Oracle's welcome runs into its message box",
          ).toBe(false)
          await screenshot(page, `${device.name}-${ui}-oracle`)
        } finally {
          fixture.assertHealthy()
        }
      })

      test(`keeps Oracle's transcript following its latest message when a notice arrives, in ${ui}`, async ({ page }, testInfo) => {
        const fixture = await openWorkspace(page, testInfo.project.use.baseURL!, ui, undefined, { oracle: longOracleConversation() })
        try {
          await expectOracleFollowsWhenNoticeArrives(page, await openOracle(page, ui))
        } finally {
          fixture.assertHealthy()
        }
      })

      // Nor may following Oracle's transcript scroll the focus out of it.
      if (device.name === 'phone') test(`keeps a focused control in Oracle's transcript in sight when a notice arrives, in ${ui}`, async ({ page }, testInfo) => {
        // A link in every short paragraph puts one near the top of any screenful.
        const conversation = longOracleConversation()
        for (const message of conversation.messages) {
          if (message.role === 'assistant') {
            message.content = Array.from({ length: 4 }, (_, part) =>
              `See [step ${part + 1}](https://example.com/plan/${message.id}/${part + 1}).`).join('\n\n')
          }
        }
        const fixture = await openWorkspace(page, testInfo.project.use.baseURL!, ui, undefined, { oracle: conversation })
        try {
          const transcript = await openOracle(page, ui)
          await expect.poll(() => transcript.evaluate((element) =>
            element.scrollHeight - element.scrollTop - element.clientHeight)).toBeLessThanOrEqual(1)
          const control = await focusTopmostControl(page, transcript)
          await showUpdate(page)
          await expect(page.locator('.app-shell')).toHaveClass(/app-shell--bottom-notices/)
          await expect(control).toBeFocused()
          await expectClearOfNotices(page, control, "the focused control in Oracle's transcript")
          // Nor does a reply that streams in after it.
          fixture.emit({ type: 'manager.delta', messageId: 'streamed', content: `Streaming. ${'More of the reply arrives. '.repeat(20)}` })
          await expect(transcript).toContainText('More of the reply arrives.')
          await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
          await expect(control).toBeFocused()
          await expectClearOfNotices(page, control, "the focused control in Oracle's transcript after a streamed reply")
        } finally {
          fixture.assertHealthy()
        }
      })

      if (ui === 'classic' && device.name === 'desktop') test("keeps docked Oracle's transcript following its latest message when a notice arrives, in classic", async ({ page }, testInfo) => {
        const fixture = await openWorkspace(page, testInfo.project.use.baseURL!, ui, undefined, { oracle: longOracleConversation() })
        try {
          await expectOracleFollowsWhenNoticeArrives(page, await openOracle(page, ui, { dock: true }))
        } finally {
          fixture.assertHealthy()
        }
      })

      // A scroll the reader did not make, such as the event for a pin that
      // lands after the reply grew again, or the browser's scroll anchoring,
      // once read as the reader leaving the end.
      if (device.name === 'desktop') for (const notice of [false, true]) test(`keeps Oracle following a streaming reply after a draft, ${notice ? 'under a notice' : 'with no notice'}, in ${ui}`, async ({ page }, testInfo) => {
        const fixture = await openWorkspace(page, testInfo.project.use.baseURL!, ui, undefined, { oracle: longOracleConversation() })
        try {
          if (notice) await showUpdate(page)
          const transcript = await openOracle(page, ui)
          const panel = page.locator('#oracle-panel')
          const message = panel.getByRole('textbox', { name: 'Message Oracle' })
          const distanceFromEnd = () => transcript.evaluate((element) =>
            element.scrollHeight - element.scrollTop - element.clientHeight)
          // Each round failed about half the time.
          for (let round = 0; round < 6; round += 1) {
            await message.fill(Array.from({ length: 12 }, (_, line) => `Line ${line + 1} of a draft.`).join('\n'))
            await panel.locator('button, a[href], textarea, [tabindex="0"]').first().focus()
            for (let stop = 0; stop < 80 && !await message.evaluate((element) => element === document.activeElement); stop += 1) {
              await page.keyboard.press('Tab')
            }
            await message.fill('')
            await transcript.evaluate((element) => { element.scrollTop = element.scrollHeight })
            await expect.poll(distanceFromEnd).toBeLessThanOrEqual(1)
            const id = `streamed-${round}`
            let reply = ''
            for (let delta = 0; delta < 8; delta += 1) {
              reply += `Part ${delta + 1} of the reply, ${'which keeps on growing as it streams in. '.repeat(3)}\n\n`
              fixture.emit({ type: 'manager.delta', messageId: id, content: reply })
            }
            await expect(transcript.getByText('Part 8 of the reply').last()).toBeVisible()
            await expect.poll(distanceFromEnd, `round ${round + 1}: the transcript stays at the reply's end`).toBeLessThanOrEqual(1)
            await expect(panel.getByRole('button', { name: 'Scroll to latest' })).toHaveCount(0)
            fixture.emit({ type: 'manager.message', message: { id, role: 'assistant', content: reply, createdAt: FIXTURE_NOW } })
          }
        } finally {
          fixture.assertHealthy()
        }
      })
    })
  }
}

/** Where the bar lies, after checking it is one. */
async function barBounds(page: Page) {
  await expect(page.locator('.app-shell')).toHaveClass(/app-shell--bottom-notices/)
  return bounds(page.locator('.bottom-notices'))
}

/** The bottom edges of the rail and the list, which a desktop's bar leaves be. */
async function navigationBottoms(page: Page) {
  return page.locator('.sidebar, .shell-rail').evaluateAll((elements) => elements
    .filter((element) => element.getClientRects().length > 0)
    .map((element) => `${element.classList[0]} ends at ${Math.round(element.getBoundingClientRect().bottom)}`))
}

function expectAbove(pane: Box, bar: Box, name: string) {
  expect(pane.y + pane.height, `${name} ends above the bar`).toBeLessThanOrEqual(bar.y + 0.5)
}

// On a desktop the bar takes the workspace's width: the rail and the list
// keep their full height, and the conversation and any pane beside it end
// above the bar.
for (const ui of ['classic', 'v2'] as const) {
  test.describe('on a desktop', () => {
    test.use({ viewport: { width: 1440, height: 900 } })

    test(`lays the bar out under the workspace alone, in ${ui}`, async ({ page }, testInfo) => {
      const fixture = await openWorkspace(page, testInfo.project.use.baseURL!, ui)
      try {
        const before = await navigationBottoms(page)
        expect(before.length).toBeGreaterThan(0)
        await showUpdate(page)
        const bar = await barBounds(page)
        expect(await navigationBottoms(page)).toEqual(before)
        const workspace = await bounds(page.locator('.app-shell > .workspace'))
        expect(bar.x, 'the bar starts where the workspace does').toBeCloseTo(workspace.x, 0)
        expect(bar.x + bar.width, 'the bar reaches the window edge').toBeCloseTo(1440, 0)
        expect(bar.y + bar.height, 'the bar ends at the window bottom').toBeCloseTo(900, 0)
        expectAbove(workspace, bar, 'the workspace')
        await page.getByRole('textbox', { name: 'Message', exact: true }).fill('A synthetic message for the notice check.')
        await expectClearOfNotices(page, page.getByRole('button', { name: 'Send message', exact: true }), 'Send', true)
        await screenshot(page, `desktop-${ui}-panes`)
        // Gone, it gives the workspace its height back.
        await page.getByRole('button', { name: 'Dismiss update', exact: true }).click()
        await expect(page.locator('.app-shell')).not.toHaveClass(/app-shell--bottom-notices/)
        expect(Math.round((await bounds(page.locator('.app-shell > .workspace'))).height)).toBe(900)
      } finally {
        fixture.assertHealthy()
      }
    })

    if (ui === 'v2') test("keeps the side panel's Oracle above the bar, in v2", async ({ page }, testInfo) => {
      const fixture = await openWorkspace(page, testInfo.project.use.baseURL!, ui, undefined, { oracle: longOracleConversation() })
      try {
        await openOracle(page, ui)
        await showUpdate(page)
        const bar = await barBounds(page)
        expectAbove(await bounds(page.locator('.workspace > .side-panel')), bar, 'the side panel')
        expect(bar.x + bar.width, 'the bar reaches under the side panel').toBeCloseTo(1440, 0)
        const oracle = page.locator('#oracle-panel')
        await oracle.getByRole('textbox', { name: 'Message Oracle' }).fill('A synthetic question for the notice check.')
        await expectClearOfNotices(page, oracle.getByRole('button', { name: /^Send/ }), 'Oracle Send', true)
        await screenshot(page, 'desktop-v2-side-pane')
      } finally {
        fixture.assertHealthy()
      }
    })

    if (ui === 'classic') test('keeps docked Oracle above the bar, which reaches under it, in classic', async ({ page }, testInfo) => {
      const fixture = await openWorkspace(page, testInfo.project.use.baseURL!, ui, undefined, { oracle: longOracleConversation() })
      try {
        await openOracle(page, ui, { dock: true })
        const oracle = page.locator('#oracle-panel')
        await showUpdate(page)
        const bar = await barBounds(page)
        expect(bar.x, 'the bar starts where the workspace does').toBeCloseTo((await bounds(page.locator('.app-shell > .workspace'))).x, 0)
        expect(bar.x + bar.width, 'the bar reaches under Oracle').toBeCloseTo(1440, 0)
        expectAbove(await bounds(oracle), bar, 'docked Oracle')
        expectAbove(await bounds(page.locator('.app-shell > .workspace')), bar, 'the workspace')
        await oracle.getByRole('textbox', { name: 'Message Oracle' }).fill('A synthetic question for the notice check.')
        await expectClearOfNotices(page, oracle.getByRole('button', { name: /^Send/ }), 'Oracle Send', true)
        await screenshot(page, 'desktop-classic-docked-oracle')
      } finally {
        fixture.assertHealthy()
      }
    })

    if (ui === 'classic') test('ends floating Oracle above the bar with the whole of its resize handle, in classic', async ({ page }, testInfo) => {
      const fixture = await openWorkspace(page, testInfo.project.use.baseURL!, ui, undefined, { oracle: true })
      try {
        await page.locator('main').getByRole('button', { name: /^Oracle/ }).first().click()
        const oracle = page.locator('#oracle-panel')
        await expect(oracle).toBeVisible()
        await expect(oracle).not.toHaveAttribute('data-placement', 'docked')
        await showUpdate(page)
        const bar = await barBounds(page)
        const panel = await bounds(oracle)
        expect(panel.y, 'Oracle still starts at the top').toBeCloseTo(0, 0)
        expectAbove(panel, bar, 'floating Oracle')
        // The handle straddles the panel's left edge; probe its outer half.
        const hit = await page.evaluate(({ x, y }) =>
          Boolean(document.elementFromPoint(x, y)?.closest('.oracle-resizer')), { x: panel.x - 2, y: panel.y + panel.height / 2 })
        expect(hit, 'the outer half of the resize handle takes the pointer').toBe(true)
        await oracle.getByRole('textbox', { name: 'Message Oracle' }).fill('A synthetic question for the notice check.')
        await expectClearOfNotices(page, oracle.getByRole('button', { name: /^Send/ }), 'Oracle Send', true)
        await screenshot(page, 'desktop-classic-floating-oracle')
      } finally {
        fixture.assertHealthy()
      }
    })
  })

  test.describe('on a narrow desktop with a wide list', () => {
    test.use({ viewport: { width: 961, height: 800 } })

    test(`keeps the list full height beside the bar, in ${ui}`, async ({ page }, testInfo) => {
      const fixture = await openWorkspace(page, testInfo.project.use.baseURL!, ui)
      try {
        await widenList(page)
        await showUpdate(page)
        const bar = await barBounds(page)
        const sidebar = await bounds(page.locator('.sidebar'))
        expect(sidebar.y + sidebar.height, 'the list ends at the window bottom').toBeCloseTo(800, 0)
        expect(bar.x, 'the bar keeps clear of the list').toBeGreaterThanOrEqual(sidebar.x + sidebar.width - 0.5)
        const list = page.getByRole('navigation', { name: 'Sessions' })
        await scrollList(list, 'end')
        await expectClearOfNotices(page, list.locator('.session-item').last(), 'the last row')
        for (const rail of await page.locator('.shell-rail').all()) {
          if (!await rail.isVisible()) continue
          const box = await bounds(rail)
          expect(box.y + box.height, 'the rail ends at the window bottom').toBeCloseTo(800, 0)
        }
      } finally {
        fixture.assertHealthy()
      }
    })
  })
}

// On a phone the bar takes the full width, above v2's navigation.
test.describe('on a phone', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } })

  for (const ui of ['classic', 'v2'] as const) test(`lays the bar out across the screen, the app above it, in ${ui}`, async ({ page }, testInfo) => {
    const fixture = await openWorkspace(page, testInfo.project.use.baseURL!, ui, withReviewsCategory)
    await refuseCategoryMoves(page)
    try {
      await stackNotices(page, ui)
      const bar = await barBounds(page)
      expect(bar.x).toBeCloseTo(0, 0)
      expect(bar.width).toBeCloseTo(390, 0)
      expect(bar.height, 'the bar takes at most 40% of the screen').toBeLessThanOrEqual(844 * 0.4 + 1)
      expectAbove(await bounds(page.locator('.app-shell > .workspace')), bar, 'the workspace')
      if (ui === 'v2') {
        const nav = await bounds(page.getByRole('navigation', { name: 'Phone navigation' }))
        expect(bar.y + bar.height, 'the bar ends above the navigation').toBeLessThanOrEqual(nav.y + 0.5)
      } else {
        expect(bar.y + bar.height, 'the bar ends at the screen bottom').toBeCloseTo(844, 0)
      }
      // The list and Oracle, layers of their own, end above it too.
      const { list, close } = await openList(page, ui)
      expectAbove(await bounds(page.locator('.app-shell > .sidebar')), bar, 'the list')
      await scrollList(list, 'end')
      await expectClearOfNotices(page, list.locator('.session-item').last(), 'the last row')
      await close()
      await screenshot(page, `phone-${ui}-bar`)
    } finally {
      fixture.assertHealthy()
    }
  })
})


test.describe('on a v2 phone with the Settings page open', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } })

  test('keeps the page and the phone navigation clear of the notices', async ({ page }, testInfo) => {
    const fixture = await openWorkspace(page, testInfo.project.use.baseURL!, 'v2')
    try {
      const nav = page.getByRole('navigation', { name: 'Phone navigation' })
      await nav.getByRole('button', { name: 'Settings', exact: true }).click()
      await expect(page.getByRole('main', { name: 'App settings' })).toBeVisible()
      await showUpdate(page)
      for (const button of await nav.getByRole('button').all()) {
        await expectClearOfNotices(page, button, `${await button.getAttribute('aria-label') ?? await button.innerText()} in the navigation`)
      }
      const surface = await bounds(page.locator('.v2-settings-surface'))
      for (const notice of await page.locator('.update-toast').all()) {
        expect(surface.y + surface.height, 'the Settings page ends above the notices').toBeLessThanOrEqual((await bounds(notice)).y)
      }
      await screenshot(page, 'phone-v2-settings')
    } finally {
      fixture.assertHealthy()
    }
  })
})

/** Shows the update notice and, above it, a refused move's. */
async function stackNotices(page: Page, ui: 'classic' | 'v2') {
  await showUpdate(page)
  const { list, close } = await openList(page, ui)
  await moveIntoReviews(page, list)
  await close()
  await expect(page.locator('.update-toast')).toHaveCount(2)
  // The refusal, the newer and the more urgent, comes first.
  const refusal = await bounds(page.locator('.category-refusal-toast'))
  const update = await bounds(page.locator('.update-toast').filter({ hasText: 'An Agentic Remote update is ready.' }))
  expect(refusal.y, 'the refusal sits above the update').toBeLessThan(update.y)
}

// A phone on its side keeps little height beside the stacked notices; what
// is left still reaches every control.
test.describe('on a short phone with the notices stacked', () => {
  test.use({ hasTouch: true, viewport: { width: 667, height: 375 } })

  // The conversation's header and timeline give way before its message box.
  for (const ui of ['classic', 'v2'] as const) test(`keeps Send in sight, without a scroll, as the notices arrive, in ${ui}`, async ({ page }, testInfo) => {
    const fixture = await openWorkspace(page, testInfo.project.use.baseURL!, ui, withReviewsCategory)
    await refuseCategoryMoves(page)
    try {
      const send = page.getByRole('button', { name: 'Send message', exact: true })
      await expectInSight(send, 'Send before the notices')
      await showUpdate(page)
      await expectClearOfNotices(page, send, 'Send beside the update notice')
      await stackNotices(page, ui)
      await expectClearOfNotices(page, send, 'Send beside the stacked notices')
      await screenshot(page, `short-phone-${ui}-send`)
    } finally {
      fixture.assertHealthy()
    }
  })

  // A reader who scrolled the conversation up and then opens another session
  // starts that one at its message box. (One waiting on a request opens at
  // the request instead.)
  for (const ui of ['classic', 'v2'] as const) test(`keeps Send in sight, without a scroll, in a session opened after scrolling up, in ${ui}`, async ({ page }, testInfo) => {
    const fixture = await openWorkspace(page, testInfo.project.use.baseURL!, ui)
    try {
      const send = page.getByRole('button', { name: 'Send message', exact: true })
      await showUpdate(page)
      await expectClearOfNotices(page, send, 'Send beside the update notice')
      const conversation = page.locator('main.conversation')
      await conversation.evaluate((element) => { element.scrollTop = 0 })
      await expect.poll(() => conversation.evaluate((element) => element.scrollTop)).toBe(0)
      const { list } = await openList(page, ui)
      const other = list.locator('.session-item:not(.session-item--active) .session-item__open[aria-label*=", Idle, "]').first()
      const title = (await other.locator('strong').first().innerText()).trim()
      await other.click()
      await expect(page.locator('.conversation-header')).toContainText(title)
      await expect(page.getByRole('navigation', { name: 'Sessions' }).locator('.session-item--active')).toContainText(title)
      await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
      await expectClearOfNotices(page, send, 'Send in the session opened next')
    } finally {
      fixture.assertHealthy()
    }
  })

  // Following the conversation's end holds short of scrolling a focused header
  // control out, and goes on to the message box once the focus leaves it. The
  // classic conversation fits beside one notice here, so only v2's scrolls.
  test('keeps a focused header control in sight, then Send once the focus leaves it, in v2', async ({ page }, testInfo) => {
    const fixture = await openWorkspace(page, testInfo.project.use.baseURL!, 'v2')
    try {
      const actions = page.locator('.conversation-header').getByRole('button', { name: 'Session actions', exact: true })
      await actions.focus()
      await showUpdate(page)
      const conversation = page.locator('main.conversation')
      expect(await conversation.evaluate((element) => element.scrollHeight > element.clientHeight)).toBe(true)
      await expect(actions).toBeFocused()
      await expectClearOfNotices(page, actions, 'the focused session actions')
      await actions.blur()
      // A little less height, as the keyboard or the window takes.
      await page.setViewportSize({ width: 667, height: 355 })
      await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
      const send = page.getByRole('button', { name: 'Send message', exact: true })
      await expectClearOfNotices(page, send, 'Send once the focus left the header')
    } finally {
      fixture.assertHealthy()
    }
  })

  for (const ui of ['classic', 'v2'] as const) test(`keeps Knowledge's Add to draft in reach, in ${ui}`, async ({ page }, testInfo) => {
    const state = createWorkspaceFixtureState()
    if (ui === 'v2') state.settings.values.previewFeatures = { uiV2: true }
    withReviewsCategory(state)
    // On a phone, docked Knowledge takes the conversation's place.
    const fixture = await setupWorkspaceFixture(page, { baseUrl: testInfo.project.use.baseURL!, knowledgeMode: 'docked', state })
    await page.goto(fixture.url)
    await refuseCategoryMoves(page)
    try {
      const add = page.locator('.knowledge-reader__context').getByRole('button', { name: 'Ask agent about file' })
      await expect(add).toBeVisible()
      await expectInSight(add, 'Add to draft before the notices', true)
      await stackNotices(page, ui)
      await expectClearOfNotices(page, add, 'Add to draft', true)
      await screenshot(page, `short-phone-${ui}-knowledge`)
    } finally {
      fixture.assertHealthy()
    }
  })

  for (const ui of ['classic', 'v2'] as const) test(`keeps the reader's place in Knowledge when the notices go, in ${ui}`, async ({ page }, testInfo) => {
    const state = createWorkspaceFixtureState()
    if (ui === 'v2') state.settings.values.previewFeatures = { uiV2: true }
    withReviewsCategory(state)
    const fixture = await setupWorkspaceFixture(page, { baseUrl: testInfo.project.use.baseURL!, knowledgeMode: 'docked', state })
    await page.goto(fixture.url)
    await refuseCategoryMoves(page)
    try {
      await stackNotices(page, ui)
      const last = page.locator('.knowledge-reader').getByText('Continue with the')
      await last.scrollIntoViewIfNeeded()
      await expect(last).toBeInViewport()
      await page.getByRole('button', { name: 'Dismiss category error' }).click()
      await page.getByRole('button', { name: 'Dismiss update' }).click()
      await expect(page.locator('.update-toast')).toHaveCount(0)
      await expect(last, 'the passage read before the notices went').toBeInViewport()
    } finally {
      fixture.assertHealthy()
    }
  })

  test('keeps every Settings category in reach, in v2', async ({ page }, testInfo) => {
    const fixture = await openWorkspace(page, testInfo.project.use.baseURL!, 'v2', withReviewsCategory)
    await refuseCategoryMoves(page)
    try {
      await stackNotices(page, 'v2')
      await page.getByRole('navigation', { name: 'Phone navigation' }).getByRole('button', { name: 'Settings', exact: true }).click()
      await expect(page.getByRole('main', { name: 'App settings' })).toBeVisible()
      const categories = page.locator('.v2-settings-page .settings-navigation').getByRole('button')
      expect(await categories.count()).toBeGreaterThan(1)
      for (const category of await categories.all()) {
        await expectClearOfNotices(page, category, `${(await category.innerText()).split('\n')[0]} in Settings`, true)
      }
      await screenshot(page, 'short-phone-v2-settings')
      // A swipe over a category scrolls the page; nothing inside holds it.
      const navigation = page.locator('.v2-settings-page .settings-navigation')
      await categories.first().scrollIntoViewIfNeeded()
      const before = await navigation.evaluate((element) => element.scrollTop)
      const first = await bounds(categories.first())
      await swipeUp(page, Math.round(first.x + first.width / 2), Math.round(first.y + first.height / 2))
      await expect.poll(() => navigation.evaluate((element) => element.scrollTop), { message: 'Settings after a swipe over a category' })
        .toBeGreaterThan(before)
      await page.locator('.v2-settings-page .settings-navigation').getByRole('button', { name: /^App/ }).click()
      const back = page.getByRole('button', { name: 'All settings', exact: true })
      await expectClearOfNotices(page, back, 'All settings', true)
      await screenshot(page, 'short-phone-v2-settings-app')
      // So does a swipe over a category's settings.
      const onPage = await navigation.evaluate((element) => element.scrollTop)
      const backBox = await bounds(back)
      await swipeUp(page, Math.round(backBox.x + backBox.width + 40), Math.round(backBox.y + backBox.height / 2))
      await expect.poll(() => navigation.evaluate((element) => element.scrollTop), { message: 'Settings after a swipe over a category\'s settings' })
        .toBeGreaterThan(onPage)
    } finally {
      fixture.assertHealthy()
    }
  })
})

// A phone on its side, with a notice and a long draft, scrolls Oracle to its
// message box. A swipe over its transcript, already at its end, goes on to
// scroll the panel, so the message box is in reach of a finger too.
test.describe('on a short phone with a notice and a long draft', () => {
  test.use({ hasTouch: true, viewport: { width: 667, height: 375 } })

  for (const ui of ['classic', 'v2'] as const) test(`hands a swipe at the end of Oracle's transcript on to the panel, in ${ui}`, async ({ page }, testInfo) => {
    const fixture = await openWorkspace(page, testInfo.project.use.baseURL!, ui, undefined, { oracle: longOracleConversation() })
    try {
      const transcript = await openOracle(page, ui)
      await page.locator('#oracle-panel').getByRole('textbox', { name: 'Message Oracle' })
        .fill(Array.from({ length: 12 }, (_, line) => `Line ${line + 1} of a long draft.`).join('\n'))
      const body = page.locator('#oracle-panel .manager-panel__body')
      await showUpdate(page)
      await expect.poll(() => body.evaluate((element) => element.scrollHeight - element.clientHeight), 'Oracle scrolls').toBeGreaterThan(40)
      // The panel at its start, the transcript at its end.
      await body.evaluate((element) => { element.scrollTop = 0 })
      await transcript.evaluate((element) => { element.scrollTop = element.scrollHeight })
      await expect.poll(() => transcript.evaluate((element) =>
        element.scrollHeight - element.scrollTop - element.clientHeight)).toBeLessThanOrEqual(1)
      const box = await bounds(transcript)
      expect(box.height, 'the transcript in sight').toBeGreaterThan(70)
      await swipeUp(page, Math.round(box.x + box.width / 2), Math.round(box.y + box.height - 4))
      await expect.poll(() => body.evaluate((element) => element.scrollTop), 'Oracle after a swipe over its transcript')
        .toBeGreaterThan(0)
    } finally {
      fixture.assertHealthy()
    }
  })
})

for (const ui of ['classic', 'v2'] as const) {
  test.describe('on a short desktop with a long draft', () => {
    // v2's message box, with a long draft, already outgrows a 350 px window.
    test.use({ viewport: { width: 1280, height: ui === 'v2' ? 420 : 350 } })

    test(`keeps the message box's Send in reach, in ${ui}`, async ({ page }, testInfo) => {
      const state = createWorkspaceFixtureState()
      if (ui === 'v2') state.settings.values.previewFeatures = { uiV2: true }
      const session = state.sessions.find((entry) => entry.id === SELECTED_SESSION_ID)!
      const fixture = await setupWorkspaceFixture(page, { baseUrl: testInfo.project.use.baseURL!, knowledgeMode: 'hidden', state })
      await page.goto(fixture.url)
      try {
        const message = page.getByRole('textbox', { name: 'Message', exact: true })
        await message.fill(Array.from({ length: 30 }, (_, line) => `Line ${line + 1} of a long message.`).join('\n'))
        const send = page.getByRole('button', { name: 'Send message', exact: true })
        await expectInSight(send, 'Send before the notice', true)
        await showUpdate(page)
        await expectClearOfNotices(page, send, 'Send', true)
        await screenshot(page, `short-desktop-${ui}-composer`)
        // A reply that streams in keeps to the transcript: the pane stays
        // where the writer is, at the message box and its Send.
        await expect.poll(() => state.eventSockets.size).toBeGreaterThan(0)
        session.messages.push({ id: 'streamed', role: 'assistant', content: `Streaming. ${'More of the reply arrives. '.repeat(20)}`, createdAt: FIXTURE_NOW })
        fixture.emit({ type: 'session.upserted', session: { ...structuredClone(session), revision: (session.revision ?? 1) + 1, updatedAt: FIXTURE_NOW } })
        await expect(page.locator('.timeline')).toContainText('More of the reply arrives.')
        await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
        await expect(message).toBeFocused()
        await expectClearOfNotices(page, send, 'Send after a streamed reply')
      } finally {
        fixture.assertHealthy()
      }
    })

    // A request the agent waits on is not a reply to read later: it comes
    // into the pane's sight, at what it asks, even from the message box below.
    for (const [request, following] of [['question', true], ['question', false], ['permission', true], ['expired request', true]] as const) {
      test(`brings a ${request} into sight from the message box, ${following ? 'following' : 'scrolled back'}, in ${ui}`, async ({ page }, testInfo) => {
        const state = createWorkspaceFixtureState()
        if (ui === 'v2') state.settings.values.previewFeatures = { uiV2: true }
        const session = state.sessions.find((entry) => entry.id === SELECTED_SESSION_ID)!
        const fixture = await setupWorkspaceFixture(page, { baseUrl: testInfo.project.use.baseURL!, knowledgeMode: 'hidden', state })
        // An expired request asks to recover the conversation instead.
        const computers = structuredClone(fixtureComputers)
        for (const provider of computers[0].providers ?? []) provider.supportsContextRecovery = true
        await page.route('**/api/computers', (route) => route.fulfill({ json: { computers } }))
        await page.goto(fixture.url)
        try {
          const message = page.getByRole('textbox', { name: 'Message', exact: true })
          await message.fill(Array.from({ length: 30 }, (_, line) => `Line ${line + 1} of a long message.`).join('\n'))
          await showUpdate(page)
          await expectClearOfNotices(page, page.getByRole('button', { name: 'Send message', exact: true }), 'Send', true)
          if (!following) {
            const timeline = page.locator('.timeline')
            expect(await timeline.evaluate((element) => element.scrollHeight > element.clientHeight + 40), 'a timeline to scroll back').toBe(true)
            await timeline.evaluate((element) => {
              element.scrollTop = 0
              element.dispatchEvent(new Event('scroll'))
            })
            await expect(page.getByRole('button', { name: 'Scroll to latest' })).toBeVisible()
          }
          await expect.poll(() => state.eventSockets.size).toBeGreaterThan(0)
          const asking = request === 'question' ? 'Which release should ship first?' : 'Run the release script'
          fixture.emit({
            type: 'session.upserted',
            session: {
              ...structuredClone(session),
              status: 'waiting',
              ...request === 'question'
                ? { pendingUserInput: { requestId: 'short-pane-question', question: asking, choices: ['The fix', 'The feature'], allowFreeform: true } }
                : {
                    pendingPermission: {
                      requestId: 'short-pane-permission',
                      title: asking,
                      kind: 'shell',
                      ...request === 'expired request' ? { stale: true } : {},
                      options: [
                        { optionId: 'allow-once', name: 'Allow once', kind: 'allow_once' },
                        { optionId: 'allow-always', name: 'Always allow', kind: 'allow_always' },
                        { optionId: 'reject-once', name: 'Deny', kind: 'reject_once' },
                      ],
                    },
                  },
              revision: (session.revision ?? 1) + 1,
              updatedAt: FIXTURE_NOW,
            },
          })
          const asked = page.locator('.timeline').getByText(asking, { exact: true })
          await expect(asked).toBeVisible()
          await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
          await expectInSight(asked, `the ${request}`)
        } finally {
          fixture.assertHealthy()
        }
      })
    }
  })
}

// A short desktop window leaves a docked reader little height beside the
// stacked notices; it scrolls to its actions rather than clip them.
for (const ui of ['classic', 'v2'] as const) {
  test.describe('on a short desktop with the notices stacked', () => {
    test.use({ viewport: { width: 1280, height: 400 } })

    test(`keeps docked Knowledge's Add to draft in reach, in ${ui}`, async ({ page }, testInfo) => {
      const state = createWorkspaceFixtureState()
      if (ui === 'v2') state.settings.values.previewFeatures = { uiV2: true }
      withReviewsCategory(state)
      const fixture = await setupWorkspaceFixture(page, { baseUrl: testInfo.project.use.baseURL!, knowledgeMode: 'docked', state })
      await page.goto(fixture.url)
      await refuseCategoryMoves(page)
      try {
        const add = page.locator('.knowledge-reader__context').getByRole('button', { name: 'Ask agent about file' })
        await expect(add).toBeVisible()
        await stackNotices(page, ui)
        expectAbove(await bounds(page.locator('.workspace .knowledge-panel').first()), await barBounds(page), 'Knowledge')
        await expectClearOfNotices(page, add, 'Add to draft', true)
        await screenshot(page, `short-desktop-${ui}-knowledge`)
      } finally {
        fixture.assertHealthy()
      }
    })
  })
}

/** Lets a test say how much of the window a phone's keyboard leaves. */
async function emulateKeyboard(page: Page) {
  await page.addInitScript(() => {
    const viewport = window.visualViewport!
    let owner: object | null = viewport
    let height: (() => number) | undefined
    for (; owner && !height; owner = Object.getPrototypeOf(owner)) {
      height = Object.getOwnPropertyDescriptor(owner, 'height')?.get as (() => number) | undefined
    }
    const state = { visible: undefined as number | undefined }
    Object.defineProperty(window, '__keyboard', { value: state })
    Object.defineProperty(viewport, 'height', { configurable: true, get: () => state.visible ?? height!.call(viewport) })
  })
}

/** Opens the keyboard over the focused field, leaving `visible` pixels. */
async function openKeyboard(page: Page, visible: number) {
  await page.evaluate((height) => {
    (window as unknown as { __keyboard: { visible?: number } }).__keyboard.visible = height
    window.visualViewport!.dispatchEvent(new Event('resize'))
  }, visible)
  await expect(page.locator('.app-shell')).toHaveClass(/app-shell--keyboard-open/)
}

// The keyboard leaves the app a short window. The bar takes at most 40% of
// it, and less when the message box and Send would not fit, scrolling when
// the notices need more.
test.describe('on a phone with the keyboard open', () => {
  for (const shape of [
    { name: 'upright', viewport: { width: 390, height: 844 }, visible: 504 },
    { name: 'on its side', viewport: { width: 667, height: 375 }, visible: 180 },
  ]) for (const ui of ['classic', 'v2'] as const) {
    test.describe(shape.name, () => {
      test.use({ hasTouch: true, viewport: shape.viewport })

      test(`keeps Send clear of the stacked notices, and each notice in reach, in ${ui}`, async ({ page }, testInfo) => {
        await emulateKeyboard(page)
        const fixture = await openWorkspace(page, testInfo.project.use.baseURL!, ui, withReviewsCategory)
        await refuseCategoryMoves(page)
        try {
          await stackNotices(page, ui)
          const message = page.getByRole('textbox', { name: 'Message', exact: true })
          await message.focus()
          await message.fill('A synthetic message for the notice check.')
          await openKeyboard(page, shape.visible)
          await expect.poll(async () => Math.round((await bounds(page.locator('.app-shell'))).height)).toBe(shape.visible)
          const bar = await barBounds(page)
          expect(bar.height, 'the bar takes at most 40% of what the keyboard leaves').toBeLessThanOrEqual(shape.visible * 0.4 + 1)
          expect(bar.y + bar.height, 'the bar ends above the keyboard').toBeLessThanOrEqual(shape.visible + 0.5)
          const send = page.getByRole('button', { name: 'Send message', exact: true })
          await expectClearOfNotices(page, send, 'Send')
          const sendBox = await bounds(send)
          expect(sendBox.y + sendBox.height, 'Send ends above the bar').toBeLessThanOrEqual(bar.y + 0.5)
          await expect(message).toBeFocused()
          await screenshot(page, `keyboard-${shape.name.replace(/ /g, '-')}-${ui}`)
          // Each notice's actions are reached in the bar, scrolling it if need be.
          for (const name of ['Dismiss category error', 'Update now', 'Dismiss update']) {
            const control = page.locator('.bottom-notices').getByRole('button', { name, exact: true })
            await control.scrollIntoViewIfNeeded()
            const box = await bounds(control)
            expect(box.y, `${name} is in the bar's sight`).toBeGreaterThanOrEqual(bar.y - 0.5)
            expect(box.y + box.height, `${name} is in the bar's sight`).toBeLessThanOrEqual(bar.y + bar.height + 0.5)
            expect(await control.evaluate((element) => {
              const rect = element.getBoundingClientRect()
              return element.contains(document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2))
            }), `${name} takes a tap`).toBe(true)
          }
        } finally {
          fixture.assertHealthy()
        }
      })

      // The keyboard shortens the pane, and the bar no more than its notices'
      // padding; the focus and Send stay in sight.
      if (shape.name === 'on its side') test(`keeps the focused message box in sight when the keyboard opens under a notice, in ${ui}`, async ({ page }, testInfo) => {
        await emulateKeyboard(page)
        const fixture = await openWorkspace(page, testInfo.project.use.baseURL!, ui)
        try {
          await showUpdate(page)
          const before = await barBounds(page)
          const message = page.getByRole('textbox', { name: 'Message', exact: true })
          await message.focus()
          await openKeyboard(page, shape.visible)
          await expect.poll(async () => Math.round((await bounds(page.locator('.app-shell'))).height)).toBe(shape.visible)
          expect((await barBounds(page)).height, 'the bar does not grow').toBeLessThanOrEqual(before.height + 0.5)
          await expect(message).toBeFocused()
          await expectClearOfNotices(page, message, 'the focused message box')
          await expectClearOfNotices(page, page.getByRole('button', { name: 'Send message', exact: true }), 'Send')
        } finally {
          fixture.assertHealthy()
        }
      })
    })
  }
})
