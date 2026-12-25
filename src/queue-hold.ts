import type { ManagedSession, QueueHold } from '../shared/contracts'

type HeldSession = Pick<ManagedSession, 'queueHold'> & Partial<Pick<ManagedSession, 'failedPrompt' | 'queuedPrompts'>>

/**
 * The message a hold (#1052) waits behind: the failure it names, or the failed
 * head. A command also carries the text it was sent as, when the hub wrote
 * its name out differently (#1069).
 */
export function heldMessage(session: HeldSession): { content: string, submitted?: string } | undefined {
  const hold = session.queueHold
  if (!hold) return undefined
  const failed = session.failedPrompt
  const head = session.queuedPrompts?.[0]
  const held = failed?.failedAt === hold.acknowledges
    ? failed
    : head && hold.acknowledges.startsWith(`${head.id}@`) ? head : undefined
  return held && { content: held.content, ...(held.command && held.submitted ? { submitted: held.submitted } : {}) }
}

export function heldMessageText(session: HeldSession): string | undefined {
  return heldMessage(session)?.content
}

const quoteLength = 30
const wordSlack = 10
const attachmentLine = /^Attached file: `[^`\n]*`[ \t]*$/gm
const pasteLabel = /\[Paste #\d+ - \d+ lines\]/g
// A character that continues the one before it: a joiner, a variation
// selector, a skin-tone modifier, a tag or a combining mark.
const continues = /^[\u200d\u{1f3fb}-\u{1f3ff}\u{e0020}-\u{e007f}\p{M}]$/u
const regionalIndicator = /^[\u{1f1e6}-\u{1f1ff}]$/u

// Where to cut so that no character is split from what it is drawn with: an
// emoji sequence, an accent or a flag goes whole or not at all.
function cutAt(characters: string[], limit: number): number {
  let at = limit
  while (at > 0 && (continues.test(characters[at]!) || characters[at - 1] === '\u200d')) at -= 1
  if (at > 0 && regionalIndicator.test(characters[at]!) && regionalIndicator.test(characters[at - 1]!)) {
    let run = 0
    while (at - 1 - run >= 0 && regionalIndicator.test(characters[at - 1 - run]!)) run += 1
    if (run % 2 === 1) at -= 1
  }
  return at
}

/**
 * The start of the held message, as the line names it: the words the user
 * wrote (not an upload's line or a collapsed paste's label), whitespace
 * collapsed, cut at about 30 characters without halving one, at the end of a
 * word when one ends close by.
 */
export function queueHoldQuote(session: HeldSession): string | undefined {
  const content = heldMessageText(session)
  if (content === undefined) return undefined
  const words = content.replace(attachmentLine, ' ').replace(pasteLabel, ' ').replace(/\s+/g, ' ').trim()
  if (!words) return undefined
  const characters = Array.from(words)
  if (characters.length <= quoteLength) return words
  let at = cutAt(characters, quoteLength)
  // End on a word when one ends close to the cut; a long word or a URL is
  // cut where it is.
  if (characters[at] !== ' ') {
    const space = characters.lastIndexOf(' ', at - 1)
    if (space > 0 && at - space <= wordSlack) at = space
  }
  const cut = characters.slice(0, at).join('')
  return `${cut.trimEnd()}…`
}

/**
 * What a held queue (#1052) waits for, in the words the row and the composer
 * share, as the text before the quoted message, the quote and the text after
 * it. Without a quote it is "your earlier message".
 */
export function queueHoldReasonParts(hold: QueueHold, quote?: string): { before: string, quote?: string, after: string } {
  const fate = hold.reason === 'unconfirmed' ? 'may not have arrived' : 'wasn’t sent'
  // Only a failed first message can have nothing behind it.
  if (hold.count < 1) {
    const subject = hold.reason === 'unconfirmed' ? 'Your' : 'Your queued'
    return quote
      ? { before: `${subject} message “`, quote, after: `” ${fate}.` }
      : { before: `${hold.reason === 'unconfirmed' ? 'Your earlier' : 'Your queued'} message ${fate}.`, after: '' }
  }
  const waiting = hold.count === 1 ? '1 message is' : `${hold.count} messages are`
  return quote
    ? { before: `${waiting} waiting behind “`, quote, after: `”, which ${fate}.` }
    : { before: `${waiting} waiting behind your earlier message, which ${fate}.`, after: '' }
}

/** Said when this tab's own send comes back waiting behind the hold. */
export function queueHoldOwnSendNews(count: number): string {
  return `Queued behind your earlier message. ${count === 1 ? '1 message is' : `${count} messages are`} waiting.`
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
