import path from 'node:path'
import { expect, test, type Page } from '@playwright/test'
import { captureOutputDirectory } from './fixture-frontend'
import { installFakeDictationCapture } from './fixtures/fake-dictation'
import { createWorkspaceFixtureState, SELECTED_SESSION_ID, setupWorkspaceFixture } from './workspace-fixtures'

const desktop = { name: 'desktop', viewport: { width: 1440, height: 900 }, hasTouch: false }
const phone = { name: 'phone', viewport: { width: 390, height: 844 }, hasTouch: true }

test.describe('v2-listening visuals on a phone', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: phone.viewport, timezoneId: 'UTC' })

  for (const [variant, appearance, reducedMotion] of [
    ['bars', 'graphite', 'no-preference'],
    ['center', 'light', 'no-preference'],
    ['halo', 'graphite', 'no-preference'],
    ['center', 'graphite', 'reduce'],
  ] as const) {
    test(`v2-listening-${variant}-${reducedMotion}`, async ({ page, baseURL }) => {
      await page.emulateMedia({ reducedMotion })
      const state = createWorkspaceFixtureState()
      state.settings.values = { previewFeatures: { uiV2: true }, appearance }
      const { fixture } = await open(page, baseURL!, 'ready', state, undefined, true)
      try {
        await expect(page.locator('html')).toHaveAttribute('data-appearance', appearance)
        if (variant !== 'bars') {
          await page.getByRole('navigation', { name: 'Phone navigation' }).getByRole('button', { name: 'Settings', exact: true }).tap()
          const settings = page.getByRole('main', { name: 'App settings' })
          await settings.getByRole('button', { name: /^Interface/ }).tap()
          await settings.getByRole('combobox', { name: 'Listening visual' }).selectOption(variant)
          await settings.getByRole('button', { name: 'Close settings' }).tap()
          await expect(settings).toBeHidden()
          if (variant === 'halo') await page.reload()
        }
        await page.clock.install()
        await page.getByRole('button', { name: 'Start microphone recording' }).tap()
        const visual = page.locator(`.listening-visual--${variant}`)
        await expect(page.locator('.composer-dictation-status')).toHaveText('Listening · 0:00')
        await expect(visual).toBeVisible()
        await expect(visual).toHaveAttribute('aria-hidden', 'true')
        await expect(visual).toHaveAttribute('data-motion', reducedMotion === 'reduce' ? 'static' : 'live')
        await page.clock.pauseAt(Date.now() + 100)
        const signal = () => visual.evaluate((element) => element.classList.contains('listening-visual--halo')
          ? (element as HTMLElement).style.getPropertyValue('--listening-scale')
          : element.querySelector('.listening-visual__signal')?.getAttribute('d'))
        const quiet = await signal()
        await page.evaluate((levels) => window.dispatchEvent(new CustomEvent('fixture:dictation-levels', { detail: levels })),
          [0.02, 0.06, 0.15, 0.32, 0.2, 0.08, 0.03, 0.16, 0.31, 0.45, 0.23, 0.11, 0.19, 0.31, 0.37, 0.21, 0.12, 0.04, 0.16, 0.27, 0.38])
        await page.clock.runFor(64)
        expect(await signal()).not.toBe(quiet)
        if (reducedMotion === 'reduce') {
          expect((await signal())?.match(/M/g)?.length).toBe(4)
        }
        const clip = variant === 'center' ? undefined : (await page.locator('.composer-area').boundingBox())!
        expect(await page.screenshot({ animations: 'disabled', caret: 'hide', clip }))
          .toMatchSnapshot(`v2-listening-${variant}-${reducedMotion}.png`, { maxDiffPixels: 0, threshold: 0.01 })
        await page.clock.resume()
        if (variant === 'center') {
          const stop = page.getByRole('button', { name: 'Stop', exact: true })
          await expect(stop).toBeInViewport()
          const bounds = (await stop.boundingBox())!
          expect(Math.min(bounds.width, bounds.height)).toBeGreaterThanOrEqual(44)
          const timeline = (await page.locator('.timeline').boundingBox())!
          const card = (await page.locator('.listening-stage__card').boundingBox())!
          expect(Math.abs(card.y + card.height / 2 - (timeline.y + timeline.height / 2))).toBeLessThan(2)
          await stop.press('Enter')
          await expect(visual).toHaveCount(0)
          await expect(page.getByRole('button', { name: 'Start microphone recording' })).toBeFocused()
        } else {
          await page.getByRole('button', { name: 'Cancel dictation' }).tap()
          await expect(visual).toHaveCount(0)
        }
      } finally {
        fixture.assertHealthy()
      }
    })
  }

  test('v2-listening Oracle shares the composer waveform when dictating', async ({ page, baseURL }) => {
    const state = createWorkspaceFixtureState()
    state.settings.values.previewFeatures = { uiV2: true }
    const { fixture } = await open(page, baseURL!, 'ready', state, undefined, true)
    await page.route('**/api/manager', (route) => route.fulfill({ json: {
      available: true, status: 'idle', messages: [], queued: 0, managedSessions: [],
    } }))
    try {
      await page.reload()
      await page.getByRole('navigation', { name: 'Phone navigation' }).getByRole('button', { name: /^Oracle/ }).tap()
      const oracle = page.getByRole('dialog', { name: 'Oracle', exact: true })
      await oracle.getByRole('button', { name: 'Dictate to Oracle' }).tap()
      const visual = oracle.locator('.listening-visual--bars')
      await expect(visual).toBeVisible()
      const signal = visual.locator('.listening-visual__signal')
      await expect(signal).toHaveAttribute('d', /^M/)
      const quiet = await signal.getAttribute('d')
      await page.evaluate(() => window.dispatchEvent(new CustomEvent('fixture:dictation-levels', { detail: [0.2, 0.3] })))
      await expect(signal).not.toHaveAttribute('d', quiet!)
      await oracle.getByRole('button', { name: 'Cancel dictation' }).tap()
      await expect(visual).toHaveCount(0)
    } finally {
      fixture.assertHealthy()
    }
  })
})

/**
 * The synthetic workspace, except that live dictation goes to the E2E
 * server, whose fake engine hears a scripted sentence through the real
 * routes, host and word agreement. The microphone is a generated tone.
 */
async function open(page: Page, baseUrl: string, engine: 'ready' | 'failed' = 'ready',
  state?: ReturnType<typeof createWorkspaceFixtureState>, stopGate?: Promise<void>, manualLevels = false) {
  await installFakeDictationCapture(page, manualLevels)
  const fixture = await setupWorkspaceFixture(page, {
    baseUrl, knowledgeMode: 'hidden', state, preserveStorageOnReload: manualLevels,
    appearance: state?.settings.values.appearance === 'light' ? 'light' : undefined,
  })
  const context = page.context()
  await context.route((url) => url.pathname.startsWith('/api/dictation/') ||
    url.pathname === '/api/transcriptions/owner', (route) => route.continue())
  await context.routeWebSocket((url) => url.pathname === '/api/dictation', (socket) => {
    const server = socket.connectToServer()
    if (stopGate) {
      socket.onMessage(async (message) => {
        if (typeof message === 'string' && JSON.parse(message).type === 'stop') await stopGate
        server.send(message)
      })
    }
  })
  expect((await page.request.post('/__e2e/dictation/reset', { data: { state: engine } })).ok()).toBe(true)
  await page.goto(fixture.url)
  const composer = page.getByRole('textbox', { name: 'Message' })
  await expect(composer).toBeVisible()
  return { fixture, composer }
}

/** Saves a screenshot for review when AGENTIC_REMOTE_DICTATION_SHOTS names a folder. */
async function shot(page: Page, name: string) {
  const folder = process.env.AGENTIC_REMOTE_DICTATION_SHOTS?.trim()
  if (!folder) return
  await page.screenshot({ path: path.join(await captureOutputDirectory(folder), `${name}.png`) })
}

for (const device of [desktop, phone]) {
  test.describe(`live dictation on a ${device.name}`, () => {
    test.use({ hasTouch: device.hasTouch, viewport: device.viewport })

    test('shows the words while speaking and the final text after Stop', async ({ page }, testInfo) => {
      const { fixture, composer } = await open(page, testInfo.project.use.baseURL!)
      await composer.fill('Notes: ')
      await shot(page, `${device.name}-idle`)

      await page.getByRole('button', { name: 'Start microphone recording' }).click()
      await expect(page.getByText(/^Listening · 0:0\d$/)).toBeVisible()
      // A click hands a desktop keyboard to the message box, where Enter
      // sends; a phone keeps its keyboard down.
      if (device.hasTouch) await expect(composer).not.toBeFocused()
      else await expect(composer).toBeFocused()
      await expect(composer).toHaveValue(/^Notes: draft the release/, { timeout: 15_000 })
      const send = page.getByRole('button', { name: 'Send message' })
      await expect(send).toBeEnabled()
      await expect(send).toHaveAttribute('title', /^Stop dictation and send/)
      await shot(page, `${device.name}-listening`)

      await expect(composer).toHaveValue(/friday$/, { timeout: 15_000 })
      await page.getByRole('button', { name: 'Stop dictation' }).click()
      await expect(composer).toHaveValue('Notes: Draft the release notes for Friday.', { timeout: 15_000 })
      await expect(page.getByRole('button', { name: 'Start microphone recording' })).toBeVisible()
      // Clicking Stop leaves the keyboard where it was.
      if (!device.hasTouch) await expect(composer).toBeFocused()
      await shot(page, `${device.name}-finalized`)
      fixture.assertHealthy()
    })

    test(`${device.hasTouch ? 'Send' : 'Enter'} while listening stops and sends the final text`, async ({ page }, testInfo) => {
      const { fixture, composer } = await open(page, testInfo.project.use.baseURL!)
      await composer.fill('Notes: ')
      await page.getByRole('button', { name: 'Start microphone recording' }).click()
      await expect(composer).toHaveValue(/friday$/, { timeout: 15_000 })
      const sent = page.waitForRequest((request) =>
        request.method() === 'POST' && new URL(request.url()).pathname.endsWith('/messages'))
      if (device.hasTouch) await page.getByRole('button', { name: 'Send message' }).click()
      // Wherever the click on the microphone left the keyboard.
      else await page.keyboard.press('Enter')
      const body = (await sent).postDataJSON() as { content: string; enqueue?: boolean }
      expect(body).toMatchObject({ content: 'Notes: Draft the release notes for Friday.' })
      expect(body.enqueue).toBeFalsy()
      await expect(composer).toHaveValue('')
      await expect(page.getByRole('button', { name: 'Start microphone recording' })).toBeVisible()
      fixture.assertHealthy()
    })

    test('keeps the newest words in view in a full text box', async ({ page }, testInfo) => {
      const { fixture, composer } = await open(page, testInfo.project.use.baseURL!)
      await composer.fill(`${Array.from({ length: 40 }, (_, index) => `Earlier note ${index + 1}`).join('\n')}\n`)
      // The caret and the view at the end, as typing leaves them.
      await composer.evaluate((textarea: HTMLTextAreaElement) => {
        textarea.setSelectionRange(textarea.value.length, textarea.value.length)
        textarea.scrollTop = textarea.scrollHeight
      })
      await page.getByRole('button', { name: 'Start microphone recording' }).click()
      await expect(composer).toHaveValue(/friday$/, { timeout: 15_000 })
      const view = await composer.evaluate((textarea: HTMLTextAreaElement) => ({
        overflow: textarea.scrollHeight - textarea.clientHeight,
        belowView: textarea.scrollHeight - textarea.scrollTop - textarea.clientHeight,
      }))
      expect(view.overflow).toBeGreaterThan(0)
      expect(view.belowView).toBeLessThanOrEqual(2)
      await shot(page, `${device.name}-following`)
      await page.getByRole('button', { name: 'Cancel dictation' }).click()
      fixture.assertHealthy()
    })
  })
}

test.describe('live dictation before other text on a phone', () => {
  test.use({ hasTouch: true, viewport: phone.viewport })

  test('keeps the newest words in view as they push the text below down', async ({ page }, testInfo) => {
    const { fixture, composer } = await open(page, testInfo.project.use.baseURL!)
    const lines = Array.from({ length: 40 }, (_, index) => `Earlier note ${index + 1}`)
    await composer.fill(lines.join('\n'))
    // The tenth line padded to nearly the full width, so the dictated words
    // have to wrap onto a line of their own.
    lines[9] = await composer.evaluate((textarea: HTMLTextAreaElement, start: string) => {
      const style = getComputedStyle(textarea)
      const px = (value: string) => Number.parseFloat(value) || 0
      const context = document.createElement('canvas').getContext('2d')!
      context.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
      const room = textarea.clientWidth - px(style.paddingLeft) - px(style.paddingRight) - 4 * context.measureText('x').width
      let line = start
      while (context.measureText(`${line}x`).width <= room) line += 'x'
      return line
    }, 'Earlier note 10 ')
    await composer.fill(lines.join('\n'))
    // The caret at the end of the tenth line, at the bottom of the view.
    const before = await composer.evaluate((textarea: HTMLTextAreaElement, caret: number) => {
      textarea.setSelectionRange(caret, caret)
      const style = getComputedStyle(textarea)
      const px = (value: string) => Number.parseFloat(value) || 0
      textarea.scrollTop = px(style.paddingTop) + 10 * px(style.lineHeight) + px(style.paddingBottom) - textarea.clientHeight
      return { top: textarea.scrollTop, height: textarea.scrollHeight }
    }, lines.slice(0, 10).join('\n').length)
    await page.getByRole('button', { name: 'Start microphone recording' }).click()
    await expect(composer).not.toBeFocused()
    await expect(composer).toHaveValue(/^(.*\n){9}Earlier note 10 x+ draft the release notes for friday\nEarlier note 11\n/, { timeout: 15_000 })
    const after = await composer.evaluate((textarea: HTMLTextAreaElement) => ({ top: textarea.scrollTop, height: textarea.scrollHeight }))
    // The words wrapped their line, pushing the lines below down; the view moved with them.
    expect(after.height).toBeGreaterThan(before.height)
    expect(after.top - before.top).toBeGreaterThanOrEqual(after.height - before.height - 2)
    await page.getByRole('button', { name: 'Cancel dictation' }).click()
    await expect(composer).toHaveValue(lines.join('\n'))
    fixture.assertHealthy()
  })
})

test.describe('live dictation', () => {
  test.use({ hasTouch: false, viewport: desktop.viewport })

  test('Cancel takes the dictated words back out', async ({ page }, testInfo) => {
    const { fixture, composer } = await open(page, testInfo.project.use.baseURL!)
    await composer.fill('Keep this')
    await page.getByRole('button', { name: 'Start microphone recording' }).click()
    await expect(composer).toHaveValue(/^Keep this draft/, { timeout: 15_000 })
    await page.getByRole('button', { name: 'Cancel dictation' }).click()
    await expect(composer).toHaveValue('Keep this')
    await expect(page.getByRole('button', { name: 'Start microphone recording' })).toBeFocused()
    fixture.assertHealthy()
  })

  test('a microphone started from the keyboard keeps focus, so a key press stops and keeps the words', async ({ page }, testInfo) => {
    const { fixture, composer } = await open(page, testInfo.project.use.baseURL!)
    const sent: string[] = []
    page.on('request', (request) => {
      if (request.method() === 'POST' && new URL(request.url()).pathname.endsWith('/messages')) sent.push(request.url())
    })
    await page.getByRole('button', { name: 'Start microphone recording' }).focus()
    await page.keyboard.press('Space')
    await expect(composer).toHaveValue(/friday$/, { timeout: 15_000 })
    await expect(page.getByRole('button', { name: 'Stop dictation' })).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(composer).toHaveValue('Draft the release notes for Friday.', { timeout: 15_000 })
    await expect(page.getByRole('button', { name: 'Start microphone recording' })).toBeFocused()
    expect(sent).toEqual([])
    fixture.assertHealthy()
  })

  test('records and uploads when the transcription computer cannot dictate live', async ({ page }, testInfo) => {
    const { fixture, composer } = await open(page, testInfo.project.use.baseURL!, 'failed')
    await page.getByRole('button', { name: 'Start microphone recording' }).click()
    await expect(page.locator('.recording-panel')).toContainText('Recording 0:0')
    await page.getByRole('button', { name: /Stop & transcribe/ }).click()
    await expect(composer).toHaveValue('Transcribed fixture note')
    fixture.assertHealthy()
  })

  test('does not fall back when a rolled-back hub rejects a pinned ticket', async ({ page }, testInfo) => {
    const { fixture, composer } = await open(page, testInfo.project.use.baseURL!)
    const audioRequests: string[] = []
    page.on('request', (request) => {
      const { pathname } = new URL(request.url())
      if (request.method() === 'POST' && /^\/api\/(dictation|transcriptions)\b/.test(pathname)) audioRequests.push(pathname)
    })
    await page.route('**/api/dictation/pinned-tickets', (route) =>
      route.fulfill({ status: 404, json: { error: 'Route not found' } }))
    await composer.fill('Keep this draft')
    await page.getByRole('button', { name: 'Start microphone recording' }).click()

    await expect(page.getByRole('alert').getByText(/reload the page before trying again/i)).toBeVisible()
    await expect(composer).toHaveValue('Keep this draft')
    await expect(page.locator('.recording-panel')).toHaveCount(0)
    expect(audioRequests).toEqual(['/api/dictation/pinned-tickets'])
    fixture.assertHealthy()
  })

  test('v2-composer keeps background-only live dictation readable at 320px', async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 320, height: 640 })
    const state = createWorkspaceFixtureState()
    state.settings = { revision: 1, values: { previewFeatures: { uiV2: true } }, keyRevisions: { previewFeatures: 1 } }
    const session = state.sessions.find((entry) => entry.id === SELECTED_SESSION_ID)!
    session.status = 'running'
    session.foregroundTurnActive = false
    let releaseStop!: () => void
    const stopGate = new Promise<void>((resolve) => { releaseStop = resolve })
    const { fixture, composer } = await open(page, testInfo.project.use.baseURL!, 'ready', state, stopGate)
    try {
      await expect(page.locator('.app-shell')).toHaveAttribute('data-ui', 'v2')
      await composer.fill('Notes: ')
      await page.getByRole('button', { name: 'Start microphone recording' }).click()
      const status = page.locator('.composer-dictation-status')
      await expect(status).toContainText('Listening')
      expect(await status.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true)
      const stop = page.getByRole('button', { name: 'Stop dictation', exact: true })
      await page.keyboard.press('Tab')
      await stop.focus()
      await expect(stop).toHaveCSS('outline-style', 'solid')
      expect(await stop.evaluate((element) => {
        const style = getComputedStyle(element)
        return style.outlineColor !== style.backgroundColor && style.outlineColor === style.color
      })).toBe(true)
      await stop.press('Enter')
      await expect(stop).toHaveAttribute('aria-disabled', 'true')
      expect(await stop.evaluate((element) => {
        const style = getComputedStyle(element)
        const focus = style.getPropertyValue('--focus-ring').trim()
        const probe = document.createElement('span')
        probe.style.color = focus
        element.append(probe)
        const expected = getComputedStyle(probe).color
        probe.remove()
        return style.outlineColor === expected
      })).toBe(true)
      releaseStop()
      await expect(page.getByRole('button', { name: 'Start microphone recording' })).toBeVisible()
    } finally {
      releaseStop()
      fixture.assertHealthy()
    }
  })

  test('fits its controls in a 320 px wide phone', async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 320, height: 640 })
    const { fixture, composer } = await open(page, testInfo.project.use.baseURL!)
    await page.getByRole('button', { name: 'Start microphone recording' }).click()
    await expect(composer).toHaveValue(/draft/, { timeout: 15_000 })
    for (const name of ['Stop dictation', 'Cancel dictation']) {
      const box = (await page.getByRole('button', { name }).boundingBox())!
      expect(box.width).toBeGreaterThanOrEqual(40)
      expect(box.height).toBeGreaterThanOrEqual(40)
    }
    const overflow = await page.locator('.composer-actions').evaluate((row) => row.scrollWidth - row.clientWidth)
    expect(overflow).toBeLessThanOrEqual(0)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
    await shot(page, 'phone-320-listening')
    await page.getByRole('button', { name: 'Stop dictation' }).click()
    await expect(page.getByRole('button', { name: 'Start microphone recording' })).toBeVisible({ timeout: 15_000 })
    fixture.assertHealthy()
  })
})
