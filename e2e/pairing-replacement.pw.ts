import { expect, test } from '@playwright/test'
import { createWorkspaceFixtureState, fixtureComputers, setupWorkspaceFixture } from './workspace-fixtures'

test('a stale tab keeps its draft without sending it to the replacement pairing', async ({ page, baseURL }) => {
  const state = createWorkspaceFixtureState()
  const oldComputer = {
    ...fixtureComputers.find(({ id }) => id === 'fixture-build')!,
    lifecycleGeneration: 'old-fixture-pairing',
  }
  const oldSession = state.sessions.find(({ computerId }) => computerId === oldComputer.id)!
  Object.assign(oldSession, { status: 'idle', pendingPermission: undefined, pendingUserInput: undefined })
  const replacement = { ...oldComputer, id: 'fresh-pairing-id', name: 'Fresh pairing', lifecycleGeneration: 'fresh-fixture-pairing' }
  const replacementSession = {
    ...oldSession, computerId: replacement.id, computerName: replacement.name,
    title: 'Fresh pairing chat', messages: [],
  }
  const fixture = await setupWorkspaceFixture(page, {
    baseUrl: baseURL!, state, knowledgeMode: 'hidden', selectedSessionId: oldSession.id,
  })
  let computers = fixtureComputers.map((computer) => computer.id === oldComputer.id ? oldComputer : computer)
  await page.route((url) => url.pathname === '/api/computers', (route) =>
    route.fulfill({ json: { computers } }))
  const oldSendPath = `/api/computers/${oldComputer.id}/sessions/${oldSession.id}/messages`
  await page.route((url) => url.pathname === oldSendPath, (route) =>
    route.request().method() === 'POST'
      ? route.fulfill({ status: 404, json: { error: 'Computer not found' } })
      : route.fallback())
  const promptDestinations: string[] = []
  page.on('request', (request) => {
    const path = new URL(request.url()).pathname
    if (request.method() === 'POST' && /^\/api\/computers\/[^/]+\/sessions\/[^/]+\/messages$/.test(path)) {
      promptDestinations.push(path)
    }
  })

  await page.goto(fixture.url)
  const composer = page.getByRole('textbox', { name: 'Message', exact: true })
  await composer.fill('Draft for the old pairing')
  await page.getByRole('button', { name: 'Send message', exact: true }).click()
  await expect(page.getByText('Computer not found', { exact: true }).first()).toBeVisible()
  await expect(composer).toHaveValue('Draft for the old pairing')

  computers = [...fixtureComputers.filter(({ id }) => id !== oldComputer.id), replacement]
  const remainingSessions = state.sessions.filter(({ computerId }) => computerId !== oldComputer.id)
  state.sessions.splice(0, state.sessions.length, replacementSession, ...remainingSessions)
  await expect.poll(() => state.eventSockets.size).toBe(1)
  fixture.emit({ type: 'computer.removed', computerId: oldComputer.id, lifecycleGeneration: oldComputer.lifecycleGeneration })
  fixture.emit({ type: 'computer.updated', computer: replacement })
  fixture.emit({ type: 'session.upserted', session: replacementSession, lifecycleGeneration: replacement.lifecycleGeneration })
  const freshSessionPath = `/api/computers/${replacement.id}/sessions/${replacementSession.id}`
  const [detail] = await Promise.all([
    page.waitForResponse((response) =>
      response.request().method() === 'GET' && new URL(response.url()).pathname === freshSessionPath),
    page.getByRole('button', { name: /^Fresh pairing chat,/ }).click(),
  ])
  expect(detail.ok()).toBe(true)
  await expect(page.locator('.conversation-header__title strong')).toHaveText('Fresh pairing chat')
  await expect(composer).toHaveValue('')
  await expect(page.getByText('Draft for the old pairing', { exact: true })).toHaveCount(0)
  expect(promptDestinations).toEqual([oldSendPath])
  fixture.assertHealthy()
})
