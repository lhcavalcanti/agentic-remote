import type { QueueHold } from '../shared/contracts'

/** What a held queue (#1052) waits for, in the words the row and the composer share. */
export function queueHoldReason(hold: QueueHold): string {
  const fate = hold.reason === 'unconfirmed' ? 'may not have arrived' : 'wasn’t sent'
  // Only a failed first message can have nothing behind it.
  if (hold.count < 1) return hold.reason === 'unconfirmed' ? `Your earlier message ${fate}.` : `Your queued message ${fate}.`
  const waiting = hold.count === 1 ? '1 message is' : `${hold.count} messages are`
  return `${waiting} waiting behind your earlier message, which ${fate}.`
}

export const queueHoldInstruction = 'Check the conversation, then send it again or skip it.'

/** What Skip it does, said before it is pressed. */
export function queueHoldSkipDescription(hold: QueueHold): string {
  return hold.count < 1
    ? 'Drops that message. Its text stays in the conversation.'
    : 'Lets the waiting messages go on. Its text stays in the conversation.'
}

/** What Send again does, said before it is pressed. */
export function queueHoldSendDescription(hold: QueueHold): string {
  return hold.reason === 'unconfirmed'
    ? 'Sends that message again. If it already arrived, it can arrive twice.'
    : 'Tries that message again.'
}
