import { expect, test } from '@playwright/test'
import { audioOwnerBinding } from '../shared/audio-owners'
import { createWorkspaceFixtureState, fixtureComputers, setupWorkspaceFixture } from './workspace-fixtures'

test('requires explicit reselection of a replacement without changing Conversation', async ({ page, baseURL }) => {
  const hub = { ...fixtureComputers[0], lifecycleGeneration: 'studio-pairing' }
  const replacement = {
    ...fixtureComputers[1],
    id: 'replacement-route',
    lifecycleGeneration: 'replacement-pairing',
    requiresExplicitAudioSelection: true,
  }
  const state = createWorkspaceFixtureState()
  state.settings.values.transcriptionOwner = {
    computerId: fixtureComputers[1].id,
    computerName: fixtureComputers[1].name,
    lifecycleGeneration: 'retired-pairing',
  }
  const conversationOwner = audioOwnerBinding(hub)
  state.settings.values.conversationOwner = conversationOwner
  const fixture = await setupWorkspaceFixture(page, { baseUrl: baseURL!, state })
  await page.route('**/api/computers', (route) =>
    route.fulfill({ json: { computers: [hub, replacement] } }))
  await page.goto(fixture.url)
  await page.getByRole('button', { name: 'App settings', exact: true }).click()
  const settings = page.getByRole('dialog', { name: 'App settings', exact: true })
  await settings.getByRole('button', { name: /^Oracle/ }).click()

  const dictation = settings.getByRole('combobox', { name: 'Dictation and transcription' })
  await expect(dictation.locator('option:checked')).toHaveText('Build node (reselection required)')
  await expect(settings.getByText('Build node is no longer paired. Choose a computer again.')).toBeVisible()
  await dictation.selectOption({ label: 'Build node' })
  await expect.poll(() => state.settings.values.transcriptionOwner).toEqual({
    computerId: 'replacement-route',
    computerName: 'Build node',
    lifecycleGeneration: 'replacement-pairing',
  })
  await expect(settings.getByRole('combobox', { name: 'Conversation', exact: true })
    .locator('option:checked')).toHaveText('Studio')
  expect(state.settings.values.conversationOwner).toEqual(conversationOwner)
  fixture.assertHealthy()
})
