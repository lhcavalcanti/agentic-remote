// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { createRef } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Composer } from './Composer'
import type { ComposerProps } from './types'

afterEach(cleanup)

const props = (overrides: Partial<ComposerProps> = {}): ComposerProps => ({
  selected: {
    id: 'one', computerId: 'studio', computerName: 'Studio', provider: 'copilot', status: 'idle', messages: [],
    cwd: '/home/demo/field-notes', title: 'Synthetic session', updatedAt: '2026-11-19T12:02:00Z',
    queuedCount: 2,
    queuedPrompts: [
      { id: 'first', content: 'Check the notes.', createdAt: '2026-11-19T12:00:00Z' },
      { id: 'second', content: 'Then check the links.', createdAt: '2026-11-19T12:01:00Z' },
    ],
  },
  selectedRetained: false, selectedQueueHeadIsSteering: false, selectedQueueAvailable: true,
  foregroundTurnActive: false, selectedComputerOnline: true, supportsQueuedPromptDispatch: false,
  sending: false, queuedEditUnconfirmed: false, composer: 'Draft', expandedComposer: 'Draft',
  uploadingFile: false, transcribing: false, deliveryUncertain: false, acceptanceReceiptMissing: false,
  missingAcceptanceOwners: [], askingAside: false, sideQuestionPanel: null, sideQuestionHasEntries: false,
  sideQuestionPending: false, showCommandMenu: false, commandSuggestions: [], selectedCommandIndex: 0,
  selectedAttachments: [], recording: false, recordingSeconds: 0, cancelling: false,
  composerDraftRecovered: false,
  phoneEnterCreatesNewline: false, composerRef: createRef(), audioInputRef: createRef(), sensors: undefined,
  attachmentSize: String, recordingDuration: (seconds) => `0:${String(seconds).padStart(2, '0')}`,
  compactTokens: String, onQueueDragEnd: vi.fn(), onEditQueuedPrompt: vi.fn(), onRemoveQueuedPrompt: vi.fn(),
  onDiscardUnconfirmed: vi.fn(), onSaveQueuedPromptEdit: vi.fn(), onCancelQueuedPromptEdit: vi.fn(),
  onDragOver: vi.fn(), onDrop: vi.fn(), onSelectCommand: vi.fn(), onRetryAttachment: vi.fn(),
  onRemoveAttachment: vi.fn(), onBeforeInput: vi.fn(), onCut: vi.fn(), onChange: vi.fn(), onKeyDown: vi.fn(),
  onPaste: vi.fn(), onFileChange: vi.fn(), onStopRecording: vi.fn(), onSubmitSideQuestion: vi.fn(),
  onStopSession: vi.fn(), onOpenAttachmentInput: vi.fn(), onStartRecording: vi.fn(), onSubmitMessage: vi.fn(),
  onOpenRuntime: vi.fn(), onRecallSentMessage: vi.fn(), onCancelSentMessage: vi.fn(),
  onUseSentMessage: vi.fn(() => true),
  ...overrides,
})

// The stylesheet shows one variant of the line per pointer; read it the same way.
function line(container: HTMLElement) {
  const element = container.querySelector('.composer-hint')
  if (!element) return null
  const showing = (hidden: string) => {
    const copy = element.cloneNode(true) as HTMLElement
    copy.querySelectorAll(hidden).forEach((variant) => variant.remove())
    return copy.textContent
  }
  return { desktop: showing('.composer-hint__mobile'), phone: showing('.composer-hint__desktop') }
}

describe('line below the composer', () => {
  it.each([false, true])('is not shown while idle, even with queued messages (phone Enter newline: %s)', (phoneEnterCreatesNewline) => {
    const { container } = render(<Composer {...props({ phoneEnterCreatesNewline })} />)
    expect(line(container)).toBeNull()
  })

  // The recording panel is the status while recording, whatever else applies:
  // it shows the timer, and the buttons the other lines name are behind it.
  it.each([
    { during: '', overrides: {} },
    { during: ' during a queued edit', overrides: { editingQueuedPromptId: 'first' } },
    { during: ' during a queued edit with Send now',
      overrides: { editingQueuedPromptId: 'first', supportsQueuedPromptDispatch: true } },
    { during: ' during a retried upload', overrides: { uploadingFile: true } },
    { during: ' during a side answer',
      overrides: { askingAside: true, sideQuestionDraft: '', sideQuestionPending: true } },
  ])('is not shown while recording$during; the recording panel keeps the timer', ({ overrides }) => {
    const { container } = render(<Composer {...props({ ...overrides, recording: true, recordingSeconds: 7 })} />)
    expect(line(container)).toBeNull()
    expect(screen.getByRole('button', { name: 'Stop & transcribe' }).closest('[role="status"]'))
      .toHaveTextContent('Recording 0:07')
  })

  it.each([
    { state: 'transcribing', overrides: { transcribing: true },
      desktop: 'Transcribing audio…', phone: 'Transcribing audio…' },
    { state: 'uploading a file', overrides: { uploadingFile: true },
      desktop: 'Uploading file…', phone: 'Uploading file…' },
    { state: 'asking aside', overrides: { askingAside: true, sideQuestionDraft: '' },
      desktop: 'Enter asks · Shift+Enter newline · Esc back to your message', phone: 'Tap Ask · Return adds a line' },
    { state: 'a side question is answered', overrides: { askingAside: true, sideQuestionDraft: '', sideQuestionPending: true },
      desktop: 'Answering… you can type your follow-up · Esc back to your message',
      phone: 'Answering… you can type your follow-up' },
    { state: 'editing a queued message', overrides: { editingQueuedPromptId: 'first' },
      desktop: 'Enter saves it back · Shift+Enter newline · Esc leaves it as it was',
      phone: 'Tap Save to put it back · Return adds a line' },
    { state: 'editing a queued message that can be sent now',
      overrides: { editingQueuedPromptId: 'first', supportsQueuedPromptDispatch: true },
      desktop: 'Enter saves it back · ↑ sends this queued edit now · Esc leaves it as it was',
      phone: 'Save keeps its place · ↑ sends this queued edit now · Return adds a line' },
  ])('explains the state while $state, without a queued count', ({ overrides, desktop, phone }) => {
    const { container } = render(<Composer {...props(overrides)} />)
    expect(line(container)).toEqual({ desktop, phone })
  })
})

describe('send and queue tooltips', () => {
  it.each([
    { phoneEnterCreatesNewline: false, foregroundTurnActive: false,
      send: 'Send immediately (Enter)', queue: 'Queue for later delivery (Ctrl/⌘+Enter)' },
    { phoneEnterCreatesNewline: false, foregroundTurnActive: true,
      send: 'Choose Steer or Queue', queue: 'Queue for later delivery (Ctrl/⌘+Enter)' },
    { phoneEnterCreatesNewline: true, foregroundTurnActive: false,
      send: 'Send immediately', queue: 'Queue for later delivery' },
    { phoneEnterCreatesNewline: true, foregroundTurnActive: true,
      send: 'Choose Steer or Queue', queue: 'Queue for later delivery' },
  ])('name shortcuts only where Enter sends (phone Enter newline: $phoneEnterCreatesNewline, busy: $foregroundTurnActive)',
    ({ phoneEnterCreatesNewline, foregroundTurnActive, send, queue }) => {
      render(<Composer {...props({ phoneEnterCreatesNewline, foregroundTurnActive })} />)
      expect(screen.getByRole('button', { name: 'Send message' })).toHaveAttribute('title', send)
      expect(screen.getByRole('button', { name: 'Queue message' })).toHaveAttribute('title', queue)
    })
})

const follows = (first: Element, second: Element) =>
  Boolean(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING)

describe('runtime setup button', () => {
  it('sits in the buttons row after the microphone and before Queue and Send', () => {
    const { container } = render(<Composer {...props()} />)
    const runtime = screen.getByRole('button', { name: 'Configure model, effort, and context' })
    expect(screen.getAllByTestId('composer-runtime')).toEqual([runtime])
    expect(runtime.closest('.composer-actions')).toBe(container.querySelector('.composer-actions'))
    expect(follows(screen.getByRole('button', { name: 'Start microphone recording' }), runtime)).toBe(true)
    expect(follows(screen.getByRole('button', { name: 'Session panel' }), runtime)).toBe(true)
    expect(follows(runtime, screen.getByRole('button', { name: 'Queue message' }))).toBe(true)
    expect(follows(runtime, screen.getByRole('button', { name: 'Send message' }))).toBe(true)
  })

  it('leaves no runtime line below the composer', () => {
    const { container } = render(<Composer {...props()} />)
    expect(container.querySelector('.composer-area > .composer-runtime')).toBeNull()
    expect(container.querySelector('.composer-area > .composer')!.nextElementSibling).toBeNull()
  })

  it.each([
    { state: 'recording', overrides: { recording: true, recordingSeconds: 7 } },
    { state: 'asking aside', overrides: { askingAside: true, sideQuestionDraft: '' } },
  ])('is not shown while $state', ({ overrides }) => {
    render(<Composer {...props(overrides)} />)
    expect(screen.queryByTestId('composer-runtime')).toBeNull()
  })
})

describe('queued runtime change', () => {
  const pending = (restart?: boolean) => ({
    ...props().selected,
    status: 'running' as const,
    runtime: { model: 'fixture-model', reasoningEffort: 'high' },
    pendingRuntime: {
      model: 'other-model', reasoningEffort: 'medium' as const, contextTier: 'default' as const,
      requestedAt: '2026-11-19T12:03:00Z', ...(restart ? { restart } : {}),
    },
  })
  const names = { 'fixture-model': 'Fixture Model', 'other-model': 'Other Model' }

  it('is summed up above the queue, with a Cancel that calls back', () => {
    const onCancelPendingRuntime = vi.fn()
    const onApplyPendingRuntimeNow = vi.fn()
    render(<Composer {...props({
      selected: pending(), runtimeModelNames: names, attachedBackgroundTasks: 2,
      onCancelPendingRuntime, onApplyPendingRuntimeNow,
    })} />)
    const summary = screen.getByText('Fixture Model → Other Model after this turn')
    expect(summary).toHaveAttribute('role', 'status')
    expect(follows(summary, screen.getByText('Check the notes.'))).toBe(true)
    expect(screen.queryByRole('button', { name: 'Restart now' })).not.toBeInTheDocument()
    screen.getByRole('button', { name: 'Cancel the queued model change' }).click()
    expect(onCancelPendingRuntime).toHaveBeenCalledTimes(1)
    expect(onApplyPendingRuntimeNow).not.toHaveBeenCalled()
  })

  it('names the models by id when the catalog has not named them', () => {
    render(<Composer {...props({ selected: pending() })} />)
    expect(screen.getByText('fixture-model → other-model after this turn')).toBeInTheDocument()
  })

  it('waits for the background work of a restart and offers to restart now', () => {
    const onApplyPendingRuntimeNow = vi.fn()
    render(<Composer {...props({
      selected: pending(true), runtimeModelNames: names, attachedBackgroundTasks: 1,
      onCancelPendingRuntime: vi.fn(), onApplyPendingRuntimeNow,
    })} />)
    expect(screen.getByText('Fixture Model → Other Model after the background work ends')).toBeInTheDocument()
    screen.getByRole('button', { name: 'Restart now' }).click()
    expect(onApplyPendingRuntimeNow).toHaveBeenCalledTimes(1)
  })

  it('offers no restart while the turn itself still runs, as the server refuses one then', () => {
    render(<Composer {...props({
      selected: pending(true), runtimeModelNames: names, attachedBackgroundTasks: 1, foregroundTurnActive: true,
      onCancelPendingRuntime: vi.fn(), onApplyPendingRuntimeNow: vi.fn(),
    })} />)
    expect(screen.getByText('Fixture Model → Other Model after the background work ends')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Restart now' })).not.toBeInTheDocument()
  })

  it('says a restart with no attached work to stop restarts when idle', () => {
    render(<Composer {...props({ selected: pending(true), runtimeModelNames: names, attachedBackgroundTasks: 0 })} />)
    expect(screen.getByText('Fixture Model → Other Model · Restarts when idle')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Restart now' })).not.toBeInTheDocument()
  })

  it('holds both buttons while a change to it is in flight', () => {
    render(<Composer {...props({
      selected: pending(true), runtimeModelNames: names, attachedBackgroundTasks: 1, pendingRuntimeBusy: true,
    })} />)
    expect(screen.getByRole('button', { name: 'Cancel the queued model change' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Restart now' })).toBeDisabled()
  })

  // Typed is past taking back; only Copilot's log settles it.
  it('says a typed switch is switching, with nothing left to cancel', () => {
    const selected = pending()
    render(<Composer {...props({
      selected: { ...selected, pendingRuntime: { ...selected.pendingRuntime, typedAt: Date.parse('2026-11-19T12:04:00Z') } },
      runtimeModelNames: names, onCancelPendingRuntime: vi.fn(), onApplyPendingRuntimeNow: vi.fn(),
    })} />)
    expect(screen.getByText('Fixture Model → Other Model · Switching…')).toHaveAttribute('role', 'status')
    expect(screen.queryByRole('button', { name: 'Cancel the queued model change' })).not.toBeInTheDocument()
  })
})
