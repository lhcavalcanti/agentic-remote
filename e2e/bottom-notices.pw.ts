import { expect, test, type Locator, type Page } from '@playwright/test'
import type { ManagerSnapshot } from '../shared/manager'
import { PWA_UPDATE_EVENT } from '../src/pwa'
import {
  FIXTURE_NOW,
  PENDING_SESSION_ID,
  createWorkspaceFixtureState,
  setupWorkspaceFixture,
} from './workspace-fixtures'

// A refused move is the error with its own Dismiss.
const refusalNotice = '.update-toast--error:has([aria-label="Dismiss category error"])'

// The sign-in, connection, error, refused-move, settings and update notices
// share a bar in the app's own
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
  await expect(page.locator(refusalNotice)).toContainText('Could not move Draft the weekly summary to Reviews')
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
  await page.getByRole('separator', { name: 'Resize sidebar' }).focus()
  for (let press = 0; press < 12; press += 1) await page.keyboard.press('Shift+ArrowRight')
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

          // The refusal alone keeps its place.
          await page.getByRole('button', { name: 'Dismiss update', exact: true }).click()
          await expect(page.locator('.update-toast')).toHaveCount(1)
          await expectClearOfNotices(page, send, 'Send beside the refusal')
          await screenshot(page, `${device.name}-${ui}-${appearance}-refusal`)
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

async function showUpdate(page: Page) {
  await page.evaluate((event) => window.dispatchEvent(new CustomEvent(event, { detail: {} })), PWA_UPDATE_EVENT)
  await expect(page.locator('.update-toast')).toBeVisible()
}

for (const ui of ['classic', 'v2'] as const) {
  for (const device of devices) {
    test.describe(`on a ${device.name}`, () => {
      test.use({ hasTouch: device.hasTouch, viewport: device.viewport })

      // Only the short phone's fixture transcript overflows.
      if (device.name === 'short phone') test(`keeps following the latest message when a notice arrives, in ${ui}`, async ({ page }, testInfo) => {
        const fixture = await openWorkspace(page, testInfo.project.use.baseURL!, ui)
        try {
          const timeline = page.locator('.timeline')
          const distanceFromEnd = () => timeline.evaluate((element) =>
            element.scrollHeight - element.scrollTop - element.clientHeight)
          expect(await timeline.evaluate((element) => element.scrollHeight > element.clientHeight)).toBe(true)
          // As on main, v2 here doesn't always open at the end (#1157), so the
          // reader goes there first: this is about the bar, not the opening.
          await timeline.evaluate((element) => element.scrollTo({ top: element.scrollHeight }))
          await expect.poll(distanceFromEnd).toBeLessThanOrEqual(1)
          await showUpdate(page)
          await expect(page.locator('.app-shell')).toHaveClass(/app-shell--bottom-notices/)
          expect(await distanceFromEnd()).toBeLessThanOrEqual(1)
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
          const notice = settings.getByRole('status').filter({ hasText: 'Appearance wasn’t saved: Appearance light is not allowed here' })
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
          await screenshot(page, `${device.name}-${ui}-oracle`)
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

    if (ui === 'classic') test('puts the sign-in notice first in the bar, with floating Oracle at the top above it, in classic', async ({ page }, testInfo) => {
      const fixture = await openWorkspace(page, testInfo.project.use.baseURL!, ui, undefined, { oracle: true })
      try {
        await page.locator('main').getByRole('button', { name: /^Oracle/ }).first().click()
        const oracle = page.locator('#oracle-panel')
        await expect(oracle).not.toHaveAttribute('data-placement', 'docked')
        await showUpdate(page)
        // Cloudflare Access's answer once its session has lapsed.
        await page.route('**/api/**', (route) => route.fulfill({
          status: 401,
          headers: { 'www-authenticate': 'Cloudflare-Access resource_metadata="https://hub.example/.well-known/cloudflare-access-protected-resource/api"' },
        }))
        await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
        await expect(page.locator('.bottom-notices > .sign-in-notice:first-child')).toBeVisible()
        await expect(page.locator('.bottom-notices').getByText('An Agentic Remote update is ready.')).toBeVisible()
        expect((await bounds(oracle)).y, 'Oracle still starts at the top').toBeCloseTo(0, 0)
        expectAbove(await bounds(oracle), await barBounds(page), 'floating Oracle')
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
        // A narrow v2 window folds the list into the rail once the session is open.
        const widened = ui === 'classic'
        if (widened) await widenList(page)
        else await expect(page.locator('.app-shell[data-sessions-collapsed]')).toBeVisible()
        await showUpdate(page)
        const bar = await barBounds(page)
        const sidebar = await bounds(page.locator('.sidebar'))
        expect(sidebar.y + sidebar.height, 'the list ends at the window bottom').toBeCloseTo(800, 0)
        expect(bar.x, 'the bar keeps clear of the list').toBeGreaterThanOrEqual(sidebar.x + sidebar.width - 0.5)
        if (widened) {
          const list = page.getByRole('navigation', { name: 'Sessions' })
          await scrollList(list, 'end')
          await expectClearOfNotices(page, list.locator('.session-item').last(), 'the last row')
        }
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
  const refusal = await bounds(page.locator(refusalNotice))
  const update = await bounds(page.locator('.update-toast').filter({ hasText: 'An Agentic Remote update is ready.' }))
  expect(refusal.y, 'the refusal sits above the update').toBeLessThan(update.y)
}

// As on main, where the toast covers it too: a draft taller than a short
// desktop window leaves Send under the notice. Enter still sends, and
// dismissing the notice brings Send back.
for (const ui of ['classic', 'v2'] as const) {
  test.describe('on a short desktop with a long draft', () => {
    // v2's message box, with a long draft, already outgrows a 350 px window.
    // A mouse desktop: with a touch screen, Enter adds a line (Ctrl+Enter sends).
    test.use({ hasTouch: false, viewport: { width: 1280, height: ui === 'v2' ? 420 : 350 } })

    test(`sends on Enter beside the notice, and shows Send once it is dismissed, in ${ui}`, async ({ page }, testInfo) => {
      const fixture = await openWorkspace(page, testInfo.project.use.baseURL!, ui)
      const draft = Array.from({ length: 30 }, (_, line) => `Line ${line + 1} of a long message.`).join('\n')
      try {
        const message = page.getByRole('textbox', { name: 'Message', exact: true })
        const send = page.getByRole('button', { name: 'Send message', exact: true })
        await message.fill(draft)
        await expectInSight(send, 'Send before the notice', true)
        await showUpdate(page)
        await screenshot(page, `short-desktop-${ui}-composer`)
        const sent = page.waitForRequest((request) => request.method() === 'POST' && request.url().endsWith('/messages'))
        await message.press('Enter')
        expect((await sent).postDataJSON().content).toBe(draft)
        await expect(message).toHaveValue('')
        await message.fill(draft)
        await page.getByRole('button', { name: 'Dismiss update', exact: true }).click()
        await expect(page.locator('.update-toast')).toHaveCount(0)
        await expectInSight(send, 'Send after the notice', true)
      } finally {
        fixture.assertHealthy()
      }
    })
  })
}

// A short desktop uses the phone's rule: the bar keeps room for a one-line
// message box and Send, and scrolls its notices in what is left.
for (const ui of ['classic', 'v2'] as const) {
  test.describe('on a desktop 320 px high', () => {
    test.use({ hasTouch: false, viewport: { width: 1280, height: 320 } })

    test(`keeps Send in sight beside two notices, scrolling them, in ${ui}`, async ({ page }, testInfo) => {
      const fixture = await openWorkspace(page, testInfo.project.use.baseURL!, ui, withReviewsCategory)
      await refuseCategoryMoves(page)
      try {
        await page.getByRole('textbox', { name: 'Message', exact: true }).fill('One line.')
        await stackNotices(page, ui)
        const send = page.getByRole('button', { name: 'Send message', exact: true })
        await expectInSight(send, 'Send beside two notices', true)
        await expectClearOfNotices(page, send, 'Send beside two notices')
        expect(await page.locator('.bottom-notices').evaluate((bar) => bar.scrollHeight > bar.clientHeight),
          'the bar scrolls its two notices').toBe(true)
      } finally {
        fixture.assertHealthy()
      }
    })
  })
}

// The Status line dialog reports a refused save itself; in a short desktop
// window it then scrolls rather than growing past the window.
test.describe('on a desktop 500 px high', () => {
  test.use({ hasTouch: false, viewport: { width: 1280, height: 500 } })

  test('keeps a refused save and the last choice of the Status line dialog in reach, in classic', async ({ page }, testInfo) => {
    const fixture = await openWorkspace(page, testInfo.project.use.baseURL!, 'classic')
    try {
      const message = page.getByRole('textbox', { name: 'Message', exact: true })
      await message.fill('/statusline')
      await message.press('Enter')
      const dialog = page.getByRole('dialog', { name: 'Status line', exact: true })
      await page.route('**/api/settings', (route) => route.request().method() === 'PATCH'
        ? route.fulfill({ status: 400, json: { error: 'The hub refused it' } })
        : route.fallback())
      await dialog.getByRole('checkbox', { name: 'Working directory' }).click()
      const notice = dialog.getByRole('status').filter({ hasText: 'Status line wasn’t saved: The hub refused it' })
      await expect(notice).toBeVisible()
      const box = await bounds(dialog)
      expect(box.y, 'the dialog\'s top').toBeGreaterThanOrEqual(0)
      expect(box.y + box.height, 'the dialog\'s bottom').toBeLessThanOrEqual(500)
      const last = dialog.getByRole('checkbox').last()
      await last.scrollIntoViewIfNeeded()
      await expect(last).toBeInViewport({ ratio: 1 })
      await notice.scrollIntoViewIfNeeded()
      await expect(notice).toBeInViewport({ ratio: 1 })
    } finally {
      fixture.assertHealthy()
    }
  })
})

// Over 420 px high a v2 phone keeps its status row, so the bar leaves room for
// that row too, scrolling a second notice rather than pushing Send out.
test.describe('on a v2 phone on its side, 460 px high', () => {
  test.use({ hasTouch: true, viewport: { width: 667, height: 460 } })

  test('keeps Send and the status row in sight beside two notices', async ({ page }, testInfo) => {
    const fixture = await openWorkspace(page, testInfo.project.use.baseURL!, 'v2', withReviewsCategory)
    await refuseCategoryMoves(page)
    try {
      await stackNotices(page, 'v2')
      await expect(page.locator('.conversation > :is(.phone-statusline, .web-statusline)')).toBeVisible()
      await expectClearOfNotices(page, page.getByRole('button', { name: 'Send message', exact: true }), 'Send beside two notices')
    } finally {
      fixture.assertHealthy()
    }
  })

  test('goes back to the top of the bar when the sign-in expires with the bar scrolled down', async ({ page }, testInfo) => {
    const fixture = await openWorkspace(page, testInfo.project.use.baseURL!, 'v2', withReviewsCategory)
    await refuseCategoryMoves(page)
    try {
      await stackNotices(page, 'v2')
      const bar = page.locator('.bottom-notices')
      expect(await bar.evaluate((element) => element.scrollHeight > element.clientHeight), 'the bar scrolls').toBe(true)
      await bar.evaluate((element) => { element.scrollTop = element.scrollHeight })
      await expect.poll(() => bar.evaluate((element) => element.scrollTop)).toBeGreaterThan(0)
      await page.route('**/api/**', (route) => route.fulfill({
        status: 401, headers: { 'www-authenticate': 'Cloudflare-Access resource_metadata="https://hub.example/x"' },
      }))
      await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
      const signIn = bar.getByRole('link', { name: 'Sign in', exact: true })
      await expect(signIn).toBeVisible()
      const [link, shown] = await Promise.all([bounds(signIn), bounds(bar)])
      expect(link.y, 'Sign in below the bar\'s top').toBeGreaterThanOrEqual(shown.y)
      expect(link.y + link.height, 'Sign in above the bar\'s bottom').toBeLessThanOrEqual(shown.y + shown.height)
    } finally {
      fixture.assertHealthy()
    }
  })
})

// Too short for both notices: a new first notice pushes a focused button down,
// and the row keeps it in sight rather than going back to its top.
test.describe('on a v2 phone on its side, 365 px high', () => {
  test.use({ hasTouch: true, viewport: { width: 667, height: 365 } })

  test('keeps a focused Update now in sight when the sign-in expires', async ({ page }, testInfo) => {
    const fixture = await openWorkspace(page, testInfo.project.use.baseURL!, 'v2')
    try {
      await showUpdate(page)
      const bar = page.locator('.bottom-notices')
      const update = bar.getByRole('button', { name: 'Update now', exact: true })
      await update.focus()
      // The bar at its top: the new first notice pushes the focused button down.
      expect(await bar.evaluate((element) => element.scrollTop)).toBe(0)
      await expect(update).toBeInViewport({ ratio: 1 })
      await page.route('**/api/**', (route) => route.fulfill({
        status: 401, headers: { 'www-authenticate': 'Cloudflare-Access resource_metadata="https://hub.example/x"' },
      }))
      await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
      await expect(bar.getByRole('link', { name: 'Sign in', exact: true })).toHaveCount(1)
      await expect(update).toBeFocused()
      expect(await bar.evaluate((element) => element.scrollHeight > element.clientHeight), 'the bar scrolls').toBe(true)
      const [button, shown] = await Promise.all([bounds(update), bounds(bar)])
      expect(button.y, 'Update now below the bar\'s top').toBeGreaterThanOrEqual(shown.y)
      expect(button.y + button.height, 'Update now above the bar\'s bottom').toBeLessThanOrEqual(shown.y + shown.height)
    } finally {
      fixture.assertHealthy()
    }
  })
})

// A short v2 window has no room for both, so the bar takes the status row's
// room, as a held queue's line does, and focus on its Tasks button moves to
// Session actions rather than to the page.
for (const shape of [
  { name: 'phone on its side', viewport: { width: 667, height: 375 }, hasTouch: true },
  { name: 'short desktop', viewport: { width: 1200, height: 400 }, hasTouch: false },
]) {
  test.describe(`on a v2 ${shape.name}`, () => {
    test.use({ hasTouch: shape.hasTouch, viewport: shape.viewport })

    test('takes the status row\'s room, keeping the focus off its Tasks button', async ({ page }, testInfo) => {
      const fixture = await openWorkspace(page, testInfo.project.use.baseURL!, 'v2')
      try {
        const statusRow = page.locator('.conversation > :is(.phone-statusline, .web-statusline)')
        const tasks = statusRow.locator('.web-statusline__tasks')
        await expect(statusRow).toBeVisible()
        await tasks.focus()
        await expect(tasks).toBeFocused()
        await showUpdate(page)
        await expect(statusRow).toBeHidden()
        await expect(page.locator('.conversation-header')
          .getByRole('button', { name: 'Session actions', exact: true })).toBeFocused()
        await expectInSight(page.getByRole('button', { name: 'Send message', exact: true }), 'Send beside the notice', true)
        // The row's Tasks button is gone, so Session actions lists Background tasks.
        await page.keyboard.press('Enter')
        await expect(page.getByRole('button', { name: 'Background tasks', exact: true })).toBeVisible()
        await page.keyboard.press('Escape')
        await page.getByRole('button', { name: 'Dismiss update', exact: true }).click()
        await expect(page.locator('.update-toast')).toHaveCount(0)
        await expect(statusRow).toBeVisible()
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

/** Closes the keyboard, giving the app the whole window back. */
async function closeKeyboard(page: Page) {
  await page.evaluate(() => {
    (window as unknown as { __keyboard: { visible?: number } }).__keyboard.visible = undefined
    window.visualViewport!.dispatchEvent(new Event('resize'))
  })
  await expect(page.locator('.app-shell')).not.toHaveClass(/app-shell--keyboard-open/)
}

// The window the app keeps on an upright phone, and where Send lies in it,
// beside one notice and two.
test.describe('on an upright phone', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } })

  for (const ui of ['classic', 'v2'] as const) for (const count of [1, 2]) {
    test(`keeps Send in sight, without a scroll, beside ${count} notice${count > 1 ? 's' : ''}, in ${ui}`, async ({ page }, testInfo) => {
      const fixture = await openWorkspace(page, testInfo.project.use.baseURL!, ui, withReviewsCategory)
      await refuseCategoryMoves(page)
      try {
        if (count === 2) await stackNotices(page, ui)
        else await showUpdate(page)
        const message = page.getByRole('textbox', { name: 'Message', exact: true })
        await message.focus()
        await message.fill('A synthetic message for the notice check.')
        const send = page.getByRole('button', { name: 'Send message', exact: true })
        const box = await bounds(send)
        await screenshot(page, `390x844-${ui}-${count}-notice${count > 1 ? 's' : ''}`)
        await expectClearOfNotices(page, send, 'Send')
        expect(box.y + box.height, 'Send ends in what the window shows').toBeLessThanOrEqual(844.5)
      } finally {
        fixture.assertHealthy()
      }
    })
  }
})

// While the on-screen keyboard is open the bar waits at no height, at every
// size and in both UIs, as main's notices waited behind the keyboard: Send
// stays where it is without a notice, a notice's text stays in the
// accessibility tree, and its actions wait out of the tab order. The bar
// comes back when the keyboard closes.
test.describe('with the on-screen keyboard open', () => {
  const update = 'An Agentic Remote update is ready.'
  const refusal = 'Could not move Draft the weekly summary to Reviews'

  for (const { ui, width, height, visible } of [
    { ui: 'classic', width: 390, height: 844, visible: 504 },
    { ui: 'v2', width: 390, height: 844, visible: 504 },
    { ui: 'classic', width: 667, height: 375, visible: 220 },
    { ui: 'v2', width: 932, height: 430, visible: 260 },
    { ui: 'classic', width: 932, height: 500, visible: 260 },
    { ui: 'v2', width: 932, height: 500, visible: 260 },
  ] as const) test.describe(`${width}x${height}, ${visible} px above the keyboard`, () => {
    test.use({ hasTouch: true, viewport: { width, height } })

    for (const arrival of [
      { name: 'stacked notices, raised before it opened', before: 'both', during: false },
      { name: 'an update that arrives beside a refusal', before: 'refusal', during: true },
    ] as const) test(`keeps Send where it is without a notice, and holds back ${arrival.name}, in ${ui}`, async ({ page }, testInfo) => {
      await emulateKeyboard(page)
      const fixture = await openWorkspace(page, testInfo.project.use.baseURL!, ui, withReviewsCategory)
      await refuseCategoryMoves(page)
      try {
        const message = page.getByRole('textbox', { name: 'Message', exact: true })
        const send = page.getByRole('button', { name: 'Send message', exact: true })
        await message.focus()
        await message.fill('A synthetic message for the notice check.')
        await openKeyboard(page, visible)
        await expect.poll(async () => Math.round((await bounds(page.locator('.app-shell'))).height)).toBe(visible)
        // Where Send lies above the keyboard with no notice, as on main.
        const unnoticed = await bounds(send)
        expect(unnoticed.y + unnoticed.height, 'Send fits above the keyboard').toBeLessThanOrEqual(visible + 0.5)

        await closeKeyboard(page)
        if (arrival.before === 'both') await stackNotices(page, ui)
        else {
          const { list, close } = await openList(page, ui)
          await moveIntoReviews(page, list)
          await close()
        }
        await message.focus()
        await openKeyboard(page, visible)
        if (arrival.during) {
          await page.evaluate((event) => window.dispatchEvent(new CustomEvent(event, { detail: {} })), PWA_UPDATE_EVENT)
        }

        await expect(page.locator('.app-shell')).toHaveClass(/app-shell--bottom-notices/)
        await expect.poll(() => page.locator('.bottom-notices').evaluate((bar) => bar.getBoundingClientRect().height), 'the bar waits at no height').toBe(0)
        await expect(page.getByRole('status').filter({ hasText: update }), 'the update stays in the tree').toHaveCount(1)
        await expect(page.getByRole('alert').filter({ hasText: refusal }), 'the refusal stays in the tree').toHaveCount(1)
        // Its actions wait with it, out of the tree and out of reach of the focus.
        await expect(page.locator('.bottom-notices').getByRole('button')).toHaveCount(0)
        await expect(page.locator('.bottom-notices button')).not.toHaveCount(0)
        expect(await page.locator('.bottom-notices button').evaluateAll((buttons) => buttons.filter((button) => {
          (button as HTMLElement).focus()
          return document.activeElement === button
        }).length), 'buttons in the waiting bar that take the focus').toBe(0)
        await expect(message).toBeFocused()
        const noticed = await bounds(send)
        for (const edge of ['x', 'y', 'width', 'height'] as const) {
          expect(noticed[edge], `Send's ${edge} with the bar waiting`).toBeCloseTo(unnoticed[edge], 0)
        }
        await expectInSight(send, 'Send above the keyboard')

        await closeKeyboard(page)
        await expect.poll(async () => (await barBounds(page)).height, 'the bar is back').toBeGreaterThan(40)
        await expect(page.locator('.update-toast').filter({ hasText: update })).toBeInViewport()
        await expect(page.locator('.bottom-notices').getByRole('button', { name: 'Dismiss update', exact: true })).toBeVisible()
        await expectClearOfNotices(page, send, 'Send once the keyboard closes')
      } finally {
        fixture.assertHealthy()
      }
    })
  })
})

/** Refuses the next Send definitely, as the hub does when nothing was handed over, in words the bar then shows. */
async function refuseNextSend(page: Page, reason = 'The hub could not hand the message to the session.') {
  await page.route((url) => url.pathname.endsWith('/messages'), async (route) => {
    if (route.request().method() !== 'POST') return route.fallback()
    await page.unroute((url) => url.pathname.endsWith('/messages'))
    await route.fulfill({ status: 500, json: { error: reason, uncertainDelivery: false } })
  })
  return reason
}

// #1059: an error is one more notice in the bar, after the connection and
// before a refused move, in the error's colour, with its one action.
test.describe('on a v2 desktop with an error', () => {
  test.use({ viewport: { width: 1440, height: 900 } })

  test('puts a failed send in the bar above a refused move and the update, keeping the draft', async ({ page }, testInfo) => {
    const fixture = await openWorkspace(page, testInfo.project.use.baseURL!, 'v2', withReviewsCategory)
    await refuseCategoryMoves(page)
    try {
      await stackNotices(page, 'v2')
      const reason = await refuseNextSend(page)
      const message = page.getByRole('textbox', { name: 'Message', exact: true })
      await message.fill('A synthetic message the hub refuses.')
      await page.getByRole('button', { name: 'Send message', exact: true }).click()
      const bar = page.locator('.bottom-notices')
      const error = bar.locator('.update-toast--error').filter({ hasText: reason })
      await expect(error).toHaveRole('alert')
      await expect(error).toBeInViewport({ ratio: 1 })
      const [shown, refusal, update] = await Promise.all([
        bounds(error),
        bounds(bar.locator(refusalNotice)),
        bounds(bar.locator('.update-toast').filter({ hasText: 'An Agentic Remote update is ready.' })),
      ])
      expect(shown.y, 'the error above the refused move').toBeLessThan(refusal.y)
      expect(refusal.y, 'the refused move above the update').toBeLessThan(update.y)
      await expect(page.locator('main .error-banner')).toHaveCount(0)
      await expect(message).toHaveValue('A synthetic message the hub refuses.')
      await screenshot(page, '1440x900-v2-error')
      await bar.getByRole('button', { name: 'Dismiss error', exact: true }).click()
      await expect(error).toHaveCount(0)
      await expect(message).toBeFocused()
    } finally {
      fixture.assertHealthy()
    }
  })
})

// With the keyboard open the bar waits, except for an error while the window
// above the keyboard has room for the tallest top inset (62), the header and a
// one-line message box (310) and a notice (72): 444 px. Then the first error
// shows alone, every other notice waiting, so a failed Send says why at once,
// in a bar capped to what is left of the shell (inside the inset) above the
// 310 px. Below that the error waits; a phone on its side waits the same way.
test.describe('with the on-screen keyboard open and an error', () => {
  const longReason = 'The hub could not hand the message to the session, because the session was busy saving '
    + 'its transcript and the computer it runs on did not answer before the deadline; try again in a moment.'
  const twoLineReason = 'The hub could not hand the message to the session; the computer did not answer.'
  // At the threshold with the Dynamic Island's inset, and a pixel below it.
  for (const { ui, width, height, visible, inset, shows, reason: refusal } of [
    { ui: 'v2', width: 402, height: 874, visible: 494, inset: 0, shows: true, reason: undefined },
    { ui: 'v2', width: 402, height: 874, visible: 444, inset: 62, shows: true, reason: twoLineReason },
    { ui: 'classic', width: 402, height: 874, visible: 444, inset: 62, shows: true, reason: twoLineReason },
    { ui: 'v2', width: 402, height: 874, visible: 443, inset: 62, shows: false, reason: twoLineReason },
    { ui: 'v2', width: 402, height: 874, visible: 444, inset: 62, shows: true, reason: longReason },
    { ui: 'classic', width: 402, height: 874, visible: 444, inset: 62, shows: true, reason: longReason },
  ] as const) test.describe(`${ui} ${width}x${height}, ${visible} px above the keyboard, a ${inset} px top inset${refusal === longReason ? ', a long error' : refusal ? ', a two-line error' : ''}`, () => {
    test.use({ hasTouch: true, viewport: { width, height } })

    test(shows ? 'shows the first error alone, Send and the draft in sight' : 'holds the error back, announced, until the keyboard closes', async ({ page }, testInfo) => {
      await emulateKeyboard(page)
      const fixture = await openWorkspace(page, testInfo.project.use.baseURL!, ui, withReviewsCategory)
      await refuseCategoryMoves(page)
      // The notch's or Dynamic Island's inset, as env(safe-area-inset-top) gives it.
      if (inset) await page.addStyleTag({ content: `.app-shell { --app-safe-area-top: ${inset}px !important; }` })
      try {
        await stackNotices(page, ui)
        const message = page.getByRole('textbox', { name: 'Message', exact: true })
        const send = page.getByRole('button', { name: 'Send message', exact: true })
        await message.focus()
        await message.fill('A synthetic message the hub refuses.')
        await openKeyboard(page, visible)
        const bar = page.locator('.bottom-notices')
        await expect.poll(() => bar.evaluate((element) => element.getBoundingClientRect().height), 'the notices wait').toBe(0)
        const reason = await refuseNextSend(page, refusal)
        // A press on Send keeps the keyboard's layout until its release (#1200).
        await send.click()
        const error = page.getByRole('alert').filter({ hasText: reason })
        await expect(error, 'the error is in the tree').toHaveCount(1)
        await expect(message).toHaveValue('A synthetic message the hub refuses.')
        await expect(page.locator('.app-shell')).toHaveClass(/app-shell--keyboard-open/)
        if (shows) {
          await expect(bar).toHaveClass(/bottom-notices--above-keyboard/)
          const barBox = await bar.evaluate((element) => ({
            height: element.getBoundingClientRect().height,
            scrolls: element.scrollHeight > element.clientHeight + 1,
          }))
          expect(barBox.height, 'the bar keeps 310 px below the inset for the header and message box')
            .toBeLessThanOrEqual(visible - inset - 310 + 0.5)
          if (refusal === longReason) expect(barBox.scrolls, 'a long error scrolls within the bar').toBe(true)
          if (refusal === twoLineReason) {
            const lines = await error.locator(':scope > span').evaluate((element) =>
              Math.round(element.getBoundingClientRect().height / parseFloat(getComputedStyle(element).lineHeight)))
            expect(lines, 'a two-line error').toBe(2)
          }
          if (!barBox.scrolls) await expect(error).toBeInViewport({ ratio: 1 })
          const dismiss = error.getByRole('button', { name: 'Dismiss error', exact: true })
          // The reader scrolls a long error until Dismiss shows; at its nearest
          // edge a whole-pixel scroll stops half a pixel short of the button.
          await dismiss.evaluate((element) => element.scrollIntoView({ block: 'center' }))
          await expect(dismiss).toBeInViewport({ ratio: 1 })
          // The refused move and the update wait, still in the tree.
          await expect(page.locator(refusalNotice)).toHaveCount(1)
          await expect(page.getByText('An Agentic Remote update is ready.')).toHaveCount(1)
          const shown = await bar.evaluate((element) => [...element.children]
            .filter((child) => child.getBoundingClientRect().height > 0)
            .map((child) => child.textContent))
          expect(shown, 'only the error shows').toEqual([expect.stringContaining(reason)])
          await screenshot(page, `${ui}-${width}x${height}-${visible}-inset${inset}-keyboard-error${refusal === longReason ? '-long' : refusal ? '-two-lines' : ''}`)
          await expectInSight(send, 'Send above the bar')
          await expectInSight(message, 'the message box above the bar')
          const barTop = await bar.evaluate((element) => element.getBoundingClientRect().top)
          for (const [control, name] of [[send, 'Send'], [message, 'the message box']] as const) {
            const bottom = await control.evaluate((element) => element.getBoundingClientRect().bottom)
            expect(bottom, `${name} ends above the bar`).toBeLessThanOrEqual(barTop + 0.5)
          }
        } else {
          await expect(bar).not.toHaveClass(/bottom-notices--above-keyboard/)
          await expect.poll(() => bar.evaluate((element) => element.getBoundingClientRect().height), 'the error waits').toBe(0)
          await expectInSight(send, 'Send above the keyboard')
          await closeKeyboard(page)
          await expect(error).toBeInViewport()
        }
      } finally {
        fixture.assertHealthy()
      }
    })
  })
})
