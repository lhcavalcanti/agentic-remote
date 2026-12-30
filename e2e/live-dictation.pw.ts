import path from 'node:path'
import { expect, test, type Page } from '@playwright/test'
import { captureOutputDirectory } from './fixture-frontend'
import { installFakeDictationCapture } from './fixtures/fake-dictation'
import { createWorkspaceFixtureState, FIXTURE_NOW, SELECTED_SESSION_ID, setupWorkspaceFixture } from './workspace-fixtures'

const desktop = { name: 'desktop', viewport: { width: 1440, height: 900 }, hasTouch: false }
const phone = { name: 'phone', viewport: { width: 390, height: 844 }, hasTouch: true }

test.describe('v2-listening visuals on a phone', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: phone.viewport, timezoneId: 'UTC' })

  for (const preference of ['center', 'halo']) {
    test(`keeps Bars with the retired ${preference} preference`, async ({ page, baseURL }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' })
      const state = createWorkspaceFixtureState()
      state.settings.values.previewFeatures = { uiV2: true }
      const { fixture } = await open(page, baseURL!, 'ready', state, undefined, true)
      try {
        await page.evaluate((value) => localStorage.setItem('agentic-remote:listening-visual', value), preference)
        await page.reload()
        await page.getByRole('button', { name: 'Start microphone recording' }).tap()
        const bars = page.locator('.listening-visual--bars')
        await expect(bars).toHaveAttribute('data-motion', 'static')
        await expect(bars.locator('.listening-visual__ticks')).toBeVisible()
        const signal = bars.locator('.listening-visual__signal')
        await expect(signal).toHaveAttribute('d', '')
        await page.evaluate(() => window.dispatchEvent(new CustomEvent('fixture:dictation-levels', { detail: [0.38] })))
        await expect(signal).toHaveAttribute('d', /^(?:M[^M]+){4}$/)
        await page.getByRole('button', { name: 'Cancel dictation' }).tap()
        await expect(bars).toHaveCount(0)
      } finally { fixture.assertHealthy() }
    })
  }

  test('removes the listening picker and its Settings search result', async ({ page, baseURL }) => {
    const state = createWorkspaceFixtureState()
    state.settings.values.previewFeatures = { uiV2: true }
    const fixture = await setupWorkspaceFixture(page, { baseUrl: baseURL!, knowledgeMode: 'hidden', state })
    try {
      await page.goto(fixture.url)
      await page.getByRole('navigation', { name: 'Phone navigation' }).getByRole('button', { name: 'Settings', exact: true }).tap()
      const settings = page.getByRole('main', { name: 'App settings' })
      await settings.getByRole('button', { name: /^Interface/ }).tap()
      await expect(settings.getByRole('heading', { name: 'Appearance', exact: true })).toBeVisible()
      await expect(settings.getByRole('combobox', { name: 'Listening visual' })).toHaveCount(0)
      await settings.getByRole('button', { name: 'All settings' }).tap()
      await settings.getByRole('searchbox', { name: 'Search settings' }).fill('Listening visual')
      await expect(settings.getByRole('button', { name: /^Interface/ })).toHaveCount(0)
    } finally { fixture.assertHealthy() }
  })

  test('v2-listening-bars-no-preference', async ({ page, baseURL }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    const state = createWorkspaceFixtureState()
    state.settings.values = { previewFeatures: { uiV2: true }, appearance: 'graphite' }
    const { fixture } = await open(page, baseURL!, 'ready', state, undefined, true)
    try {
      await expect(page.locator('html')).toHaveAttribute('data-appearance', 'graphite')
      await page.clock.install()
      await page.getByRole('button', { name: 'Start microphone recording' }).tap()
      const bars = page.locator('.listening-visual--bars')
      await expect(page.locator('.composer-dictation-status')).toHaveText('Listening · 0:00')
      await expect(bars).toBeVisible()
      await expect(bars).toHaveAttribute('aria-hidden', 'true')
      await expect(bars).toHaveAttribute('data-motion', 'live')
      await page.clock.pauseAt(Date.now() + 100)
      const signal = bars.locator('.listening-visual__signal')
      const quiet = await signal.getAttribute('d')
      await page.evaluate((levels) => window.dispatchEvent(new CustomEvent('fixture:dictation-levels', { detail: levels })),
        [0.02, 0.06, 0.15, 0.32, 0.2, 0.08, 0.03, 0.16, 0.31, 0.45, 0.23, 0.11, 0.19, 0.31, 0.37, 0.21, 0.12, 0.04, 0.16, 0.27, 0.38])
      await page.clock.runFor(64)
      expect(await signal.getAttribute('d')).not.toBe(quiet)
      const clip = (await page.locator('.composer-area').boundingBox())!
      expect(await page.screenshot({ animations: 'disabled', caret: 'hide', clip }))
        .toMatchSnapshot('v2-listening-bars-no-preference.png', { maxDiffPixels: 0, threshold: 0.01 })
      await page.clock.resume()
      await page.getByRole('button', { name: 'Cancel dictation' }).tap()
      await expect(bars).toHaveCount(0)
    } finally {
      fixture.assertHealthy()
    }
  })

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

  test('keeps Stop and Cancel above the keyboard in an empty Oracle thread with a multiline draft', async ({ page, baseURL }) => {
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
      await expect(oracle.getByRole('heading', { name: 'Ask about your sessions' })).toBeVisible()
      const draft = Array.from({ length: 16 }, (_, index) => `Draft note ${index + 1}`).join('\n')
      const editor = oracle.getByRole('textbox', { name: 'Message Oracle' })
      await editor.fill(draft)
      await oracle.getByRole('button', { name: 'Dictate to Oracle' }).tap()
      await expect(oracle.locator('.listening-visual--bars')).toBeVisible()
      await editor.focus()
      const keyboardTop = 420
      await page.evaluate((height) => {
        const viewport = Object.defineProperties(window.visualViewport!, {
          height: { configurable: true, value: height },
          offsetTop: { configurable: true, value: 0 },
        })
        viewport.dispatchEvent(new Event('resize'))
      }, keyboardTop)
      await expect(page.locator('.app-shell')).toHaveClass(/app-shell--keyboard-open/)
      const cancel = oracle.getByRole('button', { name: 'Cancel dictation', exact: true })
      for (const button of [oracle.getByRole('button', { name: 'Stop dictation', exact: true }), cancel]) {
        await expect.poll(async () => {
          const bounds = (await button.boundingBox())!
          return bounds.y + bounds.height
        }, { message: `${await button.getAttribute('aria-label')} should clear the keyboard` }).toBeLessThanOrEqual(keyboardTop)
      }
      await cancel.tap()
      await expect(editor).toHaveValue(draft)
    } finally { fixture.assertHealthy() }
  })

  test('v2-listening waits for a new metered stream if the preview turns on mid-dictation', async ({ page, baseURL }) => {
    const { fixture } = await open(page, baseURL!, 'ready', undefined, undefined, true)
    try {
      await page.getByRole('button', { name: 'Start microphone recording' }).tap()
      await expect(page.locator('.composer-dictation-status')).toContainText('Listening')
      const saved = await page.evaluate(async () => {
        const { settings } = await fetch('/api/settings').then((response) => response.json())
        const response = await fetch('/api/settings', {
          method: 'PATCH', headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ changes: { previewFeatures: { value: { uiV2: true }, baseRevision: settings.revision } } }),
        })
        return response.ok
      })
      expect(saved).toBe(true)
      await expect(page.locator('html')).toHaveAttribute('data-ui', 'v2')
      await expect(page.locator('.listening-visual')).toHaveCount(0)
      await page.getByRole('button', { name: 'Cancel dictation' }).tap()
      await page.getByRole('button', { name: 'Start microphone recording' }).tap()
      await expect(page.locator('.listening-visual--bars')).toBeVisible()
      await page.getByRole('button', { name: 'Cancel dictation' }).tap()
    } finally { fixture.assertHealthy() }
  })
})

/**
 * The synthetic workspace, except that live dictation goes to the E2E
 * server, whose fake engine hears a scripted sentence through the real
 * routes, host and word agreement. The microphone is a generated tone.
 */
async function open(page: Page, baseUrl: string, engine: 'ready' | 'failed' = 'ready',
  state?: ReturnType<typeof createWorkspaceFixtureState>, stopGate?: Promise<void>, manualLevels = false,
  keepStorage = manualLevels) {
  await installFakeDictationCapture(page, manualLevels)
  const fixture = await setupWorkspaceFixture(page, {
    baseUrl, knowledgeMode: 'hidden', state, preserveStorageOnReload: keepStorage,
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
  const composer = page.getByRole('textbox', { name: 'Message', exact: true })
  await expect(composer).toBeVisible()
  return { fixture, composer }
}

/** How many recordings, and seconds of them, the browser holds. */
function storedAudio(page: Page) {
  return page.evaluate(() => new Promise<[number, number]>((resolve, reject) => {
    const opening = indexedDB.open('agentic-remote-recordings')
    opening.onerror = () => reject(opening.error)
    opening.onsuccess = () => {
      const reading = opening.result.transaction(['recordings', 'parts'])
      const recordings = reading.objectStore('recordings').count()
      const parts = reading.objectStore('parts').count()
      reading.oncomplete = () => {
        opening.result.close()
        resolve([recordings.result, parts.result])
      }
    }
  }))
}

/** Saves a screenshot for review when AGENTIC_REMOTE_DICTATION_SHOTS names a folder. */
async function shot(page: Page, name: string) {
  const folder = process.env.AGENTIC_REMOTE_DICTATION_SHOTS?.trim()
  if (!folder) return
  await page.screenshot({ path: path.join(await captureOutputDirectory(folder), `${name}.png`) })
}

test('switching desktop tabs stops Oracle dictation without editing the session', async ({ page, baseURL }) => {
  const state = createWorkspaceFixtureState()
  state.settings.values.previewFeatures = { uiV2: true }
  await page.route('**/api/manager', (route) => route.fulfill({ json: {
    available: true, status: 'idle', messages: [], queued: 0, managedSessions: [],
  } }))
  const { fixture } = await open(page, baseURL!, 'ready', state)
  try {
    const message = page.getByRole('textbox', { name: 'Message', exact: true })
    await message.fill('For the session only')
    const oracle = page.getByRole('tabpanel', { name: 'Oracle' })
    await oracle.getByRole('button', { name: 'Dictate to Oracle' }).click()
    await expect(oracle.getByRole('button', { name: 'Stop dictation' })).toBeVisible()
    await page.getByRole('tab', { name: 'Knowledge' }).click()
    await page.getByRole('tab', { name: 'Oracle' }).click()
    await expect(oracle.getByRole('button', { name: 'Dictate to Oracle' })).toBeEnabled()
    await oracle.getByRole('button', { name: 'Dictate to Oracle' }).click()
    await expect(oracle.getByRole('button', { name: 'Stop dictation' })).toBeVisible()
    await page.getByRole('button', { name: 'App settings', exact: true }).click()
    await page.getByRole('button', { name: 'Close settings' }).click()
    await expect(oracle.getByRole('button', { name: 'Dictate to Oracle' })).toBeEnabled()
    await expect(message).toHaveValue('For the session only')
  } finally { fixture.assertHealthy() }
})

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

  test('keeps the audio of a recording whose text did not come, with the reason, unless nothing was said', async ({ page }, testInfo) => {
    const { fixture, composer } = await open(page, testInfo.project.use.baseURL!, 'failed')
    const row = page.getByRole('group', { name: 'Unfinished recording' })
    let upload = ''
    let answerLate!: () => void
    const late = new Promise<void>((resolve) => { answerLate = resolve })
    // An older computer sends a bare 422, for silence too.
    const answers = [
      { status: 422, json: { error: 'No speech', code: 'NO_SPEECH' } },
      ...[422, 413, 503].map((status) => ({ status, json: { error: `Answer ${status}` } })),
      'none' as const, undefined, 'late' as const,
    ]
    await page.route('**/api/transcriptions/pinned', async (route) => {
      upload = route.request().postDataBuffer()!.toString()
      const answer = answers.shift()
      if (!answer) return route.fallback()
      if (answer === 'late') await late
      return typeof answer === 'string' ? route.abort() : route.fulfill(answer)
    })
    for (const [reason, kept] of [['No speech', 0], ['Answer 422', 1], ['Answer 413', 2], ['Answer 503', 3], [/./, 4]] as const) {
      await page.clock.setFixedTime(new Date(Date.parse(FIXTURE_NOW) + kept * 1_000))
      await page.getByRole('button', { name: 'Start microphone recording' }).click()
      await expect.poll(async () => (await storedAudio(page))[0]).toBe(Math.max(kept, 1))
      await page.getByRole('button', { name: /Stop & transcribe/ }).click()
      // The first one kept brings the row, which alone says why; it goes on showing that one, the oldest.
      const error = page.getByRole('alert').filter({ hasText: reason })
      if (kept === 1) await expect(row).toContainText('wasn’t finished (0:02). Answer 422.')
      else await expect(error).toBeVisible()
      await expect(error).toHaveCount(kept === 1 ? 0 : 1)
      await expect.poll(async () => (await storedAudio(page))[0]).toBe(kept)
      await expect(row).toHaveCount(Math.min(kept, 1))
    }
    // All of it.
    await row.getByRole('button', { name: 'Get the text' }).click()
    await expect(composer).toHaveValue('Transcribed fixture note')
    expect(upload).toMatch(/filename="recording\.webm"[^]*synthetic audio 2 synthetic audio 2 /)
    await expect(row).toContainText('Answer 413')
    await expect.poll(async () => (await storedAudio(page))[0]).toBe(3)

    // What is left goes with the session's computer, also one that is being read.
    await row.getByRole('button', { name: 'Get the text' }).click()
    await expect(row).toContainText('Getting the text…')
    const { computerId } = createWorkspaceFixtureState().sessions.find(({ id }) => id === SELECTED_SESSION_ID)!
    fixture.emit({ type: 'computer.removed', computerId })
    await expect.poll(async () => (await storedAudio(page))[0]).toBe(1)
    answerLate()
    await expect.poll(() => storedAudio(page)).toEqual([0, 0])
    fixture.assertHealthy()
  })

  test('keeps the audio of a dictation whose text was not saved, and says what could not be deleted', async ({ page }, testInfo) => {
    const { fixture, composer } = await open(page, testInfo.project.use.baseURL!, 'ready', undefined, undefined, false, true)
    const start = page.getByRole('button', { name: 'Start microphone recording' })
    const row = page.getByRole('group', { name: 'Unfinished recording' })
    const dictate = async (end: string) => {
      await start.click()
      await expect.poll(async () => (await storedAudio(page))[1], { timeout: 15_000 }).toBeGreaterThan(1)
      await page.getByRole('button', { name: end }).click()
    }
    const discard = async () => {
      await row.getByRole('button', { name: 'Discard' }).click()
      await expect.poll(() => storedAudio(page)).toEqual([0, 0])
    }
    const setItem = await page.evaluateHandle(() => Storage.prototype.setItem)
    await page.evaluate(() => {
      Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError') }
    })
    await dictate('Stop dictation')
    await expect(row).toContainText('Check whether the message has its text.')
    await expect(page.getByRole('alert').filter({ hasText: 'could not be saved' })).toHaveCount(1)
    await expect(composer).toHaveValue(/^Draft the release/)
    await page.evaluate((original) => { Storage.prototype.setItem = original }, setItem)
    await discard()

    for (const [end, reason] of [
      ['Stop dictation', 'Its text is in the message. This browser could not delete the recording.'],
      ['Cancel dictation', 'This browser could not delete it.'],
    ] as const) {
      const remove = await page.evaluateHandle(() => IDBObjectStore.prototype.delete)
      await page.evaluate(() => {
        IDBObjectStore.prototype.delete = () => { throw new DOMException('Internal error', 'UnknownError') }
      })
      await dictate(end)
      await expect(row).toContainText(reason)
      await page.evaluate((original) => { IDBObjectStore.prototype.delete = original }, remove)
      await discard()
    }

    // Cancelled before it heard anything, it leaves no empty row either.
    await page.evaluate(() => {
      IDBObjectStore.prototype.delete = () => { throw new DOMException('Internal error', 'UnknownError') }
    })
    let connect!: () => void
    const connecting = new Promise<void>((resolve) => { connect = resolve })
    await page.route('**/api/dictation/pinned-tickets', async (route) => {
      await connecting
      await route.fallback()
    })
    await start.click()
    await page.getByRole('button', { name: 'Cancel dictation' }).click()
    await expect(start).toBeVisible()
    await page.waitForTimeout(500)
    expect(await storedAudio(page)).toEqual([0, 0])
    await expect(row).toHaveCount(0)
    connect()

    // Nor does one of which nothing could be stored.
    await page.evaluate(() => {
      const put = IDBObjectStore.prototype.put
      IDBObjectStore.prototype.put = function (value) {
        if (!value?.reason) throw new DOMException('full', 'QuotaExceededError')
        return put.call(this, value)
      }
    })
    await start.click()
    await expect(page.locator('.composer-dictation-status')).toContainText(/Listening · 0:0[1-9]/, { timeout: 15_000 })
    await page.getByRole('button', { name: 'Cancel dictation' }).click()
    await expect(start).toBeVisible()
    await page.waitForTimeout(500)
    expect(await storedAudio(page)).toEqual([0, 0])
    await expect(row).toHaveCount(0)
    fixture.assertHealthy()
  })

  test('says why at the bottom when another session is opened while the reason is stored', async ({ page }, testInfo) => {
    const { fixture } = await open(page, testInfo.project.use.baseURL!, 'failed')
    await page.route('**/api/transcriptions/pinned', (route) => route.fulfill({ status: 503, json: { error: 'Answer 503' } }))
    // The write of a reason takes as long as the test needs.
    await page.evaluate(() => {
      const put = IDBObjectStore.prototype.put
      let held = true
      addEventListener('fixture:stored', () => { held = false })
      IDBObjectStore.prototype.put = function (value, key) {
        if (value?.reason) {
          const hold = () => { if (held) this.count().onsuccess = hold }
          hold()
          document.title = 'storing'
        }
        return key === undefined ? put.call(this, value) : put.call(this, value, key)
      }
    })
    await page.getByRole('button', { name: 'Start microphone recording' }).click()
    await expect.poll(async () => (await storedAudio(page))[0]).toBe(1)
    await page.getByRole('button', { name: /Stop & transcribe/ }).click()
    await expect(page).toHaveTitle('storing')
    await page.getByRole('navigation', { name: 'Sessions', exact: true }).getByText('Review session recovery').click()
    await expect(page.locator('.conversation-header__title')).toContainText('Review session recovery')
    await page.evaluate(() => dispatchEvent(new Event('fixture:stored')))
    await expect(page.getByRole('alert').filter({ hasText: 'Answer 503' })).toBeVisible()
    await expect(page.getByRole('group', { name: 'Unfinished recording' })).toHaveCount(0)
    fixture.assertHealthy()
  })

  test('offers the text of a dictation whose page was ended', async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 320, height: 640 })
    const { fixture, composer } = await open(page, testInfo.project.use.baseURL!, 'ready', undefined, undefined, false, true)
    await composer.fill('Notes:')
    await page.getByRole('button', { name: 'Start microphone recording' }).click()
    await expect(composer).toHaveValue(/draft the release/, { timeout: 15_000 })
    const row = page.getByRole('group', { name: 'Unfinished recording' })
    expect((await storedAudio(page))[1]).toBeGreaterThan(1)
    await page.reload()

    await expect(row).toContainText(/^Recording from \d+:\d\d [AP]M wasn’t finished \(0:0\d\)\./)
    await expect(composer).toHaveValue('Notes:')
    for (const name of ['Get the text', 'Discard']) {
      const box = await row.getByRole('button', { name }).boundingBox()
      expect(box!.height).toBeGreaterThanOrEqual(40)
      expect(box!.x + box!.width).toBeLessThanOrEqual(320)
    }
    await shot(page, 'unfinished-320')
    const openTab = async () => {
      const tab = await page.context().newPage()
      await tab.clock.setFixedTime(new Date(FIXTURE_NOW))
      await tab.goto(fixture.url)
      const tabRow = tab.getByRole('group', { name: 'Unfinished recording' })
      await expect(tabRow).toBeVisible()
      return tabRow
    }
    // A tab closed while it reads one tells nobody, and this one stays in view and focused.
    const closedRow = await openTab()
    await closedRow.page().route('**/api/transcriptions/pinned', () => undefined)
    await closedRow.getByRole('button', { name: 'Get the text' }).click()
    await expect(row).toHaveCount(0)
    await closedRow.page().close()
    await expect(row).toBeVisible()
    const otherRow = await openTab()

    let answer!: () => void
    let answered = new Promise<void>((resolve) => { answer = resolve })
    let sound: Buffer | null = null
    let refusals = 2
    await page.route('**/api/transcriptions/pinned', async (route) => {
      sound = route.request().postDataBuffer()
      await answered
      return refusals-- > 0
        ? route.fulfill({ status: 503, json: { error: 'Parakeet is unavailable.' } })
        : route.fallback()
    })
    await row.getByRole('button', { name: 'Get the text' }).click()
    await expect(row).toContainText('Getting the text…')
    await expect(otherRow).toHaveCount(0)
    answer()
    await expect(row).toContainText('Parakeet is unavailable.')
    await expect(otherRow).toContainText('Parakeet is unavailable.')
    // It is offered there again also when the reason could not be stored.
    answered = new Promise<void>((resolve) => { answer = resolve })
    const put = await page.evaluateHandle(() => IDBObjectStore.prototype.put)
    await row.getByRole('button', { name: 'Get the text' }).click()
    await expect(otherRow).toHaveCount(0)
    await page.evaluate(() => {
      IDBObjectStore.prototype.put = () => { throw new DOMException('Internal error', 'UnknownError') }
    })
    answer()
    await expect(row).toContainText('Parakeet is unavailable.')
    await expect(otherRow).toBeVisible()
    await page.evaluate((original) => { IDBObjectStore.prototype.put = original }, put)
    await expect(composer).toHaveValue('Notes:')
    await row.getByRole('button', { name: 'Get the text' }).click()
    await expect(composer).toHaveValue('Notes:\n\nTranscribed fixture note')
    await expect(row).toHaveCount(0)
    await expect(otherRow).toHaveCount(0)
    expect(sound!.includes('RIFF')).toBe(true)
    expect(sound!.byteLength).toBeGreaterThan(32_000)
    await expect.poll(() => storedAudio(page)).toEqual([0, 0])

    // One begun in another tab since this one last looked, and closed with it.
    const recorder = await page.context().newPage()
    await installFakeDictationCapture(recorder)
    await recorder.clock.setFixedTime(new Date(FIXTURE_NOW))
    await recorder.goto(fixture.url)
    await recorder.getByRole('button', { name: 'Start microphone recording' }).click()
    await expect.poll(async () => (await storedAudio(page))[1], { timeout: 15_000 }).toBeGreaterThan(1)
    await expect(row).toHaveCount(0)
    await recorder.close()
    await expect(row).toBeVisible()
    fixture.assertHealthy()
  })

  test('keeps no audio of a dictation that ended, was discarded, or is a day old', async ({ page }, testInfo) => {
    const { fixture, composer } = await open(page, testInfo.project.use.baseURL!, 'ready', undefined, undefined, false, true)
    const start = page.getByRole('button', { name: 'Start microphone recording' })
    const row = page.getByRole('group', { name: 'Unfinished recording' })
    for (const end of ['Stop dictation', 'Cancel dictation']) {
      await start.click()
      await expect.poll(async () => (await storedAudio(page))[1], { timeout: 15_000 }).toBeGreaterThan(1)
      await page.getByRole('button', { name: end }).click()
      await expect(start).toBeVisible()
      await expect.poll(() => storedAudio(page)).toEqual([0, 0])
    }

    const leave = async () => {
      const [before] = await storedAudio(page)
      await start.click()
      await expect.poll(async () => (await storedAudio(page))[0], { timeout: 15_000 }).toBe(before + 1)
      await page.reload()
      await expect(row).toBeVisible()
    }
    await leave()
    // Its text could not be saved, so it is not added and its audio stays.
    const setItem = await page.evaluateHandle(() => Storage.prototype.setItem)
    await page.evaluate(() => {
      Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError') }
    })
    await row.getByRole('button', { name: 'Get the text' }).click()
    await expect(row).toContainText('This browser could not save the text.')
    await expect(page.getByRole('alert').filter({ hasText: 'could not be saved' })).toHaveCount(0)
    await expect(composer).not.toHaveValue(/Transcribed fixture note/)
    await page.evaluate((original) => { Storage.prototype.setItem = original }, setItem)
    expect((await storedAudio(page))[0]).toBe(1)
    // One that is still being made is not offered in its place, also when it began while the list was read.
    await page.evaluate(() => {
      const query = navigator.locks.query.bind(navigator.locks)
      navigator.locks.query = async () => {
        navigator.locks.query = query
        const before = await query()
        await new Promise((resolve) => addEventListener('fixture:read-on', resolve, { once: true }))
        return before
      }
      dispatchEvent(new Event('agentic-remote:recordings-changed'))
    })
    await start.click()
    await expect.poll(async () => (await storedAudio(page))[0], { timeout: 15_000 }).toBe(2)
    await row.getByRole('button', { name: 'Discard' }).click()
    await expect(row).toHaveCount(0)
    await page.evaluate(() => dispatchEvent(new Event('fixture:read-on')))
    await page.waitForTimeout(500)
    await expect(row).toHaveCount(0)
    await page.getByRole('button', { name: 'Cancel dictation' }).click()
    await expect.poll(() => storedAudio(page)).toEqual([0, 0])

    // One a day old goes the next time, also after its deletion failed; that hides no other.
    await page.addInitScript(() => {
      if (!localStorage.getItem('fixture:keeps-recordings')) return
      IDBObjectStore.prototype.delete = () => { throw new DOMException('Internal error', 'UnknownError') }
    })
    await leave()
    await page.evaluate(() => new Promise<void>((resolve) => {
      localStorage.setItem('fixture:keeps-recordings', 'yes')
      indexedDB.open('agentic-remote-recordings').onsuccess = (opened) => {
        const database = (opened.target as IDBOpenDBRequest).result
        const writing = database.transaction('recordings', 'readwrite')
        const recordings = writing.objectStore('recordings')
        recordings.getAll().onsuccess = (read) => {
          for (const recording of (read.target as IDBRequest).result) {
            recordings.put({ ...recording, startedAt: recording.startedAt - 24 * 60 * 60_000 })
          }
        }
        writing.oncomplete = () => {
          database.close()
          resolve()
        }
      }
    }))
    await page.reload()
    await leave()
    expect((await storedAudio(page))[0]).toBe(2)
    await row.getByRole('button', { name: 'Discard' }).click()
    await expect(row).toContainText('This browser could not delete it.')
    await row.getByRole('button', { name: 'Get the text' }).click()
    await expect(composer).toHaveValue(/Transcribed fixture note/)
    await expect(row).toContainText('Its text is in the message. This browser could not delete the recording.')
    await page.evaluate(() => localStorage.removeItem('fixture:keeps-recordings'))
    await page.reload()
    await expect(row).toBeVisible()
    await expect.poll(async () => (await storedAudio(page))[0]).toBe(1)
    await row.getByRole('button', { name: 'Discard' }).click()
    await expect.poll(() => storedAudio(page)).toEqual([0, 0])
    await expect(row).toHaveCount(0)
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
