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

import type { SideQuestionExchange } from '../shared/contracts.js'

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

const foreground = ({ agentId, data }: LoggedEvent) =>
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
  'It may end with work still in progress. Answer only the question at the end.'
const CUT = '[…]'
const SEPARATOR = '\n\n'

/** A record's budget: three quarters of the context window, one token to a character. */
export function sideQuestionRecordBudget(contextTokenLimit?: number): number {
  return contextTokenLimit && contextTokenLimit > 0
    ? Math.min(SIDE_QUESTION_RECORD_MAX_LENGTH, Math.floor(contextTokenLimit * 0.75))
    : SIDE_QUESTION_RECORD_MAX_LENGTH
}

function recordedMessage(event: LoggedEvent): string | undefined {
  if (!foreground(event) || !event.data || typeof event.data !== 'object') return undefined
  const data = event.data as { content?: unknown; attachments?: unknown }
  const content = typeof data.content === 'string' ? data.content : ''
  if (event.type === 'assistant.message') return content ? `Assistant: ${content}` : undefined
  if (event.type !== 'user.message') return undefined
  const names = (Array.isArray(data.attachments) ? data.attachments : [])
    .map((attachment: { displayName?: unknown; path?: unknown; type?: unknown }) =>
      typeof attachment?.displayName === 'string' && attachment.displayName ||
      typeof attachment?.path === 'string' && attachment.path.split('/').filter(Boolean).pop() ||
      (typeof attachment?.type === 'string' ? attachment.type : 'attachment'))
  return `User: ${content}${names.length ? `\n(Attached: ${names.join(', ')})` : ''}`
}

/**
 * A plain-text record of the newest prompts and replies that fit `budget`,
 * oldest first, and `length`, the size of all the conversation holds. Tool
 * output, reasoning and attachments are left out; the oldest message kept
 * keeps its end.
 */
export function sideQuestionRecord(
  events: readonly LoggedEvent[],
  budget: number,
): { record: string; length: number } {
  const messages = events.map(recordedMessage).filter((message) => message !== undefined)
  const kept: string[] = []
  let room = budget
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const separator = kept.length ? SEPARATOR.length : 0
    const message = messages[index]
    if (message.length + separator <= room) {
      kept.unshift(message)
      room -= message.length + separator
      continue
    }
    const space = room - separator - CUT.length
    if (space > 0 || !kept.length) kept.unshift(CUT + message.slice(message.length - Math.max(0, space)))
    break
  }
  const length = events.reduce((total, event) => total + (JSON.stringify(event.data)?.length ?? 0), 0)
  return { record: kept.join(SEPARATOR), length }
}

/** A question asked over a written record instead of the conversation itself. */
export function sideQuestionRecordPrompt(
  record: string,
  question: string,
  earlier: readonly SideQuestionExchange[] = [],
): string {
  return [RECORD_HEADER, record, sideQuestionPrompt(question, earlier)].join(SEPARATOR)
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
