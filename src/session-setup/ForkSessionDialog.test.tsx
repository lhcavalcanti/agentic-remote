// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { ManagedSession, RuntimeModelOption } from '../../shared/contracts'
import { getProviderRuntimeOptions } from '../api'
import { ForkSessionDialog } from './ForkSessionDialog'

vi.mock('../api', () => ({ getProviderRuntimeOptions: vi.fn() }))

const models: RuntimeModelOption[] = [
  {
    id: 'long-model', name: 'Long model', reasoningEfforts: ['medium', 'high'],
    contextTiers: ['default', 'long_context'], contextTokenLimits: { default: 200_000, long_context: 1_000_000 },
  },
  {
    id: 'short-model', name: 'Short model', reasoningEfforts: ['low'],
    contextTiers: ['default'], contextTokenLimits: { default: 128_000 },
  },
]

const parent: ManagedSession = {
  id: 'parent', computerId: 'computer-1', computerName: 'Workstation', provider: 'copilot',
  cwd: '/home/me/project', title: 'Plan the release', updatedAt: '2026-12-23T00:00:00.000Z',
  status: 'idle', isOpen: true, messages: [],
  runtime: { model: 'long-model', reasoningEffort: 'high', contextTier: 'long_context' },
}

beforeEach(() => {
  vi.mocked(getProviderRuntimeOptions).mockResolvedValue({ models })
})

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

function show(options: { contextSizes?: boolean; session?: ManagedSession } = {}) {
  const onSubmit = vi.fn()
  render(<ForkSessionDialog parent={options.session ?? parent} contextSizes={options.contextSizes ?? true}
    onSubmit={onSubmit} onClose={vi.fn()} />)
  return { dialog: within(screen.getByRole('dialog', { name: 'Fork session' })), onSubmit }
}

/** The context size, once the models are known. */
async function loadedSize(dialog: ReturnType<typeof within>) {
  const size = dialog.getByRole('combobox', { name: 'Context size' })
  await waitFor(() => expect(size).toBeEnabled())
  return size
}

it('starts at the parent’s context size, and at the model’s standard size for another model', async () => {
  const { dialog } = show()
  const size = await loadedSize(dialog)
  expect(size).toHaveValue('long_context')
  expect(within(size).getAllByRole('option').map((option) => option.textContent)).toEqual(['200k tokens', '1.0m tokens'])

  fireEvent.change(dialog.getByRole('combobox', { name: 'Model' }), { target: { value: 'short-model' } })
  expect(size).toHaveValue('default')
  expect(within(size).getAllByRole('option').map((option) => option.textContent)).toEqual(['128k tokens'])

  fireEvent.change(dialog.getByRole('combobox', { name: 'Model' }), { target: { value: 'long-model' } })
  expect(size).toHaveValue('long_context')
})

it('names the context sizes apart when the model reports no token limits', async () => {
  vi.mocked(getProviderRuntimeOptions).mockResolvedValue({
    models: [{ ...models[0], contextTokenLimits: undefined }],
  })
  const { dialog } = show()
  const size = await loadedSize(dialog)
  expect(within(size).getAllByRole('option').map((option) => option.textContent)).toEqual(['Standard', 'Long'])
})

it('names the context sizes apart when both report the same token limit', async () => {
  vi.mocked(getProviderRuntimeOptions).mockResolvedValue({
    models: [{ ...models[0], contextTokenLimits: { default: 1_000_000, long_context: 1_000_000 } }],
  })
  const { dialog } = show()
  const size = await loadedSize(dialog)
  expect(within(size).getAllByRole('option').map((option) => option.textContent))
    .toEqual(['1.0m tokens, standard', '1.0m tokens, long'])
})

it('holds the context size’s place while the models load, so the dialog does not grow', async () => {
  let answer!: (options: { models: RuntimeModelOption[] }) => void
  vi.mocked(getProviderRuntimeOptions).mockReturnValueOnce(new Promise((resolve) => { answer = resolve }))
  const { dialog } = show()
  const size = dialog.getByRole('combobox', { name: 'Context size' })
  expect(size).toBeDisabled()
  expect(within(size).getAllByRole('option').map((option) => option.textContent)).toEqual(['Loading sizes…'])

  await act(async () => answer({ models }))
  expect(dialog.getByRole('combobox', { name: 'Context size' })).toBe(size)
  expect(size).toBeEnabled()
  expect(size).toHaveValue('long_context')
})

it('keeps the context size’s place, without sending one, when the models cannot be read', async () => {
  vi.mocked(getProviderRuntimeOptions).mockRejectedValueOnce(new Error('offline'))
  const { dialog, onSubmit } = show()
  const size = dialog.getByRole('combobox', { name: 'Context size' })
  await waitFor(() => expect(within(size).getAllByRole('option').map((option) => option.textContent)).toEqual(['Automatic']))
  expect(size).toBeDisabled()
  fireEvent.click(dialog.getByRole('button', { name: 'Fork' }))
  expect(onSubmit).toHaveBeenCalledWith({ title: 'Plan the release (fork)', workspace: 'same-folder' })
})

it('starts at the standard size when the parent’s size is not one its model offers', async () => {
  const { dialog } = show({ session: { ...parent, runtime: { model: 'short-model', contextTier: 'long_context' } } })
  expect(await loadedSize(dialog)).toHaveValue('default')
})

it('leaves the parent’s context size implicit while it and the model are kept', async () => {
  const { dialog, onSubmit } = show()
  expect(await loadedSize(dialog)).toHaveValue('long_context')
  fireEvent.click(dialog.getByRole('button', { name: 'Fork' }))
  expect(onSubmit).toHaveBeenCalledWith({ title: 'Plan the release (fork)', workspace: 'same-folder' })
})

it('sends the chosen context size', async () => {
  const { dialog, onSubmit } = show()
  fireEvent.change(await loadedSize(dialog), { target: { value: 'default' } })
  fireEvent.click(dialog.getByRole('button', { name: 'Fork' }))
  expect(onSubmit).toHaveBeenCalledWith({
    title: 'Plan the release (fork)', workspace: 'same-folder', contextTier: 'default',
  })
})

it('offers no context size when the computer cannot fork with one', async () => {
  const { dialog, onSubmit } = show({ contextSizes: false })
  await dialog.findByRole('option', { name: 'Short model' })
  expect(dialog.queryByRole('combobox', { name: 'Context size' })).toBeNull()
  fireEvent.click(dialog.getByRole('button', { name: 'Fork' }))
  expect(onSubmit).toHaveBeenCalledWith({ title: 'Plan the release (fork)', workspace: 'same-folder' })
})

it('keeps a failed fork’s context size when Fork is confirmed before the models arrive', () => {
  vi.mocked(getProviderRuntimeOptions).mockReturnValue(new Promise(() => {}))
  const onSubmit = vi.fn()
  render(<ForkSessionDialog parent={parent} contextSizes onSubmit={onSubmit} onClose={vi.fn()}
    initial={{ title: 'Try a cache', workspace: 'same-folder', model: 'short-model', contextTier: 'default' }} />)
  fireEvent.click(screen.getByRole('button', { name: 'Fork' }))
  expect(onSubmit).toHaveBeenCalledWith({
    title: 'Try a cache', workspace: 'same-folder', model: 'short-model', contextTier: 'default',
  })
})

it('starts from the choices a failed fork was given', async () => {
  const onSubmit = vi.fn()
  render(<ForkSessionDialog parent={parent} contextSizes onSubmit={onSubmit} onClose={vi.fn()}
    initial={{ title: 'Try a cache', workspace: 'worktree', model: 'short-model', reasoningEffort: 'low', contextTier: 'default' }} />)
  const dialog = within(screen.getByRole('dialog', { name: 'Fork session' }))
  expect(dialog.getByRole('textbox', { name: 'Name' })).toHaveValue('Try a cache')
  expect(dialog.getByRole('radio', { name: /New worktree/ })).toBeChecked()
  await loadedSize(dialog)
  expect(dialog.getByRole('combobox', { name: 'Model' })).toHaveValue('short-model')
  expect(dialog.getByRole('combobox', { name: 'Effort' })).toHaveValue('low')
  fireEvent.click(dialog.getByRole('button', { name: 'Fork' }))
  await waitFor(() => expect(onSubmit).toHaveBeenCalledWith({
    title: 'Try a cache', workspace: 'worktree', model: 'short-model', reasoningEffort: 'low', contextTier: 'default',
  }))
})
