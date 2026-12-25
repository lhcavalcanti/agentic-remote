// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createRef, StrictMode } from 'react'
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
  onDiscardUnconfirmed: vi.fn(), onResolveQueueHold: vi.fn(), onSaveQueuedPromptEdit: vi.fn(), onCancelQueuedPromptEdit: vi.fn(),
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

describe('a queue on hold (#1052)', () => {
  const held = (reason: 'unconfirmed' | 'failed', count = 3) => {
    const base = props().selected
    return { ...base, queueHold: { reason, count, acknowledges: 'synthetic-token' } }
  }

  const unconfirmedSentence = 'Sending it again may deliver it twice. Skipping it keeps its text in the conversation.'
  const failedSentence = 'Send it again, or skip it. Its text stays in the conversation.'
  it.each([
    { reason: 'unconfirmed' as const, count: 3, sentence: unconfirmedSentence,
      text: '3 messages are waiting behind your earlier message, which may not have arrived.' },
    { reason: 'unconfirmed' as const, count: 0, sentence: unconfirmedSentence,
      text: 'Your earlier message may not have arrived.' },
    { reason: 'failed' as const, count: 1, sentence: failedSentence,
      text: '1 message is waiting behind your earlier message, which wasn’t sent.' },
    // A failed first message with nothing queued behind it.
    { reason: 'failed' as const, count: 0, sentence: failedSentence,
      text: 'Your queued message wasn’t sent.' },
  ])('says why, what each answer does, and offers both ($reason, $count behind)', ({ reason, count, text, sentence }) => {
    const onResolveQueueHold = vi.fn()
    render(<Composer {...props({ selected: held(reason, count), onResolveQueueHold })} />)
    const region = screen.getByRole('group', { name: 'Queue on hold' })
    expect(region).toHaveTextContent(`${text} ${sentence}`)
    // Said once, visibly, for touch as for everyone, and read as each button's description.
    expect(screen.getByText(sentence)).toBeVisible()
    expect(screen.getByText(sentence)).not.toHaveClass('visually-hidden')
    for (const name of ['Send again', 'Skip it']) {
      const button = screen.getByRole('button', { name })
      expect(button).toHaveAccessibleDescription(sentence)
      expect(button).not.toHaveAttribute('title')
    }
    expect(region.querySelector('.visually-hidden:not([role="status"])')).toBeNull()
    screen.getByRole('button', { name: 'Send again' }).click()
    screen.getByRole('button', { name: 'Skip it' }).click()
    expect(onResolveQueueHold.mock.calls).toEqual([['send'], ['skip']])
  })

  // A press that began on one hold must not finish on the next: a browser only
  // clicks the element a press both started and ended on, so each hold gets
  // buttons of its own, and focus is not carried over to them.
  it.each(['Send again', 'Skip it'])('gives a new hold new buttons (%s)', (name) => {
    const onResolveQueueHold = vi.fn()
    const onQueueHoldFocusLost = vi.fn()
    const next = { ...held('unconfirmed'), queueHold: { reason: 'unconfirmed' as const, count: 3, acknowledges: 'synthetic-token-2' } }
    const view = render(<Composer {...props({ selected: held('unconfirmed'), onResolveQueueHold, onQueueHoldFocusLost })} />)
    const pressed = screen.getByRole('button', { name })
    pressed.focus()
    fireEvent.pointerDown(pressed)
    fireEvent.keyDown(pressed, { key: ' ' })
    view.rerender(<Composer {...props({ selected: next, onResolveQueueHold, onQueueHoldFocusLost })} />)
    const fresh = screen.getByRole('button', { name })
    expect(pressed.isConnected).toBe(false)
    expect(fresh).not.toBe(pressed)
    expect(fresh).not.toHaveFocus()
    expect(onResolveQueueHold).not.toHaveBeenCalled()
    expect(onQueueHoldFocusLost).toHaveBeenCalledTimes(1)
  })

  // A tap is hit-tested where it ends, so it can land on a button the next
  // hold put there. An answer belongs to the hold showing when the pointer
  // went down; a click no pointer started (a key, a screen reader) answers.
  it.each([
    { case: 'the hold is replaced', next: (selected: ComposerProps['selected']) =>
      ({ ...selected, queueHold: { ...selected.queueHold!, acknowledges: 'synthetic-token-2' } }) },
    { case: 'another session with an equal token is shown', next: (selected: ComposerProps['selected']) =>
      ({ ...selected, id: 'synthetic-other-session' }) },
  ])('answers only the hold a press started on when $case', ({ next }) => {
    const onResolveQueueHold = vi.fn()
    const first = held('unconfirmed')
    const view = render(<Composer {...props({ selected: first, onResolveQueueHold })} />)
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Skip it' }))
    view.rerender(<Composer {...props({ selected: next(first), onResolveQueueHold })} />)
    const skip = screen.getByRole('button', { name: 'Skip it' })
    fireEvent.click(skip, { detail: 1 })
    expect(onResolveQueueHold).not.toHaveBeenCalled()
    fireEvent.pointerDown(skip)
    fireEvent.click(skip, { detail: 1 })
    expect(onResolveQueueHold.mock.calls).toEqual([['skip']])
    fireEvent.click(skip, { detail: 0 })
    expect(onResolveQueueHold.mock.calls).toEqual([['skip'], ['skip']])
  })

  // A key does not erase the press: the tap that started on A still must not
  // answer B. A key's own click (detail 0) goes to the focused button.
  it('keeps a press across a key and still answers a key on the new hold', () => {
    const onResolveQueueHold = vi.fn()
    const first = held('unconfirmed')
    const view = render(<Composer {...props({ selected: first, onResolveQueueHold })} />)
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Send again' }))
    fireEvent.keyDown(document.body, { key: 'Shift' })
    view.rerender(<Composer {...props({
      selected: { ...first, queueHold: { ...first.queueHold!, acknowledges: 'synthetic-token-2' } },
      onResolveQueueHold,
    })} />)
    const again = screen.getByRole('button', { name: 'Send again' })
    fireEvent.click(again, { detail: 1 })
    expect(onResolveQueueHold).not.toHaveBeenCalled()
    fireEvent.pointerDown(document.body)
    fireEvent.pointerDown(again)
    fireEvent.keyDown(again, { key: 'Enter' })
    fireEvent.click(again, { detail: 0 })
    expect(onResolveQueueHold.mock.calls).toEqual([['send']])
  })

  // A key's click leaves a finger's record alone, and so does a press
  // elsewhere: the tap that ends after either still must not answer B.
  it.each([
    { case: 'a key answers while the answer is refused', between: (view: ReturnType<typeof render>, onResolveQueueHold: ComposerProps['onResolveQueueHold'], next: ComposerProps['selected']) => {
      view.rerender(<Composer {...props({ selected: next, queueHoldPending: true, onResolveQueueHold })} />)
      fireEvent.click(screen.getByRole('button', { name: 'Send again' }), { detail: 0 })
    } },
    { case: 'another finger presses elsewhere', between: () => {
      fireEvent.pointerDown(document.body)
    } },
  ])('keeps a finger\'s press when $case', ({ between }) => {
    const onResolveQueueHold = vi.fn()
    const first = held('unconfirmed')
    const next = { ...first, queueHold: { ...first.queueHold!, acknowledges: 'synthetic-token-2' } }
    const view = render(<Composer {...props({ selected: first, onResolveQueueHold })} />)
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Send again' }))
    between(view, onResolveQueueHold, next)
    view.rerender(<Composer {...props({ selected: next, onResolveQueueHold })} />)
    fireEvent.click(screen.getByRole('button', { name: 'Send again' }), { detail: 1 })
    expect(onResolveQueueHold).not.toHaveBeenCalled()
  })

  it('forgets a press dragged off the line once another press starts', () => {
    const onResolveQueueHold = vi.fn()
    const first = held('unconfirmed')
    const next = { ...first, queueHold: { ...first.queueHold!, acknowledges: 'synthetic-token-2' } }
    const view = render(<Composer {...props({ selected: first, onResolveQueueHold })} />)
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Send again' }))
    fireEvent.pointerUp(document.body)
    fireEvent.pointerDown(document.body)
    view.rerender(<Composer {...props({ selected: next, onResolveQueueHold })} />)
    fireEvent.click(screen.getByRole('button', { name: 'Send again' }), { detail: 1 })
    expect(onResolveQueueHold).toHaveBeenCalledOnce()
  })

  // Two fingers: each click is checked against the press its own pointer
  // began, so a second press on the next hold does not vouch for the first.
  it('checks each finger\'s click against its own press', () => {
    const onResolveQueueHold = vi.fn()
    const first = held('unconfirmed')
    const next = { ...first, queueHold: { ...first.queueHold!, acknowledges: 'synthetic-token-2' } }
    const view = render(<Composer {...props({ selected: first, onResolveQueueHold })} />)
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Send again' }), { pointerId: 1 })
    view.rerender(<Composer {...props({ selected: next, onResolveQueueHold })} />)
    const again = screen.getByRole('button', { name: 'Send again' })
    fireEvent.pointerDown(again, { pointerId: 2 })
    const click = (pointerId: number) => again.dispatchEvent(new PointerEvent('click', { bubbles: true, detail: 1, pointerId }))
    fireEvent.pointerUp(again, { pointerId: 1 })
    act(() => { click(1) })
    expect(onResolveQueueHold).not.toHaveBeenCalled()
    fireEvent.pointerUp(again, { pointerId: 2 })
    act(() => { click(2) })
    expect(onResolveQueueHold.mock.calls).toEqual([['send']])
  })

  // A click that names no pointer cannot say which press it ends; when the
  // presses disagree on the hold, it answers nothing rather than the latest.
  it('answers nothing for a click without a pointer while presses disagree', () => {
    const onResolveQueueHold = vi.fn()
    const first = held('unconfirmed')
    const next = { ...first, queueHold: { ...first.queueHold!, acknowledges: 'synthetic-token-2' } }
    const view = render(<Composer {...props({ selected: first, onResolveQueueHold })} />)
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Skip it' }), { pointerId: 1 })
    view.rerender(<Composer {...props({ selected: next, onResolveQueueHold })} />)
    const skip = screen.getByRole('button', { name: 'Skip it' })
    fireEvent.pointerDown(skip, { pointerId: 2 })
    fireEvent.click(skip, { detail: 1 })
    expect(onResolveQueueHold).not.toHaveBeenCalled()
    // A pointer with no record of its own, while another hold's press is kept.
    view.rerender(<Composer {...props({ selected: first, onResolveQueueHold })} />)
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Skip it' }), { pointerId: 1 })
    view.rerender(<Composer {...props({ selected: next, onResolveQueueHold })} />)
    act(() => { screen.getByRole('button', { name: 'Skip it' })
      .dispatchEvent(new PointerEvent('click', { bubbles: true, detail: 1, pointerId: 9 })) })
    expect(onResolveQueueHold).not.toHaveBeenCalled()
    // Once those fingers are gone, a press of its own answers again.
    fireEvent.pointerCancel(screen.getByRole('button', { name: 'Skip it' }), { pointerId: 1 })
    fireEvent.pointerCancel(screen.getByRole('button', { name: 'Skip it' }), { pointerId: 2 })
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Skip it' }), { pointerId: 3 })
    fireEvent.click(screen.getByRole('button', { name: 'Skip it' }), { detail: 1 })
    expect(onResolveQueueHold.mock.calls).toEqual([['skip']])
  })

  // An unmatched click forgets only presses whose pointer is up: a finger
  // still down keeps its record, and its own click is still checked by it.
  it('keeps a finger still down through an unmatched click', () => {
    const onResolveQueueHold = vi.fn()
    const first = held('unconfirmed')
    const next = { ...first, queueHold: { ...first.queueHold!, acknowledges: 'synthetic-token-2' } }
    const view = render(<Composer {...props({ selected: first, onResolveQueueHold })} />)
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Skip it' }), { pointerId: 1 })
    view.rerender(<Composer {...props({ selected: next, onResolveQueueHold })} />)
    const skip = screen.getByRole('button', { name: 'Skip it' })
    fireEvent.click(skip, { detail: 1 })
    fireEvent.pointerUp(skip, { pointerId: 1 })
    act(() => { skip.dispatchEvent(new PointerEvent('click', { bubbles: true, detail: 1, pointerId: 1 })) })
    expect(onResolveQueueHold).not.toHaveBeenCalled()
  })

  // A lifted touch that never clicked is forgotten when a fresh press starts
  // on the line, so it cannot block that press's click without a pointer id.
  it('forgets a lifted press when a fresh one starts on the line', () => {
    const onResolveQueueHold = vi.fn()
    const first = held('unconfirmed')
    const next = { ...first, queueHold: { ...first.queueHold!, acknowledges: 'synthetic-token-2' } }
    const view = render(<Composer {...props({ selected: first, onResolveQueueHold })} />)
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Skip it' }), { pointerId: 1 })
    view.rerender(<Composer {...props({ selected: next, onResolveQueueHold })} />)
    const skip = screen.getByRole('button', { name: 'Skip it' })
    fireEvent.pointerUp(skip, { pointerId: 1 })
    fireEvent.pointerDown(skip, { pointerId: 2 })
    fireEvent.pointerUp(skip, { pointerId: 2 })
    fireEvent.click(skip, { detail: 1 })
    expect(onResolveQueueHold.mock.calls).toEqual([['skip']])
  })

  it('forgets a press the browser cancelled', () => {
    const onResolveQueueHold = vi.fn()
    const first = held('failed')
    const view = render(<Composer {...props({ selected: first, onResolveQueueHold })} />)
    const skip = screen.getByRole('button', { name: 'Skip it' })
    fireEvent.pointerDown(skip)
    fireEvent.pointerCancel(skip)
    view.rerender(<Composer {...props({
      selected: { ...first, queueHold: { ...first.queueHold!, acknowledges: 'synthetic-token-2' } },
      onResolveQueueHold,
    })} />)
    fireEvent.click(screen.getByRole('button', { name: 'Skip it' }), { detail: 1 })
    expect(onResolveQueueHold.mock.calls).toEqual([['skip']])
  })

  it('answers a click no pointer started even after a press elsewhere', () => {
    const onResolveQueueHold = vi.fn()
    render(<Composer {...props({ selected: held('failed'), onResolveQueueHold })} />)
    fireEvent.pointerDown(document.body)
    fireEvent.click(screen.getByRole('button', { name: 'Send again' }), { detail: 0 })
    expect(onResolveQueueHold.mock.calls).toEqual([['send']])
  })

  it('keeps its buttons while the same hold only changes its count', () => {
    const view = render(<Composer {...props({ selected: held('unconfirmed', 3) })} />)
    const again = screen.getByRole('button', { name: 'Send again' })
    view.rerender(<Composer {...props({ selected: held('unconfirmed', 4) })} />)
    expect(screen.getByRole('button', { name: 'Send again' })).toBe(again)
  })

  it('says when it goes away holding focus, and only then', () => {
    const onQueueHoldFocusLost = vi.fn()
    const view = render(<Composer {...props({ selected: held('failed'), onQueueHoldFocusLost })} />)
    screen.getByRole('button', { name: 'Skip it' }).focus()
    view.rerender(<Composer {...props({ onQueueHoldFocusLost })} />)
    expect(onQueueHoldFocusLost).toHaveBeenCalledTimes(1)
    view.rerender(<Composer {...props({ selected: held('failed'), onQueueHoldFocusLost })} />)
    view.rerender(<Composer {...props({ onQueueHoldFocusLost })} />)
    expect(onQueueHoldFocusLost).toHaveBeenCalledTimes(1)
  })

  it('does not repeat an answer while a key is held, and answers a new press', () => {
    const onResolveQueueHold = vi.fn()
    render(<Composer {...props({ selected: held('unconfirmed'), onResolveQueueHold })} />)
    const again = screen.getByRole('button', { name: 'Send again' })
    expect(fireEvent.keyDown(again, { key: 'Enter', repeat: true })).toBe(false)
    expect(fireEvent.keyDown(again, { key: 'Enter' })).toBe(true)
    fireEvent.click(again, { detail: 0 })
    expect(onResolveQueueHold.mock.calls).toEqual([['send']])
  })

  it('lets a held Tab move on through the answers', () => {
    render(<Composer {...props({ selected: held('unconfirmed') })} />)
    const again = screen.getByRole('button', { name: 'Send again' })
    expect(fireEvent.keyDown(again, { key: 'Tab', repeat: true })).toBe(true)
    expect(fireEvent.keyDown(again, { key: 'Tab', shiftKey: true, repeat: true })).toBe(true)
  })

  it('announces the hold once, not again as its count changes', async () => {
    const view = render(<Composer {...props({ selected: held('unconfirmed', 3) })} />)
    const live = () => screen.getByTestId('queue-hold-announcement')
    expect(live()).toHaveAttribute('aria-live', 'polite')
    await vi.waitFor(() => expect(live()).toHaveTextContent('3 messages are waiting behind'))
    view.rerender(<Composer {...props({ selected: held('unconfirmed', 4) })} />)
    await new Promise((resolve) => setTimeout(resolve, 200))
    expect(live()).toHaveTextContent('3 messages are waiting behind')
    expect(screen.getByRole('group', { name: 'Queue on hold' })).toHaveTextContent('4 messages are waiting behind')
  })

  // #1052: this tab's own send that came back held is said once, politely;
  // the hold is not announced again, and a count anyone else changes is not news.
  it('announces once that this tab\'s own send waits behind the hold', async () => {
    const live = () => screen.getByTestId('queue-hold-announcement')
    const view = render(<Composer {...props({ selected: held('unconfirmed', 2), queueHoldOwnSend: { id: 1, count: 2, acknowledges: 'synthetic-token' } })} />)
    await vi.waitFor(() => expect(live()).toHaveTextContent('2 messages are waiting behind'))
    view.rerender(<Composer {...props({ selected: held('unconfirmed', 3), queueHoldOwnSend: { id: 2, count: 3, acknowledges: 'synthetic-token' } })} />)
    await vi.waitFor(() => expect(live()).toHaveTextContent(/^Queued behind your earlier message\. 3 messages are waiting\.$/))
    view.rerender(<Composer {...props({ selected: held('unconfirmed', 4), queueHoldOwnSend: { id: 2, count: 3, acknowledges: 'synthetic-token' } })} />)
    await new Promise((resolve) => setTimeout(resolve, 200))
    expect(live()).toHaveTextContent(/^Queued behind your earlier message\. 3 messages are waiting\.$/)
    // The same words again are news again: the region is emptied first.
    view.rerender(<Composer {...props({ selected: held('unconfirmed', 3), queueHoldOwnSend: { id: 3, count: 3, acknowledges: 'synthetic-token' } })} />)
    expect(live()).toHaveTextContent(/^$/)
    await vi.waitFor(() => expect(live()).toHaveTextContent(/^Queued behind your earlier message\. 3 messages are waiting\.$/))
  })

  // The reply to this tab's own send can be what first shows the hold: that
  // send is still news, and it is said alone, without the hold's sentence.
  it('announces an own send that brings the line with it, and only that', async () => {
    const live = () => screen.getByTestId('queue-hold-announcement')
    const view = render(<Composer {...props()} />)
    const heard: string[] = []
    view.rerender(<Composer {...props({ selected: held('unconfirmed', 2), queueHoldOwnSend: { id: 1, count: 2, acknowledges: 'synthetic-token' } })} />)
    const observer = new MutationObserver(() => heard.push(live().textContent ?? ''))
    observer.observe(live(), { childList: true, characterData: true, subtree: true })
    await vi.waitFor(() => expect(live()).toHaveTextContent(/^Queued behind your earlier message\. 2 messages are waiting\.$/))
    await new Promise((resolve) => setTimeout(resolve, 200))
    observer.disconnect()
    expect(heard.filter(Boolean)).toEqual(['Queued behind your earlier message. 2 messages are waiting.'])
  })

  // News from a reply about another hold is old: the hold showing is
  // announced as usual, and the news is not said.
  it('announces the hold showing, not news about another hold', async () => {
    const live = () => screen.getByTestId('queue-hold-announcement')
    const view = render(<Composer {...props()} />)
    const heard: string[] = []
    view.rerender(<Composer {...props({ selected: held('unconfirmed', 2), queueHoldOwnSend: { id: 1, count: 2, acknowledges: 'synthetic-token-old' } })} />)
    const observer = new MutationObserver(() => heard.push(live().textContent ?? ''))
    observer.observe(live(), { childList: true, characterData: true, subtree: true })
    await vi.waitFor(() => expect(live()).toHaveTextContent('2 messages are waiting behind'))
    await new Promise((resolve) => setTimeout(resolve, 200))
    observer.disconnect()
    expect(heard.some((text) => text.includes('Queued behind your earlier message'))).toBe(false)
  })

  // The line names the held message; right-to-left text stays isolated so
  // the comma and the closing quote keep their places.
  it('names the held message in an isolated quote, in the line and the announcement', async () => {
    const selected = { ...held('unconfirmed', 2), failedPrompt: { content: 'שלום synthetic text', failedAt: 'synthetic-token', uncertain: true } }
    render(<Composer {...props({ selected })} />)
    const line = screen.getByRole('group', { name: 'Queue on hold' })
    expect(line).toHaveTextContent('2 messages are waiting behind “שלום synthetic text”, which may not have arrived.')
    const quote = line.querySelector('bdi')
    expect(quote).toHaveTextContent(/^שלום synthetic text$/)
    expect(quote).toHaveClass('queue-hold__quote')
    await vi.waitFor(() => expect(screen.getByTestId('queue-hold-announcement'))
      .toHaveTextContent('2 messages are waiting behind “שלום synthetic text”, which may not have arrived.'))
  })

  it('announces the hold in StrictMode too', async () => {
    render(<StrictMode><Composer {...props({ selected: held('unconfirmed', 3) })} /></StrictMode>)
    await vi.waitFor(() => expect(screen.getByTestId('queue-hold-announcement'))
      .toHaveTextContent('3 messages are waiting behind'))
  })

  it('announces a failed head once, through the hold rather than an alert too', () => {
    const queueState = { promptId: 'head', state: 'error' as const, message: 'Synthetic failure', updatedAt: 'synthetic' }
    const view = render(<Composer {...props({ selected: { ...held('failed'), queueState } })} />)
    expect(screen.getByText('Synthetic failure')).toBeVisible()
    expect(screen.queryByRole('alert')).toBeNull()
    view.rerender(<Composer {...props({ selected: { ...props().selected, queueState } })} />)
    expect(screen.getByRole('alert')).toHaveTextContent('Synthetic failure')
  })

  // A busy answer stays focusable, so the pressed button keeps focus through a refusal.
  it('refuses both answers while one is pending or the session is retained, keeping them focusable', () => {
    const onResolveQueueHold = vi.fn()
    const view = render(<Composer {...props({ selected: held('failed'), queueHoldPending: true, onResolveQueueHold })} />)
    for (const name of ['Send again', 'Skip it']) {
      const button = screen.getByRole('button', { name })
      expect(button).toBeEnabled()
      expect(button).toHaveAttribute('aria-disabled', 'true')
      button.focus()
      button.click()
      expect(button).toHaveFocus()
    }
    view.rerender(<Composer {...props({ selected: held('failed'), selectedRetained: true, onResolveQueueHold })} />)
    screen.getByRole('button', { name: 'Skip it' }).click()
    expect(screen.getByRole('button', { name: 'Skip it' })).toHaveAttribute('aria-disabled', 'true')
    expect(onResolveQueueHold).not.toHaveBeenCalled()
    view.rerender(<Composer {...props({ selected: held('failed'), onResolveQueueHold })} />)
    expect(screen.getByRole('button', { name: 'Skip it' })).not.toHaveAttribute('aria-disabled')
  })

  it('shows nothing without a hold, as from an older computer', () => {
    render(<Composer {...props()} />)
    expect(screen.queryByRole('group', { name: 'Queue on hold' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Send again' })).toBeNull()
  })
})
