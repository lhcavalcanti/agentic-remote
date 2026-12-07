import { expect, test, type Page } from '@playwright/test'
import { createWorkspaceFixtureState, setupWorkspaceFixture } from './workspace-fixtures'

/**
 * What the platform says about the window, which an installed app cannot
 * check. iOS reports a standalone window shorter by a safe area until it
 * settles, and a value read at launch or before a resume can be stale.
 * `quiet` withholds the resize events that would have corrected it.
 */
type Reported = {
  innerHeight?: number
  visualHeight?: number
  offsetTop?: number
  hidden?: boolean
  quiet?: boolean
}

const phones = [
  { name: 'iPhone', viewport: { width: 393, height: 852 }, insets: { top: 59, bottom: 34 } },
  { name: 'Android', viewport: { width: 412, height: 915 }, insets: { top: 24, bottom: 48 } },
] as const

const keyboard = 340

async function launch(page: Page, baseUrl: string, options: { standalone: boolean, reported?: Reported, oracle?: boolean }) {
  const fixture = await setupWorkspaceFixture(page, {
    baseUrl,
    knowledgeMode: 'hidden',
    realClock: true,
    state: createWorkspaceFixtureState(),
    ...(options.oracle
      ? { manager: { available: true, status: 'idle' as const, messages: [], queued: 0, managedSessions: [] } }
      : {}),
  })
  await page.addInitScript(({ standalone, reported }) => {
    const state: Reported = { ...reported }
    Object.defineProperty(window, '__reported', { value: state })
    const getter = (target: object, name: string) => {
      for (let owner: object | null = target; owner; owner = Object.getPrototypeOf(owner)) {
        const get = Object.getOwnPropertyDescriptor(owner, name)?.get
        if (get) return get
      }
      throw new Error(`No ${name} getter`)
    }
    const innerHeight = getter(window, 'innerHeight')
    Object.defineProperty(window, 'innerHeight', {
      configurable: true,
      get: () => state.innerHeight ?? innerHeight.call(window),
    })
    const viewport = window.visualViewport!
    const visualHeight = getter(viewport, 'height')
    const offsetTop = getter(viewport, 'offsetTop')
    Object.defineProperties(viewport, {
      height: {
        configurable: true,
        get: () => state.visualHeight ?? state.innerHeight ?? visualHeight.call(viewport),
      },
      offsetTop: {
        configurable: true,
        get: () => state.offsetTop ?? offsetTop.call(viewport),
      },
    })
    const visibility = getter(document, 'visibilityState')
    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      get: () => (state.hidden ? 'hidden' : visibility.call(document)),
    })
    // Registered before the app's own listeners, so it can withhold an event from them.
    const withhold = (event: Event) => {
      if (state.quiet) event.stopImmediatePropagation()
    }
    window.addEventListener('resize', withhold, true)
    viewport.addEventListener('resize', withhold, true)
    viewport.addEventListener('scroll', withhold, true)
    if (!standalone) return
    const matchMedia = window.matchMedia.bind(window)
    window.matchMedia = (query: string) => query.replace(/\s+/g, '') === '(display-mode:standalone)'
      ? {
          matches: true,
          media: query,
          onchange: null,
          addEventListener: () => undefined,
          removeEventListener: () => undefined,
          addListener: () => undefined,
          removeListener: () => undefined,
          dispatchEvent: () => false,
        }
      : matchMedia(query)
    Object.defineProperty(Navigator.prototype, 'standalone', { configurable: true, get: () => true })
  }, { standalone: options.standalone, reported: options.reported ?? {} })
  await page.goto(fixture.url)
  await expect(message(page)).toBeVisible()
  return fixture
}

function message(page: Page) {
  return page.getByRole('textbox', { name: 'Message', exact: true })
}

/** Saves what the phone shows, for a review, when a directory is given. */
async function screenshot(page: Page, name: string) {
  const directory = process.env.INSTALLED_VIEWPORT_SCREENSHOTS
  if (directory) await page.screenshot({ animations: 'disabled', path: `${directory}/${name}.png` })
}

/** Changes what the window reports, and announces it only when `events` is set. */
async function report(page: Page, reported: Reported, events: string[] = []) {
  await page.evaluate(({ reported, events }) => {
    const state = (window as unknown as { __reported: Reported }).__reported
    for (const key of Object.keys(state) as (keyof Reported)[]) delete state[key]
    Object.assign(state, reported)
    for (const type of events) {
      if (type === 'visibilitychange') document.dispatchEvent(new Event(type))
      else if (type === 'pageshow') window.dispatchEvent(new PageTransitionEvent(type, { persisted: true }))
      else if (type === 'viewport-resize') window.visualViewport!.dispatchEvent(new Event('resize'))
      else window.dispatchEvent(new Event(type))
    }
  }, { reported, events })
}

/** Where the shell and the composer end, against the window the browser lays out. */
async function layout(page: Page) {
  return page.evaluate(() => {
    const edges = (selector: string) => {
      const rect = document.querySelector(selector)!.getBoundingClientRect()
      return { top: Math.round(rect.top), bottom: Math.round(rect.bottom) }
    }
    return {
      window: document.documentElement.clientHeight,
      shell: edges('.app-shell'),
      composer: edges('.composer-area').bottom,
    }
  })
}

/** The shell meets both edges of the window and the composer ends at the bottom one, fully visible. */
async function expectFillsWindow(page: Page) {
  const height = page.viewportSize()!.height
  await expect.poll(() => layout(page), { timeout: 2_000 }).toEqual({
    window: height,
    shell: { top: 0, bottom: height },
    composer: height,
  })
  await expect(message(page)).toBeInViewport({ ratio: 1 })
  await expect(page.getByRole('button', { name: 'Send message', exact: true })).toBeInViewport({ ratio: 1 })
}

for (const phone of phones) {
  test.describe(`installed on an ${phone.name} phone`, () => {
    test.use({ viewport: phone.viewport, isMobile: true, hasTouch: true })

    test.beforeEach(async ({ page, browserName }, testInfo) => {
      if (browserName !== 'chromium') return
      // Lets the stylesheet's own standalone and safe-area rules apply too.
      const cdp = await page.context().newCDPSession(page)
      const emulate = async (what: string, send: () => Promise<unknown>) => {
        try {
          await send()
        } catch (error) {
          const description = `${what}: ${(error as Error).message}`
          testInfo.annotations.push({ type: 'unsupported', description })
          console.warn(`Not emulated: ${description}`)
        }
      }
      await emulate('display-mode', () => cdp.send('Emulation.setEmulatedMedia', {
        features: [{ name: 'display-mode', value: 'standalone' }],
      }))
      await emulate('safe-area insets', () => cdp.send('Emulation.setSafeAreaInsetsOverride', {
        insets: { top: phone.insets.top, bottom: phone.insets.bottom, left: 0, right: 0 },
      }))
    })

    test('fills the window it reports truthfully', async ({ page, baseURL }) => {
      const fixture = await launch(page, baseURL!, { standalone: true })
      try {
        await expectFillsWindow(page)
      } finally {
        fixture.assertHealthy()
      }
    })

    for (const [why, change] of [
      ['shorter by the status bar', -phone.insets.top],
      ['shorter by the home indicator', -phone.insets.bottom],
      ['taller by the status bar', phone.insets.top],
    ] as const) {
      test(`fills the window when it reports a height ${why}`, async ({ page, baseURL, browserName }) => {
        const fixture = await launch(page, baseURL!, {
          standalone: true,
          reported: { innerHeight: phone.viewport.height + change },
        })
        try {
          await screenshot(page, `${browserName}-${phone.name}-${why.replaceAll(' ', '-')}`)
          await expectFillsWindow(page)
        } finally {
          fixture.assertHealthy()
        }
      })
    }

    test('fills the window with Oracle open when it reports a shorter height', async ({ page, baseURL }) => {
      const fixture = await launch(page, baseURL!, {
        standalone: true,
        oracle: true,
        reported: { innerHeight: phone.viewport.height - phone.insets.top },
      })
      try {
        await page.locator('main').getByRole('button', { name: /^Oracle/ }).first().click()
        const panel = page.locator('#oracle-panel')
        await expect(panel).toBeVisible()
        await expect.poll(async () => {
          const box = (await panel.boundingBox())!
          return { top: Math.round(box.y), bottom: Math.round(box.y + box.height) }
        }).toEqual({ top: 0, bottom: phone.viewport.height })
        await expect(panel.locator('.manager-composer')).toBeInViewport({ ratio: 1 })
      } finally {
        fixture.assertHealthy()
      }
    })

    test('fills a window that settles after launch without a resize event', async ({ page, baseURL }) => {
      const fixture = await launch(page, baseURL!, {
        standalone: true,
        reported: { innerHeight: phone.viewport.height - phone.insets.top },
      })
      try {
        await report(page, { quiet: true })
        await expectFillsWindow(page)
      } finally {
        fixture.assertHealthy()
      }
    })

    for (const [why, change] of [['shrinks', -phone.insets.bottom], ['grows', phone.insets.top]] as const) {
      test(`follows a window that ${why} without a resize event`, async ({ page, baseURL }) => {
        const fixture = await launch(page, baseURL!, { standalone: true })
        try {
          await report(page, { quiet: true })
          await page.setViewportSize({ ...phone.viewport, height: phone.viewport.height + change })
          await expectFillsWindow(page)
        } finally {
          fixture.assertHealthy()
        }
      })
    }

    // Each event alone must bring the window back: a resume can announce either.
    for (const event of ['visibilitychange', 'pageshow'] as const) {
      test(`fills the window again on ${event} when the keyboard closed while it was hidden`, async ({ page, baseURL }) => {
        const fixture = await launch(page, baseURL!, { standalone: true })
        try {
          await message(page).focus()
          await report(page, { visualHeight: phone.viewport.height - keyboard }, ['viewport-resize'])
          await expect(page.locator('.app-shell')).toHaveClass(/app-shell--keyboard-open/)
          // The app reads the viewport again up to half a second after a change;
          // someone typing leaves it long after those reads.
          await page.waitForTimeout(600)
          // The system put the keyboard away while the app was in the background.
          if (event === 'visibilitychange') {
            await report(page, { hidden: true, quiet: true }, ['visibilitychange'])
            await report(page, { quiet: true }, ['visibilitychange'])
          } else {
            await report(page, { quiet: true }, ['pageshow'])
          }
          await expect(page.locator('.app-shell')).not.toHaveClass(/app-shell--keyboard-open/)
          await expectFillsWindow(page)
        } finally {
          fixture.assertHealthy()
        }
      })
    }

    test('keeps the composer above a keyboard that stays open while the phone turns', async ({ page, baseURL }) => {
      const landscape = { width: phone.viewport.height, height: phone.viewport.width }
      await page.setViewportSize(landscape)
      const fixture = await launch(page, baseURL!, { standalone: true })
      try {
        await message(page).focus()
        await report(page, { visualHeight: landscape.height - 200 }, ['viewport-resize'])
        const shell = page.locator('.app-shell')
        await expect(shell).toHaveClass(/app-shell--keyboard-open/)
        // Upright with the keyboard still up, which iOS can take out of innerHeight too.
        const visible = phone.viewport.height - keyboard
        await report(page, { innerHeight: visible, visualHeight: visible })
        await page.setViewportSize(phone.viewport)
        await expect(shell).toHaveClass(/app-shell--keyboard-open/)
        await expect.poll(async () => (await layout(page)).composer).toBe(visible)
      } finally {
        fixture.assertHealthy()
      }
    })

    test('keeps the composer above the keyboard and fills the window once it closes', async ({ page, baseURL }) => {
      const fixture = await launch(page, baseURL!, { standalone: true })
      try {
        await message(page).focus()
        const visible = phone.viewport.height - keyboard
        await report(page, { visualHeight: visible }, ['viewport-resize'])
        const shell = page.locator('.app-shell')
        await expect(shell).toHaveClass(/app-shell--keyboard-open/)
        await expect(shell).toHaveCSS('--visual-viewport-height', `${visible}px`)
        await expect.poll(async () => (await layout(page)).shell.bottom).toBe(visible)
        expect((await layout(page)).composer).toBe(visible)

        await message(page).blur()
        await report(page, {}, ['viewport-resize'])
        await expect(shell).not.toHaveClass(/app-shell--keyboard-open/)
        await expectFillsWindow(page)
      } finally {
        fixture.assertHealthy()
      }
    })
  })
}

test.describe('in a phone browser tab', () => {
  test.use({ viewport: { width: 393, height: 852 }, isMobile: true, hasTouch: true })

  test('still follows the visual viewport while the toolbar takes space', async ({ page, baseURL }) => {
    const fixture = await launch(page, baseURL!, { standalone: false })
    try {
      await report(page, { visualHeight: 760, offsetTop: 12 }, ['viewport-resize'])
      const shell = page.locator('.app-shell')
      await expect(shell).toHaveCSS('--visual-viewport-height', '760px')
      await expect.poll(async () => (await layout(page)).shell).toEqual({ top: 12, bottom: 772 })
    } finally {
      fixture.assertHealthy()
    }
  })
})
