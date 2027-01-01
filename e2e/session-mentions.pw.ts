import { expect, test, type Page } from '@playwright/test'
import { sessionMessage } from '../shared/session-references'
import { createWorkspaceFixtureState, IDLE_SESSION_ID, SELECTED_SESSION_ID, setupWorkspaceFixture } from './workspace-fixtures'

const path = `/home/demo/uploads/fixture/00000000-0000-4000-8000-000000000000-session_fixture-studio_${IDLE_SESSION_ID}.md`
const message = (page: Page) => page.getByRole('textbox', { name: 'Message', exact: true })
const menu = (page: Page) => page.getByRole('listbox', { name: 'Sessions', exact: true })

async function openKeyboard(page: Page, visible: number) {
  await page.evaluate((visibleHeight) => {
    const viewport = new EventTarget()
    Object.defineProperties(viewport, { height: { value: visibleHeight }, offsetTop: { value: 0 }, scale: { value: 1 } })
    Object.defineProperty(window, 'visualViewport', { configurable: true, value: viewport })
    window.dispatchEvent(new Event('resize'))
  }, visible)
  await expect(page.locator('.app-shell')).toHaveClass(/app-shell--keyboard-open/)
}

async function open(page: Page, baseUrl: string, { uiV2 = true, title, summaryOnly, arrange }: {
  uiV2?: boolean; title?: string; summaryOnly?: string
  arrange?: (state: ReturnType<typeof createWorkspaceFixtureState>) => void
} = {}) {
  const state = createWorkspaceFixtureState()
  state.settings = { revision: 1, values: { previewFeatures: { uiV2 } }, keyRevisions: { previewFeatures: 1 } }
  if (title) state.sessions.find((session) => session.id === IDLE_SESSION_ID)!.title = title
  arrange?.(state)
  const fixture = await setupWorkspaceFixture(page, { baseUrl, knowledgeMode: 'hidden', summaryListing: true, state })
  let store = () => {}
  const stored = new Promise<void>((resolve) => { store = resolve })
  const asked: unknown[] = []
  await page.route((url) => url.pathname.endsWith('/references'), async (route) => {
    const request = route.request()
    asked.push([request.method(), new URL(request.url()).pathname, request.postDataJSON()])
    await stored
    await route.fulfill({ status: 201, json: { file: { name: path.split('-').at(-1), path, size: 3_000 }, summaryOnly } })
  })
  await page.goto(fixture.url)
  await expect(page.locator('.timeline article.message').first()).toBeVisible()
  return { ...fixture, store, asked }
}

for (const { width, height, keyboard } of [
  { width: 320, height: 568, keyboard: 260 },
  { width: 402, height: 874, keyboard: 336 },
]) {
  test.describe(`${width}x${height}`, () => {
    test.use({ viewport: { width, height }, isMobile: true, hasTouch: true })
    test('offers sessions above an open keyboard, and a tap keeps it open', async ({ page, baseURL }) => {
      const fixture = await open(page, baseURL!)
      await message(page).tap()
      const visible = height - keyboard
      await openKeyboard(page, visible)
      await message(page).pressSequentially('Ask @')

      const list = (await menu(page).boundingBox())!
      const box = (await message(page).boundingBox())!
      const send = (await page.getByRole('button', { name: 'Send message', exact: true }).boundingBox())!
      expect(list.y).toBeGreaterThanOrEqual(0)
      expect(list.x).toBeGreaterThanOrEqual(0)
      expect(list.x + list.width).toBeLessThanOrEqual(width)
      expect(list.y + list.height).toBeLessThanOrEqual(box.y)
      expect(send.y + send.height).toBeLessThanOrEqual(visible)
      const option = menu(page).getByRole('option', { name: /Draft the weekly summary/ })
      // At least one whole choice shows, and each is a full touch target.
      const target = (await menu(page).getByRole('option').first().boundingBox())!
      expect(target.height).toBeGreaterThanOrEqual(44)
      expect(target.y + target.height).toBeLessThanOrEqual(list.y + list.height)

      await option.tap()
      await expect(message(page)).toHaveValue('Ask @Draft the weekly summary ')
      await expect(message(page)).toBeFocused()
      await expect(menu(page)).toHaveCount(0)
      fixture.assertHealthy()
    })
  })
}

test('the caret stays in the sentence when the file about a session arrives', async ({ page, baseURL }) => {
  const fixture = await open(page, baseURL!)
  await message(page).click()
  await page.keyboard.type('Ask @weekly')
  await page.keyboard.press('Enter')
  await page.keyboard.type('what cha')
  fixture.store()
  await expect(message(page)).toHaveValue(`Ask @Draft the weekly summary what cha\n\nAttached file: \`${path}\``)
  expect(fixture.asked).toEqual([['POST',
    `/api/computers/fixture-studio/sessions/${SELECTED_SESSION_ID}/references`,
    { computerId: 'fixture-studio', sessionId: IDLE_SESSION_ID }]])
  await page.keyboard.type('nged?')
  await expect(message(page)).toHaveValue(`Ask @Draft the weekly summary what changed?\n\nAttached file: \`${path}\``)
  fixture.assertHealthy()
})

test('the file waits for a word an input method is still composing', async ({ page, baseURL }) => {
  const fixture = await open(page, baseURL!)
  await message(page).click()
  await page.keyboard.type('@weekly')
  await page.keyboard.press('Enter')
  const input = await page.context().newCDPSession(page)
  const compose = (text: string) => input.send('Input.imeSetComposition', { text, selectionStart: text.length, selectionEnd: text.length })
  await compose('こ')
  await compose('こん')
  const answered = page.waitForResponse((response) => response.url().endsWith('/references'))
  fixture.store()
  await answered
  await page.waitForTimeout(300)
  await compose('こんに')
  await input.send('Input.insertText', { text: '今日は' })
  await expect(message(page)).toHaveValue(`@Draft the weekly summary 今日は\n\nAttached file: \`${path}\``)
  fixture.assertHealthy()
})

for (const uiV2 of [true, false]) {
  test.describe(`a message another session left, on a phone (v2: ${uiV2})`, () => {
    test.use({ viewport: { width: 402, height: 874 }, isMobile: true, hasTouch: true })
    test('opens that session by its name, and not by the text under it', async ({ page, baseURL }) => {
      const title = `Reconcile the quarterly field guide index with ${'every chapter '.repeat(5)}`.trim()
      const fixture = await open(page, baseURL!, { uiV2, summaryOnly: 'The agentic-remote command is not installed on Studio.', arrange: (state) => {
        const own = state.sessions.find(({ id }) => id === SELECTED_SESSION_ID)!
        const from = { computerId: own.computerId, sessionId: IDLE_SESSION_ID, title }
        const createdAt = '2026-12-31T20:00:00.000Z'
        own.messages.push({ id: 'left', role: 'user', content: sessionMessage(from, 'Port 4317 is taken.'), createdAt, deliveryConfirmed: true })
        own.queuedPrompts = [
          { id: 'one', content: sessionMessage(from, 'The change is merged.'), createdAt },
          { id: 'two', content: 'Then run the tests', createdAt },
        ]
        own.queuedCount = 2
      } })
      const article = page.locator('article.message', { hasText: 'Port 4317 is taken.' })
      const from = article.getByRole('button', { name: /^From / })
      const line = (await article.getByText('Port 4317 is taken.').boundingBox())!
      const here = page.url()
      for (const x of [line.x + 4, line.x + line.width / 2]) await page.touchscreen.tap(x, line.y + 4)
      await expect(article).toBeVisible()
      expect(page.url()).toBe(here)

      // The queue shows what it says beside a long name, and lines up its Remove.
      const [left, own] = [page.locator('.queued-prompt').nth(0), page.locator('.queued-prompt').nth(1)]
      const [row, words] = [(await left.boundingBox())!, (await left.locator('.queued-prompt__words').boundingBox())!]
      expect(words.height).toBeGreaterThan(8)
      expect(words.y + words.height).toBeLessThanOrEqual(row.y + row.height)
      const remove = async (prompt: typeof left) => (await prompt.getByRole('button', { name: /^Remove/ }).boundingBox())!.x
      expect(await remove(left)).toBeCloseTo(await remove(own), 0)

      // The whole reason shows, which can say what to do about it.
      fixture.store()
      await message(page).fill('@weekly')
      await message(page).press('Enter')
      const reason = page.getByText(/^Summary only\. The agentic-remote command/)
      await expect(reason).toBeVisible()
      expect(await reason.evaluate((element) => element.scrollWidth <= element.clientWidth && element.scrollHeight <= element.clientHeight)).toBe(true)

      await from.tap()
      await expect(article).toHaveCount(0)
      expect(page.url()).toContain(IDLE_SESSION_ID)
      fixture.assertHealthy()
    })
  })
}

test.describe('small phones', () => {
  test.use({ isMobile: true, hasTouch: true })

  /** What is on top where the element and the menu share the screen. */
  async function over(page: Page, selector: string) {
    return page.evaluate((within) => {
      const [menu, other] = ['.command-menu', within].map((name) => document.querySelector(name)!.getBoundingClientRect())
      const [left, right] = [Math.max(menu!.left, other!.left), Math.min(menu!.right, other!.right)]
      const [top, bottom] = [Math.max(menu!.top, other!.top), Math.min(menu!.bottom, other!.bottom)]
      if (left >= right || top >= bottom) return 'apart'
      const element = document.elementFromPoint((left + right) / 2, (top + bottom) / 2)
      return element?.closest('.command-menu') ? 'menu' : element?.closest(within) ? 'other' : 'neither'
    }, selector)
  }

  test('the header does not cover the first choice on a phone on its side', async ({ page, baseURL }) => {
    await page.setViewportSize({ width: 844, height: 390 })
    const fixture = await open(page, baseURL!, { uiV2: false })
    await message(page).tap()
    await openKeyboard(page, 200)
    await message(page).pressSequentially('Ask @')
    expect(await over(page, '.conversation-header')).toBe('menu')
    await menu(page).getByRole('option').first().locator('strong').tap()
    await expect(message(page)).toHaveValue(/^Ask @\S/)
    await expect(message(page)).toBeFocused()
    fixture.assertHealthy()
  })

  test('Session actions and Knowledge still open over the menu', async ({ page, baseURL }) => {
    await page.setViewportSize({ width: 402, height: 874 })
    const fixture = await open(page, baseURL!, { uiV2: false })
    await message(page).tap()
    await openKeyboard(page, 538)
    await message(page).pressSequentially('Ask @')
    await page.getByRole('button', { name: 'Session actions', exact: true }).tap()
    expect(await over(page, '.session-actions__panel')).toBe('other')
    await page.getByRole('button', { name: 'Session actions', exact: true }).tap()
    await page.getByRole('button', { name: 'Session knowledge', exact: true }).tap()
    await expect(page.locator('.knowledge-panel')).toBeVisible()
    expect(await over(page, '.knowledge-panel')).not.toBe('menu')
    fixture.assertHealthy()
  })

  test('a long title leaves its computer in sight, and is read out whole', async ({ page, baseURL }) => {
    await page.setViewportSize({ width: 320, height: 568 })
    const title = 'Investigate why the nightly export of the shared field notes stops half way through whenever two computers write to the same folder at once'
    const fixture = await open(page, baseURL!, { title })
    await message(page).tap()
    await openKeyboard(page, 308)
    await message(page).pressSequentially('Ask @investigate')
    const option = menu(page).getByRole('option', { name: title })
    const [list, computer] = [(await menu(page).boundingBox())!, (await option.locator('small').boundingBox())!]
    expect(computer.y + computer.height).toBeLessThanOrEqual(list.y + list.height)
    fixture.assertHealthy()
  })
})
