import { expect, test, type Locator, type Page } from '@playwright/test'
import type { ManagedSession } from '../shared/contracts'
import {
  assertMousePointer,
  assertNoHorizontalOverflow,
  backgroundTasksFixture,
  createUIScenes,
  oracleLauncher,
  uiContextOptions,
  uiSceneNames,
  uiViewports,
  type UISceneHandle,
  type UISceneName,
} from './ui-scenes'
import {
  BACKGROUND_SESSION_ID,
  FIXTURE_ACTIVITY_RUN,
  FIXTURE_NOW,
  IDLE_SESSION_ID,
  KNOWLEDGE_DOCUMENT_TITLE,
  KNOWLEDGE_ROOT_ID,
  OFFLINE_SESSION_ID,
  PENDING_SESSION_ID,
  PERMISSION_SESSION_ID,
  SELECTED_SESSION_ID,
  createWorkspaceFixtureState,
  fixtureActivityDetails,
  fixtureActivityMessages,
  fixtureBackgroundTasks,
  fixtureComputers,
  setupWorkspaceFixture,
} from './workspace-fixtures'
import { scheduleSchema, scheduleRunSchema } from '../shared/schedules'
import { accentSettings } from '../shared/settings-profile'
import { PWA_UPDATE_EVENT } from '../src/pwa'
import { settledLayout } from './settled-layout'

test.use(uiContextOptions)

for (const { name, viewport, isMobile, hasTouch } of [uiViewports[0], uiViewports[2]]) {
  test.describe(`v2 terminal plan ${name}`, () => {
    test.use({ viewport, isMobile, hasTouch })
    for (const verified of [false, true]) {
      test(verified ? 'only renders verified native actions' : 'hands the review to the terminal without sending a reply', async ({ page, baseURL }, testInfo) => {
        const state = createWorkspaceFixtureState()
        state.settings.values.previewFeatures = { uiV2: true }
        const session = state.sessions.find(({ id }) => id === SELECTED_SESSION_ID)!
        session.title = 'Review the release index'
        session.provider = 'copilot'
        session.executionMode = 'tmux'
        session.status = 'waiting'
        session.pendingPermission = undefined
        session.pendingUserInput = {
          requestId: 'terminal-plan:synthetic', question: 'Plan approval', choices: [], allowFreeform: false,
          planApproval: {
            provider: 'copilot', backend: 'terminal',
            markdown: '### Keep release notes easy to find\n\nMake the release index easier to scan without moving or rewriting archived notes.\n\n' +
              '1. **Group by release.** Add version headings and keep existing links.\n' +
              '2. **Flag missing notes.** Show an explicit empty state.\n\n' +
              'No changes to release automation, permissions, or published notes.',
            actions: verified ? ['exit_only', 'autopilot'] : [],
            ...(verified ? { nativeLabels: { exit_only: 'Exit plan only', autopilot: 'Accept plan and continue in Autopilot execution mode' } }
              : { terminalState: 'review-in-terminal' }),
          },
        }
        const fixture = await setupWorkspaceFixture(page, { baseUrl: baseURL!, state, knowledgeMode: 'hidden' })
        const replies: unknown[] = []
        await page.route('**/user-input/*', async (route) => {
          replies.push(route.request().postDataJSON())
          session.pendingUserInput = undefined
          session.status = 'running'
          session.revision = (session.revision ?? 0) + 1
          await route.fulfill({ json: { session } })
        })
        await page.goto(fixture.url)
        const card = page.getByRole('region', { name: 'Plan approval', exact: true })
        await expect(card.getByRole('heading', { name: 'Plan approval' })).toBeFocused()
        await expect(card.getByText('GitHub Copilot · Terminal')).toBeVisible()
        await expect(card.getByRole('button', { name: 'Request changes' })).toHaveCount(0)
        await assertNoHorizontalOverflow(page)
        const kind = verified ? 'verified' : 'handoff'
        await expect(card).toHaveScreenshot(`plan-approval-terminal-${kind}-${name}.png`, lockedScreenshot)
        await testInfo.attach('synthetic terminal plan approval', { body: await card.screenshot(), contentType: 'image/png' })
        if (verified) {
          const currentRequest = session.pendingUserInput!
          const terminalOnly = {
            ...currentRequest,
            planApproval: { ...currentRequest.planApproval!, actions: [], terminalState: 'review-in-terminal' as const },
          }
          const show = (request: typeof currentRequest) => {
            session.pendingUserInput = request
            session.revision = (session.revision ?? 0) + 1
            fixture.emit({ type: 'session.upserted', session })
          }
          const exit = card.getByRole('button', { name: 'Exit plan only', exact: true })
          const handoff = card.getByRole('button', { name: 'Review in Terminal' })
          await exit.focus()
          await expect(exit).toBeFocused()
          show(terminalOnly)
          await expect(handoff).toBeFocused()
          show(currentRequest)
          await expect(card.getByRole('heading', { name: 'Plan approval' })).toBeFocused()

          const composer = page.getByRole('textbox', { name: 'Message', exact: true })
          await composer.focus()
          show(terminalOnly)
          await expect(handoff).toBeVisible()
          await expect(composer).toBeFocused()
          show(currentRequest)
          await expect(exit).toBeVisible()
          await expect(composer).toBeFocused()

          await expect(card.getByRole('button', { name: 'Start interactively' })).toHaveCount(0)
          await expect(card.getByRole('button', { name: 'Accept plan and continue in Autopilot execution mode' })).toBeHidden()
          await card.getByText('Autopilot options', { exact: true }).click()
          await card.getByRole('button', { name: 'Accept plan and continue in Autopilot execution mode' }).click()
          expect(replies).toEqual([{ action: 'accept', answer: '', wasFreeform: false, planAction: 'autopilot' }])
          await expect(card).toBeHidden()
        } else {
          await expect(card.getByRole('button')).toHaveCount(1)
          const handoff = card.getByRole('button', { name: 'Review in Terminal' })
          if (hasTouch) expect((await handoff.boundingBox())!.height).toBeGreaterThanOrEqual(44)
          await handoff.click()
          await expect(card.getByText('Open the owning Copilot session in tmux to review and answer there.')).toBeVisible()
          expect(replies).toEqual([])
        }
        fixture.assertHealthy()
      })
    }
  })
}

for (const { name, viewport, isMobile, hasTouch } of [uiViewports[0], uiViewports[2]]) {
  test.describe(`v2 plan approval ${name}`, () => {
    test.use({ viewport, isMobile, hasTouch })
    for (const provider of ['copilot', 'claude'] as const) {
      test(`${provider} renders the owning plan and sends only the chosen decision`, async ({ page, baseURL }, testInfo) => {
        const state = createWorkspaceFixtureState()
        state.settings.values.previewFeatures = { uiV2: true }
        const session = state.sessions.find(({ id }) => id === SELECTED_SESSION_ID)!
        session.title = 'Review the release index'
        session.provider = provider
        session.executionMode = 'sdk'
        session.status = 'waiting'
        session.pendingPermission = undefined
        session.pendingUserInput = {
          requestId: 'sdk-plan:synthetic', question: 'Plan approval', choices: [], allowFreeform: false,
          planApproval: {
            provider,
            markdown: '### Keep release notes easy to find\n\nMake the release index easier to scan without moving or rewriting archived notes.\n\n' +
              '1. **Group by release.** Add version headings to `docs/releases.md` and keep existing links.\n' +
              '2. **Flag missing notes.** Show an explicit empty state instead of hiding an incomplete release.\n' +
              '3. **Verify both layouts.** Run the link check and inspect the index at phone and desktop widths.\n\n' +
              '**Out of scope**\n\nNo changes to release automation, permissions, or published notes.\n\n' +
              '![](https://example.test/plan-preview.png)',
            actions: provider === 'copilot' ? ['interactive', 'exit_only', 'autopilot', 'autopilot_fleet'] : ['approve_plan'],
          },
        }
        const fixture = await setupWorkspaceFixture(page, { baseUrl: baseURL!, state, knowledgeMode: 'hidden' })
        let fetchedImage = false
        await page.route('https://example.test/plan-preview.png', (route) => {
          fetchedImage = true
          return route.abort()
        })
        const replies: unknown[] = []
        let refuse = () => {}
        const waitForRefusal = new Promise<void>((resolve) => { refuse = resolve })
        await page.route('**/user-input/*', async (route) => {
          replies.push(route.request().postDataJSON())
          if (provider === 'copilot' && replies.length === 1) {
            await waitForRefusal
            await route.fulfill({ status: 409, json: { message: 'Plan reply refused. Try again.' } })
            return
          }
          session.pendingUserInput = undefined
          session.status = 'running'
          session.revision = (session.revision ?? 0) + 1
          await route.fulfill({ json: { session } })
        })
        await page.goto(fixture.url)
        const card = page.getByRole('region', { name: 'Plan approval', exact: true })
        await expect(card.getByRole('heading', { name: 'Plan approval', exact: true })).toBeFocused()
        const plan = card.getByRole('region', { name: 'Proposed plan' })
        await expect(plan.getByText('Keep release notes easy to find')).toBeVisible()
        await expect(plan.getByRole('listitem')).toHaveCount(3)
        await expect(plan.locator('img')).toHaveCount(0)
        await assertNoHorizontalOverflow(page)
        if (hasTouch) {
          expect(await plan.evaluate((element) => element.scrollHeight)).toBeGreaterThan(
            await plan.evaluate((element) => element.clientHeight),
          )
          expect((await card.getByRole('button', { name: 'Request changes' }).boundingBox())!.height).toBeGreaterThanOrEqual(44)
        }
        expect(replies).toEqual([])
        if (provider === 'copilot') {
          await expect(card.getByRole('button', { name: 'Start Autopilot', exact: true })).toBeHidden()
          await expect(card.getByRole('button', { name: 'Approve plan', exact: true })).toHaveCount(0)
        } else {
          await expect(card.getByText('Autopilot options')).toHaveCount(0)
          if (hasTouch) {
            const approve = (await card.getByRole('button', { name: 'Approve plan', exact: true }).boundingBox())!
            const changes = (await card.getByRole('button', { name: 'Request changes', exact: true }).boundingBox())!
            expect(changes.y).toBe(approve.y)
            expect(approve.height).toBeGreaterThanOrEqual(44)
          }
        }
        await expect(card).toHaveScreenshot(`plan-approval-${provider}-${name}.png`, lockedScreenshot)
        await testInfo.attach('synthetic plan approval', { body: await card.screenshot(), contentType: 'image/png' })
        if (provider === 'copilot') {
          await card.getByText('Autopilot options', { exact: true }).click()
          await expect(card.getByRole('button', { name: 'Start Autopilot', exact: true })).toBeVisible()
          expect(replies).toEqual([])
          const exit = card.getByRole('button', { name: 'Exit plan only', exact: true })
          await exit.press('Enter')
          try {
            await expect(exit).toBeDisabled()
            await expect(exit).toBeFocused()
            await exit.press('Enter')
            expect(replies).toHaveLength(1)
          } finally {
            refuse()
          }
          await expect(exit).toBeEnabled()
          await expect(exit).toBeFocused()
          await exit.press('Enter')
          expect(replies).toEqual(Array(2).fill({ action: 'accept', answer: '', wasFreeform: false, planAction: 'exit_only' }))
        } else {
          await card.getByRole('button', { name: 'Request changes', exact: true }).click()
          const feedback = card.getByRole('textbox', { name: 'Feedback (optional)' })
          await expect(feedback).toBeFocused()
          await feedback.fill('Keep archived notes read-only.')
          await card.getByRole('button', { name: 'Send change request' }).click()
          expect(replies).toEqual([{ action: 'decline', answer: 'Keep archived notes read-only.', wasFreeform: false }])
        }
        await expect(card).toBeHidden()
        expect(fetchedImage).toBe(false)
        fixture.assertHealthy()
      })
    }
  })
}

for (const { name, viewport, isMobile, hasTouch } of [uiViewports[0], uiViewports[2]]) {
  test.describe(`v2 MCP form ${name}`, () => {
    test.use({ viewport, isMobile, hasTouch })

    test('names the recipient and accepts a fractional answer without fetching an image', async ({ page, baseURL }, testInfo) => {
      const state = createWorkspaceFixtureState()
      state.settings.values.previewFeatures = { uiV2: true }
      const session = state.sessions.find(({ id }) => id === SELECTED_SESSION_ID)!
      const recipient = 'preview-index-' + 'synthetic'.repeat(10)
      session.provider = 'claude'
      session.executionMode = 'sdk'
      session.status = 'waiting'
      session.pendingUserInput = {
        requestId: 'fixture-mcp-form',
        mcpServerName: recipient,
        question: 'Choose a preview scale.\n\n' +
          '[![Preview details](https://example.test/fixture-mcp.png)](https://example.test/details)\n\n' +
          '[![](https://example.test/fixture-mcp.png)](https://example.test/unlabeled)',
        choices: [],
        allowFreeform: false,
        form: { fields: [
          { name: 'factor', title: 'Preview scale', type: 'number', required: true },
          { name: 'copies', title: 'Preview copies', type: 'integer', minimum: 1.5, maximum: 3.5, required: true },
          { name: 'label', title: 'Short label', type: 'string', required: true, minLength: 1, maxLength: 1 },
          { name: 'extras', title: 'Extras', type: 'array', required: false, minItems: 1,
            options: [{ value: 'notes', label: 'Notes' }] },
          { name: 'tone', title: 'Preview tone', type: 'string', required: false, default: 'plain',
            options: [{ value: 'plain', label: 'Plain' }, { value: 'detailed', label: 'Detailed' }] },
          { name: 'note', title: 'Optional note', type: 'string', required: false, maxLength: 0, default: '' },
        ] },
      }
      const fixture = await setupWorkspaceFixture(page, {
        baseUrl: baseURL!, state, knowledgeMode: 'hidden',
      })
      let fetchedImage = false
      await page.route('https://example.test/fixture-mcp.png', (route) => {
        fetchedImage = true
        return route.abort()
      })
      await page.route('**/user-input/fixture-mcp-form', async (route) => {
        expect(route.request().method()).toBe('POST')
        expect(route.request().postDataJSON()).toEqual({
          answer: '',
          wasFreeform: false, values: { factor: 1.5, copies: 2, label: '🙂', note: '' },
        })
        session.pendingUserInput = undefined
        session.status = 'running'
        session.revision = (session.revision ?? 0) + 1
        await route.fulfill({ json: { session } })
      })
      await page.goto(fixture.url)
      const card = page.locator('.user-input-card')
      await expect(card.getByText(recipient, { exact: true })).toBeVisible()
      await expect(card.getByRole('img')).toHaveCount(0)
      await expect(card.getByRole('link', { name: 'Preview details' })).toBeVisible()
      await expect(card.locator('a')).toHaveCount(1)
      await expect(card.getByRole('textbox', { name: 'Short label' })).toHaveAccessibleDescription('Use exactly 1 character.')
      await expect(card.getByText('Use exactly 1 character.')).toBeVisible()
      await assertNoHorizontalOverflow(page)
      await card.getByRole('spinbutton', { name: 'Preview scale' }).fill('1.5')
      await card.getByRole('spinbutton', { name: 'Preview copies' }).fill('2')
      await card.getByRole('textbox', { name: 'Short label' }).fill('🙂')
      const tone = card.getByRole('button', { name: 'Preview tone' })
      await expect(tone).toHaveText('Plain')
      await tone.press('Enter')
      const toneMenu = card.getByRole('listbox', { name: 'Preview tone options' })
      await expect(toneMenu).toBeFocused()
      await toneMenu.press('ArrowUp')
      await toneMenu.press('Enter')
      await expect(tone).toBeFocused()
      await expect(tone).toHaveText('Leave unanswered')
      const omit = card.getByRole('checkbox', { name: 'Leave blank defaults unanswered' })
      const omitRow = card.locator('label').filter({
        has: page.getByRole('checkbox', { name: 'Leave blank defaults unanswered' }),
      })
      const hitArea = (await omitRow.boundingBox())!
      expect(hitArea.height).toBeGreaterThanOrEqual(hasTouch ? 44 : 32)
      expect((await omit.boundingBox())!.height).toBeLessThan(32)
      const padding = { position: { x: Math.floor(hitArea.width / 2), y: Math.floor(hitArea.height) - 2 } }
      if (hasTouch) await omitRow.tap(padding)
      else await omitRow.click(padding)
      await expect(omit).toBeChecked()
      await omit.press('Space')
      await expect(omit).not.toBeChecked()
      await expect(omit).toBeFocused()
      await testInfo.attach('synthetic MCP form', { body: await card.screenshot(), contentType: 'image/png' })
      await card.getByRole('button', { name: 'Submit' }).click()
      await expect(card).toBeHidden()
      expect(fetchedImage).toBe(false)
      fixture.assertHealthy()
    })
  })
}

const lockedScreenshot = {
  // Rounded-corner compositing can vary by one RGB level in Chromium.
  animations: 'disabled', caret: 'hide', maxDiffPixels: 0, threshold: 0.01,
} as const

async function lockConversationDensity(page: Page, snapshot: string, target: number) {
  const timeline = page.locator('html[data-ui="v2"] .timeline')
  const stack = timeline.locator('.message-stack')
  const short = stack.locator('.message--user').first()
  const long = stack.locator('.message--user').last()
  const reply = stack.locator('.message--assistant .message__content > p').first()
  const activity = stack.locator('.activity-message').first()
  const expand = long.getByRole('button', { name: 'Read more', exact: true })

  const timelineBox = (await timeline.boundingBox())!
  const stackBox = (await stack.boundingBox())!
  const replyBox = (await reply.boundingBox())!
  const activityBox = (await activity.boundingBox())!
  const shortBox = (await short.boundingBox())!
  const shortText = (await short.locator('.message__content').boundingBox())!
  const timestamp = (await short.locator('time').boundingBox())!
  expect(stackBox.width / timelineBox.width).toBeGreaterThanOrEqual(0.9)
  expect(replyBox.x + replyBox.width).toBeCloseTo(stackBox.x + stackBox.width, 0)
  expect(activityBox.width / stackBox.width).toBeGreaterThanOrEqual(0.95)
  expect(activityBox.x).toBeCloseTo(stackBox.x, 0)
  const nameBox = (await stack.locator('.message--assistant').getByText('Copilot', { exact: true }).boundingBox())!
  const bylineTime = (await stack.locator('.message--assistant time').boundingBox())!
  expect(replyBox.x).toBeCloseTo(nameBox.x, 0)
  expect(bylineTime.x - (nameBox.x + nameBox.width)).toBeLessThanOrEqual(16)
  expect(shortBox.x + shortBox.width).toBeCloseTo(stackBox.x + stackBox.width, 0)
  expect(shortBox.height).toBeLessThanOrEqual(36)
  expect(timestamp.y).toBeLessThan(shortText.y + shortText.height)
  expect((await long.boundingBox())!.width / stackBox.width).toBeGreaterThan(0.6)

  const button = (await expand.boundingBox())!
  expect(Math.min(button.width, button.height)).toBeGreaterThanOrEqual(target)
  await expect(expand).toHaveCSS('font-size', '11.5px')
  await expect(expand).toHaveAttribute('aria-expanded', 'false')
  await stack.scrollIntoViewIfNeeded()
  await expect(stack).toBeInViewport({ ratio: 1 })
  await expect(stack).toHaveScreenshot(snapshot, lockedScreenshot)

  await expand.press('Enter')
  const less = long.getByRole('button', { name: 'Show less', exact: true })
  await expect(less).toBeFocused()
  await expect(less).toHaveAttribute('aria-expanded', 'true')
  await expect(long.getByRole('button', { name: 'Copy path for field-guide.md' }))
    .toHaveAttribute('title', '/home/demo/uploads/fixture-session/field-guide.md')
  await less.press('Enter')
  await expect(expand).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  const lastAttachment = long.getByRole('button', { name: 'Copy path for checklist.md' })
  await expect(lastAttachment).toBeFocused()
  await expect(less).toHaveAttribute('aria-expanded', 'true')
  await expect(lastAttachment).toBeInViewport({ ratio: 1 })
}

test.describe('wide desktop v2-conversation density', () => {
  test.use({ viewport: { width: 1920, height: 1080 }, isMobile: false, hasTouch: false })
  test('uses most of the available width at 1920 px', async ({ page, baseURL }) => {
    const fixture = await createUIScenes(baseURL).find(({ name }) => name === 'v2-conversation-density')!.setup(page)
    try {
      await lockConversationDensity(page, 'wide-v2-conversation-density.png', 32)
      await assertNoHorizontalOverflow(page)
    } finally {
      fixture.assertHealthy()
    }
  })
})

for (const viewport of uiViewports.filter((entry) => entry.name === 'desktop' || entry.name === 'phone')) {
  test.describe(`schedule abandonment ${viewport.name}`, () => {
    test.use({ viewport: viewport.viewport, isMobile: viewport.isMobile, hasTouch: viewport.hasTouch })
    test('confirms uncertain schedule abandonment without claiming provider termination', async ({ page, baseURL }) => {
      const state = createWorkspaceFixtureState()
      state.settings.values = { previewFeatures: { schedulerView: true, desktopRail: true } }
      state.settings.revision = 1
      const schedule = scheduleSchema.parse({
        id: 'uncertain-review', name: 'Fictional recovery review', prompt: 'Review fictional notes.',
        target: { computerId: 'fixture-studio', folder: '/home/demo/field-notes', provider: 'copilot' },
        recurrence: { type: 'daily', time: '09:00' }, timezone: 'UTC', workspace: 'checkout',
        overlap: 'skip', catchUp: 'skip', maxRuntimeMin: 60, notify: 'attention', enabled: false,
        archived: false, revision: 1, createdBy: 'user', createdAt: FIXTURE_NOW, updatedAt: FIXTURE_NOW,
      })
      const run = scheduleRunSchema.parse({
        id: 'uncertain-review-run', scheduleId: schedule.id, launchId: 'uncertain-review-launch',
        computerId: 'fixture-studio', occurrenceAt: FIXTURE_NOW, trigger: 'manual',
        status: 'launching', outcomeUnknown: true, error: 'The owning computer cannot confirm this launch.',
      })
      const fixture = await setupWorkspaceFixture(page, {
        baseUrl: baseURL!, state, knowledgeMode: 'hidden', scheduler: { schedules: [schedule], runs: [run] },
      })
      try {
        const url = new URL(fixture.url)
        url.searchParams.set('schedule', schedule.id)
        url.searchParams.set('run', run.id)
        await page.goto(url.href)
        const scheduler = page.getByRole('dialog', { name: 'Scheduler', exact: true })
        await scheduler.getByRole('button', { name: 'Abandon run', exact: true }).click()
        await expect(scheduler.getByRole('button', { name: 'Confirm abandon run', exact: true })).toBeDisabled()
        await expect(scheduler.getByRole('alert')).toContainText('does not stop provider work')
        expect(fixture.requests.filter((request) => request.path.endsWith('/abandon'))).toEqual([])
        if (viewport.name === 'phone') {
          await page.setViewportSize({ width: 320, height: 844 })
          await expect(async () => { await assertNoHorizontalOverflow(page) }).toPass({ timeout: 5000 })
          await page.setViewportSize(viewport.viewport)
        }
        await scheduler.getByRole('group', { name: 'Abandon this run?' }).scrollIntoViewIfNeeded()
        await expect(scheduler.getByRole('button', { name: 'Confirm abandon run', exact: true })).toBeInViewport()
        await expect(scheduler).toHaveScreenshot(`scheduler-abandon-${viewport.name}.png`)
        await scheduler.getByRole('button', { name: 'Keep run', exact: true }).click()
        expect(fixture.requests.filter((request) => request.path.endsWith('/abandon'))).toEqual([])
        await scheduler.getByRole('button', { name: 'Abandon run', exact: true }).click()
        await scheduler.getByRole('checkbox', { name: 'I understand work may still be running.', exact: true }).check()
        const submitted = page.waitForRequest((request) => new URL(request.url()).pathname.endsWith('/abandon') && request.method() === 'POST')
        await scheduler.getByRole('button', { name: 'Confirm abandon run', exact: true }).click()
        expect((await submitted).postDataJSON()).toEqual({ confirm: true })
        await expect(scheduler.getByRole('region', { name: `Run history for ${schedule.name}` })).toContainText('abandoned')
        await expect(scheduler.getByRole('button', { name: 'Abandon run', exact: true })).toHaveCount(0)
        await assertNoHorizontalOverflow(page)
      } finally { fixture.assertHealthy() }
    })
  })
}

test('native shell receives one canonical scheduled outcome without enabling scheduler preview', async ({ page, baseURL }) => {
  await page.addInitScript(() => {
    const notifications: unknown[] = []
    Object.assign(window, {
      fixtureScheduleNotifications: notifications,
      __AGENTIC_SHELL__: { version: 1, notify: (notification: unknown) => notifications.push(notification) },
    })
  })
  const state = createWorkspaceFixtureState()
  const fixture = await setupWorkspaceFixture(page, {
    baseUrl: baseURL!, state, knowledgeMode: 'hidden', scheduler: { schedules: [], runs: [] }, notifications: [],
  })
  try {
    await page.goto(fixture.url)
    await expect(page.getByRole('textbox', { name: 'Message', exact: true })).toBeVisible()
    await expect.poll(() => state.eventSockets.size).toBeGreaterThan(0)
    const event = {
      type: 'schedule.run.notification' as const,
      notification: { id: 'a'.repeat(64), kind: 'schedule.run.failed' as const, severity: 'error' as const,
        computerId: 'fixture-studio', title: 'Morning review · failed', body: 'Open the scheduled run for details.',
        url: '/?schedule=fictional-review&run=fictional-run', createdAt: FIXTURE_NOW, coalesceKey: 'fictional-review', muted: false },
    }
    fixture.emit(event)
    fixture.emit(event)
    await expect.poll(() => page.evaluate(() =>
      (window as unknown as { fixtureScheduleNotifications: unknown[] }).fixtureScheduleNotifications.length)).toBe(1)
  } finally { fixture.assertHealthy() }
})

test('schedule approval expires while the card remains open', async ({ page, baseURL }) => {
  await page.clock.install({ time: new Date(FIXTURE_NOW) })
  const fixture = await createUIScenes(baseURL).find((scene) => scene.name === 'oracle-schedule-approval')!.setup(page)
  try {
    await expect(page.getByRole('button', { name: 'Approve', exact: true })).toBeEnabled()
    await page.clock.setSystemTime(new Date(Date.parse(FIXTURE_NOW) + 86_400_000))
    await page.evaluate(() => window.dispatchEvent(new Event('focus')))
    await expect(page.getByRole('button', { name: 'Approve', exact: true })).toBeDisabled()
    await expect(page.getByRole('region', { name: 'Schedule approvals' }).getByRole('status')).toContainText('proposal expired')
    expect(fixture.requests.filter((request) => request.path.endsWith('/approve'))).toEqual([])
  } finally { fixture.assertHealthy() }
})

for (const action of ['Approve', 'Reject'] as const) {
  test(`schedule proposal ${action.toLowerCase()} sends the exact id`, async ({ page, baseURL }) => {
    const fixture = await createUIScenes(baseURL).find((scene) => scene.name === 'oracle-schedule-approval')!.setup(page)
    try {
      await page.getByRole('button', { name: action, exact: true }).click()
      await expect(page.getByRole('region', { name: 'Schedule approvals' })).toHaveCount(0)
      expect(fixture.requests).toContainEqual({
        method: 'POST', path: `/api/schedules/proposals/fictional-morning-review/${action === 'Approve' ? 'approve' : 'reject'}`,
      })
    } finally { fixture.assertHealthy() }
  })
}

for (const viewport of uiViewports) {
  test.describe(`origin presentation ${viewport.name}`, () => {
    test.use({ viewport: viewport.viewport, isMobile: viewport.isMobile, hasTouch: viewport.hasTouch })
    test('separates scheduled run and task hit areas for short and long titles', async ({ page, baseURL }) => {
      const fixture = await createUIScenes(baseURL).find((scene) => scene.name === 'session-origin-tasks-short')!.setup(page)
      try {
        const nav = page.getByRole('navigation', { name: 'Sessions', exact: true })
        const row = nav.locator('.session-item__body--task-status:has(> .session-origin-run-link)')
        const measure = () => row.evaluate((element) => {
          const task = element.querySelector<HTMLElement>('.session-item__tasks')!.getBoundingClientRect()
          const run = element.querySelector<HTMLElement>('.session-origin-run-link')!.getBoundingClientRect()
          return {
            taskBottom: task.bottom, runTop: run.top,
            taskWidth: task.width, taskHeight: task.height, runWidth: run.width, runHeight: run.height,
            rowHeight: element.closest('.session-item')!.getBoundingClientRect().height,
          }
        })
        const short = await measure()
        expect(short.taskBottom).toBeLessThanOrEqual(short.runTop)
        const value = fixture.state.sessions[0]
        value.title = 'Review the complete field guide and the scheduled recovery checklist'
        value.revision = (value.revision ?? 0) + 1
        fixture.emit({ type: 'session.upserted', session: value })
        await expect(row.locator('.session-item__text > strong')).toHaveText(value.title)
        const long = await measure()
        expect(long.taskBottom).toBeLessThanOrEqual(long.runTop)
        expect(long.rowHeight).toBeCloseTo(short.rowHeight, 0)
        for (const bounds of [short, long]) {
          expect(bounds.taskWidth).toBeGreaterThanOrEqual(40)
          expect(bounds.taskHeight).toBeGreaterThanOrEqual(40)
          expect(bounds.runWidth).toBeGreaterThanOrEqual(40)
          expect(bounds.runHeight).toBeGreaterThanOrEqual(40)
        }
        await test.info().attach(`scheduled-row-hit-areas-${viewport.name}`, {
          body: JSON.stringify({ viewport: viewport.name, short, long }), contentType: 'application/json',
        })
        await row.locator('.session-item__tasks').click()
        const tasks = page.getByRole('dialog', { name: /^Background tasks/ })
        await expect(tasks).toBeVisible()
        await page.keyboard.press('Escape')
        await expect(tasks).toBeHidden()
        const openSessions = page.getByRole('button', { name: 'Open sessions', exact: true })
        if (await openSessions.isVisible()) await openSessions.click()
        await expect(nav).toBeVisible()
        await row.getByRole('link', { name: 'View run from schedule Morning field guide review' }).click()
        await expect(page.getByRole('dialog', { name: 'Scheduler', exact: true })).toBeVisible()
        expect(fixture.requests.filter((request) => request.method !== 'GET' && request.path.startsWith('/api/schedules'))).toEqual([])
        await assertNoHorizontalOverflow(page)
      } finally { fixture.assertHealthy() }
    })
    test('distinguishes all origins and reads the recorded run without launching work', async ({ page, baseURL }) => {
      const fixture = await createUIScenes(baseURL).find((scene) => scene.name === 'session-origins')!.setup(page)
      try {
        const nav = page.getByRole('navigation', { name: 'Sessions', exact: true })
        for (const origin of ['user', 'manager', 'schedule', 'discovered']) {
          await expect(nav.locator(`[data-session-origin="${origin}"]`)).toHaveCount(1)
        }
        await nav.getByRole('link', { name: 'View run from schedule Morning field guide review' }).click()
        const dialog = page.getByRole('dialog', { name: 'Scheduler', exact: true })
        const history = dialog.getByRole('region', { name: 'Run history for Morning field guide review' })
        await expect(history).toContainText('succeeded')
        await expect(history).toContainText('Reviewed the field guide links.')
        await expect(history.locator('[data-linked="true"]')).toHaveCount(1)
        expect(fixture.requests.filter((request) => request.method !== 'GET' && request.path.startsWith('/api/schedules'))).toEqual([])
        await history.getByRole('button', { name: 'Open session', exact: true }).click()
        await expect(dialog).toBeHidden()
        await expect(page.locator('.conversation-header')
          .getByRole('img', { name: 'Started by schedule Morning field guide review' })).toBeVisible()
        await assertNoHorizontalOverflow(page)
      } finally { fixture.assertHealthy() }
    })
    test('counts reported subagents among the tasks and opens the task sheet', async ({ page, baseURL }) => {
      const fixture = await createUIScenes(baseURL).find((scene) => scene.name === 'session-subagents')!.setup(page)
      try {
        const chip = page.getByRole('button', { name: '2 background tasks running, 2 subagents', exact: true })
        await expect(chip).toHaveText('2 tasks · 2 subagents')
        await chip.click()
        await expect(page.getByRole('dialog', { name: /^Background tasks ·/ })).toContainText('Review recovery paths')
        expect(fixture.requests.some((request) => request.method === 'POST' && request.path.endsWith('/messages'))).toBe(false)
        await assertNoHorizontalOverflow(page)
      } finally { fixture.assertHealthy() }
    })
  })
  test.describe(viewport.name, () => {
    test.use({ viewport: viewport.viewport, isMobile: viewport.isMobile, hasTouch: viewport.hasTouch })
    for (const [label, name] of [
      ['MCP', 'v2-conversation-mcp-permission'],
      ['tmux write', 'v2-conversation-tmux-write-permission'],
    ] as const) {
      if (viewport.name === 'foldable') continue
      test(`v2 ${label} terminal-only guidance preserves focused and unfocused transitions`, async ({ page, baseURL }) => {
        const fixture = await createUIScenes(baseURL).find((scene) => scene.name === name)!.setup(page)
        try {
          const session = fixture.state.sessions.find(({ id }) => id === PERMISSION_SESSION_ID)!
          const permission = session.pendingPermission!
          const terminalOnly = { ...permission, answerInTerminal: true as const, options: [] }
          const show = (pendingPermission: typeof permission) => {
            session.pendingPermission = pendingPermission
            session.revision = (session.revision ?? 0) + 1
            fixture.emit({ type: 'session.upserted', session })
          }
          const card = page.locator('.permission-card')
          const allow = card.getByRole('button', { name: 'Allow once' })
          const guidance = card.locator('.permission-card__terminal')
          const announcement = card.locator('[aria-live="polite"]')
          await page.keyboard.press('Tab')
          await allow.focus()
          await expect(allow).toBeFocused()
          show(terminalOnly)
          await expect(guidance).toBeFocused()
          await expect(guidance).toHaveCSS('outline-style', 'solid')
          await expect(announcement).toBeEmpty()

          show(permission)
          await expect(allow).toBeVisible()
          await expect(card.getByRole('heading')).toBeFocused()
          await page.keyboard.press('Tab')
          await expect(allow).toBeFocused()
          const message = page.getByRole('textbox', { name: 'Message', exact: true })
          await message.focus()
          await expect(message).toBeFocused()
          show(terminalOnly)
          await expect(announcement).toHaveText('Answer this request in the Copilot terminal.')
          await expect(message).toBeFocused()
        } finally {
          fixture.assertHealthy()
        }
      })
    }
    if (viewport.name !== 'foldable') {
      test('v2 tmux write keeps the submitted action available for keyboard retry after refusal', async ({ page, baseURL }) => {
        const fixture = await createUIScenes(baseURL).find((scene) => scene.name === 'v2-conversation-tmux-write-permission')!.setup(page)
        const session = fixture.state.sessions.find(({ id }) => id === PERMISSION_SESSION_ID)!
        const endpoint = `**/sessions/${session.id}/permissions/${encodeURIComponent(session.pendingPermission!.requestId)}`
        let finishReply: (() => void) | undefined
        let pending: Promise<void>
        const replies: unknown[] = []
        try {
          await page.route(endpoint, async (route) => {
            replies.push(route.request().postDataJSON())
            await pending
            await route.fulfill({ status: 409, json: { error: 'The permission is still pending.' } })
          })
          const allow = page.locator('.permission-card').getByRole('button', { name: 'Allow once' })
          for (const moveFocus of [false, true]) {
            pending = new Promise<void>((resolve) => { finishReply = resolve })
            await allow.focus()
            await page.keyboard.press('Enter')
            await expect(allow).toBeDisabled()
            await page.keyboard.press('Enter')
            const retryTarget = moveFocus ? page.getByRole('textbox', { name: 'Message', exact: true }) : allow
            if (moveFocus) await retryTarget.focus()
            finishReply?.()
            await expect(page.getByRole('alert').getByText('The permission is still pending.', { exact: true })).toBeVisible()
            await expect(allow).toBeEnabled()
            await expect(retryTarget).toBeFocused()
          }
          expect(replies).toEqual([{ optionId: 'terminal:allow' }, { optionId: 'terminal:allow' }])
        } finally {
          finishReply?.()
          fixture.assertHealthy()
        }
      })
    }
    for (const name of uiSceneNames) {
      test(`${name} stays visually locked`, async ({ page, baseURL }) => {
        const scene = createUIScenes(baseURL).find((scene) => scene.name === name)!
        const fixture = await scene.setup(page)
        try {
          await assertNoHorizontalOverflow(page)
          if (name.startsWith('v2-settings')) {
            const settings = page.getByRole('main', { name: 'App settings', exact: true })
            await expect(settings).toBeInViewport({ ratio: 1 })
            const rect = (await settings.boundingBox())!
            if (viewport.name === 'desktop') {
              expect(rect.y).toBeGreaterThan(0)
              expect(rect.y + rect.height).toBeLessThan(viewport.viewport.height)
              expect(rect.x).toBeGreaterThan(56)
              expect(rect.x + rect.width).toBeLessThan(viewport.viewport.width)
            } else {
              expect(rect.y).toBe(0)
              expect(rect.x).toBe(0)
              expect(rect.width).toBe(viewport.viewport.width)
              const bar = page.locator('.v2-phone-nav')
              if (await bar.getAttribute('data-settings-active') !== null) {
                await expect(bar).toBeVisible()
                await expect(bar.getByRole('button', { name: 'Settings', exact: true })).toHaveAttribute('aria-current', 'page')
                await expect(bar.locator('[aria-current="page"]')).toHaveCount(1)
                expect(rect.y + rect.height).toBeLessThan((await bar.boundingBox())!.y)
              } else {
                await expect(bar).toBeHidden()
                expect(rect.height).toBe(viewport.viewport.height)
              }
            }
            const categories = settings.getByRole('navigation', { name: 'Settings categories' })
            const isPage = name !== 'v2-settings-categories'
            if (viewport.name === 'desktop' || !isPage) await expect(categories).toBeVisible()
            else await expect(categories).toBeHidden()
            if (viewport.name !== 'desktop' && isPage) {
              await expect(settings.getByRole('button', { name: 'All settings' })).toBeVisible()
            }
            await expect(page).toHaveScreenshot(`${viewport.name}-${name}.png`, lockedScreenshot)
            return
          }
          if (name === 'desktop-rail') {
            expect(await page.locator('.sidebar').evaluate((sidebar) =>
              (window.innerWidth >= 1024 ? sidebar.firstElementChild : sidebar.lastElementChild)?.matches('.shell-rail'))).toBe(true)
          }
          if (name === 'v2-baseline' || name === 'v2-baseline-light') {
            const root = page.locator('html')
            await expect(root).toHaveAttribute('data-ui', 'v2')
            await expect(root).toHaveAttribute('data-appearance', name === 'v2-baseline-light' ? 'light' : 'graphite')
            await expect(page.locator('.app-shell')).toHaveAttribute('data-ui', 'v2')
            await expect(root).toHaveCSS('--space-5', '20px')
            await expect(root).toHaveCSS('--target-min', viewport.hasTouch ? '44px' : '32px')
            await expect(root).toHaveCSS('--duration-fast', /^0m?s$/)
            const sessions = page.getByRole('navigation', { name: 'Sessions', exact: true })
            await expect(sessions).toBeVisible()
            await expect(sessions).toHaveScreenshot(`${viewport.name}-${name}.png`, lockedScreenshot)
            return
          }
          if (name === 'v2-conversation-density') {
            await lockConversationDensity(page, `${viewport.name}-${name}.png`, viewport.hasTouch ? 44 : 32)
            return
          }
          if (name.startsWith('v2-conversation')) {
            const timeline = page.locator('html[data-ui="v2"] .timeline')
            if (name === 'v2-conversation' || name === 'v2-conversation-light') {
              const user = timeline.locator('.message--user')
              await expect(user).toHaveCSS('background-color',
                name.endsWith('-light') ? 'rgb(232, 237, 243)' : 'rgb(48, 59, 73)')
              const response = timeline.locator('.message--assistant')
              await expect(response.getByText('Responding')).toBeVisible()
              await page.emulateMedia({ reducedMotion: 'no-preference' })
              await expect(response.locator('.message__content')).toHaveCSS('animation-name', 'none')
              await page.emulateMedia({ reducedMotion: 'reduce' })
              const row = timeline.getByRole('button', { name: /^Completed: Bash · Check the field guide links/ })
              await expect(row.getByText('Completed')).toHaveCount(0)
              if (viewport.hasTouch) await expect(row.locator('.activity-message__chevron')).toHaveCSS('opacity', '1')
              expect((await row.boundingBox())!.height).toBeGreaterThanOrEqual(viewport.hasTouch ? 44 : 32)
              const fold = timeline.getByRole('button', { name: FIXTURE_ACTIVITY_RUN })
              await expect(fold.locator('.conversation-status')).toHaveText('1 failed')
              await expect(fold.locator('.activity-fold__failed')).toHaveCount(0)
              expect((await fold.boundingBox())!.height).toBeGreaterThanOrEqual(viewport.hasTouch ? 44 : 32)
              const stack = timeline.locator('.message-stack')
              await stack.scrollIntoViewIfNeeded()
              await expect(stack).toBeInViewport({ ratio: 1 })
              await expect(stack).toHaveScreenshot(`${viewport.name}-${name}.png`, lockedScreenshot)
            } else {
              const card = timeline.locator(name === 'v2-conversation-approved' ? '.conversation-approval' : '.permission-card')
              if (name === 'v2-conversation-mcp-permission' || name === 'v2-conversation-tmux-write-permission') {
                await expect(card.getByRole('button')).toHaveText(['Allow once', 'Stop'])
              } else if (name === 'v2-conversation-mcp-terminal-only') {
                await expect(card.getByText('Answer this request in the Copilot terminal.')).toBeVisible()
                await expect(card.getByRole('button')).toHaveCount(0)
              }
              await expect(card).toHaveScreenshot(`${viewport.name}-${name}.png`, lockedScreenshot)
            }
            return
          }
          if (name.startsWith('v2-composer')) {
            const area = page.locator('.app-shell[data-ui="v2"] .composer-area')
            await expect(area.locator('.composer')).toHaveCSS('background-color',
              name.endsWith('-light') ? 'rgb(245, 247, 249)' : 'rgb(24, 29, 36)')
            if (name !== 'v2-composer-queue') {
              await expect(area.getByRole('listitem', { name: 'fixture-notes.md attachment' })).toBeVisible()
            }
            const tasks = page.getByTestId('web-statusline').getByTitle('View background tasks', { exact: true })
            expect((await tasks.boundingBox())!.height).toBeGreaterThanOrEqual(viewport.hasTouch ? 44 : 32)
            await expect(tasks).toBeInViewport({ ratio: 1 })
            const footer = (await area.boundingBox())!
            const status = (await page.getByTestId('web-statusline').boundingBox())!
            const capture = await page.screenshot({
              animations: 'disabled', caret: 'hide',
              clip: { x: footer.x, y: status.y, width: footer.width, height: footer.y + footer.height - status.y },
            })
            expect(capture).toMatchSnapshot(`${viewport.name}-${name}.png`, { maxDiffPixels: 0, threshold: 0.01 })
            return
          }
          if (viewport.name === 'desktop' && (
            name === 'session-origin-tasks' || name === 'session-origin-tasks-short' || name === 'session-subagents'
          )) {
            // Separate layers keep Chromium's edge antialiasing stable on these two SVGs.
            await page.addStyleTag({
              content: '.session-search > svg, .session-categories__new > svg { transform: translateZ(0) }',
            })
          }
          if (viewport.name === 'foldable' && name === 'settings-health') {
            // Keep the rounded border stable as Chromium layers the dialog's contents.
            await page.addStyleTag({ content: '.app-settings-dialog { will-change: transform }' })
          }
          if (name === 'activity-runs-open') {
            await expect(page.locator('html')).not.toHaveAttribute('data-ui', /.+/)
            await expect(page.locator('.activity-fold .conversation-status')).toHaveCount(0)
            if (viewport.name === 'foldable') {
              // The scrolled raster occasionally leaks a pixel into the
              // empty gutter. Repaint before comparing again; never mask
              // pixels, relax the comparison, or retry the interaction.
              await expect(async () => {
                await page.locator('.timeline').evaluate(async (element: HTMLElement) => {
                  element.style.visibility = 'hidden'
                  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
                  element.style.visibility = ''
                  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
                })
                await expect(page).toHaveScreenshot(`${viewport.name}-${name}.png`, { ...lockedScreenshot, timeout: 1_000 })
              }).toPass({ timeout: 8_000 })
              return
            }
          }
          if (name === 'settings-search') {
            // Desktop rail search opens the whole section. The preview-features
            // locks cover the new switch without changing this legacy capture.
            await page.addStyleTag({
              content: '.notification-scope-option:has(input[aria-label="UI v2"]) { display: none; }',
            })
          }
          const snapshot = `${viewport.name}-${name}.png`
          const sessionsSurface = name === 'v2-sessions-list' || name === 'v2-sessions-list-light'
            ? page.getByRole('navigation', { name: 'Sessions', exact: true })
            : name === 'v2-sessions-header' ? page.locator('.conversation-header') : null
          if (sessionsSurface) {
            await expect(page.locator('html')).toHaveAttribute('data-ui', 'v2')
            await expect(sessionsSurface).toHaveScreenshot(snapshot, lockedScreenshot)
          } else if (name.startsWith('v2-dialogs-new-session') || name === 'v2-dialogs-close-session-light') {
            const dialog = page.getByRole('dialog')
            const phoneLayout = viewport.viewport.width <= 960
            await expect(dialog).toHaveCSS('border-top-left-radius', phoneLayout ? '16px' : '12px')
            const panel = (await dialog.boundingBox())!
            const shell = (await page.locator('.app-shell').boundingBox())!
            if (phoneLayout) {
              expect(panel.y + panel.height).toBeCloseTo(shell.y + shell.height, 0)
              expect(panel.width).toBeCloseTo(shell.width, 0)
            } else {
              expect(panel.y + panel.height / 2).toBeCloseTo(shell.y + shell.height / 2, 0)
            }
            const min = viewport.hasTouch ? 44 : 32
            for (const control of await dialog.locator(
              '.primary-button, .secondary-button, .danger-button, .icon-button, .dialog-select, .dialog-tab',
            ).all()) {
              const box = (await control.boundingBox())!
              expect(Math.min(box.width, box.height), await control.getAttribute('class') ?? '').toBeGreaterThanOrEqual(min)
            }
            await expect(dialog).toHaveScreenshot(snapshot, lockedScreenshot)
          } else if (name === 'v2-oracle-panel') {
            const panel = page.getByRole(viewport.name === 'desktop' ? 'tabpanel' : 'dialog', { name: 'Oracle', exact: true })
            const header = panel.getByRole('img', { name: 'Oracle, idle', exact: true })
            const message = panel.locator('.manager-message--assistant')
            await expect(message.getByText('Oracle', { exact: true })).toBeVisible()
            const reply = message.locator('[data-avatar="oracle"][data-state="idle"]')
            for (const [face, size] of [[header, '48px'], [reply, '32px']] as const) {
              await expect(face).toHaveCSS('width', size)
              await expect(face).toHaveCSS('height', size)
              expect(await face.evaluate((element) => element.getAnimations({ subtree: true }))).toHaveLength(0)
            }
            await expect(panel).toHaveScreenshot(snapshot, lockedScreenshot)
          } else if (name === 'v2-oracle-launcher-light') {
            const launcher = oracleLauncher(page)
            await expect(launcher).toHaveAccessibleName('Oracle, working, new reply')
            const unread = launcher.locator('.oracle-toggle__unread')
            await expect(unread).toBeVisible()
            const dot = (await unread.boundingBox())!
            const button = (await launcher.boundingBox())!
            expect(dot.y).toBeGreaterThanOrEqual(button.y)
            expect(dot.y + dot.height).toBeLessThanOrEqual(button.y + button.height)
            expect(dot.x).toBeGreaterThanOrEqual(button.x)
            expect(dot.x + dot.width).toBeLessThanOrEqual(button.x + button.width)
            const glyph = launcher.locator('svg')
            await expect(glyph).toHaveCount(1)
            await expect(glyph).not.toHaveAttribute('data-avatar')
            await expect(glyph).toHaveCSS('width', '22px')
            await expect(glyph).toHaveCSS('height', '22px')
            await expect(launcher.locator('.v2-state-dot--work')).toBeVisible()
            if (viewport.viewport.width <= 960) {
              const label = launcher.getByText('Oracle', { exact: true })
              const mark = (await glyph.boundingBox())!
              expect(mark.y + mark.height).toBeLessThanOrEqual((await label.boundingBox())!.y)
            }
            expect(await launcher.evaluate((element) => element.getAnimations({ subtree: true }))).toHaveLength(0)
            await expect(launcher).toHaveScreenshot(snapshot, lockedScreenshot)
          } else {
            await expect(page).toHaveScreenshot(snapshot, lockedScreenshot)
          }
        } finally {
          fixture.assertHealthy()
        }
      })
    }
  })
}

const headerStatusCases: { label: string; changes?: Partial<ManagedSession> }[] = [
  { label: 'Idle' },
  { label: 'Working', changes: { status: 'running' } },
  { label: 'Tasks' },
  { label: 'Question' },
  { label: 'Permission' },
  { label: 'Waiting', changes: { status: 'waiting' } },
  { label: 'Check delivery', changes: { queuedDispatch: {
    attemptId: 'fixture-attempt', promptId: 'fixture-prompt', content: 'Review the checklist',
    startedAt: FIXTURE_NOW, state: 'uncertain',
  } } },
  { label: 'Error', changes: { status: 'error' } },
  { label: 'Recovering', changes: { restartRecovery: { state: 'recovering', detectedAt: FIXTURE_NOW } } },
  { label: 'Recovery failed', changes: { status: 'error', restartRecovery: { state: 'failed', detectedAt: FIXTURE_NOW } } },
  { label: 'Interrupted', changes: { interruption: { detectedAt: FIXTURE_NOW, previousStatus: 'running' } } },
  { label: 'Archived', changes: { archivedAt: FIXTURE_NOW } },
  { label: 'Offline' },
]

for (const viewport of uiViewports) {
  test.describe(`v2-sessions-header badge on ${viewport.name}`, () => {
    test.use({ viewport: viewport.viewport, isMobile: viewport.isMobile, hasTouch: viewport.hasTouch })
    for (const { label, changes } of headerStatusCases) {
      test(`keeps ${label} on the title line in LTR and RTL`, async ({ page, baseURL }) => {
        const state = createWorkspaceFixtureState()
        state.settings.values.previewFeatures = { uiV2: true }
        const selectedSessionId = label === 'Offline' ? OFFLINE_SESSION_ID : SELECTED_SESSION_ID
        const selected = state.sessions.find(({ id }) => id === selectedSessionId)!
        const title = label === 'Idle' ? 'Field notes' : 'Review the full set of field guide notes before the workspace recovery check'.repeat(3)
        Object.assign(selected, changes, { title })
        if (label === 'Idle' && viewport.name === 'foldable') {
          selected.cwd = `/home/demo/${'field-notes-'.repeat(5)}recovery`
        }
        if (label === 'Working') {
          state.settings.values.previewFeatures.schedulerView = true
          selected.provenance = {
            origin: 'schedule', scheduleName: 'Morning review', scheduleId: 'fixture-morning-review', scheduleRunId: 'fixture-schedule-run',
          }
        }
        if (label === 'Question') selected.pendingUserInput = state.sessions.find(({ id }) => id === PENDING_SESSION_ID)!.pendingUserInput
        if (label === 'Permission') selected.pendingPermission = state.sessions.find(({ id }) => id === PERMISSION_SESSION_ID)!.pendingPermission
        const fixture = await setupWorkspaceFixture(page, {
          baseUrl: baseURL!, knowledgeMode: 'hidden', selectedSessionId, state,
          scheduler: label === 'Working' ? { schedules: [], runs: [] } : undefined,
          taskSnapshots: label === 'Tasks' ? { [`${selected.computerId}:${selected.id}`]: backgroundTasksFixture(false) } : undefined,
        })
        try {
          await page.goto(fixture.url)
          const header = page.locator('.conversation-header')
          await expect(header.locator('.conversation-header__title strong')).toContainText(title)
          if (label === 'Working') await expect(header.getByRole('link', { name: 'View run from schedule Morning review' })).toBeVisible()
          const badge = header.locator('.conversation-header__state .session-state')
          await expect(badge).toHaveText(label)
          await page.evaluate(() => document.fonts.ready)
          for (const dir of ['ltr', 'rtl'] as const) {
            const geometry = await header.evaluate((element, direction) => {
              (element as HTMLElement).dir = direction
              const title = element.querySelector('.conversation-header__name') ??
                element.querySelector('.conversation-header__title strong')!
              const range = document.createRange()
              range.selectNodeContents(title.lastChild!)
              const text = range.getBoundingClientRect()
              const titleBox = title.getBoundingClientRect()
              const state = element.querySelector<HTMLElement>('.conversation-header__state .session-state')!
              const bounds = state.getBoundingClientRect()
              const actions = Array.from(element.querySelectorAll('button, a[href]')).filter((button) =>
                button.getClientRects().length && getComputedStyle(button).visibility === 'visible')
              const header = element.getBoundingClientRect()
              const firstAction = element.querySelector('.knowledge-toggle, .conversation-header__session-entry, button[aria-label="New session"]')!
              return {
                centerDelta: Math.abs((bounds.top + bounds.bottom - text.top - text.bottom) / 2),
                inset: bounds.top - header.top,
                headerHeight: header.height,
                actionInset: firstAction.getBoundingClientRect().top - header.top,
                actionEndInset: direction === 'rtl'
                  ? firstAction.getBoundingClientRect().left - header.left
                  : header.right - firstAction.getBoundingClientRect().right,
                folderWrapped: Math.abs(element.querySelector('.conversation-header__cwd')!.getBoundingClientRect().top -
                  element.querySelector('.conversation-header__identity')!.getBoundingClientRect().top) > 16,
                titleTruncated: text.width > titleBox.width,
                gap: direction === 'rtl'
                  ? Math.max(text.left, titleBox.left) - bounds.right
                  : bounds.left - Math.min(text.right, titleBox.right),
                fits: bounds.left >= header.left && bounds.right <= header.right && state.scrollWidth <= state.clientWidth,
                overlaps: actions.some((button) => {
                  const box = button.getBoundingClientRect()
                  return box.left < bounds.right && box.right > bounds.left && box.top < bounds.bottom && box.bottom > bounds.top
                }),
              }
            }, dir)
            expect(geometry, dir).toMatchObject({ fits: true, overlaps: false, titleTruncated: label !== 'Idle' })
            expect(geometry.centerDelta, `${dir} center (${JSON.stringify(geometry)})`).toBeLessThanOrEqual(1)
            expect(geometry.inset, `${dir} top inset`).toBeGreaterThanOrEqual(4)
            expect(geometry.gap, `${dir} inline gap`).toBeGreaterThanOrEqual(0)
            expect(geometry.gap, `${dir} inline gap`).toBeLessThanOrEqual(12)
            if (label === 'Idle' && viewport.name === 'foldable') {
              expect(geometry.folderWrapped, `${dir} folder wraps at the previous threshold`).toBe(true)
            } else if (label === 'Idle') {
              expect(geometry.headerHeight, `${dir} header height`).toBe({ desktop: 73, foldable: 77, phone: 101 }[viewport.name])
              expect(geometry.actionInset, `${dir} first action top`).toBe(viewport.name === 'phone' ? 56 : 16)
            }
            if (label === 'Check delivery' && viewport.name === 'phone') {
              expect(geometry.actionEndInset, `${dir} knowledge button inline-end inset`).toBeGreaterThan(104)
            }
          }
        } finally { fixture.assertHealthy() }
      })
    }

    if (viewport.name === 'desktop') {
      test('keeps the title and Run link visible beside Check delivery in a narrow desktop pane', async ({ page, baseURL }) => {
        const state = createWorkspaceFixtureState()
        state.settings.values.previewFeatures = { uiV2: true, schedulerView: true }
        const selected = state.sessions.find(({ id }) => id === SELECTED_SESSION_ID)!
        selected.executionMode = 'sdk'
        selected.queuedDispatch = headerStatusCases.find(({ label }) => label === 'Check delivery')!.changes!.queuedDispatch
        selected.provenance = {
          origin: 'schedule', scheduleName: 'Morning review', scheduleId: 'fixture-morning-review', scheduleRunId: 'fixture-schedule-run',
        }
        const fixture = await setupWorkspaceFixture(page, {
          baseUrl: baseURL!, knowledgeMode: 'hidden', state, scheduler: { schedules: [], runs: [] },
        })
        try {
          await page.route('**/api/computers', (route) => route.fulfill({
            json: { computers: fixtureComputers.map((computer) => computer.id === selected.computerId
              ? { ...computer, providers: computer.providers?.map((provider) => provider.id === selected.provider
                ? { ...provider, supportsSideQuestions: true } : provider) }
              : computer) },
          }))
          await page.goto(fixture.url)
          await page.addStyleTag({ content: '.conversation { inline-size: 450px; }' })
          const header = page.locator('.conversation-header')
          await expect(header.getByRole('button', { name: 'Ask a side question' })).toBeVisible()
          const badge = header.locator('.conversation-header__state .session-state')
          await expect(badge).toHaveText('Check delivery')
          const run = header.getByRole('link', { name: 'View run from schedule Morning review' })
          const name = header.locator('.conversation-header__name')
          await expect(run).toBeInViewport({ ratio: 1 })
          await expect(run.locator('svg.lucide-clock-3')).toBeVisible()
          await expect(run.locator('svg.lucide-external-link')).toBeHidden()
          await expect(name).toBeVisible()
          expect((await name.boundingBox())!.width).toBeGreaterThanOrEqual(24)
          const bounds = (await badge.boundingBox())!
          const ask = (await header.getByRole('button', { name: 'Ask a side question' }).boundingBox())!
          expect(bounds.x + bounds.width).toBeLessThanOrEqual(ask.x)
          await page.addStyleTag({ content: '.conversation { inline-size: 500px; }' })
          await expect(run.locator('svg.lucide-external-link')).toBeVisible()
          await expect(header.getByRole('img', { name: 'Started by schedule Morning review' })).toBeVisible()
        } finally { fixture.assertHealthy() }
      })
    }
  })
}

test.describe('v2-phone status line', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  async function openDenseStatusline(page: Page, baseURL: string, uiV2: boolean) {
    const state = createWorkspaceFixtureState()
    state.settings.values.previewFeatures = { uiV2 }
    const selected = state.sessions.find(({ id }) => id === SELECTED_SESSION_ID)!
    selected.status = 'running'
    selected.queuedCount = 2
    selected.runtime!.mode = 'autopilot'
    const fixture = await setupWorkspaceFixture(page, {
      baseUrl: baseURL, knowledgeMode: 'hidden', state,
      taskSnapshots: { [`${selected.computerId}:${selected.id}`]: backgroundTasksFixture(false) },
    })
    await page.goto(fixture.url)
    return fixture
  }

  test('keeps all eight pills in one row, including when scrolling with the keyboard', async ({ page, baseURL }) => {
    const fixture = await openDenseStatusline(page, baseURL!, true)
    try {
      const status = page.getByTestId('web-statusline')
      const pills = status.locator('span, button')
      const tasks = status.getByRole('button', { name: '8 background tasks running, 2 subagents' })
      await expect(tasks).toBeVisible()
      await expect(pills).toHaveCount(8)
      const centers = await pills.evaluateAll((items) => items.map((item) => {
        const box = item.getBoundingClientRect()
        return box.top + box.height / 2
      }))
      expect(Math.max(...centers) - Math.min(...centers)).toBeLessThanOrEqual(1)
      expect((await status.boundingBox())!.height).toBeLessThanOrEqual(52)
      await expect(status.getByText('running', { exact: true })).toBeInViewport({ ratio: 1 })
      await expect(status.getByText('2 queued', { exact: true })).toBeInViewport({ ratio: 1 })
      await assertNoHorizontalOverflow(page)

      const scroller = page.getByRole('region', { name: 'Session status' })
      await expect(scroller).toHaveAttribute('tabindex', '0')
      await scroller.focus()
      await expect(scroller).toHaveCSS('outline-style', 'solid')
      const overflowFade = (edge: 'before' | 'after') => scroller.evaluate(
        (element, side) => getComputedStyle(element.parentElement!, `::${side}`).content !== 'none',
        edge,
      )
      await expect.poll(() => overflowFade('after')).toBe(true)
      for (let step = 0; step < 12; step += 1) await page.keyboard.press('ArrowRight')
      await expect(scroller.getByText('autopilot', { exact: true })).toBeInViewport({ ratio: 1 })
      await expect.poll(() => overflowFade('before')).toBe(true)
      await expect.poll(() => overflowFade('after')).toBe(false)
      await page.keyboard.press('Tab')
      await expect(tasks).toBeFocused()
      await expect(tasks).toBeInViewport({ ratio: 1 })
      await expect(tasks).toHaveCSS('outline-style', 'solid')
      for (let step = 0; step < 3; step += 1) await page.keyboard.press('ArrowRight', { delay: 50 })
      await expect(tasks).toBeFocused()
      await expect(tasks).toBeInViewport({ ratio: 1 })
      await page.keyboard.press('Enter')
      await expect(page.getByRole('dialog', { name: /^Background tasks · / })).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(tasks).toBeFocused()
      await expect(tasks).toBeInViewport({ ratio: 1 })
    } finally {
      fixture.assertHealthy()
    }
  })

  test('starts at the priority pills after switching sessions', async ({ page, baseURL }) => {
    const fixture = await openDenseStatusline(page, baseURL!, true)
    try {
      const status = page.getByRole('region', { name: 'Session status' })
      await status.focus()
      for (let step = 0; step < 12; step += 1) await page.keyboard.press('ArrowRight')
      await expect(status.getByText('autopilot', { exact: true })).toBeInViewport({ ratio: 1 })
      await page.getByRole('navigation', { name: 'Phone navigation' })
        .getByRole('button', { name: 'Sessions', exact: true }).click()
      await page.getByRole('navigation', { name: 'Sessions', exact: true })
        .getByRole('button', { name: /^Draft the weekly summary,/ }).click()
      await expect(status.getByText('0 queued', { exact: true })).toBeInViewport({ ratio: 1 })
      expect(await status.evaluate((element) => element.scrollLeft)).toBe(0)
      await expect(status.getByText('idle', { exact: true })).toBeInViewport({ ratio: 1 })
    } finally {
      fixture.assertHealthy()
    }
  })

  test('swipes to the later pills without moving the phone workspace', async ({ page, baseURL, context }) => {
    const fixture = await openDenseStatusline(page, baseURL!, true)
    try {
      const status = page.getByRole('region', { name: 'Session status' })
      const last = status.getByText('autopilot', { exact: true })
      await expect(last).not.toBeInViewport()
      const { x, y, width, height } = (await status.boundingBox())!
      const client = await context.newCDPSession(page)
      const center = Math.round(y + height / 2)
      const start = Math.round(x + width - 22)
      await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: start, y: center }] })
      for (let step = 1; step <= 10; step += 1) {
        await client.send('Input.dispatchTouchEvent', {
          type: 'touchMove', touchPoints: [{ x: start - Math.round((width - 48) * step / 10), y: center }],
        })
      }
      await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      await expect(last).toBeInViewport({ ratio: 1 })
      await expect(page.locator('.sidebar')).not.toHaveClass(/sidebar--open/)
      await assertNoHorizontalOverflow(page)
    } finally {
      fixture.assertHealthy()
    }
  })

  test('leaves the flag-off status line wrapped', async ({ page, baseURL }) => {
    const fixture = await openDenseStatusline(page, baseURL!, false)
    try {
      const status = page.getByTestId('web-statusline')
      await expect(status.getByText('autopilot', { exact: true })).toBeInViewport({ ratio: 1 })
      await expect(status).toHaveCSS('flex-wrap', 'wrap')
      await expect(status).not.toHaveAttribute('tabindex')
    } finally {
      fixture.assertHealthy()
    }
  })
})

test.describe('v2-composer at 320px', () => {
  test.use({ viewport: { width: 320, height: 640 }, isMobile: true, hasTouch: true })
  test('keeps busy controls reachable and preserves explicit queue and stop', async ({ page, baseURL }) => {
    const fixture = await createUIScenes(baseURL).find((scene) => scene.name === 'v2-composer-queue')!.setup(page)
    try {
      const actions = page.locator('.composer-actions--refresh')
      for (const button of await actions.getByRole('button').filter({ visible: true }).all()) {
        const bounds = (await button.boundingBox())!
        expect(Math.min(bounds.height, bounds.width), await button.getAttribute('aria-label') ?? '').toBeGreaterThanOrEqual(44)
        await expect(button).toBeInViewport({ ratio: 1 })
      }
      const status = page.getByTestId('web-statusline')
      for (const label of ['running', '2 queued']) {
        await expect(status.getByText(label, { exact: true })).toBeInViewport({ ratio: 1 })
      }
      const send = page.getByRole('button', { name: 'Send message', exact: true })
      await send.click()
      await expect(page.getByRole('menuitem', { name: /^Steer/ })).toBeVisible()
      const posted = page.waitForRequest((request) => request.method() === 'POST' && new URL(request.url()).pathname.endsWith('/messages'))
      await page.getByRole('menuitem', { name: /^Queue/ }).click()
      expect((await posted).postDataJSON()).toMatchObject({ content: 'Check the recovery notes before the next review.', enqueue: true })
      await expect(page.getByRole('textbox', { name: 'Message', exact: true })).toBeEmpty()
      await expect(page.getByRole('region', { name: 'Queued prompts' })).toContainText('Check the recovery notes before the next review.')
      await page.getByRole('button', { name: 'Edit queued prompt 1', exact: true }).click()
      const editor = page.getByRole('textbox', { name: 'Message', exact: true })
      await expect(editor).toHaveValue('Check the release notes next.')
      await editor.fill('Check the revised release notes next.')
      await page.getByRole('button', { name: 'Save to queue', exact: true }).click()
      await expect(page.getByRole('region', { name: 'Queued prompts' })).toContainText('Check the revised release notes next.')
      await page.getByRole('button', { name: 'Stop response', exact: true }).click()
      await expect(page.getByRole('button', { name: 'Stop response', exact: true })).toBeHidden()
      await assertNoHorizontalOverflow(page)
    } finally {
      fixture.assertHealthy()
    }
  })

  test('foreground controls fit when the action row gains controls at adjacent widths', async ({ page, baseURL }) => {
    const fixture = await createUIScenes(baseURL).find((scene) => scene.name === 'v2-composer-queue')!.setup(page)
    try {
      for (const viewportWidth of [497, 547, 577]) {
        await page.setViewportSize({ width: viewportWidth, height: 640 })
        await settledLayout(page)
        const stop = page.getByRole('button', { name: 'Stop response', exact: true })
        const composer = (await page.locator('.composer').boundingBox())!
        const button = (await stop.boundingBox())!
        expect(button.x + button.width, `Stop at ${viewportWidth}px`).toBeLessThanOrEqual(composer.x + composer.width)
        await expect(stop).toBeInViewport({ ratio: 1 })
        await assertNoHorizontalOverflow(page)
      }
    } finally {
      fixture.assertHealthy()
    }
  })

  test('shows the short model name when a busy phone toolbar is crowded', async ({ page, baseURL }) => {
    const fixture = await createUIScenes(baseURL).find((scene) => scene.name === 'v2-composer-queue')!.setup(page)
    try {
      const session = fixture.state.sessions.find((entry) => entry.status === 'running' && entry.queuedCount)!
      fixture.emit({ type: 'session.upserted', session: {
        ...session, revision: (session.revision ?? 0) + 1,
        runtime: { ...session.runtime, model: 'claude-opus-5.5', mode: 'autopilot' },
      } })
      const setup = page.getByTestId('composer-runtime')
      const label = setup.getByText('Opus 5.5', { exact: true })
      for (const width of [380, 390]) {
        await page.setViewportSize({ width, height: 640 })
        await expect(label).toBeVisible()
        await expect.poll(() => label.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true)
        await expect(setup).toHaveAccessibleDescription(/applies when idle.*claude-opus-5\.5.*autopilot/)
        await expect(page.getByRole('button', { name: 'Stop response', exact: true })).toBeInViewport({ ratio: 1 })
      }
    } finally { fixture.assertHealthy() }
  })

  test('recording buttons contain their labels at 320 and 390px', async ({ page, baseURL }) => {
    await mockMicrophone(page)
    const fixture = await createUIScenes(baseURL).find((scene) => scene.name === 'v2-composer')!.setup(page)
    try {
      await page.getByRole('button', { name: 'Start microphone recording', exact: true }).click()
      const panel = page.locator('.composer > .recording-panel')
      for (const width of [320, 390]) {
        await page.setViewportSize({ width, height: 640 })
        await settledLayout(page)
        for (const name of ['Cancel', 'Stop & transcribe']) {
          const button = panel.getByRole('button', { name, exact: true })
          await expect(button).toBeVisible()
          const bounds = (await button.boundingBox())!
          expect(Math.min(bounds.width, bounds.height), `${name} at ${width}px`).toBeGreaterThanOrEqual(44)
          expect(await button.evaluate((element) => element.scrollWidth <= element.clientWidth), name).toBe(true)
          await expect(button).toBeInViewport({ ratio: 1 })
        }
        await assertNoHorizontalOverflow(page)
      }
      await panel.getByRole('button', { name: 'Cancel', exact: true }).click()
      await expect(panel).toHaveCount(0)
    } finally {
      fixture.assertHealthy()
    }
  })
})

for (const name of ['v2-composer', 'v2-composer-light'] as const) {
  test(`${name} keeps status, attachments and send readable across accents`, async ({ page, baseURL }) => {
    const fixture = await createUIScenes(baseURL).find((scene) => scene.name === name)!.setup(page)
    try {
      const shell = page.locator('.app-shell[data-ui="v2"]')
      const area = shell.locator('.composer-area')
      const send = area.getByRole('button', { name: 'Send message', exact: true })
      const status = shell.getByTestId('web-statusline')
      for (const accent of accentSettings) {
        await shell.evaluate((element, value) => element.setAttribute('data-accent-theme', value), accent)
        const samples = [
          area.getByRole('textbox', { name: 'Message', exact: true }),
          area.getByRole('listitem', { name: 'fixture-notes.md attachment' }).locator('strong'),
          send,
          status.locator('.web-statusline__status'),
          status.locator('.web-statusline__tasks'),
        ]
        for (const sample of samples) {
          expect(await sample.evaluate(paintedContrast), `${accent}: ${await sample.textContent()}`).toBeGreaterThanOrEqual(4.5)
        }
      }
      const posted = page.waitForRequest((request) => request.method() === 'POST' && new URL(request.url()).pathname.endsWith('/messages'))
      await send.click()
      const payload = (await posted).postDataJSON()
      expect(payload.content).toContain('Check the recovery notes before the next review.')
      expect(payload.content).toContain('/home/demo/field-notes/.agentic-remote/uploads/fixture-notes.md')
      expect(payload.enqueue ?? false).toBe(false)
      await expect(area.getByRole('textbox', { name: 'Message', exact: true })).toBeEmpty()
    } finally {
      fixture.assertHealthy()
    }
  })
}

test.describe('v2-composer fidelity', () => {
  test.use({ viewport: { width: 1440, height: 900 }, isMobile: false, hasTouch: false })

  test('uses only the space required by session setup and keeps disabled Send accent-filled', async ({ page, baseURL }) => {
    const fixture = await createUIScenes(baseURL).find(({ name }) => name === 'v2-composer-queue')!.setup(page)
    try {
      const area = page.locator('.composer-area')
      const setup = area.getByTestId('composer-runtime')
      const toolbar = area.locator('.composer-actions--refresh')
      expect((await setup.boundingBox())!.width).toBeLessThan((await toolbar.boundingBox())!.width / 3)
      const send = area.getByRole('button', { name: 'Send message', exact: true })
      const fill = await send.evaluate((element) => getComputedStyle(element).backgroundColor)
      await area.getByRole('textbox', { name: 'Message', exact: true }).clear()
      await expect(send).toBeDisabled()
      await expect(send).toHaveCSS('background-color', fill)
      await expect(send).toHaveCSS('opacity', '0.45')
      const status = page.getByTestId('web-statusline')
      await expect(status.locator('.web-statusline__computer')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
      await expect(status.locator('.web-statusline__tasks')).toHaveCSS('height', '32px')
    } finally { fixture.assertHealthy() }
  })
})

test.describe('v2-settings phone navigation', () => {
  test.use({ viewport: { width: 320, height: 640 }, isMobile: true, hasTouch: true })
  test('starts on categories, opens a full-screen detail page, and returns focus', async ({ page, baseURL }) => {
    const fixture = await createUIScenes(baseURL).find((scene) => scene.name === 'v2-settings-categories')!.setup(page)
    try {
      const settings = page.getByRole('main', { name: 'App settings' })
      const title = settings.getByRole('heading', { name: 'Settings', exact: true })
      await expect(title).toBeFocused()
      await expect(page.getByRole('textbox', { name: 'Message', exact: true })).toBeHidden()
      const categories = settings.getByRole('navigation', { name: 'Settings categories' })
      await expect(categories.locator('[aria-current]')).toHaveCount(0)
      const search = settings.getByRole('searchbox', { name: 'Search settings' })
      await search.fill('Desktop rail')
      const category = settings.getByRole('button', { name: /^Interface/ })
      await category.press('Enter')
      await expect(settings.getByRole('heading', { name: 'Interface' })).toBeFocused()
      await expect(settings.getByRole('checkbox', { name: 'Desktop rail' })).toBeVisible()
      await expect(settings.getByRole('radiogroup', { name: 'Accent color' })).toBeHidden()
      await expect(categories).toBeHidden()
      await settings.getByRole('button', { name: 'All settings' }).click()
      await expect(category).toBeFocused()
      await expect(categories.locator('[aria-current]')).toHaveCount(0)
      await assertNoHorizontalOverflow(page)
      await page.keyboard.press('Escape')
      await expect(settings).toBeHidden()
      await expect.poll(() => page.evaluate(() => ({
        name: document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.textContent?.trim().slice(0, 70),
        shell: document.querySelector('.app-shell')?.className,
        sidebar: document.querySelector('.sidebar')?.className,
      }))).toMatchObject({ name: /^(Open sessions|Settings)$/ })
    } finally {
      fixture.assertHealthy()
    }
  })

  test('returns focus to the Oracle model button when Settings is opened from Oracle', async ({ page, baseURL }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    const state = createWorkspaceFixtureState()
    state.settings.values = { previewFeatures: { uiV2: true } }
    state.settings.revision = 1
    const fixture = await setupWorkspaceFixture(page, {
      baseUrl: baseURL!, knowledgeMode: 'hidden', state,
      manager: { available: true, status: 'idle', queued: 0, managedSessions: [], messages: [] },
    })
    try {
      await page.goto(fixture.url)
      await expect(page.locator('.app-shell')).toHaveAttribute('data-ui', 'v2')
      await page.getByRole('navigation', { name: 'Phone navigation' })
        .getByRole('button', { name: /^Oracle(?:,|$)/ }).click()
      const model = page.locator('#oracle-panel').getByRole('button', { name: /^Oracle model:/ })
      await model.press('Enter')
      const settings = page.getByRole('main', { name: 'App settings' })
      await expect(settings).toBeVisible()
      await expect(model).toBeHidden()
      await settings.getByRole('button', { name: 'Close settings' }).click()
      await expect(settings).toBeHidden()
      await expect(model).toBeFocused()
    } finally {
      fixture.assertHealthy()
    }
  })

  test('returns focus to the open Knowledge document after disabling v2', async ({ page, baseURL }) => {
    const fixture = await openV2Shell(page, baseURL!)
    try {
      await page.getByRole('button', { name: 'Session knowledge', exact: true }).click()
      const knowledge = page.getByRole('complementary', { name: 'Session knowledge', exact: true })
      const document = knowledge.getByRole('heading', { name: KNOWLEDGE_DOCUMENT_TITLE, exact: true })
      await expect(document).toBeVisible()
      await page.getByRole('navigation', { name: 'Phone navigation' })
        .getByRole('button', { name: 'Settings', exact: true }).press('Enter')
      const settings = page.getByRole('main', { name: 'App settings' })
      await settings.getByRole('button', { name: /^Interface/ }).click()
      await settings.getByRole('checkbox', { name: 'UI v2' }).press('Space')
      const legacy = page.getByRole('dialog', { name: 'App settings' })
      await legacy.getByRole('button', { name: 'Close', exact: true }).click()
      await expect(document).toBeVisible()
      await expect(knowledge.getByRole('button', { name: 'Back to files' })).toBeFocused()
    } finally {
      fixture.assertHealthy()
    }
  })
})

for (const viewport of uiViewports.filter(({ hasTouch }) => hasTouch)) {
  test.describe(`v2-settings Oracle focus with reduced motion (${viewport.name})`, () => {
    test.use({
      viewport: viewport.viewport, isMobile: viewport.isMobile, hasTouch: viewport.hasTouch,
      reducedMotion: 'reduce',
    })

    for (const dismiss of ['Close settings', 'Escape'] as const) {
      test(`returns keyboard focus to the model after ${dismiss}`, async ({ page, baseURL }) => {
        const fixture = await openV2Shell(page, baseURL!)
        try {
          const launch = page.getByRole('navigation', { name: 'Phone navigation' })
            .getByRole('button', { name: /^Oracle(?:,|$)/ })
          await launch.press('Enter')
          const oracle = page.getByRole('dialog', { name: 'Oracle' })
          await expect(oracle.getByRole('button', { name: 'Close Oracle' })).toBeFocused()
          const model = oracle.getByRole('button', { name: /^Oracle model:/ })
          await model.press('Enter')

          const settings = page.getByRole('main', { name: 'App settings' })
          await expect(settings.getByRole('heading', { name: 'Settings', exact: true })).toBeFocused()
          await expect(model).toBeHidden()
          if (dismiss === 'Escape') await page.keyboard.press('Escape')
          else await settings.getByRole('button', { name: dismiss }).press('Enter')

          await expect(settings).toBeHidden()
          await expect(model).toBeFocused()
          await expect(page.locator('.app-shell')).toHaveAttribute('data-ui', 'v2')
        } finally {
          fixture.assertHealthy()
        }
      })
    }

    if (viewport.name === 'phone') {
      test('restores the model opener beside an inline Oracle confirmation', async ({ page, baseURL }) => {
        const fixture = await createUIScenes(baseURL).find(({ name }) => name === 'v2-oracle-panel')!.setup(page)
        try {
          const oracle = page.getByRole('dialog', { name: 'Oracle' })
          await oracle.getByRole('button', { name: 'Start a new conversation', exact: true }).press('Enter')
          const confirmation = oracle.getByRole('alertdialog', { name: 'Start a new conversation' })
          await expect(confirmation).toBeVisible()
          const model = oracle.getByRole('button', { name: /^Oracle model:/ })
          await model.press('Enter')
          const settings = page.getByRole('main', { name: 'App settings' })
          await settings.getByRole('button', { name: 'Close settings' }).press('Enter')
          await expect(settings).toBeHidden()
          await expect(confirmation).toBeVisible()
          await expect(model).toBeFocused()
        } finally {
          fixture.assertHealthy()
        }
      })

      for (const moveFocus of [false, true]) {
        test(moveFocus ? 'does not take newer focus after a delayed paint'
          : 'keeps the model opener pending through a delayed paint', async ({ page, baseURL }) => {
          await page.clock.install()
          const fixture = await openV2Shell(page, baseURL!)
          try {
            await page.getByRole('navigation', { name: 'Phone navigation' })
              .getByRole('button', { name: /^Oracle(?:,|$)/ }).press('Enter')
            const model = page.locator('#oracle-panel').getByRole('button', { name: /^Oracle model:/ })
            const modelButton = await model.elementHandle()
            await model.press('Enter')
            const settings = page.getByRole('main', { name: 'App settings' })
            await expect(settings.getByRole('heading', { name: 'Settings', exact: true })).toBeFocused()

            // Hold the inherited visibility until the delayed paint catches up.
            await modelButton.evaluate((button) => { button.style.visibility = 'hidden' })
            await page.clock.pauseAt(await page.evaluate(() => Date.now() + 100))
            await page.keyboard.press('Escape')
            await expect(settings).toBeHidden()
            await page.clock.fastForward(350)
            await page.clock.runFor(32)
            const closeOracle = page.getByRole('button', { name: 'Close Oracle' })
            if (moveFocus) await closeOracle.focus()
            await modelButton.evaluate((button) => { button.style.visibility = '' })
            await page.clock.runFor(48)
            await page.clock.resume()

            await expect(model).toBeVisible()
            await expect(moveFocus ? closeOracle : model).toBeFocused()
          } finally {
            fixture.assertHealthy()
          }
        })
      }
    }
  })
}

test.describe('v2-settings desktop navigation', () => {
  test.use({ viewport: uiViewports[0].viewport, isMobile: false, hasTouch: false })
  test('keeps sidebar and details visible and restores focus to the desktop opener', async ({ page, baseURL }) => {
    const fixture = await createUIScenes(baseURL).find((scene) => scene.name === 'v2-settings-categories')!.setup(page)
    try {
      const settings = page.getByRole('main', { name: 'App settings', exact: true })
      const rail = page.getByRole('navigation', { name: 'App navigation' })
      await expect(rail.getByRole('button', { name: 'App settings' })).toHaveAttribute('aria-current', 'page')
      const nav = settings.getByRole('navigation', { name: 'Settings categories' })
      const models = nav.getByRole('button', { name: /^Models/ })
      await models.press('ArrowDown')
      const folders = nav.getByRole('button', { name: /^Folders/ })
      await expect(folders).toBeFocused()
      await expect(folders).toHaveCSS('outline-style', 'solid')
      await expect(settings.getByRole('region', { name: 'Folders', exact: true })).toBeVisible()
      const sidebar = (await nav.boundingBox())!
      const detail = (await settings.getByRole('region', { name: 'Folders', exact: true }).boundingBox())!
      expect(sidebar.x + sidebar.width).toBeLessThan(detail.x)
      await settings.getByRole('button', { name: 'Close settings' }).click()
      await expect(settings).toBeHidden()
      await expect(page.getByRole('button', { name: 'App settings', exact: true })).toBeFocused()
    } finally {
      fixture.assertHealthy()
    }
  })

  test('returns focus to legacy App settings after disabling v2', async ({ page, baseURL }) => {
    const fixture = await createUIScenes(baseURL).find((scene) => scene.name === 'v2-settings-light')!.setup(page)
    try {
      const settings = page.getByRole('main', { name: 'App settings' })
      await settings.getByRole('checkbox', { name: 'UI v2' }).press('Space')
      const legacy = page.getByRole('dialog', { name: 'App settings' })
      await expect(legacy).toBeVisible()
      await legacy.getByRole('button', { name: 'Close', exact: true }).click()
      await expect(page.getByRole('button', { name: 'App settings', exact: true })).toBeFocused()
    } finally {
      fixture.assertHealthy()
    }
  })

  for (const destination of ['Sessions', 'Knowledge', 'Oracle'] as const) {
    test(`opens ${destination} above Settings from the desktop rail`, async ({ page, baseURL }) => {
      const fixture = await createUIScenes(baseURL).find((scene) => scene.name === 'v2-settings')!.setup(page)
      try {
        const rail = page.getByRole('navigation', { name: 'App navigation' })
        const action = rail.getByRole('button', { name: destination === 'Oracle' ? /^Oracle(?:,|$)/ : destination, exact: true })
        await action.press('Enter')
        await expect(page.getByRole('main', { name: 'App settings' })).toBeHidden()
        const result = destination === 'Sessions' ? page.getByRole('searchbox', { name: 'Search sessions' })
          : destination === 'Knowledge' ? page.getByRole('tab', { name: 'Knowledge' })
          : page.locator('#oracle-panel').getByRole('textbox', { name: 'Message Oracle' })
        await expect(result).toBeVisible()
        await expect(result).toBeFocused()
      } finally {
        fixture.assertHealthy()
      }
    })
  }

  for (const name of ['v2-settings', 'v2-settings-light'] as const) {
    test(`${name} navigation and body text stay readable with all six accents`, async ({ page, baseURL }) => {
      const fixture = await createUIScenes(baseURL).find((scene) => scene.name === name)!.setup(page)
      try {
        const shell = page.locator('.app-shell[data-ui="v2"]')
        const settings = shell.getByRole('main', { name: 'App settings' })
        const category = settings.getByRole('navigation').locator('button[aria-current="page"]')
        const currentMark = category.locator('.settings-navigation__current')
        await expect(currentMark).toBeVisible()
        const samples = [
          category, category.locator('small'),
          settings.locator('.settings-navigation__scope'),
          settings.locator('.app-settings-section h4').first(),
        ]
        for (const accent of accentSettings) {
          await shell.evaluate((element, value) => element.setAttribute('data-accent-theme', value), accent)
          for (const sample of samples) {
            expect(await sample.evaluate(paintedContrast), `${accent}: ${await sample.textContent()}`).toBeGreaterThanOrEqual(4.5)
          }
          expect(await currentMark.evaluate(paintedContrast, 'backgroundColor' as const), `${accent} current category`).toBeGreaterThanOrEqual(3)
        }
        if (name === 'v2-settings-light') {
          const group = settings.getByRole('radiogroup', { name: 'Accent color' })
          for (const accent of ['Agentic', 'Ocean', 'Violet', 'Ember', 'Rose', 'Teal']) {
            const radio = group.getByRole('radio', { name: `${accent} accent`, exact: true })
            await radio.check({ force: true })
            await settings.getByRole('searchbox').focus()
            await page.mouse.move(0, 0)
            const selected = group.locator('.accent-theme-option--selected')
            await expect(selected.getByRole('radio')).toBeChecked()
            expect(await selected.evaluate((element) => getComputedStyle(element, '::after').visibility), accent).toBe('visible')
            expect(await selected.evaluate(paintedContrast), accent).toBeGreaterThanOrEqual(3)
          }
        }
      } finally {
        fixture.assertHealthy()
      }
    })
  }
})

test.describe('v2-settings coarse desktop rail', () => {
  test.use({ viewport: uiViewports[0].viewport, isMobile: false, hasTouch: true })
  test('keeps the Sessions and Settings actions large enough for touch', async ({ page, baseURL }) => {
    const fixture = await createUIScenes(baseURL).find((scene) => scene.name === 'v2-settings-categories')!.setup(page)
    try {
      const rail = page.getByRole('navigation', { name: 'App navigation' })
      expect(await page.evaluate(() => matchMedia('(pointer: coarse)').matches)).toBe(true)
      for (const name of ['Sessions', 'App settings']) {
        const button = rail.getByRole('button', { name, exact: true })
        await expect(button).toBeVisible()
        const { width, height } = (await button.boundingBox())!
        expect(width, name).toBeGreaterThanOrEqual(44)
        expect(height, name).toBeGreaterThanOrEqual(44)
      }
    } finally {
      fixture.assertHealthy()
    }
  })

  test('gives the Display name field a full touch target', async ({ page, baseURL }) => {
    const fixture = await openV2Shell(page, baseURL!, { desktopRail: true })
    try {
      await page.getByRole('button', { name: 'App settings', exact: true }).click()
      const settings = page.getByRole('main', { name: 'App settings' })
      await settings.getByRole('button', { name: /^App\s*This device/ }).click()
      await expectTouchTargets([settings.getByRole('textbox', { name: 'Display name', exact: true })], { width: 44, height: 44 })
    } finally {
      fixture.assertHealthy()
    }
  })
})

test.describe('v2-settings in-place switch', () => {
  test.use({ viewport: { width: 820, height: 640 }, isMobile: false, hasTouch: true })
  test('keeps the focused preview control in view when enabling from a search result', async ({ page, baseURL }) => {
    const fixture = await createUIScenes(baseURL).find((scene) => scene.name === 'settings-search')!.setup(page)
    try {
      const legacy = page.getByRole('dialog', { name: 'App settings' })
      const search = legacy.getByRole('searchbox', { name: 'Search settings' })
      await search.fill('UI v2')
      const toggle = legacy.getByRole('checkbox', { name: 'UI v2' })
      await toggle.focus()
      await toggle.press('Space')
      const settings = page.getByRole('main', { name: 'App settings' })
      const optedIn = settings.getByRole('checkbox', { name: 'UI v2' })
      await expect(optedIn).toBeFocused()
      await expect.poll(() => optedIn.evaluate((input) => {
        const pane = input.closest<HTMLElement>('.settings-navigation__content')!
        const control = input.getBoundingClientRect()
        const content = pane.getBoundingClientRect()
        return control.top >= content.top && control.bottom <= content.bottom
      })).toBe(true)
      await expect(optedIn).toBeInViewport({ ratio: 1 })
      await expect(settings.getByRole('searchbox')).toHaveValue('UI v2')
    } finally {
      fixture.assertHealthy()
    }
  })
})

test.describe('v2-oracle sprite contrast', () => {
  test.use({ viewport: { width: 1440, height: 900 }, isMobile: false, hasTouch: false })
  test('keeps the face legible in both appearances and all six accents', async ({ page, baseURL }) => {
    const fixture = await createUIScenes(baseURL).find(({ name }) => name === 'v2-oracle-panel')!.setup(page)
    try {
      const shell = page.locator('.app-shell[data-ui="v2"]')
      const face = page.getByRole('img', { name: 'Oracle, idle', exact: true })
      const probe = page.locator('#fixture-sprite-contrast')
      for (const appearance of ['graphite', 'light'] as const) {
        for (const theme of [page.locator('html'), shell]) {
          await theme.evaluate((element, value) => element.setAttribute('data-appearance', value), appearance)
        }
        for (const accent of accentSettings) {
          await shell.evaluate((element, value) => element.setAttribute('data-accent-theme', value), accent)
          for (const [color, ratio] of [['b', 3], ['e', 4.5]] as const) {
            await face.evaluate((element, key) => {
              const probe = document.createElement('span')
              probe.id = 'fixture-sprite-contrast'
              probe.hidden = true
              probe.style.color = getComputedStyle(element.querySelector(`[data-pixel="${key}"]`)!).fill
              probe.style.backgroundColor = getComputedStyle(element.querySelector('[data-pixel="v"]')!).fill
              element.parentElement!.append(probe)
            }, color)
            expect(await probe.evaluate(paintedContrast), `${appearance}/${accent}/${color}`).toBeGreaterThanOrEqual(ratio)
            await probe.evaluate((element) => element.remove())
          }
        }
      }
    } finally {
      fixture.assertHealthy()
    }
  })
})

test.describe('v2-oracle keyboard focus', () => {
  test.use({ viewport: { width: 1440, height: 900 }, isMobile: false, hasTouch: false })
  test('shows contrast-safe keyboard focus on the editor, send, and model controls', async ({ page, baseURL }) => {
    const fixture = await createUIScenes(baseURL).find(({ name }) => name === 'v2-oracle-panel')!.setup(page)
    try {
      const panel = page.getByRole('tabpanel', { name: 'Oracle', exact: true })
      const shell = page.locator('.app-shell[data-ui="v2"]')
      const editor = panel.getByRole('textbox', { name: 'Message Oracle', exact: true })
      await editor.fill('Synthetic keyboard focus check')
      const controls = [
        [editor, panel.locator('.manager-composer__row')],
        [panel.getByRole('button', { name: /^Oracle model:/ })],
        [panel.getByRole('button', { name: 'Send message', exact: true })],
      ] as const
      for (const [control, wrapper] of controls) {
        for (let step = 0; step < 12 && !await control.evaluate((element) => element === document.activeElement); step += 1) {
          await page.keyboard.press('Tab')
        }
        await expect(control).toBeFocused()
        const outline = wrapper ?? control
        await expect(outline).toHaveCSS('outline-width', '2px')
        await expect(outline).toHaveCSS('outline-style', 'solid')
        for (const appearance of ['light', 'graphite'] as const) {
          for (const theme of [page.locator('html'), shell]) {
            await theme.evaluate((element, value) => element.setAttribute('data-appearance', value), appearance)
          }
          for (const accent of accentSettings) {
            await shell.evaluate((element, value) => element.setAttribute('data-accent-theme', value), accent)
            await expect.poll(
              () => outline.evaluate(paintedContrast, 'outlineColor' as const),
              { message: `Oracle keyboard focus on ${appearance}/${accent}` },
            ).toBeGreaterThanOrEqual(3)
          }
        }
      }
    } finally {
      fixture.assertHealthy()
    }
  })

  test('shows contrast-safe keyboard focus when editing a queued Oracle message', async ({ page, baseURL }) => {
    const fixture = await createUIScenes(baseURL).find(({ name }) => name === 'v2-oracle-panel')!.setup(page)
    try {
      const panel = page.getByRole('tabpanel', { name: 'Oracle', exact: true })
      const shell = page.locator('.app-shell[data-ui="v2"]')
      fixture.emit({ type: 'manager.message', message: {
        id: 'fixture-oracle-queued-edit', role: 'user', state: 'queued',
        content: 'Review the next checklist', createdAt: FIXTURE_NOW,
      } })
      await panel.getByRole('button', { name: 'Edit queued message: Review the next checklist', exact: true }).press('Enter')
      const editor = panel.getByRole('textbox', { name: 'Edit queued message 1', exact: true })
      await expect(editor).toBeFocused()
      await expect(editor).toHaveCSS('outline-style', 'solid')
      for (const appearance of ['light', 'graphite'] as const) {
        for (const theme of [page.locator('html'), shell]) {
          await theme.evaluate((element, value) => element.setAttribute('data-appearance', value), appearance)
        }
        for (const accent of accentSettings) {
          await shell.evaluate((element, value) => element.setAttribute('data-accent-theme', value), accent)
          await expect.poll(
            () => editor.evaluate(paintedContrast, 'outlineColor' as const),
            { message: `Oracle queue edit focus on ${appearance}/${accent}`, timeout: 2000 },
          ).toBeGreaterThanOrEqual(3)
        }
      }
    } finally {
      fixture.assertHealthy()
    }
  })
})

for (const viewport of uiViewports) {
  test.describe(`v2-oracle composer targets on ${viewport.name}`, () => {
    test.use({ viewport: viewport.viewport, isMobile: viewport.isMobile, hasTouch: viewport.hasTouch })
    test('keeps mode, model, message, and queue controls at the pointer minimum', async ({ page, baseURL }) => {
      if (viewport.name === 'phone') await page.setViewportSize({ width: 320, height: 844 })
      const fixture = await createUIScenes(baseURL).find(({ name }) => name === 'v2-oracle-panel')!.setup(page)
      try {
        const panel = page.getByRole(viewport.name === 'desktop' ? 'tabpanel' : 'dialog', { name: 'Oracle', exact: true })
        await panel.getByRole('textbox', { name: 'Message Oracle', exact: true }).fill('Synthetic target check')
        const controls = [
          ...await panel.getByRole('group', { name: 'Oracle mode', exact: true }).getByRole('button').all(),
          panel.getByRole('button', { name: /^Oracle model:/ }),
          panel.getByRole('button', { name: 'Attach files to Oracle', exact: true }),
          panel.getByRole('button', { name: 'Send message', exact: true }),
        ]
        const min = viewport.hasTouch ? 44 : 32
        async function checkTargets(targets: Locator[]) {
          for (const control of targets) {
            await expect(control).toBeInViewport({ ratio: 1 })
            const bounds = (await control.boundingBox())!
            expect(Math.min(bounds.width, bounds.height), await control.getAttribute('aria-label') ?? await control.innerText())
              .toBeGreaterThanOrEqual(min)
          }
        }
        await checkTargets(controls)
        const queuedText = 'Review the next checklist'
        fixture.emit({ type: 'manager.message', message: {
          id: 'fixture-oracle-queue-target', role: 'user', state: 'queued',
          content: queuedText, createdAt: FIXTURE_NOW,
        } })
        const queue = panel.getByRole('region', { name: 'Queued for Oracle', exact: true })
        const edit = queue.getByRole('button', { name: `Edit queued message: ${queuedText}`, exact: true })
        await checkTargets([edit, queue.getByRole('button', { name: `Remove from the queue: ${queuedText}`, exact: true })])
        await edit.click()
        await queue.getByRole('textbox', { name: 'Edit queued message 1', exact: true }).fill('Review the updated checklist')
        const save = queue.getByRole('button', { name: 'Save edit', exact: true })
        await expect(save).toBeEnabled()
        await checkTargets([save, queue.getByRole('button', { name: 'Cancel edit', exact: true })])
        await assertNoHorizontalOverflow(page)
      } finally {
        fixture.assertHealthy()
      }
    })

    test('keeps Oracle input and its toolbar in one box with an accent Send', async ({ page, baseURL }) => {
      if (viewport.name === 'phone') await page.setViewportSize({ width: 320, height: 844 })
      const fixture = await createUIScenes(baseURL).find(({ name }) => name === 'v2-oracle-panel')!.setup(page)
      try {
        const panel = page.getByRole(viewport.name === 'desktop' ? 'tabpanel' : 'dialog', { name: 'Oracle', exact: true })
        const box = panel.locator('.manager-composer__row')
        const editor = box.getByRole('textbox', { name: 'Message Oracle', exact: true })
        const mode = box.getByRole('group', { name: 'Oracle mode', exact: true })
        const model = box.getByRole('button', { name: /^Oracle model:/ })
        const attach = box.getByRole('button', { name: 'Attach files to Oracle', exact: true })
        const mic = box.getByRole('button', { name: 'Dictate to Oracle', exact: true })
        const send = box.getByRole('button', { name: 'Send message', exact: true })
        await expect(mode).toHaveAccessibleDescription('Can start and steer sessions')
        await expect(mode).toHaveAttribute('title', 'Can start and steer sessions')
        await expect(box.locator('#oracle-mode-hint')).toHaveCSS('clip-path', 'inset(50%)')
        const controls = [mode.getByRole('button', { name: 'Ask', exact: true }),
          mode.getByRole('button', { name: 'Delegate', exact: true }), model, attach, mic, send]
        const row = await Promise.all(controls.map(async (control) => (await control.boundingBox())!))
        const center = row[0].y + row[0].height / 2
        for (const rect of row) {
          expect(Math.abs(rect.y + rect.height / 2 - center)).toBeLessThanOrEqual(1)
          expect(Math.min(rect.width, rect.height)).toBeGreaterThanOrEqual(viewport.hasTouch ? 44 : 32)
        }
        expect((await editor.boundingBox())!.y).toBeLessThan(row[0].y)
        await expect(send).toBeDisabled()
        if (viewport.name === 'phone') {
          const narrowLabel = model.getByText(/^(Copilot|Model)$/).filter({ visible: true })
          await expect(narrowLabel).toBeVisible()
          expect(await narrowLabel.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true)
          await page.setViewportSize(viewport.viewport)
          const label = model.getByText('Copilot', { exact: true })
          await expect(label).toBeVisible()
          await settledLayout(page)
          expect(await label.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true)
          await page.setViewportSize({ width: 320, height: 844 })
        }
        const fill = await send.evaluate((element) => getComputedStyle(element).backgroundColor)
        await expect(send).toHaveCSS('opacity', '0.45')
        await editor.fill('Synthetic message')
        await expect(send).toBeEnabled()
        await expect(send).toHaveCSS('background-color', fill)
        await expect.poll(() => fixture.state.eventSockets.size).toBeGreaterThan(0)
        fixture.emit({ type: 'manager.status', status: 'working', queued: 0 })
        for (const name of ["Stop Oracle's reply", 'Queue message']) {
          const control = box.getByRole('button', { name, exact: true })
          await expect(control).toBeInViewport({ ratio: 1 })
          const rect = (await control.boundingBox())!
          const boundary = (await box.boundingBox())!
          expect(rect.x + rect.width).toBeLessThanOrEqual(boundary.x + boundary.width)
          expect(Math.min(rect.width, rect.height)).toBeGreaterThanOrEqual(viewport.hasTouch ? 44 : 32)
        }
        await assertNoHorizontalOverflow(page)
      } finally { fixture.assertHealthy() }
    })
  })
}

test.describe('v2-oracle with expired sign-in on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  test('ends Oracle above the sign-in notice in the bottom row', async ({ page, baseURL }) => {
    const fixture = await createUIScenes(baseURL).find(({ name }) => name === 'v2-oracle-panel')!.setup(page)
    try {
      await page.route('**/api/manager/messages', (route) => route.fulfill({
        status: 401, headers: { 'www-authenticate': 'Bearer' },
      }))
      const panel = page.getByRole('dialog', { name: 'Oracle', exact: true })
      await panel.getByRole('textbox', { name: 'Message Oracle', exact: true }).fill('Synthetic sign-in check')
      await panel.getByRole('button', { name: 'Send message', exact: true }).click()
      const notice = page.locator('.bottom-notices > .sign-in-notice')
      await expect(notice).toBeInViewport({ ratio: 1 })
      const box = (await panel.boundingBox())!
      expect(box.y + box.height).toBeLessThanOrEqual((await notice.boundingBox())!.y + 0.5)
      const close = panel.getByRole('button', { name: 'Close Oracle', exact: true })
      await expect(close).toBeInViewport({ ratio: 1 })
      await close.click()
      await expect(panel).toHaveCount(0)
    } finally {
      fixture.assertHealthy()
    }
  })
})

for (const name of ['v2-baseline', 'v2-baseline-light'] as const) {
  test(`${name} focus token contrasts with raised surfaces for every accent`, async ({ page, baseURL }) => {
    const fixture = await createUIScenes(baseURL).find((scene) => scene.name === name)!.setup(page)
    try {
      const shell = page.locator('.app-shell[data-ui="v2"]')
      await shell.evaluate((element) => {
        const probe = document.createElement('span')
        probe.id = 'fixture-v2-focus'
        probe.style.color = 'var(--focus-ring)'
        probe.style.backgroundColor = 'var(--panel-soft)'
        element.append(probe)
      })
      for (const accent of accentSettings) {
        await shell.evaluate((element, value) => element.setAttribute('data-accent-theme', value), accent)
        expect(await page.locator('#fixture-v2-focus').evaluate(paintedContrast), accent).toBeGreaterThanOrEqual(3)
      }
    } finally {
      fixture.assertHealthy()
    }
  })
}

test('v2-baseline preserves a platform-provided shell safe area', async ({ page, baseURL }) => {
  const fixture = await createUIScenes(baseURL).find((scene) => scene.name === 'v2-baseline')!.setup(page)
  try {
    // Chromium does not enter the Safari-only installed fallback @supports block.
    await page.addStyleTag({ content: '.app-shell { --app-safe-area-top: 59px; }' })
    await expect(page.locator('.app-shell[data-ui="v2"]')).toHaveCSS('--app-safe-area-top', '59px')
  } finally {
    fixture.assertHealthy()
  }
})

test.describe('v2-dialogs keyboard and contrast', () => {
  test.use({ viewport: { width: 1440, height: 900 }, isMobile: false, hasTouch: false })

  for (const appearance of ['graphite', 'light'] as const) {
    test(`${appearance} control and focus contrast across the six accents`, async ({ page, baseURL }) => {
      const fixture = await openScene(page, baseURL, 'v2-dialogs-new-session')
      try {
        const shell = page.locator('.app-shell[data-ui="v2"]')
        for (const theme of [page.locator('html'), shell]) {
          await theme.evaluate((element, value) => element.setAttribute('data-appearance', value), appearance)
        }
        const dialog = page.getByRole('dialog', { name: 'New session', exact: true })
        const field = dialog.getByRole('combobox', { name: 'Computer', exact: true })
        const primary = dialog.getByRole('button', { name: 'Create session', exact: true })
        const close = dialog.getByRole('button', { name: 'Close', exact: true })
        await page.keyboard.press('Tab')
        await expect(close).toBeFocused()
        await expect(close).toHaveCSS('outline-width', '2px')
        await expect(close).toHaveCSS('outline-style', 'solid')
        for (const accent of accentSettings) {
          await shell.evaluate((element, value) => element.setAttribute('data-accent-theme', value), accent)
          await page.mouse.move(0, 0)
          expect(await close.evaluate(paintedContrast, 'outlineColor' as const), `${accent} focus`).toBeGreaterThanOrEqual(3)
          expect(await field.evaluate(paintedContrast, 'borderTopColor' as const), `${accent} field border`).toBeGreaterThanOrEqual(3)
          expect(await field.evaluate(paintedContrast), `${accent} field text`).toBeGreaterThanOrEqual(4.5)
          expect(await primary.evaluate(paintedContrast), `${accent} primary text`).toBeGreaterThanOrEqual(4.5)
          if (appearance === 'light') {
            expect(await primary.evaluate(paintedContrast, 'fill-and-border' as const), `${accent} primary edge`).toBeGreaterThanOrEqual(3)
          }
          await primary.hover()
          expect(await primary.evaluate(paintedContrast), `${accent} primary hover text`).toBeGreaterThanOrEqual(4.5)
        }
        await close.click()
        await page.getByRole('button', { name: 'Session actions', exact: true }).click()
        await page.getByRole('group', { name: 'Session actions', exact: true })
          .getByRole('button', { name: 'Close session', exact: true }).click()
        const confirmation = page.getByRole('dialog', { name: /^Close “/ })
        for (const label of ['Cancel', 'Delete permanently']) {
          const action = confirmation.getByRole('button', { name: label, exact: true })
          expect(await action.evaluate(paintedContrast), `${label} text`).toBeGreaterThanOrEqual(4.5)
          expect(await action.evaluate(paintedContrast, 'borderTopColor' as const), `${label} border`).toBeGreaterThanOrEqual(3)
        }
      } finally {
        fixture.assertHealthy()
      }
    })
  }

  test('only the top dialog takes focus, then Escape restores the opening control', async ({ page, baseURL }) => {
    const fixture = await openScene(page, baseURL, 'v2-dialogs-new-session')
    try {
      await page.getByRole('dialog').getByRole('button', { name: 'Close', exact: true }).click()
      const composer = page.getByRole('textbox', { name: 'Message', exact: true })
      const background = (await composer.elementHandle())!
      await page.getByRole('tab', { name: 'Knowledge', exact: true }).click()
      await page.getByRole('button', { name: 'Choose Knowledge root', exact: true }).click()
      const chooser = page.getByRole('dialog', { name: 'Choose a session root' })
      await chooser.getByText('Manage shared folders', { exact: true }).click()
      const review = chooser.getByRole('button', { name: /^Review removal of/ }).first()
      await review.focus()
      await page.keyboard.press('Enter')
      const top = page.getByRole('dialog', { name: 'Remove Knowledge folder?' })
      await expect(top).toBeVisible()
      await expect(chooser.locator('xpath=ancestor::*[@inert][1]')).toHaveCount(1)
      await background.evaluate((element) => element.focus())
      await expect(top).toBeFocused()
      await page.keyboard.press('Shift+Tab')
      await expect(top.getByRole('button', { name: 'Remove from Knowledge' })).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(top.getByRole('button', { name: 'Close', exact: true })).toBeFocused()
      await page.keyboard.press('Escape')
      await expect(top).toHaveCount(0)
      await expect(review).toBeFocused()
    } finally {
      fixture.assertHealthy()
    }
  })
})

for (const [width, height] of [
  [375, 667], [390, 844], [402, 874], [1280, 720], [1366, 650], [1440, 780], [1440, 900],
] as const) {
  test.describe(`v2 New session fit at ${width}x${height}`, () => {
    const phone = width < 960
    test.use({ viewport: { width, height }, isMobile: phone, hasTouch: phone })
    test('fits the actions and scrolls only the folder list', async ({ page, baseURL }, testInfo) => {
      const fixture = await openScene(page, baseURL, 'v2-dialogs-new-session-many-folders')
      try {
        const dialog = page.getByRole('dialog', { name: 'New session', exact: true })
        const folders = dialog.getByRole('listbox', { name: 'Folders', exact: true })
        await expect(folders.getByRole('option')).toHaveCount(30)
        const create = dialog.getByRole('button', { name: 'Create session', exact: true })
        await expect(create).toHaveAccessibleDescription('The session will start in /home/demo.')
        const defaults = dialog.getByText('Defaults: fixture-model · high effort · default context', { exact: true })
        await expect(defaults).toBeVisible()
        await expect(defaults).toHaveCSS('white-space', 'nowrap')
        for (const name of [
          'Create in tmux Opens a new window that remains accessible from SSH.',
          'Allow all permissions Runs tools without asking for individual approval.',
        ]) {
          const checkbox = dialog.getByRole('checkbox', { name, exact: true })
          await expect(checkbox).toBeChecked()
          expect((await checkbox.locator('xpath=..').boundingBox())!.height).toBeGreaterThanOrEqual(44)
        }
        const measure = () => dialog.evaluate((panel) => {
          const form = panel.querySelector('form')!
          const list = panel.querySelector<HTMLElement>('.folder-picker__list')!
          const row = list.querySelector('button')!.getBoundingClientRect()
          const buttons = Array.from(form.querySelectorAll('.dialog__actions > button'), (button) => {
            const { x, y, width, height } = button.getBoundingClientRect()
            return { x, y, width, height }
          })
          const fields = Array.from(form.querySelectorAll('select'), (select) => ({
            y: select.getBoundingClientRect().y, font: getComputedStyle(select).fontSize,
          }))
          const listStyle = getComputedStyle(list)
          return {
            panelOverflow: panel.scrollHeight - panel.clientHeight,
            formOverflow: form.scrollHeight - form.clientHeight,
            formHeight: form.clientHeight,
            folderHeight: list.clientHeight,
            folderContent: list.scrollHeight,
            rowHeight: row.height,
            listScrollable: ['auto', 'scroll'].includes(listStyle.overflowY),
            formBottom: form.getBoundingClientRect().bottom,
            buttons,
            fields,
          }
        })
        const geometry = await measure()
        await testInfo.attach('layout measurements', { body: JSON.stringify(geometry), contentType: 'application/json' })
        expect.soft(geometry.panelOverflow, JSON.stringify(geometry)).toBeLessThanOrEqual(1)
        expect.soft(geometry.formOverflow, JSON.stringify(geometry)).toBeLessThanOrEqual(1)
        expect.soft(geometry.folderHeight).toBeGreaterThanOrEqual(geometry.rowHeight * 3)
        expect.soft(geometry.folderContent).toBeGreaterThan(geometry.folderHeight)
        expect.soft(geometry.listScrollable).toBe(true)
        expect.soft(geometry.fields[0]!.y).toBeCloseTo(geometry.fields[1]!.y, 0)
        for (const button of geometry.buttons) {
          expect.soft(button.y).toBeGreaterThanOrEqual(0)
          expect.soft(button.y + button.height).toBeLessThanOrEqual(Math.min(height, geometry.formBottom) + 1)
        }
        if (phone) {
          expect.soft(geometry.buttons[0]!.y).toBeCloseTo(geometry.buttons[1]!.y, 0)
          expect.soft(geometry.fields.map(({ font }) => font)).toEqual(['16px', '16px'])
        }
        for (const label of ['Defaults', 'Start folder']) {
          const trigger = dialog.getByRole('button', { name: new RegExp(`^${label}:`) })
          await trigger.click()
          await expect(trigger).toHaveAttribute('aria-expanded', 'true')
          await expect.soft(await measure(), `${label} open at ${width}x${height}`).toEqual(geometry)
          for (const name of ['Cancel', 'Create session']) {
            const action = dialog.getByRole('button', { name, exact: true })
            await expect(action).toBeInViewport({ ratio: 1 })
            await action.click({ scroll: 'none', trial: true })
          }
          await trigger.click()
          await expect(trigger).toHaveAttribute('aria-expanded', 'false')
        }

        const last = folders.getByRole('option', { name: 'project-30' })
        await folders.getByRole('option', { name: 'project-29' }).focus()
        await page.keyboard.press('Tab')
        await expect(last).toBeFocused()
        const [scrollTop, formTop] = await folders.evaluate((list) => [list.scrollTop, list.closest('form')!.scrollTop])
        expect.soft(scrollTop).toBeGreaterThan(0)
        expect.soft(formTop).toBe(0)
        await expect(last).toHaveCSS('outline-offset', '-2px')
        if (width === 375) {
          await page.keyboard.press('Enter')
          await expect(folders).toContainText('No subfolders here.')
          await expect(dialog.locator('.folder-picker__path')).toHaveText('/home/demo/project-30')
          await expect(create).toHaveAccessibleDescription('The session will start in /home/demo/project-30.')
        }
      } finally {
        fixture.assertHealthy()
      }
    })
  })
}

test.describe('v2-dialogs New session fallback and disclosures', () => {
  test.use({ viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true })

  async function openLongDetails(
    page: Page, baseUrl: string, count: number,
    { runtimeFailure, savedModel = true }: { runtimeFailure?: string; savedModel?: boolean } = {},
  ) {
    const path = `/home/demo${'/engineering-release-workspace-for-the-review-team'.repeat(10)}/handbook  drafts`
    const model = 'fixture-extended-reasoning-model-for-quarterly-documentation-review'
    const state = createWorkspaceFixtureState()
    state.models = [{ ...state.models[0]!, id: model }]
    state.settings.values.previewFeatures = { uiV2: true }
    state.settings.values.newSessionFolders = { 'fixture-studio': path }
    state.settings.values.newSessionRuntimes = {
      copilot: { model: savedModel ? model : '', reasoningEffort: 'high', contextTier: 'default', mode: 'autopilot' },
    }
    const fixture = await setupWorkspaceFixture(page, {
      baseUrl, state, knowledgeMode: 'hidden',
      directoryListings: { [path]: Array.from({ length: count }, (_, index) => `${path}/project-${index + 1}`) },
    })
    if (runtimeFailure) {
      await page.route('**/api/computers/fixture-studio/providers/copilot/runtime', (route) =>
        route.fulfill({ status: 500, json: { error: runtimeFailure } }))
    }
    await page.goto(fixture.url)
    await page.locator('.v2-phone-nav').getByRole('button', { name: 'New session', exact: true }).tap()
    const dialog = page.getByRole('dialog', { name: 'New session', exact: true })
    await expect(dialog.getByRole('listbox', { name: 'Folders', exact: true }).getByRole('option')).toHaveCount(count)
    return { fixture, dialog, path, model }
  }

  test('announces a model-options error without clipping the actions', async ({ page, baseURL }) => {
    const failure = 'Could not load model options. The synthetic runtime catalog did not finish loading. Retry after the computer has reconnected and its configured model and effort are available again.'
    const { fixture, dialog } = await openLongDetails(page, baseURL!, 30, { runtimeFailure: failure })
    try {
      await expect(dialog.getByRole('alert')).toContainText('Could not load model options.')
      const create = dialog.getByRole('button', { name: 'Create session', exact: true })
      const cancel = dialog.getByRole('button', { name: 'Cancel', exact: true })
      await expect(create).toBeDisabled()
      const expectFit = async () => {
        expect.soft(await dialog.locator('form').evaluate((form) => form.scrollHeight - form.clientHeight)).toBe(0)
        const folders = dialog.getByRole('listbox', { name: 'Folders', exact: true })
        expect.soft(await folders.evaluate((list) =>
          list.clientHeight - 3 * list.querySelector('button')!.getBoundingClientRect().height,
        )).toBeGreaterThanOrEqual(0)
        await expect.soft(create).toBeInViewport({ ratio: 1, timeout: 500 })
        await expect.soft(cancel).toBeInViewport({ ratio: 1, timeout: 500 })
        await cancel.tap({ scroll: 'none', trial: true })
      }
      await expectFit()
      const details = dialog.getByRole('button', { name: 'Could not load model options. Autopilot mode. Show details.', exact: true })
      await expect(details).toBeVisible()
      await details.tap()
      await expect(dialog.getByRole('region', { name: 'Full defaults', exact: true })).toContainText(failure)
      await expectFit()
    } finally { fixture.assertHealthy() }
  })

  test('names the launch mode when model options fail without a saved model', async ({ page, baseURL }) => {
    const { fixture, dialog } = await openLongDetails(page, baseURL!, 30, {
      runtimeFailure: 'The synthetic runtime catalog is unavailable.',
      savedModel: false,
    })
    try {
      await expect(dialog.getByRole('alert')).toContainText('Could not load model options.')
      await expect(dialog.getByRole('button', { name: 'Create session', exact: true })).toBeEnabled()
      await expect(dialog.getByRole('button', { name: /^Could not load model options/ }))
        .toHaveAccessibleName('Could not load model options. Autopilot mode. Show details.')
    } finally { fixture.assertHealthy() }
  })

  test('keeps both actions in view with a long creation error and saved defaults', async ({ page, baseURL }) => {
    const { fixture, dialog, model } = await openLongDetails(page, baseURL!, 30)
    const failure = 'The synthetic session could not be created. '.repeat(8).trim()
    let release!: () => void
    const pending = new Promise<void>((resolve) => { release = resolve })
    try {
      await page.route('**/api/computers/fixture-studio/sessions', async (route) => {
        if (route.request().method() !== 'POST') return route.fallback()
        await pending
        await route.fulfill({ status: 400, json: { error: failure } })
      })
      const create = dialog.getByRole('button', { name: 'Create session', exact: true })
      const cancel = dialog.getByRole('button', { name: 'Cancel', exact: true })
      await create.tap()
      await expect(dialog).toBeHidden()
      await page.locator('.v2-phone-nav').getByRole('button', { name: 'New session', exact: true }).tap()
      const folders = dialog.getByRole('listbox', { name: 'Folders', exact: true })
      await expect(folders.getByRole('option')).toHaveCount(30)
      release()
      await expect(dialog.getByRole('alert')).toContainText(/could not (be created|create session)/i)
      await expect(create).toBeEnabled()
      const expectFit = async () => {
        expect.soft(await dialog.locator('form').evaluate((form) => form.scrollHeight - form.clientHeight)).toBe(0)
        expect.soft(await folders.evaluate((list) =>
          list.clientHeight - 3 * list.querySelector('button')!.getBoundingClientRect().height,
        )).toBeGreaterThanOrEqual(0)
        for (const action of [create, cancel]) await expect.soft(action).toBeInViewport({ ratio: 1, timeout: 500 })
      }
      await expectFit()
      await dialog.getByRole('button', { name: /^Could not create session/ }).tap({ timeout: 2000 })
      const details = dialog.getByRole('region', { name: 'Full defaults', exact: true })
      await expect(details).toContainText(failure)
      await expect(details).toContainText(`Defaults: ${model} · high effort · default context · Autopilot mode`)
      await expectFit()
      await create.tap({ scroll: 'none', trial: true })
      await cancel.tap({ scroll: 'none', trial: true })
    } finally {
      release()
      fixture.assertHealthy()
    }
  })

  for (const count of [1, 2]) {
    test(`a short phone keeps all ${count} folder rows in the scrollable form`, async ({ page, baseURL }) => {
      await page.setViewportSize({ width: 667, height: 375 })
      const { fixture, dialog } = await openLongDetails(page, baseURL!, count)
      try {
        const folders = dialog.getByRole('listbox', { name: 'Folders', exact: true })
        const { height, rows } = await folders.evaluate((list) => ({
          height: list.clientHeight,
          rows: [...list.querySelectorAll('button')].reduce((sum, button) => sum + button.getBoundingClientRect().height, 0),
        }))
        expect(height).toBeGreaterThanOrEqual(rows)
        const last = folders.getByRole('option').last()
        await last.focus()
        await last.tap({ scroll: 'none', trial: true })
      } finally { fixture.assertHealthy() }
    })
  }

  test('keeps a popover within the form after its trigger scrolls near the top', async ({ page, baseURL }) => {
    await page.setViewportSize({ width: 667, height: 375 })
    const { fixture, dialog } = await openLongDetails(page, baseURL!, 30)
    try {
      const trigger = dialog.getByRole('button', { name: /^Start folder:/ })
      await trigger.evaluate((button) => {
        const form = button.closest('form')!
        form.scrollTop += button.getBoundingClientRect().top - form.getBoundingClientRect().top - 8
      })
      await trigger.tap({ scroll: 'none' })
      const popover = dialog.getByRole('region', { name: 'Full start folder', exact: true })
      await expect.poll(async () => (await popover.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(40)
      const [box, port] = await Promise.all([popover.boundingBox(), dialog.locator('form').boundingBox()])
      expect(box!.y).toBeGreaterThanOrEqual(port!.y)
      expect(box!.y + box!.height).toBeLessThanOrEqual(port!.y + port!.height)
    } finally { fixture.assertHealthy() }
  })

  test('a long folder popover stays clear of Claude actions with one subfolder', async ({ page, baseURL }) => {
    const { fixture, dialog } = await openLongDetails(page, baseURL!, 1)
    try {
      await dialog.getByRole('combobox', { name: 'Agent provider' }).selectOption('claude')
      await expect(dialog.getByRole('checkbox', { name: /Create in tmux/ })).toHaveCount(0)
      await dialog.getByRole('button', { name: /^Start folder:/ }).tap()
      const popover = (await dialog.getByRole('region', { name: 'Full start folder', exact: true }).boundingBox())!
      for (const name of ['Create session', 'Cancel']) {
        const action = dialog.getByRole('button', { name, exact: true })
        expect.soft(popover.y + popover.height).toBeLessThanOrEqual((await action.boundingBox())!.y)
        await action.tap({ scroll: 'none', trial: true })
      }
    } finally { fixture.assertHealthy() }
  })

  test('a swipe can leave the folder scrollport on a short phone', async ({ page, baseURL }) => {
    await page.setViewportSize({ width: 667, height: 375 })
    const fixture = await openScene(page, baseURL, 'v2-dialogs-new-session-many-folders')
    try {
      const dialog = page.getByRole('dialog', { name: 'New session', exact: true })
      const folders = dialog.getByRole('listbox', { name: 'Folders', exact: true })
      await expect(folders.getByRole('option')).toHaveCount(30)
      const form = dialog.locator('form')
      expect(await form.evaluate((element) => element.scrollHeight - element.clientHeight)).toBeGreaterThan(0)
      await folders.evaluate((list) => { list.scrollTop = list.scrollHeight })
      const { x, y } = await folders.evaluate((list) => {
        const bounds = list.getBoundingClientRect()
        const formBottom = list.closest('form')!.getBoundingClientRect().bottom
        return {
          x: Math.round(bounds.x + bounds.width / 2),
          y: Math.floor(Math.min(bounds.bottom, formBottom) - 6),
        }
      })
      expect(await folders.evaluate((list, point) => list.contains(document.elementFromPoint(point.x, point.y)), { x, y })).toBe(true)
      const client = await page.context().newCDPSession(page)
      await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
      for (let step = 1; step <= 10; step++) {
        await client.send('Input.dispatchTouchEvent', {
          type: 'touchMove', touchPoints: [{ x, y: y - Math.round((y - 10) * step / 10) }],
        })
      }
      await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      await expect.poll(() => form.evaluate((element) => element.scrollTop)).toBeGreaterThan(0)
      await expect(dialog.getByRole('button', { name: 'Cancel', exact: true })).toBeInViewport()
      await expect(dialog.getByRole('button', { name: 'Create session', exact: true })).toBeInViewport()
    } finally { fixture.assertHealthy() }
  })

  test('reveals long start paths and defaults without hover', async ({ page, baseURL }) => {
    const { fixture, dialog, path, model } = await openLongDetails(page, baseURL!, 30)
    try {
      const create = dialog.getByRole('button', { name: 'Create session', exact: true })
      await expect(create).toBeEnabled()
      const form = dialog.locator('form')
      const verifyFit = async () => {
        expect.soft(await form.evaluate((element) => element.scrollHeight - element.clientHeight)).toBe(0)
        const folders = dialog.getByRole('listbox', { name: 'Folders', exact: true })
        expect.soft(await folders.evaluate((list) =>
          list.clientHeight - 3 * list.querySelector('button')!.getBoundingClientRect().height,
        )).toBeGreaterThanOrEqual(0)
        for (const action of [create, dialog.getByRole('button', { name: 'Cancel', exact: true })]) {
          await expect.soft(action).toBeInViewport({ ratio: 1, timeout: 500 })
          await action.tap({ scroll: 'none', trial: true })
        }
      }
      await verifyFit()
      const folder = dialog.getByRole('button', { name: `Start folder: ${path}`, exact: true })
      const defaults = dialog.getByRole('button', { name: /^Defaults:.*Autopilot mode/ })
      const fullText = async (control: Locator, label: string, text: string) => {
        await expect(control).toHaveAttribute('aria-expanded', 'true')
        const content = dialog.getByRole('region', { name: label, exact: true })
        await expect(content).toBeVisible()
        await expect(content).toHaveText(text)
        const id = await content.getAttribute('id')
        expect(id).toBeTruthy()
        await expect(control).toHaveAttribute('aria-controls', id!)
        const overflow = await content.evaluate((element) => element.scrollWidth - element.clientWidth)
        expect(overflow).toBeLessThanOrEqual(1)
        const [overlay, panel] = await Promise.all([content.boundingBox(), dialog.boundingBox()])
        expect(overlay!.x).toBeGreaterThanOrEqual(panel!.x)
        expect(overlay!.x + overlay!.width).toBeLessThanOrEqual(panel!.x + panel!.width)
        return content
      }
      await folder.tap()
      const fullFolder = await fullText(folder, 'Full start folder', path)
      expect.soft(await fullFolder.innerText()).toContain('handbook  drafts')
      await verifyFit()
      expect(await fullFolder.evaluate((element) => element.scrollHeight - element.clientHeight)).toBeGreaterThan(0)
      await fullFolder.focus()
      await page.keyboard.press('Escape')
      await expect(fullFolder).toBeHidden()
      await expect(folder).toBeFocused()

      await folder.tap()
      await defaults.focus()
      await page.keyboard.press('Enter')
      const fullDefaults = await fullText(defaults, 'Full defaults', `${model} · high effort · default context · Autopilot mode`)
      await expect(fullFolder).toBeHidden()
      await expect(folder).toHaveAttribute('aria-expanded', 'false')
      await verifyFit()
      const mode = defaults.getByText('Autopilot mode', { exact: true })
      await expect(mode).toBeVisible()
      const [modeBox, disclosureBox] = await Promise.all([mode.boundingBox(), defaults.boundingBox()])
      expect(modeBox!.x + modeBox!.width).toBeLessThanOrEqual(disclosureBox!.x + disclosureBox!.width)
      await dialog.getByRole('heading', { name: 'New session', exact: true }).tap()
      await expect(fullDefaults).toBeHidden()
      await expect(defaults).toBeFocused()

      await defaults.tap()
      await fullDefaults.focus()
      await page.keyboard.press('Tab')
      await expect(dialog.getByRole('button', { name: 'Parent folder', exact: true })).toBeFocused()
      await expect.soft(fullDefaults).toBeHidden({ timeout: 500 })

      await folder.tap()
      const permissions = dialog.getByRole('checkbox', { name: /^Allow all permissions/ })
      await permissions.click()
      await expect(permissions).not.toBeChecked()
      await expect.soft(permissions).toBeFocused({ timeout: 500 })
      await expect(fullFolder).toBeHidden()

      await folder.tap()
      await dialog.locator('xpath=..').tap({ position: { x: 10, y: 2 } })
      await expect(dialog).toBeVisible()
      await expect(fullFolder).toBeHidden()
      await expect(folder).toBeFocused()
    } finally { fixture.assertHealthy() }
  })
})

test.describe('v2-dialogs on a narrow touch viewport', () => {
  test.use({ viewport: { width: 320, height: 844 }, isMobile: true, hasTouch: true })

  test('puts Cancel beside Create session and dismisses without submitting', async ({ page, baseURL }) => {
    const fixture = await openScene(page, baseURL, 'v2-dialogs-new-session')
    try {
      const dialog = page.getByRole('dialog')
      const cancel = dialog.getByRole('button', { name: 'Cancel', exact: true })
      const create = dialog.getByRole('button', { name: 'Create session', exact: true })
      await cancel.scrollIntoViewIfNeeded()
      const cancelBox = (await cancel.boundingBox())!
      const createBox = (await create.boundingBox())!
      expect(cancelBox.y).toBeCloseTo(createBox.y, 0)
      expect(cancelBox.x + cancelBox.width).toBeLessThan(createBox.x)
      await expectTouchTargets([cancel, create], { width: 44, height: 44 })
      await cancel.focus()
      await page.keyboard.press('Tab')
      await expect(create).toBeFocused()
      await cancel.click()
      await expect(dialog).toBeHidden()
      expect(fixture.requests.some(({ method, path }) => method === 'POST' && path.endsWith('/sessions'))).toBe(false)
    } finally {
      fixture.assertHealthy()
    }
  })

  test('keeps the portaled picker keyboard quiet and text inputs reachable above the keyboard', async ({ page, baseURL }) => {
    const fixture = await openScene(page, baseURL, 'v2-dialogs-new-session')
    try {
      await page.getByRole('dialog').getByRole('button', { name: 'Close', exact: true }).click()
      const history = page.getByRole('button', { name: 'Sent messages', exact: true })
      if (!await history.isVisible()) await page.getByRole('button', { name: 'Session panel', exact: true }).click()
      await history.click()
      const sent = page.locator('.app-shell').getByRole('dialog', { name: 'Sent messages', exact: true })
      await expect(sent).toBeFocused()
      await page.keyboard.press('Escape')
      await expect(sent).toHaveCount(0)

      await page.getByRole('button', { name: 'Session actions', exact: true }).click()
      await page.getByRole('group', { name: 'Session actions', exact: true })
        .getByRole('button', { name: 'Rename session', exact: true }).click()
      const dialog = page.getByRole('dialog', { name: 'Rename session', exact: true })
      const field = dialog.getByRole('textbox', { name: 'Session name' })
      await expect(field).toBeFocused()
      await page.evaluate(() => {
        const viewport = new EventTarget()
        Object.defineProperties(viewport, { height: { value: 380 }, offsetTop: { value: 0 } })
        Object.defineProperty(window, 'visualViewport', { configurable: true, value: viewport })
        window.dispatchEvent(new Event('resize'))
      })
      await expect(page.locator('.app-shell')).toHaveClass(/app-shell--keyboard-open/)
      await expect(field).toHaveCSS('font-size', '16px')
      const panel = (await dialog.boundingBox())!
      expect(panel.y).toBeGreaterThanOrEqual(0)
      expect(panel.y + panel.height).toBeLessThanOrEqual(380)
      const submit = dialog.getByRole('button', { name: 'Rename session', exact: true })
      await submit.scrollIntoViewIfNeeded()
      await expect(submit).toBeInViewport({ ratio: 1 })
      await assertNoHorizontalOverflow(page)
    } finally {
      fixture.assertHealthy()
    }
  })
})

test.describe('v2-dialogs modal refinements on touch', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('Session files keeps search and folder navigation at 44px on a narrow phone', async ({ page, baseURL }) => {
    await page.setViewportSize({ width: 320, height: 844 })
    const fixture = await createUIScenes(baseURL, { uiV2: true })
      .find(({ name }) => name === 'conversation')!.setup(page)
    try {
      await page.getByRole('button', { name: 'Browse current session folder', exact: true }).click()
      const files = page.getByRole('dialog', { name: 'Session files', exact: true })
      const search = files.getByRole('textbox', { name: 'Search workspace', exact: true })
      await search.fill('review')
      const submit = files.getByRole('button', { name: 'Search', exact: true })
      await expect(submit).toBeEnabled()
      const folderActions = ['Back folder', 'Forward folder', 'Parent folder']
        .map((name) => files.getByRole('button', { name, exact: true }))
      const breadcrumb = files.getByRole('navigation', { name: 'Folder breadcrumb' }).getByRole('button')
      await expect(breadcrumb).toBeInViewport({ ratio: 1 })
      const entries = files.locator('.workspace-tree > .workspace-entry')
      await expect(entries.first()).toBeVisible()
      const targets = [search, submit, ...folderActions, breadcrumb, ...await entries.all()]
      const sizes = await Promise.all(targets.map(async (target) => {
        const { width, height } = (await target.boundingBox())!
        return { label: await target.getAttribute('aria-label') ?? await target.innerText(), width, height }
      }))
      expect(sizes.filter(({ width, height }) => Math.min(width, height) < 44)).toEqual([])
      await assertNoHorizontalOverflow(page)

      await search.press('Tab')
      await expect(submit).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(breadcrumb).toBeFocused()
      await expect(breadcrumb).toHaveCSS('outline-style', 'solid')
      await expect(breadcrumb).toHaveCSS('outline-offset', '-2px')
    } finally {
      fixture.assertHealthy()
    }
  })

  test('Session files keeps document navigation and preview actions at 44px', async ({ page, baseURL }) => {
    await page.setViewportSize({ width: 320, height: 844 })
    const fixture = await createUIScenes(baseURL, { uiV2: true })
      .find(({ name }) => name === 'conversation')!.setup(page)
    try {
      await page.getByRole('button', { name: 'Browse current session folder', exact: true }).click()
      const files = page.getByRole('dialog', { name: 'Session files', exact: true })
      await files.getByRole('button', { name: 'handbook', exact: true }).click()
      await files.getByRole('button', { name: /^agent-workspace\.md/ }).click()
      await files.getByRole('link', { name: 'release checklist', exact: true }).click()
      await expect(files.getByRole('heading', { name: 'Release checklist', exact: true })).toBeVisible()
      await expect(files.getByRole('button', { name: 'Previous document', exact: true })).toBeEnabled()
      await expect(files.getByRole('button', { name: 'Insert path', exact: true })).toBeEnabled()
      const controls = files.locator('.workspace-preview__header button, .workspace-preview__actions button')
      await expectTouchTargets(await controls.filter({ visible: true }).all(), { width: 44, height: 44 })

      const outlineToggle = files.getByRole('button', { name: 'Document outline', exact: true })
      const previous = files.getByRole('button', { name: 'Previous document', exact: true })
      expect((await outlineToggle.boundingBox())!.y).toBeGreaterThan((await previous.boundingBox())!.y)
      await outlineToggle.click()
      const outline = files.getByRole('navigation', { name: 'Document outline', exact: true })
      const preview = (await files.locator('.workspace-preview').boundingBox())!
      const popup = (await outline.boundingBox())!
      expect(popup.x).toBeGreaterThanOrEqual(preview.x)
      expect(popup.x + popup.width).toBeLessThanOrEqual(preview.x + preview.width)
      await expect(outline.getByRole('button', { name: 'Before sharing', exact: true })).toBeInViewport({ ratio: 1 })
      await assertNoHorizontalOverflow(page)
    } finally {
      fixture.assertHealthy()
    }
  })

  test('defers an update notice until the destructive confirmation closes', async ({ page, baseURL }) => {
    const fixture = await openScene(page, baseURL, 'v2-dialogs-close-session-light')
    try {
      const dialog = page.getByRole('dialog', { name: /^Close “/ })
      const toast = page.getByText('An Agentic Remote update is ready.')
      await page.evaluate((event) => window.dispatchEvent(new CustomEvent(event, { detail: {} })), PWA_UPDATE_EVENT)
      await expect(toast).toHaveCount(1)
      await expect(toast).toBeHidden()
      await dialog.getByRole('button', { name: 'Cancel', exact: true }).click()
      await expect(toast).toBeVisible()
      expect(fixture.requests.some(({ method }) => method === 'DELETE')).toBe(false)
    } finally {
      fixture.assertHealthy()
    }
  })

  test('Sent messages shows the whole focus ring on its only match', async ({ page, baseURL }) => {
    const fixture = await createUIScenes(baseURL, { uiV2: true })
      .find(({ name }) => name === 'composer-sent-messages')!.setup(page)
    try {
      const history = page.getByRole('dialog', { name: 'Sent messages', exact: true })
      const search = history.getByRole('combobox', { name: 'Search sent messages' })
      await search.fill('remaining checks')
      const result = history.getByRole('option')
      await expect(result).toHaveCount(1)
      await page.keyboard.press('Tab')
      await expect(result).toBeFocused()
      const outline = await result.evaluate((row) => {
        const style = getComputedStyle(row)
        return { width: parseFloat(style.outlineWidth), extent: parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset) }
      })
      expect(outline.width).toBeGreaterThanOrEqual(2)
      expect(outline.extent).toBeLessThanOrEqual(0)
    } finally {
      fixture.assertHealthy()
    }
  })

  for (const [name, title] of [
    ['notification-panel', 'Notifications'],
    ['host-monitor', 'Host monitor'],
  ] as const) {
    test(`${title} gives touch controls a 44px target`, async ({ page, baseURL }) => {
      const fixture = await createUIScenes(baseURL, { uiV2: true }).find((scene) => scene.name === name)!.setup(page)
      try {
        const dialog = page.getByRole('dialog', { name: title, exact: true })
        if (name === 'notification-panel') {
          const group = dialog.getByText(/^Session notifications \(/)
          await group.click()
          await expect(dialog.locator('.notification-group[open] .notification-link')).toBeVisible()
        }
        const targets = await dialog.locator('button, summary').filter({ visible: true }).all()
        expect(targets.length).toBeGreaterThan(0)
        const undersized = []
        for (const target of targets) {
          const { width, height } = (await target.boundingBox())!
          if (Math.min(width, height) < 44) {
            undersized.push({ label: await target.getAttribute('aria-label') ?? await target.innerText(), width, height })
          }
        }
        expect(undersized).toEqual([])
      } finally {
        fixture.assertHealthy()
      }
    })
  }
})

test.describe('v2-dialogs desktop sibling layouts', () => {
  test.use({ viewport: { width: 1440, height: 900 }, isMobile: false, hasTouch: false })

  for (const name of ['notification-panel', 'scheduler-form'] as const) {
    test(`${name} respects the frame layout without shrinking the prompt editor`, async ({ page, baseURL }) => {
      const fixture = await createUIScenes(baseURL, { uiV2: true }).find((scene) => scene.name === name)!.setup(page)
      try {
        if (name === 'scheduler-form') {
          const editor = page.getByRole('textbox', { name: 'Prompt', exact: true })
          expect((await editor.boundingBox())!.height).toBeGreaterThanOrEqual(110)
        } else {
          const panel = (await page.getByRole('dialog', { name: 'Notifications', exact: true }).boundingBox())!
          const shell = (await page.locator('.app-shell').boundingBox())!
          expect(panel.x + panel.width / 2).toBeCloseTo(shell.x + shell.width / 2, 0)
          expect(panel.y + panel.height / 2).toBeCloseTo(shell.y + shell.height / 2, 0)
        }
      } finally {
        fixture.assertHealthy()
      }
    })
  }
})

test.describe('v2-conversation detail actions', () => {
  test.use({ viewport: uiViewports[0].viewport, isMobile: false, hasTouch: false })
  test('meet the desktop target and keyboard focus contracts', async ({ page, baseURL }) => {
    const fixture = await createUIScenes(baseURL).find((scene) => scene.name === 'v2-conversation')!.setup(page)
    try {
      await assertMousePointer(page)
      await page.getByRole('button', { name: /^Completed: Bash · Check the field guide links/ }).click()
      const copy = page.getByRole('button', { name: 'Copy output' })
      await expect(copy).toBeVisible()
      await page.route('**/activities/fixture-call-missing', (route) =>
        route.fulfill({ status: 500, json: { error: 'Synthetic detail read failed' } }))
      await page.getByRole('button', { name: /^Failed: View/ }).click()
      const retry = page.getByRole('button', { name: 'Try again' })
      await page.keyboard.press('Tab')
      for (const button of [copy, retry]) {
        await expect(button).toBeVisible()
        const { width, height } = (await button.boundingBox())!
        expect(Math.min(width, height)).toBeGreaterThanOrEqual(32)
        await button.focus()
        await expect(button).toHaveCSS('outline-style', 'solid')
        await expect(button).toHaveCSS('outline-offset', '-2px')
      }
    } finally {
      fixture.assertHealthy()
    }
  })
})

for (const name of ['v2-conversation', 'v2-conversation-light'] as const) {
  test(`${name} keeps bylines, activity, and keyboard focus readable with every accent`, async ({ page, baseURL }) => {
    const fixture = await createUIScenes(baseURL).find((scene) => scene.name === name)!.setup(page)
    try {
      const shell = page.locator('.app-shell[data-ui="v2"]')
      const transcript = shell.locator('.timeline')
      const row = transcript.getByRole('button', { name: /^Completed: Bash · Check the field guide links/ })
      await page.keyboard.press('Tab')
      await row.focus()
      await expect(row).toHaveCSS('outline-style', 'solid')
      for (const accent of accentSettings) {
        await shell.evaluate((element, value) => element.setAttribute('data-accent-theme', value), accent)
        const samples = [
          transcript.locator('.message--user .message__content'),
          transcript.locator('.message--user .conversation-byline'),
          transcript.locator('.message--assistant .message__content'),
          transcript.getByText('Responding'),
          row.locator('.activity-message__summary'),
        ]
        for (const sample of samples) {
          expect(await sample.evaluate(paintedContrast), `${accent}: ${await sample.textContent()}`).toBeGreaterThanOrEqual(4.5)
        }
        expect(await row.evaluate(paintedContrast, 'outlineColor' as const), `${accent}: focus ring`).toBeGreaterThanOrEqual(3)
      }
    } finally {
      fixture.assertHealthy()
    }
  })
}

for (const name of ['v2-conversation-permission', 'v2-conversation-approved'] as const) {
  test(`${name} keeps approval colors readable in both appearances`, async ({ page, baseURL }) => {
    const fixture = await createUIScenes(baseURL).find((entry) => entry.name === name)!.setup(page)
    try {
      const shell = page.locator('.app-shell[data-ui="v2"]')
      for (const appearance of ['graphite', 'light'] as const) {
        await shell.evaluate((element, value) => {
          document.documentElement.dataset.appearance = value
          element.setAttribute('data-appearance', value)
        }, appearance)
        if (name === 'v2-conversation-approved') {
          const receipt = shell.locator('.conversation-approval')
          expect(await receipt.getByText('Allow the document validation command?').evaluate(paintedContrast), appearance)
            .toBeGreaterThanOrEqual(4.5)
        } else {
          const allow = shell.getByRole('button', { name: 'Allow once' })
          expect(await shell.getByText('Needs your OK').evaluate(paintedContrast), appearance).toBeGreaterThanOrEqual(4.5)
          await page.keyboard.press('Tab')
          await allow.focus()
          await expect(allow).toHaveCSS('outline-style', 'solid')
          for (const accent of accentSettings) {
            await shell.evaluate((element, value) => element.setAttribute('data-accent-theme', value), accent)
            expect(await allow.evaluate(paintedContrast), `${appearance} ${accent}: allow text`).toBeGreaterThanOrEqual(4.5)
            expect(await allow.evaluate(paintedContrast, 'outlineColor' as const), `${appearance} ${accent}: allow focus`).toBeGreaterThanOrEqual(3)
          }
        }
      }
    } finally {
      fixture.assertHealthy()
    }
  })
}

async function openV2Shell(page: Page, baseURL: string, {
  uiV2 = true, appearance = 'graphite', oracleWorking = false, desktopRail = false,
}: { uiV2?: boolean; appearance?: 'graphite' | 'light'; oracleWorking?: boolean; desktopRail?: boolean } = {}) {
  const state = createWorkspaceFixtureState()
  state.settings = {
    revision: 1,
    values: { previewFeatures: { uiV2, desktopRail, notificationPanel: true } },
    keyRevisions: { previewFeatures: 1 },
  }
  const fixture = await setupWorkspaceFixture(page, {
    baseUrl: baseURL,
    state,
    appearance,
    knowledgeMode: 'hidden',
    notifications: [],
    manager: { available: true, status: oracleWorking ? 'working' : 'idle', queued: 0, managedSessions: [], messages: [] },
  })
  await page.goto(fixture.url)
  await expect(page.getByRole('textbox', { name: 'Message', exact: true })).toBeVisible()
  await expect(page.locator('.app-shell')).toHaveAttribute('data-appearance', appearance)
  if (uiV2) await expect(page.locator('.app-shell')).toHaveAttribute('data-ui', 'v2')
  return { ...fixture, state }
}

test.describe('v2-shell desktop rail', () => {
  test.use({ viewport: { width: 1440, height: 900 }, isMobile: false, hasTouch: false })

  test('keeps the Oracle rail icon legible across Light accents', async ({ page, baseURL }) => {
    const fixture = await openV2Shell(page, baseURL!, { appearance: 'light' })
    try {
      const rail = page.getByRole('navigation', { name: 'App navigation' })
      const launcher = rail.getByRole('button', { name: 'Oracle', exact: true })
      await expect(launcher.locator('svg')).toHaveCount(1)
      const mark = launcher.locator('svg')
      await expect(mark).toBeVisible()
      await expect(mark).not.toHaveAttribute('data-avatar')
      await expect(mark).toHaveCSS('width', '22px')
      await expect(mark).toHaveCSS('height', '22px')
      await expect(launcher.locator('.v2-state-dot')).toHaveCount(0)
      for (const accent of accentSettings) {
        await page.locator('.app-shell').evaluate((element, value) => element.setAttribute('data-accent-theme', value), accent)
        expect(await mark.evaluate(paintedContrast), accent).toBeGreaterThanOrEqual(3)
      }
      await page.getByRole('button', { name: 'Hide side panel' }).click()
      fixture.emit({ type: 'manager.message', message: {
        id: 'synthetic-desktop-oracle-reply', role: 'assistant', content: 'The review is ready.', createdAt: FIXTURE_NOW,
      } })
      const unread = rail.getByRole('button', { name: 'Oracle, new reply', exact: true }).locator('.oracle-toggle__unread')
      await expect(unread).toBeVisible()
      for (const accent of accentSettings) {
        await page.locator('.app-shell').evaluate((element, value) => element.setAttribute('data-accent-theme', value), accent)
        expect(await unread.evaluate(paintedContrast, 'fill-and-border' as const), `${accent}: unread dot`).toBeGreaterThanOrEqual(3)
      }
    } finally { fixture.assertHealthy() }
  })

  test('reserves space and stays reachable independently of desktopRail', async ({ page, baseURL }) => {
    const fixture = await openV2Shell(page, baseURL!)
    try {
      const rail = page.getByRole('navigation', { name: 'App navigation' })
      const sidebar = page.locator('.sidebar')
      for (const width of [1440, 961]) {
        await page.setViewportSize({ width, height: 900 })
        await expect(rail).toHaveCSS('width', '56px')
        await expect(sidebar).toHaveCSS('width', width === 961 ? '56px' : '356px')
        await assertNoHorizontalOverflow(page)
      }
      await rail.getByRole('button', { name: 'Sessions', exact: true }).click()
      const railSessions = rail.getByRole('button', { name: 'Sessions', exact: true })
      await expect(railSessions).toHaveAttribute('aria-current', 'page')
      await expect(rail.getByRole('button', { name: 'New session', exact: true })).toHaveCount(0)
      await expect(sidebar.getByRole('searchbox', { name: 'Search sessions' })).toBeFocused()
      const list = sidebar.getByRole('navigation', { name: 'Sessions', exact: true })
      await expect(list.getByRole('heading', { name: /^Sessions \d+/ })).toBeVisible()
      await expect(list.getByRole('button', { name: 'New session', exact: true })).toBeVisible()
      await expect(sidebar.getByText('Agentic Remote', { exact: true })).toBeHidden()
      const computers = rail.getByRole('button', { name: 'Manage computers' })
      const oracle = rail.getByRole('button', { name: 'Oracle' })
      await expect(oracle).toBeVisible()
      // Oracle sits right after Sessions at the top (#1032); Manage computers stays at the bottom.
      const sessionsBox = (await railSessions.boundingBox())!
      const oracleBox = (await oracle.boundingBox())!
      expect(oracleBox.y).toBeGreaterThan(sessionsBox.y)
      expect(oracleBox.y - sessionsBox.y).toBeLessThan(sessionsBox.height * 2)
      expect(oracleBox.y).toBeLessThan((await computers.boundingBox())!.y)
      await computers.evaluate((button) => button.addEventListener('mousedown', (event) => event.preventDefault(), { once: true }))
      await computers.click()
      const computersSettings = page.getByRole('main', { name: 'App settings', exact: true })
      await expect(computersSettings).toBeVisible()
      await expect(computersSettings.getByRole('region', { name: 'Remote machines' })).toBeVisible()
      await computersSettings.getByRole('button', { name: 'Close settings', exact: true }).click()
      await expect(computers).toBeFocused()
      const resizer = page.getByRole('separator', { name: 'Resize sidebar' })
      await resizer.focus()
      await page.keyboard.press('ArrowRight')
      await expect(sidebar).toHaveCSS('width', '364px')
      await page.keyboard.press('Home')
      await expect(sidebar).toHaveCSS('width', '356px')
      await rail.getByRole('button', { name: 'App settings', exact: true }).click()
      const settings = page.getByRole('main', { name: 'App settings', exact: true })
      await expect(settings).toBeVisible()
      await expect(railSessions).not.toHaveAttribute('aria-current')
      await settings.getByRole('button', { name: 'Close settings', exact: true }).click()
      await rail.getByRole('button', { name: 'Notifications' }).click()
      await expect(page.getByRole('dialog', { name: 'Notifications', exact: true })).toBeVisible()
    } finally { fixture.assertHealthy() }
  })

  test('resets to the default width for each layout, not a stored v2 override', async ({ page, baseURL }) => {
    const fixture = await openV2Shell(page, baseURL!)
    try {
      const sidebar = page.locator('.sidebar')
      const resizer = page.getByRole('separator', { name: 'Resize sidebar' })
      await resizer.focus()
      await page.keyboard.press('ArrowRight')
      await expect(sidebar).toHaveCSS('width', '364px')
      await page.keyboard.press('Home')
      await expect(sidebar).toHaveCSS('width', '356px')
      await page.evaluate(async () => {
        const { settings } = await fetch('/api/settings').then((response) => response.json())
        const response = await fetch('/api/settings', {
          method: 'PATCH', headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ changes: {
            previewFeatures: { value: { uiV2: false }, baseRevision: settings.revision },
          } }),
        })
        if (!response.ok) throw new Error('Synthetic preview update failed')
      })
      await expect(sidebar).toHaveCSS('width', '320px')
    } finally { fixture.assertHealthy() }
  })
})

async function swipeOpenSessions(page: Page) {
  await page.locator('.app-shell').evaluate((element) => {
    const touch = (clientX: number) => new Touch({ identifier: 1, target: element, clientX, clientY: 240 })
    element.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, touches: [touch(50)] }))
    element.dispatchEvent(new TouchEvent('touchend', { bubbles: true, changedTouches: [touch(150)] }))
  })
}

for (const viewport of uiViewports.filter(({ hasTouch }) => hasTouch)) {
  test.describe(`v2-shell phone navigation ${viewport.name}`, () => {
    test.use({ viewport: viewport.viewport, isMobile: viewport.isMobile, hasTouch: viewport.hasTouch })

    test('replaces swipe-open and the bubble with four existing actions', async ({ page, baseURL }) => {
      const fixture = await openV2Shell(page, baseURL!)
      try {
        const bar = page.getByRole('navigation', { name: 'Phone navigation' })
        const sessions = bar.getByRole('button', { name: 'Sessions', exact: true })
        await swipeOpenSessions(page)
        await expect(page.locator('.sidebar')).not.toHaveClass(/sidebar--open/)
        await expect(page.locator('.oracle-bubble')).toHaveCount(0)
        await sessions.tap()
        await expect(page.locator('.sidebar')).toHaveClass(/sidebar--open/)
        await sessions.tap()
        await expect(page.locator('.sidebar')).not.toHaveClass(/sidebar--open/)
        await sessions.tap()
        await bar.getByRole('button', { name: /^Oracle(?:,|$)/ }).tap()
        const oracle = page.getByRole('dialog', { name: 'Oracle', exact: true })
        await expect(oracle).toBeVisible()
        await expect(oracle.getByRole('textbox', { name: 'Message Oracle' })).not.toBeFocused()
        await sessions.tap()
        await expect(oracle).toHaveCount(0)
        await expect(page.locator('.sidebar')).toHaveClass(/sidebar--open/)
        await bar.getByRole('button', { name: 'Settings', exact: true }).tap()
        const settings = page.getByRole('main', { name: 'App settings', exact: true })
        await expect(settings).toBeVisible()
        await settings.getByRole('button', { name: 'Close settings', exact: true }).click()
        await page.locator('.v2-phone-nav').getByRole('button', { name: 'New session', exact: true }).tap()
        await expect(page.getByRole('dialog', { name: 'New session', exact: true })).toBeVisible()
        expect(fixture.requests.some(({ method, path }) => method === 'POST' && path.endsWith('/sessions'))).toBe(false)
      } finally { fixture.assertHealthy() }
    })
  })
}

test.describe('v2-shell phone geometry', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('keeps the bar usable in Settings and switches to Sessions or Oracle', async ({ page, baseURL }) => {
    const fixture = await openV2Shell(page, baseURL!)
    try {
      const bar = page.getByRole('navigation', { name: 'Phone navigation', exact: true })
      const settings = page.getByRole('main', { name: 'App settings', exact: true })
      const settingsTab = bar.getByRole('button', { name: 'Settings', exact: true })
      const sessionsTab = bar.getByRole('button', { name: 'Sessions', exact: true })
      const oracleTab = bar.getByRole('button', { name: 'Oracle', exact: true })
      await settingsTab.tap()
      await expect(settingsTab).toHaveAttribute('aria-current', 'page')
      await expect(bar.locator('[aria-current="page"]')).toHaveCount(1)
      await sessionsTab.tap()
      await expect(settings).toBeHidden()
      await expect(page.getByRole('navigation', { name: 'Sessions', exact: true })).toBeVisible()
      await settingsTab.tap()
      await oracleTab.tap()
      await expect(settings).toBeHidden()
      const oracle = page.getByRole('dialog', { name: 'Oracle', exact: true })
      await expect(oracle).toBeVisible()
      await expect(oracle.getByRole('textbox', { name: 'Message Oracle' })).not.toBeFocused()
      await assertNoHorizontalOverflow(page)
    } finally { fixture.assertHealthy() }
  })

  for (const action of ['create', 'reopen'] as const) {
    test(`keeps Settings on cancel but reveals the session on ${action}`, async ({ page, baseURL }) => {
      const fixture = await openV2Shell(page, baseURL!)
      try {
        const historical = {
          ...fixture.state.sessions.find(({ id }) => id === IDLE_SESSION_ID)!,
          id: 'fixture-settings-previous-session', title: 'Review the previous checklist', isOpen: false,
        }
        fixture.state.sessions.push(historical)
        const bar = page.locator('.v2-phone-nav')
        const plus = bar.getByRole('button', { name: 'New session', exact: true })
        await bar.getByRole('button', { name: 'Settings', exact: true }).tap()
        const settings = page.getByRole('main', { name: 'App settings', exact: true })
        const creation = page.getByRole('dialog', { name: 'New session', exact: true })
        await plus.tap()
        await expect(bar).toHaveAttribute('inert')
        await creation.getByRole('button', { name: 'Cancel', exact: true }).click()
        await expect(settings).toBeVisible()
        await expect(bar).not.toHaveAttribute('inert')
        await plus.tap()
        if (action === 'create') {
          await creation.getByRole('button', { name: 'Create session', exact: true }).click()
        } else {
          await creation.getByRole('tab', { name: 'Open previous', exact: true }).click()
          const reopen = page.getByRole('dialog', { name: 'Open previous session', exact: true })
          await reopen.getByRole('combobox', { name: 'Previous session', exact: true })
            .selectOption(`${historical.computerId}:${historical.id}`)
          await reopen.getByRole('button', { name: 'Open session', exact: true }).click()
          await expect(page).toHaveURL(new RegExp(`session=${historical.id}`))
        }
        await expect(settings).toBeHidden()
        await expect(page.getByRole('textbox', { name: 'Message', exact: true })).toBeVisible()
      } finally { fixture.assertHealthy() }
    })
  }

  async function stubVisualViewport(page: Page) {
    await page.addInitScript(() => {
      let height: number | undefined
      const viewport = Object.defineProperties(new EventTarget(), {
        offsetTop: { value: 0 },
        height: { get: () => height ?? window.innerHeight },
      })
      Object.defineProperty(window, 'visualViewport', { value: viewport })
      Object.defineProperty(window, 'resizeFixtureViewport', { value: (next: number) => {
        height = next
        viewport.dispatchEvent(new Event('resize'))
      } })
    })
    return (height: number) => page.evaluate((next) => {
      Object.getOwnPropertyDescriptor(window, 'resizeFixtureViewport')!.value(next)
    }, height)
  }

  test('returns focus to Settings after the phone keyboard releases the bottom bar', async ({ page, baseURL }) => {
    const resize = await stubVisualViewport(page)
    const fixture = await openV2Shell(page, baseURL!)
    try {
      const bar = page.getByRole('navigation', { name: 'Phone navigation' })
      const opener = bar.getByRole('button', { name: 'Settings', exact: true })
      await opener.press('Enter')
      const settings = page.getByRole('main', { name: 'App settings' })
      await settings.getByRole('searchbox', { name: 'Search settings' }).focus()
      await resize(400)
      const shell = page.locator('.app-shell')
      await expect(shell).toHaveClass(/app-shell--keyboard-open/)
      await page.keyboard.press('Escape')
      await expect(settings).toBeHidden()
      await resize(844)
      await expect(opener).toBeFocused()
    } finally {
      fixture.assertHealthy()
    }
  })

  test('keeps the Sessions drawer out of Tab order while the Oracle shortcut covers it', async ({ page, baseURL }) => {
    const fixture = await openV2Shell(page, baseURL!)
    try {
      const bar = page.getByRole('navigation', { name: 'Phone navigation' })
      const drawer = page.locator('.sidebar')
      const search = drawer.getByRole('searchbox', { name: 'Search sessions' })
      const oracleTrigger = bar.getByRole('button', { name: 'Oracle', exact: true })
      const sessionsTrigger = bar.getByRole('button', { name: 'Sessions', exact: true })
      await expect(oracleTrigger).toBeEnabled()
      const oracle = page.getByRole('dialog', { name: 'Oracle', exact: true })
      await sessionsTrigger.tap()
      await expect(search).toBeVisible()
      await page.keyboard.press('ControlOrMeta+Alt+o')
      await expect(oracle).toBeVisible()
      await expect(drawer).toHaveClass(/sidebar--open/)
      await expect(drawer).toHaveAttribute('inert')

      for (const key of ['Tab', 'Shift+Tab']) {
        await oracleTrigger.focus()
        for (let step = 0; step < 5; step += 1) {
          await page.keyboard.press(key)
          expect(await drawer.evaluate((element) => element.contains(document.activeElement))).toBe(false)
        }
      }

      await oracle.getByRole('button', { name: 'Close Oracle' }).click()
      await expect(drawer).not.toHaveAttribute('inert')
      await search.focus()
      await expect(search).toBeFocused()

      await oracleTrigger.focus()
      await page.keyboard.press('ControlOrMeta+Alt+o')
      await expect(oracle).toBeVisible()
      await sessionsTrigger.tap()
      await expect(oracle).toHaveCount(0)
      await expect(drawer).toHaveClass(/sidebar--open/)
      await expect(drawer).not.toHaveAttribute('inert')

      await oracleTrigger.focus()
      await page.keyboard.press('ControlOrMeta+Alt+o')
      await expect(oracle).toBeVisible()
      await sessionsTrigger.focus()
      await page.keyboard.press('Escape')
      await expect(oracle).toHaveCount(0)
      await expect(drawer).toHaveClass(/sidebar--open/)
      await expect(drawer).not.toHaveAttribute('inert')
    } finally { fixture.assertHealthy() }
  })

  test('provides a full touch target for the inline Sessions footer', async ({ page, baseURL }) => {
    const fixture = await openV2Shell(page, baseURL!)
    try {
      await page.setViewportSize({ width: 320, height: 844 })
      await page.getByRole('navigation', { name: 'Phone navigation' })
        .getByRole('button', { name: 'Sessions', exact: true }).tap()
      const entry = page.locator('.sidebar').getByRole('button', { name: 'Notifications', exact: true })
      await expectTouchTargets([entry], { width: 44, height: 44 })
      await assertNoHorizontalOverflow(page)
      await entry.tap()
      await expect(page.getByRole('dialog', { name: 'Notifications', exact: true })).toBeVisible()
    } finally { fixture.assertHealthy() }
  })

  test('returns focus to revealed Sessions if closing Oracle leaves the bar hidden', async ({ page, baseURL }) => {
    const resize = await stubVisualViewport(page)
    const fixture = await openV2Shell(page, baseURL!)
    try {
      const bar = page.getByRole('navigation', { name: 'Phone navigation' })
      await expect(bar.getByRole('button', { name: 'Oracle' })).toBeEnabled()
      await bar.getByRole('button', { name: 'Sessions', exact: true }).tap()
      await page.keyboard.press('ControlOrMeta+Alt+o')
      const oracle = page.getByRole('dialog', { name: 'Oracle', exact: true })
      await expect(oracle.getByRole('textbox', { name: 'Message Oracle' })).toBeFocused()
      await resize(400)
      await expect(bar).toBeHidden()
      await page.keyboard.press('Escape')
      await expect(oracle).toHaveCount(0)
      await expect(page.locator('.sidebar').getByRole('heading', { name: /^Sessions \d+/ })).toBeFocused()
    } finally { fixture.assertHealthy() }
  })

  test('reveals the new session after creating it over phone Oracle, but keeps Oracle on cancel', async ({ page, baseURL }) => {
    const fixture = await openV2Shell(page, baseURL!)
    let finishCreation!: () => void
    const creationReady = new Promise<void>((resolve) => { finishCreation = resolve })
    try {
      await page.route((url) => /^\/api\/computers\/[^/]+\/sessions$/.test(url.pathname), async (route) => {
        if (route.request().method() === 'POST') await creationReady
        await route.fallback()
      })
      const bar = page.locator('.v2-phone-nav')
      await bar.getByRole('button', { name: 'Oracle', exact: true }).tap()
      const oracle = page.getByRole('dialog', { name: 'Oracle', exact: true })
      const plus = bar.getByRole('button', { name: 'New session', exact: true })
      const dialog = page.getByRole('dialog', { name: 'New session', exact: true })
      await plus.tap()
      await dialog.getByRole('button', { name: 'Close', exact: true }).click()
      await expect(oracle).toBeVisible()
      await plus.tap()
      await dialog.getByRole('button', { name: 'Create session', exact: true }).click()
      await expect(dialog).toHaveCount(0)
      await expect(oracle).toHaveCount(0)
      await expect(page.locator('.workspace')).not.toHaveAttribute('inert')
      const starting = page.getByRole('status', { name: 'Starting session' })
      await expect(starting).toBeVisible()
      await expect(page.getByRole('textbox', { name: 'Message', exact: true })).toBeFocused()
      finishCreation()
      await expect(starting).toHaveCount(0)
    } finally {
      finishCreation()
      fixture.assertHealthy()
    }
  })

  test('keeps Tab in both directions out of a conversation covered by Sessions', async ({ page, baseURL }) => {
    const fixture = await openV2Shell(page, baseURL!)
    try {
      const bar = page.locator('.v2-phone-nav')
      await bar.getByRole('button', { name: 'Sessions', exact: true }).tap()
      const plus = bar.getByRole('button', { name: 'New session' })
      const oracle = bar.getByRole('button', { name: 'Oracle', exact: true })
      const visibleFocus = () => page.evaluate(() => {
        const active = document.activeElement
        if (!active || active === document.body) return true
        const rect = active.getBoundingClientRect()
        const top = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2)
        return Boolean(top && active.contains(top))
      })
      for (const [start, key] of [[plus, 'Tab'], [oracle, 'Shift+Tab']] as const) {
        await start.focus()
        for (let step = 0; step < 6; step += 1) {
          await page.keyboard.press(key)
          expect(await visibleFocus(), `${key} step ${step + 1}`).toBe(true)
        }
      }
      await expect(page.locator('.sidebar').getByRole('searchbox', { name: 'Search sessions' })).toBeEnabled()
      await expect(plus).toBeEnabled()
    } finally { fixture.assertHealthy() }
  })

  test('keeps Sessions inert when Create session closes the page and dialog together', async ({ page, baseURL }) => {
    const fixture = await openV2Shell(page, baseURL!)
    try {
      const bar = page.locator('.v2-phone-nav')
      const drawer = page.locator('.sidebar')
      const workspace = page.locator('.workspace')
      const sessions = bar.getByRole('button', { name: 'Sessions', exact: true })
      const plus = bar.getByRole('button', { name: 'New session', exact: true })
      await sessions.tap()
      await expect(workspace).toHaveAttribute('inert')
      await plus.tap()
      const dialog = page.getByRole('dialog', { name: 'New session', exact: true })
      await expect(dialog).toBeVisible()
      await dialog.getByRole('button', { name: 'Close', exact: true }).click()
      await expect(drawer).not.toHaveAttribute('inert')
      await expect(workspace).toHaveAttribute('inert')

      await plus.tap()
      await dialog.getByRole('button', { name: 'Create session', exact: true }).click()
      await expect(dialog).toHaveCount(0)
      await expect(drawer).not.toHaveClass(/sidebar--open/)
      await expect(drawer).toHaveAttribute('inert')
      await expect(workspace).not.toHaveAttribute('inert')
      expect(await drawer.locator('input[type="search"]').evaluate((input) => {
        input.focus()
        return document.activeElement === input
      })).toBe(false)
      await expect.poll(() => fixture.requests.filter(({ method, path }) =>
        method === 'POST' && /^\/api\/computers\/[^/]+\/sessions$/.test(path)).length).toBe(1)
      for (const key of ['Tab', 'Shift+Tab']) {
        await sessions.focus()
        for (let step = 0; step < 4; step += 1) {
          await page.keyboard.press(key)
          expect(await drawer.evaluate((element) => element.contains(document.activeElement))).toBe(false)
        }
      }
    } finally { fixture.assertHealthy() }
  })

  test('uses a Sessions page header with keyboard access to its secondary actions', async ({ page, baseURL }) => {
    const fixture = await openV2Shell(page, baseURL!)
    try {
      const bar = page.getByRole('navigation', { name: 'Phone navigation' })
      const sessionsTab = bar.getByRole('button', { name: 'Sessions', exact: true })
      const settingsTab = bar.getByRole('button', { name: 'Settings', exact: true })
      await sessionsTab.focus()
      await page.keyboard.press('Enter')
      const list = page.getByRole('navigation', { name: 'Sessions', exact: true })
      const heading = list.getByRole('heading', { name: /^Sessions \d+/ })
      await expect(heading).toBeFocused()
      expect(await heading.evaluate((element) => Number.parseFloat(getComputedStyle(element).fontSize))).toBeGreaterThanOrEqual(18)
      await expect(page.locator('.sidebar').getByText('Agentic Remote', { exact: true })).toBeHidden()
      await expect(page.getByRole('button', { name: 'Close sessions', exact: true })).toHaveCount(0)
      const plus = list.getByRole('button', { name: 'New session', exact: true })
      await expect(plus).toBeVisible()
      await expect(page.getByRole('button', { name: 'Manage computers', exact: true })).toHaveCount(0)
      const more = list.getByRole('button', { name: 'More session list actions', exact: true })
      await more.focus()
      await page.keyboard.press('Space')
      const disclosure = list.getByRole('group', { name: 'More session list actions', exact: true })
      await page.keyboard.press('Tab')
      await expect(disclosure.getByRole('combobox', { name: 'Session order' })).toBeFocused()
      await expect(disclosure.getByRole('button', { name: 'Refresh sessions and Oracle' })).toBeVisible()
      await expect(disclosure.getByRole('button', { name: 'Recently closed' })).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(more).toBeFocused()
      await expect(disclosure).toHaveCount(0)
      await page.keyboard.press('Enter')
      const activeColor = await sessionsTab.evaluate((tab) => getComputedStyle(tab).color)
      await disclosure.getByRole('button', { name: 'Manage computers' }).click()
      const settings = page.getByRole('main', { name: 'App settings', exact: true })
      await expect(settings).toBeVisible()
      await expect(list).toBeHidden()
      await expect(settingsTab).toHaveAttribute('aria-current', 'page')
      await expect(settingsTab).toHaveCSS('color', activeColor)
      await expect(sessionsTab).toHaveAttribute('aria-expanded', 'false')
      await expect(sessionsTab).not.toHaveCSS('color', activeColor)
      await settings.getByRole('button', { name: 'Close settings', exact: true }).click()
      await expect(more).toBeFocused()
      await expect(sessionsTab).toHaveAttribute('aria-expanded', 'true')
      await expect(sessionsTab).toHaveCSS('color', activeColor)
      await page.keyboard.press('Enter')
      await disclosure.getByRole('button', { name: 'Back to workspace' }).focus()
      await page.keyboard.press('Enter')
      await expect(sessionsTab).toBeFocused()
    } finally { fixture.assertHealthy() }
  })

  test('moves keyboard focus into Oracle without focusing its editor', async ({ page, baseURL }) => {
    const fixture = await openV2Shell(page, baseURL!)
    try {
      const button = page.getByRole('navigation', { name: 'Phone navigation' })
        .getByRole('button', { name: 'Oracle', exact: true })
      await button.focus()
      await page.keyboard.press('Enter')
      const oracle = page.getByRole('dialog', { name: 'Oracle', exact: true })
      await expect(oracle.getByRole('button', { name: 'Close Oracle' })).toBeFocused()
      await expect(oracle.getByRole('textbox', { name: 'Message Oracle' })).not.toBeFocused()
    } finally { fixture.assertHealthy() }
  })

  test('restores keyboard focus to Sessions when leaving Oracle', async ({ page, baseURL }) => {
    const fixture = await openV2Shell(page, baseURL!)
    try {
      const nav = page.getByRole('navigation', { name: 'Phone navigation' })
      await nav.getByRole('button', { name: 'Oracle', exact: true }).tap()
      const sessions = nav.getByRole('button', { name: 'Sessions', exact: true })
      await sessions.focus()
      await page.keyboard.press('Enter')
      await expect(page.locator('.sidebar').getByRole('heading', { name: /^Sessions \d+/ })).toBeFocused()
      await page.keyboard.press('Escape')
      await expect(sessions).toBeFocused()
    } finally { fixture.assertHealthy() }
  })

  test('removes the inset with the keyboard and keeps narrow controls above the safe area', async ({ page, baseURL }) => {
    const resize = await stubVisualViewport(page)
    const fixture = await openV2Shell(page, baseURL!)
    try {
      await page.setViewportSize({ width: 320, height: 844 })
      await page.addStyleTag({ content: '.app-shell { --app-safe-area-bottom: 26px; }' })
      const bar = page.locator('.v2-phone-nav')
      await expect(bar).toBeVisible()
      await settledLayout(page)
      await expectTouchTargets(await bar.getByRole('button').all(), { width: 44, height: 44 })
      await assertNoHorizontalOverflow(page)
      const barBox = (await bar.boundingBox())!
      expect(barBox.y + barBox.height).toBeLessThanOrEqual(844 - 26)
      expect(await page.locator('.composer-area').evaluate((el) => el.getBoundingClientRect().bottom)).toBeLessThan(barBox.y)
      await bar.getByRole('button', { name: 'Sessions', exact: true }).tap()
      expect(await page.locator('.sidebar').getByRole('button', { name: 'Notifications' }).evaluate((el) => el.getBoundingClientRect().bottom)).toBeLessThan(barBox.y)
      await page.keyboard.press('Escape')
      await page.getByRole('textbox', { name: 'Message', exact: true }).focus()
      await resize(400)
      await expect(page.locator('.app-shell')).toHaveClass(/app-shell--keyboard-open/)
      await expect(bar).toBeHidden()
      expect(await page.locator('.composer-area').evaluate((el) => el.getBoundingClientRect().bottom)).toBeGreaterThan(370)
      await resize(844)
      await expect(bar).toBeVisible()
      await bar.getByRole('button', { name: 'Sessions', exact: true }).tap()
      const list = page.getByRole('navigation', { name: 'Sessions', exact: true })
      await list.getByRole('searchbox', { name: 'Search sessions' }).focus()
      await resize(400)
      await expect(bar).toBeHidden()
      await list.getByRole('button', { name: 'More session list actions' }).tap()
      await list.getByRole('button', { name: 'Back to workspace' }).tap()
      await expect(page.locator('.sidebar')).not.toHaveClass(/sidebar--open/)
      await page.evaluate(() => new Promise<void>((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
      }))
      await resize(844)
      await expect(bar.getByRole('button', { name: 'Sessions', exact: true })).toBeFocused()
    } finally { fixture.assertHealthy() }
  })

  test('uses solid unblurred navigation when reduced transparency is requested', async ({ page, baseURL }) => {
    const fixture = await openV2Shell(page, baseURL!)
    try {
      const nav = page.getByRole('navigation', { name: 'Phone navigation' })
      await expect(nav).not.toHaveCSS('backdrop-filter', 'none')
      const client = await page.context().newCDPSession(page)
      await client.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-transparency', value: 'reduce' }] })
      expect(await page.evaluate(() => matchMedia('(prefers-reduced-transparency: reduce)').matches)).toBe(true)
      for (const control of [nav, page.locator('.v2-phone-nav').getByRole('button', { name: 'New session', exact: true })]) {
        await expect(control).toHaveCSS('backdrop-filter', 'none')
        await expect(control).toHaveCSS('background-color', 'rgb(40, 50, 62)')
      }
    } finally { fixture.assertHealthy() }
  })

  for (const appearance of ['graphite', 'light'] as const) {
    test(`keeps navigation and focus readable across accents in ${appearance}`, async ({ page, baseURL }) => {
      const fixture = await openV2Shell(page, baseURL!, { appearance, oracleWorking: true })
      try {
        const shell = page.locator('.app-shell')
        const bar = page.locator('.v2-phone-nav')
        const sessions = bar.getByRole('button', { name: 'Sessions', exact: true })
        const oracle = bar.getByRole('button', { name: 'Oracle, working', exact: true })
        const settings = bar.getByRole('button', { name: 'Settings', exact: true })
        const plus = bar.getByRole('button', { name: 'New session', exact: true })
        await expect(sessions).toHaveAttribute('aria-current', 'page')
        await expect(sessions).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
        await expect(sessions).toHaveAccessibleDescription('2 sessions need you')
        const badge = sessions.getByText('2', { exact: true })
        await expect(badge).toBeVisible()
        const bounds = (await badge.boundingBox())!
        expect(bounds.height).toBe(17)
        expect(bounds.width).toBeGreaterThanOrEqual(17)
        expect(await badge.evaluate(paintedContrast), `${appearance}: needs-you badge`).toBeGreaterThanOrEqual(4.5)
        await expect(plus.locator('svg')).toHaveAttribute('width', '26')
        await expect(settings.locator('svg')).toHaveClass(/lucide-sliders-vertical/)
        await expect(oracle).toBeEnabled()
        await expect(oracle.locator('svg')).toHaveCount(1)
        const mark = oracle.locator('svg')
        await expect(mark).not.toHaveAttribute('data-avatar')
        await expect(mark).toHaveCSS('width', '22px')
        await expect(mark).toHaveCSS('height', '22px')
        const working = oracle.locator('.v2-state-dot--work')
        await expect(working).toBeVisible()
        await page.keyboard.press('Tab')
        await plus.focus()
        await expect(plus).toHaveCSS('outline-style', 'solid')
        await shell.evaluate((element) => {
          const probe = document.createElement('span')
          probe.id = 'fixture-phone-nav-focus'
          probe.style.backgroundColor = 'var(--panel-raised)'
          element.append(probe)
        })
        for (const accent of accentSettings) {
          await shell.evaluate((element, value) => element.setAttribute('data-accent-theme', value), accent)
          const colors = await Promise.all([sessions, settings].map((control) =>
            control.evaluate((element) => getComputedStyle(element).color)))
          const focusProbe = page.locator('#fixture-phone-nav-focus')
          await focusProbe.evaluate((probe, [current, inactive]) => {
            probe.style.color = current
            probe.style.backgroundColor = inactive
          }, colors)
          expect(await focusProbe.evaluate(paintedContrast), `${accent}: current and inactive tab lightness`).toBeGreaterThanOrEqual(1.45)
          await focusProbe.evaluate((probe) => { probe.style.backgroundColor = 'var(--panel-raised)' })
          for (const surface of ['--bg', '--navigation', '--panel-soft', '--panel-raised']) {
            await shell.evaluate((element, token) => { element.style.backgroundColor = `var(${token})` }, surface)
            const labels = await Promise.all([sessions, oracle, settings].map((control) => control.evaluate(paintedContrast)))
            expect(Math.min(...labels), `${accent}, ${surface}: labels`).toBeGreaterThanOrEqual(4.5)
            expect(await plus.evaluate(paintedContrast), `${accent}, ${surface}: plus icon`).toBeGreaterThanOrEqual(3)
            expect(await mark.evaluate(paintedContrast), `${accent}, ${surface}: Orbit glyph`).toBeGreaterThanOrEqual(3)
            expect(await working.evaluate(paintedContrast, 'fill-and-border' as const),
              `${accent}, ${surface}: working dot`).toBeGreaterThanOrEqual(3)
          }
          const ring = await plus.evaluate((element) => getComputedStyle(element).outlineColor)
          await page.locator('#fixture-phone-nav-focus').evaluate((probe, color) => { probe.style.color = color }, ring)
          expect(await page.locator('#fixture-phone-nav-focus').evaluate(paintedContrast), `${accent}: focus ring`).toBeGreaterThanOrEqual(3)
        }
      } finally { fixture.assertHealthy() }
    })
  }

  test('keeps swipe-open and the Oracle bubble when v2 is off', async ({ page, baseURL }) => {
    const fixture = await openV2Shell(page, baseURL!, { uiV2: false })
    try {
      await expect(page.locator('.oracle-bubble')).toBeVisible()
      await swipeOpenSessions(page)
      await expect(page.locator('.sidebar')).toHaveClass(/sidebar--open/)
      await expect(page.getByRole('navigation', { name: 'Phone navigation' })).toHaveCount(0)
    } finally { fixture.assertHealthy() }
  })
})

test.describe('speech-to-text models on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  test('fit 390 and 320 px with 40 px targets, and read the published figures as text', async ({ page, baseURL }) => {
    const fixture = await createUIScenes(baseURL).find((scene) => scene.name === 'settings-speech-models')!.setup(page)
    try {
      const speech = page.getByRole('dialog', { name: 'App settings', exact: true }).getByRole('region', { name: 'Speech to text', exact: true })
      const parakeet = speech.getByRole('listitem', { name: 'Parakeet Ultra', exact: true })
      for (const width of [390, 320]) {
        await page.setViewportSize({ width, height: 844 })
        await expect(async () => { await assertNoHorizontalOverflow(page) }).toPass({ timeout: 5000 })
        await settledLayout(page)
        for (const target of await speech.locator('button, summary').all()) {
          expect((await target.boundingBox())!.height).toBeGreaterThanOrEqual(40)
        }
        await expect(parakeet.getByRole('group', { name: 'Published benchmarks for Parakeet Ultra', exact: true }))
          .toContainText('Speed9,743× real time')
        await expect(speech.getByText('No published benchmark')).toHaveCount(0)
      }
      // The small links still answer a touch 19 px above or below their middle,
      // probed away from the pane's edges.
      for (const link of [
        parakeet.getByRole('link', { name: 'CC-BY-4.0', exact: true }),
        parakeet.getByRole('link', { name: 'Moondream model card', exact: true }),
      ]) {
        await link.evaluate((element) => element.scrollIntoView({ block: 'center' }))
        expect(await link.evaluate((element) => {
          const box = element.getBoundingClientRect()
          const middle = box.top + box.height / 2
          return [middle - 19, middle + 19].map((y) => element.contains(document.elementFromPoint(box.left + box.width / 2, y)))
        })).toEqual([true, true])
      }
      expect(fixture.requests.filter((request) => request.method !== 'GET' && request.path.startsWith('/api/transcription/'))).toEqual([])
    } finally { fixture.assertHealthy() }
  })
})

test.describe('speech-to-text model management', () => {
  test.use({ viewport: { width: 1440, height: 900 } })
  test('downloads a model, switches to it and back, and deletes it, with focus kept in place', async ({ page, baseURL }) => {
    const fixture = await createUIScenes(baseURL).find((scene) => scene.name === 'settings-speech-models')!.setup(page)
    try {
      const speech = page.getByRole('dialog', { name: 'App settings', exact: true }).getByRole('region', { name: 'Speech to text', exact: true })
      const zipformer = speech.getByRole('listitem', { name: 'Zipformer English', exact: true })
      const parakeet = speech.getByRole('listitem', { name: 'Parakeet Ultra', exact: true })
      const settled = { timeout: 10_000 }

      // By keyboard, focus stays on the card: the button pressed becomes Cancel, then Use for dictation.
      await zipformer.getByRole('button', { name: 'Download 128 MB, Zipformer English', exact: true }).focus()
      await page.keyboard.press('Enter')
      await expect(zipformer.getByRole('progressbar', { name: 'Downloading Zipformer English', exact: true })).toBeVisible()
      await expect(zipformer.getByRole('button', { name: 'Cancel downloading Zipformer English', exact: true })).toBeFocused()
      await expect(speech.getByRole('status').filter({ hasText: 'Downloaded Zipformer English on Studio' })).toBeAttached(settled)
      await expect(zipformer.getByText('Installed', { exact: true })).toBeVisible()
      await expect(zipformer.getByRole('button', { name: 'Use for dictation, Zipformer English', exact: true })).toBeFocused()

      await page.keyboard.press('Enter')
      await expect(speech.getByRole('status').filter({ hasText: 'Studio now transcribes with Zipformer English' })).toBeAttached(settled)
      await expect(zipformer.getByText('In use', { exact: true })).toBeVisible()
      // The model in use has nothing left to press, so its name keeps focus.
      await expect(zipformer.getByRole('heading', { name: 'Zipformer English', exact: true })).toBeFocused()

      await parakeet.getByRole('button', { name: 'Use for dictation, Parakeet Ultra', exact: true }).click()
      await expect(parakeet.getByText('In use', { exact: true })).toBeVisible(settled)

      await zipformer.getByRole('button', { name: 'Delete Zipformer English', exact: true }).click()
      const confirm = zipformer.getByRole('group', { name: 'Confirm deleting Zipformer English', exact: true })
      await expect(confirm.getByRole('button', { name: 'Keep', exact: true })).toBeFocused()
      await confirm.getByRole('button', { name: 'Delete', exact: true }).click()
      await expect(speech.getByRole('status').filter({ hasText: 'Deleted Zipformer English from Studio' })).toBeAttached()
      await expect(zipformer.getByText('Not installed', { exact: true })).toBeVisible()
      await expect(zipformer.getByRole('button', { name: 'Download 128 MB, Zipformer English', exact: true })).toBeFocused()
      expect(fixture.requests.filter((request) => request.method !== 'GET' && request.path.startsWith('/api/transcription/'))).toEqual([
        { method: 'POST', path: '/api/transcription/models/zipformer-en/download' },
        { method: 'POST', path: '/api/transcription/models/zipformer-en/use' },
        { method: 'POST', path: '/api/transcription/models/parakeet-ultra/use' },
        { method: 'DELETE', path: '/api/transcription/models/zipformer-en' },
      ])
    } finally { fixture.assertHealthy() }
  })
})

for (const viewport of uiViewports) {
  test.describe(`recently closed ${viewport.name}`, () => {
    test.use({ viewport: viewport.viewport, isMobile: viewport.isMobile, hasTouch: viewport.hasTouch })
    const wide = viewport.viewport.width > 960
    const title = 'Audit disk usage and propose cleanup'

    test(wide
      ? 'spreads each card across a wider dialog, with its buttons beside the title and its context in two columns'
      : 'keeps the full-width sheet, with the buttons in a row below the context', async ({ page, baseURL }) => {
      const fixture = await createUIScenes(baseURL).find((scene) => scene.name === 'recently-closed')!.setup(page)
      try {
        await assertNoHorizontalOverflow(page)
        const dialog = page.getByRole('dialog', { name: 'Recently closed', exact: true })
        const card = dialog.getByRole('article', { name: title })
        const more = card.getByRole('button', { name: /^Show (more|less)$/ })
        const measure = () => dialog.evaluate((element, title) => {
          const box = (target: Element | null | undefined) => {
            if (!target) throw new Error('Expected a laid-out element')
            const { left, right, top, bottom, width, height } = target.getBoundingClientRect()
            return { left, right, top, bottom, width, height }
          }
          const article = [...element.querySelectorAll('article')]
            .find((candidate) => candidate.querySelector('h3')?.textContent === title)!
          const button = (name: string) => [...article.querySelectorAll('button')]
            .find((candidate) => (candidate.getAttribute('aria-label') ?? candidate.textContent) === name)
          const [asked, replied] = article.querySelectorAll('.recently-closed-card__part')
          // What you asked and the last reply, each in lines of its text.
          const clamped = [asked!.querySelector('ul')!, replied!.querySelector('p')!].map((part) => ({
            lines: Math.round(part.clientHeight / Number.parseFloat(getComputedStyle(part.firstElementChild ?? part).lineHeight)),
            cut: part.scrollHeight > part.clientHeight + 1,
          }))
          return {
            dialog: box(element),
            intro: box(element.querySelector('.recently-closed-dialog__intro')),
            list: box(element.querySelector('.recently-closed-list')),
            header: box(article.querySelector('header')),
            summary: box(article.querySelector('.recently-closed-card__summary')),
            asked: box(asked),
            replied: box(replied),
            reopen: box(button(`Reopen ${title}`)),
            remove: box(button(`Delete ${title} permanently`)),
            toggle: box(button('Show more') ?? button('Show less')),
            clamped,
          }
        }, title)
        const layout = await measure()

        // The note on how long sessions are kept stands apart from the first card.
        expect(layout.list.top - layout.intro.bottom).toBeGreaterThanOrEqual(12)
        // Three lines of each until Show more, which a finger hits easily.
        for (const part of layout.clamped) expect(part.lines).toBeLessThanOrEqual(3)
        expect(layout.clamped.some((part) => part.cut)).toBe(true)
        expect(layout.toggle.height).toBeGreaterThanOrEqual(40)
        expect(layout.toggle.width).toBeGreaterThanOrEqual(40)
        for (const action of [layout.reopen, layout.remove]) expect(action.height).toBeGreaterThanOrEqual(40)
        expect(layout.reopen.right).toBeLessThanOrEqual(layout.remove.left)
        if (wide) {
          expect(layout.dialog.width).toBe(900)
          // Reopen and Delete permanently sit in the header, right of the title, where and when.
          for (const action of [layout.reopen, layout.remove]) {
            expect(action.top).toBeGreaterThanOrEqual(layout.header.top - 0.5)
            expect(action.bottom).toBeLessThanOrEqual(layout.header.bottom + 0.5)
            expect(action.left).toBeGreaterThanOrEqual(layout.summary.right)
            expect(action.bottom).toBeLessThanOrEqual(layout.asked.top)
          }
          // You asked beside Last reply.
          expect(layout.replied.top).toBeCloseTo(layout.asked.top, 0)
          expect(layout.replied.left).toBeGreaterThanOrEqual(layout.asked.right + 16)
        } else {
          expect(layout.dialog.width).toBe(viewport.viewport.width)
          expect(layout.replied.top).toBeGreaterThanOrEqual(layout.asked.bottom)
          // The button row shares the card's width, below Show more.
          expect(layout.reopen.top).toBeCloseTo(layout.remove.top, 0)
          expect(layout.reopen.top).toBeGreaterThanOrEqual(layout.toggle.bottom)
          expect(layout.remove.right - layout.reopen.left).toBeGreaterThanOrEqual(layout.header.width - 1)
        }

        await more.click()
        await expect(more).toHaveAttribute('aria-expanded', 'true')
        await expect(more).toHaveText('Show less')
        const open = await measure()
        expect(open.clamped.map((part) => part.cut)).toEqual([false, false])
        expect(Math.max(...open.clamped.map((part) => part.lines))).toBeGreaterThan(3)
        await more.click()
        await expect(more).toHaveAttribute('aria-expanded', 'false')
        expect((await measure()).clamped).toEqual(layout.clamped)
      } finally {
        fixture.assertHealthy()
      }
    })
  })
}

const sessionPath = `/api/computers/fixture-studio/sessions/${SELECTED_SESSION_ID}`
const message = (page: Page) => page.getByRole('textbox', { name: 'Message', exact: true })

for (const viewport of uiViewports.filter((entry) => entry.name === 'desktop' || entry.name === 'phone')) {
  test.describe(`background tasks ${viewport.name}`, () => {
    test.use({ viewport: viewport.viewport, isMobile: viewport.isMobile, hasTouch: viewport.hasTouch })
    const sceneSetup = (baseURL: string | undefined, name: UISceneName) =>
      createUIScenes(baseURL).find((scene) => scene.name === name)!.setup
    const statusName = '8 background tasks running, 2 subagents'

    test('condenses background work into one status item that keeps the line its height', async ({ page, baseURL }) => {
      const fixture = await sceneSetup(baseURL, 'background-tasks')(page)
      try {
        const line = page.getByTestId('web-statusline')
        const status = line.getByRole('button', { name: statusName, exact: true })
        await expect(status).toHaveText('8 tasks · 2 subagents')
        await expect(status).toHaveAttribute('title', 'View background tasks')
        await expect(line.getByRole('button')).toHaveCount(1)
        const fit = await line.evaluate((element) => {
          const pill = element.querySelector<HTMLElement>('.web-statusline__tasks')!
          const plain = element.querySelector<HTMLElement>('.web-statusline__provider')!
          const box = pill.getBoundingClientRect()
          const style = getComputedStyle(pill)
          const lineBox = element.getBoundingClientRect()
          const above = document.elementFromPoint(box.left + box.width / 2, box.top - 1)
          return {
            rowHeight: box.height + Number.parseFloat(style.marginTop) + Number.parseFloat(style.marginBottom),
            plainHeight: plain.getBoundingClientRect().height,
            inside: box.top >= lineBox.top && box.bottom <= lineBox.bottom,
            scrolls: element.scrollHeight > element.clientHeight,
            reachesAbove: above === pill,
          }
        })
        // The pill takes no more of its row than plain text does, stays inside
        // the line without making it scroll, and still answers a touch just
        // above its outline.
        expect(fit.rowHeight).toBeLessThanOrEqual(fit.plainHeight + 0.5)
        expect(fit.inside).toBe(true)
        expect(fit.scrolls).toBe(false)
        expect(fit.reachesAbove).toBe(true)
        await assertNoHorizontalOverflow(page)
      } finally { fixture.assertHealthy() }
    })

    test('lists compact rows, subagents first, under the same words, with one note when nothing can be stopped', async ({ page, baseURL }) => {
      const fixture = await sceneSetup(baseURL, 'background-tasks-sheet')(page)
      try {
        const sheet = page.getByRole('dialog', { name: /^Background tasks · / })
        await expect(sheet.getByRole('status')).toHaveText(statusName)
        const rows = sheet.getByRole('button', { expanded: false })
        await expect(rows).toHaveCount(10)
        await expect(rows.nth(0)).toHaveAccessibleName('Running subagent: Review the recovery paths')
        await expect(rows.nth(1)).toHaveAccessibleName('Running subagent: Check the guide links')
        await expect(rows.nth(8)).toHaveAccessibleName('Completed shell: pnpm build')
        await expect(sheet.getByRole('note')).toHaveCount(1)
        await expect(sheet.getByRole('button', { name: /^Ask to stop: / })).toHaveCount(8)
        await expect(sheet.getByRole('button', { name: /^Stop task: / })).toHaveCount(0)
        // Asking stays text and icon until pointed at, so eight of them do not
        // read as a wall of buttons.
        const ask = sheet.getByRole('button', { name: 'Ask to stop: pnpm dev --host 127.0.0.1', exact: true })
        await expect(ask).toHaveCSS('border-top-color', 'rgba(0, 0, 0, 0)')
        if (viewport.name === 'desktop') {
          await ask.hover()
          await expect(ask).not.toHaveCSS('border-top-color', 'rgba(0, 0, 0, 0)')
        }
        if (viewport.name === 'phone') {
          const targets = [...await rows.all(), ...await sheet.getByRole('button', { name: /^Ask to stop: / }).all()]
          for (const target of targets) {
            expect((await target.boundingBox())!.height).toBeGreaterThanOrEqual(40)
          }
        }
        await assertNoHorizontalOverflow(page)
      } finally { fixture.assertHealthy() }
    })

    test('opens a row in place by keyboard and returns to the status item on Escape', async ({ page, baseURL }) => {
      const fixture = await sceneSetup(baseURL, 'background-tasks-expanded')(page)
      try {
        const sheet = page.getByRole('dialog', { name: /^Background tasks · / })
        const row = sheet.getByRole('button', { name: 'Running subagent: Review the recovery paths', exact: true })
        await expect(row).toHaveAttribute('aria-expanded', 'true')
        const stop = sheet.getByRole('button', { name: 'Stop task: Review the recovery paths', exact: true })
        await expect(stop).toBeVisible()
        await expect(stop).not.toHaveCSS('border-top-color', 'rgba(0, 0, 0, 0)')
        await expect(sheet.getByRole('button', { name: 'Ask to stop: tail -f logs/sync.log', exact: true })).toBeVisible()
        const activity = sheet.getByRole('list', { name: 'Recent activity' })
        await expect(activity.getByRole('listitem')).toHaveCount(5)
        await sheet.getByRole('button', { name: 'Show all (7)', exact: true }).click()
        await expect(activity.getByRole('listitem')).toHaveCount(7)
        await row.focus()
        await page.keyboard.press('Enter')
        await expect(row).toHaveAttribute('aria-expanded', 'false')
        await expect(activity).toHaveCount(0)
        await page.keyboard.press('Space')
        await expect(row).toHaveAttribute('aria-expanded', 'true')
        await page.keyboard.press('Escape')
        await expect(sheet).toBeHidden()
        await expect(page.getByRole('button', { name: statusName, exact: true })).toBeFocused()
      } finally { fixture.assertHealthy() }
    })

    test('asks the agent to stop a task through the draft without sending it', async ({ page, baseURL }) => {
      const fixture = await sceneSetup(baseURL, 'background-tasks')(page)
      try {
        await message(page).fill('Check the backups first.')
        await page.getByRole('button', { name: statusName, exact: true }).click()
        const sheet = page.getByRole('dialog', { name: /^Background tasks · / })
        await sheet.getByRole('button', { name: 'Ask to stop: pnpm dev --host 127.0.0.1', exact: true }).click()
        await expect(sheet).toBeHidden()
        await expect(message(page)).toHaveValue(
          'Check the backups first.\n\nStop the background task `shell-1` (pnpm dev --host 127.0.0.1) and tell me when it has stopped.',
        )
        await expect(message(page)).toBeFocused()
        expect(fixture.requests.filter((request) => request.method === 'POST' &&
          (request.path.endsWith('/messages') || request.path.endsWith('/cancel')))).toEqual([])
      } finally { fixture.assertHealthy() }
    })
  })
}

/** The selected session with a synthetic bash call and MCP call its computer logged. */
async function openToolCallFixture(page: Page, baseURL: string) {
  const state = createWorkspaceFixtureState()
  const session = state.sessions.find((entry) => entry.id === SELECTED_SESSION_ID)!
  session.messages.splice(1, 0, ...structuredClone(fixtureActivityMessages))
  const fixture = await setupWorkspaceFixture(page, {
    baseUrl: baseURL, state, knowledgeMode: 'hidden', activityDetails: fixtureActivityDetails,
  })
  await page.goto(fixture.url)
  await expect(message(page)).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  return fixture
}

const toolRun = (page: Page) => page.getByRole('button', { name: FIXTURE_ACTIVITY_RUN })
const bashRow = (page: Page) => page.getByRole('button', { name: /^Completed: Bash · Check the field guide links/ })
const searchRow = (page: Page) => page.getByRole('button', { name: /^Completed: MCP · GitHub · Search Code/ })
const panelOf = async (page: Page, row: ReturnType<Page['getByRole']>) =>
  page.locator(`[id="${await row.getAttribute('aria-controls')}"]`)

for (const viewport of uiViewports) {
  test.describe(`tool call details ${viewport.name}`, () => {
    test.use({ viewport: viewport.viewport, isMobile: viewport.isMobile, hasTouch: viewport.hasTouch })
    test('opens a bash row and an MCP row onto their complete calls', async ({ page, baseURL }) => {
      const fixture = await openToolCallFixture(page, baseURL!)
      try {
        const run = toolRun(page)
        const bash = bashRow(page)
        const search = searchRow(page)
        const open = (row: typeof bash) => viewport.hasTouch ? row.tap() : row.click()
        // The five calls fold into one line, a full touch target, folded at first.
        await expect(run).toHaveAttribute('aria-expanded', 'false')
        await expect(bash).toHaveCount(0)
        const runHeight = (await run.boundingBox())!.height
        expect(runHeight).toBeGreaterThanOrEqual(viewport.hasTouch ? 40 : 20)
        expect(runHeight).toBeLessThanOrEqual(viewport.hasTouch ? 41 : 24)
        await open(run)
        await expect(run).toHaveAttribute('aria-expanded', 'true')
        // Compact on touch too: the whole full-width row is the target.
        const rowHeights = await page.locator('.activity-message--toggle:not(.activity-message--fold)')
          .evaluateAll((rows) => rows.map((row) => row.getBoundingClientRect().height))
        expect(rowHeights).toHaveLength(fixtureActivityMessages.length)
        for (const height of rowHeights) {
          expect(height).toBeGreaterThanOrEqual(viewport.hasTouch ? 28 : 20)
          expect(height).toBeLessThanOrEqual(viewport.hasTouch ? 29 : 24)
        }
        for (const row of [bash, search]) await expect(row).toHaveAttribute('aria-expanded', 'false')

        await open(bash)
        await expect(bash).toHaveAttribute('aria-expanded', 'true')
        const bashPanel = await panelOf(page, bash)
        await expect(bashPanel).toContainText('pnpm run check-links docs/field-guide.md --format table')
        await expect(bashPanel).toContainText('Checked 18 links: 17 ok, 1 redirected')
        await expect(bashPanel).toContainText('reading-patterns-for-long-documents')
        const copyOutput = bashPanel.getByRole('button', { name: 'Copy output' })
        await expect(copyOutput).toBeVisible()
        if (viewport.hasTouch) {
          const copyBox = (await copyOutput.boundingBox())!
          expect(Math.min(copyBox.width, copyBox.height)).toBeGreaterThanOrEqual(44)
        }

        await open(search)
        const searchPanel = await panelOf(page, search)
        await expect(searchPanel).toContainText('github-mcp-server › search_code')
        await expect(searchPanel).toContainText('"perPage": 5')
        await expect(searchPanel).toContainText('3 results for "recovery checklist"')
        expect(fixture.requests.filter((request) => request.path.includes('/activities/'))).toEqual([
          { method: 'GET', path: `${sessionPath}/activities/fixture-call-links` },
          { method: 'GET', path: `${sessionPath}/activities/fixture-call-search` },
        ])
        await assertNoHorizontalOverflow(page)

        await open(bash)
        await expect(bash).toHaveAttribute('aria-expanded', 'false')
        await expect(bashPanel).toHaveCount(0)
        await page.mouse.move(0, 0)
        // Scroll to latest and Oracle float over the timeline's corner; the lock is the row.
        await page.addStyleTag({ content: '.timeline-dock { visibility: hidden; }' })
        await expect(search.locator('xpath=ancestor::article[1]'))
          .toHaveScreenshot(`tool-call-details-${viewport.name}.png`, lockedScreenshot)
      } finally {
        fixture.assertHealthy()
      }
    })
  })
}

test.describe('tool call details from the keyboard', () => {
  test.use({ viewport: uiViewports[0].viewport, isMobile: false, hasTouch: false })
  test('opens and closes a tool row with Enter and Space behind a visible focus ring', async ({ page, baseURL }) => {
    const fixture = await openToolCallFixture(page, baseURL!)
    try {
      // The run the call is folded into opens from the keyboard too.
      const run = toolRun(page)
      await run.focus()
      await page.keyboard.press('Enter')
      await expect(run).toHaveAttribute('aria-expanded', 'true')
      await expect(run).toHaveCSS('outline-style', 'solid')
      const bash = bashRow(page)
      await bash.focus()
      await page.keyboard.press('Enter')
      await expect(bash).toHaveAttribute('aria-expanded', 'true')
      await expect(bash).toHaveCSS('outline-style', 'solid')
      await expect(await panelOf(page, bash)).toContainText('Checked 18 links: 17 ok, 1 redirected')
      await page.keyboard.press('Space')
      await expect(bash).toHaveAttribute('aria-expanded', 'false')
      await page.keyboard.press('Space')
      await expect(bash).toHaveAttribute('aria-expanded', 'true')
      await page.keyboard.press('Tab')
      await expect(page.getByRole('button', { name: 'Copy command' })).toBeFocused()
      expect(fixture.requests.filter((request) => request.path.includes('/activities/'))).toHaveLength(1)
    } finally {
      fixture.assertHealthy()
    }
  })
})

/** A fake microphone, already allowed, whose recording the fixture transcribes as "Transcribed fixture note". */
async function mockMicrophone(page: Page) {
  await page.context().grantPermissions(['microphone'])
  await page.addInitScript(() => {
    const microphone = { calls: [] as MediaStreamConstraints[], stopped: 0 }
    Object.assign(window, { fixtureMicrophone: microphone })
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia: async (constraints: MediaStreamConstraints) => {
        microphone.calls.push(constraints)
        return { getTracks: () => [{ stop: () => { microphone.stopped++ } }] }
      } },
    })
    class Recorder extends EventTarget {
      static isTypeSupported() { return true }
      state = 'inactive'
      mimeType = 'audio/webm'
      start() { this.state = 'recording' }
      stop() {
        this.state = 'inactive'
        this.dispatchEvent(new BlobEvent('dataavailable', { data: new Blob(['fixture audio'], { type: this.mimeType }) }))
        this.dispatchEvent(new Event('stop'))
      }
    }
    Object.defineProperty(window, 'MediaRecorder', { configurable: true, value: Recorder })
  })
}

test('settings categories preserve display name, scheduler defaults and the Host monitor destination', async ({ page, baseURL }) => {
  const fixture = await createUIScenes(baseURL).find((scene) => scene.name === 'settings-navigation')!.setup(page)
  try {
    const dialog = page.getByRole('dialog', { name: 'App settings', exact: true })
    await dialog.getByRole('button', { name: /^Scheduler Hub/ }).click()
    await dialog.getByRole('checkbox', { name: 'Allow Oracle to propose allow-all schedules' }).check()
    await expect.poll(() => fixture.state.settings.values.schedulerAllowAllForOracle).toBe(true)
    await dialog.getByRole('button', { name: /^App This device/ }).click()
    await dialog.getByRole('textbox', { name: 'Display name', exact: true }).fill('Jamie Rivera')
    await dialog.getByRole('button', { name: 'Save display name', exact: true }).click()
    await expect.poll(() => fixture.state.settings.values.displayName).toBe('Jamie Rivera')
    await dialog.getByRole('button', { name: /^Remote machines/ }).click()
    await dialog.getByRole('button', { name: 'Open Host monitor', exact: true }).click()
    await expect(dialog).toBeHidden()
    await expect(page.getByRole('dialog', { name: 'Host monitor', exact: true })).toBeVisible()
  } finally { fixture.assertHealthy() }
})

test('skill changes require confirmation and target the selected computer only', async ({ page, baseURL }) => {
  const fixture = await createUIScenes(baseURL).find((scene) => scene.name === 'settings-skill-confirmation')!.setup(page)
  try {
    const dialog = page.getByRole('dialog', { name: 'App settings', exact: true })
    await expect(dialog.getByRole('button', { name: 'Confirm change', exact: true })).toBeFocused()
    expect(fixture.requests.filter((entry) => entry.method === 'PATCH' && entry.path.endsWith('/skills'))).toEqual([])
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click()
    await expect(dialog.getByRole('button', { name: 'Disable review-notes', exact: true })).toBeFocused()
    await dialog.getByRole('button', { name: 'Disable review-notes', exact: true }).click()
    const write = page.waitForRequest((request) => request.method() === 'PATCH' && new URL(request.url()).pathname === '/api/computers/fixture-build/skills')
    await dialog.getByRole('button', { name: 'Confirm change', exact: true }).click()
    expect((await write).postDataJSON()).toEqual({ name: 'review-notes', enabled: false, confirmed: true, revision: 'a'.repeat(64) })
    await expect(dialog.getByRole('button', { name: 'Enable review-notes', exact: true })).toBeFocused()
    await dialog.getByRole('combobox', { name: 'Skills computer' }).selectOption('fixture-studio')
    await expect(dialog.getByRole('button', { name: 'Disable review-notes', exact: true })).toBeVisible()
    await dialog.getByRole('combobox', { name: 'Skills computer' }).selectOption('fixture-travel')
    await expect(dialog.getByRole('status')).toContainText('offline')
  } finally { fixture.assertHealthy() }
})

test('phone All settings restores category focus and supports keyboard re-entry', async ({ page, baseURL }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const fixture = await createUIScenes(baseURL).find((scene) => scene.name === 'settings-navigation')!.setup(page)
  try {
    const dialog = page.getByRole('dialog', { name: 'App settings', exact: true })
    await dialog.getByRole('button', { name: 'All settings', exact: true }).click()
    const models = dialog.getByRole('button', { name: /^Models/ })
    await expect(models).toBeFocused()
    await models.press('Enter')
    await expect(dialog.getByRole('heading', { name: 'Models', exact: true })).toBeFocused()
    await assertNoHorizontalOverflow(page)
  } finally { fixture.assertHealthy() }
})

test('settings searches fields, navigates by keyboard, deep-links computers and closes with Escape', async ({ page, baseURL }) => {
  const fixture = await createUIScenes(baseURL).find((scene) => scene.name === 'settings-navigation')!.setup(page)
  try {
    const dialog = page.getByRole('dialog', { name: 'App settings', exact: true })
    await dialog.getByRole('searchbox', { name: 'Search settings' }).fill('Accent')
    await dialog.getByRole('button', { name: /^Interface/ }).click()
    await expect(dialog.getByRole('radiogroup', { name: 'Accent color' })).toBeVisible()
    await expect(dialog.getByRole('heading', { name: 'Keyboard shortcuts', exact: true })).toBeHidden()
    await dialog.getByRole('searchbox', { name: 'Search settings' }).fill('Desktop rail')
    await dialog.getByRole('button', { name: /^Interface/ }).click()
    await expect(dialog.getByRole('checkbox', { name: 'Desktop rail', exact: true })).toBeVisible()
    await expect(dialog.getByRole('radiogroup', { name: 'Accent color' })).toBeHidden()
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await page.getByRole('button', { name: 'Manage computers', exact: true }).click()
    await expect(dialog.getByRole('button', { name: 'Check connection', exact: true })).toBeVisible()
    const remote = dialog.getByRole('button', { name: /^Remote machines/ })
    await remote.focus()
    await remote.press('ArrowDown')
    await expect(dialog.getByRole('button', { name: /^Oracle/ })).toBeFocused()
  } finally { fixture.assertHealthy() }
})

test('Health search leads directly to the App card', async ({ page, baseURL }) => {
  const fixture = await createUIScenes(baseURL).find((scene) => scene.name === 'settings-health-search')!.setup(page)
  try {
    const dialog = page.getByRole('dialog', { name: 'App settings', exact: true })
    await expect(dialog.getByRole('region', { name: 'Health', exact: true })).toBeVisible()
  } finally { fixture.assertHealthy() }
})

test('invalid skills explain why they cannot change CLI configuration', async ({ page, baseURL }) => {
  const fixture = await createUIScenes(baseURL).find((scene) => scene.name === 'settings-invalid-skill')!.setup(page)
  try {
    await expect(page.getByRole('button', { name: 'Enable invalid-checklist', exact: true })).toBeDisabled()
    expect(fixture.requests.filter((request) => request.method === 'PATCH' && request.path.endsWith('/skills'))).toEqual([])
  } finally { fixture.assertHealthy() }
})

for (const width of [320, 360, 390]) {
  test.describe(`sent history keyboard ${width}px`, () => {
    test.use({ viewport: { width, height: 844 }, isMobile: true, hasTouch: true })
    test('keeps the sheet and its actions within the shell visual viewport', async ({ page, baseURL }) => {
      const fixture = await createUIScenes(baseURL).find((scene) => scene.name === 'composer-sent-messages')!.setup(page)
      try {
        const dialog = page.getByRole('dialog', { name: 'Sent messages', exact: true })
        await dialog.getByRole('combobox', { name: 'Search sent messages' }).focus()
        await page.evaluate(() => {
          const viewport = new EventTarget()
          Object.defineProperties(viewport, { height: { value: 400 }, offsetTop: { value: 36 } })
          Object.defineProperty(window, 'visualViewport', { configurable: true, value: viewport })
          window.dispatchEvent(new Event('resize'))
        })
        await expect(page.locator('.app-shell')).toHaveCSS('--visual-viewport-height', '400px')
        await expect(dialog).toHaveCSS('--visual-viewport-height', '400px')
        const rect = (await dialog.boundingBox())!
        expect(rect.y).toBeGreaterThanOrEqual(36)
        expect(rect.y + rect.height).toBeLessThanOrEqual(436)
        expect(await dialog.evaluate((element) => Boolean(element.closest('.composer-area')))).toBe(false)
        for (const name of ['Close', 'Cancel', 'Use message']) {
          const action = (await dialog.getByRole('button', { name, exact: true }).boundingBox())!
          expect(action.y).toBeGreaterThanOrEqual(36)
          expect(action.y + action.height).toBeLessThanOrEqual(436)
        }
        await assertNoHorizontalOverflow(page)
      } finally {
        fixture.assertHealthy()
      }
    })
  })
}

for (const width of [320, 360, 600, 601, 820, 960, 961, 1440]) {
  test.describe(`sent history layout ${width}px`, () => {
    test.use({ viewport: { width, height: 900 }, isMobile: width <= 600, hasTouch: width <= 960 })
    test('uses a coherent sheet or popover without opening the touch keyboard', async ({ page, baseURL }) => {
      const fixture = await createUIScenes(baseURL).find((scene) => scene.name === 'composer-sent-messages')!.setup(page)
      try {
        const dialog = page.getByRole('dialog', { name: 'Sent messages', exact: true })
        const rect = (await dialog.boundingBox())!
        const search = dialog.getByRole('combobox', { name: 'Search sent messages' })
        if (width <= 960) {
          expect(rect.x).toBe(0)
          expect(rect.width).toBe(width)
          expect(rect.y + rect.height).toBeCloseTo(900, 0)
          await expect(search).not.toBeFocused()
          await expect(dialog).toBeFocused()
        } else {
          expect(rect.width).toBeLessThanOrEqual(560)
          expect(rect.y + rect.height).toBeLessThan(800)
          await expect(search).toBeFocused()
        }
        await assertNoHorizontalOverflow(page)
      } finally {
        fixture.assertHealthy()
      }
    })
  })
}

for (const viewport of uiViewports) {
  test.describe(`runtime in the buttons row ${viewport.name}`, () => {
    test.use({ viewport: viewport.viewport, isMobile: viewport.isMobile, hasTouch: viewport.hasTouch })
    test('sits between the microphone and Queue/Send instead of a line below the composer', async ({ page, baseURL }) => {
      const fixture = await createUIScenes(baseURL).find((scene) => scene.name === 'composer-status-busy')!.setup(page)
      try {
        const summary = page.getByTestId('composer-runtime')
        await expect(page.getByRole('button', { name: 'Send message', exact: true })).toBeInViewport({ ratio: 1 })
        const busy = await runtimeInRow(page)
        expectRuntimeInRow(busy)
        expect(busy.name.full, 'a long model name truncates').toBeGreaterThan(busy.name.visible)
        // The idle-only hint shows where it fits; the title and description always carry it.
        await expect(summary).toHaveAccessibleDescription(/applies when idle/)
        await expect(summary).toHaveAttribute('title', /applies when idle/)
        if (viewport.name === 'desktop') expect(busy.shown).toEqual({ effort: true, context: true, mode: true, hint: true })
        await assertNoHorizontalOverflow(page)

        const session = fixture.state.sessions.find((entry) => entry.id === SELECTED_SESSION_ID)!
        session.status = 'idle'
        session.revision = (session.revision ?? 0) + 1
        fixture.emit({ type: 'session.upserted', session })
        await expect(page.getByRole('button', { name: 'Stop response', exact: true })).toBeHidden()
        const idle = await runtimeInRow(page)
        expectRuntimeInRow(idle)
        expect(idle.runtime.width, 'takes the room Queue and Stop leave').toBeGreaterThan(busy.runtime.width)
        expect(idle.shown.mode, 'mode beside the name while idle').toBe(true)
        await expect(page.getByRole('button', { name: 'Send message', exact: true })).toBeInViewport({ ratio: 1 })
        await assertNoHorizontalOverflow(page)
      } finally {
        fixture.assertHealthy()
      }
    })
  })
}

for (const viewport of uiViewports) {
  test.describe(`runtime names ${viewport.name}`, () => {
    test.use({ viewport: viewport.viewport, isMobile: viewport.isMobile, hasTouch: viewport.hasTouch })
    for (const [name, full, short, mode] of [
      ['composer-family-claude', 'claude-opus-5.5', 'Opus 5.5', 'autopilot'],
      ['composer-family-openai', 'gpt-6.2-sol', '6.2 Sol', 'interactive'],
    ] as const) {
      test(`keeps ${short} and ${mode} legible and exposes the full state`, async ({ page, baseURL }) => {
        const fixture = await createUIScenes(baseURL).find((scene) => scene.name === name)!.setup(page)
        try {
          const summary = page.getByRole('button', { name: 'Configure model, effort, and context' })
          const narrow = viewport.name === 'phone'
          await expect(summary.getByText(short, { exact: true })).toBeVisible({ visible: narrow })
          await expect(summary.getByText(full, { exact: true })).toBeVisible({ visible: !narrow })
          await expect(summary.locator('.composer-runtime__mode-icon')).toBeVisible({ visible: narrow })
          await expect(summary.getByText(mode, { exact: true })).toBeVisible({ visible: !narrow })
          await expect(summary).toHaveAccessibleDescription(
            `Open session setup. Model: ${full}. Effort: medium. Context: 128k. Mode: ${mode}.`,
          )
          const layout = await runtimeInRow(page)
          expectRuntimeInRow(layout)
          expect(layout.shown.mode, 'mode beside the model').toBe(true)
          if (narrow) expect(layout.name.full, 'short model name fits').toBeLessThanOrEqual(layout.name.visible)
          await assertNoHorizontalOverflow(page)
        } finally {
          fixture.assertHealthy()
        }
      })
    }
  })
}

// From 361 to 530 px a running turn keeps Queue as its own button and Send
// opens Steer or Queue itself; at 360 px and below Queue folds into that menu,
// and from 531 px the arrow returns beside Send.
for (const { width, queue, arrow } of [
  { width: 376, queue: 'menu', arrow: true }, { width: 377, queue: 'button', arrow: false },
  { width: 390, queue: 'button', arrow: false }, { width: 546, queue: 'button', arrow: false },
  { width: 547, queue: 'button', arrow: true },
] as const) {
  test.describe(`busy composer ${width}px`, () => {
    test.use({ viewport: { width, height: 844 }, isMobile: true, hasTouch: true })
    test(`queues from ${queue === 'button' ? 'its own button in one tap' : 'the Send menu'} and opens Steer or Queue from Send`, async ({ page, baseURL }) => {
      const fixture = await createUIScenes(baseURL).find((scene) => scene.name === 'composer-status-busy')!.setup(page)
      try {
        const send = page.getByRole('button', { name: 'Send message', exact: true })
        const queueButton = page.getByRole('button', { name: 'Queue message', exact: true })
        const options = page.getByRole('button', { name: 'Send options', exact: true })
        const menu = page.getByRole('menu', { name: 'Message delivery' })
        await message(page).fill('Check the release notes next.')
        expectRuntimeInRow(await runtimeInRow(page))
        if (arrow) await expect(options).toBeVisible()
        else await expect(options).toBeHidden()
        const queued = page.waitForRequest((request) => request.method() === 'POST' && new URL(request.url()).pathname === `${sessionPath}/messages`)
        if (queue === 'button') {
          await queueButton.click()
        } else {
          await expect(queueButton).toBeHidden()
          await options.click()
          await menu.getByRole('menuitem', { name: /Queue —/ }).click()
        }
        expect((await queued).postDataJSON()).toMatchObject({ content: 'Check the release notes next.', enqueue: true })
        await expect(page.getByRole('region', { name: 'Queued prompts' })).toContainText('Check the release notes next.')

        await message(page).fill('Steer toward the recovery checklist.')
        await expect(send).toHaveAttribute('aria-haspopup', 'menu')
        await expect(send).toHaveAttribute('aria-expanded', 'false')
        await send.focus()
        await page.keyboard.press('Enter')
        await expect(menu.getByRole('menuitem', { name: /Steer —/ })).toBeFocused()
        await expect(menu.getByRole('menuitem', { name: /Queue —/ })).toBeVisible()
        await expect(send).toHaveAttribute('aria-expanded', 'true')
        const rect = (await menu.boundingBox())!
        expect(rect.x).toBeGreaterThanOrEqual(0)
        expect(rect.x + rect.width).toBeLessThanOrEqual(width)
        await page.keyboard.press('Escape')
        await expect(menu).toBeHidden()
        await expect(send).toBeFocused()
        expect(fixture.requests.filter((request) => request.method === 'POST' && request.path === `${sessionPath}/messages`))
          .toHaveLength(1)
        await assertNoHorizontalOverflow(page)
      } finally {
        fixture.assertHealthy()
      }
    })
  })
}

for (const width of [320, 360]) {
  test.describe(`narrow composer ${width}px`, () => {
    test.use({ viewport: { width, height: 844 }, isMobile: true, hasTouch: true })
    test('keeps the model glyph and a truncated name in the row, with the idle-only hint in its description', async ({ page, baseURL }) => {
      const fixture = await createUIScenes(baseURL).find((scene) => scene.name === 'composer-status-busy')!.setup(page)
      try {
        const summary = page.getByTestId('composer-runtime')
        await expect(summary.locator('[data-model-family]')).toBeVisible()
        await expect(summary.getByText('applies when idle', { exact: true })).toBeHidden()
        await expect(summary).toHaveAccessibleDescription(/applies when idle/)
        await expect(summary).toHaveAttribute('title', /applies when idle/)
        const layout = await runtimeInRow(page)
        expectRuntimeInRow(layout)
        await assertNoHorizontalOverflow(page)
      } finally {
        fixture.assertHealthy()
      }
    })
    test('keeps every busy action at least 40px wide and inside the composer', async ({ page, baseURL }) => {
      const fixture = await createUIScenes(baseURL).find((scene) => scene.name === 'composer-status-busy')!.setup(page)
      try {
        await message(page).fill('Check the narrow phone layout.')
        const row = page.locator('.composer-actions--refresh')
        const bounds = await row.evaluate((element) => {
          const row = element.getBoundingClientRect()
          return [...element.querySelectorAll('button')].filter((button) => button.getClientRects().length > 0)
            .map((button) => {
              const rect = button.getBoundingClientRect()
              return { label: button.getAttribute('aria-label'), width: rect.width, height: rect.height,
                inside: rect.left >= row.left && rect.right <= row.right }
            })
        })
        for (const button of bounds) {
          expect(button.width, button.label ?? '').toBeGreaterThanOrEqual(40)
          expect(button.height, button.label ?? '').toBeGreaterThanOrEqual(40)
          expect(button.inside, button.label ?? '').toBe(true)
        }
        await expect(page.getByRole('button', { name: 'Stop response', exact: true })).toBeInViewport({ ratio: 1 })
        const queue = page.getByRole('button', { name: 'Queue message', exact: true })
        if (await queue.isVisible()) {
          await queue.click()
        } else {
          await page.getByRole('button', { name: 'Send options', exact: true }).click()
          const menu = page.getByRole('menu', { name: 'Message delivery' })
          const rect = (await menu.boundingBox())!
          expect(rect.x).toBeGreaterThanOrEqual(0)
          expect(rect.x + rect.width).toBeLessThanOrEqual(width)
          await menu.getByRole('menuitem', { name: /Queue —/ }).click()
        }
        await expect(page.getByRole('region', { name: 'Queued prompts' })).toContainText('Check the narrow phone layout.')
        await page.getByRole('button', { name: 'Stop response', exact: true }).click()
        await expect(page.getByRole('button', { name: 'Stop response', exact: true })).toBeHidden()
        await assertNoHorizontalOverflow(page)
      } finally {
        fixture.assertHealthy()
      }
    })
    test('distinguishes unavailable context from zero without hovering', async ({ page, baseURL }) => {
      const fixture = await createUIScenes(baseURL).find((scene) => scene.name === 'composer-button-row')!.setup(page)
      try {
        const session = fixture.state.sessions.find((entry) => entry.id === SELECTED_SESSION_ID)!
        session.runtime = { ...session.runtime, contextTokens: undefined }
        session.revision = (session.revision ?? 0) + 1
        fixture.emit({ type: 'session.upserted', session })
        await page.getByRole('button', { name: 'Session panel', exact: true }).click()
        const unavailable = page.getByRole('button', { name: 'Context: usage unavailable', exact: true })
        await expect(unavailable.getByText('?')).toBeVisible()
        session.runtime = { ...session.runtime, contextTokens: 0, contextTokenLimit: 100 }
        session.revision = (session.revision ?? 0) + 1
        fixture.emit({ type: 'session.upserted', session })
        const zero = page.getByRole('button', { name: 'Context: 0% used', exact: true })
        await expect(zero).toBeVisible()
        await expect(zero.getByText('?')).toHaveCount(0)
      } finally {
        fixture.assertHealthy()
      }
    })
    test('sends an expanded pasted slash command without offering to queue it', async ({ page, baseURL }) => {
      const fixture = await createUIScenes(baseURL).find((scene) => scene.name === 'composer-status-busy')!.setup(page)
      try {
        const content = ['/help', ...Array.from({ length: 21 }, () => 'Synthetic review detail')].join('\n')
        await message(page).evaluate((element, content) => {
          const clipboardData = new DataTransfer()
          clipboardData.setData('text/plain', content)
          element.dispatchEvent(new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true }))
        }, content)
        await expect(message(page)).toHaveValue('[Paste #1 - 22 lines]')
        await expect(page.getByRole('button', { name: 'Send options', exact: true })).toHaveCount(0)
        const sent = page.waitForRequest((request) => request.method() === 'POST' && new URL(request.url()).pathname === `${sessionPath}/commands`)
        await page.getByRole('button', { name: 'Send message', exact: true }).click()
        const payload = (await sent).postDataJSON()
        expect(payload.command).toBe(content)
        expect(payload.enqueue).not.toBe(true)
        expect(fixture.state.sessions.find((entry) => entry.id === SELECTED_SESSION_ID)!.queuedPrompts ?? []).toHaveLength(0)
        await expect(page.getByRole('menu', { name: 'Message delivery' })).toHaveCount(0)
        await assertNoHorizontalOverflow(page)
      } finally {
        fixture.assertHealthy()
      }
    })
    test('keeps the session panel and its last action inside a keyboard-sized visual viewport', async ({ page, baseURL }) => {
      const fixture = await createUIScenes(baseURL).find((scene) => scene.name === 'composer-status-busy')!.setup(page)
      try {
        await message(page).fill(Array.from({ length: 10 }, (_, index) => `Unsent line ${index}`).join('\n'))
        await message(page).focus()
        await page.evaluate(() => {
          const viewport = new EventTarget()
          Object.defineProperties(viewport, { height: { value: 400 }, offsetTop: { value: 0 } })
          Object.defineProperty(window, 'visualViewport', { configurable: true, value: viewport })
          window.dispatchEvent(new Event('resize'))
        })
        await expect(page.locator('.app-shell')).toHaveClass(/app-shell--keyboard-open/)
        await expect(page.locator('.app-shell')).toHaveCSS('--visual-viewport-height', '400px')
        await page.getByRole('button', { name: 'Session panel', exact: true }).click()
        const panel = page.getByRole('group', { name: 'Session panel', exact: true })
        const layout = await panel.evaluate((element) => {
          const rect = element.getBoundingClientRect()
          return {
            top: rect.top, bottom: rect.bottom, maxHeight: getComputedStyle(element).maxHeight,
            anchor: (element as HTMLElement).offsetParent?.className,
            keyboardOpen: Boolean(element.closest('.app-shell--keyboard-open')),
            inset: getComputedStyle(element).bottom,
          }
        })
        expect(layout.top, JSON.stringify(layout)).toBeGreaterThanOrEqual(0)
        expect(layout.bottom, JSON.stringify(layout)).toBeLessThanOrEqual(400)
        const lastAction = panel.getByRole('button').last()
        await lastAction.scrollIntoViewIfNeeded()
        await expect(lastAction).toBeInViewport({ ratio: 1 })
        await expect(lastAction).toBeEnabled()
        await assertNoHorizontalOverflow(page)
      } finally {
        fixture.assertHealthy()
      }
    })
  })
}

type ComposerPart = { left: number, right: number, top: number, bottom: number, width: number }

/** Where the refreshed runtime summary sits in the buttons row, and which of its parts show. */
async function runtimeInRow(page: Page) {
  return page.locator('.composer-actions--refresh').evaluate((row) => {
    const box = (element: Element | null) => {
      if (!element || element.getClientRects().length === 0) return undefined
      const { left, right, top, bottom, width, height } = element.getBoundingClientRect()
      return { left, right, top, bottom, width, height }
    }
    const runtime = row.querySelector(':scope > [data-testid="composer-runtime"]')!
    const runtimeBox = box(runtime)!
    const name = [...runtime.querySelectorAll<HTMLElement>('.composer-runtime__model')]
      .find((element) => element.getClientRects().length > 0)!
    const composer = row.closest('.composer')!
    const area = composer.closest('.composer-area')!
    const shown = (selector: string) => Boolean(box(runtime.querySelector(selector)))
    return {
      row: box(row)!,
      runtime: runtimeBox,
      glyph: box(runtime.querySelector('[data-model-family]')),
      mic: box(row.querySelector(':scope > [aria-label="Start microphone recording"]'))!,
      panel: box(row.querySelector(':scope > .composer-session-panel'))!,
      queue: box(row.querySelector(':scope > [aria-label="Queue message"]')),
      send: box(row.querySelector(':scope > [aria-label="Send message"]'))!,
      controlHeight: Math.max(...[...row.querySelectorAll(':scope > button, :scope > .composer-session-panel > button')]
        .filter((control) => control !== runtime).map((control) => box(control)?.height ?? 0)),
      shown: {
        effort: shown('.composer-runtime__detail--effort'), context: shown('.composer-runtime__detail--context'),
        mode: shown('.composer-runtime__detail--mode'), hint: shown('.composer-runtime__hint'),
      },
      clipped: [...runtime.querySelectorAll('.composer-runtime-model, .composer-runtime__detail, .composer-runtime__hint')]
        .map(box).some((part) => part && (part.left < runtimeBox.left || part.right > runtimeBox.right)),
      name: { visible: name.clientWidth, full: name.scrollWidth, textOverflow: getComputedStyle(name).textOverflow },
      belowComposer: area.getBoundingClientRect().bottom - composer.getBoundingClientRect().bottom -
        parseFloat(getComputedStyle(area).paddingBottom),
    }
  })
}

function expectRuntimeInRow(layout: Awaited<ReturnType<typeof runtimeInRow>>) {
  const { row, runtime, mic, panel, queue, send, shown, name } = layout
  expect(runtime.left, 'after the microphone and session panel').toBeGreaterThanOrEqual(Math.max(mic.right, panel.right))
  expect(runtime.right, 'before Queue and Send').toBeLessThanOrEqual((queue ?? send).left)
  expect(send.right, 'Send inside the row').toBeLessThanOrEqual(row.right)
  expect(runtime.top, 'runtime top inside the row').toBeGreaterThanOrEqual(row.top)
  expect(runtime.bottom, 'runtime bottom inside the row').toBeLessThanOrEqual(row.bottom)
  expect(runtime.height, 'as tall as the other controls').toBeGreaterThanOrEqual(layout.controlHeight)
  expect(runtime.width, 'runtime target width').toBeGreaterThanOrEqual(40)
  expect(layout.belowComposer, 'no line below the composer').toBeLessThanOrEqual(1)
  expect(layout.glyph, 'model glyph').toBeDefined()
  expect(name.visible, 'model name').toBeGreaterThan(0)
  expect(name.textOverflow, 'model name truncation').toBe('ellipsis')
  expect(layout.clipped, 'a detail cut short').toBe(false)
  // Whole details drop out: the hint first, then context, effort and mode.
  const steps = [shown.mode, shown.effort, shown.context, shown.hint]
  expect(steps, JSON.stringify(shown)).toEqual([...steps].sort((a, b) => Number(b) - Number(a)))
}

/** Pastes a screenshot from the clipboard into the message box. */
async function pasteImage(page: Page) {
  await message(page).focus()
  await message(page).evaluate((element) => {
    const image = new Uint8Array(232_448)
    image.set([137, 80, 78, 71, 13, 10, 26, 10])
    const clipboardData = new DataTransfer()
    clipboardData.items.add(new File([image], 'image.png', { type: 'image/png' }))
    element.dispatchEvent(new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true }))
  })
  await expect(page.getByRole('listitem', { name: 'image.png attachment' })).toContainText('Attached · 227 KiB')
}

async function composerParts(page: Page) {
  return page.locator('.composer').evaluate((composer) => {
    const part = (element: Element | null): ComposerPart | undefined => {
      if (!element) return undefined
      const { left, right, top, bottom, width } = element.getBoundingClientRect()
      return { left, right, top, bottom, width }
    }
    return {
      viewportWidth: document.documentElement.clientWidth,
      overflow: composer.scrollWidth - composer.clientWidth,
      composer: part(composer)!,
      attachments: part(composer.querySelector(':scope > .composer-attachments')),
      text: part(composer.querySelector(':scope > .composer-text-panel'))!,
      actions: part(composer.querySelector(':scope > .composer-actions')),
      recording: part(composer.querySelector(':scope > .recording-panel')),
    }
  })
}

/** Each part lies inside the composer's box, below the one before it. */
function expectColumn(layout: Awaited<ReturnType<typeof composerParts>>, parts: [string, ComposerPart | undefined][]) {
  const { composer } = layout
  expect(layout.overflow, 'composer overflow').toBeLessThanOrEqual(0)
  expect(composer.left, 'composer left').toBeGreaterThanOrEqual(0)
  expect(composer.right, 'composer right').toBeLessThanOrEqual(layout.viewportWidth)
  let above = composer.top
  for (const [name, part] of parts) {
    expect(part, name).toBeDefined()
    expect(part!.left, `${name} left`).toBeGreaterThanOrEqual(composer.left)
    expect(part!.right, `${name} right`).toBeLessThanOrEqual(composer.right)
    expect(part!.top, `${name} top`).toBeGreaterThanOrEqual(above - 1)
    expect(part!.bottom, `${name} bottom`).toBeLessThanOrEqual(composer.bottom)
    above = part!.bottom
  }
}

// A mouse and a composer at least 620px wide get the `(hover: hover)` layout,
// which the desktop scene locks cover only without an attachment or recording.
for (const viewport of [uiViewports[0].viewport, { width: 1000, height: 640 }]) {
  test.describe(`composer with a mouse ${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport, isMobile: false, hasTouch: false })

    async function open(page: Page, baseURL: string | undefined, name: UISceneName) {
      await mockMicrophone(page)
      const fixture = await createUIScenes(baseURL).find((scene) => scene.name === name)!.setup(page)
      await assertMousePointer(page)
      expect((await page.locator('.composer').boundingBox())!.width).toBeGreaterThanOrEqual(620)
      return fixture
    }

    async function startRecording(page: Page) {
      await page.getByRole('button', { name: 'Start microphone recording', exact: true }).click()
      await expect(page.locator('.recording-panel')).toContainText(/Recording \d+:\d\d/)
    }

    test('refreshed composer stacks an attachment, the message box and its buttons or recording', async ({ page, baseURL }) => {
      const fixture = await open(page, baseURL, 'composer-button-row')
      try {
        await pasteImage(page)
        const attached = await composerParts(page)
        expectColumn(attached, [['attachment', attached.attachments], ['message box', attached.text], ['buttons', attached.actions]])
        await assertNoHorizontalOverflow(page)
        if (viewport.width === uiViewports[0].viewport.width) {
          await expect(page.locator('.composer-area')).toHaveScreenshot('desktop-composer-refresh-attachment.png', lockedScreenshot)
        }
        await startRecording(page)
        const recording = await composerParts(page)
        expectColumn(recording, [['attachment', recording.attachments], ['message box', recording.text], ['recording', recording.recording]])
        // The recording takes the buttons' row, as it does on a touch screen; nothing above it moves.
        expect(recording.text.top - recording.composer.top, 'message box offset')
          .toBeCloseTo(attached.text.top - attached.composer.top, 0)
        expect(recording.text.bottom - recording.text.top, 'message box height')
          .toBeCloseTo(attached.text.bottom - attached.text.top, 0)
        // The recording panel carries the timer; no line below the composer repeats it.
        await expect(page.locator('.composer-area > .composer-hint')).toHaveCount(0)
        await expect(page.locator('.composer-area')).toBeInViewport({ ratio: 1 })
        await assertNoHorizontalOverflow(page)
      } finally {
        fixture.assertHealthy()
      }
    })
  })
}

const phone = uiViewports.find((entry) => entry.name === 'phone')!
const openScene = (page: Page, baseURL: string | undefined, name: UISceneName) =>
  createUIScenes(baseURL).find((scene) => scene.name === name)!.setup(page)

/**
 * How far a touch through a control's centre still lands on it, and where
 * that reach ends above and below. Padding or a pseudo-element can make it
 * more than the box the control draws, and anything laid over it less.
 */
function touchExtent(element: Element) {
  const box = element.getBoundingClientRect()
  const x = box.left + box.width / 2
  const y = box.top + box.height / 2
  const lands = (left: number, top: number) => {
    const target = document.elementFromPoint(left, top)
    return target !== null && (target === element || element.contains(target))
  }
  const reach = (dx: number, dy: number) => {
    let steps = 0
    while (steps < 40 && lands(x + dx * (steps + 1), y + dy * (steps + 1))) steps += 1
    return steps
  }
  const name = element.getAttribute('aria-label') ?? element.textContent?.trim() ?? ''
  if (!lands(x, y)) return { name, width: 0, height: 0, top: y, bottom: y }
  const up = reach(0, -1)
  const down = reach(0, 1)
  return { name, width: reach(-1, 0) + 1 + reach(1, 0), height: up + 1 + down, top: y - up, bottom: y + down }
}

async function expectTouchTargets(controls: Locator[], minimum = { width: 40, height: 40 }) {
  for (const control of controls) {
    await control.scrollIntoViewIfNeeded()
    const extent = await control.evaluate(touchExtent)
    expect(extent.width, `${extent.name} width`).toBeGreaterThanOrEqual(minimum.width)
    expect(extent.height, `${extent.name} height`).toBeGreaterThanOrEqual(minimum.height)
  }
}

/**
 * WCAG contrast of text or a control edge over the adjacent painted surface,
 * of a fill over its parent's painted surface, or of a fill against its own border.
 */
function paintedContrast(element: Element, property: 'color' | 'outlineColor' | 'borderTopColor' | 'backgroundColor' | 'fill-and-border' | 'fill' = 'color') {
  const canvas = document.createElement('canvas')
  canvas.width = 1
  canvas.height = 1
  const context = canvas.getContext('2d', { willReadFrequently: true })!
  // The canvas resolves any computed colour, color-mix() included, to sRGB.
  const rgba = (color: string) => {
    context.clearRect(0, 0, 1, 1)
    context.fillStyle = 'transparent'
    context.fillStyle = color
    context.fillRect(0, 0, 1, 1)
    const [red, green, blue, alpha] = context.getImageData(0, 0, 1, 1).data
    return [red, green, blue, alpha / 255]
  }
  const over = (top: number[], below: number[]) =>
    [0, 1, 2].map((channel) => top[channel] * top[3] + below[channel] * (1 - top[3])).concat(1)
  const style = getComputedStyle(element)
  // An outline drawn outside the element paints over its parent; an inset one over the element itself.
  const externalOutline = property === 'outlineColor' && Number.parseFloat(style.outlineOffset) > 0
  const layers: number[][] = []
  for (let node = externalOutline || property === 'backgroundColor' ? element.parentElement : element; node; node = node.parentElement) {
    const layer = rgba(getComputedStyle(node).backgroundColor)
    if (layer[3] > 0) layers.unshift(layer)
    if (layer[3] === 1) break
  }
  const background = property === 'fill-and-border'
    ? rgba(style.borderTopColor)
    : layers.reduce((below, layer) => over(layer, below), [255, 255, 255, 1])
  const foreground = over(rgba(property === 'fill-and-border' ? style.backgroundColor : style[property]), background)
  const luminance = (color: number[]) => {
    const [red, green, blue] = color.slice(0, 3).map((value) => {
      const channel = value / 255
      return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue
  }
  const [lighter, darker] = [luminance(foreground), luminance(background)].sort((a, b) => b - a)
  return (lighter + 0.05) / (darker + 0.05)
}

function narrowSessionForks(scheduled: boolean, failed = false, inCategory = true) {
  const state = createWorkspaceFixtureState()
  state.settings.values.previewFeatures = { uiV2: true, schedulerView: true }
  const seed = state.sessions.find(({ id }) => id === IDLE_SESSION_ID)!
  const name = (level: number) => `Field guide recovery notes at level ${level}`
  const rows = Array.from({ length: 3 }, (_, level): typeof seed => ({
    ...seed,
    id: `fixture-category-fork-${level}`,
    title: name(level),
    provider: 'copilot',
    executionMode: 'tmux',
    updatedAt: '2026-09-04T11:58:00.000Z',
    status: failed ? 'error' : 'idle',
    restartRecovery: failed ? { state: 'failed', detectedAt: FIXTURE_NOW } : undefined,
    forkedFrom: level > 0 ? {
      sessionId: `fixture-category-fork-${level - 1}`, title: name(level - 1), forkedAt: FIXTURE_NOW,
    } : undefined,
    provenance: scheduled ? {
      origin: 'schedule', scheduleId: 'fixture-field-guide', scheduleRunId: `fixture-run-${level}`,
    } : undefined,
  }))
  state.sessions.push(...rows)
  if (inCategory) {
    state.sessionCategories = {
      revision: 1,
      categories: [{
        id: 'fixture-fork-category', name: 'Field guide', collapsed: false,
        sessions: rows.map(({ computerId, id }) => `${computerId}:${id}`),
      }],
    }
  }
  return { state, rows }
}

test.describe('v2-sessions coarse targets', () => {
  test.use({ viewport: phone.viewport, isMobile: phone.isMobile, hasTouch: phone.hasTouch })

  for (const { width, scheduled, computerName } of [
    { width: 320, scheduled: false },
    { width: 320, scheduled: true },
    { width: 390, scheduled: true, computerName: 'Studio workstation east' },
  ]) {
    test(`keeps category fork metadata readable at ${width}px ${scheduled ? 'with' : 'without'} Run`, async ({ page, baseURL }) => {
      await page.setViewportSize({ width, height: phone.viewport.height })
      const { state, rows } = narrowSessionForks(scheduled)
      const fixture = await setupWorkspaceFixture(page, {
        baseUrl: baseURL!, state, sessionForks: true, scheduler: { schedules: [], runs: [] },
      })
      try {
        if (computerName) {
          await page.route('**/api/computers', (route) => route.fulfill({
            json: { computers: fixtureComputers.map((computer) =>
              computer.id === rows[0]!.computerId ? { ...computer, name: computerName } : computer) },
          }))
        }
        await page.goto(fixture.url)
        await page.getByRole('navigation', { name: 'Phone navigation' })
          .getByRole('button', { name: 'Sessions', exact: true }).tap()
        const list = page.getByRole('navigation', { name: 'Sessions', exact: true })
        const category = list.getByRole('region', { name: 'Category Field guide' })
        for (const direction of ['ltr', 'rtl'] as const) {
          await list.evaluate((element, dir) => element.setAttribute('dir', dir), direction)
          for (const level of [0, 2]) {
            const { title } = rows[level]!
            const row = category.locator('.session-item').filter({
              has: page.getByRole('button', { name: new RegExp(`^${title},`) }),
            })
            const open = row.locator('.session-item__open')
            const toggle = row.getByRole('button', { name: `Session actions for ${title}` })
            const run = row.locator('.session-origin-run-link')
            if (computerName) await expect(row.locator('.session-item__computer')).toHaveText(computerName)
            await expect(run).toHaveCount(scheduled ? 1 : 0)
            await expectTouchTargets(scheduled ? [open, toggle, run] : [open, toggle], { width: 44, height: 44 })
            for (const expanded of [false, true]) {
              if (expanded) await toggle.tap()
              const scene = `${direction}, level ${level}, ${expanded ? 'expanded' : 'collapsed'}`
              const geometry = await row.evaluate((element) => {
                const box = (selector: string) => element.querySelector(selector)?.getBoundingClientRect()
                const details = box('.session-item__details')!
                const visibleText = (selector: string) => {
                  const label = element.querySelector(selector)!
                  const bounds = label.getBoundingClientRect()
                  const range = new Range()
                  range.selectNodeContents(label)
                  const text = range.getBoundingClientRect()
                  return Math.max(0, Math.min(text.right, bounds.right, details.right) -
                    Math.max(text.left, bounds.left, details.left))
                }
                const intersects = (a: DOMRect, b: DOMRect) =>
                  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
                const run = box('.session-origin-run-link')
                const actions = box('.session-item__controls')!
                return {
                  computer: visibleText('.session-item__computer'),
                  folder: visibleText('.session-item__cwd'),
                  timeClear: !intersects(details, box('time')!),
                  runClear: !run || (!intersects(box('.session-item__where')!, run) && !intersects(actions, run)),
                }
              })
              expect.soft(geometry.computer, `${scene}: computer`).toBeGreaterThanOrEqual(30)
              expect.soft(geometry.folder, `${scene}: folder`).toBeGreaterThanOrEqual(44)
              expect.soft(geometry.timeClear, `${scene}: time`).toBe(true)
              expect.soft(geometry.runClear, `${scene}: Run`).toBe(true)
              await expectCenteredSessionText(row, `${width}px phone ${scene}`)
            }
            await expectTouchTargets([row.getByRole('button', { name: `Hide ${title} from the list` })], { width: 44, height: 44 })
            await toggle.tap()
          }
        }
      } finally {
        fixture.assertHealthy()
      }
    })
  }

  test('Read later focuses the row after Oracle releases the phone drawer', async ({ page, baseURL }) => {
    await page.setViewportSize({ width: 320, height: phone.viewport.height })
    const fixture = await openV2Shell(page, baseURL!)
    let finishSave!: () => void
    const pending = new Promise<void>((resolve) => { finishSave = resolve })
    try {
      await page.route('**/api/session-order/**', async (route) => {
        if (route.request().method() === 'PUT' && route.request().postDataJSON().unread === true) await pending
        await route.fallback()
      })
      const readLater = page.getByRole('button', { name: /^Read later: mark Plan the knowledge workspace/ })
      await readLater.tap()
      await expect(readLater).toBeDisabled()
      await page.getByRole('navigation', { name: 'Phone navigation' }).getByRole('button', { name: 'Oracle', exact: true }).tap()
      const oracle = page.getByRole('dialog', { name: 'Oracle', exact: true })
      await expect(oracle).toBeVisible()
      finishSave()
      const drawer = page.locator('.sidebar')
      await expect(drawer).toHaveClass(/sidebar--open/)
      await expect(drawer).toHaveAttribute('inert')
      await oracle.getByRole('button', { name: 'Close Oracle', exact: true }).click()
      await expect(drawer.getByRole('button', { name: /^Plan the knowledge workspace, unread,/ })).toBeFocused()
    } finally {
      finishSave()
      fixture.assertHealthy()
    }
  })

  test('Read later focuses the row after the New session dialog closes', async ({ page, baseURL }) => {
    const fixture = await openScene(page, baseURL, 'v2-sessions-header')
    let finishSave!: () => void
    const pending = new Promise<void>((resolve) => { finishSave = resolve })
    try {
      await page.route('**/api/session-order/**', async (route) => {
        if (route.request().method() === 'PUT' && route.request().postDataJSON().unread === true) await pending
        await route.fallback()
      })
      const readLater = page.getByRole('button', { name: /^Read later: mark Plan the knowledge workspace/ })
      await readLater.tap()
      await expect(readLater).toBeDisabled()
      await page.locator('.v2-phone-nav').getByRole('button', { name: 'New session', exact: true }).tap()
      const dialog = page.getByRole('dialog', { name: 'New session', exact: true })
      await expect(dialog).toBeVisible()
      finishSave()
      const drawer = page.locator('.sidebar')
      await expect(drawer).toHaveClass(/sidebar--open/)
      await dialog.getByRole('button', { name: 'Close', exact: true }).click()
      await expect(drawer.getByRole('button', { name: /^Plan the knowledge workspace, unread,/ })).toBeFocused()
    } finally {
      finishSave()
      fixture.assertHealthy()
    }
  })

  for (const exit of ['Close settings', 'Sessions tap', 'Sessions Enter'] as const) {
    test(`Read later restores row focus after exiting Settings with ${exit}`, async ({ page, baseURL }) => {
      await page.setViewportSize({ width: exit === 'Close settings' ? 320 : 390, height: phone.viewport.height })
      const fixture = await openScene(page, baseURL, 'v2-sessions-header')
      let finishSave!: () => void
      const pending = new Promise<void>((resolve) => { finishSave = resolve })
      try {
        await page.route('**/api/session-order/**', async (route) => {
          if (route.request().method() === 'PUT' && route.request().postDataJSON().unread === true) await pending
          await route.fallback()
        })
        const readLater = page.getByRole('button', { name: /^Read later: mark Plan the knowledge workspace/ })
        await readLater.tap()
        await expect(readLater).toBeDisabled()
        const bar = page.getByRole('navigation', { name: 'Phone navigation' })
        await bar.getByRole('button', { name: 'Settings', exact: true }).tap()
        const settings = page.getByRole('main', { name: 'App settings', exact: true })
        await expect(settings).toBeVisible()
        finishSave()
        const drawer = page.locator('.sidebar')
        await expect(drawer).toHaveClass(/sidebar--open/)
        if (exit === 'Close settings') {
          await settings.getByRole('button', { name: 'Close settings', exact: true }).click()
        } else {
          const sessions = bar.getByRole('button', { name: 'Sessions', exact: true })
          if (exit === 'Sessions tap') await sessions.tap()
          else await sessions.press('Enter')
        }
        const row = drawer.getByRole('button', { name: /^Plan the knowledge workspace, unread,/ })
        await expect(row).toBeFocused()
        // Settings restores its fallback focus after the page has repainted.
        await page.evaluate(() => new Promise<void>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve()))))
        await expect(row).toBeFocused()
      } finally {
        finishSave()
        fixture.assertHealthy()
      }
    })
  }

  for (const width of [320, 820]) {
    test(`keeps the scheduled run and Hide targets separate at ${width}px`, async ({ page, baseURL }) => {
      await page.setViewportSize({ width, height: phone.viewport.height })
      const fixture = await createUIScenes(baseURL, { uiV2: true })
        .find((scene) => scene.name === 'session-origins')!.setup(page)
      try {
        const list = page.getByRole('navigation', { name: 'Sessions', exact: true })
        const row = list.locator('.session-item').filter({
          has: page.getByRole('link', { name: 'View run from schedule Morning field guide review' }),
        })
        await row.getByRole('button', { name: 'Session actions for Plan the knowledge workspace' }).tap()
        const hide = row.getByRole('button', { name: 'Hide Plan the knowledge workspace from the list' })
        const run = row.getByRole('link', { name: 'View run from schedule Morning field guide review' })
        await expectTouchTargets([hide, run], { width: 44, height: 44 })
        const hideBox = (await hide.boundingBox())!
        const runBox = (await run.boundingBox())!
        expect(hideBox.y).toBeGreaterThanOrEqual(runBox.y + runBox.height)
      } finally {
        fixture.assertHealthy()
      }
    })
  }

  test('offers row actions on a wide tablet without hover', async ({ page, baseURL }) => {
    await page.setViewportSize({ width: 1024, height: 768 })
    const fixture = await openScene(page, baseURL, 'v2-sessions-list')
    try {
      const list = page.getByRole('navigation', { name: 'Sessions', exact: true })
      const session = list.getByRole('button', { name: /^Review session recovery,/ })
      const actions = list.getByRole('button', { name: 'Session actions for Review session recovery' })
      await expectTouchTargets([actions], { width: 44, height: 44 })
      await actions.tap()
      const hide = list.getByRole('button', { name: 'Hide Review session recovery from the list' })
      await expectTouchTargets([hide], { width: 44, height: 44 })
      await expect(session).not.toHaveAttribute('aria-current', 'page')
    } finally {
      fixture.assertHealthy()
    }
  })

  test('keeps filters and row actions usable at 320px', async ({ page, baseURL }) => {
    await page.setViewportSize({ width: 320, height: phone.viewport.height })
    const fixture = await openScene(page, baseURL, 'v2-sessions-list')
    try {
      const list = page.getByRole('navigation', { name: 'Sessions', exact: true })
      const search = list.getByRole('searchbox', { name: 'Search sessions' })
      const attention = list.getByRole('button', { name: 'Needs you' })
      const permission = list.getByRole('button', { name: /^Approve the document check,/ })
      const tasks = list.getByRole('button', { name: 'View background tasks for Check handbook links' })
      const links = list.getByRole('button', { name: /^Check handbook links,.*Working/ })
      const otherSession = list.getByRole('button', { name: /^Review session recovery,/ })
      const otherRow = list.locator('.session-item').filter({
        has: page.getByRole('button', { name: /^Review session recovery,/ }),
      })
      const otherClose = otherRow.getByRole('button', { name: 'Close Review session recovery' })
      const otherActions = list.getByRole('button', { name: 'Session actions for Review session recovery' })
      const offlineActions = list.getByRole('button', { name: 'Session actions for Sketch the next handoff' })
      const currentActions = list.getByRole('button', { name: 'Session actions for Plan the knowledge workspace' })
      await expectTouchTargets([currentActions, otherActions, offlineActions], { width: 44, height: 44 })
      await currentActions.tap()
      await expect(list.getByRole('button', { name: 'Hide Plan the knowledge workspace from the list' })).toBeVisible()
      await currentActions.tap()
      await offlineActions.tap()
      await expect(list.getByRole('button', { name: 'Close Sketch the next handoff' })).toBeDisabled()
      await offlineActions.tap()
      await expect(otherClose).toHaveCount(0)
      await otherSession.focus()
      await page.keyboard.press('Tab')
      await expect(otherActions).toBeFocused()
      await page.keyboard.press('Enter')
      await expect(otherActions).toHaveAttribute('aria-expanded', 'true')
      await page.keyboard.press('Tab')
      await expect(otherClose).toBeFocused()
      await expect(otherSession).not.toHaveAttribute('aria-current', 'page')
      await expectTouchTargets([otherClose], { width: 44, height: 44 })
      await attention.click()
      await expect(attention).toHaveAttribute('aria-pressed', 'true')
      await expect(permission).toBeVisible()
      await expect(links).toHaveCount(0)
      await search.fill('no session with this title')
      await expect(list.getByRole('status', { name: 'Session filter results' })).toHaveText(/^0 of /)
      await search.press('Escape')
      await expect(search).toBeFocused()
      await expect(permission).toBeVisible()
      await list.getByRole('button', { name: 'Clear filters' }).click()
      const category = list.getByRole('region', { name: 'Category Reviews' })
      const categoryMenu = category.getByRole('button', { name: 'Category actions for Reviews' })
      const previous = fixture.state.sessionCategories
      fixture.emit({ type: 'session.categories.updated', categories: {
        ...previous, revision: previous.revision + 1,
        categories: previous.categories.map((entry) => ({
          ...entry, collapsed: true, sessions: [...entry.sessions, `fixture-travel:${OFFLINE_SESSION_ID}`],
        })),
      } })
      const more = category.getByRole('button', { name: 'Show 1 more session in Reviews' })
      await expectTouchTargets([categoryMenu, more], { width: 44, height: 44 })
      await categoryMenu.click()
      await expectTouchTargets([category.getByRole('menuitem', { name: 'Rename…' })], { width: 44, height: 44 })
      await page.keyboard.press('Escape')
      await expectTouchTargets([attention, links], { width: 44, height: 44 })
      await expect(tasks).toHaveCount(0)
      await links.tap()
      await page.getByTestId('web-statusline').getByTitle('View background tasks', { exact: true }).click()
      await expect(page.getByRole('dialog', { name: /^Background tasks · Check handbook links/ })).toBeVisible()
      await expect(page.locator('.conversation-header')).toContainText('Check handbook links')
      await assertNoHorizontalOverflow(page)
    } finally {
      fixture.assertHealthy()
    }
  })

  test('keeps session menu actions at least 44px tall and reachable on a short phone', async ({ page, baseURL }) => {
    await page.setViewportSize({ width: 320, height: 420 })
    const fixture = await openScene(page, baseURL, 'v2-sessions-header')
    try {
      const header = page.locator('.conversation-header')
      await header.getByRole('button', { name: 'Session actions', exact: true }).click()
      const menu = header.getByRole('group', { name: 'Session actions', exact: true })
      const actions = menu.getByRole('button')
      for (const action of await actions.all()) {
        const bounds = (await action.boundingBox())!
        expect(Math.min(bounds.width, bounds.height), await action.getAttribute('aria-label') ?? await action.innerText()).toBeGreaterThanOrEqual(44)
      }
      await menu.evaluate((element) => { element.scrollTop = element.scrollHeight })
      const lastAction = actions.last()
      await expect(lastAction).toBeInViewport({ ratio: 1 })
      const box = (await lastAction.boundingBox())!
      expect(await lastAction.evaluate((button, { x, y }) =>
        button.contains(document.elementFromPoint(x, y)), {
        x: box.x + box.width / 2, y: box.y + box.height / 2,
      })).toBe(true)
    } finally {
      fixture.assertHealthy()
    }
  })

  test('leaves the selected session folder and status reachable on a narrow phone', async ({ page, baseURL }) => {
    const fixture = await openScene(page, baseURL, 'v2-sessions-header')
    try {
      for (const width of [390, 320]) {
        await page.setViewportSize({ width, height: phone.viewport.height })
        const header = page.locator('.conversation-header')
        const permission = header.getByText('Permission', { exact: true })
        await expect(permission).toBeVisible()
        await settledLayout(page)
        const stateBox = (await permission.boundingBox())!
        const titleBox = (await header.getByText('Plan the knowledge workspace', { exact: true }).boundingBox())!
        const providerBox = (await header.locator('.conversation-header__provider').boundingBox())!
        expect(stateBox.y + stateBox.height).toBeLessThanOrEqual(providerBox.y)
        expect(stateBox.x).toBeGreaterThanOrEqual(titleBox.x + titleBox.width)
        const folder = header.getByRole('button', { name: 'Browse current session folder' })
        await expectTouchTargets([folder], { width: 44, height: 44 })
        await assertNoHorizontalOverflow(page)
      }
    } finally {
      fixture.assertHealthy()
    }
  })
})

async function expectCenteredSessionText(row: Locator, scene: string) {
  const { above, below, height } = await row.evaluate((element) => {
    const time = element.querySelector('time')
    const timeBox = time?.getBoundingClientRect()
    const controls = element.querySelector('.session-item__controls')!
    const controlsBox = controls.getBoundingClientRect()
    const controlsStyle = getComputedStyle(controls)
    const timeCovered = timeBox && controlsStyle.position === 'absolute' && controlsStyle.pointerEvents !== 'none' &&
      controlsBox.left < timeBox.right && timeBox.left < controlsBox.right &&
      controlsBox.top < timeBox.bottom && timeBox.top < controlsBox.bottom
    const textBounds = (selector: string, excludeTime = false) => {
      const contents = element.querySelector(selector)!
      const walker = document.createTreeWalker(contents, NodeFilter.SHOW_TEXT)
      const range = new Range()
      const edges: DOMRect[] = []
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (!node.textContent?.trim() || (excludeTime && time?.contains(node))) continue
        range.selectNodeContents(node)
        edges.push(...Array.from(range.getClientRects()).filter(({ width }) => width > 0))
      }
      return { top: Math.min(...edges.map(({ top }) => top)), bottom: Math.max(...edges.map(({ bottom }) => bottom)) }
    }
    const { top, height } = element.getBoundingClientRect()
    const title = textBounds('.session-item__text > strong')
    const metadata = textBounds('.session-item__where', timeCovered)
    const body = element.querySelector('.session-item__body')!.getBoundingClientRect()
    const run = element.querySelector('.session-origin-run-link')?.getBoundingClientRect()
    let contentEnd = body.bottom + body.top - top
    if (run && run.top + 1 >= metadata.bottom) contentEnd -= run.height
    if (timeCovered && timeBox.top + 1 >= metadata.bottom) contentEnd = controlsBox.top
    return { above: title.top - top, below: contentEnd - metadata.bottom, height }
  })
  expect.soft(Math.abs(above - below), `${scene}: ${above.toFixed(2)}px above, ${below.toFixed(2)}px below (${height.toFixed(2)}px row)`)
    .toBeLessThanOrEqual(1)
}

async function expectRowActionPlacement(row: Locator) {
  await expect(row.locator('.session-item__controls')).toHaveCSS('opacity', '1')
  const { bounds, contentEnd, controls, run, time, labels } = await row.evaluate((element) => {
    const style = getComputedStyle(element)
    const rtl = style.direction === 'rtl'
    const box = (node: Element) => {
      const { left, right, top, bottom } = node.getBoundingClientRect()
      return { start: rtl ? -right : left, end: rtl ? -left : right, top, bottom }
    }
    const bounds = box(element)
    const run = element.querySelector('.session-origin-run-link')
    return {
      bounds,
      contentEnd: bounds.end - parseFloat(style.paddingInlineEnd) - parseFloat(style.borderInlineEndWidth),
      controls: box(element.querySelector('.session-item__controls')!),
      run: run ? box(run) : null,
      time: box(element.querySelector('time')!),
      labels: Array.from(element.querySelectorAll(
        '.session-state, .session-item__text > strong, .session-item__cwd, .session-item__computer, .session-item__identity, .session-origin-badge',
      ), (label) => ({ name: label.className || label.tagName, ...box(label) })),
    }
  })
  expect(Math.abs((run ?? controls).end - contentEnd), 'row content end').toBeLessThanOrEqual(1)
  expect(controls.start).toBeGreaterThanOrEqual(bounds.start)
  expect(controls.end).toBeLessThanOrEqual(bounds.end)
  expect(controls.top).toBeGreaterThanOrEqual(bounds.top)
  expect(controls.bottom).toBeLessThanOrEqual(bounds.bottom)
  for (const label of labels) {
    expect(controls.start < label.end && label.start < controls.end &&
      controls.top < label.bottom && label.top < controls.bottom, `${label.name} overlap`).toBe(false)
  }
  if (run) {
    expect(run.start - controls.end).toBeGreaterThanOrEqual(0)
    expect(run.start - controls.end).toBeLessThanOrEqual(8)
    expect(Math.abs(run.bottom - controls.bottom)).toBeLessThanOrEqual(1)
  } else {
    expect(controls.start < time.end && time.start < controls.end &&
      controls.top < time.bottom && time.top < controls.bottom, 'time slot overlap').toBe(true)
  }
}

for (const viewport of [uiViewports[0], phone]) {
  test.describe(`v2-sessions fidelity ${viewport.name}`, () => {
    test.use({ viewport: viewport.viewport, isMobile: viewport.isMobile, hasTouch: viewport.hasTouch })

    test('Read later focuses the unread row and reopening reads it', async ({ page, baseURL }) => {
      if (viewport.hasTouch) await page.setViewportSize({ width: 320, height: phone.viewport.height })
      const fixture = await openScene(page, baseURL, 'v2-sessions-header')
      try {
        const title = 'Plan the knowledge workspace'
        const header = page.locator('.conversation-header')
        const button = header.getByRole('button', { name: `Read later: mark ${title} unread and go back to sessions` })
        const target = viewport.hasTouch ? 44 : 32
        await expectTouchTargets([button], { width: target, height: target })
        await expect(header.getByRole('button', { name: 'New session', exact: true })).toHaveCount(viewport.hasTouch ? 0 : 1)
        if (!viewport.hasTouch) await expect(button.getByText('Read later', { exact: true })).toBeVisible()
        if (viewport.hasTouch) await button.tap()
        else await button.click()

        const list = page.getByRole('navigation', { name: 'Sessions', exact: true })
        const unreadRow = list.getByRole('button', { name: /^Plan the knowledge workspace, unread,/ })
        await expect(unreadRow).toBeFocused()
        await expect(unreadRow.locator('.session-item__unread-dot')).toBeVisible()
        await expect(unreadRow).not.toHaveAttribute('aria-current', 'page')
        await expect(page).toHaveURL((url) => !url.searchParams.has('session'))
        await page.reload()
        await expect(unreadRow).toBeVisible()
        await expect(unreadRow).not.toHaveAttribute('aria-current', 'page')
        const filter = list.getByRole('button', { name: 'Unread', exact: true })
        await filter.click()
        await expect(unreadRow).toBeVisible()
        await unreadRow.click()
        await expect(button).toBeVisible()
        if (viewport.hasTouch) await page.getByRole('button', { name: 'Sessions', exact: true }).click()
        await expect(filter).toHaveAttribute('aria-pressed', 'true')
        await expect(unreadRow).toHaveCount(0)
        await list.getByRole('button', { name: 'All', exact: true }).click()
        await expect(list.getByRole('button', { name: /^Plan the knowledge workspace,/ }))
          .not.toHaveAccessibleName(/unread/)
        await page.goBack()
        await expect(list.getByRole('button', { name: /^Plan the knowledge workspace,/ })).not.toHaveAttribute('aria-current', 'page')
        await expect(page).toHaveURL((url) => !url.searchParams.has('session'))
      } finally {
        fixture.assertHealthy()
      }
    })

    test('puts a dot only on unread rows', async ({ page, baseURL }) => {
      const fixture = await openScene(page, baseURL, 'v2-sessions-list')
      try {
        const list = page.getByRole('navigation', { name: 'Sessions', exact: true })
        await expect(list.locator('.session-item--unread')).toHaveCount(1)
        const rows = await list.locator('.session-item').evaluateAll((items) => items.map((item) => {
          const shown = (selector: string) => [...item.querySelectorAll(selector)]
            .filter((dot) => dot.getBoundingClientRect().width > 0).length
          return {
            name: item.querySelector('strong')?.textContent ?? '',
            state: item.querySelector('.session-state')?.className ?? '',
            unread: item.classList.contains('session-item--unread'),
            statusDots: shown('.status-dot'),
            unreadDots: shown('.session-item__unread-dot'),
          }
        }))
        // Idle, working and waiting rows are all read in this scene.
        expect(new Set(rows.filter((row) => !row.unread).map((row) => row.state)).size).toBeGreaterThanOrEqual(3)
        for (const row of rows) {
          expect(row.statusDots, `${row.name} (${row.state})`).toBe(0)
          expect(row.unreadDots, `${row.name} (${row.state})`).toBe(row.unread ? 1 : 0)
        }
      } finally {
        fixture.assertHealthy()
      }
    })

    test('aligns title and state above muted metadata and time in a compact row', async ({ page, baseURL }) => {
      const fixture = await openScene(page, baseURL, 'v2-sessions-list')
      try {
        const list = page.getByRole('navigation', { name: 'Sessions', exact: true })
        const open = list.getByRole('button', { name: /^Check handbook links,.*Working/ })
        const row = list.locator('.session-item').filter({ has: page.getByRole('button', { name: /^Check handbook links,.*Working/ }) })
        const state = row.getByText('Working', { exact: true })
        const provider = row.getByText('Copilot', { exact: true })
        const time = row.locator('time')
        await expect(open).toBeVisible()
        const bounds = (await row.boundingBox())!
        expect(bounds.height).toBe(viewport.hasTouch ? 52 : 56)
        if (viewport.hasTouch) await expectTouchTargets([open], { width: 44, height: 44 })
        await expect(row.locator('.session-state')).toHaveCount(1)
        await expect(row.getByText('Tasks', { exact: true })).toHaveCount(0)
        await expect(row.locator('.session-item__where')).toContainText('Copilot · tmux · ~/workspace-checks')
        const stateBox = (await state.boundingBox())!
        // A read row carries no dot; its state is the label.
        await expect(state.locator('.status-dot')).toBeHidden()
        const providerBox = (await provider.boundingBox())!
        const timeBox = (await time.boundingBox())!
        const titleBox = (await row.getByText('Check handbook links', { exact: true }).boundingBox())!
        expect(Math.abs(stateBox.y + stateBox.height / 2 - titleBox.y - titleBox.height / 2)).toBeLessThanOrEqual(2)
        expect(Math.abs(providerBox.y + providerBox.height / 2 - timeBox.y - timeBox.height / 2)).toBeLessThanOrEqual(2)
        expect(titleBox.y + titleBox.height).toBeLessThanOrEqual(providerBox.y)
        expect(stateBox.x + stateBox.width).toBeCloseTo(timeBox.x + timeBox.width, 0)
        expect(titleBox.x + titleBox.width).toBeLessThanOrEqual(stateBox.x)
        const search = list.getByRole('searchbox', { name: 'Search sessions' })
        const toggle = row.getByRole('button', { name: /^Session actions for Check handbook links/ })
        for (const dir of ['ltr', 'rtl']) {
          await list.evaluate((element, direction) => element.setAttribute('dir', direction), dir)
          await page.mouse.move(0, 0)
          await search.focus()
          await expectCenteredSessionText(row, `${viewport.name} ${dir} at rest`)
          await open.focus()
          await expectCenteredSessionText(row, `${viewport.name} ${dir} with focus`)
          if (viewport.hasTouch) {
            await expectTouchTargets([toggle], { width: 44, height: 44 })
            await toggle.tap()
            await expectCenteredSessionText(row, `${viewport.name} ${dir} with actions expanded`)
            await toggle.tap()
          } else {
            await search.focus()
            await row.locator('.session-item__text > strong').hover()
            await expectCenteredSessionText(row, `${viewport.name} ${dir} on hover`)
            await expectRowActionPlacement(row)
          }
        }
      } finally {
        fixture.assertHealthy()
      }
    })

    test('keeps scheduled row actions, time, and run link independently reachable', async ({ page, baseURL }) => {
      const fixture = await createUIScenes(baseURL, { uiV2: true })
        .find((scene) => scene.name === 'session-origins')!.setup(page)
      try {
        const list = page.getByRole('navigation', { name: 'Sessions', exact: true })
        const row = list.locator('.session-item').filter({
          has: page.getByRole('link', { name: 'View run from schedule Morning field guide review' }),
        })
        if (!viewport.hasTouch) {
          const resizer = page.getByRole('separator', { name: 'Resize sidebar' })
          for (let step = 0; step < 3; step++) await resizer.press('Shift+ArrowLeft')
          await expect(resizer).toHaveAttribute('aria-valuenow', '220')
          await list.getByRole('button', { name: /^Review session recovery,/ }).click()
          const open = row.locator('.session-item__open')
          await expect(open).not.toHaveAttribute('aria-current', 'page')
          await expect(row.locator('.session-state')).toHaveText('Idle')
          await row.scrollIntoViewIfNeeded()
          const bounds = (await row.boundingBox())!
          const center = { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 }
          await page.mouse.move(center.x, center.y)
          await expect(row.locator('.session-item__controls')).toHaveCSS('opacity', '1')
          expect(await open.evaluate((button, { x, y }) =>
            button.contains(document.elementFromPoint(x, y)), center)).toBe(true)
          const close = row.getByRole('button', { name: 'Close Plan the knowledge workspace' })
          const rowActions = (await row.locator('.session-item__controls').boundingBox())!
          expect(rowActions.x).toBeGreaterThanOrEqual(bounds.x)
          expect(rowActions.x + rowActions.width).toBeLessThanOrEqual(bounds.x + bounds.width)
          expect(rowActions.y).toBeGreaterThan(center.y)
          await expectTouchTargets([close], { width: 24, height: 24 })
          await page.mouse.click(center.x, center.y)
          await expect(open).toHaveAttribute('aria-current', 'page')
          // Simulate a classic scrollbar without the page's reduced-motion rule
          // briefly transitioning the new border from Chromium's 3px default.
          await page.addStyleTag({
            content: '.session-list__scroll { transition-property: none; border-inline-end: 17px solid transparent; }',
          })
          const scroll = list.locator('.session-list__scroll')
          expect(await scroll.evaluate((element) => element.getBoundingClientRect().width - element.clientWidth)).toBe(17)
        }
        const scheduled = fixture.state.sessions[0]!
        const failed = {
          ...scheduled,
          title: 'Review the complete field guide and the scheduled recovery checklist',
          updatedAt: '2026-09-04T15:59:00.000Z',
          status: 'error' as const,
          restartRecovery: { state: 'failed' as const, detectedAt: FIXTURE_NOW },
          revision: (scheduled.revision ?? 0) + 1,
        }
        fixture.state.sessions[0] = failed
        fixture.emit({ type: 'session.upserted', session: failed })
        await expect(row.locator('.session-state')).toHaveText('Recovery failed')
        await expect(row.getByText('Tasks', { exact: true })).toHaveCount(0)
        const details = row.locator('.session-item__where')
        const origin = row.getByRole('img', { name: /^Started by schedule/ })
        await expect(details.getByText('Copilot', { exact: true })).toBeVisible()
        await expect(origin).toBeVisible()
        const text = (await row.locator('.session-item__text').boundingBox())!
        const originBox = (await origin.boundingBox())!
        expect(originBox.x + originBox.width).toBeLessThanOrEqual(text.x + text.width)
        const run = row.getByRole('link', { name: 'View run from schedule Morning field guide review' })
        const title = (await row.locator('.session-item__text > strong').boundingBox())!
        const runBox = (await run.boundingBox())!
        expect(title.y + title.height <= runBox.y || title.x + title.width <= runBox.x).toBe(true)
        const stateBox = (await row.locator('.session-state').boundingBox())!
        const time = row.locator('time')
        await expect(time).toHaveText('3:59 PM')
        expect(await time.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0)
        const timeBox = (await time.boundingBox())!
        expect(stateBox.x + stateBox.width).toBeCloseTo(timeBox.x + timeBox.width, 0)
        const minimum = viewport.hasTouch ? 44 : 32
        if (!viewport.hasTouch) {
          const folder = details.getByText('~/field-notes', { exact: true })
          const expectFolderBeforeTime = async () => {
            await expect(folder).toBeVisible()
            expect(await folder.evaluate((element) => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(1)
            const folderBox = (await folder.boundingBox())!
            expect((await time.boundingBox())!.y).toBeGreaterThanOrEqual(folderBox.y + folderBox.height)
          }
          await page.mouse.move(0, 0)
          await list.getByRole('searchbox', { name: 'Search sessions' }).focus()
          await expect(row.locator('.session-item__controls')).toHaveCSS('opacity', '0')
          await expectFolderBeforeTime()
          await expectCenteredSessionText(row, 'scheduled row at rest')
          await time.hover()
          expect(await time.evaluate((element) => element.matches(':hover'))).toBe(true)
          await expectFolderBeforeTime()
          const close = row.getByRole('button', { name: `Close ${failed.title}` })
          const controls = (await row.locator('.session-item__controls').boundingBox())!
          expect(controls.y).toBeGreaterThanOrEqual(timeBox.y + timeBox.height)
          await expectRowActionPlacement(row)
          await expectCenteredSessionText(row, 'scheduled row on hover')
          // A mouse gets the overlay's 24px actions beside the 32px run link.
          await expectTouchTargets([close], { width: 24, height: 24 })
          expect((await close.boundingBox())!.y).toBeGreaterThanOrEqual(title.y + title.height)
          await expect(row).toHaveScreenshot('desktop-v2-sessions-scheduled-row-actions.png', lockedScreenshot)
          await page.mouse.move(0, 0)
          await row.evaluate((element) => element.setAttribute('dir', 'rtl'))
          await row.locator('.session-item__open').focus()
          await page.keyboard.press('Tab')
          await expect(run).toBeFocused()
          await page.keyboard.press('Tab')
          await expect(close).toBeFocused()
          await expectRowActionPlacement(row)
          await expectFolderBeforeTime()
          await expectCenteredSessionText(row, 'scheduled RTL row with focus')
        }
        await expectTouchTargets([run], { width: minimum, height: minimum })
        await run.click()
        await expect(page.getByRole('dialog', { name: 'Scheduler', exact: true })).toBeVisible()
      } finally {
        fixture.assertHealthy()
      }
    })
  })
}

test.describe('v2-sessions narrow desktop', () => {
  test.use({ hasTouch: false })

  test('keeps fitting computer-group metadata on one line at rest', async ({ page, baseURL }) => {
    const state = createWorkspaceFixtureState()
    state.settings.values.previewFeatures = { uiV2: true }
    const session = state.sessions.find(({ id }) => id === IDLE_SESSION_ID)!
    session.cwd = '/home/demo/lab'
    session.updatedAt = '2026-09-03T11:58:00.000Z'
    const fixture = await setupWorkspaceFixture(page, { baseUrl: baseURL!, state })
    try {
      await page.goto(fixture.url)
      const resizer = page.getByRole('separator', { name: 'Resize sidebar' })
      for (let step = 0; step < 3; step++) await resizer.press('Shift+ArrowLeft')
      await expect(resizer).toHaveAttribute('aria-valuenow', '220')
      await page.addStyleTag({
        content: '.session-list__scroll { transition-property: none; border-inline-end: 17px solid transparent; }',
      })
      const list = page.getByRole('navigation', { name: 'Sessions', exact: true })
      const scroll = list.locator('.session-list__scroll')
      expect(await scroll.evaluate((el) => el.getBoundingClientRect().width - el.clientWidth)).toBe(17)
      const row = list.locator('.session-item').filter({
        has: page.getByRole('button', { name: /^Draft the weekly summary,/ }),
      })
      await row.scrollIntoViewIfNeeded()
      await page.mouse.move(0, 0)
      await expect(row.locator('.session-item__controls')).toHaveCSS('opacity', '0')
      for (const direction of ['ltr', 'rtl'] as const) {
        await list.evaluate((el, dir) => el.setAttribute('dir', dir), direction)
        const folder = (await row.getByText('~/lab', { exact: true }).boundingBox())!
        const time = (await row.getByText('Sep 3', { exact: true }).boundingBox())!
        expect.soft((await row.boundingBox())!.height, `${direction}: two-line row`).toBeLessThanOrEqual(56)
        expect.soft(folder.width, `${direction}: folder width`).toBeGreaterThanOrEqual(24)
        expect.soft(Math.abs(folder.y + folder.height / 2 - time.y - time.height / 2),
          `${direction}: time beside the folder`).toBeLessThanOrEqual(2)
        await expectCenteredSessionText(row, `220px ${direction} at rest`)
      }
    } finally {
      fixture.assertHealthy()
    }
  })

  for (const [scheduled, inCategory, sidebarWidth] of [
    [false, true, 220], [true, true, 220], [false, false, 220], [false, true, 300],
  ] as const) {
    for (const failed of [false, true]) {
      test(`keeps narrow ${inCategory ? 'category' : 'computer group'} forks readable at ${sidebarWidth}px ${scheduled ? 'with' : 'without'} Run and ${failed ? 'recovery failure' : 'idle status'}`, async ({ page, baseURL }) => {
        const { state, rows } = narrowSessionForks(scheduled, failed, inCategory)
        const fixture = await setupWorkspaceFixture(page, {
          baseUrl: baseURL!, state, sessionForks: true, scheduler: { schedules: [], runs: [] },
        })
        try {
          await page.goto(fixture.url)
          const list = page.getByRole('navigation', { name: 'Sessions', exact: true })
          const section = list.getByRole('region', { name: inCategory ? 'Category Field guide' : rows[0]!.computerName, exact: true })
          const resizer = page.getByRole('separator', { name: 'Resize sidebar' })
          if (sidebarWidth === 220) {
            for (let step = 0; step < 3; step++) await resizer.press('Shift+ArrowLeft')
            await page.addStyleTag({
              content: '.session-list__scroll { transition-property: none; border-inline-end: 17px solid transparent; }',
            })
            const scroll = list.locator('.session-list__scroll')
            expect(await scroll.evaluate((el) => el.getBoundingClientRect().width - el.clientWidth)).toBe(17)
          }
          await expect(resizer).toHaveAttribute('aria-valuenow', String(sidebarWidth))
          for (const direction of ['ltr', 'rtl'] as const) {
            await list.evaluate((el, dir) => el.setAttribute('dir', dir), direction)
            for (const [level, session] of rows.entries()) {
              const open = page.getByRole('button', { name: new RegExp(`^${session.title},`) })
              const row = section.locator('.session-item').filter({ has: open })
              const run = row.locator('.session-origin-run-link')
              const actions = row.locator('.session-item__controls')
              await expect(row.locator('.session-state')).toHaveText(failed ? 'Recovery failed' : 'Idle')
              await expect(row.locator('time')).toHaveText('11:58 AM')
              await expect(run).toHaveCount(scheduled ? 1 : 0)
              // A mouse reaches all four actions in the overlay that held three.
              await expect(actions.getByRole('button')).toHaveCount(4)
              await expect(actions.getByRole('button').last()).toHaveAccessibleName(`Fork ${session.title}`)
              for (const interaction of ['rest', 'hover', 'focus'] as const) {
                const scene = `${sidebarWidth}px ${direction}, level ${level}, ${interaction}`
                await page.mouse.move(0, 0)
                await resizer.focus()
                await row.scrollIntoViewIfNeeded()
                if (interaction === 'hover') await row.locator('.session-state').hover()
                if (interaction === 'focus') {
                  await open.focus()
                  await page.keyboard.press('Tab')
                  if (scheduled) {
                    await expect(run).toBeFocused()
                    await page.keyboard.press('Tab')
                  }
                  await expect(actions.locator('.session-item__close')).toBeFocused()
                }
                await expect(actions).toHaveCSS('opacity', interaction === 'rest' ? '0' : '1')
                const geometry = await row.evaluate((element) => {
                  const find = (selector: string) => element.querySelector(selector)!
                  const box = (node: Element) => node.getBoundingClientRect()
                  const measure = (selector: string) => {
                    const label = find(selector)
                    const range = new Range()
                    range.selectNodeContents(label)
                    const text = range.getBoundingClientRect()
                    let { left, right } = box(label)
                    for (let ancestor = label.parentElement; ancestor && ancestor !== element; ancestor = ancestor.parentElement) {
                      const style = getComputedStyle(ancestor)
                      if (style.display === 'contents' || !['hidden', 'clip'].includes(style.overflowX)) continue
                      left = Math.max(left, box(ancestor).left)
                      right = Math.min(right, box(ancestor).right)
                    }
                    return { painted: Math.max(0, Math.min(text.right, right) - Math.max(text.left, left)), width: text.width }
                  }
                  const bounds = box(element)
                  const controls = box(find('.session-item__controls'))
                  const run = element.querySelector('.session-origin-run-link')
                  const time = box(find('time'))
                  const midpoint = document.elementFromPoint(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2)
                  const overlaps = (a: DOMRect, b: DOMRect) =>
                    a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
                  const content = [...element.querySelectorAll(
                    '.session-item__text > strong, .session-item__provenance, .session-state, .session-item__identity, .session-item__computer, .session-item__cwd',
                  )].map(box)
                  return {
                    width: box(find('.session-item__text')).width,
                    title: measure('.session-item__text > strong').painted,
                    identity: measure('.session-item__identity'),
                    computer: element.querySelector('.session-item__computer') ? measure('.session-item__computer').painted : null,
                    folder: measure('.session-item__cwd').painted,
                    time: measure('time'),
                    state: measure('.session-state').painted,
                    labelsOverlap: content.some((first, index) => content.slice(index + 1).some((second) => overlaps(first, second))),
                    covered: content.some((label) => overlaps(controls, label)),
                    overlapsTime: overlaps(controls, time),
                    controlsInside: controls.left >= bounds.left && controls.right <= bounds.right,
                    runClear: !run || (!overlaps(controls, box(run)) && time.bottom <= box(run).top),
                    forkWidth: element.querySelector('.session-fork-row-icon')?.getBoundingClientRect().width ?? 0,
                    midpointOpens: find('.session-item__open').contains(midpoint),
                    midpointTarget: midpoint?.outerHTML.slice(0, 160),
                  }
                })
                expect.soft(geometry.title, `${scene}: title in ${geometry.width}px`).toBeGreaterThanOrEqual(24)
                expect.soft(geometry.state, `${scene}: status`).toBeGreaterThanOrEqual(16)
                expect.soft(geometry.identity.painted, `${scene}: provider and mode`).toBeGreaterThanOrEqual(geometry.identity.width - 1)
                if (inCategory) expect.soft(geometry.computer, `${scene}: computer`).toBeGreaterThanOrEqual(24)
                expect.soft(geometry.folder, `${scene}: folder`).toBeGreaterThanOrEqual(24)
                expect.soft(geometry.time.painted, `${scene}: time`).toBeGreaterThanOrEqual(geometry.time.width - 1)
                expect.soft(geometry.forkWidth, `${scene}: fork indicator`).toBe(level > 0 ? 14 : 0)
                expect.soft(geometry.labelsOverlap, `${scene}: labels overlap`).toBe(false)
                expect.soft(geometry.midpointOpens, `${scene}: midpoint hit ${geometry.midpointTarget ?? 'outside the viewport'}`).toBe(true)
                if (interaction !== 'rest') {
                  expect.soft(geometry.covered, `${scene}: covered labels`).toBe(false)
                  expect.soft(geometry.overlapsTime, `${scene}: time placement`).toBe(!scheduled)
                  expect.soft(geometry.controlsInside, `${scene}: actions inside the row`).toBe(true)
                  // WCAG 2.5.8: 24px targets side by side, each taking the pointer across the
                  // 24px circle centred on it (rounded corners lie outside). Probes stay 1px off
                  // a shared edge, where Chromium may round a point onto the neighbour.
                  const targets = await actions.getByRole('button').evaluateAll((elements) => elements.map((element) => {
                    const box = element.getBoundingClientRect()
                    const misses = Array.from({ length: 8 }, (_, step) => step * Math.PI / 4).filter((angle) => !element.contains(
                      document.elementFromPoint(box.x + 12 + 11 * Math.cos(angle), box.y + 12 + 11 * Math.sin(angle))))
                    return { left: box.left, right: box.right, size: `${box.width}x${box.height}`, misses: misses.length }
                  }).sort((first, second) => first.left - second.left))
                  expect.soft(targets.map(({ size }) => size), `${scene}: target sizes`).toEqual(Array(4).fill('24x24'))
                  expect.soft(targets.map(({ misses }) => misses), `${scene}: points missing each target`).toEqual([0, 0, 0, 0])
                  expect.soft(targets.slice(1).map(({ left }, index) => Math.abs(left - targets[index]!.right)),
                    `${scene}: adjacent targets`).toEqual([0, 0, 0])
                }
                if (scheduled) expect.soft(geometry.runClear, `${scene}: separate Run band`).toBe(true)
                await expectCenteredSessionText(row, scene)
              }
            }
          }
        } finally {
          fixture.assertHealthy()
        }
      })
    }
  }

  test('Read later keeps keyboard focus available for retry when the save fails', async ({ page, baseURL }) => {
    const fixture = await openScene(page, baseURL, 'v2-sessions-header')
    let finishSave!: () => void
    const pending = new Promise<void>((resolve) => { finishSave = resolve })
    try {
      await page.route('**/api/session-order/**', async (route) => {
        if (route.request().method() !== 'PUT' || route.request().postDataJSON().unread !== true) return route.fallback()
        await pending
        await route.fulfill({ status: 500, json: { error: 'Could not save' } })
      }, { times: 1 })
      const action = page.getByRole('button', { name: /^Read later: mark Plan the knowledge workspace/ })
      await action.focus()
      await page.keyboard.press('Enter')
      await expect(action).toHaveAttribute('aria-disabled', 'true')
      await expect(action).toBeFocused()
      finishSave()
      await expect(page.getByRole('alert').getByText(/^Could not mark Plan the knowledge workspace as unread:/)).toBeVisible()
      await expect(action).toBeEnabled()
      await expect(action).toBeFocused()
      await page.keyboard.press('Enter')
      await expect(page.getByRole('button', { name: /^Plan the knowledge workspace, unread,/ })).toBeFocused()
    } finally {
      finishSave()
      fixture.assertHealthy()
    }
  })

  test('Read later opens the phone list if the viewport narrows during the save', async ({ page, baseURL }) => {
    const fixture = await openScene(page, baseURL, 'v2-sessions-header')
    let finishSave!: () => void
    const pending = new Promise<void>((resolve) => { finishSave = resolve })
    try {
      await page.route('**/api/session-order/**', async (route) => {
        if (route.request().method() === 'PUT' && route.request().postDataJSON().unread === true) await pending
        await route.fallback()
      })
      const action = page.getByRole('button', { name: /^Read later: mark Plan the knowledge workspace/ })
      await action.click()
      await expect(action).toBeDisabled()
      await page.setViewportSize({ width: 390, height: 844 })
      await expect(page.locator('.v2-phone-nav')).toBeVisible()
      finishSave()
      await expect(page.getByRole('button', { name: /^Plan the knowledge workspace, unread,/ })).toBeFocused()
    } finally {
      finishSave()
      fixture.assertHealthy()
    }
  })

  test('keeps identity and folder visible in narrow rows, including category origins', async ({ page, baseURL }) => {
    const fixture = await openScene(page, baseURL, 'v2-sessions-list')
    try {
      const computerName = 'Studio computer for the complete field guide recovery review'
      await page.route('**/api/computers', (route) => route.fulfill({
        json: { computers: fixtureComputers.map((computer) =>
          computer.id === 'fixture-studio' ? { ...computer, name: computerName } : computer) },
      }))
      await page.reload()
      const resizer = page.getByRole('separator', { name: 'Resize sidebar' })
      for (let step = 0; step < 3; step++) await resizer.press('Shift+ArrowLeft')
      const list = page.getByRole('navigation', { name: 'Sessions', exact: true })
      await page.addStyleTag({
        content: '.session-list__scroll { transition-property: none; border-inline-end: 17px solid transparent; }',
      })
      const scroll = list.locator('.session-list__scroll')
      expect(await scroll.evaluate((element) => element.getBoundingClientRect().width - element.clientWidth)).toBe(17)
      const row = list.locator('.session-category__sessions .session-item').filter({
        has: page.getByText('Draft the weekly summary', { exact: true }),
      })
      const groupRow = list.locator('.session-item').filter({
        has: page.getByText('Check handbook links', { exact: true }),
      })
      const categorySession = fixture.state.sessions.find((session) => session.id === IDLE_SESSION_ID)!
      await expect(row.locator('.session-item__computer')).toHaveText(computerName)
      await expect(row.locator('.session-state > .status-dot')).toBeHidden()
      const expectTwoLines = async (scene: string, atRest: boolean) => {
        const { height, title, state, dot, details, folder, computer, time } = await row.evaluate((element) => {
          const rtl = getComputedStyle(element).direction === 'rtl'
          const box = (selector: string) => {
            const { left, right, top, bottom, height } = element.querySelector(selector)!.getBoundingClientRect()
            return { start: rtl ? -right : left, end: rtl ? -left : right, top, bottom, center: top + height / 2 }
          }
          return {
            height: element.getBoundingClientRect().height,
            title: box('.session-item__text > strong'),
            state: box('.session-state'),
            dot: box('.session-item__unread-dot'),
            details: box('.session-item__where'),
            folder: box('.session-item__cwd'),
            computer: box('.session-item__computer'),
            time: box('time'),
          }
        })
        if (atRest) {
          expect(height, scene).toBeGreaterThanOrEqual(50)
          expect(height, scene).toBeLessThanOrEqual(56)
          expect(Math.abs(folder.center - time.center), scene).toBeLessThanOrEqual(2)
        }
        expect(dot.end, scene).toBeLessThanOrEqual(title.start)
        expect(title.end, scene).toBeLessThanOrEqual(state.start)
        expect(Math.abs(state.center - title.center), scene).toBeLessThanOrEqual(2)
        expect(Math.abs(dot.center - title.center), scene).toBeLessThanOrEqual(2)
        expect(title.bottom, scene).toBeLessThanOrEqual(details.top)
        expect(Math.abs(folder.center - computer.center), scene).toBeLessThanOrEqual(2)
        expect.soft(Math.abs(state.end - time.end), scene).toBeLessThanOrEqual(1)
      }
      const expectVisibleDetails = async (target: Locator, scene: string, mode: string, actionsVisible: boolean) => {
        const identity = target.locator('.session-item__identity')
        await expect(identity).toContainText(`Copilot · ${mode}`)
        const { identityWidth, identityTextWidth, visibleText, overlap, actionOverlap, timeOverlap, midpointOpens } = await target.evaluate((element) => {
          const labels = [...element.querySelectorAll('.session-item__computer, .session-item__cwd')]
          const identity = element.querySelector('.session-item__identity')!
          const box = (node: Element) => node.getBoundingClientRect()
          const textWidth = (label: Element) => {
            const range = new Range()
            range.selectNodeContents(label)
            const text = range.getBoundingClientRect()
            const bounds = box(label)
            return Math.max(0, Math.min(text.right, bounds.right) - Math.max(text.left, bounds.left))
          }
          const intersects = (a: DOMRect, b: DOMRect) =>
            a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
          const labelsWithoutTime = [...labels, ...element.querySelectorAll('.session-item__identity, .session-origin-badge')].map(box)
          const time = box(element.querySelector('time')!)
          const controls = box(element.querySelector('.session-item__controls')!)
          const boxes = [...labelsWithoutTime, time]
          const bounds = box(element)
          const midpoint = document.elementFromPoint(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2)
          return {
            identityWidth: identity.clientWidth,
            identityTextWidth: identity.scrollWidth,
            visibleText: labels.map((label) => ({ name: label.className, width: textWidth(label) })),
            overlap: boxes.some((first, index) => boxes.slice(index + 1).some((second) => intersects(first, second))),
            actionOverlap: [...labelsWithoutTime, ...[...element.querySelectorAll('.session-state, .session-item__text > strong')].map(box)]
              .some((label) => intersects(controls, label)),
            timeOverlap: intersects(controls, time),
            midpointOpens: element.querySelector('.session-item__open')!.contains(midpoint),
          }
        })
        expect.soft(identityWidth, `${scene}: provider and mode`).toBeGreaterThan(0)
        expect.soft(identityTextWidth, `${scene}: identity text clipped`).toBeLessThanOrEqual(identityWidth + 1)
        for (const { name, width } of visibleText) expect.soft(width, `${scene}: ${name}`).toBeGreaterThanOrEqual(24)
        expect.soft(overlap, `${scene}: metadata overlap`).toBe(false)
        expect.soft(midpointOpens, `${scene}: row midpoint opens`).toBe(true)
        if (actionsVisible) {
          expect.soft(actionOverlap, `${scene}: controls overlap with labels`).toBe(false)
          expect.soft(timeOverlap, `${scene}: controls share time slot`).toBe(true)
        }
      }
      for (const width of [220, 300]) {
        if (width === 300) {
          for (const key of ['Shift+ArrowRight', 'Shift+ArrowRight', 'ArrowRight', 'ArrowRight']) {
            await resizer.press(key)
          }
        }
        await expect(resizer).toHaveAttribute('aria-valuenow', String(width))
        for (const kind of ['group', 'category', 'category with origin'] as const) {
          const target = kind === 'group' ? groupRow : row
          if (kind !== 'group') {
            const session = {
              ...categorySession,
              provenance: kind === 'category' ? categorySession.provenance : { origin: 'manager' as const },
              revision: (categorySession.revision ?? 0) + (width === 220 ? 1 : 3) + (kind === 'category' ? 0 : 1),
            }
            fixture.emit({ type: 'session.upserted', session })
            const origin = row.locator('.session-origin-badge')
            if (kind === 'category') await expect(origin).toHaveCount(0)
            else await expect(origin).toBeVisible()
            await expect(row.locator('.session-origin-run-link')).toHaveCount(0)
          }
          const actions = target.locator('.session-item__controls')
          for (const direction of ['ltr', 'rtl']) {
            await list.evaluate((element, dir) => element.setAttribute('dir', dir), direction)
            const scene = `${width}px ${direction} ${kind}`
            for (const interaction of ['rest', 'hover', 'focus'] as const) {
              await page.mouse.move(0, 0)
              await resizer.focus()
              if (interaction === 'hover') await target.locator('.session-item__text > strong').hover()
              if (interaction === 'focus') {
                await target.locator('.session-item__open').focus()
                await page.keyboard.press('Tab')
                await expect(actions.locator('.session-item__close')).toBeFocused()
              }
              await expect(actions).toHaveCSS('opacity', interaction === 'rest' ? '0' : '1')
              if (kind !== 'group') await expectTwoLines(scene, interaction === 'rest')
              await expectVisibleDetails(target, `${scene} ${interaction}`, kind === 'group' ? 'tmux' : 'SDK', interaction !== 'rest')
            }
          }
        }
      }
    } finally {
      fixture.assertHealthy()
    }
  })

  test('opens the row from its center even after hover controls appear', async ({ page, baseURL }) => {
    const fixture = await openScene(page, baseURL, 'v2-sessions-list')
    try {
      const resizer = page.getByRole('separator', { name: 'Resize sidebar' })
      for (let step = 0; step < 3; step++) await resizer.press('Shift+ArrowLeft')
      await expect(resizer).toHaveAttribute('aria-valuenow', '220')
      const row = page.locator('.session-item').filter({
        has: page.getByText('Review session recovery', { exact: true }),
      })
      const actions = row.locator('.session-item__controls')
      const close = actions.getByRole('button', { name: 'Close Review session recovery' })
      const hide = actions.getByRole('button', { name: 'Hide Review session recovery from the list' })
      const unread = actions.getByRole('button', { name: /^Mark Review session recovery as (unread|read)$/ })
      const time = row.locator('time')
      await expect(time).toHaveAttribute('title', /^Last activity:/)
      const lastActivity = await time.getAttribute('title')
      const state = row.locator('.session-state')
      await state.hover()
      expect(await state.evaluate((element) => element.matches(':hover'))).toBe(true)
      await expect(actions).toHaveCSS('opacity', '1')
      expect((await state.getAttribute('title'))?.split('\n')).toContain(lastActivity)
      await expect(row.locator('.session-item__open')).not.toHaveAccessibleName(/Last activity:/)
      const box = (await row.boundingBox())!
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
      await expectRowActionPlacement(row)
      await expectTouchTargets([close, hide, unread], { width: 24, height: 24 })
      await expect(row).toHaveScreenshot('desktop-v2-sessions-row-actions.png', lockedScreenshot)
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
      await expect(page.locator('.conversation-header')).toContainText('Review session recovery')
      await expect(page.getByRole('dialog', { name: /^Close session/ })).toHaveCount(0)
      await page.mouse.move(0, 0)
      await page.getByRole('searchbox', { name: 'Search sessions' }).focus()
      await expect(actions).toHaveCSS('opacity', '0')
      await row.evaluate((element) => element.setAttribute('dir', 'rtl'))
      await row.locator('.session-item__open').focus()
      for (const action of [close, hide, unread]) {
        await page.keyboard.press('Tab')
        await expect(action).toBeFocused()
        await expectRowActionPlacement(row)
      }
    } finally {
      fixture.assertHealthy()
    }
  })

  test('keeps all three starting dots clear of the title in both directions', async ({ page, baseURL }) => {
    const fixture = await openScene(page, baseURL, 'v2-sessions-list')
    let finishCreation!: () => void
    const creationReady = new Promise<void>((resolve) => { finishCreation = resolve })
    try {
      await page.route((url) => /^\/api\/computers\/[^/]+\/sessions$/.test(url.pathname), async (route) => {
        if (route.request().method() === 'POST') await creationReady
        await route.fallback()
      })
      const list = page.getByRole('navigation', { name: 'Sessions', exact: true })
      await list.getByRole('button', { name: 'New session', exact: true }).click()
      await page.getByRole('dialog', { name: 'New session', exact: true })
        .getByRole('button', { name: 'Create session', exact: true }).click()
      const row = list.locator('.session-item--creating')
      const title = row.getByText('Creating session', { exact: true })
      const dots = row.locator('.session-creation-dots')
      await expect(dots.locator('i')).toHaveCount(3)
      for (const direction of ['ltr', 'rtl'] as const) {
        await row.evaluate((element, dir) => element.setAttribute('dir', dir), direction)
        for (const interaction of ['rest', 'hover', 'focus'] as const) {
          await page.mouse.move(0, 0)
          await list.getByRole('searchbox', { name: 'Search sessions' }).focus()
          if (interaction === 'hover') await title.hover()
          if (interaction === 'focus') await row.getByRole('button').focus()
          const titleBox = (await title.boundingBox())!
          const dotsBox = (await dots.boundingBox())!
          const gap = direction === 'ltr' ? titleBox.x - dotsBox.x - dotsBox.width : dotsBox.x - titleBox.x - titleBox.width
          expect.soft(gap, `${direction} ${interaction}: starting dots and title`).toBeGreaterThanOrEqual(0)
        }
      }
    } finally {
      finishCreation()
      fixture.assertHealthy()
    }
  })
})

test.describe('v2-sessions without a selection', () => {
  test.use({ viewport: phone.viewport, isMobile: phone.isMobile, hasTouch: phone.hasTouch })

  test('keeps the empty header message in a readable column', async ({ page, baseURL }) => {
    const fixture = await openScene(page, baseURL, 'v2-sessions-header')
    try {
      // Keep the fixture's read routes available for in-flight fallback reads
      // while the browser processes the removals.
      for (const { computerId, id } of fixture.state.sessions) {
        fixture.emit({ type: 'session.removed', computerId, sessionId: id })
      }
      const message = page.locator('.conversation-header').getByText('Ready when you are', { exact: true })
      await expect(message).toBeVisible()
      expect(await message.evaluate((element) => element.clientWidth)).toBeGreaterThanOrEqual(
        await message.evaluate((element) => element.scrollWidth),
      )
    } finally {
      fixture.assertHealthy()
    }
  })
})

for (const name of ['v2-sessions-list', 'v2-sessions-list-light'] as const) {
  test.describe(`${name} on a fine pointer`, () => {
    test.use({ hasTouch: false })
    test('keeps contrast and selected hover treatment in all accents', async ({ page, baseURL }) => {
      const fixture = await openScene(page, baseURL, name)
      try {
        const list = page.getByRole('navigation', { name: 'Sessions', exact: true })
        const shell = page.locator('.app-shell[data-ui="v2"]')
        const header = page.locator('.conversation-header')
        const activeRow = list.locator('.session-item--active')
        await expect(activeRow).toHaveCSS('outline-style', 'solid')
        await expect(activeRow).toHaveCSS('outline-offset', '-2px')
        const filter = list.getByRole('button', { name: 'All' })
        await list.getByRole('searchbox', { name: 'Search sessions' }).focus()
        const working = list.getByText('Working', { exact: true }).and(list.locator('.session-state'))
        await expect(working).toBeVisible()
        for (const accent of accentSettings) {
          await shell.evaluate((element, value) => element.setAttribute('data-accent-theme', value), accent)
          expect(await working.evaluate(paintedContrast), `${accent}: Working text`).toBeGreaterThanOrEqual(4.5)
        }
        const taskIndex = fixture.state.sessions.findIndex((entry) => entry.id === BACKGROUND_SESSION_ID)
        const taskSession = fixture.state.sessions[taskIndex]!
        const failed = { ...taskSession, status: 'error' as const, revision: (taskSession.revision ?? 0) + 1 }
        fixture.state.sessions[taskIndex] = failed
        fixture.emit({ type: 'session.upserted', session: failed })
        const labels = [
          activeRow.locator('.session-item__provider'), activeRow.locator('time'),
          list.locator('.computer-session-group__state--offline'),
          list.getByText('Permission', { exact: true }),
          list.getByText('Error', { exact: true }),
          header.locator('.conversation-header__provider'),
          header.getByRole('button', { name: 'Browse current session folder' }),
          header.getByText('Idle', { exact: true }),
        ]
        for (const accent of accentSettings) {
          await shell.evaluate((element, value) => element.setAttribute('data-accent-theme', value), accent)
          const ratios = await Promise.all(labels.map((label) => label.evaluate(paintedContrast)))
          expect(Math.min(...ratios), `${name} ${accent}: ${ratios.join(', ')}`).toBeGreaterThanOrEqual(4.5)
          expect(await activeRow.evaluate(paintedContrast, 'outlineColor' as const), `${accent}: selected row edge`).toBeGreaterThanOrEqual(3)
          expect(await filter.evaluate(paintedContrast, 'borderTopColor' as const), accent).toBeGreaterThanOrEqual(3)
          await filter.focus()
          await expect(filter).toHaveCSS('outline-style', 'solid')
          expect(await filter.evaluate(paintedContrast, 'outlineColor' as const), accent).toBeGreaterThanOrEqual(3)
          await list.getByRole('searchbox', { name: 'Search sessions' }).focus()
          const dot = list.locator('.computer-session-group__state--online .status-dot').first()
          expect(await dot.evaluate(paintedContrast, 'backgroundColor' as const), accent).toBeGreaterThanOrEqual(3)
        }
        // A selected session that failed keeps its Error label readable on the selected tint.
        const selectedIndex = fixture.state.sessions.findIndex((entry) => entry.id === SELECTED_SESSION_ID)
        const selected = fixture.state.sessions[selectedIndex]!
        const failedSelected = { ...selected, status: 'error' as const, revision: (selected.revision ?? 0) + 1 }
        fixture.state.sessions[selectedIndex] = failedSelected
        fixture.emit({ type: 'session.upserted', session: failedSelected })
        const selectedError = activeRow.getByText('Error', { exact: true })
        await expect(selectedError).toBeVisible()
        for (const accent of accentSettings) {
          await shell.evaluate((element, value) => element.setAttribute('data-accent-theme', value), accent)
          expect(await selectedError.evaluate(paintedContrast), `${name} ${accent}: selected Error`).toBeGreaterThanOrEqual(4.5)
        }
        const selectedTint = await activeRow.evaluate((row) => getComputedStyle(row).backgroundColor)
        const actions = activeRow.locator('.session-item__controls')
        await expect(actions).toHaveCSS('opacity', '0')
        await activeRow.hover()
        await expect(actions).toHaveCSS('opacity', '1')
        await expect(activeRow.locator('.session-item__hide')).toHaveCSS('opacity', '1')
        await expect(activeRow).toHaveCSS('background-color', selectedTint)
      } finally {
        fixture.assertHealthy()
      }
    })
  })
}

// §11 asks for 40px targets on a phone. The queue grip stays narrow beside the
// message it drags but is as tall as the row's buttons, and the header folder
// keeps its size as text while the line around it answers a touch.
test.describe('phone touch targets', () => {
  test.use({ viewport: phone.viewport, isMobile: phone.isMobile, hasTouch: phone.hasTouch })

  test('queued prompt controls and grips', async ({ page, baseURL }) => {
    const fixture = await openScene(page, baseURL, 'composer-busy-queue')
    try {
      const queue = page.getByRole('region', { name: 'Queued prompts' })
      for (const index of [1, 2]) {
        await expectTouchTargets([
          queue.getByRole('button', { name: `Edit queued prompt ${index}`, exact: true }),
          queue.getByRole('button', { name: `Remove queued prompt ${index}`, exact: true }),
        ])
        await expectTouchTargets([queue.getByRole('button', { name: `Reorder queued prompt ${index}`, exact: true })],
          { width: 16, height: 40 })
      }
      await assertNoHorizontalOverflow(page)
    } finally { fixture.assertHealthy() }
  })

  test('recording strip', async ({ page, baseURL }) => {
    await mockMicrophone(page)
    const fixture = await openScene(page, baseURL, 'conversation')
    try {
      await page.getByRole('button', { name: 'Start microphone recording', exact: true }).click()
      const strip = page.locator('.composer > .recording-panel')
      await expect(strip).toContainText(/Recording \d+:\d\d/)
      await expectTouchTargets([
        strip.getByRole('button', { name: 'Cancel', exact: true }),
        strip.getByRole('button', { name: 'Stop & transcribe', exact: true }),
      ])
    } finally { fixture.assertHealthy() }
  })

  test("Oracle's mode and model", async ({ page, baseURL }) => {
    const fixture = await openScene(page, baseURL, 'oracle-panel')
    try {
      const oracle = page.locator('#oracle-panel')
      const mode = oracle.getByRole('group', { name: 'Oracle mode', exact: true })
      await expectTouchTargets([
        mode.getByRole('button', { name: 'Ask', exact: true }),
        mode.getByRole('button', { name: 'Delegate', exact: true }),
        oracle.getByRole('button', { name: /^Oracle model:/ }),
      ])
    } finally { fixture.assertHealthy() }
  })

  test("the tasks sheet's Close beside its wrapping title", async ({ page, baseURL }) => {
    const fixture = await openScene(page, baseURL, 'background-tasks-sheet')
    try {
      await expectTouchTargets([
        page.getByRole('dialog', { name: /^Background tasks · / }).getByRole('button', { name: 'Close', exact: true }),
      ])
    } finally { fixture.assertHealthy() }
  })

  test('Knowledge breadcrumbs in the reader and the folder tree', async ({ page, baseURL }) => {
    // A one-letter folder makes the narrowest crumb.
    const state = createWorkspaceFixtureState()
    state.roots.find((root) => root.id === KNOWLEDGE_ROOT_ID)!.name = 'a'
    const fixture = await setupWorkspaceFixture(page, { baseUrl: baseURL!, knowledgeMode: 'hidden', state })
    try {
      await page.goto(fixture.url)
      await page.getByRole('button', { name: 'Session knowledge', exact: true }).click()
      const knowledge = page.getByRole('complementary', { name: 'Session knowledge', exact: true })
      await expect(knowledge.getByRole('heading', { name: KNOWLEDGE_DOCUMENT_TITLE, exact: true })).toBeVisible()
      const reader = knowledge.getByRole('navigation', { name: 'Knowledge breadcrumb', exact: true })
      await expect(reader.getByRole('button', { name: 'a', exact: true })).toBeVisible()
      await expectTouchTargets(await reader.getByRole('button').filter({ visible: true }).all())
      await knowledge.getByRole('button', { name: /^(Show files|Back to files)$/ }).click()
      // The folder tree is the sidebar's Knowledge view, a drawer on a phone.
      const folder = page.getByRole('group', { name: 'Knowledge folder', exact: true })
      await expect(folder.getByRole('button', { name: 'handbook', exact: true })).toBeVisible()
      await expect(folder.getByRole('button', { name: 'a', exact: true })).toBeVisible()
      await expectTouchTargets(await folder.getByRole('button').all())
    } finally { fixture.assertHealthy() }
  })

  test("the header folder, down to a home folder's ~/", async ({ page, baseURL }) => {
    const fixture = await openScene(page, baseURL, 'conversation')
    try {
      const folder = page.getByRole('button', { name: 'Browse current session folder', exact: true })
      await expectTouchTargets([folder])
      const session = fixture.state.sessions.find((entry) => entry.id === SELECTED_SESSION_ID)!
      session.cwd = '/home/demo'
      session.revision = (session.revision ?? 0) + 1
      fixture.emit({ type: 'session.upserted', session })
      await expect(folder).toHaveText('~/')
      await expectTouchTargets([folder])
    } finally { fixture.assertHealthy() }
  })

  test('Scroll to latest', async ({ page, baseURL }) => {
    const fixture = await openScene(page, baseURL, 'conversation-tool-rows')
    try {
      await page.getByRole('button', { name: /^Completed: Bash/ }).first().tap()
      await expect(page.getByRole('button', { name: 'Copy output' }).first()).toBeVisible()
      await page.locator('.timeline').evaluate((timeline) => { timeline.scrollTop = 0 })
      await expectTouchTargets([page.getByRole('button', { name: 'Scroll to latest', exact: true })])
    } finally { fixture.assertHealthy() }
  })

  test('the All filter', async ({ page, baseURL }) => {
    const fixture = await openScene(page, baseURL, 'session-list')
    try {
      await expectTouchTargets([page.getByRole('group', { name: 'Filter sessions', exact: true })
        .getByRole('button', { name: 'All', exact: true })])
    } finally { fixture.assertHealthy() }
  })

  test('the new-session tabs', async ({ page, baseURL }) => {
    const fixture = await openScene(page, baseURL, 'new-session-dialog')
    try {
      await expectTouchTargets(await page.getByRole('tablist', { name: 'Session type', exact: true }).getByRole('tab').all())
    } finally { fixture.assertHealthy() }
  })
})

const LONG_ROW_TITLE = 'Collect the review notes and the handbook drafts nobody has opened yet'
const LONG_TASKS_TITLE = 'Audit the release links across every handbook chapter and the archive'
/** Titles too long for one line in any row. */
const longTitles = new Set([
  LONG_ROW_TITLE, LONG_TASKS_TITLE, 'Review the complete field guide and the scheduled recovery checklist',
])

/**
 * Rows with short titles and titles too long for one line, each with and
 * without the Tasks label, besides an unread row and a listed hidden one,
 * whose controls read Mark as read and Show.
 */
function sessionRowsState() {
  const state = createWorkspaceFixtureState()
  const idle = state.sessions.find((session) => session.id === IDLE_SESSION_ID)!
  const tasks = state.sessions.find((session) => session.id === BACKGROUND_SESSION_ID)!
  const notes = { ...structuredClone(idle), id: 'fixture-collect-notes', title: LONG_ROW_TITLE }
  const audit = { ...structuredClone(tasks), id: 'fixture-audit-links', title: LONG_TASKS_TITLE }
  state.sessions.push(notes, audit)
  state.sessionOrder.order['fixture-studio'].push(`fixture-studio:${notes.id}`)
  state.sessionOrder.order['fixture-build'].push(`fixture-build:${audit.id}`)
  state.sessionOrder.unread = [`fixture-studio:${IDLE_SESSION_ID}`]
  state.sessionOrder.hidden = [`fixture-studio:${notes.id}`]
  state.sessionOrder.showHidden = true
  return state
}

/** A session row's controls, and the box, content and other parts of the row around them. */
function sessionRowLayout(row: Element) {
  const rect = (element: Element) => {
    const { left, right, top, bottom, width, height } = element.getBoundingClientRect()
    return { left, right, top, bottom, width, height }
  }
  const control = (name: RegExp) => {
    const button = [...row.querySelectorAll('button')].find((each) => name.test(each.getAttribute('aria-label') ?? ''))
    if (!button) throw new Error(`No ${name} control in the row`)
    return rect(button)
  }
  const style = getComputedStyle(row)
  const px = (property: string) => Number.parseFloat(style.getPropertyValue(property))
  const box = rect(row)
  const title = row.querySelector('.session-item__text > strong')!
  return {
    title: title.textContent ?? '',
    lines: Math.round(title.getBoundingClientRect().height / Number.parseFloat(getComputedStyle(title).lineHeight)),
    // Cut short with an ellipsis rather than wrapped.
    clipped: title.scrollWidth > title.clientWidth && getComputedStyle(title).textOverflow === 'ellipsis',
    borders: px('border-top-width') + px('border-bottom-width'),
    row: box,
    content: {
      top: box.top + px('border-top-width') + px('padding-top'),
      bottom: box.bottom - px('border-bottom-width') - px('padding-bottom'),
    },
    // The tallest of what the row lays out besides its controls.
    rest: Math.max(...[...row.querySelectorAll(':scope > .drag-handle, :scope > .session-item__body')]
      .map((part) => part.getBoundingClientRect().height)),
    parts: [...row.querySelectorAll('.drag-handle, .session-item__text, .session-item__tasks, .session-origin-run-link')]
      .map(rect),
    close: control(/^Close /),
    hide: control(/^(Hide|Show) /),
    read: control(/^Mark .+ as (read|unread)$/),
  }
}

/**
 * Where a row's badges, title text and folder line start, the middle of the
 * title's line, its unread dot, and where the gutter for that dot begins:
 * past the row's border and the room it keeps for a starting session's mark.
 */
function sessionRowText(row: Element) {
  const title = row.querySelector('.session-item__text > strong')!
  const walker = document.createTreeWalker(title, NodeFilter.SHOW_TEXT)
  let node = walker.nextNode()
  while (node && !node.textContent?.trim()) node = walker.nextNode()
  const range = document.createRange()
  range.selectNodeContents(node!)
  const line = range.getClientRects()[0]
  const left = (selector: string) => row.querySelector(selector)!.getBoundingClientRect().left
  const dot = row.querySelector('.session-item__unread-dot')?.getBoundingClientRect()
  const style = getComputedStyle(row)
  return {
    name: title.textContent ?? '',
    badges: left('.session-item__badges > :first-child'),
    title: line.left,
    titleMiddle: (line.top + line.bottom) / 2,
    folder: left('.session-item__where > :first-child'),
    gutter: row.getBoundingClientRect().left + Number.parseFloat(style.getPropertyValue('--session-bar')),
    dot: dot ? { left: dot.left, right: dot.right, top: dot.top, bottom: dot.bottom } : undefined,
  }
}

/** The rows of `sessionRowsState`, in the list a phone opens first. */
async function openSessionRows(page: Page, baseURL: string, touch: boolean) {
  const fixture = await setupWorkspaceFixture(page, {
    baseUrl: baseURL,
    knowledgeMode: 'hidden',
    state: sessionRowsState(),
    taskSnapshots: { 'fixture-build:fixture-audit-links': fixtureBackgroundTasks[BACKGROUND_SESSION_ID] },
  })
  await page.goto(fixture.url)
  if (touch) await page.getByRole('button', { name: 'Open sessions', exact: true }).click()
  return fixture
}

/** How far the list's first session sits below its top, and how tall each control above it is. */
function sessionListChrome(nav: Element) {
  const heights = (selector: string) => [...nav.querySelectorAll(selector)].map((element) => element.getBoundingClientRect().height)
  return {
    chrome: nav.querySelector('.session-item')!.getBoundingClientRect().top - nav.getBoundingClientRect().top,
    controls: {
      'header buttons': heights('.session-list__actions > button'),
      order: heights('.session-sort select'),
      search: heights('.session-search'),
      filters: heights('.session-filter'),
      'New category': heights('.session-categories__new'),
      'category toggles': heights('.session-category__toggle'),
      'category menus': heights('.session-category__menu-button'),
      'more sessions': heights('.session-category__more'),
    },
  }
}

/** Each control's height above the sessions, which tightening the chrome leaves alone. */
const chromeTargets = {
  desktop: {
    'header buttons': 30, order: 36, search: 36, filters: 32,
    'New category': 28, 'category toggles': 30, 'category menus': 28, 'more sessions': 28,
  },
  phone: {
    'header buttons': 44, order: 40, search: 44, filters: 40,
    'New category': 40, 'category toggles': 40, 'category menus': 40, 'more sessions': 40,
  },
}

/** The most room above the first session (#700): 199/154px on a desktop and 249/188px on a phone before. */
const chromeBudget = {
  desktop: { 'session-list': 180, 'session-categories': 147 },
  phone: { 'session-list': 230, 'session-categories': 181 },
}

for (const viewport of [uiViewports[0], phone]) {
  test.describe(`queued prompts ${viewport.name}`, () => {
    test.use({ viewport: viewport.viewport, isMobile: viewport.isMobile, hasTouch: viewport.hasTouch })

    test('centre each grip in its handle', async ({ page, baseURL }) => {
      const fixture = await openScene(page, baseURL, 'composer-busy-queue')
      try {
        const offsets = await page.locator('.queued-prompt > .drag-handle').evaluateAll((handles) => handles.map((handle) => {
          const box = handle.getBoundingClientRect()
          const grip = handle.querySelector('svg')!.getBoundingClientRect()
          return {
            x: grip.left + grip.width / 2 - (box.left + box.width / 2),
            y: grip.top + grip.height / 2 - (box.top + box.height / 2),
          }
        }))
        expect(offsets).toHaveLength(2)
        for (const offset of offsets) {
          expect(Math.abs(offset.x), 'horizontal offset').toBeLessThanOrEqual(1)
          expect(Math.abs(offset.y), 'vertical offset').toBeLessThanOrEqual(1)
        }
      } finally { fixture.assertHealthy() }
    })

    for (const name of ['composer-busy-queue', 'composer-busy-queue-light'] as const) {
      test(`keep queued text at 4.5:1 and the Stop icon at 3:1 in ${name.endsWith('-light') ? 'light' : 'graphite'}`, async ({ page, baseURL }) => {
        const fixture = await openScene(page, baseURL, name)
        try {
          const queue = page.getByRole('region', { name: 'Queued prompts' })
          const text = [...await queue.locator('header > *').all(), ...await queue.locator('.queued-prompt > span:nth-child(2)').all()]
          expect(text).toHaveLength(4)
          for (const line of text) {
            expect(await line.evaluate(paintedContrast), await line.textContent() ?? '').toBeGreaterThanOrEqual(4.5)
          }
          const stop = page.getByRole('button', { name: 'Stop response', exact: true }).locator('svg')
          expect(await stop.evaluate(paintedContrast), 'Stop icon').toBeGreaterThanOrEqual(3)
          // A message waiting to steer the running turn is labelled in the task colour.
          const session = fixture.state.sessions.find((entry) => entry.id === SELECTED_SESSION_ID)!
          session.queuedPrompts![0].steer = true
          session.revision = (session.revision ?? 0) + 1
          fixture.emit({ type: 'session.upserted', session })
          const steer = page.locator('.queued-prompt__steer')
          await expect(steer).toBeVisible()
          expect(await steer.evaluate(paintedContrast), 'Steer label').toBeGreaterThanOrEqual(4.5)
        } finally { fixture.assertHealthy() }
      })

      test(`keep Save to queue at 4.5:1 while a queued prompt is rewritten in ${name.endsWith('-light') ? 'light' : 'graphite'}`, async ({ page, baseURL }) => {
        const fixture = await openScene(page, baseURL, name)
        try {
          await page.getByRole('button', { name: 'Edit queued prompt 1', exact: true }).click()
          const save = page.getByRole('button', { name: 'Save to queue', exact: true })
          await expect(save).toBeEnabled()
          expect(await save.evaluate(paintedContrast)).toBeGreaterThanOrEqual(4.5)
        } finally { fixture.assertHealthy() }
      })
    }
  })

  test.describe(`recording strip ${viewport.name}`, () => {
    test.use({ viewport: viewport.viewport, isMobile: viewport.isMobile, hasTouch: viewport.hasTouch })

    test('sits inside the composer, inset like the buttons it replaces', async ({ page, baseURL }) => {
      await mockMicrophone(page)
      const fixture = await openScene(page, baseURL, 'conversation')
      try {
        // A fixed clock holds the strip's timer at 0:00 for the lock.
        await page.clock.setFixedTime(await page.evaluate(() => Date.now()))
        await page.getByRole('button', { name: 'Start microphone recording', exact: true }).click()
        await expect(page.locator('.composer > .recording-panel')).toContainText('Recording 0:00')
        const layout = await page.locator('.composer').evaluate((composer) => {
          const outer = composer.getBoundingClientRect()
          const frame = getComputedStyle(composer)
          const strip = composer.querySelector(':scope > .recording-panel')!
          const box = strip.getBoundingClientRect()
          const own = getComputedStyle(strip)
          return {
            border: [own.borderTopWidth, own.borderRightWidth, own.borderBottomWidth, own.borderLeftWidth],
            left: box.left - outer.left - parseFloat(frame.borderLeftWidth),
            right: outer.right - parseFloat(frame.borderRightWidth) - box.right,
            bottom: outer.bottom - parseFloat(frame.borderBottomWidth) - box.bottom,
          }
        })
        // No border of its own along the composer's, so no doubled edge.
        expect(layout.border).toEqual(['0px', '0px', '0px', '0px'])
        for (const side of ['left', 'right', 'bottom'] as const) {
          expect(layout[side], `${side} inset`).toBeGreaterThanOrEqual(5.5)
        }
        await assertNoHorizontalOverflow(page)
        await expect(page.locator('.composer-area')).toHaveScreenshot(`${viewport.name}-composer-recording.png`, lockedScreenshot)
      } finally { fixture.assertHealthy() }
    })

    // The strip takes over the buttons' element, so a transition, even a
    // reduced-motion one, would keep their margin in the frame of the swap (#986).
    test('has its inset in the frame it replaces the buttons', async ({ page, baseURL }) => {
      type Probe = Window & { stripInset?: Promise<number> }
      await mockMicrophone(page)
      const fixture = await openScene(page, baseURL, 'conversation')
      try {
        await page.locator('.composer').evaluate((composer) => {
          (window as Probe).stripInset = new Promise((resolve) => {
            // A mutation callback runs before the browser draws the next frame.
            const observer = new MutationObserver(() => {
              const strip = composer.querySelector(':scope > .recording-panel')
              if (!strip) return
              observer.disconnect()
              resolve(strip.getBoundingClientRect().left - composer.getBoundingClientRect().left
                - parseFloat(getComputedStyle(composer).borderLeftWidth))
            })
            observer.observe(composer, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] })
          })
        })
        await page.getByRole('button', { name: 'Start microphone recording', exact: true }).click()
        expect(await page.evaluate(() => (window as Probe).stripInset!)).toBeGreaterThanOrEqual(5.5)
      } finally { fixture.assertHealthy() }
    })
  })

  test.describe(`session rows ${viewport.name}`, () => {
    test.use({ viewport: viewport.viewport, isMobile: viewport.isMobile, hasTouch: viewport.hasTouch })

    // A schedule-origin row gives its Tasks label a cell of its own beside the
    // text, so it is checked as well as a plain row.
    for (const [scene, title] of [
      ['session-list', 'Check handbook links'],
      ['session-origin-tasks', 'Review the complete field guide and the scheduled recovery checklist'],
    ] as const) {
      test(`keep the Tasks label on the badges line and its target inside a ${scene === 'session-list' ? 'plain' : 'schedule-origin'} row`, async ({ page, baseURL }) => {
        const fixture = await openScene(page, baseURL, scene)
        try {
          const tasks = page.getByRole('navigation', { name: 'Sessions', exact: true })
            .getByRole('button', { name: `View background tasks for ${title}`, exact: true })
          await tasks.scrollIntoViewIfNeeded()
          const offset = await tasks.evaluate((button) => {
            const label = document.createRange()
            label.selectNodeContents(button.lastChild!)
            const text = label.getBoundingClientRect()
            const badge = button.parentElement!.querySelector('.provider-badge')!.getBoundingClientRect()
            return (text.top + text.bottom) / 2 - (badge.top + badge.bottom) / 2
          })
          expect(Math.abs(offset), 'Tasks label below its badges line').toBeLessThanOrEqual(1)
          // Its target takes no touch meant for the row above or below.
          const extent = await tasks.evaluate(touchExtent)
          const row = await tasks.evaluate((button) => {
            const box = button.closest('.session-item')!.getBoundingClientRect()
            return { top: box.top, bottom: box.bottom }
          })
          expect(extent.top, 'Tasks target above its row').toBeGreaterThanOrEqual(row.top)
          expect(extent.bottom, 'Tasks target below its row').toBeLessThanOrEqual(row.bottom)
          if (viewport.hasTouch) expect(extent.height, 'Tasks target height').toBeGreaterThanOrEqual(40)
        } finally { fixture.assertHealthy() }
      })
    }

    // #700: every row keeps a gutter for the unread dot, so a title, its
    // badges and its folder start at one x whether it is read or not, in a
    // computer's group, an open category and a closed one's summary.
    for (const setup of ['computer groups', 'categories'] as const) {
      test(`start every row's text at one x past the unread gutter in ${setup}`, async ({ page, baseURL }) => {
        const fixture = setup === 'categories'
          ? await openScene(page, baseURL, 'session-categories')
          : await openSessionRows(page, baseURL!, viewport.hasTouch)
        try {
          const items = page.getByRole('navigation', { name: 'Sessions', exact: true }).locator('.session-item')
          await expect(items.first()).toBeVisible()
          const rows: ReturnType<typeof sessionRowText>[] = []
          for (const item of await items.all()) rows.push(await item.evaluate(sessionRowText))
          expect(rows.length, 'rows').toBeGreaterThan(3)
          const x = rows[0].badges
          for (const row of rows) {
            for (const part of ['badges', 'title', 'folder'] as const) {
              expect(Math.abs(row[part] - x), `${row.name}: ${part} in line`).toBeLessThanOrEqual(0.5)
            }
          }
          const unread = rows.filter((row) => row.dot)
          expect(unread.map((row) => row.name)).toEqual(['Draft the weekly summary'])
          for (const { name, dot, gutter, titleMiddle } of unread) {
            // Clear of the bar and the text, centred between them, on the title's line.
            expect(dot!.left - gutter, `${name}: dot clear of the bar`).toBeGreaterThanOrEqual(2)
            expect(x - dot!.right, `${name}: dot clear of the text`).toBeGreaterThanOrEqual(2)
            expect(Math.abs((dot!.left + dot!.right) / 2 - (gutter + x) / 2), `${name}: dot centred in the gutter`)
              .toBeLessThanOrEqual(0.5)
            expect(Math.abs((dot!.top + dot!.bottom) / 2 - titleMiddle), `${name}: dot on the title's line`)
              .toBeLessThanOrEqual(1)
          }
        } finally { fixture.assertHealthy() }
      })
    }

    for (const scene of ['session-list', 'session-categories'] as const) {
      // Rows, categories and the rule under them share the search box's edges,
      // whether or not a scrollbar takes room beside them.
      test(`line the rows, categories and their rule up with the search box in ${scene}`, async ({ page, baseURL }) => {
        const fixture = await openScene(page, baseURL, scene)
        try {
          const layout = await page.getByRole('navigation', { name: 'Sessions', exact: true }).evaluate((nav) => {
            const sides = (element: Element) => {
              const box = element.getBoundingClientRect()
              return { left: box.left, right: box.right }
            }
            const scroll = nav.querySelector<HTMLElement>('.session-list__scroll')!
            return {
              search: sides(nav.querySelector('.session-search')!),
              filters: sides(nav.querySelector('.session-filters')!),
              scrollbar: scroll.offsetWidth - scroll.clientWidth,
              blocks: [...nav.querySelectorAll('.session-categories, .session-category, .session-item')].map(sides),
            }
          })
          expect(layout.blocks.length, 'rows and categories').toBeGreaterThan(3)
          expect(Math.abs(layout.filters.left - layout.search.left), 'filters').toBeLessThanOrEqual(0.5)
          for (const block of layout.blocks) {
            expect(Math.abs(block.left - layout.search.left), 'left edge').toBeLessThanOrEqual(0.5)
            expect(Math.abs(block.right - (layout.search.right - layout.scrollbar)), 'right edge').toBeLessThanOrEqual(0.5)
          }
        } finally { fixture.assertHealthy() }
      })

      // The header, search, filters, New category and the group or category
      // header above the first session take less room (#700), and every control
      // among them keeps its size.
      test(`keep the chrome above the first session within its budget in ${scene}`, async ({ page, baseURL }) => {
        const fixture = await openScene(page, baseURL, scene)
        try {
          const { chrome, controls } = await page.getByRole('navigation', { name: 'Sessions', exact: true })
            .evaluate(sessionListChrome)
          const device = viewport.hasTouch ? 'phone' : 'desktop'
          expect(chrome, 'chrome above the first session').toBeLessThanOrEqual(chromeBudget[device][scene])
          for (const [name, heights] of Object.entries(controls)) {
            for (const height of heights) {
              expect(height, `${name} height`).toBeGreaterThanOrEqual(chromeTargets[device][name as keyof typeof controls] - 0.5)
            }
          }
          expect(controls['category toggles'].length, 'category headers').toBe(scene === 'session-categories' ? 2 : 0)
        } finally { fixture.assertHealthy() }
      })
    }

    // Close, Hide, then Mark as read or unread, as the keyboard reaches them.
    // A mouse gets one column of 22px controls that leaves the title more room;
    // touch keeps Close beside Hide over Read, since a column of 40px targets
    // would make every row taller.
    for (const setup of ['plain', 'schedule-origin'] as const) {
      test(`${viewport.hasTouch ? 'keep Close beside Hide over Read' : 'stack Close, Hide and Read in one column'} in ${setup} rows without making them taller`, async ({ page, baseURL }) => {
        let fixture: Awaited<ReturnType<typeof setupWorkspaceFixture>>
        if (setup === 'plain') {
          fixture = await openSessionRows(page, baseURL!, viewport.hasTouch)
        } else {
          fixture = await openScene(page, baseURL, 'session-origin-tasks')
        }
        try {
          if (!viewport.hasTouch) await assertMousePointer(page)
          const list = page.getByRole('navigation', { name: 'Sessions', exact: true })
          const rows = list.locator('.session-item')
          if (setup === 'plain') {
            await expect(list.getByRole('button', { name: `View background tasks for ${LONG_TASKS_TITLE}`, exact: true }))
              .toBeVisible()
            await expect(rows).toHaveCount(8)
          } else {
            await expect(list.locator('.session-item__body--task-status:has(> .session-origin-run-link)')).toHaveCount(1)
          }
          const lines = new Set<number>()
          for (const row of await rows.all()) {
            await row.scrollIntoViewIfNeeded()
            if (!viewport.hasTouch) {
              // Still revealed by pointing at the row.
              const reveal = row.getByRole('button', { name: /^(Hide|Show) / })
              await page.mouse.move(0, 0)
              await expect(reveal).toHaveCSS('opacity', '0')
              await row.hover()
              await expect(reveal).toHaveCSS('opacity', '1')
            }
            const { title, row: box, content, rest, parts, close, hide, read, ...layout } = await row.evaluate(sessionRowLayout)
            lines.add(layout.lines)
            for (const control of [close, hide, read]) {
              // The desktop column is as tall as the row, so it reaches the
              // row's edges and no further.
              expect(control.top, `${title}: control top`).toBeGreaterThanOrEqual(box.top - 0.5)
              expect(control.bottom, `${title}: control bottom`).toBeLessThanOrEqual(box.bottom + 0.5)
              expect(control.right, `${title}: control right`).toBeLessThanOrEqual(box.right)
              for (const part of parts) {
                expect(part.right, `${title}: handle, text and Tasks clear of the controls`).toBeLessThanOrEqual(control.left)
              }
            }
            let controlsHeight = 0
            if (viewport.hasTouch) {
              expect(close.right, `${title}: Close beside Hide`).toBeLessThanOrEqual(hide.left)
              expect(Math.abs(read.left - hide.left), `${title}: Read under Hide`).toBeLessThan(0.5)
              expect(hide.bottom, `${title}: Hide over Read`).toBeLessThanOrEqual(read.top)
              expect(Math.abs((close.top + close.bottom) / 2 - (hide.top + read.bottom) / 2), `${title}: Close centred beside them`)
                .toBeLessThanOrEqual(1)
              for (const control of [close, hide, read]) {
                expect(control.width, `${title}: target width`).toBeGreaterThanOrEqual(40)
                expect(control.height, `${title}: target height`).toBeGreaterThanOrEqual(40)
              }
              // Two targets tall, as before.
              controlsHeight = read.bottom - hide.top
              expect(controlsHeight, `${title}: controls height`).toBeLessThanOrEqual(2 * 40 + 2)
            } else {
              for (const control of [hide, read]) {
                expect(Math.abs(control.left - close.left), `${title}: one column`).toBeLessThan(0.5)
              }
              expect(close.bottom, `${title}: Close over Hide`).toBeLessThanOrEqual(hide.top)
              expect(hide.bottom, `${title}: Hide over Read`).toBeLessThanOrEqual(read.top)
              for (const control of [close, hide, read]) {
                expect(control.width, `${title}: control width`).toBeCloseTo(22, 0)
                expect(control.height, `${title}: control height`).toBeCloseTo(22, 0)
              }
              expect(Math.abs((close.top + read.bottom) / 2 - (content.top + content.bottom) / 2), `${title}: centred on the row`)
                .toBeLessThanOrEqual(1)
            }
            // As tall as its controls and no taller (#700): with a mouse their
            // column reaches the row's edges, and on touch the two targets sit
            // inside its borders. Only a schedule's run link and Tasks label,
            // 40px targets of their own, make a row taller.
            const controls = viewport.hasTouch ? read.bottom - hide.top + layout.borders : read.bottom - close.top
            expect(box.height, `${title}: row height`).toBeCloseTo(Math.max(controls, rest + layout.borders), 0)
            if (setup === 'plain' && !viewport.hasTouch) {
              expect(box.height, `${title}: desktop row height`).toBeLessThanOrEqual(70.5)
            }
            // A long title is cut short on its one line rather than wrapped.
            if (longTitles.has(title)) expect(layout.clipped, `${title}: clipped with an ellipsis`).toBe(true)
          }
          if (viewport.hasTouch) {
            await expectTouchTargets(await rows.getByRole('button', { name: /^(Close |Hide |Show |Mark )/ }).all())
          }
          expect([...lines], 'title lines').toEqual([1])
          await assertNoHorizontalOverflow(page)
        } finally { fixture.assertHealthy() }
      })
    }
  })
}

test.describe('phone sheets and reading', () => {
  test.use({ viewport: phone.viewport, isMobile: phone.isMobile, hasTouch: phone.hasTouch })

  // §11: an installed iPhone reports its home indicator as a 34px inset.
  for (const bottom of [0, 34]) {
    test(`end a sheet's last action ${bottom ? 'above the home indicator' : 'clear of the screen edge'}`, async ({ page, baseURL, context }) => {
      if (bottom) {
        const session = await context.newCDPSession(page)
        await session.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 59, bottom, left: 0, right: 0 } })
      }
      const fixture = await openScene(page, baseURL, 'runtime-dialog')
      try {
        const apply = page.getByRole('dialog', { name: 'Model and context' })
          .getByRole('button', { name: 'Apply', exact: true })
        await apply.scrollIntoViewIfNeeded()
        const below = await apply.evaluate((button) => window.innerHeight - button.getBoundingClientRect().bottom)
        expect(below).toBeGreaterThanOrEqual(Math.max(12, bottom) - 0.5)
      } finally { fixture.assertHealthy() }
    })
  }

  test('line settings up with their search field', async ({ page, baseURL }) => {
    const fixture = await openScene(page, baseURL, 'app-settings')
    try {
      const dialog = page.getByRole('dialog', { name: 'App settings', exact: true })
      const search = (await dialog.getByRole('searchbox', { name: 'Search settings' })
        .or(dialog.getByRole('textbox', { name: 'Search settings' })).boundingBox())!
      const field = (await dialog.getByRole('combobox', { name: 'GitHub Copilot default model', exact: true }).boundingBox())!
      expect(Math.abs(field.x - search.x), 'left edges').toBeLessThanOrEqual(0.5)
      expect(Math.abs(field.x + field.width - search.x - search.width), 'right edges').toBeLessThanOrEqual(0.5)
    } finally { fixture.assertHealthy() }
  })

  test('read the sheet eyebrow and the status line computer at 4.5:1 in light', async ({ page, baseURL }) => {
    const fixture = await openScene(page, baseURL, 'background-tasks-sheet-light')
    try {
      const eyebrow = page.getByRole('dialog', { name: /^Background tasks · / }).locator('.eyebrow')
      const computer = page.getByTestId('web-statusline').locator('.web-statusline__computer')
      for (const text of [eyebrow, computer]) {
        expect(await text.evaluate(paintedContrast), await text.textContent() ?? '').toBeGreaterThanOrEqual(4.5)
      }
    } finally { fixture.assertHealthy() }
  })

  test('hang a Knowledge task checkbox where the bullet was', async ({ page, baseURL }) => {
    const fixture = await setupWorkspaceFixture(page, { baseUrl: baseURL!, knowledgeMode: 'hidden' })
    try {
      await page.goto(fixture.url)
      await page.getByRole('button', { name: 'Session knowledge', exact: true }).click()
      const knowledge = page.getByRole('complementary', { name: 'Session knowledge', exact: true })
      await expect(knowledge.getByRole('heading', { name: KNOWLEDGE_DOCUMENT_TITLE, exact: true })).toBeVisible()
      const items = knowledge.locator('.task-list-item')
      await expect(items).toHaveCount(3)
      const tasks = await items.evaluateAll((elements) => elements.map((item) => {
        const text = [...item.childNodes].find((node) => node.nodeType === Node.TEXT_NODE && node.textContent!.trim())!
        const range = document.createRange()
        range.selectNodeContents(text)
        return { marker: getComputedStyle(item).listStyleType, lines: [...range.getClientRects()].map((line) => line.left) }
      }))
      expect(tasks.some((task) => task.lines.length > 1), 'a task that wraps').toBe(true)
      for (const task of tasks) {
        expect(task.marker).toBe('none')
        // A wrapped line starts where the first one's text does, after the box.
        expect(Math.max(...task.lines) - Math.min(...task.lines)).toBeLessThanOrEqual(1)
      }
    } finally { fixture.assertHealthy() }
  })
})

for (const viewport of uiViewports.filter(({ hasTouch }) => hasTouch)) {
  test.describe(`Knowledge keyboard focus ${viewport.name}`, () => {
    test.use({ viewport: viewport.viewport, isMobile: viewport.isMobile, hasTouch: viewport.hasTouch })

    for (const uiV2 of [false, true]) {
      test(`enters the saved reader and returns to the opener with UI v2 ${uiV2}`, async ({ page, baseURL }) => {
        const state = createWorkspaceFixtureState()
        state.settings = {
          revision: 1, values: { previewFeatures: { uiV2 } }, keyRevisions: { previewFeatures: 1 },
        }
        const fixture = await setupWorkspaceFixture(page, { baseUrl: baseURL!, knowledgeMode: 'hidden', state })
        try {
          await page.goto(fixture.url)
          const shell = page.locator('.app-shell')
          if (uiV2) await expect(shell).toHaveAttribute('data-ui', 'v2')
          const opener = page.getByRole('button', { name: 'Session knowledge', exact: true })
          const panel = page.getByRole('complementary', { name: 'Session knowledge', exact: true })
          await expect(page.getByRole('button', { name: 'Browse current session folder', exact: true })).toBeVisible()
          await opener.focus()
          for (const key of ['Enter', 'Alt+k']) {
            await page.keyboard.press(key)
            await expect(panel.getByRole('button', { name: 'Back to files' })).toBeFocused()
            await expect(panel.getByRole('heading', { name: KNOWLEDGE_DOCUMENT_TITLE, exact: true })).toBeVisible()
            await page.keyboard.press('Escape')
            await expect(panel).toBeHidden()
            await expect(opener).toBeFocused()
          }

          await page.keyboard.press('Enter')
          const files = panel.getByRole('button', { name: 'Back to files' })
          const drawer = page.locator('.sidebar')
          await expect(files).toBeFocused()
          await page.keyboard.press('Enter')
          await expect(drawer).toHaveClass(/sidebar--open/)
          if (!uiV2) {
            const scrim = page.locator('.sidebar-scrim')
            await scrim.focus()
            await expect(scrim).toBeFocused()
          }
          await page.keyboard.press('Escape')
          await expect(drawer).not.toHaveClass(/sidebar--open/)
          await expect(files).toBeFocused()

          await page.keyboard.press('Enter')
          const document = page.getByRole('treeitem', { name: /release-checklist\.md/ })
          const checklistRead = (url: URL) =>
            url.pathname.endsWith('/file') && url.searchParams.get('path') === 'handbook/release-checklist.md'
          let releaseRead!: () => void
          const heldRead = new Promise<void>((resolve) => { releaseRead = resolve })
          await page.route(checklistRead, async (route) => {
            await heldRead
            await route.fallback()
          })
          await document.focus()
          try {
            await Promise.all([
              page.waitForRequest((request) => checklistRead(new URL(request.url()))),
              page.keyboard.press('Enter'),
            ])
            if (viewport.name === 'phone') {
              const collapse = drawer.getByRole('button', { name: 'Collapse all folders' })
              await collapse.focus()
              await page.keyboard.press('Enter')
              await expect(collapse).toBeDisabled()
              await expect.poll(() => page.evaluate(() => window.document.activeElement === window.document.body)).toBe(true)
            } else if (uiV2) {
              await page.getByRole('navigation', { name: 'Phone navigation' })
                .getByRole('button', { name: 'Sessions', exact: true }).press('Enter')
              await expect(shell).toHaveAttribute('data-sidebar-view', 'sessions')
              await expect(drawer.getByRole('heading', { name: /^Sessions \d+/ })).toBeFocused()
              const search = drawer.getByRole('searchbox', { name: 'Search sessions' })
              await search.focus()
              await expect(search).toBeFocused()
            } else {
              await page.keyboard.press('Tab')
              expect(await drawer.evaluate((element) => element.contains(window.document.activeElement))).toBe(true)
              await expect(document).not.toBeFocused()
            }
          } finally { releaseRead() }
          await expect(panel.getByRole('heading', { name: 'Release checklist', exact: true })).toBeVisible()
          await expect(files).toBeFocused()
          await page.keyboard.press('Escape')
          await expect(opener).toBeFocused()
        } finally { fixture.assertHealthy() }
      })
    }
  })
}

// App.test.tsx covers reconciliation, receipt failures, serialized queue races,
// clipboard variants and history ownership. These locks add real-browser event
// and HTTP wiring rather than duplicating that component-level matrix.
test.describe('browser interaction contracts', () => {
  test.use({ viewport: uiViewports[0].viewport, isMobile: false, hasTouch: false })
  let fixture: UISceneHandle | undefined

  async function open(page: Page, baseURL: string | undefined, name: UISceneName) {
    fixture = await createUIScenes(baseURL).find((scene) => scene.name === name)!.setup(page)
    return fixture
  }

  test.afterEach(async ({ page }) => {
    fixture?.assertHealthy()
    await assertNoHorizontalOverflow(page)
    fixture = undefined
  })

  for (const viewport of [uiViewports[0], uiViewports[2]]) {
    test.describe(`feature-only navigation ${viewport.name}`, () => {
      test.use({ viewport: viewport.viewport, isMobile: viewport.isMobile, hasTouch: viewport.hasTouch })
      for (const [preview, scene, label] of [
        ['notificationPanel', 'notification-panel', 'Notifications'],
        ['hostMonitorView', 'host-monitor', 'Host monitor'],
        ['schedulerView', 'scheduler', 'Scheduler'],
      ] as const) {
        test(`keeps only ${label} and Settings reachable without desktop rail`, async ({ page, baseURL }) => {
          await open(page, baseURL, scene)
          await page.evaluate(async (preview) => {
            const { settings } = await fetch('/api/settings').then((response) => response.json())
            const response = await fetch('/api/settings', {
              method: 'PATCH', headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ changes: { previewFeatures: {
                value: { [preview]: true }, baseRevision: settings.revision,
              } } }),
            })
            if (!response.ok) throw new Error('Synthetic preview update failed')
          }, preview)
          await expect(page.locator('.app-shell')).not.toHaveClass(/app-shell--rail/)
          const dialog = page.getByRole('dialog', { name: label, exact: true })
          await dialog.getByRole('button', { name: 'Close', exact: true }).click()
          const navigation = page.getByRole('navigation', { name: 'App navigation', exact: true })
          const entry = navigation.getByRole('button', { name: new RegExp(`^${label}(?:,|$)`) })
          await expect(entry).toBeVisible()
          // An icon beside App settings, named by its tooltip.
          await expect(page.locator('.sidebar-settings').getByRole('navigation', { name: 'App navigation', exact: true })).toBeVisible()
          await expect(entry).toHaveAttribute('title', label)
          await expect(entry).not.toContainText(label)
          await expect(page.getByRole('button', { name: 'App settings', exact: true })).toHaveCount(1)
          await entry.click()
          await expect(dialog).toBeVisible()
          await dialog.getByRole('button', { name: 'Close', exact: true }).click()
          await page.getByRole('button', { name: 'App settings', exact: true }).click()
          await expect(page.getByRole('dialog', { name: 'App settings', exact: true })).toBeVisible()
        })
      }
    })
  }

  test('keeps every settings-row button whole at the narrowest sidebar', async ({ page, baseURL }) => {
    const handle = await open(page, baseURL, 'conversation')
    await page.route('**/api/features', (route) => route.fulfill({
      json: { hubFlags: { notificationCenter: true, hostMonitor: true, scheduler: true } },
    }))
    await page.evaluate(async (revision) => {
      await fetch('/api/settings', { method: 'PATCH', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ changes: { previewFeatures: {
          value: { notificationPanel: true, hostMonitorView: true, schedulerView: true }, baseRevision: revision,
        } } }) })
    }, handle.state.settings.revision)
    await page.reload()
    const row = page.locator('.sidebar-settings')
    await expect(row.getByRole('button', { name: 'Scheduler', exact: true })).toBeVisible()
    // Shrink the sidebar to its minimum from the keyboard; it clamps at 220px.
    const resizer = page.locator('.sidebar-resizer')
    await resizer.focus()
    for (let step = 0; step < 4; step += 1) await page.keyboard.press('Shift+ArrowLeft')
    await expect.poll(async () => (await page.locator('.sidebar').boundingBox())!.width).toBeLessThanOrEqual(221)
    for (const name of ['App settings', 'Host monitor', 'Notifications', 'Scheduler', 'Manage computers']) {
      const box = (await row.getByRole('button', { name, exact: true }).boundingBox())!
      expect(box.width, `${name} width`).toBeGreaterThanOrEqual(40)
    }
    expect(await row.evaluate((element) => element.scrollWidth - element.clientWidth), 'row overflow').toBeLessThanOrEqual(0)
  })

  test('rail omits Oracle when the manager is unavailable', async ({ page, baseURL }) => {
    await open(page, baseURL, 'desktop-rail')
    await expect(page.getByRole('navigation', { name: 'App navigation' }).getByRole('button', { name: 'Open Oracle' })).toHaveCount(0)
    await expect(page.locator('#oracle-panel')).toHaveCount(0)
  })

  test('keeps every Session actions icon at its size beside entries with a description', async ({ page, baseURL }) => {
    await open(page, baseURL, 'session-actions')
    await page.setViewportSize({ width: 960, height: 900 })
    const actions = page.getByRole('group', { name: 'Session actions', exact: true })
    await expect(actions.getByRole('button', { name: 'Close session', exact: true })).toBeVisible()
    await settledLayout(page)
    // A long description must not shrink its icon and pull the label out of line.
    const squeezed = await actions.locator('.session-action > svg').evaluateAll((icons) => icons
      .map((icon) => ({
        entry: icon.parentElement?.getAttribute('aria-label'),
        width: icon.getBoundingClientRect().width,
        size: Number(icon.getAttribute('width')),
      }))
      .filter(({ width, size }) => Math.abs(width - size) > 0.5))
    expect(squeezed).toEqual([])
  })

  test('rail opens Oracle and offers only implemented views', async ({ page, baseURL }) => {
    const handle = await open(page, baseURL, 'oracle-panel')
    await page.getByRole('button', { name: 'Close Oracle', exact: true }).click()
    await page.evaluate(async (revision) => {
      await fetch('/api/settings', { method: 'PATCH', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ changes: { previewFeatures: { value: { desktopRail: true }, baseRevision: revision } } }) })
    }, handle.state.settings.revision)
    const navigation = page.getByRole('navigation', { name: 'App navigation' })
    await expect(navigation.getByRole('button', { name: 'Notifications' })).toHaveCount(0)
    await expect(navigation.getByRole('button', { name: 'Host monitor' })).toHaveCount(0)
    await expect(navigation.getByRole('button', { name: 'Scheduler' })).toHaveCount(0)
    await navigation.getByRole('button', { name: 'Open Oracle', exact: true }).click()
    await expect(page.locator('#oracle-panel')).toBeVisible()
  })

  test('keeps rail navigation and docked Oracle within layout budgets', async ({ page, baseURL }) => {
    const handle = await open(page, baseURL, 'oracle-panel')
    await page.evaluate(async (revision) => {
      await fetch('/api/settings', { method: 'PATCH', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ changes: { previewFeatures: { value: { desktopRail: true }, baseRevision: revision } } }) })
    }, handle.state.settings.revision)
    await page.getByRole('button', { name: 'Dock Oracle', exact: true }).click()
    for (const width of [1083, 1050, 1024, 1023, 990, 961]) {
      await page.setViewportSize({ width, height: 900 })
      await expect(page.locator('#oracle-panel')).not.toHaveClass(/manager-panel--docked/)
      await expect.poll(() => page.getByRole('main').evaluate((main) => main.getBoundingClientRect().width)).toBeGreaterThanOrEqual(360)
      expect(await page.locator('.shell-rail').evaluate((rail) => rail.getBoundingClientRect().width)).toBe(64)
      await assertNoHorizontalOverflow(page)
    }
    expect(await page.evaluate(() => localStorage.getItem('agentic-remote:oracle-placement'))).toBe('docked')
    await page.setViewportSize({ width: 1440, height: 900 })
    await expect(page.locator('#oracle-panel')).toHaveClass(/manager-panel--docked/)
    await expect.poll(() => page.locator('#oracle-panel').evaluate((panel) =>
      panel.getBoundingClientRect().right - document.documentElement.clientWidth)).toBeLessThanOrEqual(1)
  })

  test('lets native Tab leave delivery choices and restores Escape to each opener', async ({ page, baseURL }) => {
    const handle = await open(page, baseURL, 'composer-delivery-menu')
    const menu = page.getByRole('menu', { name: 'Message delivery' })
    const options = page.getByRole('button', { name: 'Send options', exact: true })
    await page.keyboard.press('Tab')
    await expect(menu).toBeHidden()
    await expect(page.getByRole('button', { name: 'Stop response', exact: true })).toBeFocused()
    await options.click()
    await page.keyboard.press('Shift+Tab')
    await expect(menu).toBeHidden()
    await expect(options).toBeFocused()
    await options.press('Enter')
    await page.keyboard.press('Escape')
    await expect(menu).toBeHidden()
    await expect(options).toBeFocused()
    const send = page.getByRole('button', { name: 'Send message', exact: true })
    await send.press('Alt+ArrowDown')
    await page.keyboard.press('Escape')
    await expect(menu).toBeHidden()
    await expect(send).toBeFocused()
    expect(handle.requests.some((request) => request.path === `${sessionPath}/messages`)).toBe(false)
  })

  test('sends, queues while busy, edits in place, reorders with the keyboard, and stops', async ({ page, baseURL }) => {
    const handle = await open(page, baseURL, 'conversation')
    const session = handle.state.sessions.find((entry) => entry.id === SELECTED_SESSION_ID)!
    await message(page).fill('Review the fixture plan.')
    const sent = page.waitForRequest((request) => request.method() === 'POST' && new URL(request.url()).pathname === `${sessionPath}/messages`)
    await page.getByRole('button', { name: 'Send message', exact: true }).click()
    expect((await sent).postDataJSON()).toMatchObject({ content: 'Review the fixture plan.', replaceTerminalDraft: true })
    await expect(message(page)).toHaveValue('')
    await expect(page.getByRole('button', { name: 'Stop response', exact: true })).toBeVisible()
    expect(session.messages.at(-1)?.content).toBe('Review the fixture plan.')

    for (const content of ['Check the notes.', 'Then check the links.']) {
      await message(page).fill(content)
      const queued = page.waitForRequest((request) => request.method() === 'POST' && new URL(request.url()).pathname === `${sessionPath}/messages`)
      await page.getByRole('button', { name: 'Queue message', exact: true }).click()
      expect((await queued).postDataJSON()).toEqual({ content, enqueue: true })
      await expect(message(page)).toHaveValue('')
    }
    const ids = session.queuedPrompts!.map((prompt) => prompt.id)
    await page.getByRole('button', { name: 'Edit queued prompt 1', exact: true }).click()
    await expect(message(page)).toHaveValue('Check the notes.')
    await message(page).fill('Check the revised notes.')
    const edited = page.waitForRequest((request) => request.method() === 'PATCH' && new URL(request.url()).pathname === `${sessionPath}/queue/${ids[0]}`)
    await page.getByRole('button', { name: 'Save to queue', exact: true }).click()
    expect((await edited).postDataJSON()).toEqual({ content: 'Check the revised notes.' })
    await expect(message(page)).toHaveValue('')
    expect(session.queuedPrompts!.map((prompt) => prompt.id)).toEqual(ids)

    const reorder = page.waitForRequest((request) => request.method() === 'PUT' && new URL(request.url()).pathname === `${sessionPath}/queue`)
    const handleButton = page.getByRole('button', { name: 'Reorder queued prompt 1', exact: true })
    await handleButton.focus()
    await page.keyboard.press('Space')
    await expect(handleButton).toHaveAttribute('aria-pressed', 'true')
    // The drop targets are measured a frame or two after the pickup; an arrow
    // pressed sooner on a loaded host finds none and moves the item over itself.
    await page.evaluate(() => new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
    ))
    await page.keyboard.press('ArrowDown')
    await expect(page.getByRole('region', { name: 'Queued prompts' }).getByRole('status'))
      .toContainText(`over droppable area queued:${ids[1]}`)
    await page.keyboard.press('Space')
    expect((await reorder).postDataJSON()).toEqual({ order: [...ids].reverse() })
    await expect(page.locator('.queued-prompt > span:nth-child(2)')).toHaveText(['Then check the links.', 'Check the revised notes.'])
    expect(session.queuedPrompts!.map((prompt) => prompt.id)).toEqual([...ids].reverse())

    const stopped = page.waitForRequest((request) => request.method() === 'POST' && new URL(request.url()).pathname === `${sessionPath}/cancel`)
    await page.getByRole('button', { name: 'Stop response', exact: true }).click()
    expect((await stopped).postDataJSON()).toEqual({ hold: true })
    await expect(page.getByRole('button', { name: 'Stop response', exact: true })).toBeHidden()
    expect(session.status).toBe('idle')
    expect(session.queuedPrompts).toHaveLength(2)
  })

  test.describe('queued list on touch', () => {
    test.use({ viewport: uiViewports[2].viewport, isMobile: true, hasTouch: true })

    // A touch's click goes to whatever is under the finger when it lifts (#1081).
    test('removes nothing when the head leaves while a finger is on Remove', async ({ page, baseURL, context }) => {
      const handle = await open(page, baseURL, 'conversation')
      const session = handle.state.sessions.find((entry) => entry.id === SELECTED_SESSION_ID)!
      for (const content of ['Check the notes.', 'Then check the links.', 'Then write it up.']) {
        await page.evaluate(({ path, content }) => fetch(`${path}/messages`, {
          method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ content, enqueue: true }),
        }), { path: sessionPath, content })
      }
      const queue = page.getByRole('region', { name: 'Queued prompts' })
      await expect(queue.locator('.queued-prompt')).toHaveCount(3)
      const [, second, third] = session.queuedPrompts!
      const remove = (index: number) => queue.getByRole('button', { name: `Remove queued prompt ${index}`, exact: true })
      const centre = async (index: number) => {
        const box = (await remove(index).boundingBox())!
        return { x: Math.round(box.x + box.width / 2), y: Math.round(box.y + box.height / 2) }
      }
      const finger = await context.newCDPSession(page)
      const at = await centre(2)
      await finger.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [at] })
      session.queuedPrompts = session.queuedPrompts!.slice(1)
      session.queuedCount = 2
      session.revision = (session.revision ?? 0) + 1
      handle.emit({ type: 'session.upserted', session })
      await expect(queue.locator('.queued-prompt')).toHaveCount(2)
      // Message 3's Remove is under the finger now.
      expect(await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.closest('button')?.getAttribute('aria-label'), at))
        .toBe('Remove queued prompt 2')
      await finger.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })

      // A tap that stays on its message still removes it, and is the only removal.
      const next = await centre(1)
      await finger.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [next] })
      await finger.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      await expect(queue.locator('.queued-prompt')).toHaveCount(1)
      expect(handle.requests.filter((request) => request.method === 'DELETE').map((request) => request.path))
        .toEqual([`${sessionPath}/queue/${second.id}`])
      expect(session.queuedPrompts!.map((prompt) => prompt.id)).toEqual([third.id])
    })
  })

  test('keeps identified prompt receipts idempotent and reconcilable in the shared fixture', async ({ page, baseURL }) => {
    const handle = await open(page, baseURL, 'conversation')
    const session = handle.state.sessions.find((entry) => entry.id === SELECTED_SESSION_ID)!
    session.launchId = 'fixture-launch'
    const result = await page.evaluate(async ({ path, launchPath }) => {
      const deliver = async () => {
        const response = await fetch(`${path}/messages`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ content: 'One identified fixture prompt.', enqueue: true, deliveryId: 'fixture-root' }),
        })
        return { status: response.status, body: await response.json() }
      }
      const first = await deliver()
      const retry = await deliver()
      const reconciled = await fetch(launchPath).then((response) => response.json())
      return { first, retry, reconciled }
    }, { path: sessionPath, launchPath: '/api/computers/fixture-studio/launches/fixture-launch' })
    expect(result.first.status).toBe(200)
    expect(result.retry.body.receipt).toEqual(result.first.body.receipt)
    expect(result.retry.body.session.revision).toBe(result.first.body.session.revision)
    expect(result.reconciled.launch).toMatchObject({
      launchId: 'fixture-launch', sessionId: SELECTED_SESSION_ID,
      receipts: [{ deliveryId: 'fixture-root', state: 'queued' }],
    })
    expect(session.queuedPrompts?.filter((prompt) => prompt.content === 'One identified fixture prompt.')).toHaveLength(1)
  })

  test('attaches a chosen file and a pasted image and sends their uploaded references', async ({ page, baseURL }) => {
    await open(page, baseURL, 'conversation')
    const chooser = page.waitForEvent('filechooser')
    await page.getByRole('button', { name: 'Attach file or audio recording', exact: true }).click()
    await (await chooser).setFiles({
      name: 'release-notes.md', mimeType: 'text/markdown', buffer: Buffer.from('# Fictional release notes\n'),
    })
    const attachments = page.getByRole('list', { name: 'Attachments', exact: true })
    await expect(attachments.getByRole('listitem', { name: 'release-notes.md attachment' })).toContainText('Attached')
    await message(page).evaluate((element) => {
      const clipboardData = new DataTransfer()
      clipboardData.items.add(new File([new Uint8Array([137, 80, 78, 71])], 'clipboard.png', { type: 'image/png' }))
      clipboardData.setData('text/plain', 'This clipboard text must not be inserted.')
      element.dispatchEvent(new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true }))
    })
    await expect(attachments.getByRole('listitem', { name: 'clipboard.png attachment' })).toContainText('Attached')
    await expect(message(page)).not.toHaveValue(/This clipboard text/)
    const sent = page.waitForRequest((request) => request.method() === 'POST' && new URL(request.url()).pathname === `${sessionPath}/messages`)
    await page.getByRole('button', { name: 'Send message', exact: true }).click()
    const input = (await sent).postDataJSON() as { content: string }
    expect(input.content).toContain('/home/demo/field-notes/.agentic-remote/uploads/release-notes.md')
    expect(input.content).toContain('/home/demo/field-notes/.agentic-remote/uploads/clipboard.png')
    await expect(attachments).toBeHidden()
  })

  test('records with a mocked microphone and transcribes into the live draft without sending', async ({ page, baseURL }) => {
    await mockMicrophone(page)
    const handle = await open(page, baseURL, 'conversation')
    await message(page).fill('Keep this draft.')
    await page.getByRole('button', { name: 'Start microphone recording', exact: true }).click()
    await expect(page.locator('.recording-panel')).toContainText('Recording 0:00')
    await expect(page.getByRole('button', { name: 'Send message', exact: true })).toBeHidden()
    const transcript = page.waitForRequest((request) => request.method() === 'POST' && new URL(request.url()).pathname === '/api/transcriptions/pinned')
    await page.getByRole('button', { name: 'Stop & transcribe', exact: true }).click()
    expect((await transcript).postDataBuffer()!.toString()).toContain('filename="recording.webm"')
    await expect(message(page)).toHaveValue('Keep this draft.\n\nTranscribed fixture note')
    await expect(page.getByRole('button', { name: 'Start microphone recording', exact: true })).toBeEnabled()
    expect(await page.evaluate(() => (window as unknown as { fixtureMicrophone: unknown }).fixtureMicrophone))
      .toEqual({
        calls: [{ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } }],
        stopped: 1,
      })
    expect(handle.requests.some((request) => request.path === `${sessionPath}/messages`)).toBe(false)
  })

  for (const viewport of [uiViewports[0], uiViewports[2]]) {
    test.describe(`line below the composer ${viewport.name}`, () => {
      test.use({ viewport: viewport.viewport, isMobile: viewport.isMobile, hasTouch: viewport.hasTouch })
      test('takes no space while idle or recording and appears only while transcribing', async ({ page, baseURL }) => {
        await mockMicrophone(page)
        let release = () => {}
        const held = new Promise<void>((resolve) => { release = resolve })
        await page.route('**/api/transcriptions/pinned', async (route) => {
          await held
          await route.fallback()
        })
        await open(page, baseURL, 'conversation')
        const area = page.locator('.composer-area')
        const line = area.locator('.composer-hint')
        const height = () => area.evaluate((element) => element.getBoundingClientRect().height)
        await expect(line).toHaveCount(0)
        await expect(area).toBeInViewport({ ratio: 1 })
        const idle = await height()

        await page.getByRole('button', { name: 'Start microphone recording', exact: true }).click()
        // The recording panel is the status and carries the timer alone.
        const recording = area.locator('.recording-panel')
        await expect(recording).toHaveRole('status')
        await expect(recording).toContainText(/Recording \d+:\d\d/)
        await expect(line).toHaveCount(0)
        await expect(area).toBeInViewport({ ratio: 1 })
        await page.getByRole('button', { name: 'Stop & transcribe', exact: true }).click()
        await expect(line).toHaveText('Transcribing audio…')
        // Nothing else changes while transcribing, so the idle composer is
        // shorter by exactly the line and its margin.
        const lineBox = await line.evaluate((element) =>
          element.getBoundingClientRect().height + parseFloat(getComputedStyle(element).marginTop))
        expect(lineBox).toBeGreaterThan(0)
        expect(await height()).toBeCloseTo(idle + lineBox, 0)
        await expect(area).toBeInViewport({ ratio: 1 })

        release()
        await expect(message(page)).toHaveValue('Transcribed fixture note')
        await expect(line).toHaveCount(0)
      })
    })
  }

  test('ArrowUp recalls sent history but preserves an unsent draft and its durable storage', async ({ page, baseURL }) => {
    await open(page, baseURL, 'conversation')
    await message(page).focus()
    await page.keyboard.press('ArrowUp')
    await expect(message(page)).toHaveValue('Help me make this workspace easier to scan. Keep the conversation close while I read our field guide.')
    await page.keyboard.press('ArrowDown')
    await expect(message(page)).toHaveValue('')
    await message(page).fill('My unsent review notes')
    await page.keyboard.press('Home')
    await page.keyboard.press('ArrowUp')
    await expect(message(page)).toHaveValue('My unsent review notes')
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('agentic-remote:composer-drafts')!)))
      .toMatchObject({ [`fixture-studio:${SELECTED_SESSION_ID}`]: 'My unsent review notes' })
  })

  test('submits the runtime selection and saves app settings through the hub profile', async ({ page, baseURL }) => {
    const handle = await open(page, baseURL, 'runtime-dialog')
    const dialog = page.getByRole('dialog', { name: 'Model and context', exact: true })
    await dialog.getByRole('combobox', { name: 'Reasoning effort', exact: true }).selectOption('high')
    await dialog.getByRole('combobox', { name: 'Agent mode', exact: true }).selectOption('interactive')
    const changed = page.waitForRequest((request) => request.method() === 'PATCH' && new URL(request.url()).pathname === `${sessionPath}/runtime`)
    await dialog.getByRole('button', { name: 'Apply', exact: true }).click()
    expect((await changed).postDataJSON()).toEqual({
      model: 'fixture-model', reasoningEffort: 'high', contextTier: 'default', mode: 'interactive', baseModel: 'fixture-model',
    })
    await expect(dialog).toBeHidden()
    await expect(page.getByRole('button', { name: 'Configure model, effort, and context', exact: true })).toContainText('effort high')
    await page.getByRole('button', { name: 'App settings', exact: true }).click()
    const settings = page.getByRole('dialog', { name: 'App settings', exact: true })
    const saved = page.waitForRequest((request) => request.method() === 'PATCH' && new URL(request.url()).pathname === '/api/settings')
    await settings.getByRole('combobox', { name: 'How new sessions start', exact: true }).selectOption('sdk')
    expect((await saved).postDataJSON()).toMatchObject({
      changes: { newSessionBackend: { value: 'sdk', baseRevision: expect.any(Number) } },
    })
    await expect.poll(() => handle.state.settings.values.newSessionBackend).toBe('sdk')
    await settings.getByRole('button', { name: 'Close', exact: true }).click()
    await page.getByRole('button', { name: 'App settings', exact: true }).click()
    await expect(page.getByRole('combobox', { name: 'How new sessions start', exact: true })).toHaveValue('sdk')
  })

  test('shows model-family glyphs by default and follows runtime model changes', async ({ page, baseURL }) => {
    const handle = await open(page, baseURL, 'conversation')
    const summary = page.getByTestId('composer-runtime')
    await expect(summary.locator('[data-model-family]')).toHaveAttribute('data-model-family', 'generic')

    for (const [model, family] of [['fixture-claude-99', 'anthropic'], ['fixture-gpt-99', 'openai']]) {
      const session = handle.state.sessions.find((entry) => entry.id === SELECTED_SESSION_ID)!
      session.runtime = { ...session.runtime, model }
      session.revision = (session.revision ?? 0) + 1
      handle.emit({ type: 'session.upserted', session })
      await expect(summary).toContainText(model)
      await expect(summary.locator('[data-model-family]')).toHaveAttribute('data-model-family', family)
      await expect(summary.locator('[data-model-family]')).toHaveAttribute('aria-hidden', 'true')
    }
  })

  test('runtime status is one setup button and explains idle-only changes while busy', async ({ page, baseURL }) => {
    await open(page, baseURL, 'composer-status-busy')
    const summary = page.getByTestId('composer-runtime')
    await expect(summary).toHaveAccessibleDescription(/applies when idle/)
    await expect(summary).toContainText('plan')
    await expect(summary.locator('button')).toHaveCount(0)
    await summary.focus()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('dialog', { name: 'Model and context' })).toBeVisible()
  })

  test('composer row attaches using the existing pipeline and opens read-only session resources', async ({ page, baseURL }) => {
    const handle = await open(page, baseURL, 'composer-button-row')
    const chooser = page.waitForEvent('filechooser')
    await page.getByRole('button', { name: 'Attach file or audio recording', exact: true }).click()
    await (await chooser).setFiles({
      name: 'fixture-notes.md', mimeType: 'text/markdown', buffer: Buffer.from('Fictional notes'),
    })
    await expect(page.getByRole('listitem', { name: 'fixture-notes.md attachment' })).toContainText('Attached')
    await page.getByRole('button', { name: 'Session panel', exact: true }).click()
    await page.getByRole('group', { name: 'Session panel' }).getByRole('button', { name: 'Skills', exact: true }).click()
    await expect(page.getByRole('dialog', { name: 'Skills and MCP servers', exact: true })).toBeVisible()
    expect(handle.requests.some((request) => request.path === `${sessionPath}/messages`)).toBe(false)
  })

  for (const viewport of uiViewports) {
    test.describe(`composer row access ${viewport.name}`, () => {
      test.use({ viewport: viewport.viewport, isMobile: viewport.isMobile, hasTouch: viewport.hasTouch })
      test('keeps touch targets and exposes secondary controls through the session panel', async ({ page, baseURL }) => {
        const fixture = await createUIScenes(baseURL).find((scene) => scene.name === 'composer-button-row')!.setup(page)
        try {
          const sizes = await page.locator('.composer-actions button:visible').evaluateAll((buttons) =>
            buttons.map((button) => ({ label: button.getAttribute('aria-label'), width: button.getBoundingClientRect().width, height: button.getBoundingClientRect().height })))
          for (const size of sizes) {
            expect(size.width, size.label ?? '').toBeGreaterThanOrEqual(40)
            expect(size.height, size.label ?? '').toBeGreaterThanOrEqual(40)
          }
          const setup = page.getByRole('button', { name: 'Session setup', exact: true })
          if (viewport.name === 'phone') {
            await expect(setup).toBeHidden()
            await page.getByRole('button', { name: 'Session panel', exact: true }).click()
          }
          await expect(setup).toBeVisible()
          await setup.focus()
          await page.keyboard.press('Enter')
          await expect(page.getByRole('dialog', { name: 'Model and context' })).toBeVisible()
          await assertNoHorizontalOverflow(page)
        } finally {
          fixture.assertHealthy()
        }
      })
      test('searches and previews sent messages while preserving the unsent draft on cancel', async ({ page, baseURL }) => {
        const fixture = await createUIScenes(baseURL).find((scene) => scene.name === 'composer-sent-messages')!.setup(page)
        try {
          const dialog = page.getByRole('dialog', { name: 'Sent messages', exact: true })
          const bounds = await dialog.boundingBox()
          expect(bounds!.height).toBeGreaterThan(200)
          if (viewport.name === 'phone') expect(bounds!.y + bounds!.height).toBeCloseTo(viewport.viewport.height, 0)
          await expect(dialog.getByRole('option')).toHaveCount(2)
          await expect(dialog).not.toContainText('This queued note')
          const search = dialog.getByRole('combobox', { name: 'Search sent messages', exact: true })
          await search.fill('RECOVERY')
          await expect(dialog.getByRole('option')).toHaveCount(1)
          await search.press('ArrowDown')
          await search.press('Enter')
          await expect(message(page)).toHaveValue('Review the recovery checklist and document the remaining checks.')
          expect(await page.evaluate(() => JSON.parse(localStorage.getItem('agentic-remote:composer-drafts')!)))
            .toMatchObject({ [`fixture-studio:${SELECTED_SESSION_ID}`]: 'My unsent review notes' })
          await search.press('Escape')
          await expect(dialog).toBeHidden()
          await expect(message(page)).toHaveValue('My unsent review notes')
          expect(fixture.requests.some((request) => request.path === `${sessionPath}/messages`)).toBe(false)
          await assertNoHorizontalOverflow(page)
        } finally {
          fixture.assertHealthy()
        }
      })
      test('explicit busy send choices reuse immediate and queued delivery', async ({ page, baseURL }) => {
        const fixture = await createUIScenes(baseURL).find((scene) => scene.name === 'composer-delivery-menu')!.setup(page)
        try {
          expect(fixture.requests.some((request) => request.path === `${sessionPath}/messages`)).toBe(false)
          const sent = page.waitForRequest((request) => request.method() === 'POST' && new URL(request.url()).pathname === `${sessionPath}/messages`)
          await page.getByRole('menuitem', { name: 'Steer — guide the active turn', exact: true }).click()
          expect((await sent).postDataJSON()).toMatchObject({
            content: 'Focus this review on the recovery checklist.', enqueue: false,
          })
          await expect(message(page)).toHaveValue('')
          await message(page).fill('Run these checks afterward.')
          // From 361 to 480 px Send opens the menu itself and its arrow is left out.
          const opener = page.getByRole('button', {
            name: viewport.name === 'phone' ? 'Send message' : 'Send options', exact: true,
          })
          await opener.focus()
          await page.keyboard.press('Enter')
          await expect(page.getByRole('menu', { name: 'Message delivery' })).toBeVisible()
          await page.keyboard.press('ArrowDown')
          const queued = page.waitForRequest((request) => request.method() === 'POST' && new URL(request.url()).pathname === `${sessionPath}/messages`)
          await page.keyboard.press('Enter')
          expect((await queued).postDataJSON()).toMatchObject({ content: 'Run these checks afterward.', enqueue: true })
          await expect(message(page)).toHaveValue('')
          await expect(page.getByRole('region', { name: 'Queued prompts' })).toContainText('Run these checks afterward.')
          await expect(page.getByRole('button', { name: 'Stop response', exact: true })).toBeEnabled()
          await assertNoHorizontalOverflow(page)
        } finally {
          fixture.assertHealthy()
        }
      })
      test('unsupported steering has a reason and context-menu/long-press access does not send', async ({ page, baseURL }) => {
        const fixture = await createUIScenes(baseURL).find((scene) => scene.name === 'composer-delivery-unavailable')!.setup(page)
        try {
          const steer = page.getByRole('menuitem', { name: /Steer —/ })
          await expect(steer).toHaveAttribute('aria-disabled', 'true')
          await expect(steer).toHaveAccessibleDescription(/does not support steering/)
          await page.keyboard.press('Escape')
          const send = page.getByRole('button', { name: 'Send message', exact: true })
          await send.dispatchEvent('contextmenu')
          await expect(steer).toBeVisible()
          await page.keyboard.press('Escape')
          const bounds = (await send.boundingBox())!
          await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2)
          await page.mouse.down()
          await expect(steer).toBeVisible()
          await page.mouse.up()
          expect(fixture.requests.some((request) => request.path === `${sessionPath}/messages`)).toBe(false)
          const queued = page.waitForRequest((request) => request.method() === 'POST' && new URL(request.url()).pathname === `${sessionPath}/messages`)
          await page.getByRole('menuitem', { name: /Queue —/ }).click()
          expect((await queued).postDataJSON()).toMatchObject({ enqueue: true })
          await assertNoHorizontalOverflow(page)
        } finally {
          fixture.assertHealthy()
        }
      })
    })
  }

  test('persists available previews and respects changed hub availability', async ({ page, baseURL }) => {
    const handle = await open(page, baseURL, 'preview-features')
    const settings = page.getByRole('dialog', { name: 'App settings', exact: true })
    const previews = settings.getByRole('region', { name: 'Preview features', exact: true })
    const notifications = previews.getByRole('checkbox', { name: 'Notification panel', exact: true })
    await expect(notifications).not.toBeChecked()
    await expect(previews.getByRole('checkbox', { name: 'Host monitor', exact: true }))
      .toHaveAccessibleDescription(/Turned off on this hub/)
    const saved = page.waitForRequest((request) =>
      request.method() === 'PATCH' && new URL(request.url()).pathname === '/api/settings')
    await notifications.check()
    expect((await saved).postDataJSON()).toMatchObject({
      changes: { previewFeatures: { value: { notificationPanel: true }, baseRevision: expect.any(Number) } },
    })
    await expect.poll(() => handle.state.settings.values.previewFeatures?.notificationPanel).toBe(true)
    await settings.getByRole('button', { name: 'Close', exact: true }).click()
    await page.getByRole('button', { name: 'App settings', exact: true }).click()
    await settings.getByRole('button', { name: /^Interface/ }).click()
    await expect(notifications).toBeChecked()

    handle.state.hubFlags = { notificationCenter: false, hostMonitor: false, scheduler: false }
    await page.evaluate(() => window.dispatchEvent(new Event('focus')))
    await expect(notifications).toBeDisabled()
    await expect(notifications).toHaveAccessibleDescription(/Turned off on this hub/)
    await expect(notifications).toBeChecked()
    expect(handle.state.settings.values.previewFeatures?.notificationPanel).toBe(true)
  })

  test('filters notification groups and keeps read actions scoped', async ({ page, baseURL }) => {
    await open(page, baseURL, 'notification-panel')
    const panel = page.getByRole('dialog', { name: 'Notifications', exact: true })
    await expect(panel.getByText('2 notifications', { exact: false })).toBeVisible()
    await panel.getByRole('tab', { name: 'Failed', exact: true }).click()
    await expect(panel.getByRole('button', { name: 'Document check failed', exact: true })).toBeVisible()
    await expect(panel.getByRole('button', { name: 'Workspace review complete', exact: true })).toBeHidden()
    const read = page.waitForRequest((request) => new URL(request.url()).pathname === '/api/notifications/read-all')
    await panel.getByRole('button', { name: 'Mark all read in Failed', exact: true }).click()
    expect(new URL((await read).url()).searchParams.get('failed')).toBe('true')
    await panel.getByRole('tab', { name: 'Unread', exact: true }).click()
    await expect(panel.getByRole('button', { name: 'Document check failed', exact: true })).toBeHidden()
    await panel.getByRole('searchbox').fill('Oracle')
    await expect(panel.getByRole('button', { name: 'Oracle has an update', exact: true })).toBeVisible()
    await expect(panel.getByRole('button', { name: 'Workspace review complete', exact: true })).toBeHidden()
  })

  test('shows host history, conservative process links and offline computers', async ({ page, baseURL }) => {
    const handle = await open(page, baseURL, 'host-monitor')
    const monitor = page.getByRole('dialog', { name: 'Host monitor', exact: true })
    for (const minutes of [1, 5, 15]) {
      await expect(monitor.getByText(`Load · ${minutes} min`, { exact: true })).toBeVisible()
      await expect(monitor.getByRole('img', { name: `Load · ${minutes} min trend`, exact: true })).toBeVisible()
    }
    for (const tab of await monitor.getByRole('tab').all()) {
      expect(await tab.evaluate((element) => element.getBoundingClientRect().height)).toBeGreaterThanOrEqual(40)
    }
    await monitor.getByRole('button', { name: '24 h · minute averages', exact: true }).click()
    await expect(monitor).toContainText('1440 minute aggregates')
    await monitor.getByRole('tab', { name: 'Processes', exact: true }).click()
    await expect(monitor).toContainText('Shared Copilot runtime')
    await expect(monitor.getByRole('button', { name: 'Open session', exact: true })).toHaveCount(1)
    await monitor.getByRole('button', { name: 'Agent sessions', exact: true }).click()
    await expect(monitor.getByText('editor', { exact: true })).toBeHidden()
    expect(handle.requests.filter((request) => request.path.endsWith('/host/processes'))).toHaveLength(1)
    await monitor.getByRole('combobox', { name: 'Computer', exact: true }).selectOption('fixture-travel')
    await expect(monitor).toContainText('This computer is offline')
  })

  test('creates a schedule with explicit permissions and accepts a manual run intent', async ({ page, baseURL }) => {
    await open(page, baseURL, 'scheduler-form')
    const scheduler = page.getByRole('dialog', { name: 'Scheduler', exact: true })
    await scheduler.getByRole('button', { name: 'Target', exact: true }).click()
    await scheduler.getByRole('textbox', { name: 'Folder', exact: true }).fill('/home/demo/field-notes')
    await scheduler.getByRole('button', { name: 'Policies', exact: true }).click()
    await expect(scheduler.getByRole('combobox', { name: 'Permission policy', exact: true })).toHaveValue('ask')
    await scheduler.getByRole('combobox', { name: 'Permission policy', exact: true }).selectOption('allow-all')
    await expect(scheduler.getByRole('button', { name: 'Save schedule', exact: true })).toBeDisabled()
    await scheduler.getByRole('checkbox', { name: /I explicitly allow all tool permissions/ }).check()
    const saved = page.waitForRequest((request) => request.method() === 'POST' && new URL(request.url()).pathname === '/api/schedules')
    await scheduler.getByRole('button', { name: 'Save schedule', exact: true }).click()
    expect((await saved).postDataJSON()).toMatchObject({
      target: { permissionPolicy: 'allow-all', folderTrust: 'ask', mode: 'autopilot' }, workspace: 'checkout',
    })
    await expect(scheduler.getByRole('heading', { name: 'Morning field guide check', exact: true })).toBeVisible()
    const run = page.waitForRequest((request) => request.method() === 'POST' &&
      new URL(request.url()).pathname.startsWith('/api/schedules/') && new URL(request.url()).pathname.endsWith('/run'))
    await scheduler.getByRole('button', { name: 'Run Morning field guide check now', exact: true }).click()
    expect((await run).postDataJSON()).toEqual({})
  })

  test('preserves a schedule draft across another device revision and reloads only on request', async ({ page, baseURL }) => {
    await open(page, baseURL, 'scheduler')
    const scheduler = page.getByRole('dialog', { name: 'Scheduler', exact: true })
    await scheduler.getByRole('button', { name: 'Edit Daily workspace review', exact: true }).click()
    await scheduler.getByRole('textbox', { name: 'Name', exact: true }).fill('Local edited draft')
    await page.evaluate(async () => {
      const response = await fetch('/api/schedules/fixture-daily-review', {
        method: 'PATCH', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ revision: 1, name: 'Changed on another device' }),
      })
      if (!response.ok) throw new Error('Synthetic concurrent update failed')
    })
    await scheduler.getByRole('button', { name: 'Policies', exact: true }).click()
    await scheduler.getByRole('button', { name: 'Save schedule', exact: true }).click()
    await expect(scheduler.getByRole('alert').first()).toContainText('Conflict')
    await scheduler.getByRole('button', { name: 'Details', exact: true }).click()
    await expect(scheduler.getByRole('textbox', { name: 'Name', exact: true })).toHaveValue('Local edited draft')
    await scheduler.getByRole('button', { name: 'Reload latest (replace draft)', exact: true }).click()
    await expect(scheduler.getByRole('textbox', { name: 'Name', exact: true })).toHaveValue('Changed on another device')
  })

  test('opens a scheduled notification in its scheduler run history when available', async ({ page, baseURL }) => {
    const handle = await open(page, baseURL, 'notification-panel')
    await page.evaluate(async () => {
      const { settings } = await fetch('/api/settings').then((response) => response.json())
      const response = await fetch('/api/settings', {
        method: 'PATCH', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ changes: { previewFeatures: {
          value: { ...settings.values.previewFeatures, schedulerView: true }, baseRevision: settings.revision,
        } } }),
      })
      if (!response.ok) throw new Error('Synthetic scheduler preview update failed')
    })
    await page.getByRole('dialog', { name: 'Notifications', exact: true })
      .getByRole('button', { name: 'Daily workspace review · missed', exact: true }).click()
    const scheduler = page.getByRole('dialog', { name: 'Scheduler', exact: true })
    await expect(scheduler).toBeVisible()
    await expect(scheduler.locator('li[data-linked="true"]')).toContainText('missed')
    await expect(scheduler.locator('li[data-linked="true"]')).toBeInViewport()
    expect(handle.requests).toContainEqual({ method: 'GET', path: '/api/schedules/fixture-daily-review/runs?limit=200' })
    await scheduler.getByRole('button', { name: 'History for Weekly release digest', exact: true }).click()
    const otherHistory = scheduler.getByRole('region', { name: 'Run history for Weekly release digest', exact: true })
    await expect(otherHistory).toContainText('No runs yet.')
    await expect(scheduler.getByText('The linked run is no longer in retained history.')).toHaveCount(0)
    await expect(otherHistory.locator('li[data-linked="true"]')).toHaveCount(0)
    await scheduler.getByRole('button', { name: 'History for Daily workspace review', exact: true }).click()
    await expect(scheduler.getByRole('region', { name: 'Run history for Daily workspace review', exact: true })).toContainText('interrupted')
    await expect(scheduler.locator('li[data-linked="true"]')).toHaveCount(0)
  })

  test('requires choosing a paired computer before saving an unavailable schedule target', async ({ page, baseURL }) => {
    const handle = await open(page, baseURL, 'scheduler-unpaired-target')
    const scheduler = page.getByRole('dialog', { name: 'Scheduler', exact: true })
    const computer = scheduler.getByRole('combobox', { name: 'Computer', exact: true })
    await expect(computer).toHaveValue('fixture-retired')
    await expect(computer.locator('option:checked')).toHaveText('fixture-retired (not paired)')
    await scheduler.getByRole('button', { name: 'Policies', exact: true }).click()
    await expect(scheduler.getByRole('button', { name: 'Save schedule', exact: true })).toBeDisabled()
    expect(handle.requests.some((request) => request.method === 'PATCH' && request.path === '/api/schedules/fixture-daily-review')).toBe(false)
    await scheduler.getByRole('button', { name: 'Target', exact: true }).click()
    await computer.selectOption('fixture-studio')
    await scheduler.getByRole('button', { name: 'Policies', exact: true }).click()
    const saved = page.waitForRequest((request) => request.method() === 'PATCH' && new URL(request.url()).pathname === '/api/schedules/fixture-daily-review')
    await scheduler.getByRole('button', { name: 'Save schedule', exact: true }).click()
    expect((await saved).postDataJSON()).toMatchObject({ target: { computerId: 'fixture-studio' } })
    await expect(scheduler.getByRole('heading', { name: 'Daily workspace review', exact: true })).toBeVisible()
  })

  test('hands a pending schedule proposal to Oracle without approving it', async ({ page, baseURL }) => {
    const handle = await open(page, baseURL, 'scheduler')
    const scheduler = page.getByRole('dialog', { name: 'Scheduler', exact: true })
    await scheduler.getByRole('region', { name: 'Pending Oracle proposals' })
      .getByRole('button', { name: 'Review in Oracle', exact: true }).click()
    await expect(scheduler).toBeHidden()
    await expect(page.getByRole('region', { name: 'Schedule approvals' })).toContainText('Morning workspace review')
    await expect(page.getByRole('button', { name: 'Approve', exact: true })).toBeVisible()
    expect(handle.requests.some((request) => request.method === 'POST' && request.path.includes('/proposals/'))).toBe(false)
  })

  test('opens canonical schedule links directly without relying on a session selection', async ({ page, baseURL }) => {
    await open(page, baseURL, 'scheduler')
    const url = new URL(page.url())
    url.searchParams.delete('session')
    url.searchParams.set('schedule', 'fixture-daily-review')
    url.searchParams.set('run', 'fictional-run-1')
    await page.goto(url.href)
    const scheduler = page.getByRole('dialog', { name: 'Scheduler', exact: true })
    await expect(scheduler).toBeVisible()
    await expect(scheduler.locator('li[data-linked="true"]')).toContainText('missed')
  })

  test('keeps schedule management available for a stale history link', async ({ page, baseURL }) => {
    await open(page, baseURL, 'scheduler-stale-link')
    const scheduler = page.getByRole('dialog', { name: 'Scheduler', exact: true })
    await expect(scheduler.getByRole('status')).toContainText('This schedule no longer exists.')
    await scheduler.getByRole('button', { name: 'Show all schedules', exact: true }).click()
    await expect(scheduler.getByText('This schedule no longer exists.')).toHaveCount(0)
    await expect(scheduler.getByRole('button', { name: 'Edit Daily workspace review', exact: true })).toBeVisible()
  })

  test('preserves duplicate-name reasons and the editable draft', async ({ page, baseURL }) => {
    await open(page, baseURL, 'scheduler-name-conflict')
    const scheduler = page.getByRole('dialog', { name: 'Scheduler', exact: true })
    await expect(scheduler.getByRole('alert')).toContainText('A non-archived schedule already has this name')
    await expect(scheduler.getByRole('textbox', { name: 'Name', exact: true })).toHaveValue('Daily workspace review')
  })

  for (const viewport of uiViewports.filter((entry) => entry.name === 'desktop' || entry.name === 'phone')) {
    test(`retries incompatible host telemetry only on request at ${viewport.name}`, async ({ page, baseURL }, testInfo) => {
      await page.setViewportSize(viewport.viewport)
      await open(page, baseURL, 'host-monitor')
      const monitor = page.getByRole('dialog', { name: 'Host monitor', exact: true })
      await monitor.getByRole('button', { name: 'Close', exact: true }).click()
      let incompatible = true
      let invalidReads = 0
      await page.route('**/api/computers/fixture-studio/host', async (route) => {
        if (!incompatible) { await route.fallback(); return }
        invalidReads++
        await route.fulfill({ status: 502, json: {
          error: 'This computer returned invalid host telemetry', code: 'HOST_TELEMETRY_INVALID',
        } })
      })
      // Closing a view can return a phone reader to the open drawer; open it only when it is closed.
      const sessions = page.getByRole('button', { name: 'Open sessions', exact: true })
      if (!await page.locator('.sidebar-scrim').isVisible() && await sessions.isVisible()) await sessions.click()
      await page.getByRole('button', { name: 'Host monitor', exact: true }).click()
      await expect(monitor.getByRole('alert')).toContainText('Update this computer')
      const retry = monitor.getByRole('button', { name: 'Retry', exact: true })
      await expect(retry).toBeVisible()
      expect(await retry.evaluate((element) => element.getBoundingClientRect().height)).toBeGreaterThanOrEqual(40)
      await assertNoHorizontalOverflow(page)
      await page.screenshot({ path: testInfo.outputPath(`${viewport.name}-host-incompatible.png`), animations: 'disabled' })
      expect(invalidReads).toBe(1)
      incompatible = false
      await retry.click()
      await expect(monitor).toContainText('fixture-studio-fictional')
      await expect(monitor.getByRole('alert')).toHaveCount(0)
      await expect(retry).toHaveCount(0)
    })
  }

  test('announces unread counts, opens notifications and dismisses a single grouped item in one batch', async ({ page, baseURL }) => {
    await open(page, baseURL, 'notification-panel')
    const panel = page.getByRole('dialog', { name: 'Notifications', exact: true })
    await panel.getByRole('button', { name: 'Close', exact: true }).click()
    const bell = page.getByRole('button', { name: 'Notifications, 5 unread', exact: true })
    await expect(bell.locator('.shell-badge')).toHaveText('5')
    await bell.click()
    const batch = page.waitForRequest((request) => new URL(request.url()).pathname === '/api/notifications/bulk')
    await panel.getByRole('button', { name: 'Dismiss Workspace review complete', exact: true }).click()
    expect((await batch).postDataJSON()).toEqual({ ids: ['2'.padStart(64, '0')], action: 'dismiss' })
    await expect(panel.getByRole('button', { name: 'Workspace review needs you', exact: true })).toBeVisible()
    await panel.getByRole('button', { name: 'Close', exact: true }).click()
    await expect(page.getByRole('button', { name: 'Notifications, 4 unread', exact: true })).toBeVisible()
  })

  test('keeps scheduled notifications without a session available when Scheduler is unavailable', async ({ page, baseURL }) => {
    await open(page, baseURL, 'notification-panel')
    const panel = page.getByRole('dialog', { name: 'Notifications', exact: true })
    await panel.getByRole('button', { name: 'Daily workspace review · missed', exact: true }).click()
    await expect(panel).toBeVisible()
    await expect(page.getByText('This view is being prepared for the next preview.')).toHaveCount(0)
  })
})
