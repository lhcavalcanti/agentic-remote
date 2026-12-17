import { randomUUID } from 'node:crypto'
import { PLAN_FEEDBACK_LIMIT } from '../shared/contracts.js'
import type { PlanApproval, PlanApprovalAction, SessionDetail, UserInputReplyInput } from '../shared/contracts.js'
import { hasReviewablePlanMarkdown } from '../shared/plan-markdown.js'
import { retryPromptSettlement } from './prompt-settlement.js'
import type { SessionStore } from './session-store.js'

export const SDK_PLAN_REQUEST_PREFIX = 'sdk-plan:'
const planTitle = 'Plan approval'

export function verifiedPlanMarkdown(value: unknown): string | undefined {
  return typeof value === 'string' && Buffer.byteLength(value) <= 256 * 1024 && hasReviewablePlanMarkdown(value)
    ? value : undefined
}

interface PlanRequest<Result> {
  nativeId: string
  card: PlanApproval
  isLive: () => boolean
  finish: (result: Result) => void
  decide: (action?: PlanApprovalAction, feedback?: string) => Result
  requestId: string
  replying?: boolean
}

function stalePlan() {
  return Object.assign(new Error('This plan is no longer waiting for approval.'), { statusCode: 409 })
}

export class SdkPlanApprovals<Result> {
  private readonly pending = new Map<string, PlanRequest<Result>>()
  private readonly clears = new Map<string, Promise<void>>()

  constructor(
    private readonly store: SessionStore,
    private readonly publish: (session: SessionDetail) => void,
    private readonly reportError: (sessionId: string, error: unknown) => void,
    private readonly canWrite: (sessionId: string) => boolean,
  ) {}

  has(sessionId: string): boolean {
    return this.pending.has(sessionId)
  }

  request(
    sessionId: string, nativeId: string, card: PlanApproval,
    isLive: () => boolean, decide: PlanRequest<Result>['decide'], signal?: AbortSignal,
  ): Promise<Result> {
    if (!nativeId.trim() || !isLive() || signal?.aborted || this.pending.has(sessionId)) {
      return Promise.resolve(decide())
    }
    return new Promise((resolve) => {
      const requestId = `${SDK_PLAN_REQUEST_PREFIX}${randomUUID()}`
      const abort = () => { void this.cancel(sessionId, nativeId) }
      // Copilot tears down its session handlers on transport loss without an
      // event or signal. Only live plan callbacks need this local owner check.
      const ownerCheck = signal ? undefined : setInterval(() => {
        if (!isLive()) abort()
      }, 250).unref()
      const entry: PlanRequest<Result> = {
        nativeId, requestId, card, decide, isLive: () => isLive() && !signal?.aborted,
        finish: (result) => {
          clearInterval(ownerCheck)
          signal?.removeEventListener('abort', abort)
          resolve(result)
        },
      }
      this.pending.set(sessionId, entry)
      signal?.addEventListener('abort', abort, { once: true })
      const publish = async () => {
        if (this.pending.get(sessionId) !== entry) return
        if (!entry.isLive()) return this.cancel(sessionId, nativeId)
        const updated = await this.store.updateIf(sessionId, (session) => {
          if (this.pending.get(sessionId) !== entry || !entry.isLive() ||
              session.pendingUserInput || session.closedAt || session.isOpen === false ||
              session.archivedAt || session.interruption || session.launchStopping) return false
          session.pendingUserInput = { requestId, question: planTitle, choices: [], allowFreeform: false, planApproval: card }
          session.status = 'waiting'
          session.activity = planTitle
          return true
        })
        if (this.pending.get(sessionId) !== entry) return
        if (updated && entry.isLive()) this.publish(updated)
        else await this.cancel(sessionId, nativeId)
      }
      void Promise.resolve(this.clears.get(sessionId)).then(publish).catch((error: unknown) => {
        if (this.pending.get(sessionId) === entry) void this.cancel(sessionId, nativeId)
        this.reportError(sessionId, error)
      })
    })
  }

  private clear(sessionId: string, entry: PlanRequest<Result>, requireLive: boolean) {
    return this.store.updateIf(sessionId, (session) => {
      if (session.pendingUserInput?.requestId !== entry.requestId ||
          (requireLive && (this.pending.get(sessionId) !== entry || !entry.isLive() ||
            session.pendingUserInput.stale || session.closedAt || session.isOpen === false ||
            session.archivedAt || session.interruption || session.launchStopping))) return false
      session.pendingUserInput = undefined
      if (session.status === 'waiting') {
        session.status = session.pendingPermission ? 'waiting' : 'running'
        session.activity = session.pendingPermission?.title || 'Continuing'
      }
      return true
    })
  }

  cancel(sessionId: string, nativeId?: string): Promise<void> | undefined {
    const entry = this.pending.get(sessionId)
    if (!entry || (nativeId !== undefined && nativeId !== entry.nativeId)) {
      return nativeId === undefined ? this.clears.get(sessionId) : undefined
    }
    this.pending.delete(sessionId)
    entry.finish(entry.decide())
    const clearing = retryPromptSettlement(
      () => this.store.has(sessionId) && this.canWrite(sessionId),
      () => this.clear(sessionId, entry, false),
      (error) => this.reportError(sessionId, error),
    ).then((updated) => { if (updated) this.publish(updated) })
    this.clears.set(sessionId, clearing)
    void clearing.then(() => {
      if (this.clears.get(sessionId) === clearing) this.clears.delete(sessionId)
    })
    return clearing
  }

  async stop(): Promise<void> {
    for (const sessionId of this.pending.keys()) void this.cancel(sessionId)
    await Promise.all(this.clears.values())
  }

  async reply(sessionId: string, requestId: string, input: UserInputReplyInput): Promise<SessionDetail> {
    const entry = this.pending.get(sessionId)
    if (!entry || entry.requestId !== requestId || entry.replying) throw stalePlan()
    if (!entry.isLive()) {
      void this.cancel(sessionId, entry.nativeId)
      throw stalePlan()
    }

    const { action, planAction } = input
    const feedback = input.answer.trim()
    const accept = action === 'accept' && planAction !== undefined && entry.card.actions.includes(planAction)
    const decline = (action === 'decline' || action === 'cancel') && planAction === undefined
    if ((!accept && !decline) || input.wasFreeform || input.values || input.answers ||
        feedback.length > PLAN_FEEDBACK_LIMIT || ((accept || action === 'cancel') && feedback)) {
      throw Object.assign(new Error('Choose an offered plan action or request changes.'), { statusCode: 400 })
    }
    entry.replying = true
    try {
      const updated = await this.clear(sessionId, entry, true)
      if (!updated) throw stalePlan()
      if (this.pending.get(sessionId) !== entry || !entry.isLive()) {
        this.publish(updated)
        if (this.pending.get(sessionId) === entry) void this.cancel(sessionId, entry.nativeId)
        throw stalePlan()
      }
      this.pending.delete(sessionId)
      entry.finish(entry.decide(planAction, feedback || undefined))
      this.publish(updated)
      return updated
    } finally {
      entry.replying = false
    }
  }
}
