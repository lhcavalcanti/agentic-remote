import { expect, test } from '@playwright/test'
import {
  createWorkspaceFixtureState,
  IDLE_SESSION_ID,
  SELECTED_SESSION_ID,
  setupWorkspaceFixture,
} from './workspace-fixtures'

// The fixture's most recently active session, which a browser used to open
// whenever its address named none.
const BUSIEST = 'Plan the knowledge workspace'
const DRAFT = 'Draft the weekly summary'

test('a phone started without a session opens the one last opened on the desktop', async ({ browser, baseURL }) => {
  // One hub, shared by both browsers.
  const state = createWorkspaceFixtureState()
  const desktop = await browser.newContext({
    viewport: { width: 1440, height: 900 }, hasTouch: false, serviceWorkers: 'block',
  })
  const phone = await browser.newContext({
    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: 'block',
  })
  try {
    const desktopPage = await desktop.newPage()
    const desktopFixture = await setupWorkspaceFixture(desktopPage, { baseUrl: baseURL!, knowledgeMode: 'hidden', state })
    // As a notification's link opens it.
    await desktopPage.goto(`${desktopFixture.url}&open=1`)
    await expect.poll(() => state.lastOpenedSession?.sessionId).toBe(SELECTED_SESSION_ID)
    const list = desktopPage.getByRole('navigation', { name: 'Sessions', exact: true })
    await list.locator('.session-item__open').filter({ hasText: DRAFT }).click()
    await expect(desktopPage).toHaveURL(new RegExp(`session=${IDLE_SESSION_ID}`))
    await expect.poll(() => state.lastOpenedSession?.sessionId).toBe(IDLE_SESSION_ID)

    const phonePage = await phone.newPage()
    const phoneFixture = await setupWorkspaceFixture(phonePage, { baseUrl: baseURL!, knowledgeMode: 'hidden', state })
    // Every title the phone's conversation header shows, from the first frame.
    await phone.addInitScript(() => {
      const shown: string[] = []
      Object.assign(window, { shownTitles: shown })
      new MutationObserver(() => {
        const title = document.querySelector('.conversation-header__title strong')?.textContent
        if (title && shown.at(-1) !== title) shown.push(title)
      }).observe(document, { subtree: true, childList: true, characterData: true })
    })
    // An installed app launched afresh starts at its start URL, which names no session.
    await phonePage.goto(new URL('/', baseURL!).href)

    await expect(phonePage).toHaveURL(new RegExp(`session=${IDLE_SESSION_ID}`))
    await expect(phonePage.locator('.conversation-header__title strong')).toContainText(DRAFT)
    const shown = await phonePage.evaluate(() => (window as unknown as { shownTitles: string[] }).shownTitles)
    expect(shown.filter((title) => title.includes(DRAFT))).not.toHaveLength(0)
    expect(shown.filter((title) => title.includes(BUSIEST))).toEqual([])
    desktopFixture.assertHealthy()
    phoneFixture.assertHealthy()
  } finally {
    await desktop.close()
    await phone.close()
  }
})

test('a page left on an old session opens the one used since on another computer', async ({ browser, baseURL }) => {
  const state = createWorkspaceFixtureState()
  const computer = () => browser.newContext({
    viewport: { width: 1440, height: 900 }, hasTouch: false, serviceWorkers: 'block',
  })
  const work = await computer()
  const home = await computer()
  try {
    const homePage = await home.newPage()
    const homeFixture = await setupWorkspaceFixture(homePage, {
      baseUrl: baseURL!, knowledgeMode: 'hidden', state, preserveStorageOnReload: true, realClock: true,
    })
    const title = (page: typeof homePage) => page.locator('.conversation-header__title strong')
    await homePage.goto(homeFixture.url)
    await expect(title(homePage)).toContainText(BUSIEST)
    // Showing it opens nothing yet; reading it does.
    expect(state.lastOpenedSession).toBeNull()
    await homePage.locator('.timeline').hover()
    await homePage.mouse.wheel(0, -200)
    await expect.poll(() => state.lastOpenedSession?.sessionId).toBe(SELECTED_SESSION_ID)
    const left = homePage.url()

    const workPage = await work.newPage()
    const workFixture = await setupWorkspaceFixture(workPage, {
      baseUrl: baseURL!, knowledgeMode: 'hidden', state, realClock: true,
    })
    await workPage.goto(new URL('/', baseURL!).href)
    await expect(title(workPage)).toContainText(BUSIEST)
    await workPage.getByRole('navigation', { name: 'Sessions', exact: true })
      .locator('.session-item__open').filter({ hasText: DRAFT }).click()
    await expect.poll(() => state.lastOpenedSession?.sessionId).toBe(IDLE_SESSION_ID)

    // The browser at home is opened again, with the address it was left on.
    await homePage.goto(left)
    await expect(title(homePage)).toContainText(DRAFT)
    await expect(homePage).toHaveURL(new RegExp(`session=${IDLE_SESSION_ID}`))
    expect(state.lastOpenedSession?.sessionId).toBe(IDLE_SESSION_ID)
    // Back returns to the session it was left on, which a reload then keeps.
    await homePage.locator('.timeline').click()
    await homePage.goBack()
    await expect(title(homePage)).toContainText(BUSIEST)
    await expect.poll(() => state.lastOpenedSession?.sessionId).toBe(SELECTED_SESSION_ID)
    await workPage.getByRole('navigation', { name: 'Sessions', exact: true })
      .locator('.session-item__open').filter({ hasText: BUSIEST }).click()
    await workPage.getByRole('navigation', { name: 'Sessions', exact: true })
      .locator('.session-item__open').filter({ hasText: DRAFT }).click()
    await expect.poll(() => state.lastOpenedSession?.sessionId).toBe(IDLE_SESSION_ID)
    await homePage.reload()
    await expect(title(homePage)).toContainText(BUSIEST)
    homeFixture.assertHealthy()
    workFixture.assertHealthy()
  } finally {
    await work.close()
    await home.close()
  }
})
