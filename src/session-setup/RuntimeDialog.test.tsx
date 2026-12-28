// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { ManagedSession, RuntimeModelOption, SessionRuntimeInfo } from '../../shared/contracts'
import { configureRuntime, executeCommand, getRuntimeOptions } from '../api'
import { RuntimeDialog } from './RuntimeDialog'
import { switchesModelInPlace } from './runtime-presentation'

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

async function show(session: ManagedSession = terminal, modelSwitch = true) {
  const onConfigured = vi.fn()
  const view = render(
    <RuntimeDialog open session={session} modelSwitch={modelSwitch} onClose={vi.fn()} onConfigured={onConfigured} />,
  )
  const dialog = within(screen.getByRole('dialog', { name: 'Model and context' }))
  const model = await dialog.findByRole('combobox', { name: 'Model' })
  const pick = (id: string) => fireEvent.change(model, { target: { value: id } })
  const effort = () => dialog.getByRole('combobox', { name: 'Reasoning effort' })
  const line = () => dialog.getByRole('status')
  const context = () => dialog.getByRole('combobox', { name: 'Context size' })
  const again = (next: ManagedSession) => view.rerender(
    <RuntimeDialog open session={next} modelSwitch={modelSwitch} onClose={vi.fn()} onConfigured={onConfigured} />,
  )
  return { ...view, dialog, model, pick, effort, context, line, again, onConfigured }
}

const message = (id: string, content: string) => ({ id, content, createdAt: '2026-12-23T00:00:00.000Z' })
const waitingSwitch = (model: string) => ({ ...message('switch', `/model ${model}`), command: true })

// Copilot's /model gives the new model its long window when it has one.
it('queues a model-only change as /model, with what /model gives, while idle', async () => {
  const { dialog, pick, effort, context, line, onConfigured } = await show()

  pick('gpt-6.2-sol')

  expect(effort()).toHaveValue('medium')
  expect(context()).toHaveValue('long_context')
  expect(line()).toHaveTextContent(
    'Switches without a restart. Effort becomes medium, this model’s default, and the context becomes its long window.',
  )
  const apply = dialog.getByRole('button', { name: 'Apply' })
  expect(apply).toHaveAccessibleDescription(line().textContent!)
  fireEvent.click(apply)
  await waitFor(() => expect(onConfigured).toHaveBeenCalledWith(terminal, 'Model change sent: GPT 6.2 Sol.'))
  expect(executeCommand).toHaveBeenCalledWith('computer-1', 'session-1', { command: '/model gpt-6.2-sol', enqueue: true })
  expect(configureRuntime).not.toHaveBeenCalled()
})

it('queues a model-only change after the turn while the agent works, and announces it', async () => {
  const returned = { ...terminal, status: 'running' as const, queuedPrompts: [waitingSwitch('gpt-6.2-sol')] }
  vi.mocked(executeCommand).mockResolvedValue(returned)
  const { dialog, pick, line, onConfigured } = await show({ ...terminal, status: 'running' })

  pick('gpt-6.2-sol')

  expect(line()).toHaveTextContent('Switches after this turn, without a restart. Effort becomes medium, this model’s default')
  fireEvent.click(dialog.getByRole('button', { name: 'Apply after this turn' }))
  await waitFor(() => expect(onConfigured).toHaveBeenCalledWith(returned, 'Model change queued: GPT 6.2 Sol.'))
  expect(executeCommand).toHaveBeenCalledWith('computer-1', 'session-1', { command: '/model gpt-6.2-sol', enqueue: true })
})


it.each([
  ['running', [message('q1', 'Run the tests'), message('q2', 'Then the e2e')], 'after the 2 queued messages, '],
  ['idle', [message('q1', 'Run the tests')], 'after the queued message, '],
] as const)('waits for the queue, %s', async (status, queuedPrompts, when) => {
  const { dialog, pick, line } = await show({ ...terminal, status, queuedPrompts: [...queuedPrompts] })

  pick('no-default')

  expect(line()).toHaveTextContent(`Switches ${when}without a restart.`)
  expect(dialog.getByRole('button', { name: 'Apply after the queue' })).toBeEnabled()
})

it('names the last /model waiting in the queue, the one that decides', async () => {
  const { dialog, pick, line } = await show({
    ...terminal, queuedPrompts: [waitingSwitch('gpt-6.2-sol'), { ...waitingSwitch('small-model'), id: 'switch-2' }],
  })

  // Removing one would not keep the session where it is, so nothing is promised.
  expect(line()).toHaveTextContent(
    '2 model switches are waiting in the queue; the last one is /model small-model.',
  )
  expect(line()).not.toHaveTextContent('Remove it there')
  pick('small-model')
  expect(dialog.getByRole('button', { name: 'Apply after the queue' })).toBeDisabled()
})

// The announcement follows what the hub did, not what the dialog expected.
it('announces an idle switch as queued when the hub kept it in the queue', async () => {
  const returned = { ...terminal, queuedPrompts: [waitingSwitch('gpt-6.2-sol')] }
  vi.mocked(executeCommand).mockResolvedValue(returned)
  const { dialog, pick, onConfigured } = await show()

  pick('gpt-6.2-sol')
  fireEvent.click(dialog.getByRole('button', { name: 'Apply' }))
  await waitFor(() => expect(onConfigured).toHaveBeenCalledWith(returned, 'Model change queued: GPT 6.2 Sol.'))
})

// The session's own failure message speaks; the dialog adds no second word.
it.each([
  ['failed', { failedPrompt: { content: '/model gpt-6.2-sol', failedAt: '2026-12-23T00:00:01.000Z' } }],
  ['with a queue error on its row', {
    queuedPrompts: [waitingSwitch('gpt-6.2-sol')],
    queueState: { state: 'error' as const, promptId: 'switch', message: 'Copilot refused it.', updatedAt: '2026-12-23T00:00:01.000Z' },
  }],
])('announces nothing for a switch the hub returns %s', async (_, outcome) => {
  const returned = { ...terminal, ...outcome }
  vi.mocked(executeCommand).mockResolvedValue(returned)
  const { dialog, pick, onConfigured } = await show()

  pick('gpt-6.2-sol')
  fireEvent.click(dialog.getByRole('button', { name: 'Apply' }))
  await waitFor(() => expect(onConfigured).toHaveBeenCalled())
  expect(onConfigured.mock.calls[0]).toEqual([returned])
})

// Only what this Apply changed speaks: an older failure for the same model does not.
const oldFailure = { failedPrompt: { content: '/model gpt-6.2-sol', failedAt: '2026-12-22T00:00:01.000Z' } }
it.each([
  ['an older failed switch', oldFailure],
])('announces the queued switch over %s for the same model', async (_, older) => {
  const returned = { ...terminal, ...older, queuedPrompts: [waitingSwitch('gpt-6.2-sol')] }
  vi.mocked(executeCommand).mockResolvedValue(returned)
  const { dialog, pick, onConfigured } = await show({ ...terminal, ...older })

  pick('gpt-6.2-sol')
  fireEvent.click(dialog.getByRole('button', { name: /^Apply/ }))
  await waitFor(() => expect(onConfigured).toHaveBeenCalledWith(returned, 'Model change queued: GPT 6.2 Sol.'))
})

it('announces its own queued row when an older switch to the same model fails during Apply', async () => {
  const before = [waitingSwitch('gpt-6.2-sol'), { ...waitingSwitch('small-model'), id: 'switch-2' }]
  const returned = {
    ...terminal,
    queuedPrompts: [before[1], { ...waitingSwitch('gpt-6.2-sol'), id: 'switch-3' }],
    failedPrompt: { content: '/model gpt-6.2-sol', failedAt: '2026-12-23T00:00:02.000Z' },
  }
  vi.mocked(executeCommand).mockResolvedValue(returned)
  const { dialog, pick, onConfigured } = await show({ ...terminal, queuedPrompts: before })

  pick('gpt-6.2-sol')
  fireEvent.click(dialog.getByRole('button', { name: 'Apply after the queue' }))
  await waitFor(() => expect(onConfigured).toHaveBeenCalledWith(returned, 'Model change queued: GPT 6.2 Sol.'))
})

it('announces nothing for a new failure after an older one for the same model', async () => {
  const returned = {
    ...terminal, failedPrompt: { content: '/model gpt-6.2-sol', failedAt: '2026-12-23T00:00:02.000Z' },
  }
  vi.mocked(executeCommand).mockResolvedValue(returned)
  const { dialog, pick, onConfigured } = await show({ ...terminal, ...oldFailure })

  pick('gpt-6.2-sol')
  // An older failure blocks the queue.
  fireEvent.click(dialog.getByRole('button', { name: 'Apply after the queue' }))
  await waitFor(() => expect(onConfigured).toHaveBeenCalled())
  expect(onConfigured.mock.calls[0]).toEqual([returned])
})

// The row this Apply added decides, not an older one for the same model.
it('announces a switch when only an older /model row for the same model has a queue error', async () => {
  const before = [waitingSwitch('gpt-6.2-sol'), { ...waitingSwitch('small-model'), id: 'switch-2' }]
  const returned = {
    ...terminal,
    queuedPrompts: [...before, { ...waitingSwitch('gpt-6.2-sol'), id: 'switch-3' }],
    queueState: { state: 'error' as const, promptId: 'switch', message: 'Copilot refused it.', updatedAt: '2026-12-23T00:00:01.000Z' },
  }
  vi.mocked(executeCommand).mockResolvedValue(returned)
  const { dialog, pick, onConfigured } = await show({ ...terminal, queuedPrompts: before })

  pick('gpt-6.2-sol')
  fireEvent.click(dialog.getByRole('button', { name: 'Apply after the queue' }))
  await waitFor(() => expect(onConfigured).toHaveBeenCalledWith(returned, 'Model change queued: GPT 6.2 Sol.'))
})

it('runs another switch after several waiting ones, and counts them', async () => {
  const { pick, line } = await show({
    ...terminal, queuedPrompts: [waitingSwitch('gpt-6.2-sol'), { ...waitingSwitch('small-model'), id: 'switch-2' }],
  })

  pick('no-default')
  expect(line()).toHaveTextContent('2 model switches are waiting in the queue, the last to small-model; this one runs after them.')
  expect(line()).not.toHaveTextContent('is waiting in the queue; this one runs after it.')
})

it('knows a waiting /model by its model, however it was spaced', async () => {
  const { dialog, pick, line } = await show({
    ...terminal, queuedPrompts: [{ ...waitingSwitch('x'), content: '/model   gpt-6.2-sol ' }],
  })

  pick('gpt-6.2-sol')
  expect(line()).toHaveTextContent('/model gpt-6.2-sol is waiting in the queue.')
  expect(dialog.getByRole('button', { name: 'Apply after the queue' })).toBeDisabled()
})

// A waiting /model is no message: it is named on its own.
it('names a /model waiting in the queue, untouched or not, and runs another after it', async () => {
  const { dialog, pick, line } = await show({
    ...terminal, status: 'running', queuedPrompts: [waitingSwitch('gpt-6.2-sol')],
  })

  expect(line()).toHaveTextContent(
    '/model gpt-6.2-sol is waiting in the queue. Remove it there to stay on GPT 5.6 Luna.',
  )
  pick('gpt-6.2-sol')
  expect(line()).toHaveTextContent('/model gpt-6.2-sol is waiting in the queue.')
  expect(dialog.getByRole('button', { name: 'Apply after the queue' })).toBeDisabled()

  pick('no-default')
  expect(line()).toHaveTextContent(
    'Switches after this turn, without a restart. Effort becomes this model’s own default. ' +
    '/model gpt-6.2-sol is waiting in the queue; this one runs after it.',
  )
  expect(dialog.getByRole('button', { name: 'Apply after the queue' })).toBeEnabled()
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

it('says a model-only change would wait for the queue when an effort change cannot', async () => {
  const { pick, effort, line } = await show({
    ...terminal, status: 'running', queuedPrompts: [message('q1', 'Run the tests')],
  })

  pick('gpt-6.2-sol')
  fireEvent.change(effort(), { target: { value: 'high' } })
  expect(line()).toHaveTextContent(
    'Changing effort restarts Copilot, so it applies only while idle. The conversation is kept. ' +
    'Change only the model to switch after the queue.',
  )
})

it('restarts as today for an effort change while idle, and says so', async () => {
  const { dialog, pick, effort, line, onConfigured } = await show()

  pick('gpt-6.2-sol')
  fireEvent.change(effort(), { target: { value: 'high' } })
  expect(line()).toHaveTextContent(
    'Changing effort restarts Copilot now. The conversation is kept. Change only the model to switch without a restart.',
  )
  pick('gpt-5.6-luna')
  fireEvent.change(effort(), { target: { value: 'low' } })
  expect(line()).toHaveTextContent('Changing effort restarts Copilot now. The conversation is kept.')
  fireEvent.click(dialog.getByRole('button', { name: 'Apply' }))

  await waitFor(() => expect(onConfigured).toHaveBeenCalledWith(terminal))
  expect(configureRuntime).toHaveBeenCalledWith('computer-1', 'session-1', {
    model: 'gpt-5.6-luna', reasoningEffort: 'low', contextTier: 'default', mode: 'interactive', baseModel: 'gpt-5.6-luna',
  })
  expect(executeCommand).not.toHaveBeenCalled()
})

it.each([
  ['too large', 50_000],
])('never sends /model for a conversation %s for the new model', async (_case, contextTokens) => {
  vi.mocked(getRuntimeOptions).mockImplementation(async () => ({ current: { ...runtime, contextTokens }, models }))
  const session = { ...terminal, runtime: { ...runtime, contextTokens } }
  const running = await show({ ...session, status: 'running' })

  running.pick(contextTokens ? 'small-model' : 'gpt-6.2-sol')
  const name = contextTokens ? 'Small model' : 'GPT 6.2 Sol'
  expect(running.line()).toHaveTextContent(
    `This conversation may not fit ${name}, so the change restarts Copilot and applies only while idle. ` +
    'The conversation is kept.',
  )
  expect(running.dialog.getByRole('button', { name: 'Apply' })).toBeDisabled()
  running.unmount()

  const idle = await show(session)
  idle.pick(contextTokens ? 'small-model' : 'gpt-6.2-sol')
  expect(idle.line()).toHaveTextContent(
    `This conversation may not fit ${name}, so the change restarts Copilot now. The conversation is kept.`,
  )
  fireEvent.click(idle.dialog.getByRole('button', { name: 'Apply' }))
  await waitFor(() => expect(configureRuntime).toHaveBeenCalled())
  expect(executeCommand).not.toHaveBeenCalled()
})

it('offers no model-only switch as a way out when the conversation may not fit', async () => {
  const session = { ...terminal, runtime: { ...runtime, contextTokens: 250_000 } }
  vi.mocked(getRuntimeOptions).mockImplementation(async () => ({ current: { ...session.runtime }, models }))
  const { pick, effort, line } = await show(session)

  pick('no-default')
  fireEvent.change(effort(), { target: { value: 'high' } })
  expect(line()).toHaveTextContent('Changing effort restarts Copilot now. The conversation is kept.')
  expect(line()).not.toHaveTextContent('Change only the model')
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
  const { dialog, model, pick, again } = await show()
  pick('gpt-6.2-sol')
  model.focus()

  again({ ...terminal, status: 'running' })

  expect(getRuntimeOptions).toHaveBeenCalledTimes(1)
  expect(dialog.getByRole('combobox', { name: 'Model' })).toHaveValue('gpt-6.2-sol')
  expect(model).toHaveFocus()
  expect(dialog.getByRole('button', { name: 'Apply after this turn' })).toBeEnabled()
})

it.each([
  ['SDK', { ...terminal, executionMode: 'sdk' as const }, true, false],
  ['Claude', { ...terminal, provider: 'claude' as const }, true, false],
  ['terminal Copilot', terminal, false, false],
  ['terminal Copilot', terminal, true, true],
])('switches a %s session in place only where the computer queues /model (%s)', (_case, session, supported, expected) => {
  expect(switchesModelInPlace(session, { supportsModelSwitchCommand: supported })).toBe(expected)
})

// The hub refuses settings based on a model the session has since left.
it('tells a computer that queues /model which model its settings were based on', async () => {
  const { dialog, effort, onConfigured } = await show()

  fireEvent.change(effort(), { target: { value: 'low' } })
  fireEvent.click(dialog.getByRole('button', { name: 'Apply' }))
  await waitFor(() => expect(onConfigured).toHaveBeenCalled())
  expect(configureRuntime).toHaveBeenCalledWith('computer-1', 'session-1', {
    model: 'gpt-5.6-luna', reasoningEffort: 'low', contextTier: 'default', mode: 'interactive', baseModel: 'gpt-5.6-luna',
  })
})

it('leaves sessions as they are on a computer that cannot queue /model', async () => {
  const { dialog, pick, effort, onConfigured } = await show(terminal, false)

  pick('gpt-6.2-sol')

  expect(effort()).toHaveValue('low')
  fireEvent.click(dialog.getByRole('button', { name: 'Apply runtime settings' }))
  await waitFor(() => expect(onConfigured).toHaveBeenCalled())
  expect(configureRuntime).toHaveBeenCalledWith('computer-1', 'session-1', {
    model: 'gpt-6.2-sol', reasoningEffort: 'low', contextTier: 'default', mode: 'interactive',
  })
  expect(executeCommand).not.toHaveBeenCalled()
})

it('keeps a context size picked on a computer that cannot queue /model across model picks', async () => {
  const long = { ...runtime, model: 'gpt-6.2-sol', reasoningEffort: 'medium', contextTier: 'long_context' }
  vi.mocked(getRuntimeOptions).mockImplementation(async () => ({ current: { ...long }, models }))
  const { pick, context } = await show({ ...terminal, runtime: long }, false)

  pick('gpt-5.6-luna')
  pick('gpt-6.2-sol')
  expect(context()).toHaveValue('default')
})

// The newer value wins, field by field: the session's own value once it has
// changed since the options were asked for, the options' answer until then.
it('takes the model the options report while the session has not caught up', async () => {
  vi.mocked(getRuntimeOptions).mockImplementation(async () => ({
    current: { ...runtime, model: 'gpt-6.2-sol', reasoningEffort: 'medium' }, models,
  }))
  const { dialog, model, effort, onConfigured } = await show()

  expect(model).toHaveValue('gpt-6.2-sol')
  fireEvent.change(effort(), { target: { value: 'high' } })
  fireEvent.click(dialog.getByRole('button', { name: 'Apply' }))
  await waitFor(() => expect(onConfigured).toHaveBeenCalled())
  expect(configureRuntime).toHaveBeenCalledWith('computer-1', 'session-1', {
    model: 'gpt-6.2-sol', reasoningEffort: 'high', contextTier: 'default', mode: 'interactive', baseModel: 'gpt-6.2-sol',
  })
})

// Once the session's value moved while the dialog is open, it is the news,
// even when it moved back to where it was asked from.
it('follows a model that went away and came back over an older answer', async () => {
  vi.mocked(getRuntimeOptions).mockImplementation(async () => ({
    current: { ...runtime, model: 'gpt-6.2-sol', reasoningEffort: 'medium' }, models,
  }))
  const { dialog, model, effort, again, onConfigured } = await show()
  expect(model).toHaveValue('gpt-6.2-sol')

  again({ ...terminal, runtime: { ...runtime, model: 'gpt-6.2-sol', reasoningEffort: 'medium' } })
  again(terminal)

  expect(model).toHaveValue('gpt-5.6-luna')
  fireEvent.change(effort(), { target: { value: 'low' } })
  fireEvent.click(dialog.getByRole('button', { name: 'Apply' }))
  await waitFor(() => expect(onConfigured).toHaveBeenCalled())
  expect(configureRuntime).toHaveBeenCalledWith('computer-1', 'session-1', {
    model: 'gpt-5.6-luna', reasoningEffort: 'low', contextTier: 'default', mode: 'interactive', baseModel: 'gpt-5.6-luna',
  })
})

// The hub reads the long window /model left from the window Copilot reports.
it('keeps the long window a landed switch left when only the effort is edited', async () => {
  const { dialog, model, effort, again, onConfigured } = await show()

  again({
    ...terminal,
    runtime: { ...runtime, model: 'gpt-6.2-sol', reasoningEffort: 'medium', contextTier: 'long_context', contextTokenLimit: 1_000_000 },
  })
  expect(model).toHaveValue('gpt-6.2-sol')
  fireEvent.change(effort(), { target: { value: 'high' } })
  fireEvent.click(dialog.getByRole('button', { name: 'Apply' }))
  await waitFor(() => expect(onConfigured).toHaveBeenCalled())
  expect(configureRuntime).toHaveBeenCalledWith('computer-1', 'session-1', {
    model: 'gpt-6.2-sol', reasoningEffort: 'high', contextTier: 'long_context', mode: 'interactive', baseModel: 'gpt-6.2-sol',
  })
})

// The long tier is the model's own choice, even when the catalog gives no long limit.
it('keeps the long tier of a model without a long limit when only the effort is edited', async () => {
  const tierOnly: RuntimeModelOption = {
    id: 'tier-only', name: 'Tier only', reasoningEfforts: ['low', 'medium', 'high'], defaultReasoningEffort: 'medium',
    contextTiers: ['default', 'long_context'], contextTokenLimits: { default: 200_000 },
  }
  const landed = { ...runtime, model: 'tier-only', reasoningEffort: 'medium' as const, contextTier: 'long_context' as const }
  vi.mocked(getRuntimeOptions).mockImplementation(async () => ({ current: { ...landed }, models: [...models, tierOnly] }))
  const { dialog, effort, onConfigured } = await show({ ...terminal, runtime: landed })

  fireEvent.change(effort(), { target: { value: 'high' } })
  fireEvent.click(dialog.getByRole('button', { name: 'Apply' }))
  await waitFor(() => expect(onConfigured).toHaveBeenCalled())
  expect(configureRuntime).toHaveBeenCalledWith('computer-1', 'session-1', {
    model: 'tier-only', reasoningEffort: 'high', contextTier: 'long_context', mode: 'interactive', baseModel: 'tier-only',
  })
})

// Another client cleared it: that is news too, though there is no value left.
it('follows a live effort that was cleared over an older answer', async () => {
  vi.mocked(getRuntimeOptions).mockImplementation(async () => ({
    current: { ...runtime, reasoningEffort: 'low' }, models,
  }))
  const { effort, again } = await show()
  expect(effort()).toHaveValue('low')

  again({ ...terminal, runtime: { ...runtime, reasoningEffort: undefined } })

  expect(effort()).toHaveValue('medium')
})

it('weighs a live token count that fell after a compaction', async () => {
  const session = { ...terminal, status: 'running' as const, runtime: { ...runtime, contextTokens: 300_000 } }
  vi.mocked(getRuntimeOptions).mockImplementation(async () => ({ current: { ...session.runtime }, models }))
  const { pick, line, again } = await show(session)
  pick('no-default')
  expect(line()).toHaveTextContent('This conversation may not fit No default')

  again({ ...session, runtime: { ...session.runtime, contextTokens: 80_000 } })
  expect(line()).toHaveTextContent('Switches after this turn, without a restart.')
})

// The conversation keeps growing after the dialog opens: the live count, once it changed, wins.
it('weighs the session’s live token count, not only the one read at opening', async () => {
  const { pick, line, again, dialog } = await show({ ...terminal, status: 'running' })

  again({ ...terminal, status: 'running', runtime: { ...runtime, contextTokens: 250_000 } })
  pick('no-default')

  expect(line()).toHaveTextContent('This conversation may not fit No default')
  expect(dialog.getByRole('button', { name: 'Apply' })).toBeDisabled()
})

// The latest information wins: the status read with the options, until the
// session's own status changes.
it('goes by the status read with the options until the session’s own status changes', async () => {
  vi.mocked(getRuntimeOptions).mockImplementation(async () => ({ current: { ...runtime }, models, status: 'running' }))
  const { dialog, pick, again } = await show()

  pick('gpt-6.2-sol')
  expect(dialog.getByRole('button', { name: 'Apply after this turn' })).toBeEnabled()

  again({ ...terminal, status: 'running' })
  again({ ...terminal, status: 'idle' })
  expect(dialog.getByRole('button', { name: 'Apply' })).toBeEnabled()
})

it('ignores the status read with the options when the session’s own status changed meanwhile', async () => {
  let answer: (options: Awaited<ReturnType<typeof getRuntimeOptions>>) => void = () => undefined
  vi.mocked(getRuntimeOptions).mockImplementation(() => new Promise((resolve) => { answer = resolve }))
  const onConfigured = vi.fn()
  const { rerender } = render(
    <RuntimeDialog open session={terminal} modelSwitch onClose={vi.fn()} onConfigured={onConfigured} />,
  )
  rerender(
    <RuntimeDialog open session={{ ...terminal, status: 'running' }} modelSwitch onClose={vi.fn()} onConfigured={onConfigured} />,
  )
  answer({ current: { ...runtime }, models, status: 'idle' })

  const dialog = within(screen.getByRole('dialog', { name: 'Model and context' }))
  fireEvent.change(await dialog.findByRole('combobox', { name: 'Model' }), { target: { value: 'gpt-6.2-sol' } })
  expect(dialog.getByRole('button', { name: 'Apply after this turn' })).toBeEnabled()
})

it('ignores the status read with the options when the session’s own status changed and changed back meanwhile', async () => {
  let answer: (options: Awaited<ReturnType<typeof getRuntimeOptions>>) => void = () => undefined
  vi.mocked(getRuntimeOptions).mockImplementation(() => new Promise((resolve) => { answer = resolve }))
  const onConfigured = vi.fn()
  const dialogFor = (session: ManagedSession) =>
    <RuntimeDialog open session={session} modelSwitch onClose={vi.fn()} onConfigured={onConfigured} />
  const { rerender } = render(dialogFor(terminal))
  rerender(dialogFor({ ...terminal, status: 'running' }))
  rerender(dialogFor({ ...terminal, status: 'idle' }))
  answer({ current: { ...runtime }, models, status: 'running' })

  const dialog = within(screen.getByRole('dialog', { name: 'Model and context' }))
  fireEvent.change(await dialog.findByRole('combobox', { name: 'Model' }), { target: { value: 'gpt-6.2-sol' } })
  expect(dialog.getByRole('button', { name: 'Apply' })).toBeEnabled()
})

it('follows the session’s live model until a model is picked, and applies an edit to it', async () => {
  const { dialog, model, effort, again, onConfigured } = await show()

  again({ ...terminal, runtime: { ...runtime, model: 'gpt-6.2-sol', reasoningEffort: 'medium' } })
  await waitFor(() => expect(model).toHaveValue('gpt-6.2-sol'))
  expect(effort()).toHaveValue('medium')
  expect(dialog.getByRole('button', { name: 'Apply' })).toBeDisabled()
  fireEvent.change(effort(), { target: { value: 'high' } })
  fireEvent.click(dialog.getByRole('button', { name: 'Apply' }))
  await waitFor(() => expect(onConfigured).toHaveBeenCalled())
  expect(configureRuntime).toHaveBeenCalledWith('computer-1', 'session-1', {
    model: 'gpt-6.2-sol', reasoningEffort: 'high', contextTier: 'default', mode: 'interactive', baseModel: 'gpt-6.2-sol',
  })
  cleanup()

  const picked = await show()
  picked.pick('small-model')
  picked.again({ ...terminal, runtime: { ...runtime, model: 'gpt-6.2-sol', reasoningEffort: 'medium' } })
  expect(picked.model).toHaveValue('small-model')
})

// The form is the session's live settings with the user's edits on top.
it('shows a switch that landed while the options loaded, and applies an effort edit to it', async () => {
  let answer: (options: Awaited<ReturnType<typeof getRuntimeOptions>>) => void = () => undefined
  vi.mocked(getRuntimeOptions).mockImplementation(() => new Promise((resolve) => { answer = resolve }))
  const onConfigured = vi.fn()
  const dialogFor = (session: ManagedSession) =>
    <RuntimeDialog open session={session} modelSwitch onClose={vi.fn()} onConfigured={onConfigured} />
  const { rerender } = render(dialogFor(terminal))
  rerender(dialogFor({ ...terminal, runtime: { ...runtime, model: 'gpt-6.2-sol', reasoningEffort: 'medium' } }))
  answer({ current: { ...runtime }, models })

  const dialog = within(screen.getByRole('dialog', { name: 'Model and context' }))
  expect(await dialog.findByRole('combobox', { name: 'Model' })).toHaveValue('gpt-6.2-sol')
  fireEvent.change(dialog.getByRole('combobox', { name: 'Reasoning effort' }), { target: { value: 'high' } })
  fireEvent.click(dialog.getByRole('button', { name: 'Apply' }))
  await waitFor(() => expect(onConfigured).toHaveBeenCalled())
  expect(configureRuntime).toHaveBeenCalledWith('computer-1', 'session-1', {
    model: 'gpt-6.2-sol', reasoningEffort: 'high', contextTier: 'default', mode: 'interactive', baseModel: 'gpt-6.2-sol',
  })
})

it('counts a pick of the opening model as a change once a switch has landed', async () => {
  const { dialog, pick, again, onConfigured } = await show()
  pick('small-model')
  again({ ...terminal, runtime: { ...runtime, model: 'gpt-6.2-sol', reasoningEffort: 'medium' } })

  pick('gpt-5.6-luna')
  fireEvent.click(dialog.getByRole('button', { name: 'Apply' }))
  await waitFor(() => expect(onConfigured).toHaveBeenCalled())
  expect(executeCommand).toHaveBeenCalledWith('computer-1', 'session-1', {
    command: '/model gpt-5.6-luna', enqueue: true,
  })
})

it('applies a mode edit to the model a switch landed on', async () => {
  const { dialog, again, onConfigured } = await show()
  fireEvent.change(dialog.getByRole('combobox', { name: 'Agent mode' }), { target: { value: 'plan' } })
  again({ ...terminal, runtime: { ...runtime, model: 'gpt-6.2-sol', reasoningEffort: 'medium' } })

  fireEvent.click(dialog.getByRole('button', { name: 'Apply' }))
  await waitFor(() => expect(onConfigured).toHaveBeenCalled())
  expect(configureRuntime).toHaveBeenCalledWith('computer-1', 'session-1', {
    model: 'gpt-6.2-sol', reasoningEffort: 'medium', contextTier: 'default', mode: 'plan', baseModel: 'gpt-6.2-sol',
  })
})

// An unknown effort is no change of its own; a model not in the catalog is.
it('preselects the default effort for an unknown one and has nothing to apply untouched', async () => {
  vi.mocked(getRuntimeOptions).mockImplementation(async () => ({
    current: { ...runtime, reasoningEffort: undefined }, models,
  }))
  const { dialog, effort } = await show({ ...terminal, runtime: { ...runtime, reasoningEffort: undefined } })

  expect(effort()).toHaveValue('medium')
  expect(dialog.getByRole('button', { name: 'Apply' })).toBeDisabled()
})

it('counts the shown model as a change when the current one is not in the catalog', async () => {
  vi.mocked(getRuntimeOptions).mockImplementation(async () => ({
    current: { ...runtime, model: 'retired-model' }, models,
  }))
  const { dialog, line } = await show({ ...terminal, runtime: { ...runtime, model: 'retired-model' } })

  expect(line()).toHaveTextContent('Now on retired-model, which this list doesn’t offer. Switches without a restart.')
  expect(dialog.getByRole('button', { name: 'Apply' })).toBeEnabled()
})

it('names the current model by its id when a waiting /model could be removed to stay on it', async () => {
  vi.mocked(getRuntimeOptions).mockImplementation(async () => ({
    current: { ...runtime, model: 'retired-model' }, models,
  }))
  const { pick, line } = await show({
    ...terminal, runtime: { ...runtime, model: 'retired-model' }, queuedPrompts: [waitingSwitch('gpt-6.2-sol')],
  })

  pick('gpt-6.2-sol')
  expect(line()).toHaveTextContent(
    'Now on retired-model, which this list doesn’t offer. ' +
    '/model gpt-6.2-sol is waiting in the queue. Remove it there to stay on retired-model.',
  )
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

// Picking the session's model undoes the pick, so the form follows the session again.
it('follows a switch that lands after the current model was picked again', async () => {
  const { dialog, model, pick, again, line } = await show()
  pick('gpt-6.2-sol')
  pick('gpt-5.6-luna')

  again({ ...terminal, runtime: { ...runtime, model: 'small-model', reasoningEffort: 'low' } })

  expect(model).toHaveValue('small-model')
  expect(line()).toHaveTextContent('Pick another model to switch without a restart.')
  expect(dialog.getByRole('button', { name: 'Apply' })).toBeDisabled()
})

it('keeps the current effort on a computer that cannot queue /model when the shown model offers it', async () => {
  const retired = { ...runtime, model: 'retired-model', reasoningEffort: 'high' }
  vi.mocked(getRuntimeOptions).mockImplementation(async () => ({ current: { ...retired }, models }))
  const { model, effort } = await show({ ...terminal, runtime: retired }, false)

  expect(model).toHaveValue('gpt-5.6-luna')
  expect(effort()).toHaveValue('high')
})

// A session in error isn't switched in place: a model change restarts it, as without the capability.
// In error a queued /model would wait, so the same plan restarts for it.
it('restarts a session in error for a model change instead of queuing /model', async () => {
  vi.mocked(configureRuntime).mockResolvedValue({ ...terminal, status: 'idle' })
  const { dialog, pick, line } = await show({ ...terminal, status: 'error' })

  pick('gpt-6.2-sol')
  expect(line()).toHaveTextContent('Changing the model restarts Copilot now. The conversation is kept.')
  expect(line()).not.toHaveTextContent(/without a restart|Change only the model/)
  const apply = dialog.getByRole('button', { name: 'Apply' })
  expect(apply).toHaveAttribute('aria-describedby', line().id)
  fireEvent.click(apply)

  await waitFor(() => expect(configureRuntime).toHaveBeenCalled())
  expect(executeCommand).not.toHaveBeenCalled()
})

it('undoes the pick in error when the current model is picked again', async () => {
  const { dialog, pick, effort } = await show({ ...terminal, status: 'error' })

  pick('gpt-6.2-sol')
  pick('gpt-5.6-luna')
  expect(effort()).toHaveValue('high')
  expect(dialog.getByRole('button', { name: 'Apply' })).toBeDisabled()
})

it('says in error how many model switches wait and that they change the model again', async () => {
  const { pick, line } = await show({
    ...terminal, status: 'error',
    queuedPrompts: [{ ...waitingSwitch('small-model'), id: 's1' }, { ...waitingSwitch('no-default'), id: 's2' }],
  })

  pick('gpt-6.2-sol')
  expect(line()).toHaveTextContent(
    'Changing the model restarts Copilot now. The conversation is kept. ' +
    '2 model switches are waiting in the queue and change the model again after this; the last one is /model no-default.',
    { normalizeWhitespace: true },
  )
})

it('restarts in error when the current model isn’t known', async () => {
  const unknown = { ...runtime, model: undefined }
  vi.mocked(getRuntimeOptions).mockImplementation(async () => ({ current: { ...unknown }, models }))
  const { line } = await show({ ...terminal, status: 'error', runtime: unknown })

  expect(line()).toHaveTextContent('The current model isn’t known; this sets GPT 5.6 Luna. Changing the model restarts Copilot now.')
  expect(line()).not.toHaveTextContent('without a restart')
})

it('leads with the blocked queue in error too', async () => {
  const { pick, line } = await show({ ...terminal, status: 'error', ...failedMessage })

  pick('gpt-6.2-sol')
  expect(line().textContent).toMatch(
    /^The queue is waiting on a message that failed\. Changing the model restarts Copilot now\./,
  )
})

it('doesn’t apply settings to a session in error on a computer that cannot queue /model', async () => {
  const { dialog, effort } = await show({ ...terminal, status: 'error' }, false)

  fireEvent.change(effort(), { target: { value: 'low' } })
  expect(dialog.getByText(/Finish or stop the current response/)).toBeInTheDocument()
  expect(dialog.getByRole('button', { name: 'Apply runtime settings' })).toBeDisabled()
})

const failedMessage = { failedPrompt: { content: 'Run the tests', failedAt: '2026-12-23T00:00:01.000Z' } }

// First, once, on every plan; a switch folds it into its timing.
it.each([
  ['a failed message', failedMessage, 'it'],
  ['a queue error on its head', {
    queuedPrompts: [message('q1', 'Run the tests')],
    queueState: { state: 'error' as const, promptId: 'q1', message: 'Delivery failed.', updatedAt: '2026-12-23T00:00:01.000Z' },
  }, 'the queue'],
])('says the queue waits on a failed message when it is blocked by %s', async (_, blocked, after) => {
  const { dialog, pick, effort, line } = await show({ ...terminal, ...blocked })
  const said = () => line().textContent?.split('The queue is waiting on a message that failed').length ?? 0

  expect(line().textContent).toMatch(/^The queue is waiting on a message that failed\. /)
  expect(said()).toBe(2)
  pick('gpt-6.2-sol')
  expect(line().textContent).toMatch(new RegExp(
    `^The queue is waiting on a message that failed; this switches after ${after}, without a restart\\. Effort becomes`,
  ))
  expect(said()).toBe(2)
  expect(dialog.getByRole('button', { name: 'Apply after the queue' })).toBeEnabled()
  fireEvent.change(effort(), { target: { value: 'high' } })
  expect(line().textContent).toMatch(/^The queue is waiting on a message that failed\. Changing effort restarts Copilot/)
  expect(said()).toBe(2)
})

it('leaves the effort out when a blocked queue, a waiting /model and an unknown model come together', async () => {
  const unknown = { ...runtime, model: undefined }
  vi.mocked(getRuntimeOptions).mockImplementation(async () => ({ current: { ...unknown }, models }))
  const { pick, line } = await show({
    ...terminal, ...failedMessage, runtime: unknown, queuedPrompts: [waitingSwitch('small-model')],
  })

  pick('gpt-6.2-sol')
  expect(line()).toHaveTextContent(
    'The queue is waiting on a message that failed; this switches after the queue, without a restart. ' +
    'The current model isn’t known; this sets GPT 6.2 Sol. ' +
    '/model small-model is waiting in the queue; this one runs after it.',
    { normalizeWhitespace: true },
  )
  expect(line()).not.toHaveTextContent('Effort becomes')
})

// The failed message decides first; a model-only switch can't promise its timing.
it('leaves the model-only suggestion out while the queue is blocked', async () => {
  const { pick, effort, line } = await show({ ...terminal, ...failedMessage })

  pick('gpt-6.2-sol')
  fireEvent.change(effort(), { target: { value: 'high' } })
  expect(line()).toHaveTextContent('Changing effort restarts Copilot now.')
  expect(line()).not.toHaveTextContent('Change only the model')
})

it('warns in error that a waiting /model changes the model again after Apply', async () => {
  const { effort, line } = await show({ ...terminal, status: 'error', queuedPrompts: [waitingSwitch('small-model')] })

  fireEvent.change(effort(), { target: { value: 'low' } })
  expect(line()).toHaveTextContent(
    '/model small-model runs after this and changes the model again. Remove it to keep GPT 5.6 Luna.',
  )
})

it('doesn’t offer a model-only switch to the model the waiting /model already switches to', async () => {
  const { pick, effort, line } = await show({ ...terminal, queuedPrompts: [waitingSwitch('gpt-6.2-sol')] })

  pick('gpt-6.2-sol')
  fireEvent.change(effort(), { target: { value: 'high' } })
  expect(line()).toHaveTextContent('Changing effort restarts Copilot now.')
  expect(line()).not.toHaveTextContent('Change only the model')
})

it('says a waiting /model changes the model again after a restart change', async () => {
  const { pick, effort, line } = await show({ ...terminal, queuedPrompts: [waitingSwitch('small-model')] })

  pick('gpt-6.2-sol')
  fireEvent.change(effort(), { target: { value: 'high' } })
  expect(line()).toHaveTextContent(
    'Changing effort restarts Copilot now. The conversation is kept. Change only the model to switch after the queue. ' +
    '/model small-model runs after this and changes the model again. Remove it to keep GPT 6.2 Sol.',
  )
  expect(line()).not.toHaveTextContent('Remove it there to stay on')
})

// The session's own count is older than the options' answer; it doesn't stand in for a missing one.
it('treats the size as unknown when the fresh options leave the count out', async () => {
  const unsized = { ...runtime, contextTokens: undefined }
  vi.mocked(getRuntimeOptions).mockImplementation(async () => ({ current: { ...unsized }, models }))
  const { line } = await show()

  expect(line()).toHaveTextContent('The conversation’s size isn’t known yet, so a model change restarts Copilot.')
})

it('restarts for a model pick while the conversation’s size is not known, and promises no switch', async () => {
  const unsized = { ...runtime, contextTokens: undefined }
  vi.mocked(getRuntimeOptions).mockImplementation(async () => ({ current: { ...unsized }, models }))
  const { dialog, pick, line } = await show({ ...terminal, runtime: unsized })

  expect(line()).toHaveTextContent('The conversation’s size isn’t known yet, so a model change restarts Copilot.')
  expect(line()).not.toHaveTextContent('without a restart')
  pick('gpt-6.2-sol')
  expect(line()).toHaveTextContent(
    'The conversation’s size isn’t known yet, so this restarts Copilot. The conversation is kept.',
  )
  fireEvent.click(dialog.getByRole('button', { name: 'Apply' }))
  await waitFor(() => expect(configureRuntime).toHaveBeenCalled())
  expect(executeCommand).not.toHaveBeenCalled()
})

it.each([
  [150_000, 'Switches without a restart.'],
  [170_000, 'This conversation may not fit No default'],
])('leaves room for an estimated size of %i', async (contextTokens, expected) => {
  const estimated = { ...runtime, contextTokens, contextEstimated: true }
  vi.mocked(getRuntimeOptions).mockImplementation(async () => ({ current: { ...estimated }, models }))
  const { pick, line } = await show({ ...terminal, runtime: estimated })

  pick('no-default')
  expect(line()).toHaveTextContent(expected)
})

it('says it sets the shown model when the current one is not known', async () => {
  const unknown = { ...runtime, model: undefined }
  vi.mocked(getRuntimeOptions).mockImplementation(async () => ({ current: { ...unknown }, models }))
  const { line } = await show({ ...terminal, runtime: unknown })

  expect(line().textContent).toMatch(/^The current model isn’t known; this sets GPT 5\.6 Luna\. Switches without a restart\./)
})

it('announces a failed Apply as an alert', async () => {
  vi.mocked(configureRuntime).mockRejectedValue(new Error('Copilot did not restart.'))
  const { dialog, effort } = await show()

  fireEvent.change(effort(), { target: { value: 'low' } })
  fireEvent.click(dialog.getByRole('button', { name: 'Apply' }))
  expect(await dialog.findByRole('alert')).toHaveTextContent('Copilot did not restart.')
})
