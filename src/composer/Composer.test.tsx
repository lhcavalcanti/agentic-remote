// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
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
  onStopSession: vi.fn(), onOpenAttachmentInput: vi.fn(), onStartRecording: vi.fn(), onSubmitMessage: vi.fn(), onResolveQueueHold: vi.fn(),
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

// On touch the click lands on whatever is under the finger when it lifts. When
// the queue's head leaves meanwhile, that is the next message's button (#1081).
describe('a press in the queued list', () => {
  const one = { id: 'one', content: 'Check the notes.', createdAt: '2026-11-19T12:00:00Z' }
  const two = { id: 'two', content: 'Then check the links.', createdAt: '2026-11-19T12:01:00Z' }
  const three = { id: 'three', content: 'Then write it up.', createdAt: '2026-11-19T12:02:00Z' }
  const queue = (queuedPrompts: typeof one[], overrides: Partial<ComposerProps>) => {
    const base = props(overrides)
    return <Composer {...base} selected={{ ...base.selected, queuedCount: queuedPrompts.length, queuedPrompts }} />
  }
  const button = (name: string) => screen.getByRole('button', { name })
  // A pointer's click has a click count; a keyboard's or screen reader's has none.
  const tap = (element: HTMLElement) => fireEvent.click(element, { detail: 1 })

  it.each([
    ['Remove', 'onRemoveQueuedPrompt'],
    ['Edit', 'onEditQueuedPrompt'],
  ] as const)('does not %s the message that moved under the finger', (control, callback) => {
    const handlers = { onEditQueuedPrompt: vi.fn(), onRemoveQueuedPrompt: vi.fn() }
    const { rerender } = render(queue([one, two, three], handlers))
    fireEvent.pointerDown(button(`${control} queued prompt 2`), { pointerId: 1 })
    rerender(queue([two, three], handlers))
    tap(button(`${control} queued prompt 2`))
    expect(handlers[callback]).not.toHaveBeenCalled()
    // The press is over: the next tap acts.
    fireEvent.pointerDown(button(`${control} queued prompt 1`), { pointerId: 2 })
    tap(button(`${control} queued prompt 1`))
    expect(handlers[callback]).toHaveBeenCalledTimes(1)
  })

  it('acts on the message a normal tap pressed', () => {
    const handlers = { onEditQueuedPrompt: vi.fn(), onRemoveQueuedPrompt: vi.fn() }
    render(queue([one, two, three], handlers))
    fireEvent.pointerDown(button('Remove queued prompt 2'), { pointerId: 1 })
    fireEvent.pointerUp(button('Remove queued prompt 2'), { pointerId: 1 })
    tap(button('Remove queued prompt 2'))
    expect(handlers.onRemoveQueuedPrompt).toHaveBeenCalledWith('two')
    fireEvent.pointerDown(button('Edit queued prompt 3'), { pointerId: 2 })
    tap(button('Edit queued prompt 3'))
    expect(handlers.onEditQueuedPrompt).toHaveBeenCalledWith(three)
  })

  it('keeps a keyboard or screen-reader click working, even after a press that never clicked', () => {
    const handlers = { onEditQueuedPrompt: vi.fn(), onRemoveQueuedPrompt: vi.fn() }
    render(queue([one, two, three], handlers))
    fireEvent.click(button('Remove queued prompt 3'))
    expect(handlers.onRemoveQueuedPrompt).toHaveBeenCalledWith('three')
    // A long press lifts without a click.
    fireEvent.pointerDown(button('Remove queued prompt 1'), { pointerId: 1 })
    fireEvent.pointerUp(button('Remove queued prompt 1'), { pointerId: 1 })
    fireEvent.click(button('Edit queued prompt 2'))
    expect(handlers.onEditQueuedPrompt).toHaveBeenCalledWith(two)
  })

  it('forgets a press the browser cancelled or that began outside the list', () => {
    const handlers = { onEditQueuedPrompt: vi.fn(), onRemoveQueuedPrompt: vi.fn() }
    render(queue([one, two, three], handlers))
    fireEvent.pointerDown(button('Remove queued prompt 1'), { pointerId: 1 })
    fireEvent.pointerCancel(button('Remove queued prompt 1'), { pointerId: 1 })
    tap(button('Remove queued prompt 2'))
    expect(handlers.onRemoveQueuedPrompt).toHaveBeenLastCalledWith('two')
    fireEvent.pointerDown(button('Remove queued prompt 1'), { pointerId: 2 })
    fireEvent.pointerUp(button('Remove queued prompt 1'), { pointerId: 2 })
    fireEvent.pointerDown(document.body, { pointerId: 3 })
    tap(button('Remove queued prompt 3'))
    expect(handlers.onRemoveQueuedPrompt).toHaveBeenLastCalledWith('three')
  })

  it('does nothing when a second finger lands while the first is down', () => {
    const handlers = { onEditQueuedPrompt: vi.fn(), onRemoveQueuedPrompt: vi.fn() }
    render(queue([one, two, three], handlers))
    fireEvent.pointerDown(button('Remove queued prompt 2'), { pointerId: 1 })
    fireEvent.pointerDown(button('Remove queued prompt 3'), { pointerId: 2 })
    tap(button('Remove queued prompt 3'))
    expect(handlers.onRemoveQueuedPrompt).not.toHaveBeenCalled()
  })
})
