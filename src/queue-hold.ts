import type { QueueHold } from '../shared/contracts'

/** What a held queue (#1052) waits for, in the words the row and the composer share. */
export function queueHoldReason(hold: QueueHold): string {
  const fate = hold.reason === 'unconfirmed' ? 'may not have arrived' : 'wasn’t sent'
  // Only a failed first message can have nothing behind it.
  if (hold.count < 1) return hold.reason === 'unconfirmed' ? `Your earlier message ${fate}.` : `Your queued message ${fate}.`
  const waiting = hold.count === 1 ? '1 message is' : `${hold.count} messages are`
  return `${waiting} waiting behind your earlier message, which ${fate}.`
}

/**
 * What each answer does, said once and visibly, for touch as for everyone,
 * in place of an instruction. Both buttons are described by it.
 */
export function queueHoldConsequences(hold: QueueHold): string {
  return hold.reason === 'unconfirmed'
    ? 'Check the conversation: sent again, it can arrive twice. Skipped, its text stays there.'
    : 'Send it again, or skip it. Its text stays in the conversation.'
}
