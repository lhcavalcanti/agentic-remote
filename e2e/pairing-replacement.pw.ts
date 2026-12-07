import { expect, test } from '@playwright/test'
import { createWorkspaceFixtureState, fixtureComputers, setupWorkspaceFixture } from './workspace-fixtures'

test('a stale tab keeps its draft without sending it to the replacement pairing', async ({ page, baseURL }) => {
  const state = createWorkspaceFixtureState()
  const oldComputer = fixtureComputers.find(({ id }) => id === 'fixture-build')!
  const oldSession = state.sessions.find(({ computerId }) => computerId === oldComputer.id)!
  Object.assign(oldSession, { status: 'idle', pendingPermission: undefined, pendingUserInput: undefined })
  const replacement = { ...oldComputer, id: 'fresh-pairing-id', name: 'Fresh pairing' }
  const replacementSession = {
    ...oldSession, computerId: replacement.id, computerName: replacement.name,
    title: 'Fresh pairing chat', messages: [],
  }
  const fixture = await setupWorkspaceFixture(page, {
    baseUrl: baseURL!, state, knowledgeMode: 'hidden', selectedSessionId: oldSession.id,
  })
  let computers = fixtureComputers
  await page.route((url) => url.pathname === '/api/computers', (route) =>
    route.fulfill({ json: { computers } }))
  const oldSendPath = `/api/computers/${oldComputer.id}/sessions/${oldSession.id}/messages`
  await page.route((url) => url.pathname === oldSendPath, (route) =>
    route.fulfill({ status: 404, json: { error: 'Computer not found' } }))

  await page.goto(fixture.url)
  const composer = page.getByRole('textbox', { name: 'Message' })
  await composer.fill('Draft for the old pairing')
  await page.getByRole('button', { name: 'Send message', exact: true }).click()
  await expect(page.getByText('Computer not found', { exact: true }).first()).toBeVisible()
  await expect(composer).toHaveValue('Draft for the old pairing')

  computers = [...fixtureComputers.filter(({ id }) => id !== oldComputer.id), replacement]
  state.sessions = [replacementSession, ...state.sessions.filter(({ computerId }) => computerId !== oldComputer.id)]
  await expect.poll(() => state.eventSockets.size).toBe(1)
  for (const socket of state.eventSockets) {
    for (const event of [
      { type: 'computer.removed', computerId: oldComputer.id },
      { type: 'computer.updated', computer: replacement },
      { type: 'session.upserted', session: replacementSession },
    ]) socket.send(JSON.stringify(event))
  }
  await page.getByRole('button', { name: /Fresh pairing chat/ }).click()
  await expect(composer).toHaveValue('')
  fixture.assertHealthy()
})
