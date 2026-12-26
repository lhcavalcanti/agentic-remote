import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ManagedSession } from '../shared/contracts'
import { deliveryWait, queueHold, queueHoldConsequences, queueHoldQuote, queueHoldReason } from './queue-hold'

const queued = (count: number) => Array.from({ length: count }, (_, index) => ({
  id: `queued-${index}`, content: `Synthetic queued ${index}`, createdAt: '2026-09-05T00:00:00Z',
}))
const held = (content = 'Ship the synthetic report', overrides: Partial<ManagedSession> = {}) => ({
  failedPrompt: { content, failedAt: 'failure-1' },
  queuedPrompts: queued(1),
  ...overrides,
})

describe('queue hold (#1052)', () => {
  it('is a failure with messages waiting behind it', () => {
    expect(queueHold(held())).toEqual({ reason: 'failed', count: 1, acknowledges: 'failure-1' })
    expect(queueHold(held('Maybe arrived', {
      failedPrompt: { content: 'Maybe arrived', failedAt: 'failure-2', uncertain: true },
      queuedPrompts: undefined,
      queuedCount: 3,
    }))).toEqual({ reason: 'unconfirmed', count: 3, acknowledges: 'failure-2' })
  })

  it.each<[string, Partial<ManagedSession>]>([
    ['no failure', { failedPrompt: undefined }],
    ['nothing queued', { queuedPrompts: [] }],
    ['a claimed queue head', { terminalQueueDispatchPending: true }],
    ['an SDK admission', { sdkQueueAdmissionPending: true }],
    ['a dispatch intent', {
      queuedDispatch: {
        promptId: 'queued-0', attemptId: 'attempt-1', state: 'uncertain', content: 'Synthetic', startedAt: '2026-09-05T00:00:00Z',
      },
    }],
    ['a recovery brief', { recoverySeedState: 'pending' }],
    ['an interruption', { interruption: { detectedAt: '2026-09-05T00:00:00Z', previousStatus: 'running' } }],
    ['an archive', { archivedAt: '2026-09-05T00:00:00Z' }],
  ])('is not shown with %s', (_, overrides) => {
    expect(queueHold(held(undefined, overrides))).toBeUndefined()
  })

  it('quotes the words the user wrote, cut whole at 30 graphemes', () => {
    expect(queueHoldQuote(held('Attached file: `notes.md`\nShort   synthetic\n[Paste #1 - 12 lines]')))
      .toBe('Short synthetic')
    expect(queueHoldQuote(held('Attached file: `notes.md`'))).toBeUndefined()
    const flag = '\u{1F1E8}\u{1F1E6}'
    const quote = queueHoldQuote(held(`${'a'.repeat(28)}é${flag}👍🏽 beyond the cut`))
    expect(quote).toBe(`${'a'.repeat(28)}é${flag}…`)
    expect(queueHoldQuote(held(`${'b'.repeat(29)} tail`))).toBe(`${'b'.repeat(29)}…`)
  })

  it('cuts at a space among the last 10 of the 30, otherwise hard', () => {
    expect(queueHoldQuote(held('one two three four five six seven eight'))).toBe('one two three four five six…')
    expect(queueHoldQuote(held(`ab ${'c'.repeat(40)}`))).toBe(`ab ${'c'.repeat(27)}…`)
  })

  describe('without Intl.Segmenter', () => {
    afterEach(() => {
      vi.unstubAllGlobals()
      vi.resetModules()
    })

    it('loads, and cuts by code points', async () => {
      vi.stubGlobal('Intl', Object.create(Intl, { Segmenter: { value: undefined } }))
      vi.resetModules()
      const fallback = await import('./queue-hold')
      expect(fallback.queueHoldQuote(held(`${'d'.repeat(29)}👍${'e'.repeat(10)}`))).toBe(`${'d'.repeat(29)}👍…`)
    })
  })

  it('names only the answers the computer offers', () => {
    const failed = queueHold(held())!
    const unconfirmed = { ...failed, reason: 'unconfirmed' as const }
    expect(queueHoldConsequences(failed, { skip: false })).toBe('Send it again to let the queue go on.')
    expect(queueHoldConsequences(unconfirmed, { skip: false })).toBe('Sending it again may deliver it twice.')
  })

  it('points to the message box when its copy is there, whatever the computer offers', () => {
    const failed = queueHold(held())!
    const unconfirmed = { ...failed, reason: 'unconfirmed' as const }
    expect(queueHoldConsequences(failed, { skip: true, inBox: true })).toBe('Send it from the message box, or skip it.')
    expect(queueHoldConsequences(unconfirmed, { skip: true, inBox: true }))
      .toBe('Sending it again may deliver it twice: send it from the message box, or skip it.')
    expect(queueHoldConsequences(failed, { skip: false, inBox: true })).toBe('Send it from the message box.')
    expect(queueHoldConsequences(unconfirmed, { skip: false, inBox: true }))
      .toBe('Sending it again may deliver it twice: send it from the message box.')
  })

  it('says how many wait behind what, with or without a quote', () => {
    const hold = queueHold(held())!
    expect(queueHoldReason(hold, 'Ship it')).toBe('1 message is waiting behind “Ship it”, which wasn’t sent.')
    expect(queueHoldReason({ ...hold, reason: 'unconfirmed', count: 2 }))
      .toBe('2 messages are waiting behind your earlier message, which may not have arrived.')
  })

  it('names the one in the message box instead of quoting it', () => {
    const hold = queueHold(held())!
    expect(queueHoldReason({ ...hold, reason: 'unconfirmed', count: 2 }, 'Ship it', true))
      .toBe('2 messages are waiting behind the one in the message box, which may not have arrived.')
    expect(queueHoldReason(hold, 'Ship it', true))
      .toBe('1 message is waiting behind the one in the message box, which wasn’t sent.')
  })
})

describe('a delivery Copilot holds for its background commands (#1127)', () => {
  const waiting = (overrides: Partial<ManagedSession> = {}) => ({ deliveryHeldBy: 'background-commands' as const, ...overrides })

  it('says so in one sentence', () => {
    expect(deliveryWait(waiting())).toBe('Copilot is holding the last message sent from the queue until its background commands end.')
    expect(deliveryWait({})).toBeUndefined()
  })

  it.each<[string, Partial<ManagedSession>]>([
    ['an interruption', { interruption: { detectedAt: '2026-09-05T00:00:00Z', previousStatus: 'running' } }],
    ['an archive', { archivedAt: '2026-09-05T00:00:00Z' }],
    ['a closed session', { closedAt: '2026-09-05T00:00:00Z' }],
    ['a held queue, which needs an answer first', held()],
  ])('is not shown with %s', (_, overrides) => {
    expect(deliveryWait(waiting(overrides))).toBeUndefined()
  })
})
