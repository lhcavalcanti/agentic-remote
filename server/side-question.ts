/**
 * Side questions: a quick question about a session, answered from its
 * conversation without tools and without becoming part of it.
 *
 * The owning computer forks the session's saved history into a temporary
 * Copilot SDK session, asks there, and deletes the fork. Nothing is typed into
 * the session or added to its history, whichever backend runs it. The fork is
 * made by a runtime of its own, started on demand and stopped when idle, since
 * one that has the source session loaded records the fork in its history.
 */

import { randomBytes } from 'node:crypto'

import type { ChatMessage, SideQuestionExchange } from '../shared/contracts.js'

export {
  SIDE_QUESTION_EARLIER_ANSWER_MAX_LENGTH,
  SIDE_QUESTION_EARLIER_LIMIT,
  SIDE_QUESTION_MAX_LENGTH,
} from '../shared/side-question.js'

/** How long an answer may take before the question is abandoned. */
export const SIDE_QUESTION_TIMEOUT_MS = 120_000

/** How long the side-question runtime stays up after its last question. */
export const SIDE_QUESTION_RUNTIME_IDLE_MS = 120_000

/** How long disconnecting, deleting a fork, or stopping the runtime may take. */
export const SIDE_QUESTION_CLEANUP_MS = 10_000

/**
 * The event a fork has to stop before, if a turn is still unfinished.
 *
 * A question asked over an unanswered prompt is answered as that prompt, so
 * the fork ends at the first user message after the last completed turn.
 */
type LoggedEvent = { id?: string; type: string; agentId?: string; data?: unknown }

/** An event of the session itself, not of one of its subagents. */
export const foreground = ({ agentId, data }: LoggedEvent) =>
  !agentId?.trim() && !(data && typeof data === 'object' && 'agentId' in data &&
    typeof data.agentId === 'string' && data.agentId.trim())

/** A prompt the user sent the session itself, not one to a subagent. */
export const isForegroundPrompt = (event: LoggedEvent) =>
  event.type === 'user.message' && Boolean(event.id) && foreground(event)

export function sideQuestionBoundary(events: readonly LoggedEvent[]): string | undefined {
  let lastTurnEnd = -1
  for (let index = events.length - 1; index >= 0; index -= 1) {
    if (events[index].type === 'assistant.turn_end' && foreground(events[index])) {
      lastTurnEnd = index
      break
    }
  }
  return events
    .slice(lastTurnEnd + 1)
    .find(isForegroundPrompt)?.id
}

/**
 * What is asked of the fork. Each question is answered by a fresh fork that
 * knows nothing of the side thread, so a follow-up carries the earlier side
 * answers with it.
 */
export function sideQuestionPrompt(
  question: string,
  earlier: readonly SideQuestionExchange[] = [],
): string {
  if (!earlier.length) return question
  const thread = earlier
    .map((exchange) => `Question: ${exchange.question}\nAnswer: ${exchange.answer}`)
    .join('\n\n')
  return [
    'Earlier side questions about this conversation, with your answers:',
    thread,
    `Follow-up question: ${question}`,
  ].join('\n\n')
}

/** The most a written record of a conversation may hold, in characters. */
export const SIDE_QUESTION_RECORD_MAX_LENGTH = 300_000

const RECORD_HEADER = 'This is the recent part of a longer conversation, for reference. ' +
  'It may end with work still in progress. Answer only the question after the record.'
const CUT = '[…]'
const SEPARATOR = '\n\n'

/** A record's budget: three quarters of the context window, one token to a character. */
export function sideQuestionRecordBudget(contextTokenLimit?: number): number {
  return contextTokenLimit && contextTokenLimit > 0
    ? Math.min(SIDE_QUESTION_RECORD_MAX_LENGTH, Math.floor(contextTokenLimit * 0.75))
    : SIDE_QUESTION_RECORD_MAX_LENGTH
}

/**
 * A plain-text record of the newest prompts and replies in `messages`, the
 * transcript the user sees, that fit `budget`, oldest first. The oldest
 * message kept keeps its writer and its end.
 */
export function sideQuestionRecord(
  messages: readonly Pick<ChatMessage, 'role' | 'content'>[],
  budget: number,
): string {
  const quoted = messages.flatMap(({ role, content }) =>
    (role === 'user' || role === 'assistant') && content.trim()
      ? [{ label: role === 'user' ? 'User: ' : 'Assistant: ', content }]
      : [])
  const kept: string[] = []
  let room = budget
  for (let index = quoted.length - 1; index >= 0; index -= 1) {
    const separator = kept.length ? SEPARATOR.length : 0
    const { label, content } = quoted[index]
    const length = label.length + content.length + separator
    if (length <= room) {
      kept.unshift(label + content)
      room -= length
      continue
    }
    const space = room - separator - label.length - CUT.length
    let start = content.length - Math.max(0, space)
    // A cut inside an emoji or other surrogate pair starts after it.
    const unit = content.charCodeAt(start)
    if (unit >= 0xDC00 && unit <= 0xDFFF) start += 1
    if (space > 0 || !kept.length) kept.unshift(label + CUT + content.slice(start))
    break
  }
  return kept.join(SEPARATOR)
}

/** How much a conversation holds: the size of all its events' data, tool output included. */
export function sideQuestionConversationLength(events: readonly { data?: unknown }[]): number {
  return events.reduce((total, event) => total + (JSON.stringify(event.data)?.length ?? 0), 0)
}

/** A question asked over a written record instead of the conversation itself. */
export function sideQuestionRecordPrompt(
  record: string,
  question: string,
  earlier: readonly SideQuestionExchange[] = [],
): string {
  // A value made for this question, which quoted text cannot hold, marks the
  // record's bounds, so nothing in it has to be escaped.
  const mark = randomBytes(8).toString('hex')
  return [
    RECORD_HEADER,
    `--- Record ${mark} start ---`,
    record,
    `--- Record ${mark} end ---`,
    earlier.length ? sideQuestionPrompt(question, earlier) : `Question: ${question}`,
  ].join(SEPARATOR)
}

export class SideQuestionError extends Error {
  constructor(message: string, readonly statusCode: number) {
    super(message)
    this.name = 'SideQuestionError'
  }
}

/** Settles with the answer, or rejects once the question has taken too long. */
export async function withSideQuestionTimeout<T>(
  answer: Promise<T>,
  timeoutMs = SIDE_QUESTION_TIMEOUT_MS,
  message = `The side question was not answered within ${Math.round(timeoutMs / 1000)} seconds.`,
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    return await Promise.race([
      answer,
      new Promise<never>((_resolve, reject) => {
        timer = setTimeout(
          () => reject(new SideQuestionError(
            message,
            504,
          )),
          timeoutMs,
        )
      }),
    ])
  } finally {
    if (timer) clearTimeout(timer)
  }
}
