// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { ManagedSession, RuntimeModelOption, SessionRuntimeInfo } from '../../shared/contracts'
import { configureRuntime, executeCommand, getRuntimeOptions } from '../api'
import { RuntimeDialog } from './RuntimeDialog'

vi.mock('../api', () => ({
  configureRuntime: vi.fn(),
  executeCommand: vi.fn(),
  getRuntimeOptions: vi.fn(),
}))

const models: RuntimeModelOption[] = [
  {
    id: 'gpt-5.6-luna', name: 'GPT 5.6 Luna', reasoningEfforts: ['low', 'medium', 'high'],
    defaultReasoningEffort: 'medium', contextTiers: ['default'], contextTokenLimits: { default: 200_000 },
  },
  {
    id: 'gpt-6.2-sol', name: 'GPT 6.2 Sol', reasoningEfforts: ['low', 'medium', 'high', 'xhigh'],
    defaultReasoningEffort: 'medium', contextTiers: ['default', 'long_context'],
    contextTokenLimits: { default: 400_000, long_context: 1_000_000 },
  },
  {
    id: 'small-model', name: 'Small model', reasoningEfforts: ['low'], defaultReasoningEffort: 'low',
    contextTiers: ['default'], contextTokenLimits: { default: 32_000 },
  },
  {
    id: 'no-default', name: 'No default', reasoningEfforts: ['low', 'high'],
    contextTiers: ['default'], contextTokenLimits: { default: 200_000 },
  },
]

const runtime: SessionRuntimeInfo = {
  model: 'gpt-5.6-luna', reasoningEffort: 'high', contextTier: 'default', mode: 'interactive', contextTokens: 50_000,
}

const terminal: ManagedSession = {
  id: 'session-1', computerId: 'computer-1', computerName: 'Workstation', provider: 'copilot',
  executionMode: 'tmux', cwd: '/home/me/project', title: 'Plan the release',
  updatedAt: '2026-12-23T00:00:00.000Z', status: 'idle', isOpen: true, messages: [], runtime,
}

beforeEach(() => {
  vi.mocked(getRuntimeOptions).mockImplementation(async () => ({ current: { ...runtime }, models }))
  vi.mocked(executeCommand).mockImplementation(async () => terminal)
  vi.mocked(configureRuntime).mockImplementation(async () => terminal)
})

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

async function show(session: ManagedSession = terminal) {
  const onConfigured = vi.fn()
  const view = render(<RuntimeDialog open session={session} onClose={vi.fn()} onConfigured={onConfigured} />)
  const dialog = within(screen.getByRole('dialog', { name: 'Model and context' }))
  const model = await dialog.findByRole('combobox', { name: 'Model' })
  const pick = (id: string) => fireEvent.change(model, { target: { value: id } })
  const effort = () => dialog.getByRole('combobox', { name: 'Reasoning effort' })
  const line = () => dialog.getByRole('status')
  return { ...view, dialog, model, pick, effort, line, onConfigured }
}

it('queues a model-only change as /model, with the new model’s default effort, while idle', async () => {
  const { dialog, pick, effort, line, onConfigured } = await show()

  pick('gpt-6.2-sol')

  expect(effort()).toHaveValue('medium')
  expect(line()).toHaveTextContent('Switches without a restart. Effort becomes medium, this model’s default.')
  const apply = dialog.getByRole('button', { name: 'Apply' })
  expect(apply).toHaveAccessibleDescription(line().textContent!)
  fireEvent.click(apply)
  await waitFor(() => expect(onConfigured).toHaveBeenCalledWith(terminal, undefined))
  expect(executeCommand).toHaveBeenCalledWith('computer-1', 'session-1', { command: '/model gpt-6.2-sol', enqueue: true })
  expect(configureRuntime).not.toHaveBeenCalled()
})

it('queues a model-only change after the turn while the agent works, and announces it', async () => {
  const { dialog, pick, line, onConfigured } = await show({ ...terminal, status: 'running' })

  pick('gpt-6.2-sol')

  expect(line()).toHaveTextContent('Switches after this turn, without a restart. Effort becomes medium, this model’s default.')
  fireEvent.click(dialog.getByRole('button', { name: 'Apply after this turn' }))
  await waitFor(() => expect(onConfigured).toHaveBeenCalledWith(terminal, 'Model change queued: GPT 6.2 Sol'))
  expect(executeCommand).toHaveBeenCalledWith('computer-1', 'session-1', { command: '/model gpt-6.2-sol', enqueue: true })
})

it('says the switch waits for the queued messages, and for a /model already waiting', async () => {
  const queued = [
    { id: 'q1', content: '/model gpt-6.1-sol', command: true, createdAt: '2026-12-23T00:00:00.000Z' },
    { id: 'q2', content: 'Then run the tests', createdAt: '2026-12-23T00:00:01.000Z' },
  ]
  const { pick, line } = await show({ ...terminal, status: 'running', queuedPrompts: queued })

  pick('gpt-6.2-sol')

  expect(line()).toHaveTextContent(
    'Switches after the 2 queued messages, without a restart. Effort becomes medium, this model’s default. ' +
    '/model gpt-6.1-sol is waiting in the queue; this one runs after it.',
  )
})

it('keeps effort, context and mode changes to idle restarts, and says why while the agent works', async () => {
  const { dialog, pick, effort, line } = await show({ ...terminal, status: 'running' })

  fireEvent.change(effort(), { target: { value: 'low' } })
  expect(line()).toHaveTextContent('Changing effort restarts Copilot, so it applies only while idle. The conversation is kept.')
  expect(dialog.getByRole('button', { name: 'Apply' })).toBeDisabled()

  pick('gpt-6.2-sol')
  fireEvent.change(effort(), { target: { value: 'high' } })
  expect(line()).toHaveTextContent(
    'Changing effort restarts Copilot, so it applies only while idle. The conversation is kept. ' +
    'Change only the model to switch after this turn.',
  )
  expect(dialog.getByRole('button', { name: 'Apply' })).toBeDisabled()
})

it('restarts as today for an effort change while idle', async () => {
  const { dialog, effort, onConfigured } = await show()

  fireEvent.change(effort(), { target: { value: 'low' } })
  fireEvent.click(dialog.getByRole('button', { name: 'Apply' }))

  await waitFor(() => expect(onConfigured).toHaveBeenCalledWith(terminal))
  expect(configureRuntime).toHaveBeenCalledWith('computer-1', 'session-1', {
    model: 'gpt-5.6-luna', reasoningEffort: 'low', contextTier: 'default', mode: 'interactive',
  })
  expect(executeCommand).not.toHaveBeenCalled()
})

it.each([
  ['too large', 50_000],
  ['of unknown size', undefined],
])('never sends /model for a conversation %s for the new model', async (_case, contextTokens) => {
  vi.mocked(getRuntimeOptions).mockImplementation(async () => ({ current: { ...runtime, contextTokens }, models }))
  const session = { ...terminal, runtime: { ...runtime, contextTokens } }
  const running = await show({ ...session, status: 'running' })

  running.pick(contextTokens ? 'small-model' : 'gpt-6.2-sol')
  const name = contextTokens ? 'Small model' : 'GPT 6.2 Sol'
  expect(running.line()).toHaveTextContent(
    `This conversation may not fit ${name}, so the change restarts Copilot and applies only while idle.`,
  )
  expect(running.dialog.getByRole('button', { name: 'Apply' })).toBeDisabled()
  running.unmount()

  const idle = await show(session)
  idle.pick(contextTokens ? 'small-model' : 'gpt-6.2-sol')
  fireEvent.click(idle.dialog.getByRole('button', { name: 'Apply' }))
  await waitFor(() => expect(configureRuntime).toHaveBeenCalled())
  expect(executeCommand).not.toHaveBeenCalled()
})

it('offers the model’s own default effort when it advertises none, and sends /model with it', async () => {
  const { dialog, pick, effort, line } = await show()

  pick('no-default')

  expect(effort()).toHaveDisplayValue('This model’s own default')
  expect(line()).toHaveTextContent('Switches without a restart. Effort becomes this model’s own default.')
  fireEvent.click(dialog.getByRole('button', { name: 'Apply' }))
  await waitFor(() => expect(executeCommand).toHaveBeenCalledWith(
    'computer-1', 'session-1', { command: '/model no-default', enqueue: true },
  ))
})

it('has nothing to apply until something changes, and picking the current model again undoes the change', async () => {
  const { dialog, pick, effort } = await show()
  const apply = dialog.getByRole('button', { name: 'Apply' })
  expect(apply).toBeDisabled()

  pick('gpt-6.2-sol')
  expect(apply).toBeEnabled()
  pick('gpt-5.6-luna')

  expect(effort()).toHaveValue('high')
  expect(apply).toBeDisabled()
})

it('keeps the pick and the focus when the session starts or ends a turn', async () => {
  const { dialog, model, pick, rerender, onConfigured } = await show()
  pick('gpt-6.2-sol')
  model.focus()

  rerender(<RuntimeDialog open session={{ ...terminal, status: 'running' }} onClose={vi.fn()} onConfigured={onConfigured} />)

  expect(getRuntimeOptions).toHaveBeenCalledTimes(1)
  expect(dialog.getByRole('combobox', { name: 'Model' })).toHaveValue('gpt-6.2-sol')
  expect(model).toHaveFocus()
  expect(dialog.getByRole('button', { name: 'Apply after this turn' })).toBeEnabled()
})

it('leaves SDK sessions as they are', async () => {
  const sdk = { ...terminal, executionMode: 'sdk' as const }
  const { dialog, pick, effort, onConfigured } = await show(sdk)

  pick('gpt-6.2-sol')

  expect(effort()).toHaveValue('low')
  fireEvent.click(dialog.getByRole('button', { name: 'Apply runtime settings' }))
  await waitFor(() => expect(onConfigured).toHaveBeenCalled())
  expect(configureRuntime).toHaveBeenCalledWith('computer-1', 'session-1', {
    model: 'gpt-6.2-sol', reasoningEffort: 'low', contextTier: 'default', mode: 'interactive',
  })
  expect(executeCommand).not.toHaveBeenCalled()
})

// The conversation keeps growing after the dialog opens: the larger count wins.
it('weighs the session’s live token count, not only the one read at opening', async () => {
  const { pick, line, rerender, dialog, onConfigured } = await show({ ...terminal, status: 'running' })

  rerender(
    <RuntimeDialog
      open
      session={{ ...terminal, status: 'running', runtime: { ...runtime, contextTokens: 250_000 } }}
      onClose={vi.fn()}
      onConfigured={onConfigured}
    />,
  )
  pick('no-default')

  expect(line()).toHaveTextContent(
    'This conversation may not fit No default, so the change restarts Copilot and applies only while idle.',
  )
  expect(dialog.getByRole('button', { name: 'Apply' })).toBeDisabled()
})

// The session's own status is live; the one read at opening can be older.
it('goes by the session’s status over the one the options were read with', async () => {
  vi.mocked(getRuntimeOptions).mockImplementation(async () => ({ current: { ...runtime }, models, status: 'running' }))
  const { dialog, pick } = await show()

  pick('gpt-6.2-sol')

  expect(dialog.getByRole('button', { name: 'Apply' })).toBeEnabled()
})

it('restores the current model’s effort and context but keeps an edited mode when it is picked again', async () => {
  const { dialog, pick, effort } = await show()
  const mode = dialog.getByRole('combobox', { name: 'Agent mode' })
  fireEvent.change(mode, { target: { value: 'plan' } })

  pick('gpt-6.2-sol')
  pick('gpt-5.6-luna')

  expect(effort()).toHaveValue('high')
  expect(dialog.getByRole('combobox', { name: 'Context size' })).toHaveValue('default')
  expect(mode).toHaveValue('plan')
})
