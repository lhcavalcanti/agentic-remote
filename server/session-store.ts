import { randomUUID } from 'node:crypto'
import { safeUploadName, writePrivateUpload } from './upload-storage.js'
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import type {
  ChatMessage,
  PendingPermission,
  PendingUserInput,
  QueueHold,
  QueueState,
  QueuedPrompt,
  SessionFileUpload,
  SessionDetail,
  SessionInterruption,
  SessionInterruptionCause,
  SessionRuntimeInfo,
  SessionRecoveryReason,
  SessionStatus,
  SessionRetentionPatch,
  UserInputReplyInput,
  ActivityKind,
} from '../shared/contracts.js'
import { resolveDataDirectory } from './paths.js'
import { noteQueuedPrompt } from './send-disposition.js'
import { isNativeTerminalApproval, permissionActivity } from './terminal-approval-events.js'
import { canArchiveSession, mergeSessionRetention, sessionRetentionSchema } from './session-retention.js'
import { closedSessionContext, isClosedSessionContext } from '../shared/closed-sessions.js'
import {
  pageTranscript, transcriptMoved, windowTranscript,
  type SessionReadOptions, type TranscriptPage, type TranscriptPageQuery, type TranscriptReader,
} from '../shared/transcript-window.js'
import {
  launchIdentitySchema, promptAcceptanceReceiptSchema, terminationAcknowledgementSchema,
  type LaunchReconciliation, type PromptAcceptanceReceipt, type TerminationAcknowledgement,
} from '../shared/launch-identity.js'

export interface DiscoveredSession {
  id: string
  cwd: string
  title: string
  updatedAt: string
}

function carryLaunchIdentity(state: StoredState, existing: StoredSession, replacementId: string): void {
  if (!existing.launchId && !existing.promptReceipts && !existing.launchTermination) return
  if (existing.launchId) state.launches = { ...state.launches, [existing.launchId]: { sessionId: replacementId } }
  const kept = new Set((state.sessions[replacementId].queuedPrompts || []).map((prompt) => prompt.id))
  state.sessions[replacementId].promptReceipts = existing.promptReceipts?.map((receipt) => ({
    ...receipt, sessionId: replacementId,
    ...(receipt.state === 'queued' && !kept.has(receipt.promptId) ? { state: 'rejected' as const, outcome: 'stopped' as const } : {}),
  }))
  state.sessions[replacementId].launchTermination = undefined
  if (existing.promptReceipts?.length) {
    state.deliveryOwners = { ...state.deliveryOwners }
    for (const receipt of existing.promptReceipts) state.deliveryOwners[receipt.deliveryId] = replacementId
  }
}

/**
 * A release without launch identity copies these fields onto a Clear or Recover replacement
 * verbatim, so after a rollback the replacement names its retired predecessor. Adopt them as
 * carryLaunchIdentity would have, but only where the replacement's own lineage explains it.
 */
function adoptRolledBackLaunchIdentity(state: StoredState): boolean {
  if (!state.sessions || typeof state.sessions !== 'object') return false
  let changed = false
  for (const [id, session] of Object.entries(state.sessions)) {
    if (!session || !Array.isArray(session.replacedSessionIds) || !session.replacedSessionIds.length) continue
    const predecessors = new Set(session.replacedSessionIds.filter((value) =>
      typeof value === 'string' && !Object.hasOwn(state.sessions, value)))
    const inherited = (owner: unknown) => typeof owner === 'string' && predecessors.has(owner)
    const launches = state.launches && typeof state.launches === 'object' && !Array.isArray(state.launches)
      ? state.launches : undefined
    if (typeof session.launchId === 'string' && launches && Object.hasOwn(launches, session.launchId) &&
        inherited(launches[session.launchId]?.sessionId)) {
      state.launches = { ...launches, [session.launchId]: { sessionId: id } }
      changed = true
    }
    if (Array.isArray(session.promptReceipts) && session.promptReceipts.some((receipt) => inherited(receipt?.sessionId))) {
      const kept = new Set((session.queuedPrompts || []).map((prompt) => prompt.id))
      session.promptReceipts = session.promptReceipts.map((receipt) => !inherited(receipt?.sessionId) ? receipt : {
        ...receipt, sessionId: id,
        ...(receipt.state === 'queued' && !kept.has(receipt.promptId) ? { state: 'rejected' as const, outcome: 'stopped' as const } : {}),
      })
      for (const receipt of session.promptReceipts) {
        if (state.deliveryOwners && Object.hasOwn(state.deliveryOwners, receipt.deliveryId) &&
            inherited(state.deliveryOwners[receipt.deliveryId])) {
          state.deliveryOwners = { ...state.deliveryOwners, [receipt.deliveryId]: id }
        }
      }
      changed = true
    }
    if (session.launchTermination && inherited(session.launchTermination.sessionId)) {
      session.launchTermination = undefined
      changed = true
    }
  }
  return changed
}

function rememberDeliveryOwners(state: StoredState, sessionId: string, receipts: readonly PromptAcceptanceReceipt[] = []): boolean {
  const additions: Record<string, string> = {}
  for (const receipt of receipts) {
    if (!promptAcceptanceReceiptSchema.safeParse(receipt).success || receipt.sessionId !== sessionId) {
      throw new Error('Invalid delivery ownership receipt')
    }
    const owner = Object.hasOwn(state.deliveryOwners || {}, receipt.deliveryId)
      ? state.deliveryOwners![receipt.deliveryId] : undefined
    if (owner !== undefined && owner !== sessionId) throw new Error('Invalid delivery ownership: conflicting session')
    if (owner === undefined) additions[receipt.deliveryId] = sessionId
  }
  if (!Object.keys(additions).length) return false
  state.deliveryOwners = { ...state.deliveryOwners, ...additions }
  return true
}

export interface TerminalQueueDispatch {
  id: string
  startedAt: string
  prompt: QueuedPrompt
}

export interface QueuedPromptReservation {
  id: string
  prompt: QueuedPrompt
}

export interface RecoveryResend {
  failedAt: string
  content: string
  accepted: boolean
}

export interface RecoverySeed {
  prompt: string
  state: 'pending' | 'dispatching' | 'failed'
  startedAt?: string
  error?: string
}

export interface SdkRestartRecovery {
  generation: number
  state: 'pending' | 'recovering' | 'waiting-permission' | 'interrupted' | 'failed'
  detectedAt: string
  previousStatus: SessionStatus
  providerRequestId?: string
  message?: string
}

export interface SdkAcceptedReplyInput {
  requestId: string
  kind: 'permission' | 'user-input' | 'elicitation'
  optionId?: string
  providerRequestId?: string
  input?: UserInputReplyInput
}

export interface SdkAcceptedReply extends SdkAcceptedReplyInput {
  generation: number
  acceptedAt: string
}

export interface TranscriptObservation {
  epoch: string | undefined
  isCurrent?: () => boolean
}

export class StaleQueuedPromptReservationError extends Error {
  readonly statusCode = 409

  constructor() {
    super('The queued prompt changed before turn admission; nothing was sent')
    this.name = 'StaleQueuedPromptReservationError'
  }
}

interface SdkQueueAdmission {
  assistantId: string
  userId: string
  prompt: QueuedPrompt
  startedAt: string
}

export type TerminalQueueOutcome =
  | { kind: 'accepted'; startedTurn: boolean; notice?: string; handedAt?: string }
  | { kind: 'failed'; uncertain: boolean; queueState?: QueueState }

export interface TerminalHandoff {
  id: string
  /** The message this handoff delivers, shared with its queued or failed record. Absent on older records. */
  messageId?: string
  dispatchedAt: string
  content: string
  handedAt: string
  workingAtSubmit?: boolean
  precedingDispatchAt?: string
}

/**
 * A message typed into Copilot's own queue while its turn ran. Nothing but
 * Copilot holds it, so it is tracked until its `user.message` is logged.
 */
export interface TerminalNativeQueueEntry {
  id: string
  content: string
  handedAt: string
  /** The logged record that last confirmed a message: only later ones count. */
  loggedAfter?: string
}

export interface TerminalPlanDelivery {
  nativeId: string
  intent: 'accept' | 'cancel'
  state: 'submitted' | 'uncertain'
}
const MAX_TERMINAL_PLAN_DELIVERIES = 128

/**
 * Refuses work on a session kept for review: an interrupted or archived
 * record's queue, runtime, and pending briefs stay exactly as they are until
 * the reader reopens it.
 */
export class RetainedSessionError extends Error {
  readonly statusCode = 409
  readonly uncertainDelivery = false
  readonly reasonCode: `retained-session.${RetainedState}`

  constructor(state: RetainedState, action: string) {
    super(`Reopen the ${state} session before ${action}. Nothing was changed.`)
    this.name = 'RetainedSessionError'
    this.reasonCode = `retained-session.${state}`
  }
}

type RetainedState = 'archived' | 'interrupted' | 'closed'

export function assertSessionNotRetained(
  session: Pick<SessionDetail, 'archivedAt' | 'interruption' | 'closedAt'> | undefined,
  action: string,
  archivedOnly = false,
): void {
  if (session?.closedAt) throw new RetainedSessionError('closed', action)
  if (session?.archivedAt) throw new RetainedSessionError('archived', action)
  if (!archivedOnly && session?.interruption) throw new RetainedSessionError('interrupted', action)
}

export function isRetainedRefusal(error: unknown): error is RetainedSessionError {
  return error instanceof RetainedSessionError
}

export class SessionReplacementCleanupError extends Error {
  constructor(readonly replacement: SessionDetail, cause: unknown) {
    super('Conversation cleared, but previous uploads could not be removed.', { cause })
    this.name = 'SessionReplacementCleanupError'
  }
}

interface StoredState {
  version: 1
  sessions: Record<string, StoredSession>
  launches?: Record<string, { sessionId: string; receipts?: PromptAcceptanceReceipt[]; termination?: TerminationAcknowledgement }>
  deliveryOwners?: Record<string, string>
  deliveryIdentityHistoryIncomplete?: boolean
  retiredSessionIds?: string[]
  sdkRestartRecoveries?: Record<string, SdkRestartRecovery>
  sdkAcceptedReplies?: Record<string, SdkAcceptedReply>
}

interface StoredSession extends SessionDetail {
  forkCopiedThrough?: string
  archivedMessages?: ChatMessage[]
  managedOpen?: boolean
  backend?: 'sdk' | 'terminal'
  customTitle?: boolean
  queueDispatchAt?: string
  terminalHandoff?: TerminalHandoff
  terminalNativeQueue?: TerminalNativeQueueEntry[]
  terminalPlanDeliveries?: TerminalPlanDelivery[]
  contextCwd?: boolean
  workspaceTitle?: boolean
  terminalQueueDispatch?: TerminalQueueDispatch
  queuedPromptReservation?: { id: string; promptId: string }
  sdkQueueAdmission?: SdkQueueAdmission
  recoveryResend?: RecoveryResend
  recoverySeed?: RecoverySeed
  generatedPrompt?: { content: string } | { messageId: string }
  sdkRestartRecovery?: SdkRestartRecovery
  sdkAcceptedReply?: SdkAcceptedReply
  uploadOwnerIds?: string[]
  transcriptEpoch?: string
  lastClaimedRecovery?: string
}

interface PendingMutation {
  kind: 'mutation'
  separateCommit?: boolean
  apply(state: StoredState): () => void
  reject(error: unknown): void
}

interface StreamMutation {
  kind: 'append' | 'content'
  sessionId: string
  messageId: string
  content: string
  updatedAt: string
  revisions: number
}

type PendingChange = PendingMutation | StreamMutation

type SessionProjection<T> = T | ((session: SessionDetail) => T)

const emptyRetirements: ReadonlySet<string> = new Set()

function isSessionIdList(value: unknown): value is string[] {
  return Array.isArray(value) &&
    value.every((id) => typeof id === 'string' && id.length > 0)
}

function validateQueueState(state: QueueState): void {
  if (
    !state || typeof state !== 'object' || Array.isArray(state) ||
    !['waiting', 'error'].includes(state.state) ||
    typeof state.promptId !== 'string' || !state.promptId ||
    typeof state.message !== 'string' || !state.message ||
    !Number.isFinite(Date.parse(state.updatedAt)) ||
    (state.retryAt !== undefined && !Number.isFinite(Date.parse(state.retryAt)))
  ) {
    throw new Error('Invalid terminal queue state')
  }
}

function validateSdkRestartRecovery(recovery: SdkRestartRecovery): void {
  if (
    !recovery || typeof recovery !== 'object' || Array.isArray(recovery) ||
    !Number.isSafeInteger(recovery.generation) || recovery.generation < 0 ||
    !['pending', 'recovering', 'waiting-permission', 'interrupted', 'failed']
      .includes(recovery.state) ||
    !Number.isFinite(Date.parse(recovery.detectedAt)) ||
    !['idle', 'running', 'waiting', 'error'].includes(recovery.previousStatus) ||
    (recovery.providerRequestId !== undefined &&
      (typeof recovery.providerRequestId !== 'string' || !recovery.providerRequestId)) ||
    (recovery.message !== undefined && typeof recovery.message !== 'string')
  ) throw new Error('Invalid SDK restart recovery metadata')
}

function validateSdkAcceptedReply(reply: SdkAcceptedReply): void {
  if (
    !reply || typeof reply !== 'object' || Array.isArray(reply) ||
    !Number.isSafeInteger(reply.generation) || reply.generation < 0 ||
    typeof reply.requestId !== 'string' || !reply.requestId ||
    !['permission', 'user-input', 'elicitation'].includes(reply.kind) ||
    !Number.isFinite(Date.parse(reply.acceptedAt)) ||
    (reply.optionId !== undefined && typeof reply.optionId !== 'string') ||
    (reply.providerRequestId !== undefined &&
      (typeof reply.providerRequestId !== 'string' || !reply.providerRequestId)) ||
    (reply.input !== undefined &&
      (!reply.input || typeof reply.input !== 'object' ||
        typeof reply.input.answer !== 'string' ||
        typeof reply.input.wasFreeform !== 'boolean'))
  ) throw new Error('Invalid SDK accepted reply metadata')
}

function activityDuration(startedAt: string, completedAt: string): number | undefined {
  const start = Date.parse(startedAt)
  const end = Date.parse(completedAt)
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) {
    return undefined
  }
  return end - start
}

function activityResultPreview(value: string): string {
  const normalized = value.replace(/\s+/g, ' ').trim()
  return normalized.length > 320 ? `${normalized.slice(0, 319)}…` : normalized
}

const INTERRUPTION_MESSAGE_LIMIT = 200

function interruptionMessage(value: string | undefined): string | undefined {
  const normalized = value?.replace(/\s+/g, ' ').trim()
  if (!normalized) return undefined
  return normalized.length > INTERRUPTION_MESSAGE_LIMIT
    ? `${normalized.slice(0, INTERRUPTION_MESSAGE_LIMIT - 1)}…`
    : normalized
}

function isSameInterruption(left: SessionInterruption | undefined, right: SessionInterruption): boolean {
  return left?.detectedAt === right.detectedAt && left.cause === right.cause &&
    left.message === right.message
}

function logInterruption(sessionId: string, interruption: SessionInterruption): void {
  console.info(JSON.stringify({
    sessionLifecycle: 'interrupted',
    sessionId,
    cause: interruption.cause,
    at: interruption.detectedAt,
    ...(interruption.message ? { message: interruption.message } : {}),
  }))
}

// Every interruption is recorded through a commit, so comparing what each one
// installed logs each newly recorded interruption once, whichever path made it.
function logRecordedInterruptions(previous: StoredState, committed: StoredState): void {
  for (const [id, session] of Object.entries(committed.sessions)) {
    const before = previous.sessions[id]
    if (session === before || !session?.interruption) continue
    if (!isSameInterruption(before?.interruption, session.interruption)) {
      logInterruption(id, session.interruption)
    }
  }
}

function archivedMessage(message: ChatMessage): ChatMessage {
  const archived = {
    ...message,
    streaming: false,
  }
  if (
    archived.role === 'activity' &&
    archived.activityStatus === 'running'
  ) {
    archived.activityStatus = 'failed'
    archived.activityResult =
      'Stopped when the provider conversation was recovered.'
  }
  return archived
}

function markGeneratedPrompt(session: StoredSession, messages: ChatMessage[]): ChatMessage[] {
  const generated = session.generatedPrompt
  if (!generated) return messages
  const message = messages.find((candidate) => candidate.role === 'user' &&
    ('messageId' in generated ? candidate.id === generated.messageId : candidate.content === generated.content))
  if (!message) return messages
  // Bind the provider's identity once. Later identical user prompts, including
  // after transcript pruning, must not inherit the automatic brief's marker.
  session.generatedPrompt = { messageId: message.id }
  return messages.map((candidate) => candidate === message ? { ...candidate, appGenerated: true } : candidate)
}

function ownsRecoverySeedFailure(session: Readonly<StoredSession>): boolean {
  return Boolean(session.recoverySeed && session.failedPrompt &&
    session.failedPrompt.failedAt === session.recovery?.recoveredAt)
}

function clearRecoverySeedFailure(session: StoredSession): void {
  if (!ownsRecoverySeedFailure(session)) return
  const failedAt = session.failedPrompt!.failedAt
  session.failedPrompt = undefined
  if (session.recoveryResend?.failedAt === failedAt) {
    session.recoveryResend = undefined
  }
}

/**
 * A live tmux session the app types work or answers into, relaunches, or
 * clears is one the app now owns, so it joins boot recovery like one the app
 * created there. Work only queued to it is granted by the
 * discovery pass that next lists the owner (`syncBackends`), never by the
 * queue write: a snapshot taken before that write commits may no longer list
 * the owner.
 */
function grantTerminalRecovery(session: StoredSession): void {
  if (session.backend === 'terminal' && session.isOpen === true) {
    session.managedOpen = true
  }
}

function requiresExplicitTerminalReopen(session: StoredSession): boolean {
  return session.managedOpen !== true && Boolean(session.queuedPrompts?.length)
}

const terminalHandoffNoticePrefix = 'terminal-handoff:'

/**
 * A message's text quoted in a notice exactly as written: a fence longer than
 * any run of backticks inside it, so nothing in it renders as Markdown.
 */
function quotedText(text: string): string {
  const longest = Math.max(0, ...(text.match(/`+/g) || []).map((run) => run.length))
  const fence = '`'.repeat(Math.max(2, longest) + 1)
  return `${fence}text\n${text}\n${fence}`
}

function recordTerminalHandoff(session: StoredSession, handoff: TerminalHandoff): void {
  const previous = session.terminalHandoff
  if (previous && previous.id !== handoff.id) {
    session.messages.push({
      id: `${terminalHandoffNoticePrefix}${previous.id}`, role: 'notice',
      content: `The previous message was delivered, but its start had not been confirmed when another message was sent. Check the conversation before sending it again.\n\n${quotedText(previous.content)}`,
      createdAt: handoff.handedAt,
    })
    session.updatedAt = handoff.handedAt
  }
  session.terminalHandoff = handoff
}

const closedUndeliveredNoticePrefix = 'closed-undelivered:'
const terminalNativeQueueNoticePrefix = 'terminal-native-queue:'
const skippedMessageNoticePrefix = 'skipped-message:'
/** Notices the app wrote itself, kept when provider history replaces a transcript. */
const retainedNoticePrefixes = [
  terminalHandoffNoticePrefix, closedUndeliveredNoticePrefix, terminalNativeQueueNoticePrefix,
  skippedMessageNoticePrefix,
]

/**
 * What holds the queue until somebody acts (#1052): an error on the queue's
 * first message, or else a message that failed or may not have arrived. The
 * head's error is answered first: a failed message sent again goes in front of
 * the head, and an error is only ever kept for the head. Work still being
 * delivered or recovered, and a retained session, are not holds; a resend in
 * flight is known only to the running service, which hides it there.
 */
function queueHoldOf(session: Readonly<StoredSession>): QueueHold | undefined {
  const head = session.queuedPrompts?.[0]
  if (!head || session.interruption || session.archivedAt || session.closedAt || session.recoverySeed ||
      session.terminalQueueDispatch || session.sdkQueueAdmission || session.queuedDispatch) return undefined
  const count = session.queuedPrompts!.length
  if (headQueueError(session)) {
    return { reason: 'failed', count, acknowledges: queueErrorHoldToken(session.queueState!) }
  }
  const failed = session.failedPrompt
  // An accepted resend arrived; only its acknowledgement is pending.
  if (!failed || (session.recoveryResend?.failedAt === failed.failedAt && session.recoveryResend.accepted)) {
    return undefined
  }
  return { reason: failed.uncertain ? 'unconfirmed' : 'failed', count, acknowledges: failed.failedAt }
}

function headQueueError(session: Readonly<StoredSession>): boolean {
  return session.queueState?.state === 'error' && session.queueState.promptId === session.queuedPrompts?.[0]?.id
}

/** Names one error on a queue head, so a decision about it cannot apply to a later one. */
export function queueErrorHoldToken(state: Pick<QueueState, 'promptId' | 'updatedAt'>): string {
  return `${state.promptId}@${state.updatedAt}`
}

function settleErrorStatus(session: StoredSession): void {
  if (session.status !== 'error') return
  session.status = session.pendingPermission || session.pendingUserInput ? 'waiting' : 'idle'
  session.activity = permissionActivity(session.pendingPermission) || session.pendingUserInput?.question
}

/**
 * Every message the app accepted for a session and never saw delivered: its
 * queue, a send that failed or may have gone out, one handed to the terminal
 * whose turn was not seen to start, and those in Copilot's own queue. Each
 * record carries the id of the message it stands for, set where the record is
 * made, so a claim, a handoff and the failed send for one message count once
 * and two identical texts count twice. A record from an older release has no
 * id and counts on its own: counting one twice is safe, dropping one is not.
 */
function undeliveredPrompts(
  session: Readonly<StoredSession>,
  kept: ReadonlySet<string> = new Set(),
): { content: string; maybeSent: boolean }[] {
  const found = new Map<string, { content: string; maybeSent: boolean }>()
  const add = (key: string, content: string | undefined, maybeSent: boolean) => {
    if (!content?.trim()) return
    const previous = found.get(key)
    found.set(key, { content, maybeSent: (previous?.maybeSent ?? false) || maybeSent })
  }
  const claim = session.terminalQueueDispatch
  const queued = session.queuedDispatch
  const handoff = session.terminalHandoff
  const failed = session.failedPrompt
  if (claim) add(claim.prompt.id, claim.prompt.content, true)
  if (queued) add(queued.promptId, queued.content, true)
  if (handoff) add(handoff.messageId ?? handoff.id, handoff.content, true)
  for (const entry of session.terminalNativeQueue || []) add(entry.id, entry.content, true)
  // A recovery brief the app wrote is not a message anyone sent. Only one
  // failed send exists at a time, so an older one without an id has its own key.
  if (failed && !ownsRecoverySeedFailure(session)) {
    add(failed.messageId ?? 'failed-without-id', failed.content, Boolean(failed.uncertain))
  }
  for (const prompt of session.queuedPrompts || []) add(prompt.id, prompt.content, false)
  return [...found].filter(([key]) => !kept.has(key)).map(([, prompt]) => prompt)
}

function closedUndeliveredNotice(prompts: readonly { content: string; maybeSent: boolean }[]): string {
  const count = prompts.length === 1 ? 'a message' : `${prompts.length} messages`
  return [
    `The session was closed with ${count} that ${prompts.length === 1 ? 'was' : 'were'} not confirmed delivered. ` +
      'They are not sent again, even on Reopen. Check the conversation before sending one again.',
    ...prompts.map(({ content, maybeSent }) =>
      `${maybeSent ? 'May have reached the terminal' : 'Not sent'}:\n\n${quotedText(content)}`),
  ].join('\n\n')
}

/**
 * Records a session as closed without deleting it. It leaves the open list and
 * the recovery set, keeps its identity, transcript, and provider data, and
 * records what it was about. Unless `keepWork` is set, anything waiting to be
 * sent goes with the runtime, so reopening never sends anything by itself;
 * a notice in the conversation keeps each such message's text. With it, the
 * queue, a failed send, and a context brief wait for Reopen as they do on any
 * retained record. Returns how many messages it closed undelivered.
 */
function recordClosure(session: StoredSession, closedAt: string, keepWork = false): number {
  const undelivered = keepWork ? [] : undeliveredPrompts(session)
  if (undelivered.length) {
    session.messages.push({
      id: `${closedUndeliveredNoticePrefix}${closedAt}`,
      role: 'notice',
      content: closedUndeliveredNotice(undelivered),
      createdAt: closedAt,
    })
  }
  session.closedContext = closedSessionContext({
    title: session.title,
    cwd: session.cwd,
    messages: [...(session.archivedMessages || []), ...session.messages],
  })
  session.closedAt = closedAt
  session.isOpen = false
  session.managedOpen = false
  session.archivedAt = undefined
  session.interruption = undefined
  session.sdkRestartRecovery = undefined
  session.sdkAcceptedReply = undefined
  session.status = 'idle'
  session.activity = undefined
  session.pendingPermission = undefined
  session.pendingUserInput = undefined
  session.queueDispatchAt = undefined
  session.terminalHandoff = undefined
  session.terminalNativeQueue = undefined
  if (!keepWork) {
    session.queuedPrompts = []
    session.queuedCount = 0
    session.queueState = undefined
    session.queuedDispatch = undefined
    session.terminalQueueDispatch = undefined
    session.queuedPromptReservation = undefined
    session.sdkQueueAdmission = undefined
    session.recoverySeed = undefined
    session.recoveryResend = undefined
    session.failedPrompt = undefined
  }
  // Whatever was reading the transcript when it closed must not land
  // afterwards.
  session.transcriptEpoch = randomUUID()
  for (const message of session.messages) {
    message.streaming = false
    if (message.role === 'activity' && message.activityStatus === 'running') {
      message.activityStatus = 'failed'
    }
  }
  return undelivered.length
}

// A committed session is never changed in place: every change installs a new
// object for the session it changes. Each one's encoded form can therefore be
// reused by every later write it is still part of, so a write serializes and
// encodes only what changed rather than the whole state.
const serializedSessions = new WeakMap<object, Buffer>()

function encode(value: unknown): Buffer | undefined {
  const serialized = JSON.stringify(value) as string | undefined
  return serialized === undefined ? undefined : Buffer.from(serialized, 'utf8')
}

/** Canonical state JSON with SDK-only metadata in rollback-safe top-level maps. */
export function serializeState(state: StoredState): Buffer {
  return Buffer.concat(serializeStateChunks(state))
}

// Small pieces are joined into writes of up to `JOINED_WRITE_BYTES`; a larger
// one, such as a large session, is written as views of its cached bytes of up
// to `WRITE_LIMIT_BYTES`, never copied. Views much smaller than that make a
// large store measurably slower to write, for no benefit.
const JOINED_WRITE_BYTES = 64 * 1024
const WRITE_LIMIT_BYTES = 1024 * 1024

/**
 * The same bytes as `serializeState`, in pieces of at most `WRITE_LIMIT_BYTES`
 * to write one after another, each whole UTF-8, so a large state is never
 * copied into one buffer just to be written.
 */
export function serializeStateChunks(state: StoredState): Buffer[] {
  const chunks: Buffer[] = [Buffer.from('{')]
  let first = true
  for (const [key, value] of Object.entries(state)) {
    if (key === 'sdkRestartRecoveries' || key === 'sdkAcceptedReplies') continue
    const serialized = key === 'sessions' && value && typeof value === 'object' && !Array.isArray(value)
      ? serializeSessions(value as Record<string, StoredSession>)
      : encode(value)
    if (serialized === undefined) continue
    chunks.push(Buffer.from(`${first ? '' : ','}${JSON.stringify(key)}:`, 'utf8'))
    chunks.push(...(Array.isArray(serialized) ? serialized : [serialized]))
    first = false
  }
  const privateMaps = {
    sdkRestartRecoveries: Object.fromEntries(
      Object.entries(state.sessions).flatMap(([id, session]) =>
        session?.sdkRestartRecovery ? [[id, session.sdkRestartRecovery]] : []),
    ),
    sdkAcceptedReplies: Object.fromEntries(
      Object.entries(state.sessions).flatMap(([id, session]) =>
        session?.sdkAcceptedReply ? [[id, session.sdkAcceptedReply]] : []),
    ),
  }
  for (const [key, value] of Object.entries(privateMaps)) {
    if (!Object.keys(value).length) continue
    chunks.push(
      Buffer.from(`${first ? '' : ','}${JSON.stringify(key)}:`, 'utf8'),
      encode(value)!,
    )
    first = false
  }
  chunks.push(Buffer.from('}'))
  const writes: Buffer[] = []
  let small: Buffer[] = []
  let smallBytes = 0
  const flush = () => {
    if (small.length) writes.push(small.length === 1 ? small[0] : Buffer.concat(small, smallBytes))
    small = []
    smallBytes = 0
  }
  for (const chunk of chunks) {
    if (chunk.length >= JOINED_WRITE_BYTES) {
      flush()
      let start = 0
      while (chunk.length - start > WRITE_LIMIT_BYTES) {
        let end = start + WRITE_LIMIT_BYTES
        // Back off continuation bytes so no character is split.
        while ((chunk[end] & 0xc0) === 0x80) end -= 1
        writes.push(chunk.subarray(start, end))
        start = end
      }
      writes.push(chunk.subarray(start))
      continue
    }
    if (smallBytes + chunk.length > JOINED_WRITE_BYTES) flush()
    small.push(chunk)
    smallBytes += chunk.length
  }
  flush()
  return writes
}

function serializeSessions(sessions: Record<string, StoredSession>): Buffer[] {
  const chunks: Buffer[] = [Buffer.from('{')]
  let first = true
  for (const [id, session] of Object.entries(sessions)) {
    const cacheable = session !== null && typeof session === 'object'
    let serialized = cacheable ? serializedSessions.get(session) : undefined
    if (serialized === undefined) {
      if (cacheable) {
        const {
          sdkRestartRecovery: _sdkRestartRecovery,
          sdkAcceptedReply: _sdkAcceptedReply,
          ...publiclySafeSession
        } = session
        // Native approvals are reconstructed from the provider journal and a fresh pane.
        if (isNativeTerminalApproval(publiclySafeSession.pendingPermission)) {
          if (publiclySafeSession.activity === publiclySafeSession.pendingPermission?.title) {
            publiclySafeSession.activity = permissionActivity(publiclySafeSession.pendingPermission)
          }
          delete publiclySafeSession.pendingPermission
        }
        serialized = encode(publiclySafeSession)
      } else {
        serialized = encode(session)
      }
      if (serialized === undefined) continue
      if (cacheable) serializedSessions.set(session, serialized)
    }
    chunks.push(Buffer.from(`${first ? '' : ','}${JSON.stringify(id)}:`, 'utf8'), serialized)
    first = false
  }
  chunks.push(Buffer.from('}'))
  return chunks
}

// Tests freeze every committed session, so a change made in place -- which
// would leave a stale serialized copy behind -- fails where it happens.
const freezeCommittedSessions = process.env.AGENTIC_REMOTE_STORE_FREEZE === '1'

function freezeDeep(value: unknown): void {
  if (value === null || typeof value !== 'object' || Object.isFrozen(value)) return
  Object.freeze(value)
  for (const entry of Object.values(value)) freezeDeep(entry)
}

function freezeCommitted(state: StoredState): void {
  if (!freezeCommittedSessions) return
  for (const session of Object.values(state.sessions)) freezeDeep(session)
}

function cloneSession(session: StoredSession): SessionDetail {
  const {
    archivedMessages,
    managedOpen: _managedOpen,
    backend,
    customTitle: _customTitle,
    forkCopiedThrough: _forkCopiedThrough,
    queueDispatchAt: _queueDispatchAt,
    terminalHandoff,
    terminalNativeQueue,
    unconfirmedDeliveries: _unconfirmedDeliveries,
    undeliveredMessages: _undeliveredMessages,
    terminalNativeQueued: _terminalNativeQueued,
    terminalPlanDeliveries: _terminalPlanDeliveries,
    terminalQueueDispatch,
    queuedPromptReservation: _queuedPromptReservation,
    sdkQueueAdmission,
    recoveryResend: _recoveryResend,
    recoverySeed,
    generatedPrompt: _generatedPrompt,
    sdkRestartRecovery,
    sdkAcceptedReply: _sdkAcceptedReply,
    restartRecovery: _restartRecovery,
    uploadOwnerIds: _uploadOwnerIds,
    transcriptEpoch: _transcriptEpoch,
    lastClaimedRecovery: _lastClaimedRecovery,
    contextCwd: _contextCwd,
    workspaceTitle: _workspaceTitle,
    executionMode: _executionMode,
    queueHold: _queueHold,
    ...detail
  } = structuredClone(session)
  if (terminalQueueDispatch && terminalQueueDispatch.startedAt === detail.failedPrompt?.failedAt) {
    detail.failedPrompt = undefined
  }
  if (sdkQueueAdmission && sdkQueueAdmission.startedAt === detail.failedPrompt?.failedAt) {
    detail.failedPrompt = undefined
  }
  if (ownsRecoverySeedFailure(session)) detail.failedPrompt = undefined
  const undelivered = undeliveredPrompts(session)
  const hold = queueHoldOf(session)
  const restartRecovery = sdkRestartRecovery
    ? {
        state: sdkRestartRecovery.state === 'pending'
          ? 'interrupted' as const
          : sdkRestartRecovery.state,
        detectedAt: sdkRestartRecovery.detectedAt,
        ...(sdkRestartRecovery.message ? { message: sdkRestartRecovery.message } : {}),
      }
    : undefined
  if (detail.interruption) {
    detail.status = 'error'
    detail.activity = restartRecovery?.message ||
      (restartRecovery?.state === 'recovering'
        ? 'Recovering the saved provider conversation.'
        : 'Session process stopped. History and queued work are retained. Reopen to continue.')
  }
  if (restartRecovery?.state === 'waiting-permission' && detail.pendingPermission) {
    detail.status = 'waiting'
    detail.activity = permissionActivity(detail.pendingPermission)
  }
  if (recoverySeed?.state === 'failed') {
    detail.status = 'error'
    detail.activity = recoverySeed.error ||
      'Recovery brief delivery failed. The preserved queue is blocked.'
  } else if (recoverySeed?.state === 'pending') {
    detail.activity = 'Waiting to rebuild provider context. Preserved queued work is blocked.'
  } else if (recoverySeed?.state === 'dispatching' && detail.status === 'idle') {
    detail.activity = 'Rebuilding provider context. Preserved queued work is blocked.'
  }
  return {
    ...detail,
    messages: [...(archivedMessages || []), ...detail.messages],
    executionMode: backend === 'terminal' ? 'tmux' : 'sdk',
    ...(terminalQueueDispatch ? { terminalQueueDispatchPending: true } : {}),
    ...(terminalHandoff || terminalQueueDispatch || terminalNativeQueue?.length
      ? {
          unconfirmedDeliveries: (terminalHandoff ? 1 : 0) + (terminalQueueDispatch ? 1 : 0) +
            (terminalNativeQueue?.length ?? 0),
        }
      : {}),
    ...(terminalNativeQueue?.length ? { terminalNativeQueued: terminalNativeQueue.length } : {}),
    undeliveredMessages: undelivered.length,
    ...(hold ? { queueHold: hold } : {}),
    ...(recoverySeed ? { recoverySeedState: recoverySeed.state } : {}),
    ...(restartRecovery ? { restartRecovery } : {}),
  }
}

/** A stored session's whole transcript, recovered history first, by absolute index. */
function storedTranscript(session: Readonly<StoredSession>): TranscriptReader {
  const archived = session.archivedMessages ?? []
  return {
    length: archived.length + session.messages.length,
    at: (index) => index < archived.length ? archived[index] : session.messages[index - archived.length],
  }
}

/** `cloneSession` of only the latest messages: nothing before them is copied. */
function cloneSessionWindow(session: StoredSession, size: number): SessionDetail {
  const window = windowTranscript(storedTranscript(session), size)
  return {
    ...cloneSession({ ...session, archivedMessages: undefined, messages: window.messages }),
    messagesStart: window.messagesStart,
    messagesTotal: window.messagesTotal,
    carriedMessages: structuredClone(window.carriedMessages),
  }
}

export class SessionStore {
  private readonly directory: string
  private readonly statePath: string
  private state: StoredState = { version: 1, sessions: {}, deliveryOwners: {} }
  private checkpoint = this.state
  private writeQueue: Promise<void> = Promise.resolve()
  private closed = false
  private closing?: Promise<void>
  private readonly fileWrites = new Set<Promise<unknown>>()
  private pendingPersist?: Promise<void>
  private pendingChanges: PendingChange[] = []
  private writingState?: StoredState
  private liveMutableSessions = new WeakSet<StoredSession>()
  private readonly streamTargets = new WeakMap<ChatMessage[], Map<string, ChatMessage>>()
  private readonly retirementCache = new WeakMap<string[], ReadonlySet<string>>()
  private lastTerminalQueueDispatchAt = 0
  private lastSdkAdmissionAt = 0
  private readonly observationOwners = new Map<string, symbol>()

  constructor(
    directory = resolveDataDirectory(),
    private readonly now: () => number = Date.now,
  ) {
    this.directory = directory
    this.statePath = path.join(directory, 'state.json')
  }

  async initialize(): Promise<void> {
    if (this.closed) throw new Error('Session store is closed')
    this.observationOwners.clear()
    await mkdir(this.directory, { recursive: true, mode: 0o700 })
    let loaded: StoredState
    try {
      const raw = await readFile(this.statePath, 'utf8')
      const parsed = JSON.parse(raw) as StoredState
      if (
        parsed === null ||
        typeof parsed !== 'object' ||
        Array.isArray(parsed) ||
        parsed.version !== 1 ||
        parsed.sessions === null ||
        typeof parsed.sessions !== 'object' ||
        Array.isArray(parsed.sessions) ||
        (parsed.sdkRestartRecoveries !== undefined &&
          (!parsed.sdkRestartRecoveries ||
            typeof parsed.sdkRestartRecoveries !== 'object' ||
            Array.isArray(parsed.sdkRestartRecoveries))) ||
        (parsed.sdkAcceptedReplies !== undefined &&
          (!parsed.sdkAcceptedReplies ||
            typeof parsed.sdkAcceptedReplies !== 'object' ||
            Array.isArray(parsed.sdkAcceptedReplies))) ||
        (parsed.retiredSessionIds !== undefined && !isSessionIdList(parsed.retiredSessionIds))
      ) {
        throw new Error('Unsupported Agentic Remote state format')
      }
      loaded = parsed
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code
      if (code !== 'ENOENT') {
        throw error
      }
      await this.persist()
      loaded = structuredClone(this.state)
    }

    const recoveries = loaded.sdkRestartRecoveries || {}
    const launchIdentityAdopted = adoptRolledBackLaunchIdentity(loaded)
    if (loaded.launches !== undefined) {
      if (!loaded.launches || typeof loaded.launches !== 'object' || Array.isArray(loaded.launches)) {
        throw new Error('Invalid launch identity metadata')
      }
      for (const [launchId, owner] of Object.entries(loaded.launches)) {
        if (!launchIdentitySchema.safeParse(launchId).success || !owner ||
            typeof owner.sessionId !== 'string' || !owner.sessionId ||
            (owner.receipts !== undefined && (!Array.isArray(owner.receipts) ||
              owner.receipts.some((receipt) => !promptAcceptanceReceiptSchema.safeParse(receipt).success ||
                receipt.sessionId !== owner.sessionId))) ||
            (owner.termination !== undefined && (!terminationAcknowledgementSchema.safeParse(owner.termination).success ||
              owner.termination.sessionId !== owner.sessionId || owner.termination.outcome !== 'stopped'))) {
          throw new Error('Invalid launch identity metadata')
        }
      }
    }
    if (loaded.deliveryOwners !== undefined && (
      !loaded.deliveryOwners || typeof loaded.deliveryOwners !== 'object' || Array.isArray(loaded.deliveryOwners) ||
      Object.entries(loaded.deliveryOwners).some(([deliveryId, owner]) =>
        !launchIdentitySchema.safeParse(deliveryId).success || typeof owner !== 'string' || !owner)
    )) throw new Error('Invalid delivery ownership metadata')
    if (loaded.deliveryIdentityHistoryIncomplete !== undefined && typeof loaded.deliveryIdentityHistoryIncomplete !== 'boolean') {
      throw new Error('Invalid delivery ownership history')
    }
    const legacyDeliveryHistory = loaded.deliveryOwners === undefined && (loaded.launches !== undefined ||
      Object.values(loaded.sessions).some((session) => session.promptReceipts !== undefined))
    let deliveryOwnersChanged = false
    // Pre-identity stores have no delivery history, regardless of session retirement.
    // Only builds that persisted launch/receipt data could have discarded delivery IDs.
    // Preserve known retries, but never guess that a new token was unused.
    if (legacyDeliveryHistory && (loaded.retiredSessionIds?.length ||
        Object.values(loaded.sessions).some((session) => session.replacedSessionIds?.length) ||
        Object.values(loaded.launches || {}).some((owner) => !Object.hasOwn(loaded.sessions, owner.sessionId)))) {
      loaded.deliveryIdentityHistoryIncomplete = true
    }
    loaded.deliveryOwners ??= {}
    for (const owner of Object.values(loaded.launches || {})) {
      deliveryOwnersChanged = rememberDeliveryOwners(loaded, owner.sessionId, owner.receipts) || deliveryOwnersChanged
    }
    const replies = loaded.sdkAcceptedReplies || {}
    for (const recovery of Object.values(recoveries)) validateSdkRestartRecovery(recovery)
    for (const reply of Object.values(replies)) validateSdkAcceptedReply(reply)
    const legacyRetirements: string[] = []
    const interrupted: string[] = []
    const suspensionsRetired: string[] = []
    let staleSdkInteractionMarked = launchIdentityAdopted || deliveryOwnersChanged || Object.keys(recoveries).some((id) => !Object.hasOwn(loaded.sessions, id)) ||
      Object.keys(replies).some((id) => !Object.hasOwn(loaded.sessions, id))
    for (const [id, session] of Object.entries(loaded.sessions)) {
      if (session.launchId !== undefined && (!launchIdentitySchema.safeParse(session.launchId).success ||
          loaded.launches?.[session.launchId]?.sessionId !== id)) throw new Error('Invalid session launch identity')
      if (session.launchStopping !== undefined && typeof session.launchStopping !== 'boolean') {
        throw new Error('Invalid launch stopping metadata')
      }
      if (session.launchTermination !== undefined && (!terminationAcknowledgementSchema.safeParse(session.launchTermination).success ||
          session.launchTermination.sessionId !== id || session.launchTermination.outcome !== 'stopped' || !session.launchStopping)) {
        throw new Error('Invalid launch termination metadata')
      }
      if (session.promptReceipts !== undefined && (!Array.isArray(session.promptReceipts) ||
          session.promptReceipts.some((receipt) => !promptAcceptanceReceiptSchema.safeParse(receipt).success ||
            receipt.sessionId !== id) ||
          new Set(session.promptReceipts.map((receipt) => receipt.deliveryId)).size !== session.promptReceipts.length)) {
        throw new Error('Invalid prompt acceptance receipts')
      }
      staleSdkInteractionMarked = rememberDeliveryOwners(loaded, id, session.promptReceipts) || staleSdkInteractionMarked
      if (session.retention !== undefined && !sessionRetentionSchema.safeParse(session.retention).success) {
        throw new Error('Invalid session retention metadata')
      }
      if (session.retentionLastUsedAt !== undefined && !Number.isFinite(Date.parse(session.retentionLastUsedAt))) {
        throw new Error('Invalid session retention activity timestamp')
      }
      if (session.closedAt !== undefined || session.closedContext !== undefined) {
        // An older release that reopened a closed record keeps fields it does
        // not know; its reopen is what stands.
        if (session.managedOpen === true || session.closedAt === undefined) {
          session.closedAt = undefined
          session.closedContext = undefined
          staleSdkInteractionMarked = true
        } else {
          // Unreadable closure metadata is replaced rather than refused, so
          // the record stays closed and still expires.
          if (typeof session.closedAt !== 'string' || !Number.isFinite(Date.parse(session.closedAt))) {
            session.closedAt = new Date(this.now()).toISOString()
            staleSdkInteractionMarked = true
          }
          if (session.closedContext !== undefined && !isClosedSessionContext(session.closedContext)) {
            session.closedContext = undefined
            staleSdkInteractionMarked = true
          }
        }
      }
      if (session.interruption !== undefined && (
        !session.interruption || typeof session.interruption !== 'object' ||
        !Number.isFinite(Date.parse(session.interruption.detectedAt)) ||
        !['idle', 'running', 'waiting', 'error'].includes(session.interruption.previousStatus) ||
        // An unknown cause is kept: a newer release may have recorded it.
        (session.interruption.cause !== undefined &&
          (typeof session.interruption.cause !== 'string' || !session.interruption.cause)) ||
        (session.interruption.message !== undefined && typeof session.interruption.message !== 'string')
      )) throw new Error('Invalid session interruption metadata')
      if (session.sdkRestartRecovery !== undefined) {
        validateSdkRestartRecovery(session.sdkRestartRecovery)
        staleSdkInteractionMarked = true
      }
      if (session.sdkAcceptedReply !== undefined) {
        validateSdkAcceptedReply(session.sdkAcceptedReply)
        staleSdkInteractionMarked = true
      }
      if (Object.hasOwn(recoveries, id)) session.sdkRestartRecovery = recoveries[id]
      if (Object.hasOwn(replies, id)) session.sdkAcceptedReply = replies[id]
      if (session.replacedSessionIds !== undefined) {
        if (!isSessionIdList(session.replacedSessionIds)) {
          throw new Error('Invalid session retirement metadata')
        }
        for (const id of session.replacedSessionIds) legacyRetirements.push(id)
      }
      session.revision ??= 0
      if (session.transcriptEpoch !== undefined &&
          (typeof session.transcriptEpoch !== 'string' || !session.transcriptEpoch)) {
        throw new Error('Invalid transcript admission metadata')
      }
      if (session.lastClaimedRecovery !== undefined &&
          (typeof session.lastClaimedRecovery !== 'string' || !session.lastClaimedRecovery)) {
        throw new Error('Invalid recovery claim metadata')
      }
      if (session.queueState !== undefined) validateQueueState(session.queueState)
      // Sessions are no longer suspended. One an older release suspended is
      // closed as Close records it, keeping the work still waiting for it, so
      // it can be reopened like any other. A closed or archived one stays as
      // it is: closing an archived one would start a deletion it never had.
      // The flag itself is dropped everywhere.
      const legacy = session as StoredSession & { suspended?: unknown }
      if (legacy.suspended !== undefined) {
        if (legacy.suspended === true && !session.closedAt && !session.archivedAt) {
          recordClosure(session, new Date(this.now()).toISOString(), true)
          session.revision = (session.revision ?? 0) + 1
          suspensionsRetired.push(id)
        }
        delete legacy.suspended
        staleSdkInteractionMarked = true
      }
      session.provider ??= 'copilot'
      session.isOpen = !session.closedAt && (session.managedOpen === true || (session.isOpen === true && Boolean(
        session.retention?.pinned || session.queuedPrompts?.length || session.pendingPermission ||
        session.pendingUserInput || session.failedPrompt || session.recoverySeed ||
        session.queuedDispatch || session.terminalQueueDispatch || session.sdkQueueAdmission,
      )))
      if (!session.interruption && (
        (session.managedOpen &&
          (session.status === 'running' || session.status === 'waiting' || session.status === 'error')) ||
        (session.backend === 'sdk' && session.provider === 'copilot' &&
          session.isOpen && Boolean(session.sdkAcceptedReply))
      )) {
        session.interruption = {
          detectedAt: new Date(this.now()).toISOString(), previousStatus: session.status, cause: 'restart',
        }
        interrupted.push(id)
        staleSdkInteractionMarked = true
      }
      if (session.backend === 'sdk' && session.interruption) {
        if (!session.sdkRestartRecovery) {
          session.sdkRestartRecovery = {
            generation: 0,
            state: 'pending',
            detectedAt: session.interruption.detectedAt,
            previousStatus: session.interruption.previousStatus,
          }
          staleSdkInteractionMarked = true
        } else if (session.sdkRestartRecovery.state === 'recovering') {
          session.sdkRestartRecovery.state = 'pending'
          session.sdkRestartRecovery.providerRequestId = undefined
          session.sdkRestartRecovery.message =
            'SDK recovery was interrupted and will be reclaimed.'
          staleSdkInteractionMarked = true
        }
      } else if (session.sdkRestartRecovery) {
        session.sdkRestartRecovery = undefined
        session.sdkAcceptedReply = undefined
        staleSdkInteractionMarked = true
      }
      session.queuedPrompts ??= []
      session.queuedCount = session.queuedPrompts.length
      if (session.queueState &&
          session.queuedPrompts[0]?.id !== session.queueState.promptId) {
        session.queueState = undefined
        staleSdkInteractionMarked = true
      }
      session.queuedPromptReservation = undefined
      const staleSdkInteraction =
        session.backend === 'sdk' &&
        Boolean(session.pendingPermission || session.pendingUserInput)
      if (staleSdkInteraction) {
        if (session.pendingPermission) session.pendingPermission.stale = true
        if (session.pendingUserInput) session.pendingUserInput.stale = true
        session.status = 'error'
        session.activity = 'Provider interaction expired. Recover the conversation to continue.'
        staleSdkInteractionMarked = true
      } else if (session.backend !== 'terminal') {
        session.pendingUserInput = undefined
      } else if (session.pendingUserInput?.planApproval) {
        // The terminal must advertise a freshly verified pane after restart.
        session.pendingUserInput = undefined
        staleSdkInteractionMarked = true
      }
      const resend = session.recoveryResend
      if (resend !== undefined && (
        !resend || typeof resend !== 'object' || Array.isArray(resend) ||
        typeof resend.failedAt !== 'string' || !resend.failedAt ||
        typeof resend.content !== 'string' || !resend.content.trim() ||
        typeof resend.accepted !== 'boolean'
      )) throw new Error('Invalid recovery resend metadata')
      const seed = session.recoverySeed
      if (seed !== undefined && (
        !seed || typeof seed !== 'object' || Array.isArray(seed) ||
        typeof seed.prompt !== 'string' || !seed.prompt.trim() ||
        !['pending', 'dispatching', 'failed'].includes(seed.state) ||
        (seed.startedAt !== undefined &&
          (typeof seed.startedAt !== 'string' || !Number.isFinite(Date.parse(seed.startedAt)))) ||
        (seed.error !== undefined && typeof seed.error !== 'string')
      )) throw new Error('Invalid recovery seed metadata')
      if (session.uploadOwnerIds !== undefined && !isSessionIdList(session.uploadOwnerIds)) {
        throw new Error('Invalid upload ownership metadata')
      }
      if (seed?.state === 'dispatching') {
        seed.state = 'failed'
        seed.error = 'Recovery brief delivery was interrupted after dispatch began; delivery is uncertain and was not retried.'
        session.status = 'error'
        session.activity = seed.error
        staleSdkInteractionMarked = true
      } else if (seed?.state === 'failed') {
        session.status = 'error'
        session.activity = seed.error || 'Recovery brief delivery failed. The preserved queue is blocked.'
      }
      const admission = session.sdkQueueAdmission
      if (admission !== undefined) {
        if (
          !admission || typeof admission !== 'object' || Array.isArray(admission) ||
          typeof admission.assistantId !== 'string' || !admission.assistantId ||
          typeof admission.userId !== 'string' || !admission.userId ||
          typeof admission.startedAt !== 'string' || !Number.isFinite(Date.parse(admission.startedAt)) ||
          !admission.prompt || typeof admission.prompt !== 'object' || Array.isArray(admission.prompt) ||
          typeof admission.prompt.id !== 'string' || !admission.prompt.id ||
          typeof admission.prompt.content !== 'string' || !admission.prompt.content ||
          typeof admission.prompt.createdAt !== 'string' ||
          !Number.isFinite(Date.parse(admission.prompt.createdAt)) ||
          (admission.prompt.command !== undefined && typeof admission.prompt.command !== 'boolean')
        ) throw new Error('Invalid SDK queue admission metadata')
        if (session.failedPrompt?.failedAt === admission.startedAt) {
          session.failedPrompt.uncertain = true
        }
        session.sdkQueueAdmission = undefined
      }
      const dispatch = session.terminalQueueDispatch
      if (dispatch !== undefined) {
        if (
          !dispatch || typeof dispatch !== 'object' || Array.isArray(dispatch) ||
          typeof dispatch.id !== 'string' || !dispatch.id ||
          typeof dispatch.startedAt !== 'string' || !Number.isFinite(Date.parse(dispatch.startedAt))
        ) throw new Error('Invalid terminal queue dispatch metadata')
        if (session.failedPrompt?.failedAt === dispatch.startedAt) {
          session.failedPrompt.uncertain = true
        }
        if (session.queueDispatchAt === dispatch.startedAt) session.queueDispatchAt = undefined
        session.terminalQueueDispatch = undefined
        session.queuedPromptReservation = undefined
      }
      if (session.queueDispatchAt) {
        session.status = 'running'
        session.activity = 'Sent queued prompt'
      } else if (!staleSdkInteraction && !session.recoverySeed && session.status !== 'idle') {
        session.status = 'idle'
        session.activity = undefined
        if (session.backend !== 'terminal') {
          session.pendingPermission = undefined
          session.pendingUserInput = undefined
        }
      }
      for (const message of session.messages) {
        message.streaming = false
        if (
          message.role === 'activity' &&
          message.activityStatus === 'running'
        ) {
          message.activityStatus = 'failed'
        }
      }
    }
    delete loaded.sdkRestartRecoveries
    delete loaded.sdkAcceptedReplies
    this.retire(loaded, legacyRetirements)
    if (staleSdkInteractionMarked) {
      const temporaryPath = `${this.statePath}.tmp`
      await writeFile(temporaryPath, serializeState(loaded), { mode: 0o600 })
      await rename(temporaryPath, this.statePath)
    }
    freezeCommitted(loaded)
    this.state = loaded
    this.checkpoint = loaded
    this.liveMutableSessions = new WeakSet()
    for (const id of suspensionsRetired) {
      console.info(JSON.stringify({
        sessionLifecycle: 'closed', cause: 'suspend-retired', sessionId: id, at: loaded.sessions[id]?.closedAt,
      }))
    }
    for (const id of interrupted) {
      const interruption = loaded.sessions[id]?.interruption
      if (interruption) logInterruption(id, interruption)
    }
  }

  list(): SessionDetail[] {
    return Object.values(this.state.sessions)
      .filter((session) => !this.isRetiredSession(session.id))
      .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))
      .map(cloneSession)
  }

  /**
   * Each listed session's identity and open state, in `list()` order, without
   * copying its history, for work that runs on every discovery cycle.
   */
  discoveryIndex(): { id: string; isOpen: boolean; revision: number; interruptedAt?: string; archivedAt?: string }[] {
    return Object.values(this.state.sessions)
      .filter((session) => !this.isRetiredSession(session.id))
      .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))
      .map((session) => ({
        id: session.id, isOpen: session.isOpen === true, revision: session.revision ?? 0,
        interruptedAt: session.interruption?.detectedAt, archivedAt: session.archivedAt,
      }))
  }

  /** A listed session's title, without copying its history. */
  title(id: string): string | undefined {
    if (!Object.hasOwn(this.state.sessions, id) || this.isRetiredSession(id)) {
      return undefined
    }
    return this.state.sessions[id]?.title
  }

  /**
   * A copy of a session. With `window`, only its latest messages are copied,
   * and the copy says where they sit in the whole transcript.
   */
  get(id: string, options: SessionReadOptions = {}): SessionDetail | undefined {
    if (!Object.hasOwn(this.state.sessions, id) || this.isRetiredSession(id)) {
      return undefined
    }
    const session = this.state.sessions[id]
    if (!session) return undefined
    return options.window === undefined ? cloneSession(session) : cloneSessionWindow(session, options.window)
  }

  /**
   * The messages before a browser's first one, copying only those. A boundary
   * that is no longer where the browser holds it is refused (409); a session
   * that is not here reads as undefined.
   */
  readMessages(id: string, query: TranscriptPageQuery): TranscriptPage | undefined {
    return this.inspect(id, (session) => {
      const page = pageTranscript(storedTranscript(session), query)
      if (!page) throw transcriptMoved()
      return { ...page, messages: structuredClone(page.messages) }
    })
  }

  /** Whether `get` would find the session, without copying its history. */
  has(id: string): boolean {
    return this.inspect(id, () => true) ?? false
  }

  /**
   * Reads a session without copying it, which `get` does with its whole
   * history. `read` must neither keep nor change what it is given.
   */
  inspect<T>(id: string, read: (session: Readonly<StoredSession>) => T): T | undefined {
    if (!Object.hasOwn(this.state.sessions, id) || this.isRetiredSession(id)) {
      return undefined
    }
    const session = this.state.sessions[id]
    return session ? read(session) : undefined
  }

  isRetiredSession(id: string): boolean {
    return this.retiredIds(this.state).has(id)
  }

  /** A removed identity cannot reopen. A replacement can still own its metadata. */
  wasSessionRemoved(id: string): boolean {
    return this.isRetiredSession(id) && !Object.hasOwn(this.state.sessions, id) &&
      !Object.values(this.state.sessions).some((session) => session.replacedSessionIds?.includes(id))
  }

  /** Closed through the app: kept to reopen, with nothing running for it. */
  isClosed(id: string): boolean {
    return Boolean(this.state.sessions[id]?.closedAt) && !this.isRetiredSession(id)
  }

  private retiredIds(state: StoredState): ReadonlySet<string> {
    if (!state.retiredSessionIds) return emptyRetirements
    let retired = this.retirementCache.get(state.retiredSessionIds)
    if (!retired) {
      retired = new Set(state.retiredSessionIds)
      this.retirementCache.set(state.retiredSessionIds, retired)
    }
    return retired
  }

  private retire(state: StoredState, ids: readonly string[]): void {
    if (!ids.length) return
    const retired = new Set(this.retiredIds(state))
    for (const id of ids) retired.add(id)
    const recorded = [...retired]
    state.retiredSessionIds = recorded
    // The array belongs to this snapshot, so rejected writes never publish it.
    this.retirementCache.set(recorded, retired)
  }

  /** An in-memory lifetime, independent of streaming revisions and persistence. */
  captureOwnership(id: string): () => boolean {
    if (this.closed || !Object.hasOwn(this.state.sessions, id) || this.isRetiredSession(id)) {
      return () => false
    }
    const owner = this.observationOwners.get(id) ?? Symbol()
    this.observationOwners.set(id, owner)
    return () => !this.closed && this.observationOwners.get(id) === owner &&
      Object.hasOwn(this.state.sessions, id) && !this.isRetiredSession(id)
  }

  /** Queue a read behind admitted mutations before making a provider-side decision. */
  async readAfterWrites(sessionId: string, options: SessionReadOptions = {}): Promise<SessionDetail> {
    return this.change((state) => {
      if (!state.sessions[sessionId] || this.retiredIds(state).has(sessionId)) {
        throw new Error(`Session ${sessionId} does not exist`)
      }
      return () => this.requireSession(sessionId, options)
    })
  }

  /** Inspect committed state synchronously before the next write batch can start. */
  async inspectAfterWrites<T>(sessionId: string, inspect: (session: Readonly<SessionDetail>) => T): Promise<T> {
    return this.change(() => () => {
      const session = this.state.sessions[sessionId]
      if (!session || this.isRetiredSession(sessionId)) throw new Error(`Session ${sessionId} does not exist`)
      return inspect(session)
    })
  }

  backend(id: string): StoredSession['backend'] | undefined {
    return this.isRetiredSession(id) ? undefined : this.state.sessions[id]?.backend
  }

  forkHistory(id: string): { copiedThrough?: string; forkedAt: string } | undefined {
    const session = this.state.sessions[id]
    return session?.forkedFrom ? { copiedThrough: session.forkCopiedThrough, forkedAt: session.forkedFrom.forkedAt } : undefined
  }

  async create(
    session: SessionDetail,
    options: {
      managedOpen?: boolean
      backend?: 'sdk' | 'terminal'
      customTitle?: boolean
      forkCopiedThrough?: string
    } = {},
  ): Promise<SessionDetail> {
    const incoming = cloneSession(session)
    const retired = incoming.replacedSessionIds === undefined ? [] : incoming.replacedSessionIds
    if (!isSessionIdList(retired) || retired.includes(incoming.id)) {
      throw new Error('Invalid session retirement metadata')
    }
    return this.change((state) => {
      rememberDeliveryOwners(state, incoming.id, incoming.promptReceipts)
      if (incoming.launchId !== undefined) {
        launchIdentitySchema.parse(incoming.launchId)
        const owner = Object.hasOwn(state.launches || {}, incoming.launchId) ? state.launches![incoming.launchId] : undefined
        if (owner && owner.sessionId !== incoming.id) {
          throw Object.assign(new Error('Launch identity is already owned by another session'), { statusCode: 409 })
        }
        state.launches = { ...state.launches, [incoming.launchId]: { sessionId: incoming.id } }
      }
      if (this.retiredIds(state).has(incoming.id)) {
        throw new Error('Session identity has been retired')
      }
      state.sessions[incoming.id] = {
        ...incoming,
        provider: incoming.provider || 'copilot',
        revision: Math.max(
          incoming.revision ?? 1,
          (state.sessions[incoming.id]?.revision ?? 0) + 1,
        ),
        managedOpen: options.managedOpen,
        ...(options.customTitle ? { customTitle: true } : {}),
        ...(options.forkCopiedThrough ? { forkCopiedThrough: options.forkCopiedThrough } : {}),
        executionMode: undefined,
        backend: options.backend,
      }
      this.retire(state, retired)
      return () => {
        this.observationOwners.delete(incoming.id)
        return this.requireSession(incoming.id)
      }
    }, retired.length > 0)
  }

  async syncDiscovered(
    sessions: DiscoveredSession[],
    isCurrent?: () => boolean,
  ): Promise<void> {
    return this.change((state) => {
      if (isCurrent && !isCurrent()) return () => undefined
      const changedOwners: string[] = []
      for (const discovered of sessions) {
        if (this.retiredIds(state).has(discovered.id)) continue
        const previous = state.sessions[discovered.id]
        // A closed record keeps what it was when it closed.
        if (previous?.closedAt) continue
        if (previous) {
          const cwd = previous.contextCwd || previous.forkedFrom ? previous.cwd : discovered.cwd
          const title =
            previous.customTitle || previous.workspaceTitle || !discovered.title
              ? previous.title
              : discovered.title
          const updatedAt =
            discovered.updatedAt > previous.updatedAt
              ? discovered.updatedAt
              : previous.updatedAt
          const isOpen = previous.isOpen ?? false
          if (
            cwd === previous.cwd &&
            title === previous.title &&
            updatedAt === previous.updatedAt &&
            isOpen === previous.isOpen
          ) {
            continue
          }
          const existing = {
            ...previous,
            revision: (previous.revision ?? 0) + 1,
            cwd,
            title,
            updatedAt,
            isOpen,
          }
          if (cwd !== previous.cwd) changedOwners.push(discovered.id)
          state.sessions[discovered.id] = existing
          continue
        }
        state.sessions[discovered.id] = {
          ...discovered,
          provider: 'copilot',
          revision: 1,
          status: 'idle',
          isOpen: false,
          messages: [],
        }
      }
      return () => {
        for (const id of changedOwners) this.observationOwners.delete(id)
      }
    })
  }

  async replaceMessages(
    sessionId: string,
    messages: ChatMessage[],
    observation = this.observeTranscript(sessionId),
  ): Promise<SessionDetail | undefined> {
    return this.installTranscript(sessionId, observation, (session) => {
      const appNotices = session.messages.filter((message) =>
        message.role === 'notice' && retainedNoticePrefixes.some((prefix) => message.id.startsWith(prefix)) &&
        !messages.some((entry) => entry.id === message.id))
      session.messages = markGeneratedPrompt(session, appNotices.length
        ? [...messages, ...appNotices].sort((a, b) => a.createdAt.localeCompare(b.createdAt))
        : messages)
      return true
    })
  }

  async replaceTranscript(
    sessionId: string,
    messages: SessionProjection<ChatMessage[]>,
    status: SessionStatus,
    activity?: string,
    runtime?: SessionProjection<SessionRuntimeInfo | undefined>,
    cwd?: SessionProjection<string | undefined>,
    contextCwd = false,
    pendingUserInput?: SessionProjection<PendingUserInput | null | undefined>,
    observedQueueDispatchAt?: string,
    observation = this.observeTranscript(sessionId),
    foregroundTurnActive?: boolean,
  ): Promise<SessionDetail | undefined> {
    return this.installTranscript(sessionId, observation, (session) => {
      const nextMessages = typeof messages === 'function' ? messages(session) : messages
      const nextRuntime = typeof runtime === 'function' ? runtime(session) : runtime
      const nextCwd = typeof cwd === 'function' ? cwd(session) : cwd
      const nextUserInput = typeof pendingUserInput === 'function'
        ? pendingUserInput(session)
        : pendingUserInput
      session.messages = markGeneratedPrompt(session, nextMessages)
      if (nextUserInput !== undefined) {
        session.pendingUserInput = nextUserInput || undefined
      }
      const newerTerminalDispatch =
        session.queueDispatchAt &&
        session.queueDispatchAt !== observedQueueDispatchAt
      if (foregroundTurnActive !== undefined && !newerTerminalDispatch) {
        session.foregroundTurnActive = foregroundTurnActive
      }
      session.status = session.pendingPermission || session.pendingUserInput
        ? 'waiting'
        : newerTerminalDispatch
          ? 'running'
          : status
      session.activity = permissionActivity(session.pendingPermission) ||
        session.pendingUserInput?.question ||
        (newerTerminalDispatch ? session.activity : activity)
      if (nextRuntime) {
        // A copied transcript can still contain the parent's permission events.
        session.runtime = session.forkedFrom ? { ...nextRuntime, allowAllPermissions: false } : nextRuntime
      }
      if (nextCwd && (contextCwd || (!session.forkedFrom && !session.contextCwd))) {
        session.cwd = nextCwd
        session.contextCwd ||= contextCwd
      }
      session.updatedAt =
        nextMessages.at(-1)?.createdAt || session.updatedAt
      return true
    }, true)
  }

  observeTranscript(sessionId: string, isCurrent?: () => boolean): TranscriptObservation {
    const session = this.state.sessions[sessionId]
    if (!session || this.isRetiredSession(sessionId)) {
      throw new Error(`Session ${sessionId} does not exist`)
    }
    return { epoch: session.transcriptEpoch, isCurrent }
  }

  isCurrentTranscript(sessionId: string, observation: TranscriptObservation): boolean {
    const session = this.state.sessions[sessionId]
    return Boolean(session && !this.isRetiredSession(sessionId) &&
      session.transcriptEpoch === observation.epoch && (observation.isCurrent?.() ?? true))
  }

  async updateTranscriptIfCurrent(
    sessionId: string,
    observation: TranscriptObservation,
    mutation: (session: SessionDetail) => boolean,
  ): Promise<SessionDetail | undefined> {
    return this.installTranscript(sessionId, observation, mutation)
  }

  private installTranscript(
    sessionId: string,
    observation: TranscriptObservation,
    mutation: (session: StoredSession) => boolean,
    replacesMessages = false,
  ): Promise<SessionDetail | undefined> {
    return this.change((state) => {
      const existing = state.sessions[sessionId]
      if (!existing || this.retiredIds(state).has(sessionId) ||
          existing.transcriptEpoch !== observation.epoch || observation.isCurrent?.() === false) {
        return () => undefined
      }
      // A mutation that replaces the transcript only reads the old one, whose
      // committed rows are never changed in place, so it is not copied.
      const session = replacesMessages
        ? { ...structuredClone({ ...existing, messages: [] }), messages: existing.messages }
        : structuredClone(existing)
      if (!mutation(session)) return () => undefined
      session.revision = Math.max(existing.revision ?? 0, session.revision ?? 0) + 1
      state.sessions[sessionId] = session
      return () => this.requireSession(sessionId)
    })
  }

  private isProtectedRecord(session: StoredSession): boolean {
    return Boolean(session.retention?.pinned ||
      session.queuedPrompts?.length || session.pendingPermission || session.pendingUserInput ||
      session.failedPrompt || session.recoverySeed || session.queuedDispatch ||
      session.terminalQueueDispatch || session.sdkQueueAdmission || session.queuedPromptReservation ||
      session.terminalNativeQueue?.length)
  }

  private isArchivable(session: StoredSession): boolean {
    return !session.closedAt && !this.isProtectedRecord(session) && canArchiveSession(session, this.now())
  }

  /**
   * Sessions an archival pass would retire now, given the owners it saw. The
   * caller confirms each one's absence before the decision is committed.
   */
  archivalCandidates(presentIds: Iterable<string>): string[] {
    const present = new Set(presentIds)
    const retired = this.retiredIds(this.state)
    return Object.values(this.state.sessions)
      .filter((session) => !present.has(session.id) && !retired.has(session.id) && this.isArchivable(session))
      .map((session) => session.id)
  }

  /**
   * Archives one record whose owner was just confirmed absent. Eligibility and
   * `canArchive` are both evaluated when the write commits, never from a copy
   * read before the probe.
   */
  async archiveIfExpired(sessionId: string, canArchive: () => boolean): Promise<SessionDetail | undefined> {
    return this.change((state) => {
      const session = state.sessions[sessionId]
      if (!session || this.retiredIds(state).has(sessionId) || !this.isArchivable(session) || !canArchive()) {
        return () => undefined
      }
      const archivedAt = new Date(this.now()).toISOString()
      state.sessions[sessionId] = {
        ...session, revision: (session.revision ?? 0) + 1, isOpen: false, managedOpen: false, archivedAt,
      }
      return () => this.requireSession(sessionId)
    })
  }

  /**
   * `canArchive` is consulted when the write commits, after every earlier
   * write has landed, so an owner, admission or probe that appeared after the
   * caller took its snapshot still prevents archival.
   */
  async syncOpen(
    sessionIds: string[],
    isCurrent?: () => boolean,
    canArchive?: (sessionId: string) => boolean,
  ): Promise<void> {
    const active = new Set(sessionIds)
    return this.change((state) => {
      if (isCurrent && !isCurrent()) return () => undefined
      for (const session of Object.values(state.sessions)) {
        if (this.retiredIds(state).has(session.id)) continue
        // Closed on purpose: neither a live owner nor its age changes that.
        if (session.closedAt) continue
        const present = active.has(session.id)
        const protectedRecord = this.isProtectedRecord(session)
        const archive = !present && !protectedRecord && canArchiveSession(session, this.now()) &&
          (canArchive?.(session.id) ?? true)
        const isOpen = !archive && (
          present ||
          session.managedOpen === true ||
          (session.isOpen === true && protectedRecord))
        const retainQueuedTerminal =
          present && session.backend === 'terminal' && requiresExplicitTerminalReopen(session)
        const interruption = present && !session.sdkRestartRecovery && !retainQueuedTerminal
          ? undefined
          : isOpen && session.backend === 'terminal'
            ? session.interruption ?? {
              detectedAt: new Date(this.now()).toISOString(), previousStatus: session.status,
              cause: retainQueuedTerminal ? 'queue-held' : 'terminal-stopped',
            }
            : session.interruption
        const stalePermission = Boolean(interruption && session.pendingPermission && !session.pendingPermission.stale)
        const staleInput = Boolean(interruption && session.pendingUserInput && !session.pendingUserInput.stale)
        if (session.isOpen === isOpen && session.interruption === interruption && !stalePermission && !staleInput) continue
        state.sessions[session.id] = {
          ...session,
          revision: (session.revision ?? 0) + 1,
          isOpen,
          interruption,
          pendingPermission: stalePermission ? { ...session.pendingPermission!, stale: true } : session.pendingPermission,
          pendingUserInput: staleInput ? { ...session.pendingUserInput!, stale: true } : session.pendingUserInput,
          ...(archive ? { managedOpen: false, archivedAt: new Date(this.now()).toISOString() } : {}),
        }
      }
      return () => undefined
    })
  }

  /**
   * `liveAdmission` names live owners the app queued work to without owning
   * them yet; this pass grants them recovery because its snapshot lists them.
   * It is read when the write is applied, so an admission recorded while
   * discovery runs is still seen. Resolves to the sessions whose Reopen hold
   * such a grant lifted: their queue stopped at the hold, so the caller has to
   * wake it.
   */
  async syncBackends(
    terminalSessionIds: string[],
    sdkSessionIds: string[] | undefined,
    isCurrent?: () => boolean,
    liveAdmission?: (sessionId: string) => boolean,
  ): Promise<string[]> {
    const activeTerminal = new Set(terminalSessionIds)
    const knownSdk = sdkSessionIds === undefined ? undefined : new Set(sdkSessionIds)
    return this.change((state) => {
      const released: string[] = []
      if (isCurrent && !isCurrent()) return () => released
      for (const session of Object.values(state.sessions)) {
        if (this.retiredIds(state).has(session.id)) continue
        if (session.closedAt) continue
        if (activeTerminal.has(session.id)) {
          const admitted = session.managedOpen !== true &&
            (liveAdmission?.(session.id) ?? false)
          if (admitted && session.interruption) released.push(session.id)
          const retainQueuedTerminal = !admitted && requiresExplicitTerminalReopen(session)
          const interruption = retainQueuedTerminal
            ? session.interruption ?? {
              detectedAt: new Date(this.now()).toISOString(), previousStatus: session.status,
              cause: 'queue-held',
            }
            : undefined
          if (
            !admitted &&
            session.backend === 'terminal' &&
            session.isOpen === true &&
            session.interruption === interruption &&
            !session.sdkRestartRecovery &&
            !session.sdkAcceptedReply &&
            !session.archivedAt
          ) {
            continue
          }
          // Observed presence only. Any Copilot process in a tmux pane is
          // listed here, including one-shot runs another tool started, and
          // those must not come back as windows after a restart. Recovery
          // intent is granted by the app paths that create or drive a session.
          state.sessions[session.id] = {
            ...session,
            revision: (session.revision ?? 0) + 1,
            backend: 'terminal',
            isOpen: true,
            interruption,
            sdkRestartRecovery: undefined,
            sdkAcceptedReply: undefined,
            archivedAt: undefined,
            ...(admitted ? { managedOpen: true } : {}),
          }
        } else if (
          knownSdk && !session.backend &&
          (knownSdk.has(session.id) || session.managedOpen === true)
        ) {
          state.sessions[session.id] = {
            ...session,
            revision: (session.revision ?? 0) + 1,
            backend: 'sdk',
          }
        }
      }
      return () => released
    })
  }

  terminalRecoverySessions(): SessionDetail[] {
    return Object.values(this.state.sessions)
      .filter((session) => this.shouldRecoverTerminalSession(session.id))
      .sort((left, right) => left.updatedAt.localeCompare(right.updatedAt))
      .map(cloneSession)
  }

  shouldRecoverTerminalSession(id: string): boolean {
    return this.isManagedOpen(id) && this.state.sessions[id]?.backend === 'terminal'
  }

  /**
   * Records that the app has just acted on a live tmux session's process.
   * Called before anything else that can fail afterwards, so the session it
   * drove is never left out of boot recovery. Writes only when that changes.
   */
  async claimTerminalRecovery(sessionId: string): Promise<void> {
    const claimable = (session: StoredSession | undefined) =>
      session?.managedOpen !== true && session?.backend === 'terminal' &&
      session.isOpen === true
    if (this.isRetiredSession(sessionId) || !claimable(this.state.sessions[sessionId])) return
    await this.mutate(sessionId, grantTerminalRecovery, claimable)
  }

  isManagedOpen(sessionId: string): boolean {
    return this.state.sessions[sessionId]?.managedOpen === true && !this.isRetiredSession(sessionId)
  }

  async setOpen(
    sessionId: string,
    isOpen: boolean,
    managedOpen = false,
  ): Promise<SessionDetail> {
    let reopenedAt: string | undefined
    const updated = await this.mutate(sessionId, (session) => {
      session.isOpen = isOpen
      reopenedAt = undefined
      if (isOpen) {
        session.retentionLastUsedAt = new Date(this.now()).toISOString()
        if (session.closedAt) reopenedAt = session.retentionLastUsedAt
        session.closedAt = undefined
        session.closedContext = undefined
        if (session.interruption && (session.backend === 'sdk' ||
            session.pendingPermission?.stale || session.pendingUserInput?.stale)) {
          session.status = 'error'
          session.activity = 'Previous provider runtime stopped. Send a new prompt or recover to continue.'
        }
        session.interruption = undefined
        session.sdkRestartRecovery = undefined
        session.sdkAcceptedReply = undefined
        session.archivedAt = undefined
      }
      if (managedOpen) {
        session.managedOpen = isOpen
      }
    })
    if (reopenedAt) {
      console.info(JSON.stringify({ sessionLifecycle: 'reopened', sessionId, at: reopenedAt }))
    }
    return updated
  }

  /**
   * Applies a field-level edit to the current durable value at commit time,
   * so concurrent edits of different fields compose instead of clobbering.
   */
  async configureRetention(sessionId: string, input: SessionRetentionPatch): Promise<SessionDetail> {
    mergeSessionRetention(undefined, input)
    return this.mutate(sessionId, (session) => {
      session.retention = mergeSessionRetention(session.retention, input)
    })
  }

  /**
   * Records why a session was interrupted. An existing interruption keeps its
   * cause unless `replace` is set: a failed relaunch explains an interruption
   * discovery already recorded better, so it takes over the cause and keeps
   * when the interruption was detected.
   *
   * `retainedQueueOnly` re-checks at commit that the record still holds a
   * queue it may not deliver, so a Reopen or recovery grant that landed after
   * the caller decided is not interrupted again.
   */
  async markInterrupted(
    sessionId: string,
    cause: SessionInterruptionCause,
    options: { message?: string; replace?: boolean; retainedQueueOnly?: boolean } = {},
  ): Promise<SessionDetail> {
    const message = interruptionMessage(options.message)
    const replaces = (session: StoredSession) => Boolean(options.replace && session.interruption &&
      (session.interruption.cause !== cause || session.interruption.message !== message))
    return this.mutate(sessionId, (session) => {
      if (!session.interruption || replaces(session)) {
        session.interruption = {
          detectedAt: session.interruption?.detectedAt ?? new Date(this.now()).toISOString(),
          previousStatus: session.interruption?.previousStatus ?? session.status,
          cause,
          ...(message ? { message } : {}),
        }
      }
      if (session.backend === 'sdk') {
        session.sdkRestartRecovery ??= {
          generation: 0,
          state: 'pending',
          detectedAt: session.interruption.detectedAt,
          previousStatus: session.interruption.previousStatus,
        }
      }
      if (session.pendingPermission) session.pendingPermission.stale = true
      if (session.pendingUserInput) session.pendingUserInput.stale = true
    }, (session) => !session.closedAt && (!options.retainedQueueOnly || requiresExplicitTerminalReopen(session)) && (
      !session.interruption || replaces(session) ||
      Boolean(session.pendingPermission && !session.pendingPermission.stale) ||
      Boolean(session.pendingUserInput && !session.pendingUserInput.stale)))
  }

  sdkRecovery(sessionId: string): SdkRestartRecovery | undefined {
    const recovery = this.state.sessions[sessionId]?.sdkRestartRecovery
    return recovery && !this.isRetiredSession(sessionId)
      ? structuredClone(recovery)
      : undefined
  }

  sdkAcceptedReply(sessionId: string): SdkAcceptedReply | undefined {
    const reply = this.state.sessions[sessionId]?.sdkAcceptedReply
    return reply && !this.isRetiredSession(sessionId)
      ? structuredClone(reply)
      : undefined
  }

  async claimSdkRecovery(sessionId: string): Promise<SdkRestartRecovery> {
    return this.change((state) => {
      const existing = state.sessions[sessionId]
      if (!existing || this.retiredIds(state).has(sessionId)) {
        throw new Error(`Session ${sessionId} does not exist`)
      }
      if (
        existing.backend !== 'sdk' ||
        !existing.interruption ||
        existing.archivedAt
      ) {
        throw new Error('SDK session is not eligible for restart recovery')
      }
      const interruption = existing.interruption
      const session = structuredClone(existing)
      const previous = session.sdkRestartRecovery
      session.sdkRestartRecovery = {
        generation: (previous?.generation ?? 0) + 1,
        state: 'recovering',
        detectedAt: previous?.detectedAt ?? interruption.detectedAt,
        previousStatus: previous?.previousStatus ?? interruption.previousStatus,
      }
      if (session.sdkAcceptedReply) {
        session.sdkAcceptedReply.generation = session.sdkRestartRecovery.generation
      }
      session.revision = Math.max(existing.revision ?? 0, session.revision ?? 0) + 1
      state.sessions[sessionId] = session
      const recovery = structuredClone(session.sdkRestartRecovery)
      return () => recovery
    })
  }

  async settleSdkRecovery(
    sessionId: string,
    generation: number,
    outcome: {
      state: 'ready' | 'recovering' | 'waiting-permission' | 'interrupted' | 'failed'
      message?: string
    },
  ): Promise<SessionDetail | undefined> {
    return this.change((state) => {
      const existing = state.sessions[sessionId]
      if (!existing || this.retiredIds(state).has(sessionId)) {
        throw new Error(`Session ${sessionId} does not exist`)
      }
      if (existing.sdkRestartRecovery?.generation !== generation) {
        return () => undefined
      }
      const session = structuredClone(existing)
      if (outcome.state === 'ready') {
        if (
          session.sdkRestartRecovery?.state !== 'recovering' &&
          session.sdkRestartRecovery?.state !== 'waiting-permission'
        ) {
          return () => undefined
        }
        session.sdkRestartRecovery = undefined
        session.sdkAcceptedReply = undefined
        session.interruption = undefined
        session.pendingPermission = undefined
        session.pendingUserInput = undefined
        session.status = 'idle'
        session.activity = undefined
      } else {
        session.sdkRestartRecovery = {
          ...session.sdkRestartRecovery!,
          state: outcome.state,
          message: outcome.message,
          ...(outcome.state === 'waiting-permission'
            ? {}
            : { providerRequestId: undefined }),
        }
        session.status = outcome.state === 'waiting-permission' ? 'waiting' : 'error'
        session.activity = outcome.message ||
          (outcome.state === 'recovering'
            ? 'Recovering the saved provider conversation.'
            : 'Provider continuity could not be restored.')
        if (
          outcome.state === 'interrupted' &&
          session.sdkAcceptedReply &&
          session.sdkAcceptedReply.kind !== 'permission' &&
          session.pendingUserInput?.requestId === session.sdkAcceptedReply.requestId
        ) {
          session.pendingUserInput.stale = true
        }
        if (
          outcome.state === 'interrupted' &&
          session.sdkAcceptedReply?.kind === 'permission' &&
          session.pendingPermission
        ) {
          session.pendingPermission.stale = true
        }
      }
      session.revision = Math.max(existing.revision ?? 0, session.revision ?? 0) + 1
      state.sessions[sessionId] = session
      return () => this.requireSession(sessionId)
    })
  }

  async bindRecoveredPermission(
    sessionId: string,
    generation: number,
    requestId: string,
    providerRequestId: string,
    permission: PendingPermission,
  ): Promise<SessionDetail | undefined> {
    return this.change((state) => {
      const existing = state.sessions[sessionId]
      if (!existing || this.retiredIds(state).has(sessionId)) {
        throw new Error(`Session ${sessionId} does not exist`)
      }
      if (existing.sdkRestartRecovery?.generation !== generation) {
        return () => undefined
      }
      const session = structuredClone(existing)
      session.sdkRestartRecovery = {
        ...session.sdkRestartRecovery!,
        state: 'waiting-permission',
        providerRequestId,
        message: 'A provider permission is waiting for your response.',
      }
      session.pendingPermission = { ...permission, requestId, stale: false }
      session.pendingUserInput = undefined
      session.status = 'waiting'
      session.activity = permission.title
      session.revision = Math.max(existing.revision ?? 0, session.revision ?? 0) + 1
      state.sessions[sessionId] = session
      return () => this.requireSession(sessionId)
    })
  }

  async acceptSdkReply(
    sessionId: string,
    generation: number,
    reply: SdkAcceptedReplyInput,
  ): Promise<SessionDetail | undefined> {
    return this.change((state) => {
      const existing = state.sessions[sessionId]
      if (!existing || this.retiredIds(state).has(sessionId)) {
        throw new Error(`Session ${sessionId} does not exist`)
      }
      if (existing.sdkRestartRecovery?.generation !== generation) {
        return () => undefined
      }
      const session = structuredClone(existing)
      session.sdkAcceptedReply = {
        ...structuredClone(reply),
        generation,
        acceptedAt: new Date(this.now()).toISOString(),
      }
      session.revision = Math.max(existing.revision ?? 0, session.revision ?? 0) + 1
      state.sessions[sessionId] = session
      return () => this.requireSession(sessionId)
    })
  }

  async acceptLiveSdkReply(
    sessionId: string,
    reply: SdkAcceptedReplyInput,
    kind: 'pendingPermission' | 'pendingUserInput',
    providerOwnsRequest: (requestId: string) => boolean,
  ): Promise<SessionDetail> {
    return this.change((state) => {
      const existing = state.sessions[sessionId]
      if (!existing || this.retiredIds(state).has(sessionId)) {
        throw new Error(`Session ${sessionId} does not exist`)
      }
      const currentRequestId = existing[kind]?.requestId
      if (
        currentRequestId !== reply.requestId &&
        currentRequestId &&
        providerOwnsRequest(currentRequestId)
      ) {
        throw new Error('Provider request is no longer pending')
      }
      if (existing.sdkAcceptedReply) {
        throw Object.assign(new Error('Another SDK reply is waiting for confirmation'), {
          statusCode: 409,
        })
      }
      const session = structuredClone(existing)
      session.sdkAcceptedReply = {
        ...structuredClone(reply),
        generation: 0,
        acceptedAt: new Date(this.now()).toISOString(),
      }
      session.revision = Math.max(existing.revision ?? 0, session.revision ?? 0) + 1
      state.sessions[sessionId] = session
      return () => this.requireSession(sessionId)
    })
  }

  async clearSdkReply(
    sessionId: string,
    generation: number,
    requestId: string,
  ): Promise<SessionDetail | undefined> {
    return this.change((state) => {
      const existing = state.sessions[sessionId]
      if (!existing || this.retiredIds(state).has(sessionId)) {
        throw new Error(`Session ${sessionId} does not exist`)
      }
      if (
        existing.sdkAcceptedReply?.generation !== generation ||
        existing.sdkAcceptedReply.requestId !== requestId
      ) {
        return () => undefined
      }
      const session = structuredClone(existing)
      session.sdkAcceptedReply = undefined
      session.revision = Math.max(existing.revision ?? 0, session.revision ?? 0) + 1
      state.sessions[sessionId] = session
      return () => this.requireSession(sessionId)
    })
  }

  async cancelSdkRecovery(
    sessionId: string,
    generation: number,
  ): Promise<SessionDetail | undefined> {
    return this.change((state) => {
      const existing = state.sessions[sessionId]
      if (!existing || this.retiredIds(state).has(sessionId)) {
        throw new Error(`Session ${sessionId} does not exist`)
      }
      if (existing.sdkRestartRecovery?.generation !== generation) {
        return () => undefined
      }
      const session = structuredClone(existing)
      session.sdkRestartRecovery = {
        ...session.sdkRestartRecovery!,
        state: 'interrupted',
        providerRequestId: undefined,
        message: 'The recovered provider turn was cancelled. Queued work was not sent.',
      }
      session.sdkAcceptedReply = undefined
      session.pendingPermission = undefined
      session.pendingUserInput = undefined
      session.status = 'error'
      session.activity = undefined
      session.interruption = {
        detectedAt: session.sdkRestartRecovery.detectedAt,
        previousStatus: session.sdkRestartRecovery.previousStatus,
        cause: 'recovery-cancelled',
      }
      session.revision = Math.max(existing.revision ?? 0, session.revision ?? 0) + 1
      state.sessions[sessionId] = session
      return () => this.requireSession(sessionId)
    })
  }

  /**
   * Closes a session without deleting it (see `recordClosure`). Closing a
   * closed session changes nothing, so its retention keeps counting from the
   * first.
   */
  async closeSession(sessionId: string): Promise<SessionDetail> {
    let closedAt: string | undefined
    let undelivered = 0
    const closed = await this.mutate(sessionId, (session) => {
      closedAt = new Date(this.now()).toISOString()
      undelivered = recordClosure(session, closedAt)
    }, (session) => !session.closedAt, true)
    if (closedAt) {
      console.info(JSON.stringify({
        sessionLifecycle: 'closed', sessionId, at: closedAt, ...(undelivered ? { undelivered } : {}),
      }))
    }
    return closed
  }

  async setBackend(
    sessionId: string,
    backend: 'sdk' | 'terminal',
  ): Promise<SessionDetail> {
    return this.mutate(sessionId, (session) => {
      session.backend = backend
      if (backend === 'terminal') {
        session.sdkRestartRecovery = undefined
        session.sdkAcceptedReply = undefined
      }
      session.managedOpen = true
      session.isOpen = true
      session.updatedAt = new Date().toISOString()
    })
  }

  async renameSession(sessionId: string, title: string): Promise<SessionDetail> {
    return this.mutate(sessionId, (session) => {
      session.title = title
      session.customTitle = true
      session.updatedAt = new Date().toISOString()
    })
  }

  async updateWorkingDirectory(
    sessionId: string,
    cwd: string,
    updatedAt: string,
  ): Promise<SessionDetail> {
    return this.mutate(sessionId, (session) => {
      session.cwd = cwd
      session.contextCwd = true
      if (updatedAt > session.updatedAt) session.updatedAt = updatedAt
    }, (session) =>
      session.cwd !== cwd || !session.contextCwd || updatedAt > session.updatedAt)
  }

  async updateAutomaticTitle(
    sessionId: string,
    title: string,
    updatedAt: string,
  ): Promise<SessionDetail> {
    return this.mutate(sessionId, (session) => {
      session.title = title
      session.workspaceTitle = true
      if (updatedAt > session.updatedAt) session.updatedAt = updatedAt
    }, (session) =>
      !session.customTitle &&
      (session.title !== title || !session.workspaceTitle || updatedAt > session.updatedAt))
  }

  async syncWorkspaceMetadata(
    sessionId: string,
    metadata: { cwd?: string; title?: string; updatedAt?: string },
  ): Promise<SessionDetail> {
    return this.mutate(sessionId, (session) => {
      if (metadata.cwd && !session.forkedFrom) {
        session.cwd = metadata.cwd
        session.contextCwd = true
      }
      if (metadata.title && !session.customTitle) {
        session.title = metadata.title
        session.workspaceTitle = true
      }
      if (metadata.updatedAt && metadata.updatedAt > session.updatedAt) {
        session.updatedAt = metadata.updatedAt
      }
    }, (session) =>
      Boolean(metadata.cwd && !session.forkedFrom && (metadata.cwd !== session.cwd || !session.contextCwd)) ||
      Boolean(metadata.title && !session.customTitle &&
        (metadata.title !== session.title || !session.workspaceTitle)) ||
      Boolean(metadata.updatedAt && metadata.updatedAt > session.updatedAt),
    )
  }

  async clearConversation(sessionId: string): Promise<SessionDetail> {
    return this.mutate(sessionId, (session) => {
      for (const receipt of session.promptReceipts || []) {
        if (receipt.state === 'queued') {
          receipt.state = 'rejected'
          receipt.outcome = 'stopped'
        }
      }
      clearRecoverySeedFailure(session)
      session.transcriptEpoch = randomUUID()
      session.archivedMessages = undefined
      session.messages = []
      session.status = 'idle'
      session.isOpen = true
      session.activity = undefined
      session.pendingPermission = undefined
      session.pendingUserInput = undefined
      session.recovery = undefined
      session.recoverySeed = undefined
      session.generatedPrompt = undefined
      session.foregroundTurnActive = undefined
      session.queuedPrompts = []
      session.queuedCount = 0
      session.queueState = undefined
      session.queueDispatchAt = undefined
      session.terminalHandoff = undefined
      session.terminalNativeQueue = undefined
      session.terminalQueueDispatch = undefined
      if (session.runtime) {
        session.runtime.contextTokens = undefined
        session.runtime.contextEstimated = undefined
      }
      session.updatedAt = new Date().toISOString()
    }, undefined, true)
  }

  async replaceWithClearedSession(
    sessionId: string,
    replacementId: string,
    observation = this.observeTranscript(sessionId),
    // The app relaunched the session's own tmux pane for the replacement.
    terminalReset = false,
  ): Promise<SessionDetail> {
    let uploadOwnerIds: string[] = []
    const replacement = await this.change((state) => {
      const existing = state.sessions[sessionId]
      if (!existing || this.retiredIds(state).has(sessionId)) {
        throw new Error(`Session ${sessionId} does not exist`)
      }
      if (existing.id !== sessionId || existing.transcriptEpoch !== observation.epoch ||
          observation.isCurrent?.() === false ||
          existing.status === 'running' || existing.status === 'waiting' ||
          existing.pendingPermission || existing.pendingUserInput ||
          existing.sdkQueueAdmission || existing.terminalQueueDispatch) {
        throw Object.assign(new Error('Conversation changed before clearing; no replacement was committed'), { statusCode: 409 })
      }
      if (
        sessionId === replacementId ||
        Object.hasOwn(state.sessions, replacementId) ||
        this.retiredIds(state).has(replacementId)
      ) {
        throw new Error('Replacement session identity is not available')
      }
      uploadOwnerIds = [...new Set([...(existing.uploadOwnerIds || []), sessionId])]
      const clearSeedFailure = ownsRecoverySeedFailure(existing)
      state.sessions[replacementId] = {
        ...existing,
        id: replacementId,
        // The predecessor's own ancestry comes too: a client that missed both
        // clears has state under a session the predecessor already replaced.
        // Kept whole rather than capped: what a browser is holding has no
        // matching expiry, and a client that was away long enough to miss many
        // clears is exactly the one still holding the oldest id. Dropping the
        // far end of the ancestry is what leaves that state with no way back.
        replacedSessionIds: [
          ...(existing.replacedSessionIds || []),
          sessionId,
        ],
        revision: (existing.revision ?? 0) + 1,
        archivedMessages: undefined,
        messages: [],
        status: 'idle',
        isOpen: true,
        interruption: undefined,
        archivedAt: undefined,
        activity: undefined,
        pendingPermission: undefined,
        pendingUserInput: undefined,
        recovery: undefined,
        foregroundTurnActive: undefined,
        failedPrompt: clearSeedFailure ? undefined : existing.failedPrompt,
        recoveryResend: clearSeedFailure ? undefined : existing.recoveryResend,
        queuedPrompts: [],
        queuedCount: 0,
        queueState: undefined,
        queueDispatchAt: undefined,
        terminalHandoff: undefined,
        terminalNativeQueue: undefined,
        terminalQueueDispatch: undefined,
        queuedPromptReservation: undefined,
        sdkQueueAdmission: undefined,
        recoverySeed: undefined,
        generatedPrompt: undefined,
        uploadOwnerIds: undefined,
        transcriptEpoch: undefined,
        updatedAt: new Date().toISOString(),
        runtime: existing.runtime
          ? {
              ...existing.runtime,
              contextTokens: undefined,
              contextEstimated: undefined,
            }
          : undefined,
      }
      carryLaunchIdentity(state, existing, replacementId)
      if (terminalReset) grantTerminalRecovery(state.sessions[replacementId])
      this.retire(state, [...(existing.replacedSessionIds || []), sessionId])
      delete state.sessions[sessionId]
      return () => {
        this.observationOwners.delete(sessionId)
        this.observationOwners.delete(replacementId)
        return this.requireSession(replacementId)
      }
    }, true)
    try {
      await this.removeUploadOwners(uploadOwnerIds)
    } catch (error) {
      throw new SessionReplacementCleanupError(replacement, error)
    }
    return replacement
  }

  async replaceWithRecoveredSession(
    sessionId: string,
    replacementId: string,
    reason: SessionRecoveryReason,
    contextMessageCount: number,
    contextTruncated: boolean,
    recoveryPrompt: string,
    observation = this.observeTranscript(sessionId),
    // The app relaunched the session's own tmux pane for the replacement.
    terminalReset = false,
  ): Promise<SessionDetail> {
    const replacement = await this.change((state) => {
      const existing = state.sessions[sessionId]
      if (!existing || this.retiredIds(state).has(sessionId)) {
        throw new Error(`Session ${sessionId} does not exist`)
      }
      const pendingIsStale =
        existing.pendingPermission?.stale === true ||
        existing.pendingUserInput?.stale === true
      const hasLivePendingInteraction =
        Boolean(existing.pendingPermission || existing.pendingUserInput) &&
        !pendingIsStale
      if (
        existing.id !== sessionId ||
        existing.transcriptEpoch !== observation.epoch ||
        observation.isCurrent?.() === false ||
        existing.status === 'running' ||
        (existing.status === 'waiting' && !pendingIsStale) ||
        hasLivePendingInteraction ||
        existing.sdkQueueAdmission ||
        existing.terminalQueueDispatch
      ) {
        throw Object.assign(
          new Error('Conversation changed before recovery; no replacement was committed'),
          { statusCode: 409 },
        )
      }
      if (
        sessionId === replacementId ||
        Object.hasOwn(state.sessions, replacementId) ||
        this.retiredIds(state).has(replacementId)
      ) {
        throw new Error('Replacement session identity is not available')
      }
      const recoveredAt = new Date().toISOString()
      const priorMessages = [
        ...(existing.archivedMessages || []),
        ...existing.messages,
      ].map(archivedMessage)
      // What the replacement does not carry over -- Copilot's queue, a handoff,
      // a failed send -- is kept as text, never sent again. The app's queue and
      // a dispatch intent go on in the replacement.
      const unconfirmed = undeliveredPrompts(existing, new Set([
        ...(existing.queuedPrompts || []).map((prompt) => prompt.id),
        ...(existing.queuedDispatch ? [existing.queuedDispatch.promptId] : []),
      ]))
      if (unconfirmed.length) {
        priorMessages.push({
          id: `${terminalNativeQueueNoticePrefix}recovered:${recoveredAt}`,
          role: 'notice',
          content: [
            `${unconfirmed.length === 1 ? 'A message' : `${unconfirmed.length} messages`} ` +
              `had not been confirmed delivered when the conversation was replaced. ${unconfirmed.length === 1 ? 'It was' : 'They were'} not resent. Check before sending again.`,
            ...unconfirmed.map(({ content, maybeSent }) =>
              `${maybeSent ? 'May have reached the terminal' : 'Not sent'}:\n\n${quotedText(content)}`),
          ].join('\n\n'),
          createdAt: recoveredAt,
        })
      }
      const boundary: ChatMessage = {
        id: randomUUID(),
        role: 'notice',
        content: 'Provider conversation was replaced. Earlier messages are read-only history; a bounded text-only recovery brief must be admitted before preserved queued work can continue. Connection-specific tool state is not restored.',
        createdAt: recoveredAt,
      }
      state.sessions[replacementId] = {
        ...existing,
        id: replacementId,
        replacedSessionIds: [
          ...(existing.replacedSessionIds || []),
          sessionId,
        ],
        revision: (existing.revision ?? 0) + 1,
        customTitle: true,
        archivedMessages: [...priorMessages, boundary],
        messages: [],
        status: 'idle',
        isOpen: true,
        interruption: undefined,
        archivedAt: undefined,
        activity: undefined,
        pendingPermission: undefined,
        pendingUserInput: undefined,
        // Older readers do not understand recoverySeed, but preserve this
        // existing queue barrier even when startup resets status to idle.
        failedPrompt: { content: recoveryPrompt, failedAt: recoveredAt },
        recoveryResend: undefined,
        lastClaimedRecovery: undefined,
        queuedPrompts: [...(existing.queuedPrompts || [])],
        queuedCount: existing.queuedPrompts?.length || 0,
        queueState: undefined,
        queueDispatchAt: undefined,
        terminalHandoff: undefined,
        terminalNativeQueue: undefined,
        terminalQueueDispatch: undefined,
        queuedPromptReservation: undefined,
        sdkQueueAdmission: undefined,
        transcriptEpoch: undefined,
        recoverySeed: {
          prompt: recoveryPrompt,
          state: 'pending',
        },
        generatedPrompt: { content: recoveryPrompt },
        foregroundTurnActive: undefined,
        uploadOwnerIds: [
          ...new Set([
            ...(existing.uploadOwnerIds || []),
            sessionId,
          ]),
        ],
        updatedAt: recoveredAt,
        recovery: {
          recoveredAt,
          archivedMessageCount: priorMessages.length,
          contextMessageCount,
          contextTruncated,
          reason,
        },
        runtime: existing.runtime
          ? {
              ...existing.runtime,
              contextTokens: undefined,
              contextEstimated: undefined,
            }
          : undefined,
      }
      carryLaunchIdentity(state, existing, replacementId)
      if (terminalReset) grantTerminalRecovery(state.sessions[replacementId])
      this.retire(state, [...(existing.replacedSessionIds || []), sessionId])
      delete state.sessions[sessionId]
      return () => {
        this.observationOwners.delete(sessionId)
        this.observationOwners.delete(replacementId)
        return this.requireSession(replacementId)
      }
    }, true)
    return replacement
  }

  async enqueuePrompt(
    sessionId: string,
    prompt: QueuedPrompt,
    prepend = false,
    folderTrust?: PendingPermission,
  ): Promise<SessionDetail> {
    const queued = await this.mutate(sessionId, (session) => {
      if (session.closedAt) throw new RetainedSessionError('closed', 'queueing work')
      if (session.launchStopping) {
        throw Object.assign(new Error('The launch is stopping; no new work can be queued.'), { statusCode: 409 })
      }
      if (folderTrust) {
        if (session.pendingUserInput ||
            (session.pendingPermission && session.pendingPermission.requestId !== folderTrust.requestId)) {
          throw Object.assign(new Error('The terminal permission changed before queueing the message.'), { statusCode: 409 })
        }
        session.pendingPermission = folderTrust
        session.status = 'waiting'
        session.activity = folderTrust.title
      }
      const queue = session.queuedPrompts || []
      const entry = folderTrust ? { ...prompt, folderTrustRequestId: folderTrust.requestId } : prompt
      session.queuedPrompts = prepend ? [entry, ...queue] : [...queue, entry]
      session.queuedCount = session.queuedPrompts.length
    })
    noteQueuedPrompt(prompt.id)
    return queued
  }

  reconcileLaunch(launchId: string): LaunchReconciliation | undefined {
    launchIdentitySchema.parse(launchId)
    const owner = Object.hasOwn(this.state.launches || {}, launchId) ? this.state.launches![launchId] : undefined
    if (!owner) return undefined
    const session = this.state.sessions[owner.sessionId]
    return {
      launchId, sessionId: owner.sessionId,
      ...(session ? { sessionStatus: cloneSession(session).status, stopping: session.launchStopping === true } : { deleted: true }),
      receipts: structuredClone(session?.promptReceipts || owner.receipts || []),
      ...(session?.launchTermination || owner.termination ? { termination: structuredClone(session?.launchTermination || owner.termination) } : {}),
    }
  }

  deliveryIdentity(deliveryId: string): { sessionId?: string; historyComplete: boolean } {
    launchIdentitySchema.parse(deliveryId)
    return {
      ...(Object.hasOwn(this.state.deliveryOwners || {}, deliveryId) ? { sessionId: this.state.deliveryOwners![deliveryId] } : {}),
      historyComplete: this.state.deliveryIdentityHistoryIncomplete !== true,
    }
  }

  async acceptIdentifiedPrompt(
    sessionId: string,
    deliveryId: string,
    content: string,
    enqueue: boolean,
  ): Promise<SessionDetail> {
    launchIdentitySchema.parse(deliveryId)
    if (!content.trim() || content.length > 200_000) {
      throw Object.assign(new Error('Message must contain between 1 and 200000 characters.'), { statusCode: 400 })
    }
    // Only this call's own message: a replayed delivery queues nothing.
    let queuedId: string | undefined
    const accepted = await this.change((state) => {
      const owner = Object.hasOwn(state.deliveryOwners || {}, deliveryId) ? state.deliveryOwners![deliveryId] : undefined
      if (owner !== undefined) {
        if (owner !== sessionId || !state.sessions[sessionId]?.promptReceipts?.some((receipt) => receipt.deliveryId === deliveryId)) {
          throw Object.assign(new Error('Delivery identity belongs to another session.'), { statusCode: 409, uncertainDelivery: false })
        }
        return () => this.requireSession(sessionId)
      }
      if (state.deliveryIdentityHistoryIncomplete) {
        throw Object.assign(new Error('Delivery identity history is incomplete; new identified prompts are disabled.'), {
          statusCode: 409, uncertainDelivery: false,
        })
      }
      const existing = state.sessions[sessionId]
      if (!existing || this.retiredIds(state).has(sessionId)) throw new Error('Session not found')
      const session = structuredClone(existing)
      assertSessionNotRetained(session, 'accepting a prompt')
      if (session.launchStopping ||
          (!enqueue && (session.status === 'running' || session.status === 'waiting'))) {
        throw Object.assign(new Error('This session cannot accept a new prompt now.'), {
          statusCode: 409, uncertainDelivery: false,
        })
      }
      const prompt = { id: randomUUID(), content: content.trim(), createdAt: new Date().toISOString() }
      session.queuedPrompts = [...(session.queuedPrompts || []), prompt]
      session.queuedCount = session.queuedPrompts.length
      session.promptReceipts = [...(session.promptReceipts || []), {
        deliveryId, sessionId, acceptedAt: prompt.createdAt, state: 'queued', promptId: prompt.id,
      }]
      rememberDeliveryOwners(state, sessionId, session.promptReceipts)
      session.revision = (existing.revision ?? 0) + 1
      state.sessions[sessionId] = session
      queuedId = prompt.id
      return () => this.requireSession(sessionId)
    })
    if (queuedId !== undefined) noteQueuedPrompt(queuedId)
    return accepted
  }

  async stopLaunchWork(sessionId: string): Promise<SessionDetail> {
    return this.mutate(sessionId, (session) => {
      session.launchStopping = true
      const queued = new Set((session.queuedPrompts || []).map((prompt) => prompt.id))
      for (const receipt of session.promptReceipts || []) {
        if (queued.has(receipt.promptId)) {
          receipt.state = 'rejected'
          receipt.outcome = 'stopped'
        }
      }
      session.queuedPrompts = []
      session.queuedCount = 0
      session.queuedPromptReservation = undefined
      session.queueState = undefined
    })
  }

  async settlePromptOutcome(
    sessionId: string,
    rootTurnId: string,
    outcome: NonNullable<PromptAcceptanceReceipt['outcome']>,
  ): Promise<SessionDetail | undefined> {
    if (!this.state.sessions[sessionId]?.promptReceipts?.some((receipt) => receipt.rootTurnId === rootTurnId)) return
    return this.updateIf(sessionId, (session) => {
      const receipt = session.promptReceipts?.find((entry) => entry.rootTurnId === rootTurnId)
      if (!receipt || receipt.outcome === outcome) return false
      receipt.outcome = outcome
      if (outcome !== 'unknown' && receipt.state === 'accepted') receipt.state = 'delivered'
      return true
    })
  }

  /** Called only after provider-owned foreground, queue and background work is proven stopped. */
  async confirmLaunchTermination(sessionId: string): Promise<SessionDetail> {
    return this.mutate(sessionId, (session) => {
      if (!session.launchStopping) throw new Error('Termination acknowledgement requires an admission fence')
      session.launchTermination = {
        sessionId, outcome: 'stopped', checkedAt: new Date().toISOString(), scope: 'provider-owned',
      }
      session.queuedDispatch = undefined
      session.terminalQueueDispatch = undefined
      session.sdkQueueAdmission = undefined
      session.queuedPromptReservation = undefined
      session.queuedPrompts = []
      session.queuedCount = 0
      session.queueState = undefined
      for (const receipt of session.promptReceipts || []) {
        if (receipt.state === 'accepted' || receipt.state === 'delivered') receipt.outcome ??= 'unknown'
      }
    })
  }

  async reserveQueuedPrompt(
    sessionId: string,
    isCurrent: () => boolean,
  ): Promise<{ session: SessionDetail; reservation?: QueuedPromptReservation }> {
    return this.change((state) => {
      const existing = state.sessions[sessionId]
      if (!existing || this.retiredIds(state).has(sessionId)) {
        throw new Error(`Session ${sessionId} does not exist`)
      }
      const prompt = existing.queuedPrompts?.[0]
      if (!prompt) return () => ({ session: this.requireSession(sessionId) })
      assertSessionNotRetained(existing, 'dispatching its queue')
      if (
        !isCurrent() || existing.launchStopping ||
        (existing.status !== 'idle' && existing.status !== 'error') ||
        existing.failedPrompt || existing.recoverySeed || existing.terminalQueueDispatch ||
        existing.pendingPermission || existing.pendingUserInput
      ) {
        throw Object.assign(new Error('The session changed before queue reservation; nothing was sent'), { statusCode: 409 })
      }
      const reservation = { id: randomUUID(), prompt: structuredClone(prompt) }
      const session = structuredClone(existing)
      session.queuedPromptReservation = { id: reservation.id, promptId: prompt.id }
      session.revision = (session.revision ?? 0) + 1
      state.sessions[sessionId] = session
      return () => ({ session: this.requireSession(sessionId), reservation })
    })
  }

  async beginPrompt(
    sessionId: string,
    content: string,
    assistantId: string,
    isCurrent: () => boolean,
    reservation?: QueuedPromptReservation,
    options: {
      preserveTitle?: boolean
      recoverySeedPrompt?: string
    } = {},
  ): Promise<SessionDetail> {
    const userId = randomUUID()
    return this.mutate(sessionId, (session) => {
      this.lastSdkAdmissionAt = Math.max(
        Date.now(), this.lastSdkAdmissionAt + 1,
        (Date.parse(session.lastClaimedRecovery || '') || 0) + 1,
      )
      const createdAt = new Date(this.lastSdkAdmissionAt).toISOString()
      if (session.interruption || session.archivedAt) {
        throw Object.assign(new Error('Reopen the interrupted session before sending. Nothing was sent.'), {
          statusCode: 409, uncertainDelivery: false,
        })
      }
      if (session.launchStopping) {
        throw Object.assign(new Error('The launch is stopping; no new turn can start.'), { statusCode: 409 })
      }
      if (!isCurrent()) {
        throw Object.assign(new Error('The session changed before turn admission; nothing was sent'), { statusCode: 409 })
      }
      if (session.status !== 'idle' && session.status !== 'error') {
        throw Object.assign(new Error('A turn can only start while the session is idle'), { statusCode: 409 })
      }
      if (options.recoverySeedPrompt) {
        if (
          session.recoverySeed?.state !== 'dispatching' ||
          session.recoverySeed.prompt !== options.recoverySeedPrompt
        ) {
          throw Object.assign(new Error('The recovery seed is no longer dispatching'), { statusCode: 409 })
        }
      } else if (session.recoverySeed) {
        throw Object.assign(new Error('The recovery brief must be admitted before other work can run'), { statusCode: 409 })
      }
      if (reservation) {
        const head = session.queuedPrompts?.[0]
        if (
          session.queuedPromptReservation?.id !== reservation.id ||
          !head || head.id !== reservation.prompt.id ||
          head.content !== reservation.prompt.content ||
          head.createdAt !== reservation.prompt.createdAt ||
          head.command !== reservation.prompt.command ||
          content !== head.content ||
          (session.status !== 'idle' && session.status !== 'error') ||
          session.failedPrompt || session.pendingPermission || session.pendingUserInput
        ) {
          throw new StaleQueuedPromptReservationError()
        }
        // A rejected turn write leaves the original FIFO item durable. No
        // compensating enqueue is needed while storage is still unavailable.
        session.queuedPrompts = session.queuedPrompts!.slice(1)
        session.queuedCount = session.queuedPrompts.length
        session.queuedPromptReservation = undefined
        // If shutdown interrupts the committed handoff, even a refused
        // cancellation write leaves its text recoverable after restart.
        session.sdkQueueAdmission = {
          assistantId, userId, prompt: structuredClone(head), startedAt: createdAt,
        }
        const receipt = session.promptReceipts?.find((entry) => entry.promptId === head.id)
        if (receipt) {
          receipt.rootTurnId = assistantId
          receipt.userMessageId = userId
          receipt.state = 'accepted'
        }
        session.failedPrompt = {
          content: head.content, failedAt: createdAt, uncertain: true, messageId: head.id, ...(head.command ? { command: true } : {}),
        }
      }
      session.messages.push(
        { id: userId, role: 'user', content, createdAt, deliveryState: 'pending',
          ...(options.recoverySeedPrompt ? { appGenerated: true } : {}) },
        { id: assistantId, role: 'assistant', content: '', createdAt, streaming: true },
      )
      session.transcriptEpoch = assistantId
      session.updatedAt = createdAt
      session.status = 'running'
      session.activity = 'Thinking'
      if (
        !options.preserveTitle &&
        session.messages.filter((message) => message.role === 'user').length === 1
      ) {
        session.title = content.length > 52 ? `${content.slice(0, 52)}…` : content
      }
    })
  }

  recoverySeed(sessionId: string): RecoverySeed | undefined {
    const seed = this.state.sessions[sessionId]?.recoverySeed
    return !this.isRetiredSession(sessionId) && seed ? structuredClone(seed) : undefined
  }

  async claimRecoverySeed(sessionId: string, prompt: string): Promise<SessionDetail> {
    return this.mutate(sessionId, (session) => {
      if (session.launchStopping || session.recoverySeed?.state !== 'pending' || session.recoverySeed.prompt !== prompt) {
        throw Object.assign(new Error('The recovery seed is no longer pending'), { statusCode: 409 })
      }
      assertSessionNotRetained(session, 'sending its context brief')
      session.recoverySeed = {
        prompt,
        state: 'dispatching',
        startedAt: new Date().toISOString(),
      }
      session.generatedPrompt ??= { content: prompt }
      if (session.failedPrompt && ownsRecoverySeedFailure(session)) session.failedPrompt.uncertain = true
    })
  }

  async admitRecoverySeed(
    sessionId: string,
    prompt: string,
    terminalDispatchedAt?: string,
  ): Promise<SessionDetail> {
    return this.mutate(sessionId, (session) => {
      if (session.recoverySeed?.state !== 'dispatching' || session.recoverySeed.prompt !== prompt) {
        throw Object.assign(new Error('The recovery seed is no longer dispatching'), { statusCode: 409 })
      }
      clearRecoverySeedFailure(session)
      session.recoverySeed = undefined
      if (terminalDispatchedAt) {
        session.queueDispatchAt = terminalDispatchedAt
        session.status = 'running'
        session.activity = 'Rebuilding provider context'
      }
    })
  }

  async failRecoverySeed(
    sessionId: string,
    prompt: string,
    error: string,
  ): Promise<SessionDetail> {
    return this.mutate(sessionId, (session) => {
      if (!session.recoverySeed || session.recoverySeed.prompt !== prompt) return
      session.recoverySeed = {
        ...session.recoverySeed,
        state: 'failed',
        error,
      }
      session.status = 'error'
      session.activity = error
    })
  }

  async beginSdkFollowUp(
    sessionId: string,
    content: string,
    assistantId: string,
    previousAssistantId: string,
    isCurrent: () => boolean,
  ): Promise<SessionDetail> {
    const userId = randomUUID()
    return this.mutate(sessionId, (session) => {
      if (session.launchStopping) {
        throw Object.assign(new Error('The launch is stopping; no new turn can start.'), { statusCode: 409 })
      }
      this.lastSdkAdmissionAt = Math.max(
        Date.now(),
        this.lastSdkAdmissionAt + 1,
      )
      const createdAt = new Date(this.lastSdkAdmissionAt).toISOString()
      if (!isCurrent()) {
        throw Object.assign(
          new Error(
            'The session changed before follow-up admission; nothing was sent',
          ),
          { statusCode: 409 },
        )
      }
      const previous = session.messages.find(
        (message) => message.id === previousAssistantId,
      )
      if (!previous || previous.role !== 'assistant') {
        throw Object.assign(
          new Error('The active response changed before follow-up admission'),
          { statusCode: 409 },
        )
      }
      previous.streaming = false
      session.messages.push(
        { id: userId, role: 'user', content, createdAt, deliveryState: 'pending' },
        {
          id: assistantId,
          role: 'assistant',
          content: '',
          createdAt,
          streaming: true,
        },
      )
      session.transcriptEpoch = assistantId
      session.updatedAt = createdAt
      session.status = 'running'
      session.activity = 'Thinking'
    })
  }

  async cancelSdkFollowUp(
    sessionId: string,
    assistantId: string,
    previousAssistantId: string,
  ): Promise<SessionDetail> {
    return this.mutate(sessionId, (session) => {
      const assistantIndex = session.messages.findIndex(
        (message) => message.id === assistantId,
      )
      if (assistantIndex < 1) {
        throw new Error('The follow-up admission is no longer current')
      }
      const user = session.messages[assistantIndex - 1]
      if (user?.role !== 'user') {
        throw new Error('The follow-up admission has no matching user message')
      }
      session.messages.splice(assistantIndex - 1, 2)
      const previous = session.messages.find(
        (message) => message.id === previousAssistantId,
      )
      if (previous?.role === 'assistant') {
        previous.streaming = true
      }
      session.transcriptEpoch = previousAssistantId
      session.status = 'running'
      session.activity = 'Thinking'
      session.updatedAt = new Date().toISOString()
    })
  }

  async failSdkFollowUp(
    sessionId: string,
    assistantId: string,
    message: string,
    uncertainContent?: string,
  ): Promise<SessionDetail> {
    return this.mutate(sessionId, (session) => {
      const index = session.messages.findIndex((entry) => entry.id === assistantId)
      const assistant = session.messages[index]
      const user = session.messages[index - 1]
      if (user?.role === 'user' && !user.deliveryConfirmed) user.deliveryState = 'uncertain'
      if (assistant?.role === 'assistant') {
        assistant.streaming = false
        assistant.content =
          `Follow-up delivery is uncertain: ${message}`
      }
      if (uncertainContent) {
        session.failedPrompt = {
          content: uncertainContent,
          failedAt: randomUUID(),
          uncertain: true,
        }
        session.recoveryResend = undefined
      }
      session.status = 'error'
      session.activity = undefined
      session.updatedAt = new Date().toISOString()
    })
  }

  async settleSdkQueueAdmission(
    sessionId: string,
    assistantId: string,
    started: boolean,
    canBecomeIdle: () => boolean = () => true,
  ): Promise<SessionDetail> {
    return this.mutate(sessionId, (session) => {
      const admission = session.sdkQueueAdmission!
      const receipt = session.promptReceipts?.find((entry) => entry.promptId === admission.prompt.id)
      if (receipt) {
        if (receipt.state !== 'delivered') receipt.state = started ? 'accepted' : session.launchStopping ? 'rejected' : 'queued'
        if (!started && session.launchStopping) receipt.outcome = 'stopped'
        if (!started) {
          receipt.rootTurnId = undefined
          receipt.userMessageId = undefined
        }
      }
      if (!started) {
        const queue = session.queuedPrompts || []
        if (queue.some((prompt) => prompt.id === admission.prompt.id)) {
          throw new Error('A cancelled admission conflicts with the canonical queue')
        }
        session.queuedPrompts = session.launchStopping ? queue : [admission.prompt, ...queue]
        session.queuedCount = session.queuedPrompts.length
        session.messages = session.messages.filter((message) =>
          message.id !== admission.assistantId && message.id !== admission.userId)
        if (canBecomeIdle()) {
          session.status = session.pendingPermission || session.pendingUserInput ? 'waiting' : 'idle'
          session.activity = permissionActivity(session.pendingPermission) || session.pendingUserInput?.question
        }
      }
      if (session.failedPrompt?.failedAt === admission.startedAt) session.failedPrompt = undefined
      session.sdkQueueAdmission = undefined
    }, (session) => session.sdkQueueAdmission?.assistantId === assistantId)
  }

  async cancelPromptAdmission(
    sessionId: string,
    assistantId: string,
    canBecomeIdle: () => boolean = () => true,
    failure?: { message: string; uncertain?: boolean },
  ): Promise<SessionDetail> {
    return this.mutate(sessionId, (session) => {
      const index = session.messages.findIndex((message) => message.id === assistantId)
      const assistant = session.messages[index]
      const user = session.messages[index - 1]
      if (!assistant || assistant.role !== 'assistant' || user?.role !== 'user') return
      if (!user.deliveryConfirmed) user.deliveryState = failure?.uncertain ? 'uncertain' : 'refused'
      assistant.streaming = false
      assistant.content = failure?.message || 'Not sent: the session service stopped before provider dispatch.'
      if (canBecomeIdle()) {
        session.status = session.pendingPermission || session.pendingUserInput ? 'waiting' : 'idle'
        session.activity = permissionActivity(session.pendingPermission) || session.pendingUserInput?.question
      }
      if (!session.failedPrompt) {
        const failedAt = new Date(Math.max(
          Date.now(), (Date.parse(session.lastClaimedRecovery || '') || 0) + 1,
        )).toISOString()
        session.failedPrompt = {
          content: user.content, failedAt, ...(failure?.uncertain ? { uncertain: true } : {}),
        }
      }
    })
  }

  async failSdkQueueAdmission(
    sessionId: string,
    assistantId: string,
    message: string,
    canBecomeIdle: () => boolean = () => true,
  ): Promise<SessionDetail> {
    return this.mutate(sessionId, (session) => {
      const admission = session.sdkQueueAdmission!
      const user = session.messages.find((entry) => entry.id === admission.userId)
      if (user?.role === 'user' && !user.deliveryConfirmed) user.deliveryState = 'uncertain'
      if (session.failedPrompt?.failedAt === admission.startedAt) session.failedPrompt.uncertain = true
      const assistant = session.messages.find((entry) => entry.id === assistantId)
      if (assistant) {
        assistant.streaming = false
        assistant.content = message
      }
      session.sdkQueueAdmission = undefined
      if (canBecomeIdle()) {
        session.status = session.pendingPermission || session.pendingUserInput ? 'waiting' : 'error'
        session.activity = permissionActivity(session.pendingPermission) || session.pendingUserInput?.question
      }
    }, (session) => session.sdkQueueAdmission?.assistantId === assistantId)
  }

  terminalQueueDispatch(sessionId: string): TerminalQueueDispatch | undefined {
    const dispatch = this.state.sessions[sessionId]?.terminalQueueDispatch
    return !this.isRetiredSession(sessionId) && dispatch ? { ...dispatch } : undefined
  }

  async claimTerminalQueuedPrompt(
    sessionId: string,
    expected: QueuedPrompt,
    isCurrent: () => boolean,
    requireManagedTerminal = false,
    // A steer typed into the running turn: the turn's status is left alone.
    midTurnSteer = false,
  ): Promise<{ session: SessionDetail; dispatch: TerminalQueueDispatch }> {
    this.lastTerminalQueueDispatchAt = Math.max(Date.now(), this.lastTerminalQueueDispatchAt + 1)
    const dispatch = {
      id: randomUUID(),
      startedAt: new Date(this.lastTerminalQueueDispatchAt).toISOString(),
      prompt: structuredClone(expected),
    }
    const session = await this.mutate(sessionId, (stored) => {
      // Retention committed after the drain's check still wins: nothing is claimed.
      assertSessionNotRetained(stored, 'dispatching its queue')
      const head = stored.queuedPrompts?.[0]
      if (
        !isCurrent() || stored.launchStopping ||
        (midTurnSteer ? stored.status !== 'running' || head?.steer !== true : stored.status !== 'idle') ||
        (requireManagedTerminal && (!stored.isOpen || stored.managedOpen !== true || stored.backend !== 'terminal')) ||
        stored.pendingPermission || stored.pendingUserInput || stored.recoverySeed ||
        stored.terminalQueueDispatch || stored.failedPrompt ||
        (stored.queueState?.state === 'error' && stored.queueState.promptId === head?.id) ||
        stored.recoverySeed ||
        !head || head.folderTrustRequestId || head.id !== expected.id || head.content !== expected.content ||
        head.createdAt !== expected.createdAt || head.command !== expected.command ||
        head.steer !== expected.steer
      ) {
        throw Object.assign(new Error('The queued prompt changed before delivery; nothing was sent'), { statusCode: 409 })
      }
      stored.queuedPrompts = stored.queuedPrompts!.slice(1)
      stored.queuedCount = stored.queuedPrompts.length
      // Existing recovery state also protects against automatic replay by older runtimes.
      stored.failedPrompt = {
        content: head.content, failedAt: dispatch.startedAt, uncertain: true, messageId: head.id,
        ...(head.command ? { command: true } : {}),
      }
      stored.terminalQueueDispatch = dispatch
      const receipt = stored.promptReceipts?.find((entry) => entry.promptId === head.id)
      if (receipt) receipt.state = 'accepted'
      if (midTurnSteer) return
      stored.queueDispatchAt = dispatch.startedAt
      stored.status = 'running'
      stored.activity = 'Dispatching queued prompt'
    })
    return { session, dispatch }
  }

  async settleTerminalQueuedPrompt(
    sessionId: string,
    dispatchId: string,
    outcome: TerminalQueueOutcome,
  ): Promise<SessionDetail> {
    return this.mutate(sessionId, (stored) => {
      const dispatch = stored.terminalQueueDispatch
      if (
        dispatch?.id !== dispatchId ||
        stored.failedPrompt?.failedAt !== dispatch.startedAt
      ) {
        throw Object.assign(new Error('The terminal queue dispatch no longer owns this recovery'), { statusCode: 409 })
      }
      stored.terminalQueueDispatch = undefined
      stored.queueState = outcome.kind === 'failed' && !outcome.uncertain
        ? outcome.queueState
        : undefined
      if (outcome.kind === 'accepted') {
        const receipt = stored.promptReceipts?.find((entry) => entry.promptId === dispatch.prompt.id)
        if (receipt) {
          receipt.state = 'delivered'
          receipt.handedAt = outcome.handedAt
        }
        stored.failedPrompt = undefined
        if (outcome.notice) {
          const createdAt = new Date().toISOString()
          stored.messages.push({
            id: `terminal-command:${dispatch.id}`,
            role: 'notice',
            content: outcome.notice,
            createdAt,
          })
          stored.updatedAt = createdAt
        }
      } else if (outcome.uncertain) {
        stored.failedPrompt.uncertain = outcome.uncertain || undefined
      } else {
        const receipt = stored.promptReceipts?.find((entry) => entry.promptId === dispatch.prompt.id)
        if (receipt) {
          receipt.state = stored.launchStopping ? 'rejected' : 'queued'
          if (stored.launchStopping) receipt.outcome = 'stopped'
        }
        stored.queuedPrompts = stored.launchStopping ? stored.queuedPrompts || [] : [dispatch.prompt, ...(stored.queuedPrompts || [])]
        stored.queuedCount = stored.queuedPrompts.length
        stored.failedPrompt = undefined
      }
      if (stored.queueDispatchAt !== dispatch.startedAt) return
      if (outcome.kind === 'accepted' && outcome.startedTurn) {
        if (!dispatch.prompt.command) recordTerminalHandoff(stored, {
          id: dispatch.id, messageId: dispatch.prompt.id, dispatchedAt: dispatch.startedAt,
          content: dispatch.prompt.content, handedAt: outcome.handedAt ?? dispatch.startedAt,
        })
        stored.foregroundTurnActive = true
        if (stored.status === 'running') stored.activity = 'Sent queued prompt'
        return
      }
      stored.queueDispatchAt = undefined
      stored.foregroundTurnActive = false
      stored.status = stored.pendingPermission || stored.pendingUserInput ? 'waiting' : 'idle'
      stored.activity = permissionActivity(stored.pendingPermission) || stored.pendingUserInput?.question
    })
  }

  async removeQueuedPrompt(
    sessionId: string,
    promptId: string,
  ): Promise<{ session: SessionDetail; prompt?: QueuedPrompt }> {
    let removed: QueuedPrompt | undefined
    const session = await this.mutate(sessionId, (stored) => {
      assertSessionNotRetained(stored, 'changing its queue')
      const queue = stored.queuedPrompts || []
      const index = queue.findIndex((prompt) => prompt.id === promptId)
      if (index >= 0) {
        removed = queue[index]
        const receipt = stored.promptReceipts?.find((entry) => entry.promptId === promptId)
        if (receipt) {
          receipt.state = 'rejected'
          receipt.outcome = 'stopped'
        }
        stored.queuedPrompts = queue.filter((prompt) => prompt.id !== promptId)
        stored.queuedCount = stored.queuedPrompts.length
        if (stored.queueState?.promptId === promptId) stored.queueState = undefined
      }
    })
    return { session, prompt: removed }
  }

  /** Rewrites a queued prompt where it stands, keeping its place in line. */
  async updateQueuedPrompt(
    sessionId: string,
    promptId: string,
    content: string,
  ): Promise<{ session: SessionDetail; prompt?: QueuedPrompt }> {
    let updated: QueuedPrompt | undefined
    const session = await this.mutate(sessionId, (stored) => {
      assertSessionNotRetained(stored, 'changing its queue')
      const queue = stored.queuedPrompts || []
      const index = queue.findIndex((prompt) => prompt.id === promptId)
      if (index < 0) {
        return
      }
      // The flag says whether this waits as a slash command, and it is decided
      // by the text. Kept from before, a message rewritten into a command --
      // or a command rewritten into plain text -- waited as the thing it used
      // to be, and the queue then ran it as the wrong kind.
      const isCommand = content.startsWith('/')
      updated = { ...queue[index], content }
      if (isCommand) {
        updated.command = true
        delete updated.steer
      } else {
        delete updated.command
      }
      stored.queuedPrompts = queue.map((prompt, at) =>
        at === index ? updated! : prompt,
      )
      if (stored.queueState?.promptId === promptId) stored.queueState = undefined
    })
    return { session, prompt: updated }
  }

  /**
   * Puts the queue in the order given.
   *
   * Only a rearrangement: every prompt named has to be one that is already
   * waiting, and every prompt waiting has to be named. Anything else is an
   * order built from a list the caller has since stopped agreeing with -- a
   * prompt sent or removed while they were dragging -- and applying it would
   * drop work or resurrect it.
   */
  async reorderQueuedPrompts(
    sessionId: string,
    order: string[],
  ): Promise<SessionDetail> {
    return this.mutate(sessionId, (stored) => {
      assertSessionNotRetained(stored, 'changing its queue')
      const queue = stored.queuedPrompts || []
      if (order.length !== queue.length) {
        throw Object.assign(
          new Error('The queue changed while it was being reordered'),
          // Carries a status so the reason reaches the reader: unclassified it
          // arrives as a generic server error, which says nothing about what
          // happened or what to do about it.
          { statusCode: 409 },
        )
      }
      const byId = new Map(queue.map((prompt) => [prompt.id, prompt]))
      const next: QueuedPrompt[] = []
      for (const id of order) {
        const prompt = byId.get(id)
        if (!prompt) {
          throw Object.assign(
          new Error('The queue changed while it was being reordered'),
          // Carries a status so the reason reaches the reader: unclassified it
          // arrives as a generic server error, which says nothing about what
          // happened or what to do about it.
          { statusCode: 409 },
        )
        }
        byId.delete(id)
        next.push(prompt)
      }
      stored.queuedPrompts = next
      if (stored.queueState &&
          stored.queuedPrompts[0]?.id !== stored.queueState.promptId) {
        stored.queueState = undefined
      }
    })
  }

  /**
   * Takes a prompt off the queue and records it as needing recovery, together.
   *
   * Two writes would leave a window where both copies are on disk: a restart
   * between them delivers the prompt again while the reader has already been
   * handed the text back, so it arrives twice.
   */
  async setFailedPrompt(
    sessionId: string,
    promptId: string,
    content: string,
    uncertain = false,
  ): Promise<SessionDetail> {
    return this.mutate(sessionId, (stored) => {
      if (stored.terminalQueueDispatch || stored.sdkQueueAdmission) {
        throw Object.assign(new Error('The queued prompt is still awaiting delivery confirmation'), { statusCode: 409 })
      }
      const queue = stored.queuedPrompts || []
      const command = queue.find((prompt) => prompt.id === promptId)?.command
      stored.queuedPrompts = queue.filter((prompt) => prompt.id !== promptId)
      stored.queuedCount = stored.queuedPrompts.length
      const receipt = stored.promptReceipts?.find((entry) => entry.promptId === promptId)
      if (receipt) {
        receipt.state = uncertain ? 'accepted' : 'rejected'
        receipt.outcome = uncertain ? 'unknown' : 'failed'
      }
      stored.failedPrompt = {
        content,
        failedAt: new Date().toISOString(),
        ...(uncertain ? { uncertain: true } : {}),
        messageId: promptId,
        ...(command ? { command: true } : {}),
      }
    })
  }

  /**
   * Queues a prompt and lets go of the failure it answers, in one write.
   *
   * Done as two, a crash in between leaves the retry on the queue and the
   * marker still on disk, and after a restart the reader is handed the text
   * again while the first copy is still waiting to go.
   */
  async enqueueAnsweringPrompt(
    sessionId: string,
    prompt: QueuedPrompt,
    answers: string | undefined,
    priority = false,
  ): Promise<SessionDetail> {
    const queued = await this.mutate(sessionId, (session) => {
      if (session.launchStopping) {
        throw Object.assign(new Error('The launch is stopping; no new work can be queued.'), { statusCode: 409 })
      }
      if (session.terminalQueueDispatch || session.sdkQueueAdmission) {
        throw Object.assign(new Error('The queued prompt is still awaiting delivery confirmation'), { statusCode: 409 })
      }
      const queue = session.queuedPrompts || []
      session.queuedPrompts = priority ? [prompt, ...queue] : [...queue, prompt]
      session.queuedCount = session.queuedPrompts.length
      if (
        !session.recoverySeed &&
        session.failedPrompt &&
        (answers === undefined || session.failedPrompt.failedAt === answers)
      ) {
        session.failedPrompt = undefined
        session.recoveryResend = undefined
      }
    })
    noteQueuedPrompt(prompt.id)
    return queued
  }

  async claimFailedPrompt(
    sessionId: string,
    expected: NonNullable<SessionDetail['failedPrompt']>,
    submitted: string,
    claimedAt: string,
    command = false,
  ): Promise<SessionDetail> {
    return this.mutate(sessionId, (stored) => {
      if (
        !claimedAt || claimedAt === expected.failedAt ||
        stored.recoverySeed || stored.terminalQueueDispatch || stored.sdkQueueAdmission ||
        !stored.failedPrompt ||
        stored.failedPrompt.failedAt !== expected.failedAt ||
        stored.failedPrompt.content !== expected.content
      ) {
        throw Object.assign(
          new Error('That recovery decision has already been used. Review the current recovered prompt.'),
          { statusCode: 409 },
        )
      }
      // Checked in the same write that consumes the token: an interruption or
      // archive committed after the caller's precheck must leave it intact.
      if (stored.interruption || stored.archivedAt) {
        throw Object.assign(
          new Error('Reopen the retained session before resending. Nothing was sent.'),
          { statusCode: 409, uncertainDelivery: false },
        )
      }
      // Consume the old token before delivery. The new token describes an
      // unresolved attempt, including the edited text, even if no later write
      // can commit or the process exits before it can record the receipt.
      // The new attempt's kind, so Send again repeats it as it was retried.
      const { messageId } = stored.failedPrompt
      stored.failedPrompt = {
        content: submitted, failedAt: claimedAt, uncertain: true,
        ...(messageId ? { messageId } : {}), ...(command ? { command: true } : {}),
      }
      stored.recoveryResend = { content: submitted, failedAt: claimedAt, accepted: false }
    })
  }

  // Projection reads recovery metadata without cloning the session's history.
  failedPrompt(sessionId: string): SessionDetail['failedPrompt'] {
    const session = this.state.sessions[sessionId]
    const failed = session?.failedPrompt
    return !this.isRetiredSession(sessionId) && failed && !ownsRecoverySeedFailure(session)
      ? structuredClone(failed) : undefined
  }

  recoveryResend(sessionId: string): RecoveryResend | undefined {
    const session = this.state.sessions[sessionId]
    const resend = session?.recoveryResend
    return !this.isRetiredSession(sessionId) && resend?.failedAt === session?.failedPrompt?.failedAt
      ? structuredClone(resend)
      : undefined
  }

  async acceptRecoveryResend(sessionId: string, expected: string): Promise<SessionDetail> {
    if (this.closed) throw new Error('Session store is closed')
    if (this.recoveryResend(sessionId)?.accepted) return this.requireSession(sessionId)
    return this.mutate(sessionId, (stored) => {
      stored.recoveryResend!.accepted = true
      // The receipt is of a resend the app delivered, so intent rides with it.
      grantTerminalRecovery(stored)
    }, (stored) => stored.failedPrompt?.failedAt === expected && stored.recoveryResend?.failedAt === expected)
  }

  async prepareRecoveryDecision(sessionId: string, expected: string, next: string): Promise<SessionDetail> {
    return this.mutate(sessionId, (stored) => {
      if (!next || next === expected || stored.failedPrompt?.failedAt !== expected ||
          stored.recoveryResend?.failedAt !== expected || stored.recoveryResend.accepted ||
          stored.sdkQueueAdmission || stored.terminalQueueDispatch) {
        throw Object.assign(new Error('That recovery attempt no longer owns this decision'), { statusCode: 409 })
      }
      stored.failedPrompt.failedAt = next
      stored.failedPrompt.uncertain = true
      stored.recoveryResend = undefined
    })
  }

  async claimRecoveryPrompt(
    sessionId: string,
    prompt: QueuedPrompt,
    token: string,
    isCurrent: (session: Readonly<SessionDetail>) => boolean,
  ): Promise<SessionDetail> {
    return this.mutate(sessionId, (session) => {
      if (!token || session.failedPrompt?.failedAt !== token || session.lastClaimedRecovery === token) {
        throw Object.assign(new Error('That recovery has already been handled or replaced; refresh before retrying.'), { statusCode: 409 })
      }
      if (session.launchStopping || session.recoverySeed || session.terminalQueueDispatch || session.sdkQueueAdmission ||
          !isCurrent(session)) {
        throw Object.assign(new Error('The session changed before recovery admission; the recovery was not consumed.'), { statusCode: 409 })
      }
      // Consumption and retained work are one durable operation. A replay
      // cannot append another copy or clear a different recovery.
      session.queuedPrompts = [...(session.queuedPrompts || []), prompt]
      session.queuedCount = session.queuedPrompts.length
      session.lastClaimedRecovery = token
      session.failedPrompt = undefined
      session.recoveryResend = undefined
      settleErrorStatus(session)
    })
  }

  /**
   * Releases a held queue (#1052) when `acknowledges` still names the hold.
   * `send` puts a failed message back first in the queue, as the kind of
   * message it was, or clears the error on the queue's first message so it is
   * tried again; `skip` drops the message holding it, its text kept in a
   * notice. Only what the hold names changes, and the queue can drain after.
   */
  async releaseQueueHold(sessionId: string, acknowledges: string, action: 'skip' | 'send'): Promise<SessionDetail> {
    return this.mutate(sessionId, (stored) => {
      const hold = queueHoldOf(stored)
      // Only what the hold names changes: the head's error, or else the failure.
      const failed = headQueueError(stored) ? undefined : stored.failedPrompt
      if (hold?.acknowledges !== acknowledges) {
        throw Object.assign(new Error('This queue is no longer held by that message. Look at the session again.'), { statusCode: 409 })
      }
      settleErrorStatus(stored)
      const queue = stored.queuedPrompts!
      if (failed) {
        stored.failedPrompt = undefined
        stored.recoveryResend = undefined
      } else {
        stored.queueState = undefined
      }
      if (action === 'send') {
        if (failed) {
          const id = failed.messageId && !queue.some((prompt) => prompt.id === failed.messageId)
            ? failed.messageId : randomUUID()
          stored.queuedPrompts = [
            { id, content: failed.content, createdAt: new Date(this.now()).toISOString(), ...(failed.command ? { command: true } : {}) },
            ...queue,
          ]
          stored.queuedCount = stored.queuedPrompts.length
        }
        return
      }
      const skipped = failed?.content ?? queue[0]!.content
      if (!failed) {
        const receipt = stored.promptReceipts?.find((entry) => entry.promptId === queue[0]!.id)
        if (receipt) {
          receipt.state = 'rejected'
          receipt.outcome = 'stopped'
        }
        stored.queuedPrompts = queue.slice(1)
        stored.queuedCount = stored.queuedPrompts.length
      }
      const createdAt = new Date(this.now()).toISOString()
      stored.messages.push({
        id: `${skippedMessageNoticePrefix}${randomUUID()}`, role: 'notice', createdAt,
        content: `${hold.reason === 'unconfirmed'
          ? 'You skipped a message that may already have arrived.'
          : 'You skipped a message that was not sent.'} Its text, in case you need it:\n\n${quotedText(skipped)}`,
      })
      stored.updatedAt = createdAt
    })
  }

  async clearFailedPrompt(sessionId: string, expected?: string): Promise<SessionDetail> {
    return this.mutate(sessionId, (stored) => {
      if (stored.recoverySeed) {
        throw Object.assign(new Error('The recovery brief must be admitted before its queue barrier can be cleared'), { statusCode: 409 })
      }
      if (stored.terminalQueueDispatch || stored.sdkQueueAdmission) {
        throw Object.assign(new Error('The queued prompt is still awaiting delivery confirmation'), { statusCode: 409 })
      }
      stored.failedPrompt = undefined
      stored.recoveryResend = undefined
    }, expected === undefined ? undefined : (stored) => stored.failedPrompt?.failedAt === expected)
  }

  async shiftQueuedPrompt(
    sessionId: string,
  ): Promise<{ session: SessionDetail; prompt?: QueuedPrompt }> {
    if (
      !this.pendingPersist &&
      !this.writingState &&
      !this.state.sessions[sessionId]?.queuedPrompts?.length
    ) {
      return { session: this.requireSession(sessionId) }
    }
    let prompt: QueuedPrompt | undefined
    const session = await this.mutate(sessionId, (stored) => {
      assertSessionNotRetained(stored, 'dispatching its queue')
      prompt = stored.queuedPrompts?.shift()
      stored.queuedCount = stored.queuedPrompts?.length || 0
    })
    return { session, prompt }
  }

  queueDispatchAt(sessionId: string): string | undefined {
    return this.state.sessions[sessionId]?.queueDispatchAt
  }

  hasTrackedTerminalHandoff(sessionId: string, dispatchedAt: string): boolean {
    const stored = this.state.sessions[sessionId]
    const claim = stored?.terminalQueueDispatch
    return stored?.terminalHandoff?.dispatchedAt === dispatchedAt ||
      (claim?.startedAt === dispatchedAt && !claim.prompt.command)
  }

  terminalHandoff(sessionId: string): TerminalHandoff | undefined {
    const handoff = this.state.sessions[sessionId]?.terminalHandoff
    return handoff && { ...handoff }
  }

  terminalPlanDelivery(sessionId: string, nativeId?: string): TerminalPlanDelivery | undefined {
    return this.inspect(sessionId, ({ terminalPlanDeliveries }) => {
      const delivery = nativeId === undefined ? terminalPlanDeliveries?.at(-1)
        : terminalPlanDeliveries?.find((entry) => entry.nativeId === nativeId)
      return delivery && { ...delivery }
    })
  }

  terminalPlanDeliveryLimitReached(sessionId: string): boolean {
    return (this.inspect(sessionId, ({ terminalPlanDeliveries }) => terminalPlanDeliveries?.length) ?? 0) >=
      MAX_TERMINAL_PLAN_DELIVERIES
  }

  async reclaimTerminalPlanDeliveries(sessionId: string, confirmed: ReadonlySet<string>): Promise<void> {
    const hasConfirmed = (session: Readonly<StoredSession>) =>
      session.terminalPlanDeliveries?.some((entry) => confirmed.has(entry.nativeId)) ?? false
    if (!this.inspect(sessionId, hasConfirmed)) return
    await this.mutate(sessionId, (session) => {
      session.terminalPlanDeliveries = session.terminalPlanDeliveries?.filter((entry) => !confirmed.has(entry.nativeId))
    }, hasConfirmed)
  }

  reserveTerminalPlanDelivery(
    sessionId: string, browserRequestId: string, nativeId: string, intent: TerminalPlanDelivery['intent'],
    isCurrent: () => boolean,
  ): Promise<SessionDetail> {
    return this.mutate(sessionId, (session) => {
      const deliveries = session.terminalPlanDeliveries ?? []
      if (session.backend !== 'terminal' || !isCurrent() || session.pendingUserInput?.requestId !== browserRequestId ||
          session.pendingUserInput.stale || deliveries.some((entry) => entry.nativeId === nativeId) ||
          deliveries.length >= MAX_TERMINAL_PLAN_DELIVERIES ||
          (session.launchStopping && intent !== 'cancel')) {
        throw Object.assign(new Error('The plan request is no longer available for a browser reply.'), { statusCode: 409 })
      }
      session.terminalPlanDeliveries = [...deliveries, { nativeId, intent, state: 'uncertain' }]
    })
  }

  settleTerminalPlanDelivery(
    sessionId: string, nativeId: string, disposition: 'submitted' | 'not-sent',
  ): Promise<SessionDetail> {
    return this.mutate(sessionId, (session) => {
      if (disposition === 'not-sent') {
        session.terminalPlanDeliveries = session.terminalPlanDeliveries?.filter((entry) => entry.nativeId !== nativeId)
      } else {
        const entry = session.terminalPlanDeliveries?.find((entry) => entry.nativeId === nativeId)
        if (entry) entry.state = 'submitted'
      }
    }, (session) => session.terminalPlanDeliveries?.some((entry) => entry.nativeId === nativeId) ?? false)
  }

  async markTerminalPromptDispatched(
    sessionId: string,
    dispatchedAt: string,
    activity = 'Sent queued prompt',
    handoff?: TerminalHandoff,
  ): Promise<SessionDetail> {
    return this.mutate(sessionId, (session) => {
      session.queueDispatchAt = dispatchedAt
      if (handoff) recordTerminalHandoff(session, handoff)
      session.status = 'running'
      session.foregroundTurnActive = true
      session.activity = activity
      grantTerminalRecovery(session)
    })
  }

  async clearQueueDispatch(
    sessionId: string,
    dispatchedAt: string,
  ): Promise<SessionDetail> {
    return this.mutate(sessionId, (session) => {
      if (session.queueDispatchAt === dispatchedAt) {
        session.queueDispatchAt = undefined
      }
    })
  }

  async acknowledgeTerminalHandoff(
    sessionId: string,
    handoffId: string,
    observation: TranscriptObservation,
  ): Promise<SessionDetail | undefined> {
    return this.installTranscript(sessionId, observation, (session) => {
      if (session.terminalHandoff?.id !== handoffId) return false
      session.terminalHandoff = undefined
      return true
    }, true)
  }

  async expireTerminalHandoff(
    sessionId: string,
    handoffId: string,
    observation: TranscriptObservation,
    { afterRestart = false, keepForeground = false }: { afterRestart?: boolean; keepForeground?: boolean } = {},
  ): Promise<SessionDetail | undefined> {
    return this.installTranscript(sessionId, observation, (session) => {
      const handoff = session.terminalHandoff
      if (handoff?.id !== handoffId || session.terminalQueueDispatch ||
          !session.isOpen || session.archivedAt || session.interruption ||
          session.pendingUserInput || session.pendingPermission) return false
      session.terminalHandoff = undefined
      if (session.queueDispatchAt === handoff.dispatchedAt) session.queueDispatchAt = undefined
      const createdAt = new Date(this.now()).toISOString()
      let notice = afterRestart
        ? 'The terminal was restarted before its delivered message had a recorded turn. It was not resent. Check before sending it again.'
        : 'The message was delivered to the terminal but did not start a recorded turn. It was not resent. Restart the session and check before sending it again.'
      if (session.failedPrompt) {
        notice += `\n\n${quotedText(handoff.content)}`
      } else {
        session.failedPrompt = {
          content: handoff.content, failedAt: `terminal-start:${handoff.id}`, uncertain: true, reason: 'terminal-start-timeout',
          messageId: handoff.messageId ?? handoff.id,
        }
      }
      session.messages.push({
        id: `${terminalHandoffNoticePrefix}${handoff.id}`, role: 'notice', content: notice, createdAt,
      })
      if (!session.queueDispatchAt && !afterRestart && !keepForeground) {
        session.status = 'error'
        session.foregroundTurnActive = false
        session.activity = 'Terminal message did not start'
      }
      session.updatedAt = createdAt
      return true
    })
  }

  terminalNativeQueue(sessionId: string): TerminalNativeQueueEntry[] {
    return this.inspect(sessionId, ({ terminalNativeQueue }) =>
      (terminalNativeQueue || []).map((entry) => ({ ...entry }))) ?? []
  }

  /**
   * Tracks a message typed into Copilot's own queue, handed over at
   * `handedAt`, until its `user.message` is logged.
   */
  async recordTerminalNativeQueue(
    sessionId: string,
    content: string,
    handedAt = new Date(this.now()).toISOString(),
  ): Promise<SessionDetail> {
    return this.mutate(sessionId, (session) => {
      const queue = session.terminalNativeQueue || []
      const loggedAfter = queue.at(-1)?.loggedAfter
      session.terminalNativeQueue = [
        ...queue,
        { id: randomUUID(), content, handedAt, ...(loggedAfter ? { loggedAfter } : {}) },
      ]
      session.activity = 'Queued in terminal'
    })
  }

  /**
   * Stops tracking messages Copilot logged. The rest are confirmed only by
   * records logged after `loggedThrough`, the record that confirmed these.
   */
  async confirmTerminalNativeQueue(
    sessionId: string, ids: readonly string[], loggedThrough: string,
  ): Promise<SessionDetail | undefined> {
    const tracked = (session: Readonly<StoredSession>) =>
      session.terminalNativeQueue?.some((entry) => ids.includes(entry.id)) ?? false
    if (!this.inspect(sessionId, tracked)) return undefined
    return this.mutate(sessionId, (session) => {
      const remaining = session.terminalNativeQueue
        ?.filter((entry) => !ids.includes(entry.id))
        .map((entry) => ({ ...entry, loggedAfter: loggedThrough }))
      session.terminalNativeQueue = remaining?.length ? remaining : undefined
      if (!remaining?.length && session.activity === 'Queued in terminal') session.activity = undefined
    }, tracked)
  }

  /** Sessions with messages in Copilot's own queue, owned or not. */
  terminalNativeQueueSessionIds(): string[] {
    return Object.values(this.state.sessions)
      .filter((session) => session.terminalNativeQueue?.length && !this.isRetiredSession(session.id))
      .map((session) => session.id)
  }

  /**
   * Gives up on messages Copilot's queue never started once its work ended:
   * each is kept as a notice, the first as an uncertain failed send, and none
   * is sent again.
   */
  async expireTerminalNativeQueue(sessionId: string, ids: readonly string[]): Promise<SessionDetail | undefined> {
    const tracked = (session: Readonly<StoredSession>) =>
      Boolean(session.isOpen && !session.archivedAt && !session.closedAt) &&
      (session.terminalNativeQueue?.some((entry) => ids.includes(entry.id)) ?? false)
    if (!this.inspect(sessionId, tracked)) return undefined
    return this.mutate(sessionId, (session) => {
      const createdAt = new Date(this.now()).toISOString()
      const remaining: TerminalNativeQueueEntry[] = []
      for (const entry of session.terminalNativeQueue || []) {
        if (!ids.includes(entry.id)) {
          remaining.push(entry)
          continue
        }
        let notice = 'A message queued in the terminal while Copilot was working did not start a turn once that work ended. It was not resent. Check the terminal before sending it again.'
        if (session.failedPrompt) {
          notice += `\n\n${quotedText(entry.content)}`
        } else {
          session.failedPrompt = {
            content: entry.content, failedAt: `${terminalNativeQueueNoticePrefix}${entry.id}`, uncertain: true,
            messageId: entry.id,
            // Restart keeps it: this is the message's only copy.
            reason: 'terminal-start-timeout',
          }
        }
        session.messages.push({
          id: `${terminalNativeQueueNoticePrefix}${entry.id}`, role: 'notice', content: notice, createdAt,
        })
      }
      session.terminalNativeQueue = remaining.length ? remaining : undefined
      if (!session.queueDispatchAt && !session.terminalHandoff) {
        session.status = 'error'
        session.foregroundTurnActive = false
        session.activity = 'Terminal message did not start'
      }
      session.updatedAt = createdAt
    }, tracked)
  }

  async clearUntrackedTerminalDispatch(
    sessionId: string,
    dispatchedAt: string,
  ): Promise<SessionDetail> {
    return this.mutate(sessionId, (session) => {
      if (session.queueDispatchAt !== dispatchedAt) {
        return
      }
      session.queueDispatchAt = undefined
      session.status = 'idle'
      session.foregroundTurnActive = false
    })
  }

  /**
   * Retires identities that never became sessions here, such as a temporary
   * fork that could not be deleted, so discovery never adopts them.
   */
  async retireSessionIds(ids: readonly string[]): Promise<void> {
    if (!ids.length) return
    await this.change((state) => {
      this.retire(state, ids)
      return () => undefined
    }, true)
  }

  async remove(sessionId: string): Promise<void> {
    let uploadOwnerIds: string[] = []
    await this.change((state) => {
      const existing = state.sessions[sessionId]
      if (existing) {
        rememberDeliveryOwners(state, sessionId, existing.promptReceipts)
        if (existing.launchId && state.launches?.[existing.launchId]) {
          state.launches = {
            ...state.launches,
            [existing.launchId]: {
              sessionId, receipts: structuredClone(existing.promptReceipts || []),
              ...(existing.launchTermination ? { termination: structuredClone(existing.launchTermination) } : {}),
            },
          }
        }
        uploadOwnerIds = [...new Set([...(existing.uploadOwnerIds || []), sessionId])]
        // Retirement must outlive the last descendant, even if provider cleanup failed.
        this.retire(state, [...(existing.replacedSessionIds || []), sessionId])
      }
      delete state.sessions[sessionId]
      const tombstones = Object.entries(state.launches || {}).filter(([, owner]) =>
        !state.sessions[owner.sessionId] && owner.receipts?.length)
      // Bound detailed reconciliation history, never the deliveryOwners fence.
      const retained = new Set(tombstones.flatMap(([, owner]) => owner.receipts!)
        .sort((left, right) => Date.parse(right.acceptedAt) - Date.parse(left.acceptedAt))
        .slice(0, 1000).map((receipt) => receipt.deliveryId))
      if (tombstones.length) {
        state.launches = { ...state.launches }
        for (const [launchId, owner] of tombstones) {
          state.launches[launchId] = { ...owner, receipts: owner.receipts!.filter((receipt) => retained.has(receipt.deliveryId)) }
        }
      }
      return () => { this.observationOwners.delete(sessionId) }
    }, true)
    await this.removeUploadOwners(uploadOwnerIds)
  }

  async saveUpload(
    sessionId: string,
    filename: string,
    data: Buffer,
  ): Promise<SessionFileUpload> {
    if (this.closed) throw new Error('Session store is closed')
    const writing = this.writeUpload(sessionId, filename, data)
    this.fileWrites.add(writing)
    try {
      return await writing
    } finally {
      this.fileWrites.delete(writing)
    }
  }

  private async writeUpload(
    sessionId: string,
    filename: string,
    data: Buffer,
  ): Promise<SessionFileUpload> {
    this.requireSession(sessionId)
    const uploads = path.join(this.directory, 'uploads', sessionId)
    await mkdir(uploads, { recursive: true, mode: 0o700 })
    const name = safeUploadName(filename)
    const storedName = `${randomUUID()}-${name}`
    const filePath = path.join(uploads, storedName)
    await writePrivateUpload(filePath, data)
    return {
      name,
      path: filePath,
      size: data.length,
    }
  }

  async addMessage(sessionId: string, message: ChatMessage): Promise<SessionDetail> {
    return this.mutate(sessionId, (session) => {
      session.messages.push(message)
      session.updatedAt = message.createdAt
    })
  }

  async startToolActivity(
    sessionId: string,
    toolCallId: string,
    content: string,
    createdAt: string,
    activityKind: ActivityKind = 'tool',
    activityGroupId?: string,
  ): Promise<SessionDetail> {
    return this.mutate(sessionId, (session) => {
      const id = `tool:${toolCallId}`
      session.messages.push({
        id,
        role: 'activity',
        content,
        createdAt,
        activityStatus: 'running',
        activityKind,
        activityGroupId,
      })
      session.activity = content.split('\n', 1)[0]
      session.updatedAt = createdAt
    })
  }

  async finishToolActivity(
    sessionId: string,
    toolCallId: string,
    success: boolean,
    completedAt?: string,
    result?: string,
  ): Promise<SessionDetail> {
    return this.mutate(sessionId, (session) => {
      const activity = session.messages.find(
        (message) => message.id === `tool:${toolCallId}`,
      )
      if (activity) {
        activity.activityStatus = success ? 'completed' : 'failed'
        const duration = completedAt
          ? activityDuration(activity.createdAt, completedAt)
          : undefined
        if (duration !== undefined) {
          activity.activityDurationMs = duration
        }
        if (result?.trim()) {
          activity.activityResult = activityResultPreview(result)
        } else if (!success) {
          activity.activityResult = 'Error: tool failed; inspect the session log'
        }
      }

      session.activity = session.messages
        .findLast(
          (message) =>
            message.role === 'activity' &&
            message.activityStatus === 'running',
        )
        ?.content.split('\n', 1)[0]
    })
  }

  async finishTaskCompletion(
    sessionId: string,
    toolCallId: string,
    content: string,
    completedAt: string,
    assistantMessageId?: string,
  ): Promise<SessionDetail> {
    return this.mutate(sessionId, (session) => {
      const activityId = `tool:${toolCallId}`
      const activity = session.messages.find(
        (message) => message.id === activityId,
      )
      const assistant = assistantMessageId
        ? session.messages.find(
            (message) => message.id === assistantMessageId,
          )
        : undefined

      for (const message of session.messages) {
        if (
          message.role === 'activity' &&
          message.activityStatus === 'running'
        ) {
          message.activityStatus = 'completed'
        }
      }

      session.messages = session.messages.filter(
        (message) => message !== activity && message !== assistant,
      )
      session.messages.push({
        id: assistant?.id || activityId,
        role: 'assistant',
        content,
        createdAt: completedAt,
        streaming: false,
        taskCompletion: {
          source: 'root-task-complete',
          toolCallId,
          completedAt,
        },
      })
      session.activity = undefined
      session.updatedAt = completedAt
    })
  }

  streamMessage(sessionId: string, messageId: string, chunk: string): SessionDetail {
    return this.mutateInMemory({
      kind: 'append',
      sessionId,
      messageId,
      content: chunk,
      updatedAt: new Date().toISOString(),
      revisions: 1,
    })
  }

  setMessageContent(
    sessionId: string,
    messageId: string,
    content: string,
  ): SessionDetail {
    return this.mutateInMemory({
      kind: 'content',
      sessionId,
      messageId,
      content,
      updatedAt: new Date().toISOString(),
      revisions: 1,
    })
  }

  async confirmPromptDelivery(
    sessionId: string, assistantId: string, echo?: { content: string; createdAt: string },
  ): Promise<SessionDetail | undefined> {
    return this.updateIf(sessionId, (session) => {
      const index = session.messages.findIndex((message) => message.id === assistantId && message.role === 'assistant')
      const user = session.messages[index - 1]
      if (user?.role !== 'user' || (user.deliveryConfirmed && !user.deliveryState)) return false
      if (echo && (echo.content !== user.content || !Number.isFinite(Date.parse(echo.createdAt)) ||
        Date.parse(echo.createdAt) < Date.parse(user.createdAt))) return false
      user.deliveryConfirmed = true
      delete user.deliveryState
      return true
    })
  }

  async finishMessage(sessionId: string, messageId: string): Promise<SessionDetail> {
    return this.mutate(sessionId, (session) => {
      const message = session.messages.find((entry) => entry.id === messageId)
      if (!message) {
        throw new Error(`Message ${messageId} does not exist`)
      }
      message.streaming = false
      const admission = session.sdkQueueAdmission
      if (admission?.assistantId === messageId) {
        if (session.failedPrompt?.failedAt === admission.startedAt) session.failedPrompt = undefined
        session.sdkQueueAdmission = undefined
      }
      session.updatedAt = new Date().toISOString()
    })
  }

  async updateStatus(
    sessionId: string,
    status: SessionStatus,
    activity?: string,
  ): Promise<SessionDetail> {
    return this.mutate(sessionId, (session) => {
      session.status = status
      session.activity = activity
      session.updatedAt = new Date().toISOString()
    })
  }

  async clearPendingRequest(
    sessionId: string,
    kind: 'pendingPermission' | 'pendingUserInput',
    requestId: string,
    continuation?:
      | { status: SessionStatus; activity?: string }
      | ((session: Readonly<SessionDetail>) => { status: SessionStatus; activity?: string }),
    folderTrust?: 'allow' | 'deny',
  ): Promise<SessionDetail> {
    return this.mutate(sessionId, (session) => {
      const ownsCard = session[kind]?.requestId === requestId
      if (ownsCard) session[kind] = undefined
      if (folderTrust && session.queuedPrompts) {
        session.queuedPrompts = session.queuedPrompts.flatMap((prompt) => {
          if (prompt.folderTrustRequestId !== requestId) return [prompt]
          if (folderTrust === 'deny') {
            if (session.queueState?.promptId === prompt.id) session.queueState = undefined
            return []
          }
          const { folderTrustRequestId: _, ...released } = prompt
          return [released]
        })
        session.queuedCount = session.queuedPrompts.length
      }
      if (session.sdkAcceptedReply?.generation === 0 &&
          session.sdkAcceptedReply.requestId === requestId) {
        session.sdkAcceptedReply = undefined
      }
      if (continuation && ownsCard) {
        const next = typeof continuation === 'function' ? continuation(session) : continuation
        session.status = session.pendingPermission || session.pendingUserInput
          ? 'waiting'
          : next.status
        session.activity = permissionActivity(session.pendingPermission) ||
          session.pendingUserInput?.question ||
          next.activity
      }
    }, (session) => session[kind]?.requestId === requestId ||
      (folderTrust !== undefined && !!session.queuedPrompts?.some((prompt) => prompt.folderTrustRequestId === requestId)) ||
      (session.sdkAcceptedReply?.generation === 0 &&
        session.sdkAcceptedReply.requestId === requestId))
  }

  async update(
    sessionId: string,
    mutation: (session: SessionDetail) => void,
  ): Promise<SessionDetail> {
    return this.mutate(sessionId, mutation)
  }

  /** A false result is an explicit no-op; validation and write errors still reject. */
  async updateIf(
    sessionId: string,
    mutation: (session: StoredSession) => boolean,
  ): Promise<SessionDetail | undefined> {
    return this.change((state) => {
      const existing = state.sessions[sessionId]
      if (!existing || this.retiredIds(state).has(sessionId)) {
        throw new Error(`Session ${sessionId} does not exist`)
      }
      const session = structuredClone(existing)
      if (!mutation(session)) {
        return () => undefined
      }
      session.revision = Math.max(existing.revision ?? 0, session.revision ?? 0) + 1
      state.sessions[sessionId] = session
      return () => this.requireSession(sessionId)
    })
  }

  private mutateInMemory(change: StreamMutation): SessionDetail {
    const { sessionId, messageId } = change
    if (this.closed) return this.requireSession(sessionId)
    const session = this.state.sessions[sessionId]
    if (!session || this.isRetiredSession(sessionId)) {
      throw new Error(`Session ${sessionId} does not exist`)
    }
    if (!this.streamTarget(session.messages, messageId)) {
      throw new Error(`Message ${messageId} does not exist`)
    }
    if (this.state === this.checkpoint) {
      this.state = { ...this.state, sessions: { ...this.state.sessions } }
    }
    this.applyStream(this.state, change, this.liveMutableSessions)

    // Keep only changes, not history snapshots, between checkpoints. Consecutive
    // tokens share one entry; their position relative to awaited mutations is
    // preserved even when those mutations are still waiting to start writing.
    const previous = this.pendingChanges.at(-1)
    if (
      change.kind === 'append' &&
      previous?.kind === 'append' &&
      previous.sessionId === sessionId &&
      previous.messageId === messageId
    ) {
      previous.content += change.content
      previous.updatedAt = change.updatedAt
      previous.revisions += 1
    } else {
      this.pendingChanges.push(change)
    }
    return this.requireSession(sessionId)
  }

  private applyStream(
    state: StoredState,
    change: StreamMutation,
    mutableSessions: WeakSet<StoredSession>,
  ): void {
    let session = state.sessions[change.sessionId]
    if (!session || this.retiredIds(state).has(change.sessionId)) {
      return
    }
    if (!mutableSessions.has(session)) {
      // Detach once per live view/batch, not once per token. Neither the last
      // checkpoint nor an in-flight snapshot may share mutable messages.
      session = structuredClone(session)
      state.sessions[change.sessionId] = session
      mutableSessions.add(session)
    }
    const message = this.streamTarget(session.messages, change.messageId)
    if (message) {
      if (change.kind === 'append') {
        message.content += change.content
      } else {
        message.content = change.content
        for (const entry of session.messages) {
          if (entry.role === 'activity' && entry.activityStatus === 'running') {
            entry.activityStatus = 'completed'
          }
        }
        session.activity = undefined
      }
      session.updatedAt = change.updatedAt
    }
    // A clear may remove a message before its later deltas are checkpointed.
    // Its snapshot must still outrank the live view those deltas published.
    session.revision = (session.revision ?? 0) + change.revisions
  }

  private restoreStreams(changes: PendingChange[]): void {
    this.pendingChanges = [
      ...changes.filter((change) => change.kind !== 'mutation'),
      ...this.pendingChanges,
    ]
  }

  private streamTarget(messages: ChatMessage[], id: string): ChatMessage | undefined {
    let targets = this.streamTargets.get(messages)
    if (!targets) {
      targets = new Map()
      this.streamTargets.set(messages, targets)
    }
    const cached = targets.get(id)
    if (cached) {
      return cached
    }
    const message = messages.find((entry) => entry.id === id)
    if (message) {
      targets.set(id, message)
    }
    return message
  }

  private requireSession(sessionId: string, options: SessionReadOptions = {}): SessionDetail {
    const session = this.get(sessionId, options)
    if (!session) {
      throw new Error(`Session ${sessionId} does not exist`)
    }
    return session
  }

  private async mutate(
    sessionId: string,
    mutation: (session: StoredSession) => void,
    condition?: (session: StoredSession) => boolean,
    replaceOwner = false,
  ): Promise<SessionDetail> {
    return this.change((state) => {
      const existing = state.sessions[sessionId]
      if (!existing || this.retiredIds(state).has(sessionId)) {
        throw new Error(`Session ${sessionId} does not exist`)
      }
      if (condition && !condition(existing)) {
        return () => this.requireSession(sessionId)
      }
      const session = structuredClone(existing)
      mutation(session)
      session.revision = Math.max(existing.revision ?? 0, session.revision ?? 0) + 1
      state.sessions[sessionId] = session
      const ownerChanged = replaceOwner || existing.cwd !== session.cwd ||
        existing.provider !== session.provider || existing.backend !== session.backend
      return () => {
        if (ownerChanged) this.observationOwners.delete(sessionId)
        return this.requireSession(sessionId)
      }
    })
  }

  private change<T>(
    mutation: (state: StoredState) => () => T,
    separateCommit = false,
  ): Promise<T> {
    if (this.closed) return Promise.reject(new Error('Session store is closed'))
    return new Promise((resolve, reject) => {
      this.pendingChanges.push({
        kind: 'mutation',
        separateCommit,
        apply: (state) => {
          const result = mutation(state)
          return () => {
            try {
              resolve(result())
            } catch (error) {
              reject(error)
            }
          }
        },
        reject,
      })
      // Only the batch that actually prepares this mutation may settle it.
      // A preceding destructive boundary can leave it waiting for another write.
      void this.persist()
    })
  }

  private takeBatch(): PendingChange[] {
    // Destructive operations commit alone. Earlier results are resolved while
    // their IDs still exist; following callers cannot inherit this write's error.
    const boundary = this.pendingChanges.findIndex(
      (change) => change.kind === 'mutation' && change.separateCommit,
    )
    const earlierMutation = boundary >= 0 && this.pendingChanges
      .slice(0, boundary)
      .some((change) => change.kind === 'mutation')
    const end = boundary < 0
      ? this.pendingChanges.length
      : earlierMutation ? boundary : boundary + 1
    const changes = this.pendingChanges.splice(0, end)
    if (this.pendingChanges.some((change) => change.kind === 'mutation')) {
      void this.persist()
    }
    return changes
  }

  // Settle outstanding writes so a caller can know that stopping is complete.
  // Without this a write can land after shutdown, against a directory the
  // caller believes it is free to remove.
  async flush(): Promise<void> {
    let current: Promise<void>
    let failure: unknown
    let failed = false
    do {
      current = this.writeQueue
      try {
        await current
      } catch (error) {
        failure = error
        failed = true
      }
    } while (current !== this.writeQueue)
    if (failed) {
      throw failure
    }
  }

  /**
   * Proves the state file can still be replaced before startup recovery acts.
   *
   * Periodic discovery skips unchanged state, but cold startup must fail
   * before touching terminal ownership when persistence is unavailable.
   */
  async verifyPersistence(): Promise<void> {
    if (this.closed) throw new Error('Session store is closed')
    await this.flush()
    await this.persist(true)
  }

  close(): Promise<void> {
    if (!this.closing) {
      this.closed = true
      this.closing = (async () => {
        const files = await Promise.allSettled([...this.fileWrites])
        await this.flush()
        if (this.pendingChanges.length) await this.persist(true)
        const failures = files.flatMap((result) => result.status === 'rejected' ? [result.reason] : [])
        if (failures.length) throw new AggregateError(failures, 'Session uploads did not finish cleanly')
      })()
    }
    return this.closing
  }

  private persist(checkpointStreams = false): Promise<void> {
    if (this.pendingPersist) {
      return this.pendingPersist
    }
    const task = this.writeQueue.catch(() => undefined).then(async () => {
      // Close the batch before preparing/serializing it. A call arriving during
      // I/O belongs to the next write, never to this write's acknowledgement.
      this.pendingPersist = undefined
      const changes = this.takeBatch()
      const previous = this.checkpoint
      let candidate = {
        ...previous,
        sessions: { ...previous.sessions },
      }
      const mutableSessions = new WeakSet<StoredSession>()
      const applied: (() => void)[] = []
      let durableChange = false
      try {
        for (const change of changes) {
          if (change.kind !== 'mutation') {
            this.applyStream(candidate, change, mutableSessions)
            continue
          }
          const draft = { ...candidate, sessions: { ...candidate.sessions } }
          try {
            const resolve = change.apply(draft)
            durableChange ||= (
              draft.deliveryOwners !== candidate.deliveryOwners ||
              draft.deliveryIdentityHistoryIncomplete !== candidate.deliveryIdentityHistoryIncomplete ||
              draft.retiredSessionIds !== candidate.retiredSessionIds ||
              Object.keys(draft.sessions).length !== Object.keys(candidate.sessions).length ||
              Object.entries(draft.sessions).some(
                ([id, session]) => session !== candidate.sessions[id],
              )
            )
            candidate = draft
            applied.push(resolve)
          } catch (error) {
            change.reject(error)
          }
        }
        if (changes.length && !durableChange && !checkpointStreams) {
          this.restoreStreams(changes)
          for (const resolve of applied) {
            resolve()
          }
          return
        }
        const snapshot = serializeStateChunks(candidate)
        this.writingState = candidate
        const temporaryPath = `${this.statePath}.tmp`
        await writeFile(temporaryPath, snapshot.length === 1 ? snapshot[0] : snapshot, { mode: 0o600 })
        await rename(temporaryPath, this.statePath)
        // Only replay live deltas over the committed candidate. Applying queued
        // mutations here would publish changes whose own write can still fail.
        const visible = { ...candidate, sessions: { ...candidate.sessions } }
        const liveMutableSessions = new WeakSet<StoredSession>()
        for (const change of this.pendingChanges) {
          if (change.kind !== 'mutation') {
            this.applyStream(visible, change, liveMutableSessions)
          }
        }
        this.checkpoint = candidate
        freezeCommitted(candidate)
        this.state = visible
        this.liveMutableSessions = liveMutableSessions
      } catch (error) {
        this.restoreStreams(changes)
        for (const change of changes) {
          if (change.kind === 'mutation') {
            change.reject(error)
          }
        }
        throw error
      } finally {
        this.writingState = undefined
      }
      logRecordedInterruptions(previous, candidate)
      // Read results only after installation, including newer live deltas and
      // the rest of this successful batch, never a later uncommitted mutation.
      for (const resolve of applied) {
        resolve()
      }
    })
    this.pendingPersist = task
    this.writeQueue = task
    void task.catch(() => undefined)
    return task
  }

  private removeUploads(sessionId: string): Promise<void> {
    return rm(path.join(this.directory, 'uploads', sessionId), {
      recursive: true,
      force: true,
    })
  }

  private async removeUploadOwners(sessionIds: string[]): Promise<void> {
    await Promise.all(sessionIds.map((sessionId) => this.removeUploads(sessionId)))
  }
}
