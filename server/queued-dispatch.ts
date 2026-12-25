import { randomUUID } from 'node:crypto'
import type {
  QueueState,
  QueuedPrompt,
  QueuedPromptDispatchResult,
  SessionDetail,
} from '../shared/contracts.js'
import { assertSessionNotRetained, typedAs, type SessionStore } from './session-store.js'

export interface QueuedDispatchTarget {
  promptId: string
  content: string
  expectedContent?: string
}

export function queueConflict(message: string): Error {
  return Object.assign(new Error(message), { statusCode: 409 })
}

/**
 * A refusal because of what the session was doing at that moment, not because
 * of the message: a queue head refused this way waits and is tried again,
 * rather than being held as one that was not sent (#1069).
 */
export function busyRefusal(message: string): Error {
  return Object.assign(queueConflict(message), { busy: true })
}

function isBusyRefusal(error: unknown): boolean {
  return error instanceof QueuedSubmissionDeferredError ||
    Boolean(error && typeof error === 'object' && Reflect.get(error, 'busy') === true)
}

/** A reason as a sentence, ending in one period. */
export function asSentence(reason: string): string {
  return `${reason}${reason.endsWith('.') ? '' : '.'}`
}

/**
 * The queue's own drain refused its head for good: it is held as not sent,
 * with Send again and Skip it, as the terminal drain holds one. Put back with
 * nothing to answer, it kept everything behind it waiting (#1069). A busy
 * session only means it waits for its turn. The head's banner gives only the
 * reason: the hold's line beside it already says the message wasn't sent.
 */
function refusedHeadState(promptId: string, error: unknown): QueueState {
  return {
    state: 'error',
    promptId,
    message: asSentence(errorMessage(error)),
    updatedAt: new Date().toISOString(),
  }
}

/** The queue's first message carries an error and waits for a decision (#1052). */
export function queueHeadHeld(session: Pick<SessionDetail, 'queueState' | 'queuedPrompts'>): boolean {
  return session.queueState?.state === 'error' && session.queueState.promptId === session.queuedPrompts?.[0]?.id
}

export function hasUncertainDelivery(error: unknown): boolean {
  return Boolean(error && typeof error === 'object' &&
    Reflect.get(error, 'uncertainDelivery') === true)
}

export function explicitlyRefused(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false
  if (hasUncertainDelivery(error)) return false
  return Reflect.get(error, 'uncertainDelivery') === false ||
    Reflect.get(error, 'code') === -32601 ||
    Reflect.get(error, 'code') === -32602
}

export function terminalRefused(error: unknown): boolean {
  return explicitlyRefused(error) || Boolean(
    error && typeof error === 'object' && !hasUncertainDelivery(error) &&
    Reflect.get(error, 'statusCode') === 409,
  )
}

export function ownsDispatchRecovery(session: SessionDetail): boolean {
  return Boolean(session.queuedDispatch?.recoveryFailedAt &&
    session.failedPrompt?.uncertain === true &&
    session.failedPrompt?.failedAt === session.queuedDispatch.recoveryFailedAt &&
    session.failedPrompt?.content === session.queuedDispatch.content)
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

async function preflight<T>(operation: () => Promise<T>, deadline: number): Promise<T> {
  const remaining = deadline - Date.now()
  const expired = () => busyRefusal('Queued dispatch preflight timed out. Nothing was sent.')
  if (remaining <= 0) throw expired()
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    return await Promise.race([
      operation(),
      new Promise<never>((_resolve, reject) => {
        timer = setTimeout(() => reject(expired()), remaining)
        timer.unref?.()
      }),
    ])
  } finally {
    if (timer) clearTimeout(timer)
  }
}

export class QueuedSubmissionDeferredError extends Error {
  readonly uncertainDelivery = false

  constructor(readonly continuation?: string) {
    super('Queued delivery is waiting for background task status.')
  }
}

export class QueuedDelivery {
  closed = false
  timedOut = false
  submitted = false
  accepted = false
  refused = false
  readonly messageIds = new Set<string>()

  constructor(readonly attemptId: string, private readonly beforeSubmit?: () => void) {}

  submit(): void {
    if (this.closed) {
      throw Object.assign(queueConflict('The dispatch attempt ended before delivery.'), {
        uncertainDelivery: false,
      })
    }
    this.beforeSubmit?.()
    this.submitted = true
    this.refused = false
  }

  accept(): void {
    this.accepted = true
  }

  refuse(): void {
    if (!this.accepted) this.refused = true
  }
}

export async function preparePrompt(
  store: SessionStore,
  sessionId: string,
  content: string,
  userId: string,
  assistantId: string,
  assertReady: (session: SessionDetail) => void,
  delivery?: QueuedDelivery,
): Promise<SessionDetail> {
  delivery?.messageIds.add(userId)
  delivery?.messageIds.add(assistantId)
  const createdAt = new Date().toISOString()
  return store.update(sessionId, (session) => {
    if (delivery?.closed) throw queueConflict('The dispatch attempt has ended.')
    assertReady(session)
    if (session.launchStopping) throw queueConflict('The launch is stopping; no new work can start.')
    if (delivery) {
      if (session.queuedDispatch?.attemptId !== delivery.attemptId) {
        throw queueConflict('The queued dispatch no longer owns this session.')
      }
      session.queuedDispatch.prepared = {
        status: session.status, activity: session.activity,
        updatedAt: session.updatedAt, revision: (session.revision ?? 0) + 1,
      }
      const receipt = session.promptReceipts?.find((entry) => entry.promptId === session.queuedDispatch!.promptId)
      if (receipt) {
        receipt.state = 'accepted'
        receipt.rootTurnId = assistantId
        receipt.userMessageId = userId
      }
    } else if (session.queuedDispatch) {
      throw queueConflict('Resolve the queued dispatch before starting another turn.')
    }
    session.messages.push(
      { id: userId, role: 'user', content, createdAt, deliveryState: 'pending' },
      { id: assistantId, role: 'assistant', content: '', createdAt, streaming: true },
    )
    session.updatedAt = createdAt
    session.status = 'running'
    session.activity = 'Thinking'
    if (!delivery && session.messages.filter((message) => message.role === 'user').length === 1) {
      const title = content.trim()
      session.title = title.length > 52 ? `${title.slice(0, 52)}…` : title
    }
  })
}

export function acceptanceReceipt(timeoutMs = 10_000) {
  let resolve = () => {}
  let reject: (error: unknown) => void = () => {}
  const promise = new Promise<void>((accept, refuse) => {
    resolve = accept
    reject = refuse
  })
  // The producer can report a failure before its caller reaches the await.
  void promise.catch(() => undefined)
  const timer = setTimeout(() => reject(Object.assign(
    new Error('The provider has not confirmed delivery. Check the session before retrying.'),
    { uncertainDelivery: true },
  )), timeoutMs)
  timer.unref?.()
  return { promise, resolve, reject, dispose: () => clearTimeout(timer) }
}

/**
 * Queue-specific business transactions, not storage rollback. The original
 * item is durably moved to the existing failed-prompt recovery format before
 * dispatch, so older runtimes cannot retry it after rollback. Current clients
 * see its original position through the claim view until acceptance is recorded.
 */
export class QueuedDispatches {
  private readonly active = new Map<string, string>()
  private readonly running = new Set<string>()
  private lastRecoveryAt = 0

  constructor(
    private readonly store: SessionStore,
    private readonly publish: (session: SessionDetail) => void,
  ) {}

  view(session: SessionDetail): SessionDetail {
    const claim = session.queuedDispatch
    if (!claim) return session
    const queuedPrompts = [...(session.queuedPrompts || [])]
    if (!queuedPrompts.some((entry) => entry.id === claim.promptId)) {
      const original = claim.original || {
        id: claim.promptId, content: claim.content,
        createdAt: claim.startedAt, command: claim.command,
      }
      const index = Math.max(0, Math.min(claim.originalIndex ?? 0, queuedPrompts.length))
      queuedPrompts.splice(index, 0, original)
    }
    return {
      ...session,
      queuedPrompts,
      queuedCount: queuedPrompts.length,
      failedPrompt: ownsDispatchRecovery(session) ? undefined : session.failedPrompt,
      queuedDispatch: this.isActive(session.id, claim.attemptId) ? claim : {
        ...claim,
        state: 'uncertain',
        message: claim.message ||
          'Delivery is unconfirmed. Check the provider before discarding this queue item; it will not be retried automatically.',
      },
    }
  }

  assertAvailable(sessionId: string, attemptId?: string): void {
    const claim = this.store.get(sessionId)?.queuedDispatch
    if (claim && claim.attemptId !== attemptId) {
      throw busyRefusal(
        'A queued dispatch is unconfirmed. Check the provider and discard that queue item before sending more work.',
      )
    }
  }

  isActive(sessionId: string, attemptId?: string): boolean {
    return attemptId === undefined
      ? this.running.has(sessionId)
      : this.active.get(sessionId) === attemptId
  }

  async discard(
    sessionId: string,
    promptId: string,
    acknowledgesDispatch?: string,
  ): Promise<SessionDetail | undefined> {
    const current = this.store.get(sessionId)
    assertSessionNotRetained(current, 'changing its queue')
    const claim = current?.queuedDispatch
    if (!claim) {
      if (acknowledgesDispatch) {
        throw queueConflict('That dispatch no longer owns this queue item. Read the queue again.')
      }
      return undefined
    }
    if (
      this.running.has(sessionId) || claim.promptId !== promptId ||
      claim.attemptId !== acknowledgesDispatch
    ) {
      throw queueConflict('Check the unconfirmed dispatch before discarding it from a fresh queue snapshot.')
    }
    const result = await this.store.update(sessionId, (session) => {
      assertSessionNotRetained(session, 'changing its queue')
      if (session.queuedDispatch?.attemptId !== claim.attemptId) {
        throw queueConflict('The queued dispatch changed. Read the queue again.')
      }
      session.queuedPrompts = (session.queuedPrompts || [])
        .filter((prompt) => prompt.id !== promptId)
      session.queuedCount = session.queuedPrompts.length
      if (ownsDispatchRecovery(session)) session.failedPrompt = undefined
      session.queuedDispatch = undefined
    })
    this.publish(result)
    return result
  }

  /** A head the drain refused before claiming it is held as not sent, as one refused after. */
  private async holdRefusedHead(
    sessionId: string,
    original: QueuedPrompt,
    error: unknown,
  ): Promise<QueuedPromptDispatchResult> {
    const held = await this.store.update(sessionId, (session) => {
      if (!session.launchStopping && !session.queuedDispatch && session.queuedPrompts?.[0]?.id === original.id &&
          session.queuedPrompts[0].content === original.content) {
        session.queueState = refusedHeadState(original.id, error)
      }
    })
    this.publish(held)
    return {
      outcome: 'refused', restored: true, promptId: original.id,
      session: this.view(held),
      message: `${asSentence(errorMessage(error))} The queued message was not sent.`,
    }
  }

  async run(
    sessionId: string,
    target: QueuedDispatchTarget | undefined,
    normalize: (content: string, command: boolean) => Promise<string>,
    dispatch: (prompt: QueuedPrompt, delivery: QueuedDelivery) => Promise<unknown>,
    assertIdle: (session: SessionDetail) => void,
    beforeSubmit?: () => void,
  ): Promise<QueuedPromptDispatchResult | undefined> {
    if (this.running.has(sessionId)) throw queueConflict('This queue is already dispatching.')
    this.running.add(sessionId)
    try {
      return await this.runExclusive(sessionId, target, normalize, dispatch, assertIdle, beforeSubmit)
    } finally {
      this.running.delete(sessionId)
    }
  }

  private async runExclusive(
    sessionId: string,
    target: QueuedDispatchTarget | undefined,
    normalize: (content: string, command: boolean) => Promise<string>,
    dispatch: (prompt: QueuedPrompt, delivery: QueuedDelivery) => Promise<unknown>,
    assertIdle: (session: SessionDetail) => void,
    beforeSubmit?: () => void,
  ): Promise<QueuedPromptDispatchResult | undefined> {
    const deadline = Date.now() + 20_000
    const before = await this.store.readAfterWrites(sessionId)
    // A retained queue waits, untouched, for Reopen; only a reader's explicit
    // dispatch hears why.
    if (before.archivedAt || before.interruption) {
      if (!target) return undefined
      assertSessionNotRetained(before, 'dispatching its queue')
    }
    if (before.queuedDispatch) {
      if (!target) return undefined
      this.assertAvailable(sessionId)
    }
    assertIdle(before)
    const original = target
      ? before.queuedPrompts?.find((prompt) => prompt.id === target.promptId)
      : before.queuedPrompts?.[0]
    if (!original) {
      if (target) throw queueConflict('Queued prompt not found. Your rewritten text has not been sent.')
      return undefined
    }
    const expectedContent = target?.expectedContent ?? original.content
    if (original.content !== expectedContent) {
      throw queueConflict('The queued prompt changed since it was selected. Nothing was sent.')
    }
    if (original.folderTrustRequestId) {
      if (target) throw queueConflict('Folder trust must be granted before dispatching this message.')
      return undefined
    }
    const command = target
      ? target.content.trimStart().startsWith('/')
      : original.command === true
    let content: string
    try {
      content = await preflight(
        () => normalize(target?.content ?? original.content, command), deadline,
      )
    } catch (error) {
      if (target || isBusyRefusal(error)) throw error
      return this.holdRefusedHead(sessionId, original, error)
    }
    const attemptId = randomUUID()
    const previousRecoveryAt = Math.max(
      Date.parse(before.failedPrompt?.failedAt || '') || 0,
      Date.parse(original.createdAt) || 0,
    )
    this.lastRecoveryAt = Math.max(
      Date.now(),
      this.lastRecoveryAt + 1,
      previousRecoveryAt + 1,
    )
    const recoveryFailedAt = new Date(this.lastRecoveryAt).toISOString()
    let originalIndex = before.queuedPrompts!.findIndex((entry) => entry.id === original.id)
    let previousQueueState: QueueState | undefined
    const prompt: QueuedPrompt = {
      ...original,
      content,
      command: command || undefined,
      // A rewrite is its own text; the typed form belongs to the original's.
      submitted: content === original.content ? original.submitted : undefined,
    }
    const delivery = new QueuedDelivery(attemptId, beforeSubmit)
    this.active.set(sessionId, attemptId)
    try {
      let claimed: SessionDetail
      try {
        claimed = await this.store.update(sessionId, (session) => {
          assertSessionNotRetained(session, 'dispatching its queue')
          if (session.launchStopping) throw queueConflict('The launch is stopping; no new work can start.')
          assertIdle(session)
          if (
            session.queuedDispatch || session.failedPrompt || (!target && queueHeadHeld(session)) ||
            !session.queuedPrompts?.some((entry) =>
              entry.id === original.id && entry.content === expectedContent &&
              entry.createdAt === original.createdAt && entry.command === original.command &&
              !entry.folderTrustRequestId)
          ) {
            throw queueConflict('The queued prompt changed before it could be claimed. Nothing was sent.')
          }
          originalIndex = session.queuedPrompts.findIndex((entry) => entry.id === original.id)
          session.queuedDispatch = {
            attemptId,
            promptId: original.id,
            content,
            command: prompt.command,
            startedAt: new Date().toISOString(),
            state: 'dispatching',
            original,
            originalIndex,
            recoveryFailedAt,
          }
          const receipt = session.promptReceipts?.find((entry) => entry.promptId === original.id)
          if (receipt) receipt.state = 'accepted'
          session.queuedPrompts = session.queuedPrompts.filter((entry) => entry.id !== original.id)
          session.queuedCount = session.queuedPrompts.length
          if (session.queueState?.promptId === original.id) {
            previousQueueState = structuredClone(session.queueState)
            session.queueState = undefined
          }
          session.failedPrompt = {
            content, failedAt: recoveryFailedAt, uncertain: true,
            ...(command ? { command: true } : {}),
            ...typedAs(prompt),
          }
        })
      } catch (error) {
        if (error && typeof error === 'object' && Reflect.get(error, 'statusCode') === 409) {
          throw error
        }
        const current = this.store.get(sessionId)
        return {
          outcome: 'refused', restored: true, promptId: original.id, attemptId,
          session: current ? this.view(current) : undefined,
          message: `The queue claim could not be stored: ${errorMessage(error)}. Nothing was sent.`,
        }
      }
      this.publish(claimed)
      try {
        let timeout: ReturnType<typeof setTimeout> | undefined
        try {
          const remaining = deadline - Date.now()
          if (remaining <= 0) throw busyRefusal('The dispatch deadline elapsed before invocation.')
          await Promise.race([
            dispatch(prompt, delivery),
            new Promise<never>((_resolve, reject) => {
              timeout = setTimeout(() => {
                delivery.timedOut = true
                reject(Object.assign(
                  new Error('Timed out waiting for the queued dispatch outcome.'),
                  { uncertainDelivery: true },
                ))
              }, remaining)
              timeout.unref?.()
            }),
          ])
        } finally {
          if (timeout) clearTimeout(timeout)
        }
        if (!delivery.accepted) {
          throw Object.assign(new Error('The provider did not confirm delivery.'), {
            uncertainDelivery: true,
          })
        }
        const completed = await this.store.update(sessionId, (session) => {
          if (session.queuedDispatch?.attemptId !== attemptId) {
            throw queueConflict('The queued dispatch no longer belongs to this attempt.')
          }
          session.queuedPrompts = (session.queuedPrompts || [])
            .filter((entry) => entry.id !== original.id)
          session.queuedCount = session.queuedPrompts.length
          if (ownsDispatchRecovery(session)) session.failedPrompt = undefined
          const receipt = session.promptReceipts?.find((entry) => entry.promptId === original.id)
          if (receipt) receipt.state = 'delivered'
          session.queuedDispatch = undefined
        })
        this.publish(completed)
        return { outcome: 'sent', promptId: original.id, attemptId, session: this.view(completed) }
      } catch (error) {
        // Stop late preflight continuations before deciding that no provider
        // invocation happened. Already-started work remains uncertain, never retried.
        delivery.closed = true
        const deferred = !target && error instanceof QueuedSubmissionDeferredError ? error : undefined
        const continuation = delivery.accepted ? deferred?.continuation : undefined
        const definite = continuation !== undefined || (
          !delivery.accepted &&
          (!delivery.submitted || delivery.refused || explicitlyRefused(error))
        )
        if (definite) {
          try {
            const restored = await this.store.update(sessionId, (session) => {
              if (session.queuedDispatch?.attemptId !== attemptId) {
                throw queueConflict('The queued dispatch no longer belongs to this attempt.')
              }
              const prepared = session.queuedDispatch.prepared
              const assistantIndex = session.messages.findIndex((message) =>
                message.role === 'assistant' && delivery.messageIds.has(message.id))
              const assistant = session.messages[assistantIndex]
              const ownsPreparedStatus = prepared && assistant && !assistant.content &&
                session.messages.slice(assistantIndex + 1).every((message) => message.role === 'notice')
              const queue = session.queuedPrompts || []
              const retained = session.queuedDispatch.original
              if (!session.launchStopping && retained &&
                !queue.some((entry) => entry.id === original.id)) {
                // The command already ran; only its unsent prompt may remain queued.
                queue.splice(Math.min(originalIndex, queue.length), 0, continuation === undefined
                ? retained
                : { ...retained, content: continuation, command: undefined })
              }
              session.queuedPrompts = queue
              const receipt = session.promptReceipts?.find((entry) => entry.promptId === original.id)
              if (receipt) {
                receipt.state = session.launchStopping ? 'rejected' : 'queued'
                receipt.rootTurnId = undefined
                receipt.userMessageId = undefined
                if (session.launchStopping) receipt.outcome = 'stopped'
              }
              session.queuedCount = queue.length
              if (continuation === undefined && previousQueueState &&
                  queue[0]?.id === previousQueueState.promptId) {
                session.queueState = previousQueueState
              }
              // A deadline that passed before anything was submitted is the
              // session's timing, not the message's: it waits for its turn.
              if (!target && !deferred && !session.launchStopping && !isBusyRefusal(error) &&
                  !(delivery.timedOut && !delivery.submitted) && queue[0]?.id === original.id) {
                session.queueState = refusedHeadState(original.id, error)
              }
              if (ownsDispatchRecovery(session)) session.failedPrompt = undefined
              session.queuedDispatch = undefined
              session.messages = session.messages.filter((message) =>
                !delivery.messageIds.has(message.id))
              if (prepared && session.revision === prepared.revision) {
                session.updatedAt = prepared.updatedAt
              }
              if (
                ownsPreparedStatus && session.status === 'running' &&
                session.activity === 'Thinking' &&
                !session.pendingPermission && !session.pendingUserInput
              ) {
                session.status = prepared.status
                session.activity = prepared.activity
              }
            })
            this.publish(restored)
            if (deferred) return undefined
            return {
              outcome: 'refused', restored: true, promptId: original.id, attemptId,
              session: this.view(restored),
              // The automatic drain rewrote nothing.
              message: target
                ? `${errorMessage(error)} The original queued message is unchanged; your rewrite was not sent.`
                : `${asSentence(errorMessage(error))} The queued message was not sent.`,
            }
          } catch (restoreError) {
            this.active.delete(sessionId)
            const current = this.store.get(sessionId)
            const session = current ? this.view(current) : undefined
            if (session) this.publish(session)
            return {
              outcome: 'refused', restored: false, promptId: original.id, attemptId,
              session,
              message: `The provider refused the dispatch, but its queue claim could not be released: ${errorMessage(restoreError)}. Do not retry until this is resolved.`,
            }
          }
        }
        let message = delivery.accepted
          ? `The provider accepted the work, but its queue outcome could not be recorded: ${errorMessage(error)}. Do not resend it.`
          : `Delivery could not be confirmed: ${errorMessage(error)}. Check the provider; this item will not be retried automatically.`
        try {
          await this.store.update(sessionId, (session) => {
            if (session.queuedDispatch?.attemptId !== attemptId) {
              throw queueConflict('The dispatch claim changed.')
            }
            session.queuedDispatch.state = 'uncertain'
            const receipt = session.promptReceipts?.find((entry) => entry.promptId === original.id)
            if (receipt && delivery.accepted) receipt.state = 'delivered'
            session.queuedDispatch.message = message
          })
        } catch (recordError) {
          message += ` Recording the outcome also failed: ${errorMessage(recordError)}.`
        }
        this.active.delete(sessionId)
        const current = this.store.get(sessionId)
        const session = current ? this.view(current) : undefined
        if (session) this.publish(session)
        return {
          outcome: 'uncertain', promptId: original.id, attemptId, session, message,
          delivery: delivery.accepted ? 'accepted' : 'unknown',
        }
      }
    } finally {
      delivery.closed = true
      if (this.active.get(sessionId) === attemptId) this.active.delete(sessionId)
    }
  }
}
