import { expect, test, type Page } from '@playwright/test'
import type { ManagedSession } from '../shared/contracts'
import type { ManagerMessage } from '../shared/manager'
import {
  FIXTURE_NOW,
  SELECTED_SESSION_ID,
  createWorkspaceFixtureState,
  setupWorkspaceFixture,
} from './workspace-fixtures'

/** How far the end of a conversation, the session's by default, lies below what the reader can see. */
function belowView(page: Page, conversation = '.timeline') {
  return page.locator(conversation).evaluate((timeline) =>
    Math.round(timeline.scrollHeight - timeline.scrollTop - timeline.clientHeight))
}

/** Several windows tall, so only a conversation's own scroll can hold the end. */
function longConversation() {
  const start = Date.parse(FIXTURE_NOW) - 60 * 60_000
  return Array.from({ length: 30 }, (_, index) => ({
    id: `long-${index}`,
    role: index % 2 ? 'assistant' as const : 'user' as const,
    content: index % 2
      ? `Checked the plan. ${'Every step is on track and the checks pass. '.repeat(6)}`
      : `What changed in round ${index / 2 + 1}?`,
    createdAt: new Date(start + index * 60_000).toISOString(),
  }))
}

test('a sent message and everything after it stay in view', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  const state = createWorkspaceFixtureState()
  const session = state.sessions.find((entry) => entry.id === SELECTED_SESSION_ID)!
  session.messages = longConversation()
  const fixture = await setupWorkspaceFixture(page, {
    baseUrl: testInfo.project.use.baseURL!,
    knowledgeMode: 'hidden',
    state,
  })
  let revision = session.revision ?? 1
  const live = (patch: Partial<ManagedSession>): ManagedSession => {
    revision += 1
    return { ...structuredClone(session), ...patch, revision, updatedAt: FIXTURE_NOW }
  }
  // The terminal takes the message and the agent starts on it; the
  // transcript only logs it later.
  await page.route('**/api/computers/*/sessions/*/messages', (route) =>
    route.fulfill({ json: { session: live({ status: 'running', activity: 'Thinking' }) } }))
  const timeline = page.locator('.timeline')
  const jump = page.getByRole('button', { name: 'Scroll to latest' })
  try {
    await page.goto(fixture.url)
    await expect(timeline).toContainText('round 15')
    await expect.poll(() => state.eventSockets.size).toBeGreaterThan(0)
    await expect.poll(() => belowView(page)).toBeLessThanOrEqual(1)

    await page.getByRole('textbox', { name: 'Message', exact: true }).fill('Run the checks again')
    await page.getByRole('button', { name: 'Send message', exact: true }).click()
    await expect(page.locator('.message--pending')).toBeInViewport({ ratio: 1 })
    await expect(page.locator('.activity-line')).toBeInViewport({ ratio: 1 })
    expect(await belowView(page)).toBeLessThanOrEqual(1)

    fixture.emit({
      type: 'session.upserted',
      session: live({ status: 'running', activity: 'Running the checks, a status long enough to take a second line' }),
    })
    await expect(page.locator('.activity-line')).toContainText('second line')
    expect(await belowView(page)).toBeLessThanOrEqual(1)

    // Content that grows on its own, as a diagram does when it renders, and a
    // scroll the reader did not make: they are still following.
    await timeline.evaluate((element) => {
      element.querySelector<HTMLElement>('.message-stack > :last-child')!.style.paddingBottom = '300px'
      element.dispatchEvent(new Event('scroll'))
    })
    await expect.poll(() => belowView(page)).toBeLessThanOrEqual(1)
    await expect(jump).toBeHidden()

    session.messages.push(
      { id: 'logged', role: 'user', content: 'Run the checks again', createdAt: FIXTURE_NOW },
      {
        id: 'reply',
        role: 'assistant',
        content: `Two checks failed. ${'The lint step and a flaky test. '.repeat(5)}`,
        createdAt: FIXTURE_NOW,
      },
    )
    fixture.emit({ type: 'session.upserted', session: live({ status: 'idle', activity: undefined }) })
    await expect(timeline).toContainText('Two checks failed')
    expect(await belowView(page)).toBeLessThanOrEqual(1)
    await expect(jump).toBeHidden()

    // Scrolling up is the reader leaving, and later text leaves them there.
    await timeline.hover()
    await page.mouse.wheel(0, -600)
    await expect(jump).toBeVisible()
    const readingAt = await timeline.evaluate((element) => element.scrollTop)
    session.messages.push({ id: 'later', role: 'assistant', content: 'One more thing.', createdAt: FIXTURE_NOW })
    fixture.emit({ type: 'session.upserted', session: live({}) })
    await expect(timeline).toContainText('One more thing.')
    expect(await timeline.evaluate((element) => element.scrollTop)).toBe(readingAt)
  } finally {
    fixture.assertHealthy()
  }
})

test.describe('layout changes', () => {
  test.use({ viewport: { width: 1440, height: 900 }, hasTouch: false })

  async function open(page: Page, baseUrl: string) {
    const state = createWorkspaceFixtureState()
    state.settings.values.previewFeatures = { uiV2: true }
    const session = state.sessions.find((entry) => entry.id === SELECTED_SESSION_ID)!
    session.messages = longConversation()
    const fixture = await setupWorkspaceFixture(page, {
      baseUrl,
      knowledgeMode: 'hidden',
      state,
      manager: {
        available: true, status: 'idle', queued: 0, managedSessions: [],
        messages: longConversation() satisfies ManagerMessage[],
      },
    })
    await page.goto(fixture.url)
    await expect(page.locator('.timeline')).toContainText('round 15')
    await expect(page.locator('.manager-transcript')).toContainText('round 15')
    await expect.poll(() => state.eventSockets.size).toBeGreaterThan(0)
    await expect.poll(() => belowView(page)).toBeLessThanOrEqual(1)
    await expect.poll(() => belowView(page, '.manager-transcript')).toBeLessThanOrEqual(1)
    let revision = session.revision ?? 1
    return {
      fixture,
      say(content: string) {
        revision += 1
        session.messages.push({ id: `said-${revision}`, role: 'assistant', content, createdAt: FIXTURE_NOW })
        fixture.emit({ type: 'session.upserted', session: { ...structuredClone(session), revision, updatedAt: FIXTURE_NOW } })
      },
    }
  }

  for (const [change, width, height] of [
    ['narrower', 1000, 900],
    ['wider', 1900, 900],
    ['shorter', 1440, 560],
    ['taller', 1440, 1300],
  ] as const) {
    test(`a reader at the end stays there when the window gets ${change}`, async ({ page }, testInfo) => {
      const { fixture, say } = await open(page, testInfo.project.use.baseURL!)
      await page.setViewportSize({ width, height })
      await expect.poll(() => belowView(page)).toBeLessThanOrEqual(1)
      await expect.poll(() => belowView(page, '.manager-transcript')).toBeLessThanOrEqual(1)
      await expect(page.getByRole('button', { name: 'Scroll to latest' })).toHaveCount(0)

      // And still follows what comes next.
      say(`One more thing. ${'It takes several lines to say. '.repeat(20)}`)
      await expect(page.locator('.timeline')).toContainText('One more thing.')
      await expect.poll(() => belowView(page)).toBeLessThanOrEqual(1)
      fixture.assertHealthy()
    })
  }

  test('a reader at the end stays there when only the conversation changes size', async ({ page }, testInfo) => {
    const { fixture } = await open(page, testInfo.project.use.baseURL!)
    const timeline = page.locator('.timeline')
    // As beside a panel being dragged wider: nothing else in the app changes.
    for (const width of ['420px', '900px', '']) {
      await timeline.evaluate((element, value) => { element.style.width = value }, width)
      await expect.poll(() => belowView(page)).toBeLessThanOrEqual(1)
    }
    // As a diagram, an image or a font arriving late, without a scroll event.
    await timeline.evaluate((element) => {
      element.querySelector<HTMLElement>('.message-stack')!.style.paddingBottom = '700px'
    })
    await expect.poll(() => belowView(page)).toBeLessThanOrEqual(1)
    await expect(page.getByRole('button', { name: 'Scroll to latest' })).toHaveCount(0)
    fixture.assertHealthy()
  })

  for (const anchoring of [true, false]) test(`a reader at the end stays there as the conversation gets shorter and longer in one go (scroll anchoring: ${anchoring})`, async ({ page }, testInfo) => {
    const { fixture } = await open(page, testInfo.project.use.baseURL!)
    // As in Safari, which has none.
    if (!anchoring) await page.addStyleTag({ content: '* { overflow-anchor: none !important; }' })
    for (const box of ['.timeline', '.manager-transcript']) {
      // As when the oldest messages leave just before the next one comes: in
      // between, the browser moves the view up to where the end is for that
      // moment. It says so before the app hears of the new layout, which on a
      // page as still as this one is otherwise the other way around.
      const change = (first: number, last: number) => page.locator(box).evaluate((element, [first, last]) => {
        const rows = element.querySelectorAll<HTMLElement>('.message-stack > *, :scope > li')
        const before = element.scrollTop
        rows[0].style.paddingBottom = `${first}px`
        const moved = element.scrollTop - before
        rows[rows.length - 1].style.paddingBottom = `${last}px`
        element.dispatchEvent(new Event('scroll'))
        return moved
      }, [first, last])
      await change(100, 0)
      await expect.poll(() => belowView(page, box)).toBeLessThanOrEqual(1)
      // Tools in view fold before that. The browser moves up for it, and would go back down by as much once it can.
      for (const height of [60, 40]) {
        await page.locator(box).evaluate((element, height) => {
          const rows = element.querySelectorAll<HTMLElement>('.message-stack > *, :scope > li')
          rows[rows.length - 3].style.paddingBottom = `${height}px`
        }, height)
        await page.waitForTimeout(200)
        expect(await belowView(page, box)).toBeLessThanOrEqual(1)
      }
      for (const [first, last] of [[70, 300], [40, 600]]) {
        expect(await change(first, last)).toBe(-30)
        await page.waitForTimeout(200)
        expect(await belowView(page, box)).toBeLessThanOrEqual(1)
      }
      // A row of the same height comes as the oldest leaves.
      expect(await page.locator(box).evaluate((element) => {
        const rows = element.querySelectorAll<HTMLElement>('.message-stack > *, :scope > li')
        const [height, before] = [element.scrollHeight, element.scrollTop]
        const row = rows[0].cloneNode(true) as HTMLElement
        rows[0].style.display = 'none'
        const moved = element.scrollTop - before
        rows[0].parentElement!.append(row)
        element.dispatchEvent(new Event('scroll'))
        return [moved < -48, element.scrollHeight - height]
      })).toEqual([true, 0])
      await page.waitForTimeout(200)
      expect(await belowView(page, box)).toBeLessThanOrEqual(1)
      await expect(page.getByRole('button', { name: 'Scroll to latest' })).toHaveCount(0)
    }

    // Going somewhere else in it, as finding text does, still leaves the end,
    // also as the oldest that is left goes and the reply grows.
    await page.locator('.timeline').evaluate((element) => {
      element.scrollTop -= 400
      void element.scrollHeight
      element.querySelectorAll<HTMLElement>('.message-stack > *')[1].style.display = 'none'
      element.querySelector<HTMLElement>('.message-stack')!.lastElementChild!.append('More. '.repeat(400))
      element.dispatchEvent(new Event('scroll'))
    })
    await page.waitForTimeout(200)
    await expect(page.getByRole('button', { name: 'Scroll to latest' })).toBeVisible()

    // And again after they scrolled back down, past what came meanwhile.
    await page.locator('.timeline').hover()
    await page.mouse.wheel(0, 10_000)
    await expect(page.getByRole('button', { name: 'Scroll to latest' })).toHaveCount(0)
    await page.locator('.timeline').evaluate((element) => { element.scrollTop -= 400 })
    await expect(page.getByRole('button', { name: 'Scroll to latest' })).toBeVisible()
    fixture.assertHealthy()
  })

  test('what a button opens in the conversation stays under the pointer', async ({ page }, testInfo) => {
    const { fixture } = await open(page, testInfo.project.use.baseURL!)
    const timeline = page.locator('.timeline')
    // One button only copies, as a diagram arrives in its message. The other
    // opens details in the same message, whose output loads a while later.
    await timeline.evaluate((element) => {
      const last = [...element.querySelectorAll<HTMLElement>('.message-stack > *')].at(-1)!
      const button = (label: string, press: () => void) => {
        const added = Object.assign(document.createElement('button'), { textContent: label })
        added.addEventListener('click', press)
        last.append(added)
      }
      button('Copy it', () => { setTimeout(() => { last.style.paddingBottom = '400px' }, 100) })
      button('Zoom in', () => {
        last.style.paddingBottom = '700px'
        setTimeout(() => { last.style.paddingBottom = '1300px' }, 400)
      })
    })
    await expect.poll(() => belowView(page)).toBeLessThanOrEqual(1)
    const height = () => timeline.evaluate((element) => element.scrollHeight)
    const before = await height()
    await page.getByRole('button', { name: 'Copy it' }).click()
    await expect.poll(height).toBeGreaterThan(before + 300)
    await expect.poll(() => belowView(page)).toBeLessThanOrEqual(1)

    const at = await timeline.evaluate((element) => element.scrollTop)
    // Its message begins above the view: a click by the pointer would scroll there first.
    await page.getByRole('button', { name: 'Zoom in' }).press('Enter')
    await expect.poll(() => belowView(page)).toBeGreaterThan(800)
    expect(await timeline.evaluate((element) => element.scrollTop)).toBe(at)

    // The browser scrolls to keep it there as an image arrives above it, which
    // neither moves the view to the end nor stops following.
    await timeline.evaluate((element) => { element.scrollTop += 120 })
    await page.waitForTimeout(300)
    expect(await timeline.evaluate((element) => element.scrollTop)).toBe(at + 120)
    await expect(page.getByRole('button', { name: 'Scroll to latest' })).toHaveCount(0)

    // Reading on through it is not the browser moving the view.
    await timeline.hover()
    await page.mouse.wheel(0, 200)
    await expect.poll(() => timeline.evaluate((element) => element.scrollTop)).toBeGreaterThan(at + 250)
    await page.waitForTimeout(300)
    expect(await belowView(page)).toBeGreaterThan(500)
    await page.mouse.wheel(0, 3000)
    await expect.poll(() => belowView(page)).toBeLessThanOrEqual(1)

    // Back in the message box, the reader is done with it.
    await page.getByRole('textbox', { name: 'Message', exact: true }).click()
    await timeline.evaluate((element) => {
      [...element.querySelectorAll<HTMLElement>('.message-stack > *')].at(-1)!.style.paddingBottom = '1500px'
    })
    await expect.poll(() => belowView(page)).toBeLessThanOrEqual(1)
    fixture.assertHealthy()
  })

  for (const [reader, turns, leaves] of [
    ['who scrolls up slowly while a reply is written is not pulled back', Array(12).fill(-8), true],
    // The reply grows by far more than that between two turns.
    ['who only touches the wheel then stays at the end', [-8, -8], false],
    ['who turns the wheel up and a little back then stays at the end', [-8, -8, -8, 4], false],
  ] as const) {
    test(`a reader ${reader}`, async ({ page }, testInfo) => {
      const { fixture } = await open(page, testInfo.project.use.baseURL!)
      const timeline = page.locator('.timeline')
      await timeline.hover()
      // A reply that grows by a line every 60 ms.
      await timeline.evaluate((element) => {
        const last = [...element.querySelectorAll<HTMLElement>('.message-stack > *')].at(-1)!
        let lines = 0
        const timer = setInterval(() => {
          lines += 1
          last.append(Object.assign(document.createElement('p'), { textContent: `Line ${lines}` }))
          if (lines === 50) clearInterval(timer)
        }, 60)
      })
      await page.waitForTimeout(300)
      const from = await timeline.evaluate((element) => element.scrollTop)
      for (const turn of turns) {
        await page.mouse.wheel(0, turn)
        await page.waitForTimeout(80)
      }
      const jump = page.getByRole('button', { name: 'Scroll to latest' })
      if (leaves) {
        await expect(jump).toBeVisible()
        expect(await timeline.evaluate((element) => element.scrollTop)).toBeLessThan(from + 200)
      }
      await expect(timeline).toContainText('Line 50')
      await page.waitForTimeout(400)
      if (leaves) expect(await belowView(page)).toBeGreaterThan(300)
      else {
        expect(await belowView(page)).toBeLessThanOrEqual(1)
        await expect(jump).toHaveCount(0)
      }
      fixture.assertHealthy()
    })
  }

  test('a reader who comes back to just above the end leaves it at 48 px from it, not from there', async ({ page }, testInfo) => {
    const { fixture } = await open(page, testInfo.project.use.baseURL!)
    const jump = page.getByRole('button', { name: 'Scroll to latest' })
    await page.locator('.timeline').hover()
    await page.mouse.wheel(0, -500)
    await expect(jump).toBeVisible()
    await page.mouse.wheel(0, 460)
    await expect(jump).toHaveCount(0)
    expect(await belowView(page)).toBe(40)
    await page.mouse.wheel(0, -20)
    await expect(jump).toBeVisible()
    fixture.assertHealthy()
  })

  test('a wheel turned at the end does not lose it as the window grows and shrinks', async ({ page }, testInfo) => {
    const { fixture } = await open(page, testInfo.project.use.baseURL!)
    for (const conversation of ['.timeline', '.manager-transcript']) {
      await page.locator(conversation).hover()
      await page.mouse.wheel(0, 200)
      await page.setViewportSize({ width: 1440, height: 1000 })
      await page.setViewportSize({ width: 1440, height: 700 })
      await expect.poll(() => belowView(page, conversation)).toBeLessThanOrEqual(1)
      await page.setViewportSize({ width: 1440, height: 900 })
    }
    fixture.assertHealthy()
  })

  test('a reader who scrolled up is left there by layout changes', async ({ page }, testInfo) => {
    const { fixture, say } = await open(page, testInfo.project.use.baseURL!)
    const timeline = page.locator('.timeline')
    const jump = page.getByRole('button', { name: 'Scroll to latest' })
    await timeline.hover()
    // The window changes size while the wheel is still turning.
    await page.mouse.wheel(0, -500)
    await page.setViewportSize({ width: 1440, height: 760 })
    await page.mouse.wheel(0, -500)
    await expect(jump).toBeVisible()
    const away = await belowView(page)
    expect(away).toBeGreaterThan(600)

    await page.setViewportSize({ width: 1100, height: 900 })
    await page.setViewportSize({ width: 1440, height: 900 })
    say('One more thing.')
    await expect(timeline).toContainText('One more thing.')
    await expect(jump).toBeVisible()
    expect(await belowView(page)).toBeGreaterThan(600)

    await jump.click()
    await expect.poll(() => belowView(page)).toBeLessThanOrEqual(1)
    fixture.assertHealthy()
  })
})
