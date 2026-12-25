import type { ManagedSession } from '../shared/contracts'

/**
 * A queue waiting behind a message that failed or may not have arrived
 * (#1052): `acknowledges` names that failure, so an answer to it cannot apply
 * to a later one.
 */
export interface QueueHold {
  reason: 'unconfirmed' | 'failed'
  /** The messages waiting behind it. */
  count: number
  acknowledges: string
}

type HeldSession = Partial<Pick<
  ManagedSession,
  | 'failedPrompt' | 'queuedPrompts' | 'queuedCount' | 'interruption' | 'archivedAt' | 'closedAt'
  | 'terminalQueueDispatchPending' | 'recoveryAcknowledgementPending' | 'queuedDispatch' | 'recoverySeedState'
>>

/**
 * Work the hub is still delivering or recovering, which settles by itself: a
 * claimed queue head, an accepted resend clearing its marker, a dispatch
 * intent, or a recovery brief. None of them is a hold.
 */
function deliveringOrRecovering(session: HeldSession): boolean {
  return Boolean(
    session.terminalQueueDispatchPending ||
    session.recoveryAcknowledgementPending ||
    session.queuedDispatch ||
    session.recoverySeedState,
  )
}

/**
 * Derived from what the hub already sends: a failure, with messages queued
 * behind it, that nobody is delivering or recovering. The failure holds the
 * queue shut until somebody answers it, here or anywhere else.
 */
export function queueHold(session: HeldSession): QueueHold | undefined {
  const failed = session.failedPrompt
  const count = session.queuedPrompts?.length ?? session.queuedCount ?? 0
  if (!failed || count < 1 || session.interruption || session.archivedAt || session.closedAt ||
      deliveringOrRecovering(session)) return undefined
  return { reason: failed.uncertain ? 'unconfirmed' : 'failed', count, acknowledges: failed.failedAt }
}

const quoteLength = 30
const attachmentLine = /^Attached file: `[^`\n]*`[ \t]*$/gm
const pasteLabel = /\[Paste #\d+ - \d+ lines\]/g
const graphemes = new Intl.Segmenter(undefined, { granularity: 'grapheme' })

/**
 * The start of the held message, as the line names it: the words the user
 * wrote (not an upload's line or a collapsed paste's label), whitespace
 * collapsed, the first 30 characters as drawn, so an emoji, a flag or an
 * accent goes whole or not at all.
 */
export function queueHoldQuote(session: HeldSession): string | undefined {
  const content = queueHold(session) && session.failedPrompt?.content
  if (!content) return undefined
  const words = content.replace(attachmentLine, ' ').replace(pasteLabel, ' ').replace(/\s+/g, ' ').trim()
  if (!words) return undefined
  const characters = Array.from(graphemes.segment(words), (part) => part.segment)
  return characters.length <= quoteLength ? words : `${characters.slice(0, quoteLength).join('').trimEnd()}…`
}

/**
 * What a held queue (#1052) waits for, in the words the row and the composer
 * share, as the text before the quoted message, the quote and the text after
 * it. Without a quote it is "your earlier message".
 */
export function queueHoldReasonParts(hold: QueueHold, quote?: string): { before: string, quote?: string, after: string } {
  const fate = hold.reason === 'unconfirmed' ? 'may not have arrived' : 'wasn’t sent'
  const waiting = hold.count === 1 ? '1 message is' : `${hold.count} messages are`
  return quote
    ? { before: `${waiting} waiting behind “`, quote, after: `”, which ${fate}.` }
    : { before: `${waiting} waiting behind your earlier message, which ${fate}.`, after: '' }
}

export function queueHoldReason(hold: QueueHold, quote?: string): string {
  const parts = queueHoldReasonParts(hold, quote)
  return `${parts.before}${parts.quote ?? ''}${parts.after}`
}

/**
 * What each answer does, said once and visibly, for touch as for everyone,
 * in place of an instruction. Both buttons are described by it.
 */
export function queueHoldConsequences(hold: QueueHold): string {
  return hold.reason === 'unconfirmed'
    ? 'Sending it again may deliver it twice. Skipping it keeps its text in the conversation.'
    : 'Send it again, or skip it. Its text stays in the conversation.'
}
