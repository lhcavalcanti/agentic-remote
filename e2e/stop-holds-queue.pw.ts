import { expect, test } from '@playwright/test'
import { createWorkspaceFixtureState, setupWorkspaceFixture } from './workspace-fixtures'

// Stop holds the queue until the reader lets it go (#1170).
test('holds the queue after Stop until the reader sends it', async ({ page, baseURL }) => {
  const state = createWorkspaceFixtureState()
  const session = state.sessions[0]!
  session.status = 'running'
  session.activity = 'Working on the synthetic task'
  session.queuedPrompts = [{ id: 'waiting', content: 'Synthetic queued follow-up', createdAt: '2026-09-04T16:30:00.000Z' }]
  session.queuedCount = 1
  const fixture = await setupWorkspaceFixture(page, {
    baseUrl: baseURL!, state, knowledgeMode: 'hidden', selectedSessionId: session.id,
  })
  await page.goto(fixture.url)

  await page.getByRole('button', { name: 'Stop response' }).click()
  const line = page.getByRole('group', { name: 'Queue held since Stop' })
  await expect(line).toContainText('1 message waiting since you pressed Stop.')

  await line.getByRole('button', { name: 'Send it' }).click()
  await expect(line).toHaveCount(0)
  const path = `/api/computers/${session.computerId}/sessions/${session.id}`
  expect(fixture.requests.map((request) => `${request.method} ${request.path}`))
    .toEqual(expect.arrayContaining([`POST ${path}/cancel`, `PUT ${path}/queue`]))
  fixture.assertHealthy()
})

// The permission card's Stop is the app's Stop; a card read only from the pane keeps its reply (#1170).
for (const [kind, name, holds] of [['shell', 'Stop', true], ['terminal', 'Go back', false]] as const) {
  test(`the ${kind} permission card's ${name} ${holds ? 'holds the queue' : 'still replies'}`, async ({ page, baseURL }) => {
    const state = createWorkspaceFixtureState()
    const session = state.sessions[0]!
    session.status = 'running'
    session.executionMode = 'tmux'
    session.queuedPrompts = [{ id: 'waiting', content: 'Synthetic queued follow-up', createdAt: '2026-09-04T16:30:00.000Z' }]
    session.queuedCount = 1
    session.pendingPermission = {
      requestId: 'synthetic-permission', title: 'Synthetic permission', kind,
      options: [
        { optionId: 'terminal:allow', name: 'Allow once', kind: 'allow_once' },
        { optionId: 'terminal:stop', name, kind: 'reject_once' },
      ],
    }
    const fixture = await setupWorkspaceFixture(page, {
      baseUrl: baseURL!, state, knowledgeMode: 'hidden', selectedSessionId: session.id,
    })
    await page.goto(fixture.url)
    const path = `/api/computers/${session.computerId}/sessions/${session.id}`
    const cancelled = page.waitForRequest((request) => request.url().endsWith(`${path}/cancel`), { timeout: 5_000 })
      .catch(() => undefined)

    await page.locator('.permission-card').getByRole('button', { name, exact: true }).click()
    await expect(page.locator('.permission-card')).toHaveCount(0)

    const sent = fixture.requests.map((request) => `${request.method} ${request.path}`)
    if (holds) {
      expect(sent).toContain(`POST ${path}/cancel`)
      // It names its card, so a stale card cannot stop a newer turn.
      expect((await cancelled)?.postDataJSON()).toEqual({ hold: true, card: 'synthetic-permission' })
      expect(sent).not.toContain(`POST ${path}/permissions/synthetic-permission`)
      await expect(page.getByRole('group', { name: 'Queue held since Stop' }))
        .toContainText('1 message waiting since you pressed Stop.')
    } else {
      expect(sent).toContain(`POST ${path}/permissions/synthetic-permission`)
      expect(sent).not.toContain(`POST ${path}/cancel`)
    }
    fixture.assertHealthy()
  })
}

test('offers Send it beside background commands', async ({ page, baseURL }) => {
  const state = createWorkspaceFixtureState()
  const session = state.sessions[0]!
  session.status = 'idle'
  session.executionMode = 'tmux'
  session.deliveryHeldBy = 'background-commands'
  session.queuedPrompts = [{
    id: 'waiting', content: 'Synthetic queued follow-up', createdAt: '2026-09-04T16:30:00.000Z',
    stoppedAt: '2026-09-04T16:31:00.000Z',
  }]
  session.queuedCount = 1
  const fixture = await setupWorkspaceFixture(page, {
    baseUrl: baseURL!, state, knowledgeMode: 'hidden', selectedSessionId: session.id,
  })
  await page.goto(fixture.url)

  await expect(page.getByRole('group', { name: 'Queue held since Stop' }).getByRole('button', { name: 'Send it' }))
    .toBeVisible()
  fixture.assertHealthy()
})
