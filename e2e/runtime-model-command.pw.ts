import { expect, test } from '@playwright/test'
import { createWorkspaceFixtureState, setupWorkspaceFixture } from './workspace-fixtures'
import { uiContextOptions } from './ui-scenes'

test.use(uiContextOptions)

test('a model change made while the agent works is queued as /model, without a restart', async ({ page, baseURL }) => {
  const state = createWorkspaceFixtureState()
  state.models[0]!.defaultReasoningEffort = 'medium'
  state.models.push({
    id: 'fixture-fast', name: 'Fast model', reasoningEfforts: ['low', 'medium', 'high'],
    defaultReasoningEffort: 'medium', contextTiers: ['default'], contextTokenLimits: { default: 128_000 },
  })
  const session = state.sessions[0]!
  session.status = 'running'
  session.activity = 'Reviewing the field guide'
  const fixture = await setupWorkspaceFixture(page, {
    baseUrl: baseURL!, state, knowledgeMode: 'hidden', modelSwitchCommand: true,
  })
  try {
    await page.goto(fixture.url)
    const opener = page.getByRole('button', { name: 'Configure model, effort, and context', exact: true })
    await opener.click()
    const dialog = page.getByRole('dialog', { name: 'Model and context', exact: true })
    await dialog.getByRole('combobox', { name: 'Model', exact: true }).selectOption('fixture-fast')
    await expect(dialog.getByRole('combobox', { name: 'Reasoning effort', exact: true })).toHaveValue('medium')
    const apply = dialog.getByRole('button', { name: 'Apply after this turn', exact: true })
    await expect(apply).toHaveAccessibleDescription(
      'Switches after this turn, without a restart. Effort becomes medium, this model’s default.',
    )
    await expect(page.getByTestId('composer-runtime'))
      .toHaveAttribute('aria-description', /^Session setup · model after this turn, other changes when idle\./)

    const sent = page.waitForRequest((request) => request.method() === 'POST' &&
      new URL(request.url()).pathname === `/api/computers/${session.computerId}/sessions/${session.id}/commands`)
    await apply.click()

    expect((await sent).postDataJSON()).toEqual({ command: '/model fixture-fast', enqueue: true })
    await expect(dialog).toBeHidden()
    await expect(opener).toBeFocused()
    await expect(page.getByRole('region', { name: 'Queued prompts' })).toContainText('/model fixture-fast')
  } finally { fixture.assertHealthy() }
})
