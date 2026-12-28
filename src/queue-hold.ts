import type { ManagedSession } from '../shared/contracts.js'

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
  | 'terminalQueueDispatchPending' | 'sdkQueueAdmissionPending' | 'queuedDispatch' | 'recoverySeedState'
  | 'deliveryHeldBy'
>>

/**
 * Work the hub is still delivering or recovering, which settles by itself: a
 * claimed terminal queue head, an SDK admission, a dispatch intent, or a
 * recovery brief. None of them is a hold. The hub refuses Skip for the same
 * list (`deliveringOrRecovering` in server/session-store.ts), and
 * server/session-store.test.ts pairs the two.
 */
function deliveringOrRecovering(session: HeldSession): boolean {
  return Boolean(
    session.terminalQueueDispatchPending ||
    session.sdkQueueAdmissionPending ||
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

/**
 * What Copilot itself holds the hub's own delivery for (#1127), said in the
 * held queue's place, with nothing to answer: it goes on by itself. A held
 * queue needs an answer, and is shown instead.
 */
export function deliveryWait(session: HeldSession): string | undefined {
  if (session.deliveryHeldBy !== 'background-commands' || session.interruption || session.archivedAt ||
      session.closedAt || queueHold(session)) return undefined
  return 'Copilot is holding the last message sent from the queue until its background commands end.'
}

/** A queue a Stop holds (#1170): waiting, untouched, until the reader lets it go. */
export interface StoppedQueue {
  /** The Stop's time, which the release names. */
  stoppedAt: string
  count: number
  message: string
  action: 'Send it' | 'Send them'
}

/**
 * Derived from the queue's head: a Stop marked what was waiting, and the
 * drain leaves it there. A held failure is answered first, so it is shown
 * instead.
 */
export function stoppedQueue(session: HeldSession): StoppedQueue | undefined {
  const stoppedAt = session.queuedPrompts?.[0]?.stoppedAt
  if (!stoppedAt || session.failedPrompt || session.interruption || session.archivedAt || session.closedAt ||
      queueHold(session)) return undefined
  const count = session.queuedPrompts!.filter((prompt) => prompt.stoppedAt === stoppedAt).length
  return count === 1
    ? { stoppedAt, count, message: '1 message is waiting since you pressed Stop.', action: 'Send it' }
    : { stoppedAt, count, message: `${count} messages are waiting since you pressed Stop.`, action: 'Send them' }
}

const quoteLength = 30
const attachmentLine = /^Attached file: `[^`\n]*`[ \t]*$/gm
const pasteLabel = /\[Paste #\d+ - \d+ lines\]/g
let graphemes: Intl.Segmenter | undefined

/** The first `limit` graphemes, or code points where Intl.Segmenter is missing. */
function leadingGraphemes(text: string, limit: number): string[] {
  if (!graphemes && typeof Intl.Segmenter === 'function') graphemes = new Intl.Segmenter(undefined, { granularity: 'grapheme' })
  const parts: string[] = []
  for (const part of graphemes ? graphemes.segment(text) : text) {
    parts.push(typeof part === 'string' ? part : part.segment)
    if (parts.length === limit) break
  }
  return parts
}

/**
 * The start of the held message, as the line names it: the words the user
 * wrote (not an upload's line or a collapsed paste's label), whitespace
 * collapsed, the first 30 characters as drawn (at the last space among the
 * final 10, if there is one), so an emoji, a flag or an accent goes whole or
 * not at all.
 */
export function queueHoldQuote(session: HeldSession): string | undefined {
  const content = queueHold(session) && session.failedPrompt?.content
  if (!content) return undefined
  const words = content.replace(attachmentLine, ' ').replace(pasteLabel, ' ').replace(/\s+/g, ' ').trim()
  if (!words) return undefined
  const characters = leadingGraphemes(words, quoteLength + 1)
  if (characters.length <= quoteLength) return words
  const space = characters.lastIndexOf(' ', quoteLength - 1)
  return `${characters.slice(0, space >= quoteLength - 10 ? space : quoteLength).join('').trimEnd()}…`
}

/**
 * What a held queue (#1052) waits for, in the words the row and the composer
 * share, as the text before the quoted message, the quote and the text after
 * it. Without a quote it is "your earlier message"; while the message box
 * holds its copy, "the one in the message box", unquoted, as it is right there.
 */
export function queueHoldReasonParts(hold: QueueHold, quote?: string, inBox = false): { before: string, quote?: string, after: string } {
  const fate = hold.reason === 'unconfirmed' ? 'may not have arrived' : 'wasn’t sent'
  const waiting = hold.count === 1 ? '1 message is' : `${hold.count} messages are`
  if (inBox) return { before: `${waiting} waiting behind the one in the message box, which ${fate}.`, after: '' }
  return quote
    ? { before: `${waiting} waiting behind “`, quote, after: `”, which ${fate}.` }
    : { before: `${waiting} waiting behind your earlier message, which ${fate}.`, after: '' }
}

export function queueHoldReason(hold: QueueHold, quote?: string, inBox = false): string {
  const parts = queueHoldReasonParts(hold, quote, inBox)
  return `${parts.before}${parts.quote ?? ''}${parts.after}`
}

/**
 * What each answer does, said once and visibly, for touch as for everyone,
 * in place of an instruction. Both buttons are described by it. Without
 * Skip (an older computer) it names only sending again. While the message
 * box holds its copy, that is where it is sent from, and the line carries
 * the duplicate warning the box's note would.
 */
export function queueHoldConsequences(hold: QueueHold, { skip, inBox }: { skip: boolean, inBox?: boolean }): string {
  const unconfirmed = hold.reason === 'unconfirmed'
  if (inBox) {
    const from = skip ? 'from the message box, or skip it.' : 'from the message box.'
    return unconfirmed ? `Sending it again may deliver it twice: send it ${from}` : `Send it ${from}`
  }
  return skip
    ? unconfirmed
      ? 'Sending it again may deliver it twice. Skipping it keeps its text in the conversation.'
      : 'Send it again, or skip it. Its text stays in the conversation.'
    : unconfirmed ? 'Sending it again may deliver it twice.' : 'Send it again to let the queue go on.'
}
