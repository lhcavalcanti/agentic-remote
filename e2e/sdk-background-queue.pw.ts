import { expect, test } from '@playwright/test'
import type { BackgroundTaskSnapshot } from '../shared/contracts'
import { createWorkspaceFixtureState, setupWorkspaceFixture } from './workspace-fixtures'

test('offers Queue for an idle SDK session even when only shells are shown', async ({ page, baseURL }) => {
  const state = createWorkspaceFixtureState()
  const session = state.sessions[0]!
  session.executionMode = 'sdk'
  const snapshot: BackgroundTaskSnapshot = {
    tasks: [{
      id: 'shell', type: 'shell', description: 'Run checks', status: 'running',
      startedAt: '2026-09-04T16:30:00.000Z', canCancel: false,
    }],
    runningCount: 1,
    supported: true,
    hasRunningBackgroundAgent: true,
  }
  const fixture = await setupWorkspaceFixture(page, {
    baseUrl: baseURL!, state, knowledgeMode: 'hidden', selectedSessionId: session.id,
    taskSnapshots: { [`${session.computerId}:${session.id}`]: snapshot },
  })
  await page.goto(fixture.url)
  await page.getByRole('textbox', { name: 'Message' }).fill('Continue after the review')
  const queue = page.getByRole('button', { name: 'Queue message', exact: true })
  const send = page.getByRole('button', { name: 'Send message', exact: true })
  await expect(queue).toBeEnabled()
  await expect(send).toBeEnabled()

  await expect.poll(() => state.eventSockets.size).toBe(1)
  snapshot.hasRunningBackgroundAgent = false
  for (const socket of state.eventSockets) {
    socket.send(JSON.stringify({
      ...snapshot, type: 'session.tasks.updated',
      computerId: session.computerId, sessionId: session.id,
    }))
  }
  await expect(queue).toHaveCount(0)
  await expect(send).toBeEnabled()
  fixture.assertHealthy()
})
