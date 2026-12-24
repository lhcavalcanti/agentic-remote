import { AsyncLocalStorage } from 'node:async_hooks'
import type { QueueHold, QueuedPrompt } from '../shared/contracts.js'

interface SendDisposition {
  queuedPromptId?: string
  /** What the computer owning the session reported, when the send was forwarded to it. */
  forwarded?: { held?: QueueHold }
}

const current = new AsyncLocalStorage<SendDisposition>()

/** Called where a send's own message is written to the queue. */
export function noteQueuedPrompt(promptId: string): void {
  const disposition = current.getStore()
  if (disposition) disposition.queuedPromptId = promptId
}

/** Called by a hub forwarding a send, with what the owning computer reported for it. */
export function noteForwardedHold(reported: unknown): void {
  const disposition = current.getStore()
  if (disposition) disposition.forwarded = { held: queueHoldOrUndefined(reported) }
}

function queueHoldOrUndefined(value: unknown): QueueHold | undefined {
  if (!value || typeof value !== 'object') return undefined
  const { reason, count, acknowledges } = value as Record<string, unknown>
  return (reason === 'failed' || reason === 'unconfirmed') && Number.isSafeInteger(count) &&
    typeof acknowledges === 'string' && acknowledges
    ? { reason, count: count as number, acknowledges }
    : undefined
}

/**
 * Runs one send and says whether its own message now waits behind a held
 * queue (#1052): only when this send put it on the queue and it is still
 * there, never when it went straight to the provider.
 */
export async function sendReportingHold<T extends { queueHold?: QueueHold; queuedPrompts?: QueuedPrompt[] }>(
  send: () => Promise<T>,
): Promise<{ session: T; held?: QueueHold }> {
  const disposition: SendDisposition = {}
  const session = await current.run(disposition, send)
  const held = disposition.forwarded
    ? disposition.forwarded.held
    : disposition.queuedPromptId !== undefined &&
        session.queuedPrompts?.some((prompt) => prompt.id === disposition.queuedPromptId)
      ? session.queueHold
      : undefined
  return { session, ...(held ? { held } : {}) }
}
