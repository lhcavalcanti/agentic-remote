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

// The permission card's Stop is its reply, asking to hold the queue; a card read only from the pane holds nothing (#1170).
for (const [kind, name, holds] of [['shell', 'Stop', true], ['terminal', 'Go back', false]] as const) {
  test(`the ${kind} permission card's ${name} ${holds ? 'holds the queue' : 'holds nothing'}`, async ({ page, baseURL }) => {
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
    const replied = page.waitForRequest((request) => request.url().endsWith(`${path}/permissions/synthetic-permission`))

    await page.locator('.permission-card').getByRole('button', { name, exact: true }).click()
    await expect(page.locator('.permission-card')).toHaveCount(0)

    // A reply to that card, so a stale card cannot stop a newer turn; an older hub drops `hold`.
    expect((await replied).postDataJSON()).toEqual({ optionId: 'terminal:stop', hold: true })
    expect(fixture.requests.map((request) => `${request.method} ${request.path}`)).not.toContain(`POST ${path}/cancel`)
    const line = page.getByRole('group', { name: 'Queue held since Stop' })
    if (holds) await expect(line).toContainText('1 message waiting since you pressed Stop.')
    else await expect(line).toHaveCount(0)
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

// A short phone has no room for both, or Send and the microphone leave the window.
for (const [width, height, waits] of [[844, 390, true], [320, 568, true], [375, 667, false]] as const) test.describe(`at ${width}x${height}`, () => {
  test.use({ hasTouch: true, viewport: { width, height } })

  test(`an unfinished recording ${waits ? 'waits for' : 'shows beside'} the held queue, with Send and the microphone in view`, async ({ page, baseURL }) => {
    const state = createWorkspaceFixtureState()
    state.settings = { revision: 1, values: { previewFeatures: { uiV2: true } }, keyRevisions: { previewFeatures: 1 } }
    const session = state.sessions[0]!
    session.status = 'idle'
    session.queuedPrompts = [{
      id: 'waiting', content: 'Synthetic queued follow-up', createdAt: '2026-09-04T16:30:00.000Z',
      stoppedAt: '2026-09-04T16:31:00.000Z',
    }]
    session.queuedCount = 1
    const fixture = await setupWorkspaceFixture(page, {
      baseUrl: baseURL!, state, knowledgeMode: 'hidden', selectedSessionId: session.id,
    })
    await page.goto(fixture.url)
    const held = page.getByRole('group', { name: 'Queue held since Stop' })
    await expect(held).toBeVisible()
    await page.evaluate((target) => new Promise<void>((resolve) => {
      indexedDB.open('agentic-remote-recordings').onsuccess = (opened) => {
        const database = (opened.target as IDBOpenDBRequest).result
        const writing = database.transaction('recordings', 'readwrite')
        writing.objectStore('recordings').put({ id: 'left', target, startedAt: Date.now(), type: 'audio/wav', seconds: 42 })
        writing.oncomplete = () => {
          database.close()
          dispatchEvent(new Event('agentic-remote:recordings-changed'))
          resolve()
        }
      }
    }), `${session.computerId}:${session.id}`)
    const row = page.getByRole('group', { name: 'Unfinished recording', includeHidden: true })
    const inView = async () => {
      for (const name of ['Send message', 'Start microphone recording']) {
        await expect(page.getByRole('button', { name })).toBeInViewport({ ratio: 1 })
      }
    }
    await expect(row).toHaveCount(1)
    await expect(row).toBeVisible({ visible: !waits })
    await inView()

    await held.getByRole('button', { name: 'Send it' }).click()
    await expect(row).toBeVisible()
    await inView()
    fixture.assertHealthy()
  })
})
