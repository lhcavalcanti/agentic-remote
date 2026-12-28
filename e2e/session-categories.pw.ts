import { expect, test, type Browser, type Locator, type Page, type Route } from '@playwright/test'
import {
  BACKGROUND_SESSION_ID,
  IDLE_SESSION_ID,
  OFFLINE_SESSION_ID,
  PENDING_SESSION_ID,
  PERMISSION_SESSION_ID,
  SELECTED_SESSION_ID,
  createWorkspaceFixtureState,
  setupWorkspaceFixture,
  type WorkspaceFixtureState,
} from './workspace-fixtures'

// A refused move is the error with its own Dismiss.
const refusalNotice = '.update-toast--error:has([aria-label="Dismiss category error"])'

// A phone or touch screen gets 40px targets; a desktop with a mouse keeps
// the smaller controls.
const devices = [
  { name: 'phone', viewport: { width: 390, height: 844 }, hasTouch: true, target: 40 },
  { name: 'desktop', viewport: { width: 1440, height: 900 }, hasTouch: false, target: 28 },
]

const studio = (id: string) => `fixture-studio:${id}`
const build = (id: string) => `fixture-build:${id}`

/**
 * Reviews is closed and holds two sessions that need you, one that is
 * unread, and one running background work; Plans is open and holds one.
 */
function categorizedState(): WorkspaceFixtureState {
  const state = createWorkspaceFixtureState()
  state.sessionOrder.unread = [studio(IDLE_SESSION_ID)]
  state.sessionCategories = {
    revision: 3,
    categories: [
      {
        id: 'reviews',
        name: 'Reviews',
        collapsed: true,
        sessions: [studio(PENDING_SESSION_ID), build(BACKGROUND_SESSION_ID), studio(IDLE_SESSION_ID), build(PERMISSION_SESSION_ID)],
      },
      { id: 'plans', name: 'Plans', collapsed: false, sessions: [studio(SELECTED_SESSION_ID)] },
    ],
  }
  return state
}

async function open(page: Page, baseUrl: string, state: WorkspaceFixtureState) {
  const fixture = await setupWorkspaceFixture(page, { baseUrl, knowledgeMode: 'hidden', state })
  await page.goto(fixture.url)
  await expect(page.getByRole('textbox', { name: 'Message', exact: true })).toBeVisible()
  return fixture
}

/** The session list, opened on a phone, where it is a drawer. */
async function sessionList(page: Page) {
  const toggle = page.getByRole('button', { name: 'Open sessions', exact: true })
  const phoneSessions = page.getByRole('navigation', { name: 'Phone navigation' })
    .getByRole('button', { name: 'Sessions', exact: true })
  if (await toggle.isVisible()) await toggle.click()
  else if (await phoneSessions.isVisible()) await phoneSessions.click()
  const list = page.getByRole('navigation', { name: 'Sessions' })
  await expect(list.locator('.session-item').first()).toBeVisible()
  return list
}

async function bounds(locator: Locator) {
  const box = await locator.boundingBox()
  if (!box) throw new Error('Expected a laid-out element')
  return box
}

async function screenshot(page: Page, name: string) {
  if (process.env.CATEGORIES_SCREENSHOT) {
    await page.screenshot({ animations: 'disabled', path: `${process.env.CATEGORIES_SCREENSHOT}-${name}.png` })
  }
}

/**
 * Moves a row carried by keyboard one stop and lets the list draw it, so the
 * next check sees where it is. A stop can repeat the last one, which is said
 * only once, so this doesn't wait for new words.
 */
async function carry(page: Page, key: 'ArrowUp' | 'ArrowDown') {
  await page.keyboard.press(key)
  await nextFrames(page)
}

/** Waits two frames, which is also enough for a row just picked up to hear keys. */
async function nextFrames(page: Page) {
  await page.evaluate(() => new Promise<void>((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
  ))
}

type Point = { x: number; y: number }

function middle(box: { x: number; y: number; width: number; height: number }): Point {
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
}

/**
 * Carries a session row onto a target and holds it there, picked up by its
 * title as anywhere on it would be: with a long press on a touch screen and a
 * press and a short move with a mouse. Resolves to what lets it go.
 */
async function drag(page: Page, device: typeof devices[number], row: Locator, target: Locator) {
  const from = middle(await bounds(row.locator('.session-item__open strong')))
  const to = middle(await bounds(target))
  if (device.hasTouch) {
    // Through Chromium's own touch input, so the long press is a real one.
    const cdp = await page.context().newCDPSession(page)
    const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', points: Point[]) =>
      cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points })
    await touch('touchStart', [from])
    await page.waitForTimeout(400)
    await expect(row).toHaveClass(/sortable-dragging/)
    for (let step = 1; step <= 16; step += 1) {
      await touch('touchMove', [{ x: from.x + (to.x - from.x) * step / 16, y: from.y + (to.y - from.y) * step / 16 }])
    }
    return () => touch('touchEnd', [])
  }
  await page.mouse.move(from.x, from.y)
  await page.mouse.down()
  await page.mouse.move(from.x + 4, from.y + 12, { steps: 4 })
  await page.mouse.move(to.x, to.y, { steps: 16 })
  return () => page.mouse.up()
}

async function secondPage(browser: Browser, device: typeof devices[number], baseUrl: string, state: WorkspaceFixtureState) {
  const context = await browser.newContext({
    viewport: device.viewport,
    hasTouch: device.hasTouch,
    serviceWorkers: 'block',
  })
  const page = await context.newPage()
  const fixture = await open(page, baseUrl, state)
  return { context, page, fixture }
}

for (const device of devices) {
  test.describe(`on a ${device.name}`, () => {
    test.use({ hasTouch: device.hasTouch, viewport: device.viewport })

    test('creates a category from the list, and the keyboard handle moves the open session in and out', async ({ page }, testInfo) => {
      const state = createWorkspaceFixtureState()
      const fixture = await open(page, testInfo.project.use.baseURL!, state)
      try {
        const list = await sessionList(page)
        await list.getByRole('button', { name: 'New category', exact: true }).click()
        const dialog = page.getByRole('dialog', { name: 'New category' })
        await dialog.getByRole('textbox', { name: 'Category name' }).fill('Field work')
        await dialog.getByRole('button', { name: 'Create category' }).click()
        await expect(dialog).toHaveCount(0)
        await expect.poll(() => state.sessionCategories.categories.map(({ name, sessions }) => [name, sessions]))
          .toEqual([['Field work', []]])

        // Space picks the open session up by its handle, the arrows carry it
        // onto the empty category's header, and Space puts it down there.
        const category = list.getByRole('region', { name: 'Category Field work' })
        await expect(category.getByText('Drag sessions here', { exact: true })).toBeVisible()
        const handle = list.getByRole('button', { name: 'Reorder Plan the knowledge workspace', exact: true })
        const dropTarget = () => category.evaluate((element) => element.classList.contains('session-category--drop-target'))
        await handle.focus()
        await page.keyboard.press('Space')
        await expect(list.locator('.sortable-dragging')).toHaveCount(1)
        // Picking it up is said, not replaced at once by where it already is.
        await expect(page.getByRole('status').filter({ hasText: 'Picked up Plan the knowledge workspace.' }))
          .toHaveCount(1)
        for (let step = 0; step < 8 && !await dropTarget(); step += 1) await carry(page, 'ArrowUp')
        await expect(category).toHaveClass(/session-category--drop-target/)
        await expect(page.getByRole('status').filter({ hasText: ' is over ' }))
          .toContainText('Plan the knowledge workspace is over the Field work category.')
        await page.keyboard.press('Space')
        await expect.poll(() => state.sessionCategories.categories.map(({ name, sessions }) => [name, sessions]))
          .toEqual([['Field work', [studio(SELECTED_SESSION_ID)]]])
        await expect(page.getByRole('status').filter({ hasText: 'Moved Plan the knowledge workspace to Field work' }))
          .toHaveCount(1)
        // The row is drawn anew in its category, and the keyboard stays on it.
        await expect(handle).toBeFocused()
        await expect(category.getByRole('button', { name: /^Plan the knowledge workspace,/ })).toBeVisible()
        await expect(list.getByRole('region', { name: 'Studio', exact: true })
          .getByRole('button', { name: /^Plan the knowledge workspace,/ })).toHaveCount(0)

        // The Sessions header keeps to one row; every category control is a
        // full target on a touch screen.
        expect((await bounds(list.locator('.session-list__heading'))).height).toBeLessThanOrEqual(44)
        for (const control of [
          category.getByRole('button', { name: 'Field work, 1 session' }),
          category.getByRole('button', { name: 'Category actions for Field work' }),
          list.getByRole('button', { name: 'New category' }),
        ]) {
          expect((await bounds(control)).height).toBeGreaterThanOrEqual(device.target)
        }
        expect(await list.locator('.session-list__scroll').evaluate(
          (element) => element.scrollWidth - element.clientWidth,
        )).toBeLessThanOrEqual(0)
        await screenshot(page, `${device.name}-created`)

        // Back out the same way, onto its own computer, and it is under it again.
        // The first step down can land on the row's own place, which moves nothing.
        await page.keyboard.press('Space')
        const overStudio = page.getByRole('status').filter({
          hasText: /Plan the knowledge workspace is over (Studio|Review session recovery|Draft the weekly summary)\./,
        })
        for (let step = 0; step < 8 && await overStudio.count() === 0; step += 1) await carry(page, 'ArrowDown')
        await expect(overStudio).toHaveCount(1)
        await page.keyboard.press('Space')
        await expect.poll(() => state.sessionCategories.categories[0]?.sessions).toEqual([])
        await expect(page.getByRole('status').filter({ hasText: 'Moved Plan the knowledge workspace out of Field work' }))
          .toHaveCount(1)
        await expect(handle).toBeFocused()
        await expect(list.getByRole('region', { name: 'Studio', exact: true })
          .getByRole('button', { name: /^Plan the knowledge workspace,/ })).toBeVisible()
      } finally {
        fixture.assertHealthy()
      }
    })

    test('carries a session with the keyboard onto the header of a category with sessions in it', async ({ page }, testInfo) => {
      const state = categorizedState()
      // Plans is tall and sits below Reviews, whose row is nearer than Plans' far corners.
      state.sessionCategories.categories = [
        { id: 'reviews', name: 'Reviews', collapsed: true, sessions: [studio(PENDING_SESSION_ID)] },
        {
          id: 'plans', name: 'Plans', collapsed: false,
          sessions: [studio(SELECTED_SESSION_ID), build(BACKGROUND_SESSION_ID), build(PERMISSION_SESSION_ID)],
        },
      ]
      const fixture = await open(page, testInfo.project.use.baseURL!, state)
      try {
        const list = await sessionList(page)
        const handle = list.getByRole('button', { name: 'Reorder Draft the weekly summary', exact: true })
        const overPlans = page.getByRole('status')
          .filter({ hasText: 'Draft the weekly summary is over the Plans category.' })
        await handle.focus()
        await page.keyboard.press('Space')
        await expect(list.locator('.sortable-dragging')).toHaveCount(1)
        for (let step = 0; step < 10 && await overPlans.count() === 0; step += 1) await carry(page, 'ArrowUp')
        await expect(overPlans).toHaveCount(1)
        await page.keyboard.press('Space')
        await expect.poll(() => state.sessionCategories.categories[1]?.sessions).toEqual([
          studio(SELECTED_SESSION_ID), build(BACKGROUND_SESSION_ID), build(PERMISSION_SESSION_ID), studio(IDLE_SESSION_ID),
        ])
        await expect(handle).toBeFocused()
      } finally {
        fixture.assertHealthy()
      }
    })

    for (const leave of ['focus', 'press'] as const) test(`keeps a row moved by keyboard into a closed category in sight and focused until the ${leave} goes elsewhere`, async ({ page }, testInfo) => {
      const state = createWorkspaceFixtureState()
      state.sessionOrder.unread = []
      state.sessionCategories = {
        revision: 1,
        categories: [{ id: 'reviews', name: 'Reviews', collapsed: true, sessions: [studio(PENDING_SESSION_ID)] }],
      }
      const fixture = await open(page, testInfo.project.use.baseURL!, state)
      try {
        const list = await sessionList(page)
        const reviews = list.getByRole('region', { name: 'Category Reviews' })
        const draft = /^Draft the weekly summary,/
        const handle = list.getByRole('button', { name: 'Reorder Draft the weekly summary', exact: true })
        const overReviews = page.getByRole('status')
          .filter({ hasText: 'Draft the weekly summary is over the Reviews category.' })
        await handle.focus()
        await page.keyboard.press('Space')
        for (let step = 0; step < 10 && await overReviews.count() === 0; step += 1) await carry(page, 'ArrowUp')
        await expect(overReviews).toHaveCount(1)
        await page.keyboard.press('Space')
        await expect.poll(() => state.sessionCategories.categories[0]?.sessions)
          .toEqual([studio(PENDING_SESSION_ID), studio(IDLE_SESSION_ID)])
        // Read and idle, it would be counted rather than shown; just moved, it stays.
        await expect(reviews.getByRole('button', { name: draft })).toBeVisible()
        await expect(handle).toBeFocused()
        // Picked up again and put back with Escape, it is still there and focused.
        await page.keyboard.press('Space')
        await expect(list.locator('.sortable-dragging')).toHaveCount(1)
        await nextFrames(page)
        await page.keyboard.press('Escape')
        await expect(list.locator('.sortable-dragging')).toHaveCount(0)
        await expect(reviews.getByRole('button', { name: draft })).toBeVisible()
        await expect(handle).toBeFocused()
        // Moving the focus lets it go, and so does a press on blank space, which moves none.
        if (leave === 'focus') await list.getByRole('searchbox', { name: 'Search sessions' }).focus()
        else await list.getByRole('heading', { name: /^Sessions/ }).click()
        await expect(reviews.getByRole('button', { name: draft })).toHaveCount(0)
        await expect(reviews.getByRole('button', { name: /^Review session recovery,/ })).toBeVisible()
      } finally {
        fixture.assertHealthy()
      }
    })

    test('lets a row the keyboard kept in sight go once a pointer moves it on', async ({ page }, testInfo) => {
      const state = createWorkspaceFixtureState()
      state.sessionOrder.unread = []
      state.sessionCategories = {
        revision: 1,
        categories: [
          { id: 'reviews', name: 'Reviews', collapsed: true, sessions: [studio(PENDING_SESSION_ID)] },
          { id: 'archive', name: 'Archive', collapsed: true, sessions: [build(PERMISSION_SESSION_ID)] },
        ],
      }
      const fixture = await open(page, testInfo.project.use.baseURL!, state)
      try {
        const list = await sessionList(page)
        const draft = /^Draft the weekly summary,/
        const overReviews = page.getByRole('status')
          .filter({ hasText: 'Draft the weekly summary is over the Reviews category.' })
        await list.getByRole('button', { name: 'Reorder Draft the weekly summary', exact: true }).focus()
        await page.keyboard.press('Space')
        for (let step = 0; step < 10 && await overReviews.count() === 0; step += 1) await carry(page, 'ArrowUp')
        await page.keyboard.press('Space')
        const row = list.getByRole('region', { name: 'Category Reviews' }).locator('.session-item').filter({
          has: page.getByRole('button', { name: draft }),
        })
        await expect(row).toBeVisible()
        // Put down where it already is, nothing moved, and it stays in sight.
        const stay = await drag(page, device, row, row)
        await stay()
        await expect(list.locator('.sortable-dragging')).toHaveCount(0)
        await expect(row).toBeVisible()

        const archive = list.getByRole('region', { name: 'Category Archive' })
        const release = await drag(page, device, row, archive.getByRole('button', { name: /^Archive,/ }))
        await release()
        await expect.poll(() => state.sessionCategories.categories[1]?.sessions)
          .toEqual([build(PERMISSION_SESSION_ID), studio(IDLE_SESSION_ID)])
        // A pointer drop counts it, as it always has.
        await expect(list.getByRole('button', { name: draft })).toHaveCount(0)
      } finally {
        fixture.assertHealthy()
      }
    })

    for (const ui of ['classic', 'v2'] as const) test(`keeps a row the hub would not move in sight with the keyboard on it, in ${ui}`, async ({ page }, testInfo) => {
      const state = createWorkspaceFixtureState()
      if (ui === 'v2') state.settings.values.previewFeatures = { uiV2: true }
      state.sessionOrder.unread = []
      state.sessionCategories = {
        revision: 1,
        categories: [{ id: 'reviews', name: 'Reviews', collapsed: true, sessions: [studio(PENDING_SESSION_ID)] }],
      }
      const fixture = await open(page, testInfo.project.use.baseURL!, state)
      let refused = 0
      const refuseNextMove = () => page.route('**/api/session-categories/move', async (route) => {
        refused += 1
        await route.fulfill({ status: 500, json: { error: 'The hub could not save the categories.' } })
      }, { times: 1 })
      try {
        const list = await sessionList(page)
        const reviews = list.getByRole('region', { name: 'Category Reviews' })
        const draft = /^Draft the weekly summary,/
        const handle = list.getByRole('button', { name: 'Reorder Draft the weekly summary', exact: true })
        const inStudio = list.getByRole('region', { name: 'Studio', exact: true }).getByRole('button', { name: draft })
        const overReviews = page.getByRole('status')
          .filter({ hasText: 'Draft the weekly summary is over the Reviews category.' })
        const overRecovery = page.getByRole('status')
          .filter({ hasText: 'Draft the weekly summary is over Review session recovery.' })
        // Reported in its own notice, the list staying open, and not as an error
        // beside it.
        const report = page.locator(refusalNotice)
        const conversationErrors = page.locator('.update-toast--error:not(:has([aria-label="Dismiss category error"])), .error-banner')

        await refuseNextMove()
        await handle.focus()
        await page.keyboard.press('Space')
        for (let step = 0; step < 10 && await overReviews.count() === 0; step += 1) await carry(page, 'ArrowUp')
        await expect(overReviews).toHaveCount(1)
        await page.keyboard.press('Space')
        await expect.poll(() => refused).toBe(1)
        await expect(report).toContainText('Could not move Draft the weekly summary to Reviews')
        await expect(conversationErrors).toHaveCount(0)
        expect(state.sessionCategories.categories[0]?.sessions).toEqual([studio(PENDING_SESSION_ID)])
        // Back under its computer, in sight, with the focus.
        await expect(inStudio).toBeInViewport()
        await expect(handle).toBeFocused()

        // Moved in, it is kept in sight in the closed category, and the move
        // the hub took clears the report of the one it refused.
        await page.keyboard.press('Space')
        await expect(list.locator('.sortable-dragging')).toHaveCount(1)
        for (let step = 0; step < 10 && await overReviews.count() === 0; step += 1) await carry(page, 'ArrowUp')
        await expect(overReviews).toHaveCount(1)
        await page.keyboard.press('Space')
        await expect.poll(() => state.sessionCategories.categories[0]?.sessions)
          .toEqual([studio(PENDING_SESSION_ID), studio(IDLE_SESSION_ID)])
        await expect(report).toHaveCount(0)
        await expect(handle).toBeFocused()

        // A reorder refused there leaves it so.
        await refuseNextMove()
        await page.keyboard.press('Space')
        await expect(list.locator('.sortable-dragging')).toHaveCount(1)
        for (let step = 0; step < 4 && await overRecovery.count() === 0; step += 1) await carry(page, 'ArrowUp')
        await expect(overRecovery).toHaveCount(1)
        await page.keyboard.press('Space')
        await expect.poll(() => refused).toBe(2)
        await expect(report).toContainText('Could not move Draft the weekly summary within Reviews')
        // Put back by the refusal, before which it was shown first.
        await expect(reviews.locator('.session-item__open strong'))
          .toHaveText(['Review session recovery', 'Draft the weekly summary'])
        await expect(reviews.getByRole('button', { name: draft })).toBeInViewport()
        await expect(handle).toBeFocused()
        expect(state.sessionCategories.categories[0]?.sessions)
          .toEqual([studio(PENDING_SESSION_ID), studio(IDLE_SESSION_ID)])

        // Dismissed, the notice gives the focus back to the list: to the
        // category, as the row is counted there again once the focus left it.
        // First the 30 frames in which the refusal itself would still bring a
        // lost focus back.
        const dismiss = report.getByRole('button', { name: 'Dismiss category error' })
        if (device.hasTouch) {
          const box = await bounds(dismiss)
          expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(device.target)
        }
        for (let frame = 0; frame < 32; frame += 2) await nextFrames(page)
        await dismiss.focus()
        await page.keyboard.press('Enter')
        await expect(report).toHaveCount(0)
        await expect(list.locator('[data-category-toggle="reviews"]')).toBeFocused()
        await expect(conversationErrors).toHaveCount(0)
      } finally {
        fixture.assertHealthy()
      }
    })

    if (device.hasTouch) for (const ui of ['classic', 'v2'] as const) test(`keeps a refused keyboard move's notice in sight as the list is put away or widened, in ${ui}`, async ({ page }, testInfo) => {
      const state = createWorkspaceFixtureState()
      if (ui === 'v2') state.settings.values.previewFeatures = { uiV2: true }
      state.sessionOrder.unread = []
      state.sessionCategories = {
        revision: 1,
        categories: [{ id: 'reviews', name: 'Reviews', collapsed: true, sessions: [studio(PENDING_SESSION_ID)] }],
      }
      const fixture = await open(page, testInfo.project.use.baseURL!, state)
      await page.route('**/api/session-categories/move', (route) =>
        route.fulfill({ status: 500, json: { error: 'The hub could not save the categories.' } }))
      try {
        const list = await sessionList(page)
        const report = page.locator(refusalNotice)
        const dismiss = report.getByRole('button', { name: 'Dismiss category error' })
        const overReviews = page.getByRole('status')
          .filter({ hasText: 'Draft the weekly summary is over the Reviews category.' })
        const phoneSessions = page.getByRole('navigation', { name: 'Phone navigation' })
          .getByRole('button', { name: 'Sessions', exact: true })
        const opener = ui === 'v2' ? phoneSessions : page.getByRole('button', { name: 'Open sessions', exact: true })
        const moveIntoReviews = async () => {
          await list.getByRole('button', { name: 'Reorder Draft the weekly summary', exact: true }).focus()
          await page.keyboard.press('Space')
          await expect(list.locator('.sortable-dragging')).toHaveCount(1)
          for (let step = 0; step < 10 && await overReviews.count() === 0; step += 1) await carry(page, 'ArrowUp')
          await expect(overReviews).toHaveCount(1)
          await page.keyboard.press('Space')
          await expect(report).toContainText('Could not move Draft the weekly summary to Reviews')
        }

        // Put away, the list leaves the notice in sight, whose Dismiss gives
        // the focus to what brings the list back.
        await moveIntoReviews()
        if (ui === 'v2') await phoneSessions.click()
        else await page.locator('.sidebar__close').click()
        await expect(report).toBeInViewport()
        await dismiss.focus()
        await page.keyboard.press('Enter')
        await expect(report).toHaveCount(0)
        await expect(opener).toBeFocused()

        // Widened to a desktop's, the notice stays, its Dismiss keeping the focus.
        await sessionList(page)
        await moveIntoReviews()
        await dismiss.focus()
        await page.setViewportSize({ width: 1440, height: 900 })
        await expect(report).toBeInViewport()
        await expect(dismiss).toBeFocused()
      } finally {
        fixture.assertHealthy()
      }
    })

    for (const refusal of ['sign-in', 'hub'] as const) test(refusal === 'sign-in'
      ? 'says a keyboard move refused by a lapsed sign-in only through the sign-in notice'
      : 'says a keyboard move the hub refused while the sign-in lapsed once signed in again', async ({ page }, testInfo) => {
      const state = createWorkspaceFixtureState()
      state.sessionOrder.unread = []
      state.sessionCategories = {
        revision: 1,
        categories: [{ id: 'reviews', name: 'Reviews', collapsed: true, sessions: [studio(PENDING_SESSION_ID)] }],
      }
      await open(page, testInfo.project.use.baseURL!, state)
      const list = await sessionList(page)
      const draft = /^Draft the weekly summary,/
      const inReviews = list.getByRole('region', { name: 'Category Reviews' }).getByRole('button', { name: draft })
      const inStudio = list.getByRole('region', { name: 'Studio', exact: true }).getByRole('button', { name: draft })
      const signInNotice = page.locator('.sign-in-notice')
      const notice = page.locator(refusalNotice)
      const overReviews = page.getByRole('status')
        .filter({ hasText: 'Draft the weekly summary is over the Reviews category.' })
      await list.getByRole('button', { name: 'Reorder Draft the weekly summary', exact: true }).focus()
      await page.keyboard.press('Space')
      for (let step = 0; step < 10 && await overReviews.count() === 0; step += 1) await carry(page, 'ArrowUp')
      await expect(overReviews).toHaveCount(1)
      // Cloudflare Access's answer to every request once its session has lapsed;
      // the move's own answer waits until the move is shown.
      const lapsed = {
        status: 401,
        headers: {
          'www-authenticate': 'Cloudflare-Access resource_metadata="https://hub.example/.well-known/cloudflare-access-protected-resource/api"',
        },
      }
      let signedIn = false
      let move: Route | undefined
      await page.route('**/api/**', (route) => {
        if (new URL(route.request().url()).pathname === '/api/session-categories/move') {
          move = route
          return
        }
        return signedIn ? route.fallback() : route.fulfill(lapsed)
      })
      await page.keyboard.press('Space')
      await expect.poll(() => move).toBeDefined()
      await expect(inReviews).toBeVisible()
      if (refusal === 'sign-in') {
        await move!.fulfill(lapsed)
      } else {
        // A newer request finds the sign-in lapsed before the hub refuses the move.
        await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
        await expect(signInNotice).toBeVisible()
        await move!.fulfill({ status: 500, json: { error: 'The hub could not save the categories.' } })
      }
      // Put back under its computer once the move's own answer is in.
      await expect(inStudio).toBeVisible()
      await expect(signInNotice).toBeVisible()
      await expect(notice).toHaveCount(0)
      // Signed in again, as in another tab.
      signedIn = true
      await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
      await expect(signInNotice).toHaveCount(0)
      if (refusal === 'sign-in') {
        await nextFrames(page)
        await expect(notice).toHaveCount(0)
      } else {
        await expect(notice).toContainText('Could not move Draft the weekly summary to Reviews')
      }
    })

    for (const hides of ['filter', 'search'] as const) test(`gives the focus to Clear filters once a ${hides} hides a refused row and its category`, async ({ page }, testInfo) => {
      const state = createWorkspaceFixtureState()
      state.sessionOrder.unread = []
      state.sessionCategories = {
        revision: 1,
        categories: [{
          id: 'reviews', name: 'Reviews', collapsed: false,
          sessions: [studio(PENDING_SESSION_ID), studio(IDLE_SESSION_ID)],
        }],
      }
      const fixture = await open(page, testInfo.project.use.baseURL!, state)
      await page.route('**/api/session-categories/move', (route) =>
        route.fulfill({ status: 500, json: { error: 'The hub could not save the categories.' } }))
      try {
        const list = await sessionList(page)
        const handle = list.getByRole('button', { name: 'Reorder Draft the weekly summary', exact: true })
        const notice = page.locator(refusalNotice)
        const overRecovery = page.getByRole('status')
          .filter({ hasText: 'Draft the weekly summary is over Review session recovery.' })
        // Refused, a reorder inside Reviews leaves the row there.
        await handle.focus()
        await page.keyboard.press('Space')
        await expect(list.locator('.sortable-dragging')).toHaveCount(1)
        for (let step = 0; step < 4 && await overRecovery.count() === 0; step += 1) await carry(page, 'ArrowUp')
        await expect(overRecovery).toHaveCount(1)
        await page.keyboard.press('Space')
        await expect(notice).toContainText('Could not move Draft the weekly summary within Reviews')
        // Filtered or searched for something else, the row is out of the list
        // and its category's header takes no presses.
        if (hides === 'filter') {
          await list.getByRole('group', { name: 'Filter sessions' }).getByRole('button', { name: 'Needs you' }).click()
        } else {
          await list.getByRole('searchbox', { name: 'Search sessions' }).fill('recovery')
        }
        await expect(handle).toHaveCount(0)
        await expect(list.locator('[data-category-toggle="reviews"]')).toBeDisabled()
        for (let frame = 0; frame < 32; frame += 2) await nextFrames(page)
        await notice.getByRole('button', { name: 'Dismiss category error' }).focus()
        await page.keyboard.press('Enter')
        await expect(notice).toHaveCount(0)
        await expect(list.getByRole('button', { name: 'Clear filters', exact: true })).toBeFocused()
      } finally {
        fixture.assertHealthy()
      }
    })

    test('gives the focus to the chosen filter once hidden sessions leave the list with a refused row', async ({ page }, testInfo) => {
      const state = createWorkspaceFixtureState()
      state.sessionOrder.unread = []
      state.sessionOrder.hidden = [studio(IDLE_SESSION_ID)]
      state.sessionOrder.showHidden = true
      state.sessionCategories = {
        revision: 1,
        categories: [{ id: 'reviews', name: 'Reviews', collapsed: true, sessions: [studio(PENDING_SESSION_ID)] }],
      }
      const fixture = await open(page, testInfo.project.use.baseURL!, state)
      await page.route('**/api/session-categories/move', (route) =>
        route.fulfill({ status: 500, json: { error: 'The hub could not save the categories.' } }))
      try {
        const list = await sessionList(page)
        const handle = list.getByRole('button', { name: 'Reorder Draft the weekly summary', exact: true })
        const notice = page.locator(refusalNotice)
        const overReviews = page.getByRole('status')
          .filter({ hasText: 'Draft the weekly summary is over the Reviews category.' })
        await handle.focus()
        await page.keyboard.press('Space')
        for (let step = 0; step < 10 && await overReviews.count() === 0; step += 1) await carry(page, 'ArrowUp')
        await expect(overReviews).toHaveCount(1)
        await page.keyboard.press('Space')
        await expect(notice).toContainText('Could not move Draft the weekly summary to Reviews')
        // Back under its computer, the hidden session leaves the list with
        // the others; nothing narrows it, so there is nothing to clear.
        await list.getByRole('button', { name: 'Include hidden sessions' }).click()
        await expect(handle).toHaveCount(0)
        await expect(list.getByRole('button', { name: 'Clear filters', exact: true })).toHaveCount(0)
        for (let frame = 0; frame < 32; frame += 2) await nextFrames(page)
        await notice.getByRole('button', { name: 'Dismiss category error' }).focus()
        await page.keyboard.press('Enter')
        await expect(notice).toHaveCount(0)
        await expect(list.getByRole('group', { name: 'Filter sessions' }).getByRole('button', { name: 'All' })).toBeFocused()
      } finally {
        fixture.assertHealthy()
      }
    })

    test('lets go of a row moved by keyboard once a press on blank space follows at once', async ({ page }, testInfo) => {
      const state = createWorkspaceFixtureState()
      state.sessionOrder.unread = []
      state.sessionCategories = {
        revision: 1,
        categories: [{
          id: 'reviews', name: 'Reviews', collapsed: false,
          sessions: [studio(PENDING_SESSION_ID), studio(IDLE_SESSION_ID)],
        }],
      }
      const fixture = await open(page, testInfo.project.use.baseURL!, state)
      try {
        const list = await sessionList(page)
        const handle = list.getByRole('button', { name: 'Reorder Draft the weekly summary', exact: true })
        const overRecovery = page.getByRole('status')
          .filter({ hasText: 'Draft the weekly summary is over Review session recovery.' })
        await handle.focus()
        await page.keyboard.press('Space')
        await expect(list.locator('.sortable-dragging')).toHaveCount(1)
        for (let step = 0; step < 4 && await overRecovery.count() === 0; step += 1) await carry(page, 'ArrowUp')
        await expect(overRecovery).toHaveCount(1)
        // Put down and left at once: the press on blank space keeps the page's focus.
        await page.keyboard.press('Space')
        await list.getByRole('heading', { name: /^Sessions/ }).click()
        await expect.poll(() => state.sessionCategories.categories[0]?.sessions)
          .toEqual([studio(IDLE_SESSION_ID), studio(PENDING_SESSION_ID)])
        for (let frame = 0; frame < 32; frame += 2) await nextFrames(page)
        await expect(handle).not.toBeFocused()
      } finally {
        fixture.assertHealthy()
      }
    })

    test('gives the focus back after a refused keyboard move only while the user stays with the row', async ({ page }, testInfo) => {
      const state = createWorkspaceFixtureState()
      state.sessionOrder.unread = []
      // Closed, Reviews shows only counts, so a row moved in gives its header the focus.
      state.sessionCategories = {
        revision: 1,
        collapsedShows: 'none',
        categories: [{ id: 'reviews', name: 'Reviews', collapsed: true, sessions: [studio(PENDING_SESSION_ID)] }],
      }
      const fixture = await open(page, testInfo.project.use.baseURL!, state)
      const held: Route[] = []
      await page.route('**/api/session-categories/move', (route) => { held.push(route) })
      const refuse = () => held.shift()!.fulfill({ status: 500, json: { error: 'The hub could not save the categories.' } })
      try {
        const list = await sessionList(page)
        const handle = list.getByRole('button', { name: 'Reorder Draft the weekly summary', exact: true })
        const header = list.locator('[data-category-toggle="reviews"]')
        const inStudio = list.getByRole('region', { name: 'Studio', exact: true })
          .getByRole('button', { name: /^Draft the weekly summary,/ })
        const overReviews = page.getByRole('status')
          .filter({ hasText: 'Draft the weekly summary is over the Reviews category.' })
        const moveIn = async () => {
          await page.keyboard.press('Space')
          await expect(list.locator('.sortable-dragging')).toHaveCount(1)
          for (let step = 0; step < 10 && await overReviews.count() === 0; step += 1) await carry(page, 'ArrowUp')
          await expect(overReviews).toHaveCount(1)
          await page.keyboard.press('Space')
          await expect.poll(() => held.length).toBe(1)
          await expect(inStudio).toHaveCount(0)
          await expect(header).toBeFocused()
        }

        await handle.focus()
        await moveIn()
        await refuse()
        // Back under its computer, the focus comes back to it from the header.
        await expect(inStudio).toBeVisible()
        await expect(handle).toBeFocused()

        await moveIn()
        // Gone elsewhere before the hub answered, the user keeps the focus there.
        await list.getByRole('heading', { name: /^Sessions/ }).click()
        await refuse()
        await expect(inStudio).toBeVisible()
        await nextFrames(page)
        await nextFrames(page)
        await expect(handle).not.toBeFocused()
        expect(state.sessionCategories.categories[0]?.sessions).toEqual([studio(PENDING_SESSION_ID)])
      } finally {
        fixture.assertHealthy()
      }
    })

    test('moves a session dragged onto a closed category, which sums up what is in it', async ({ page }, testInfo) => {
      const state = categorizedState()
      const fixture = await open(page, testInfo.project.use.baseURL!, state)
      try {
        const list = await sessionList(page)
        const reviews = list.getByRole('region', { name: 'Category Reviews' })
        const header = reviews.getByRole('button', { name: 'Reviews, 2 need you, 1 unread, working, 4 sessions' })
        await expect(header).toHaveAttribute('aria-expanded', 'false')
        await expect(reviews.locator('.session-category__signal--attention')).toHaveText('◆2')
        await expect(reviews.locator('.session-category__signal--unread')).toHaveText('●1')
        await expect(reviews.locator('.session-category__ring')).toBeVisible()
        // What needs you and what is unread stays in sight; the rest is counted.
        for (const title of ['Review session recovery', 'Draft the weekly summary', 'Approve the document check']) {
          await expect(reviews.getByRole('button', { name: new RegExp(`^${title},`) })).toBeVisible()
        }
        await expect(reviews.getByRole('button', { name: /^Check handbook links,/ })).toHaveCount(0)
        await expect(reviews.getByRole('button', { name: 'Show 1 more session in Reviews' })).toBeVisible()
        if (device.name === 'phone') {
          expect((await bounds(reviews.getByRole('button', { name: 'Show 1 more session in Reviews' }))).height)
            .toBeGreaterThanOrEqual(device.target)
        }
        await screenshot(page, `${device.name}-collapsed`)

        // Its own menu takes the focus, and Escape gives it back.
        const actions = reviews.getByRole('button', { name: 'Category actions for Reviews' })
        await actions.click()
        const menu = page.getByRole('menu', { name: 'Category actions for Reviews' })
        await expect(menu.getByRole('menuitem', { name: 'New session in Reviews' })).toBeFocused()
        await expect(menu.getByRole('menuitem', { name: 'Move up' })).toBeDisabled()
        await page.keyboard.press('ArrowDown')
        await expect(menu.getByRole('menuitem', { name: 'Mark all as read' })).toBeFocused()
        if (device.name === 'phone') {
          for (const item of await menu.getByRole('menuitem').all()) {
            expect((await bounds(item)).height).toBeGreaterThanOrEqual(device.target)
          }
        }
        await screenshot(page, `${device.name}-menu`)
        await page.keyboard.press('Escape')
        await expect(menu).toHaveCount(0)
        await expect(actions).toBeFocused()
        // The phone's drawer stays open: Escape was the menu's.
        await expect(list).toBeVisible()

        const plans = list.getByRole('region', { name: 'Category Plans' })
        const release = await drag(page, device, plans.locator('.session-item').filter({ hasText: 'Plan the knowledge workspace' }), header)
        await expect(reviews).toHaveClass(/session-category--drop-target/)
        await release()

        await expect.poll(() => state.sessionCategories.categories.map(({ id, sessions }) => [id, sessions])).toEqual([
          ['reviews', [studio(PENDING_SESSION_ID), build(BACKGROUND_SESSION_ID), studio(IDLE_SESSION_ID),
            build(PERMISSION_SESSION_ID), studio(SELECTED_SESSION_ID)]],
          ['plans', []],
        ])
        // Still closed, and the open session stays in sight in it.
        await expect(reviews.getByRole('button', { name: /^Reviews, .*5 sessions$/ })).toHaveAttribute('aria-expanded', 'false')
        await expect(reviews.getByRole('button', { name: /^Plan the knowledge workspace,/ })).toBeVisible()
        await expect(plans.getByText('Drag sessions here', { exact: true })).toBeVisible()

        await reviews.getByRole('button', { name: 'Show 1 more session in Reviews' }).click()
        await expect(reviews.getByRole('button', { name: 'Reviews, 5 sessions' })).toHaveAttribute('aria-expanded', 'true')
        await expect(reviews.getByRole('button', { name: /^Check handbook links,/ })).toBeVisible()
        await expect.poll(() => state.sessionCategories.categories[0].collapsed).toBe(false)
      } finally {
        fixture.assertHealthy()
      }
    })

    test('starts a session in a category beside its latest one, and says why one cannot start', async ({ page }, testInfo) => {
      const state = categorizedState()
      state.sessionCategories = {
        revision: 4,
        categories: [
          ...state.sessionCategories.categories,
          { id: 'away', name: 'Away', collapsed: false, sessions: [`fixture-travel:${OFFLINE_SESSION_ID}`] },
        ],
      }
      const fixture = await open(page, testInfo.project.use.baseURL!, state)
      try {
        let list = await sessionList(page)
        await list.getByRole('region', { name: 'Category Plans' })
          .getByRole('button', { name: 'Category actions for Plans' }).click()
        const menu = page.getByRole('menu', { name: 'Category actions for Plans' })
        const start = menu.getByRole('menuitem', { name: 'New session in Plans' })
        await expect(start).toBeFocused()
        await expect(start).toHaveAccessibleDescription('~/field-notes on Studio')
        expect((await bounds(start)).height).toBeGreaterThanOrEqual(device.target)
        // The wider menu stays on screen.
        const panel = await bounds(menu)
        expect(panel.x).toBeGreaterThanOrEqual(0)
        expect(panel.x + panel.width).toBeLessThanOrEqual(device.viewport.width)
        await screenshot(page, `${device.name}-new-session-menu`)
        await start.click()

        // Where Plans' latest session works, with New session's defaults, and in Plans.
        await expect.poll(() => state.sessions.find(({ id }) => id === 'fixture-started-1'))
          .toMatchObject({ computerId: 'fixture-studio', cwd: '/home/demo/field-notes', provider: 'copilot', executionMode: 'tmux' })
        await expect.poll(() => state.sessionCategories.categories.find(({ id }) => id === 'plans')?.sessions)
          .toEqual([studio(SELECTED_SESSION_ID), studio('fixture-started-1')])
        await expect(page.getByRole('status').filter({ hasText: 'Started field-notes in Plans' })).toHaveCount(1)
        list = await sessionList(page)
        await expect(list.getByRole('region', { name: 'Category Plans' }).getByRole('button', { name: /^field-notes,/ }))
          .toHaveAttribute('aria-current', 'page')
        await screenshot(page, `${device.name}-new-session-started`)

        // Away's latest session is on a computer that is offline.
        await list.getByRole('region', { name: 'Category Away' })
          .getByRole('button', { name: 'Category actions for Away' }).click()
        const offline = page.getByRole('menu', { name: 'Category actions for Away' })
          .getByRole('menuitem', { name: 'New session in Away' })
        await expect(offline).toBeDisabled()
        await expect(offline).toHaveAccessibleDescription('Travel laptop is offline')
        await screenshot(page, `${device.name}-new-session-offline`)
      } finally {
        fixture.assertHealthy()
      }
    })

    test('shows matches inside their categories, open, and leaves the rest out while filtering', async ({ page }, testInfo) => {
      const state = categorizedState()
      const fixture = await open(page, testInfo.project.use.baseURL!, state)
      try {
        const list = await sessionList(page)
        await list.getByRole('searchbox', { name: 'Search sessions' }).fill('handbook')
        const reviews = list.getByRole('region', { name: 'Category Reviews' })
        const header = reviews.getByRole('button', { name: 'Reviews, 1 of 4 sessions' })
        await expect(header).toHaveAttribute('aria-expanded', 'true')
        await expect(header).toBeDisabled()
        await expect(reviews.getByRole('button', { name: /^Check handbook links,/ })).toBeVisible()
        await expect(reviews.locator('.session-item')).toHaveCount(1)
        await expect(list.getByRole('region', { name: 'Category Plans' })).toHaveCount(0)
        await expect(list.getByRole('button', { name: 'New category' })).toHaveCount(0)
        // Nothing can be dragged while the list is filtered.
        await expect(reviews.locator('.drag-handle')).toHaveAttribute('aria-disabled', 'true')
        await screenshot(page, `${device.name}-filtered`)

        await list.getByRole('button', { name: 'Clear session search' }).click()
        await list.getByRole('button', { name: 'Needs you', exact: true }).click()
        await expect(reviews.locator('.session-item')).toHaveCount(2)
        await expect(list.getByRole('region', { name: 'Category Plans' })).toHaveCount(0)
        await list.getByRole('button', { name: 'Clear filters' }).click()
        await expect(reviews.getByRole('button', { name: /^Reviews,/ })).toHaveAttribute('aria-expanded', 'false')
        await expect(list.getByRole('region', { name: 'Category Plans' })).toBeVisible()
      } finally {
        fixture.assertHealthy()
      }
    })

    test('shows a closed category as counts only once App settings says so, marked while the open session is in it', async ({ page, browser }, testInfo) => {
      const state = categorizedState()
      const [reviews, plans] = state.sessionCategories.categories
      // The open session is in Reviews, which is closed.
      state.sessionCategories = {
        revision: 3,
        categories: [{ ...reviews, sessions: [...reviews.sessions, studio(SELECTED_SESSION_ID)] }, { ...plans, sessions: [] }],
      }
      const baseUrl = testInfo.project.use.baseURL!
      const fixture = await open(page, baseUrl, state)
      const other = await secondPage(browser, device, baseUrl, state)
      try {
        let list = await sessionList(page)
        const otherList = await sessionList(other.page)
        await expect.poll(() => state.eventSockets.size).toBe(2)
        // By default the open session stays in sight in it.
        await expect(list.getByRole('region', { name: 'Category Reviews' })
          .getByRole('button', { name: /^Plan the knowledge workspace,/ })).toBeVisible()

        await page.getByRole('button', { name: 'App settings', exact: true }).click()
        const dialog = page.getByRole('dialog', { name: 'App settings', exact: true })
        await dialog.getByRole('button', { name: /^Interface/ }).click()
        const choices = dialog.getByRole('group', { name: 'Collapsed categories show' })
        await expect(choices.getByRole('radio', { name: 'Sessions that need you or are unread' })).toBeChecked()
        await choices.getByRole('radio', { name: 'Counts only' }).check()
        await expect.poll(() => state.sessionCategories.collapsedShows).toBe('none')
        await choices.scrollIntoViewIfNeeded()
        await screenshot(page, `${device.name}-collapsed-setting`)
        await dialog.getByRole('button', { name: 'Close', exact: true }).click()

        // Here and on the other page alike: the header alone, counting everything in it.
        list = await sessionList(page)
        const name = 'Reviews, 2 need you, 1 unread, working, 5 sessions, open session inside'
        for (const shown of [list, otherList]) {
          const category = shown.getByRole('region', { name: 'Category Reviews' })
          const header = category.getByRole('button', { name, exact: true })
          await expect(header).toHaveAttribute('aria-expanded', 'false')
          await expect(category).toHaveClass(/session-category--holds-selected/)
          await expect(category.locator('.session-item, .session-category__more')).toHaveCount(0)
          await expect(header.locator('.session-category__signal--attention')).toHaveText('◆2')
          await expect(header.locator('.session-category__signal--unread')).toHaveText('●1')
          await expect(header.locator('.session-category__ring')).toBeVisible()
          await expect(header.locator('.session-category__summary small')).toHaveText('5')
          expect((await bounds(category)).height)
            .toBeLessThanOrEqual((await bounds(category.locator('.session-category__header'))).height + 1)
          expect((await bounds(header)).height).toBeGreaterThanOrEqual(device.target)
        }
        // Marked as the open row is: the accent tint, and a filled accent
        // marker in the margin beside it.
        const marker = await list.locator('.session-category--holds-selected > .session-category__header').evaluate((element) => {
          const style = getComputedStyle(element)
          const drawn = getComputedStyle(element, '::before')
          const probe = document.createElement('i')
          element.append(probe)
          const token = (name: string) => {
            probe.style.color = `var(${name})`
            return getComputedStyle(probe).color
          }
          const tokens = { tint: token('--accent-tint'), accent: token('--accent-foreground') }
          probe.remove()
          return {
            background: style.backgroundColor,
            ring: style.boxShadow,
            mark: { fill: drawn.backgroundColor, width: drawn.width, height: drawn.height, left: drawn.left },
            ...tokens,
          }
        })
        expect(marker.background).toBe(marker.tint)
        expect(marker.ring).toBe('none')
        expect(marker.mark).toEqual({ fill: marker.accent, width: '4px', height: '24px', left: '-9px' })
        expect(await list.locator('.session-list__scroll').evaluate(
          (element) => element.scrollWidth - element.clientWidth,
        )).toBeLessThanOrEqual(0)
        await screenshot(page, `${device.name}-counts-only`)

        // A search still opens it to its matches.
        await list.getByRole('searchbox', { name: 'Search sessions' }).fill('handbook')
        const searched = list.getByRole('region', { name: 'Category Reviews' })
        await expect(searched.getByRole('button', { name: 'Reviews, 1 of 5 sessions' })).toHaveAttribute('aria-expanded', 'true')
        await expect(searched.getByRole('button', { name: /^Check handbook links,/ })).toBeVisible()
      } finally {
        fixture.assertHealthy()
        other.fixture.assertHealthy()
        await other.context.close()
      }
    })

    test('keeps two pages on the same categories', async ({ page, browser }, testInfo) => {
      const state = categorizedState()
      const baseUrl = testInfo.project.use.baseURL!
      const fixture = await open(page, baseUrl, state)
      const other = await secondPage(browser, device, baseUrl, state)
      try {
        const list = await sessionList(page)
        const otherList = await sessionList(other.page)
        await expect.poll(() => state.eventSockets.size).toBe(2)

        await list.getByRole('button', { name: /^Reviews,/ }).click()
        await expect(otherList.getByRole('button', { name: 'Reviews, 4 sessions' })).toHaveAttribute('aria-expanded', 'true')

        await otherList.getByRole('button', { name: 'Category actions for Plans' }).click()
        await other.page.getByRole('menuitem', { name: 'Move up' }).click()
        await expect(list.getByRole('region', { name: /^Category / }).first()).toHaveAttribute('aria-label', 'Category Plans')

        await otherList.getByRole('button', { name: 'Category actions for Reviews' }).click()
        await other.page.getByRole('menuitem', { name: 'Delete category…' }).click()
        const confirm = other.page.getByRole('dialog', { name: 'Delete category' })
        await expect(confirm).toContainText('Delete Reviews? Its 4 sessions stay, under their computers.')
        await confirm.getByRole('button', { name: 'Delete category' }).click()
        await expect(list.getByRole('region', { name: 'Category Reviews' })).toHaveCount(0)
        await expect(list.getByRole('region', { name: 'Studio', exact: true })
          .getByRole('button', { name: /^Review session recovery,/ })).toBeVisible()
        expect(state.sessionCategories.categories.map(({ id }) => id)).toEqual(['plans'])
      } finally {
        fixture.assertHealthy()
        other.fixture.assertHealthy()
        await other.context.close()
      }
    })
  })
}
