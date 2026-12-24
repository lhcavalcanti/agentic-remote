import { expect, test, type Page, type Route } from '@playwright/test'
import type { ConfigureRuntimeInput, ManagedSession } from '../shared/contracts'
import {
  createWorkspaceFixtureState,
  fixtureComputers,
  setupWorkspaceFixture,
  type WorkspaceFixture,
  type WorkspaceFixtureState,
} from './workspace-fixtures'

/**
 * A working Copilot terminal session on a computer that queues runtime
 * changes, with the owner's two pending-change routes stood in for. The
 * fixture's own runtime route takes only idle changes.
 */
async function openBusySession(page: Page, baseURL: string) {
  const state = createWorkspaceFixtureState()
  state.models[0]!.defaultReasoningEffort = 'medium'
  state.models.push({
    id: 'fixture-fast',
    name: 'Fast model',
    description: 'Second synthetic model used only in this browser fixture.',
    reasoningEfforts: ['low', 'medium', 'high'],
    defaultReasoningEffort: 'medium',
    contextTiers: ['default'],
    contextTokenLimits: { default: 128_000 },
  })
  const session = state.sessions[0]!
  session.status = 'running'
  session.activity = 'Reviewing the field guide'
  const fixture = await setupWorkspaceFixture(page, {
    baseUrl: baseURL, state, knowledgeMode: 'hidden', selectedSessionId: session.id,
    taskSnapshots: {
      [`${session.computerId}:${session.id}`]: { tasks: [], runningCount: 0, supported: true },
    },
  })
  const sessionPath = `/api/computers/${session.computerId}/sessions/${session.id}`
  const respond = (route: Route, body: unknown) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) })
  const publish = () => {
    session.revision = (session.revision ?? 0) + 1
    fixture.emit({ type: 'session.upserted', session: structuredClone(session) })
    return structuredClone(session)
  }

  await page.route((url) => url.pathname === '/api/computers', async (route) => {
    if (route.request().method() !== 'GET') return route.fallback()
    await respond(route, {
      computers: fixtureComputers.map((computer) => ({
        ...computer,
        providers: computer.providers?.map((provider) =>
          provider.id === 'copilot' ? { ...provider, supportsQueuedRuntimeChange: true } : provider),
      })),
    })
  })
  await page.route((url) => url.pathname === `${sessionPath}/runtime`, async (route) => {
    if (route.request().method() !== 'PATCH' || session.status === 'idle') return route.fallback()
    const input = route.request().postDataJSON() as ConfigureRuntimeInput
    session.pendingRuntime = { ...input, requestedAt: new Date().toISOString() }
    await respond(route, { session: publish() })
  })
  await page.route((url) => url.pathname === `${sessionPath}/runtime/pending`, async (route) => {
    if (route.request().method() !== 'DELETE') return route.fallback()
    delete session.pendingRuntime
    await respond(route, { session: publish() })
  })

  await page.goto(fixture.url)
  await expect.poll(() => state.eventSockets.size).toBe(1)
  return { fixture, state, session, sessionPath, publish }
}

async function queueFastModel(page: Page, sessionPath: string) {
  await page.getByTestId('composer-runtime').click()
  const dialog = page.getByRole('dialog', { name: 'Model and context', exact: true })
  await dialog.getByRole('combobox', { name: 'Model', exact: true }).selectOption('fixture-fast')
  await expect(dialog.getByTestId('runtime-consequence'))
    .toHaveText("Switches without a restart. Effort becomes medium, this model's default.")
  const changed = page.waitForRequest((request) =>
    request.method() === 'PATCH' && new URL(request.url()).pathname === `${sessionPath}/runtime`)
  await dialog.getByRole('button', { name: 'Apply after this turn', exact: true }).click()
  expect((await changed).postDataJSON()).toEqual({
    model: 'fixture-fast', reasoningEffort: 'medium', contextTier: 'default', mode: 'plan',
  })
  await expect(dialog).toBeHidden()
}

const pendingSummary = (page: Page) =>
  page.getByRole('status').filter({ hasText: 'Reasoning model → Fast model after this turn' })
const cancelPending = (page: Page) =>
  page.getByRole('button', { name: 'Cancel the queued model change', exact: true })

function finishTurn(
  session: ManagedSession,
  publish: () => ManagedSession,
) {
  const pending = session.pendingRuntime!
  session.status = 'idle'
  delete session.activity
  session.runtime = {
    ...session.runtime,
    model: pending.model,
    reasoningEffort: pending.reasoningEffort,
  }
  delete session.pendingRuntime
  publish()
}

function healthy(fixture: WorkspaceFixture, state: WorkspaceFixtureState) {
  expect(state.sessions[0]!.pendingRuntime).toBeUndefined()
  fixture.assertHealthy()
}

test('queues a model change while the agent works and shows the new model once the turn ends', async ({ page, baseURL }) => {
  const { fixture, state, session, sessionPath, publish } = await openBusySession(page, baseURL!)
  const chip = page.getByTestId('composer-runtime')
  await expect(chip).toContainText('fixture-model')
  await expect(chip).toHaveAccessibleDescription(/^Session setup · applies after this turn\./)

  await queueFastModel(page, sessionPath)
  await expect(pendingSummary(page)).toBeVisible()
  await expect(cancelPending(page)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Restart now', exact: true })).toHaveCount(0)
  await expect(chip).toContainText('fixture-model')

  finishTurn(session, publish)
  await expect(pendingSummary(page)).toHaveCount(0)
  await expect(cancelPending(page)).toHaveCount(0)
  await expect(chip).toContainText('fixture-fast')
  healthy(fixture, state)
})

test('cancels a queued model change and keeps the current model', async ({ page, baseURL }) => {
  const { fixture, state, sessionPath } = await openBusySession(page, baseURL!)
  const chip = page.getByTestId('composer-runtime')

  await queueFastModel(page, sessionPath)
  await expect(pendingSummary(page)).toBeVisible()
  const cancelled = page.waitForRequest((request) =>
    request.method() === 'DELETE' && new URL(request.url()).pathname === `${sessionPath}/runtime/pending`)
  await cancelPending(page).click()
  await cancelled
  await expect(pendingSummary(page)).toHaveCount(0)
  await expect(chip).toContainText('fixture-model')
  healthy(fixture, state)
})
