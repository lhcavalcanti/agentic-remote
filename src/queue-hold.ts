import type { QueueHold } from '../shared/contracts'

/** What a held queue (#1052) waits for, in the words the row and the composer share. */
export function queueHoldReason(hold: QueueHold): string {
  const waiting = hold.count === 1 ? '1 queued message is on hold.' : `${hold.count} queued messages are on hold.`
  return `${waiting} ${hold.reason === 'unconfirmed'
    ? 'We couldn’t confirm that an earlier message arrived.'
    : 'A message couldn’t be sent.'}`
}

export const queueHoldInstruction = 'Check the conversation, then send it again or skip it.'

/** What Send again does, said before it is pressed. */
export function queueHoldSendDescription(hold: QueueHold): string {
  return hold.reason === 'unconfirmed'
    ? 'Sends that message again. If it already arrived, it can arrive twice.'
    : 'Tries that message again.'
}
