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
    await desktopPage.goto(desktopFixture.url)
    // Opened by its address, as a link or a notification opens it.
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
