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
  await expect(line).toContainText('1 message is waiting since you pressed Stop.')

  await line.getByRole('button', { name: 'Send it' }).click()
  await expect(line).toHaveCount(0)
  const path = `/api/computers/${session.computerId}/sessions/${session.id}`
  expect(fixture.requests.filter(({ method }) => method === 'POST').map((request) => request.path))
    .toEqual(expect.arrayContaining([`${path}/cancel`, `${path}/queue/release`]))
  fixture.assertHealthy()
})
