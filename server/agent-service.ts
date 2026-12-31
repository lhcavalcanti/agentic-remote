import { createHash, randomUUID } from 'node:crypto'
import { rm } from 'node:fs/promises'
import path from 'node:path'
import { EventEmitter } from 'node:events'
import { defaultForkTitle, forkSessionSchema, type ForkSessionInput } from '../shared/session-fork.js'
import { contextSizeLabel } from '../shared/context-size.js'
import { createSessionForkWorktree } from './session-fork-worktree.js'
import {
  deliveryUncertaintyFromError,
  SubmissionError,
  submissionReceiptFromError,
  terminalDraftConflictFromError,
} from '../shared/submission-error.js'
import { hasActiveBackgroundTasks } from '../shared/background-tasks.js'
import { isDeepStrictEqual } from 'node:util'
import {
  CopilotClient,
  type AssistantMessageEvent,
  type CopilotSession,
  type ElicitationResult,
  type ExitPlanModeHandler,
  type ExitPlanModeResult,
  type PermissionRequest,
  type PermissionRequestResult,
  type ResumeSessionConfig,
  type SessionConfig,
  type SessionEvent,
  type SessionMetadata,
} from '@github/copilot-sdk'
import {
  COPILOT_SDK_SESSION_DISCOVERY,
  COPILOT_SDK_SESSION_INTERACTION,
  captureCopilotPlanTransport,
  createCopilotSdkClient,
  readCopilotSdkRuntimeDiagnostic,
  type CopilotSdkMissingSessionRetirement,
} from './copilot-sdk-client.js'
import type { CancelOptions } from './session-service.js'
import type {
  AgentProvider,
  AgentProviderCapability,
  ActivityDetail,
  ActivityDetailArguments,
  ActivityDetailText,
  ActivityKind,
  BackgroundTask,
  BackgroundTaskSnapshot,
  ChatMessage,
  AgentMode,
  ConfigureRuntimeInput,
  DispatchConfirmedQueuedPromptInput,
  PendingPermission,
  PendingUserInput,
  ProviderRuntimeOptions,
  QueuedPrompt,
  QueueState,
  QueuedPromptDispatchResult,
  RemovedQueuedPrompt,
  ServerEvent,
  SessionDetail,
  SessionFileUpload,
  SessionSkillsSnapshot,
  SessionMcpServersSnapshot,
  SessionRuntimeInfo,
  SessionRecoveryReason,
  UserInputReplyInput,
  UserInputFieldValue,
  UserInputForm,
  RuntimeModelOption,
  RuntimeOptions,
  RuntimeReasoningEffort,
  SessionStatus,
  SlashCommand,
  SteerMessageInput,
  WorkspaceFile,
  WorkspaceListing,
  WorkspaceSearchResponse,
  SideQuestionAnswer,
  SideQuestionExchange,
} from '../shared/contracts.js'
import { ACTIVITY_DETAIL_TEXT_LIMIT_BYTES } from '../shared/activity-details.js'
import { isAppOnlyQueuedCommand, isModelSwitchCommand } from '../shared/queued-commands.js'
import {
  acceptanceReceipt,
  explicitlyRefused,
  preparePrompt,
  queueConflict,
  QueuedDelivery,
  QueuedSubmissionDeferredError,
  QueuedDispatches,
  type QueuedDispatchTarget,
  terminalRefused,
} from './queued-dispatch.js'
import { queuedSdkPrompt } from './queued-sdk-prompt.js'
import {
  backgroundTasksFromEvents,
  createBackgroundTaskProjector,
  isBackgroundTaskInfo,
  isBackgroundTaskProgress,
  MAX_BACKGROUND_TASKS,
  normalizeBackgroundTask,
  normalizeBackgroundTaskStatus,
  type CopilotTaskInfo,
  type CopilotTaskProgress,
  type CopilotTasksApi,
} from './background-task-adapter.js'
import { BackgroundTaskTracker, backgroundTaskNotFound, backgroundTaskSnapshot, listedBackgroundTask } from './background-task-tracker.js'
import {
  assertSessionNotRetained,
  isRetainedRefusal,
  queueStoppedAt,
  queueWaitsForSend,
  SessionReplacementCleanupError,
  SessionStore,
  StaleQueuedPromptReservationError,
  terminalHandoffNoticePrefix,
  type TranscriptObservation,
  type QueuedPromptReservation,
  type TerminalHandoff,
  type TerminalQueueOutcome,
} from './session-store.js'
import { retryPromptSettlement } from './prompt-settlement.js'
import { SDK_PLAN_REQUEST_PREFIX, SdkPlanApprovals, verifiedPlanMarkdown } from './plan-approval.js'
import { COPILOT_PLAN_ACTIONS } from '../shared/contracts.js'
import { userInputFormFromSchema, validateUserInputForm } from './user-input-form.js'
import { SessionAdmissions, type PendingQueueAdmission } from './session-admissions.js'
import { isCliCanarySessionId } from './cli-canary.js'
import { LaunchCreations, awaitTermination, withSessionCreateBoundary } from './launch-identity.js'
import { activityNotInLog } from './activity-details.js'
import {
  type ActiveCopilotSessions,
  findActiveCopilotSessions,
  stopActiveCopilotSession,
} from './active-sessions.js'
import {
  contiguousLogStart,
  findFirstSessionEvent,
  forgetSessionEvents,
  readSessionEvents,
  readSessionWorkspaceMetadata,
  sessionEventLogVersion,
  sessionWorkspaceVersion,
} from './event-log.js'
import {
  SIDE_QUESTION_CLEANUP_MS,
  SIDE_QUESTION_MAX_LENGTH,
  SIDE_QUESTION_RUNTIME_IDLE_MS,
  SIDE_QUESTION_TIMEOUT_MS,
  SideQuestionError,
  foreground,
  isForegroundPrompt,
  sideQuestionBoundary,
  sideQuestionConversationLength,
  sideQuestionPrompt,
  sideQuestionRecord,
  sideQuestionRecordBudget,
  sideQuestionRecordPrompt,
  withSideQuestionTimeout,
} from './side-question.js'
import { listHomeDirectories,
  type DirectoryScope,
} from './directory-browser.js'
import {
  ensureSessionKnowledgeBase as ensureKnowledgeDirectory,
  type SessionKnowledgeBaseLocation,
  validateKnowledgeRoot,
  validateSessionDirectory,
} from './session-directory.js'
import {
  listWorkspace,
  readWorkspaceFile,
  searchWorkspace,
} from './workspace-browser.js'
import {
  copilotSkills,
  copilotMcp,
  copilotWorkspaceMcp,
  isResourceMethodUnavailable,
  mcpSnapshot,
  safeResourceError,
  SessionResourceError,
  ResourceReads,
  skillsSnapshot,
  unavailableMcp,
  unavailableSkills,
} from './session-resources.js'
import { readCopilotResource, type CopilotResourceClient } from './session-resource-transport.js'
import {
  composerHoldsText,
  isTerminalAgentWorking,
  isTerminalDesktopInstallPrompt,
  isTerminalOverlay,
  isEventBackedTerminalPermission,
  isTerminalFolderTrustPermission,
  isTerminalSessionInUseConflict,
  terminalInputReady,
  isTerminalSessionInUsePrompt,
  isTerminalVisiblyIdle,
  terminalMayBeWaitingForBackgroundShells,
  terminalWorkIsOnlyBackgroundShells,
  terminalDraftMayBeBesideBackgroundShells,
  terminalHoldsQueuedText,
  terminalCommandOutput,
  terminalFormReplyBudget,
  TmuxTerminalSessionController,
  TerminalFormReplyError,
  TerminalApprovalDeliveryUncertain,
  TERMINAL_PLAN_REQUEST_PREFIX,
  terminalOnlyApproval,
  assertTerminalMessageFits,
  asDrawn,
  typedText,
  stripAnsi,
  type BackgroundShellsEvidence,
  type RelaunchRuntime,
  type SubmitKey,
  type TerminalFormStep,
  type TerminalApprovalRequest,
  type TerminalPlanObservation,
  type TerminalPlanRequest,
  type TerminalSendOptions,
  type TerminalSessionController,
} from './terminal-session.js'
import { permissionActivity, terminalApprovalPresentation } from './terminal-approval-events.js'
import { launchTmuxSocket } from './tmux-socket-routing.js'
import { buildRecoveryBrief } from './recovery-context.js'
import { silentStartupPhases, type StartupPhases } from './startup-phases.js'
import {
  windowSession, type SessionReadOptions, type TranscriptPage, type TranscriptPageQuery,
} from '../shared/transcript-window.js'

interface ActivePrompt {
  assistantMessageId: string
  /** Revoked as soon as completion is observed, before asynchronous cleanup. */
}

interface PendingSdkFollowUp {
  settled: Promise<void>
  resolve: () => void
  previousAssistantId: string
  previousCompleted: boolean
  /** Stopped while it was still being handed over, before it had a tracker. */
  stopped?: boolean
}

interface SdkFollowUpTracker {
  activate: () => void
  settleWhenIdle: () => void
  settled: Promise<void>
  settleForTeardown: () => void
  cancel: () => void
}

class TerminalDiscoveryError extends Error {
  constructor(cause: unknown) {
    super(cause instanceof Error ? cause.message : String(cause), { cause })
    this.name = 'TerminalDiscoveryError'
  }
}

class TerminalActivationSupersededError extends Error {
  readonly statusCode = 409

  constructor() {
    super('The session is reopening in a terminal')
    this.name = 'TerminalActivationSupersededError'
  }
}

type TerminalRecoveryResult = 'created' | 'existing' | 'skipped' | 'deferred'

interface DeliveryBoundary {
  accepted: boolean
  ordered?: () => void
}

interface RecoveryResendClaim extends DeliveryBoundary {
  failedAt: string
  release(): void
}

interface PendingTerminalQueueSettlement {
  dispatchId: string
  outcome: TerminalQueueOutcome | { kind: 'feedback'; command: string; before: string | undefined; handedAt: string }
  overlayOpen: boolean
  failureReason?: string
  failureMessage?: string
  retryAt: number
  retryDelay: number
  // Input refused before anything was typed goes back to the head of the queue
  // and waits for the composer again, without an error.
  quiet?: boolean
  // `/model <id>` starts no turn, whatever the background shells' footer shows.
  startsNoTurn?: true
}

type UserInputHandler = NonNullable<SessionConfig['onUserInputRequest']>
type UserInputRequest = Parameters<UserInputHandler>[0]
type UserInputResponse = Awaited<ReturnType<UserInputHandler>>
type ElicitationHandler = NonNullable<SessionConfig['onElicitationRequest']>
type ElicitationContext = Parameters<ElicitationHandler>[0]

interface PendingSdkPermission {
  sessionId: string
  resolve: (result: PermissionRequestResult) => void
}

interface PendingSdkUserInput {
  sessionId: string
  providerRequestId?: string
  resolve: (response: UserInputResponse) => void
}

interface PendingSdkElicitation {
  sessionId: string
  resolve: (response: ElicitationResult) => void
}

// Unlike the SDK's ElicitationResult, an accepted reply comes from a validated
// form, so none of its values is undefined; this is the shape a reply persists.
type ElicitationReply = Omit<ElicitationResult, 'content'> & {
  content?: Record<string, UserInputFieldValue>
}

type SdkReplyChoice =
  | { kind: 'permission'; optionId: string }
  | {
      kind: 'input'
      action: NonNullable<UserInputReplyInput['action']>
      response: UserInputResponse
    }
  | { kind: 'elicitation'; response: ElicitationReply }

interface AcceptedSdkReply {
  sessionId: string
  choice: SdkReplyChoice
  promptId?: string
  completion?: Promise<SessionDetail>
  terminal?: boolean
}

interface TerminalFormContinuation {
  input: UserInputReplyInput
  request: PendingUserInput
  content: string
  dismissed: boolean
  dismissalError: TerminalFormReplyError
  sendError?: TerminalFormReplyError | SubmissionError
  // Set the moment the terminal accepts the answer, so a retry after a later
  // failure only finishes the bookkeeping and never types it again.
  delivered?: boolean
  // Answering a card that outlived its form; a retry re-clears that card.
  stale?: boolean
}

// A retained form answer typed as an ordinary message. Readiness is checked
// under the terminal's send lock, so it is refused rather than steered into a
// turn or draft that appeared after the stale card was inspected.
interface TerminalAnswerDelivery {
  onAccepted: () => void
}

export interface CopilotSessionLike {
  sessionId: string
  on(handler: (event: SessionEvent) => void): () => void
  send?(options: { prompt: string; mode: 'immediate' }): Promise<string>
  sendAndWait(
    content: string,
    timeout?: number,
  ): Promise<AssistantMessageEvent | undefined>
  getEvents(): Promise<SessionEvent[]>
  abort(): Promise<void>
  disconnect(): Promise<void>
  /** Synchronous owner flag from the pinned SDK; missing means a plan reply cannot be verified. */
  _isDisconnected?(): boolean
  rpc: {
    commands: Pick<
      CopilotSession['rpc']['commands'],
      'list' | 'invoke' | 'enqueue'
    >
    tasks?: CopilotTasksApi
    skills?: Pick<CopilotSession['rpc']['skills'], 'list'>
    mcp?: Pick<CopilotSession['rpc']['mcp'], 'list'>
    name: Pick<CopilotSession['rpc']['name'], 'set'>
    model: Pick<CopilotSession['rpc']['model'], 'getCurrent' | 'switchTo'>
    mode: Pick<CopilotSession['rpc']['mode'], 'set'>
    ui?: Pick<CopilotSession['rpc']['ui'], 'ephemeralQuery'>
    permissions?: Pick<
      CopilotSession['rpc']['permissions'],
      'pendingRequests' | 'handlePendingPermissionRequest'
    >
  }
}

interface SdkBackgroundTaskRoster {
  listed: CopilotTaskInfo[] | undefined
  owns: () => boolean
}

interface SdkBackgroundTaskSync {
  owner: CopilotSessionLike | undefined
  roster: Promise<SdkBackgroundTaskRoster>
  rosterPending: boolean
  replayRoster: boolean
  panel?: Promise<BackgroundTaskSnapshot>
}

export interface CopilotClientLike extends CopilotResourceClient {
  start(): Promise<void>
  stop(): Promise<Error[]>
  getStatus?: CopilotClient['getStatus']
  getAuthStatus?: CopilotClient['getAuthStatus']
  retireMissingSession?: CopilotSdkMissingSessionRetirement['retireMissingSession']
  createSession(config: SessionConfig): Promise<CopilotSessionLike>
  resumeSession(
    sessionId: string,
    config: ResumeSessionConfig,
  ): Promise<CopilotSessionLike>
  listSessions(): Promise<SessionMetadata[]>
  deleteSession(sessionId: string): Promise<void>
  rpc: Pick<CopilotClient['rpc'], 'commands'> & {
    models: Pick<CopilotClient['rpc']['models'], 'list'>
    skills?: Pick<CopilotClient['rpc']['skills'], 'discover'>
    mcp?: Pick<CopilotClient['rpc']['mcp'], 'discover'>
    sessions?: Pick<CopilotClient['rpc']['sessions'], 'fork'>
  }
}

type ExternalCommandCatalog = Awaited<
  ReturnType<CopilotSessionLike['rpc']['commands']['list']>
>['commands']

interface ModelPromptLimits {
  default?: number
  long?: number
  maximum?: number
  /** The model offers the long context tier, as the dialog's choices do. */
  longContext?: boolean
}

type ContextTier = 'default' | 'long_context'

/**
 * A model's window on a tier. A model with a long tier has no standard window
 * in its overall maximum; a model with one window has it as its maximum.
 */
function windowOf(limits: ModelPromptLimits, tier: string | undefined): number | undefined {
  if (tier === 'long_context') return limits.long || limits.maximum
  return limits.longContext ? limits.default : limits.default || limits.maximum
}

/** A log event that sets the session's model and settings. */
interface RuntimeSettingsStep {
  at: number
  kind: 'session.start' | 'session.resume' | 'session.model_change' | 'session.mode_changed'
  model?: string
  mode?: string
  /** `null` is a model change to no effort; left out, none was given. */
  effort?: string | null
  /** `null` when nobody chose one: `/model`, or a launch without `--context`. */
  tier?: ContextTier | null
  /** A model change `/model` made, so a tier left out is the one it gives. */
  slash?: boolean
}

interface CreationRuntime {
  model: string
  reasoningEffort?: RuntimeReasoningEffort
  contextTier: 'default' | 'long_context'
  contextTokenLimit?: number
  contextEstimated: true
}

function isRuntimeReasoningEffort(
  value: unknown,
): value is RuntimeReasoningEffort {
  return (
    value === 'low' ||
    value === 'medium' ||
    value === 'high' ||
    value === 'xhigh' ||
    value === 'max'
  )
}

/** The terminal refused the text itself, so waiting for it to be idle would not help. */
function terminalRefusedText(error: unknown): boolean {
  const status = error && typeof error === 'object' ? Reflect.get(error, 'statusCode') : undefined
  return status === 413 || status === 422
}

function terminalAnswerRefused(cause?: unknown): Error {
  return Object.assign(new Error(
    'The terminal is no longer idle at an empty prompt, so the answer was not sent. The question is still open; try again once the terminal is idle.',
  ), { statusCode: 409, uncertainDelivery: false, ...(cause === undefined ? {} : { cause }) })
}

/**
 * A lifecycle change refused because of what the session is doing. Left
 * without a status, the refusal reached the reader -- through the hub too --
 * as "Unexpected server error", which says nothing about what to do next.
 */
function lifecycleRefusal(
  message: string,
  reasonCode: string,
  statusCode = 409,
  cause?: unknown,
): Error {
  return Object.assign(
    new Error(message, cause === undefined ? undefined : { cause }),
    { statusCode, reasonCode },
  )
}

/** Terminal input refused before typing anything for want of a composer. */
function isTerminalNotReadyRefusal(error: unknown): boolean {
  const reason = error && typeof error === 'object'
    ? Reflect.get(error, 'reasonCode')
    : undefined
  return Boolean(
    error &&
      typeof error === 'object' &&
      (reason === 'terminal-not-ready.steer' || reason === 'terminal-not-ready.queue') &&
      Reflect.get(error, 'uncertainDelivery') === false,
  )
}

// Upper bound on the read-only stale-card probe within a reply's budget.
const STALE_FORM_PROBE_MS = 5_000

function isUncertainDelivery(error: unknown): boolean {
  // The value, not the key. A refusal that says delivery was definite carries
  // the mark too, and reading its presence as doubt turned "this was not sent"
  // into "this may have been sent" for every producer honest enough to say so.
  return deliveryUncertaintyFromError(error) === true
}

// The watcher's pass over every session, and how often a session's event log
// is checked for something new between passes.
const TRANSCRIPT_POLL_MS = 750
// How long a terminal queue may stay at rest on an idle session before the
// watcher sends its head itself (#1130).
const QUEUE_AT_REST_MS = 1_500
const TERMINAL_PERMISSION_ACK_MS = 3_000

interface TerminalPermissionReplyState {
  requestId: string
  expiresAt: number
  repliedAt: string
  reconcilingProviderRequestId?: string
  eventBackedStop?: true
  projectedPermissions?: {
    requestIds: readonly string[]
    status?: SessionStatus
    log?: { count: number; firstId?: string; lastId?: string }
  }
}
const TRANSCRIPT_WAKE_MS = 100
const TRANSCRIPT_SYNC_CONCURRENCY = 4
// A session whose changes keep coming is taken in again no sooner than this
// many times what taking them in last cost, within the two intervals above.
// Cheap sessions are seen within a wake; costly ones keep the watcher's
// pace, so busy sessions cannot take over the process.
const TRANSCRIPT_PACE_COST_FACTOR = 8
// How long a message handed to a terminal is watched for in its event log.
const TRANSCRIPT_ECHO_WAIT_MS = 5_000
const TERMINAL_HANDOFF_START_TIMEOUT_MS = 60_000
// A message sent at an idle prompt is logged within a second of its key, and
// a stop can be logged between the key's time and the key: a stop drops a
// queue delivery only on a read begun this long after it.
const TERMINAL_DROP_SETTLE_MS = 2_000
const SDK_ROSTER_RETRY_MS = 250
const SDK_ROSTER_RETRY_MAX_MS = 5_000
const TERMINAL_STEER_RETRY_MS = 250
// A folder's terminal command catalog needs a temporary SDK session to read.
// It is fresh for a minute, then served while one background read replaces
// it, and after ten minutes a request waits for a new read.
const COMMAND_CATALOG_FRESH_MS = 60_000
const COMMAND_CATALOG_MAX_AGE_MS = 10 * 60_000
// A failed terminal queue claim backs off up to this long.
const TERMINAL_QUEUE_RETRY_MAX_MS = 60_000
// A head waiting for Copilot's prompt looks again at least this often, so it
// goes in soon after the prompt is back, however long the wait was.
const TERMINAL_COMPOSER_RETRY_MAX_MS = 5_000
// Longer than Copilot takes to redraw its prompt or to start: a pane empty or
// unreadable for this long is something the reader has to look at.
const TERMINAL_COMPOSER_UNREADABLE_GRACE_MS = 30_000

const QUEUE_REOPEN_MESSAGE = 'Reopen the session to resume queued delivery.'
const TERMINAL_QUEUE_OVERLAY_MESSAGE =
  'Close the full-screen view in the terminal to deliver queued messages.'
const TERMINAL_QUEUE_UNREADABLE_MESSAGE =
  'Copilot\'s prompt has not appeared in the terminal. Check the terminal to deliver queued messages.'

function sessionInUseQueueMessage(pane: string): string {
  return isTerminalSessionInUsePrompt(pane)
    ? 'Copilot says this session is already in use. Choose Resume anyway in the permission card to deliver queued messages.'
    : 'Copilot says this session is already in use by another client or application. Close it there to deliver queued messages.'
}

/**
 * Whether a pane holding Copilot's prompt back shows nothing known to: no
 * full-screen view, no work and no wait for background shells or agents.
 */
function terminalComposerUnreadable(pane: string): boolean {
  return !isTerminalOverlay(pane) && !isTerminalAgentWorking(pane) &&
    !/waiting for background (?:shells|agents)/i.test(pane)
}

const sessionInUseMessage =
  'Copilot says this session is already in use. Choose Resume anyway or Go back in the permission card.'
const passiveSessionInUseMessage =
  'Copilot says this session is already in use by another client or application. Close or resume it there before sending here.'

function sessionInUseConflictMessage(pane: string): string {
  return isTerminalSessionInUsePrompt(pane)
    ? sessionInUseMessage
    : passiveSessionInUseMessage
}

class RuntimeConfigurationError extends Error {
  // Configuration guards fail before launch or runtime mutation, including 503s.
  readonly uncertainDelivery = false

  constructor(
    message: string,
    readonly statusCode: number,
    options?: ErrorOptions,
  ) {
    super(message, options)
    this.name = 'RuntimeConfigurationError'
  }
}

const runtimeEventTypes = new Set<SessionEvent['type']>([
  'session.start',
  'session.resume',
  'session.model_change',
  'session.mode_changed',
  'session.permissions_changed',
  'session.usage_info',
  'assistant.message',
  'tool.execution_start',
])
const sessionIdPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

async function removeCopilotSessionFiles(sessionId: string): Promise<void> {
  if (!sessionIdPattern.test(sessionId)) {
    return
  }
  const copilotHome =
    process.env.COPILOT_HOME?.trim() ||
    path.join(process.env.HOME || process.cwd(), '.copilot')
  await rm(path.join(copilotHome, 'session-state', sessionId), {
    recursive: true,
    force: true,
  })
}

export interface AgentServiceEvents {
  event: [event: ServerEvent]
}

function activityKind(data: unknown): ActivityKind {
  const normalizedToolName = (stringValue(recordValue(data).toolName) || 'tool')
    .toLowerCase()
    .replaceAll('-', '_')
  if (normalizedToolName === 'skill') {
    return 'skill'
  }
  if (normalizedToolName === 'task') {
    return 'agent'
  }
  return 'tool'
}

function activityDuration(startedAt: string, completedAt: string): number | undefined {
  const start = Date.parse(startedAt)
  const end = Date.parse(completedAt)
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) {
    return undefined
  }
  return end - start
}

function activityResult(data: unknown, success: boolean): string | undefined {
  const tool = recordValue(data)
  const result = recordValue(tool.result)
  const resultContent =
    previewText(result.detailedContent, true) ||
    previewText(result.content, true) ||
    previewText(result.output, true) ||
    previewText(result.message, true) ||
    previewText(tool.result, true)
  const error = previewText(tool.error, true) ||
    previewText(recordValue(tool.error).message, true)
  const text = success ? resultContent : error || resultContent
  if (text) {
    return success ? text : `Error: ${text}`
  }
  return success ? undefined : 'Error: tool failed; inspect the session log'
}

/** The longest start of `text` that fits in `limit` bytes of UTF-8. */
function utf8Prefix(text: string, limit: number): string {
  let bytes = 0
  let index = 0
  while (index < text.length) {
    const code = text.codePointAt(index) ?? 0
    const size = code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4
    if (bytes + size > limit) break
    bytes += size
    index += code > 0xffff ? 2 : 1
  }
  return text.slice(0, index)
}

/** One whole text of a call as plain text, cut to the detail limit. */
function activityDetailText(value: unknown): ActivityDetailText | undefined {
  if (typeof value !== 'string') return undefined
  const text = stripAnsi(value)
    .replaceAll('\0', '')
    .replaceAll('\r\n', '\n')
    .trimEnd()
  if (!text.trim()) return undefined
  const originalBytes = Buffer.byteLength(text, 'utf8')
  return originalBytes <= ACTIVITY_DETAIL_TEXT_LIMIT_BYTES
    ? { text, truncated: false, originalBytes }
    : {
        text: utf8Prefix(text, ACTIVITY_DETAIL_TEXT_LIMIT_BYTES),
        truncated: true,
        originalBytes,
      }
}

function activityDetailArguments(value: unknown): ActivityDetailArguments | undefined {
  const formatted = (
    format: ActivityDetailArguments['format'],
    text: ActivityDetailText | undefined,
  ): ActivityDetailArguments | undefined => (text ? { format, ...text } : undefined)
  if (value === undefined || value === null) return undefined
  if (typeof value === 'string') return formatted('text', activityDetailText(value))
  const command = activityDetailText(recordValue(value).command)
  if (command) return { format: 'command', ...command }
  if (typeof value === 'object' && Object.keys(value).length === 0) return undefined
  return formatted('json', activityDetailText(JSON.stringify(value, null, 2)))
}

/**
 * Events that end every call still running, as failed: the transcript fails
 * its rows at them, so a call one cut short is failed here too rather than
 * running for ever.
 */
const CALL_ENDING_FAILURES = new Set<string>(['abort', 'session.error', 'session.shutdown'])

/**
 * A tool call's complete detail from its session's events: the whole
 * arguments, output and error, where a transcript row keeps only a preview.
 */
export function activityDetailFromEvents(
  events: readonly SessionEvent[],
  toolCallId: string,
): ActivityDetail | undefined {
  let start: SessionEvent | undefined
  let completion: SessionEvent | undefined
  let cutShort = false
  for (const event of events) {
    if (start && completion) break
    if (
      event.type !== 'tool.execution_start' &&
      event.type !== 'tool.execution_complete'
    ) {
      cutShort ||= start !== undefined && CALL_ENDING_FAILURES.has(event.type)
      continue
    }
    if (recordValue(event.data).toolCallId !== toolCallId) continue
    if (event.type === 'tool.execution_start') start ??= event
    else completion ??= event
  }
  if (!start && !completion) return undefined
  const tool = recordValue(start?.data)
  const toolName = stringValue(tool.toolName) || 'tool'
  const mcp = mcpIdentity(tool, toolName)
  const finished = recordValue(completion?.data)
  const result = recordValue(finished.result)
  const startedAt = start?.timestamp
  const completedAt = completion?.timestamp
  const durationMs =
    startedAt && completedAt ? activityDuration(startedAt, completedAt) : undefined
  const argumentsDetail = activityDetailArguments(tool.arguments)
  const resultText =
    activityDetailText(result.detailedContent) ||
    activityDetailText(result.content) ||
    activityDetailText(result.output) ||
    activityDetailText(result.message) ||
    activityDetailText(finished.result)
  const errorText =
    activityDetailText(finished.error) ||
    activityDetailText(recordValue(finished.error).message)
  return {
    toolCallId,
    toolName,
    ...(mcp.isMcp && mcp.serverName ? { mcpServerName: mcp.serverName } : {}),
    ...(mcp.isMcp && mcp.toolName ? { mcpToolName: mcp.toolName } : {}),
    kind: activityKind(tool),
    status: completion
      ? finished.success === true ? 'completed' : 'failed'
      : cutShort ? 'failed' : 'running',
    ...(startedAt ? { startedAt } : {}),
    ...(completedAt ? { completedAt } : {}),
    ...(durationMs === undefined ? {} : { durationMs }),
    ...(argumentsDetail ? { arguments: argumentsDetail } : {}),
    ...(resultText ? { result: resultText } : {}),
    ...(errorText ? { error: errorText } : {}),
  }
}

interface ActivityToolStart {
  kind: ActivityKind
  parentToolCallId?: string
  toolCallId: string
}

interface LiveTaskCompletion {
  assistantMessageId?: string
  canonicalSummary?: string
  completionAccepted?: boolean
  completedAt?: string
  completionEventReceived?: boolean
  fallbackSummary?: string
  toolCallId: string
}

function taskCompletionAccepted(event: SessionEvent): boolean {
  if (event.type !== 'session.task_complete') {
    return false
  }
  return (
    event.data.success !== false &&
    event.data.outcome !== 'continue' &&
    event.data.outcome !== 'blocked'
  )
}

function isActivityGroupKind(kind: ActivityKind | undefined): boolean {
  return kind === 'skill' || kind === 'agent'
}

function activityGroupIdFor(
  parentToolCallId: string | undefined,
  agentId: string | undefined,
  toolStartsByCallId: Pick<ReadonlyMap<string, ActivityToolStart>, 'get'>,
  subagentParentsByAgentId: Pick<ReadonlyMap<string, string>, 'get'>,
): string | undefined {
  const candidateParents = [
    parentToolCallId,
    agentId ? subagentParentsByAgentId.get(agentId) : undefined,
  ].filter((value, index, values): value is string =>
    Boolean(value) && values.indexOf(value) === index,
  )
  for (const candidate of candidateParents) {
    const visited = new Set<string>()
    let parentToolCallIdToCheck: string | undefined = candidate
    while (parentToolCallIdToCheck && !visited.has(parentToolCallIdToCheck)) {
      visited.add(parentToolCallIdToCheck)
      const parent = toolStartsByCallId.get(parentToolCallIdToCheck)
      if (!parent) {
        break
      }
      if (isActivityGroupKind(parent.kind)) {
        return `tool:${parent.toolCallId}`
      }
      parentToolCallIdToCheck = parent.parentToolCallId
    }
  }
  return undefined
}

/** A transcript projection that takes in its log a few events at a time. */
export interface TranscriptBuilder {
  /** Takes in events that follow every event applied so far. */
  apply(events: readonly SessionEvent[]): void
  /**
   * The transcript as of the events applied so far. Its rows are frozen, and
   * one that has not changed since the previous call is that call's row again,
   * so a snapshot of a long history copies only what changed.
   */
  messages(): ChatMessage[]
}

/** Provider-owned events, shared by tmux/discovery and SDK history hydration. */
export function messagesFromHistory(events: readonly SessionEvent[]): ChatMessage[] {
  const builder = createTranscriptBuilder()
  builder.apply(events)
  return builder.messages()
}

/** The transcript an Ask record quotes: the session's own, without its subagents' prompts or replies. */
export function sideQuestionTranscript(events: readonly SessionEvent[]): ChatMessage[] {
  return messagesFromHistory(events.filter(foreground))
}

/** A row as handed out: a frozen copy the builder never changes afterwards. */
function publishedMessage(message: ChatMessage): ChatMessage {
  const copy = { ...message }
  // The only nested value the builder writes.
  if (message.taskCompletion) {
    copy.taskCompletion = Object.freeze({ ...message.taskCompletion })
  }
  return Object.freeze(copy)
}

/**
 * `messagesFromHistory` as state that persists between calls, so a growing log
 * costs only its new events. Applying a log in any number of pieces gives the
 * same transcript as applying it whole.
 */
export function createTranscriptBuilder(): TranscriptBuilder {
  const messages: ChatMessage[] = []
  const taskCompletionSummaries = new Map<string, string>()
  const pendingTaskCompletions = new Map<
    string,
    {
      activityContent: string
      completedAt: string
      fallbackSummary?: string
      message: ChatMessage
      startedAt: string
      toolCallId: string
    }
  >()
  const toolStartsByCallId = new Map<
    string,
    ActivityToolStart
  >()
  const subagentParentsByAgentId = new Map<string, string>()
  // A row's group is read from what each call and agent was started as, and a
  // start logged after the row can change it. The starts every grouping
  // consulted are remembered, so the rows are regrouped only when a later
  // start changes one of those.
  const groupedRows: Array<{
    message: ChatMessage
    parentToolCallId?: string
    agentId?: string
  }> = []
  const consultedCalls = new Set<string>()
  const consultedAgents = new Set<string>()
  let regroup = false
  const consultedStarts = {
    get: (toolCallId: string) => {
      consultedCalls.add(toolCallId)
      return toolStartsByCallId.get(toolCallId)
    },
  }
  const consultedParents = {
    get: (agentId: string) => {
      consultedAgents.add(agentId)
      return subagentParentsByAgentId.get(agentId)
    },
  }
  const activityGroupId = (
    parentToolCallId: string | undefined,
    agentId: string | undefined,
  ): string | undefined =>
    activityGroupIdFor(parentToolCallId, agentId, consultedStarts, consultedParents)
  // Every running activity, and the first message for each ID, so neither
  // finishing activities nor completing a tool rescans the whole transcript.
  // Long histories otherwise cost time quadratic in their length.
  const runningActivities = new Set<ChatMessage>()
  const messagesById = new Map<string, ChatMessage>()
  // What the last snapshot handed out, where each row sits, and the rows
  // changed since.
  let published: ChatMessage[] = []
  const positions = new Map<ChatMessage, number>()
  const changed = new Set<ChatMessage>()
  const append = (message: ChatMessage) => {
    positions.set(message, messages.length)
    messages.push(message)
    if (!messagesById.has(message.id)) messagesById.set(message.id, message)
    if (message.role === 'activity' && message.activityStatus === 'running') {
      runningActivities.add(message)
    }
  }
  const finishRunningActivities = (
    activityStatus: 'completed' | 'failed' = 'completed',
  ) => {
    for (const message of runningActivities) {
      message.activityStatus = activityStatus
      changed.add(message)
    }
    runningActivities.clear()
  }
  const renderTaskCompletion = (
    message: ChatMessage,
    toolCallId: string,
    summary: string,
    completedAt: string,
    finishActivities = true,
  ) => {
    if (finishActivities) {
      finishRunningActivities()
    }
    message.role = 'assistant'
    message.content = summary
    message.createdAt = completedAt
    message.activityStatus = undefined
    message.taskCompletion = {
      source: 'root-task-complete',
      toolCallId,
      completedAt,
    }
    changed.add(message)
  }
  const apply = (events: readonly SessionEvent[]): void => {
    for (const event of events) {
      if (event.type === 'tool.execution_start') {
        const start: ActivityToolStart = {
          kind: activityKind(event.data),
          parentToolCallId: stringValue(
            recordValue(event.data).parentToolCallId,
          ),
          toolCallId: event.data.toolCallId,
        }
        const previous = toolStartsByCallId.get(start.toolCallId)
        regroup ||= consultedCalls.has(start.toolCallId) && (
          previous?.kind !== start.kind ||
          previous.parentToolCallId !== start.parentToolCallId
        )
        toolStartsByCallId.set(start.toolCallId, start)
      } else if (event.type === 'subagent.started' && event.agentId) {
        regroup ||= consultedAgents.has(event.agentId) &&
          subagentParentsByAgentId.get(event.agentId) !== event.data.toolCallId
        subagentParentsByAgentId.set(event.agentId, event.data.toolCallId)
      }
    }
    for (const event of events) {
      if (event.type === 'user.message') {
        const content = transcriptUserContent(event)
        if (content === undefined) continue
        pendingTaskCompletions.clear()
        if (content) {
          finishRunningActivities()
          append({
            id: event.id,
            role: 'user',
            content,
            createdAt: event.timestamp,
            deliveryConfirmed: true,
          })
        }
        continue
      }
      if (event.type === 'assistant.message' && !eventAgentId(event)) {
        const content = event.data.content.trim()
        if (content) {
          finishRunningActivities()
          append({
            id: event.data.messageId || event.id,
            role: 'assistant',
            content,
            createdAt: event.timestamp,
          })
        }
        continue
      }
      if (event.type === 'tool.execution_start') {
        const toolCallId = event.data.toolCallId
        const toolName = event.data.toolName
          .toLowerCase()
          .replaceAll('-', '_')
        if (toolName === 'task_complete' && !eventAgentId(event)) {
          const summary = stringValue(
            recordValue(event.data.arguments).summary,
          )?.trim()
          taskCompletionSummaries.set(toolCallId, summary || '')
        }
        const parentToolCallId = stringValue(
          recordValue(event.data).parentToolCallId,
        )
        const message: ChatMessage = {
          id: `tool:${toolCallId}`,
          role: 'activity',
          content: toolActivityContent(event.data),
          createdAt: event.timestamp,
          activityStatus: 'running',
          activityKind: activityKind(event.data),
          activityGroupId: activityGroupId(parentToolCallId, event.agentId),
        }
        append(message)
        groupedRows.push({ message, parentToolCallId, agentId: event.agentId })
        continue
      }
      if (event.type === 'tool.execution_complete') {
        const toolCallId = event.data.toolCallId
        const message = messagesById.get(`tool:${toolCallId}`)
        if (message) {
          runningActivities.delete(message)
          changed.add(message)
          message.activityStatus = event.data.success ? 'completed' : 'failed'
          const resultContent = activityResult(event.data, event.data.success)
          const duration = activityDuration(message.createdAt, event.timestamp)
          if (resultContent) {
            message.activityResult = resultContent
          }
          if (duration !== undefined) {
            message.activityDurationMs = duration
          }
          if (event.data.success && taskCompletionSummaries.has(toolCallId)) {
            const fallbackSummary =
              taskCompletionSummaries.get(toolCallId) || undefined
            if (fallbackSummary) {
              finishRunningActivities()
            }
            pendingTaskCompletions.set(event.id, {
              activityContent: message.content,
              completedAt: event.timestamp,
              fallbackSummary,
              message,
              startedAt: message.createdAt,
              toolCallId,
            })
            if (fallbackSummary) {
              renderTaskCompletion(
                message,
                toolCallId,
                fallbackSummary,
                event.timestamp,
              )
            }
          }
        }
      }
      if (event.type === 'session.task_complete' && !eventAgentId(event)) {
        const completionEventId =
          event.parentId && pendingTaskCompletions.has(event.parentId)
            ? event.parentId
          : pendingTaskCompletions.size === 1
            ? pendingTaskCompletions.keys().next().value
            : undefined
        const completion = completionEventId
          ? pendingTaskCompletions.get(completionEventId)
          : undefined
        const summary =
          event.data.summary?.trim() || completion?.fallbackSummary
        if (completion && summary && taskCompletionAccepted(event)) {
          renderTaskCompletion(
            completion.message,
            completion.toolCallId,
            summary,
            completion.completedAt,
            !completion.fallbackSummary,
          )
        } else if (completion?.fallbackSummary) {
          completion.message.role = 'activity'
          completion.message.content = completion.activityContent
          completion.message.createdAt = completion.startedAt
          completion.message.activityStatus = 'completed'
          delete completion.message.taskCompletion
          changed.add(completion.message)
        }
        if (completionEventId) {
          pendingTaskCompletions.delete(completionEventId)
        }
      }
      if (
        event.type === 'assistant.turn_end' ||
        event.type === 'session.idle' ||
        event.type === 'abort' ||
        event.type === 'session.error' ||
        event.type === 'session.shutdown'
      ) {
        if (!eventAgentId(event)) {
          pendingTaskCompletions.clear()
        }
        finishRunningActivities(
          event.type === 'abort' ||
            event.type === 'session.error' ||
            event.type === 'session.shutdown'
            ? 'failed'
            : 'completed',
        )
      }
    }
    if (regroup) {
      regroup = false
      for (const row of groupedRows) {
        const groupId = activityGroupId(row.parentToolCallId, row.agentId)
        if (row.message.activityGroupId !== groupId) {
          row.message.activityGroupId = groupId
          changed.add(row.message)
        }
      }
    }
  }
  const snapshot = (): ChatMessage[] => {
    const next = published.slice()
    for (const message of changed) {
      const position = positions.get(message)
      if (position !== undefined && position < published.length) {
        next[position] = publishedMessage(message)
      }
    }
    for (let position = published.length; position < messages.length; position += 1) {
      next.push(publishedMessage(messages[position]))
    }
    changed.clear()
    published = next
    return next.slice()
  }
  return { apply, messages: snapshot }
}

// Projections kept for this many tmux sessions at once, as for parsed logs.
const MAX_EVENT_PROJECTIONS = 16

/** A user message or a stop, as a queue delivery's key is judged by it. */
interface KeyMark {
  /** Its place in the log. */
  index: number
  kind: 'message' | 'stop'
  /** The message's or stop's log event ID. */
  id?: string
  /** A stop that ended the process (shutdown or resume), not an abort. */
  ended?: boolean
  /** A resume: Copilot writes it only with the next input after a relaunch. */
  resume?: boolean
  /** A digest of the message's text, as `deliveredTextDigest` takes it. */
  text?: string
  steering?: boolean
  continuation?: boolean
}

/**
 * What a tmux session's event log projects to, kept between reads so a growing
 * log costs only its new events. It holds no copy of the events themselves.
 */
export class SessionEventProjection {
  private firstId?: string
  private lastId?: string
  private count = 0
  // Whether the events taken in begin at the log's own start: not behind
  // records carried from before a window, nor with the start out of it.
  private fromLogStart = false
  // The place of the first event of the contiguous part, after any the
  // reader carried from before its window.
  private contiguousStart?: number
  private readonly backgroundTasks = createBackgroundTaskProjector({ assumeBackground: true })
  private readonly transcript = createTranscriptBuilder()
  private readonly question = createPendingUserInputTracker()
  // An empty-response notice is judged by the tasks as of the notice itself,
  // so the tasks are kept in step with the status: see `takeIn`.
  private readonly lifecycle = createStatusTracker(() =>
    this.backgroundTasks.tasks(Infinity).some(isLiveTask))
  private readonly runtimeTracker = createRuntimeTracker()
  private readonly pendingTerminalPermissions = new Set<string>()
  private cwd?: string
  private changedFolder = false
  private latestTurnEvidence = -Infinity
  private latestCompletion?: number
  // The place in the log of the last root turn completion, or of Copilot
  // shutting down or resuming, either of which ends a turn.
  private lastEndIndex = -1
  // Every user message not sent by an agent, and every stop, in log order.
  private readonly keyMarks: KeyMark[] = []
  private readonly messageIndexById = new Map<string, number>()
  // Where the event a queue delivery is placed after was found, searched once
  // through what was taken in, as events are only appended.
  private keyPlace?: { id: string; searched: number; index?: number }

  /**
   * `previous` is the projection this one replaces as the log's window moved:
   * the background agents it still had working or idle are taken over, so
   * their ending is still seen once their start is out of the window.
   */
  constructor(readonly metadataStart = 0, private previous?: SessionEventProjection) {}

  /**
   * Whether `events` continue the log taken in so far: the same first event,
   * no fewer events, and the last one taken in still in its place. A log
   * rewritten, shrunk or replaced does not, and is projected afresh.
   */
  continues(events: readonly SessionEvent[]): boolean {
    if (this.count === 0) return true
    return Boolean(this.firstId && this.lastId) &&
      this.count <= events.length &&
      events[0]?.id === this.firstId &&
      events[this.count - 1]?.id === this.lastId
  }

  /** Takes in the events that follow those already taken in. */
  takeIn(events: readonly SessionEvent[]): void {
    if (events.length <= this.count) return
    const appended = events.slice(this.count)
    this.transcript.apply(appended)
    this.runtimeTracker.apply(appended, Math.max(0, this.metadataStart - this.count))
    const from = Math.max(this.metadataStart, this.count)
    if (this.count === 0) {
      this.firstId = events[0]?.id
      this.fromLogStart = contiguousLogStart(events) === 0 && events[0]?.type === 'session.start'
    }
    const previous = this.previous
    this.previous = undefined
    // Seeded behind what the reader carried from before the window, which the
    // previous projection had already taken in, and only when the window still
    // holds that projection's last event: past a gap the agents may have ended.
    const seedAt = Math.max(from, contiguousLogStart(events))
    if (previous?.lastId && !this.fromLogStart && events.slice(seedAt).some(({ id }) => id === previous.lastId)) {
      this.applySplit(events, from, seedAt)
      this.backgroundTasks.seed(previous.backgroundTasks.agents())
      this.applySplit(events, seedAt, events.length)
    } else {
      this.applySplit(events, from, events.length)
    }
    if (this.contiguousStart === undefined) {
      const start = contiguousLogStart(events)
      if (start < events.length) this.contiguousStart = start
    }
    this.count = events.length
    this.lastId = events[events.length - 1]?.id
  }

  // Split after each empty-response notice, so the status reads the tasks
  // as of the notice rather than as of the end of what was appended.
  private applySplit(events: readonly SessionEvent[], from: number, to: number): void {
    let start = from
    for (let index = start; index < to; index += 1) {
      if (!isEmptyResponseNotice(events[index])) continue
      this.apply(events.slice(start, index + 1), start)
      start = index + 1
    }
    if (start < to) this.apply(events.slice(start, to), start)
  }

  private apply(events: readonly SessionEvent[], offset: number): void {
    this.backgroundTasks.apply(events)
    this.question.apply(events)
    this.lifecycle.apply(events)
    for (const [position, event] of events.entries()) {
      const index = offset + position
      if (event.type === 'session.start' || event.type === 'session.resume' || isForegroundCompletionEvent(event)) {
        this.pendingTerminalPermissions.clear()
      } else if (event.type === 'permission.requested' && event.data.requestId && !event.data.resolvedByHook) {
        this.pendingTerminalPermissions.add(event.data.requestId)
      } else if (event.type === 'permission.completed') {
        this.pendingTerminalPermissions.delete(event.data.requestId)
      }
      // Only the root session's events: an agent's abort or end never bears on
      // the root's turn, its queue or a delivery.
      if (eventAgentId(event)) continue
      if (event.type === 'session.start' || event.type === 'session.resume') {
        this.cwd = stringValue(recordValue(recordValue(event.data).context).cwd) || this.cwd
      } else if (event.type === 'session.context_changed') {
        this.cwd = stringValue(recordValue(event.data).cwd) || this.cwd
        this.changedFolder = true
      }
      if (event.type === 'user.message' || event.type === 'assistant.turn_start' || event.type === 'assistant.turn_end') {
        const time = Date.parse(event.timestamp)
        if (Number.isFinite(time)) this.latestTurnEvidence = Math.max(this.latestTurnEvidence, time)
      }
      // Copilot's own queue dies with a stop or with the process.
      if (event.type === 'abort' || event.type === 'session.shutdown' || event.type === 'session.resume') {
        this.keyMarks.push({
          index, kind: 'stop', id: event.id, ended: event.type !== 'abort',
          ...(event.type === 'session.resume' ? { resume: true } : {}),
        })
      } else if (event.type === 'user.message') {
        const shown = transcriptUserContent(event)
        if (shown !== undefined) {
          const data = recordValue(event.data)
          this.keyMarks.push({
            index, kind: 'message', id: event.id,
            text: deliveredTextDigest(event.data.content),
            steering: data.delivery === 'steering', continuation: data.isAutopilotContinuation === true,
          })
          if (event.id) this.messageIndexById.set(event.id, index)
        }
      }
      if (isForegroundCompletionEvent(event) || event.type === 'session.resume') {
        this.lastEndIndex = index
      }
      if (isForegroundCompletionEvent(event)) {
        const time = Date.parse(event.timestamp)
        if (
          !Number.isNaN(time) &&
          (this.latestCompletion === undefined || time > this.latestCompletion)
        ) {
          this.latestCompletion = time
        }
      }
    }
  }

  tasks(limit?: number): BackgroundTask[] {
    return this.backgroundTasks.tasks(limit)
  }

  messages(): ChatMessage[] {
    return this.transcript.messages()
  }

  pendingUserInput(): PendingUserInput | undefined {
    return this.question.pending()
  }

  terminalPermissionRequestIds(): readonly string[] {
    return [...this.pendingTerminalPermissions]
  }

  status(): SessionStatus {
    return this.lifecycle.status()
  }

  /** As `runtimeInfoFromEvents`, for the events taken in so far. */
  runtime(): RuntimeProjection {
    return this.runtimeTracker.runtime()
  }

  /** As `workingDirectoryFromEvents`. */
  workingDirectory(fallback: string | undefined): string | undefined {
    return this.cwd || fallback
  }

  /** As `contextChangedInEvents`. */
  contextChanged(): boolean {
    return this.changedFolder
  }

  /** As `foregroundCompletedSince`. */
  foregroundCompletedSince(time: number): boolean {
    return this.latestCompletion !== undefined && this.latestCompletion >= time
  }

  foregroundTurnRecordedSince(time: number): boolean {
    return this.latestTurnEvidence >= time
  }

  /**
   * The place of the event `id` in the contiguous part of `events`, which this
   * projection took in: everything logged after it follows it there. '' names
   * an empty log, before every event of a log read from its start. Unknown
   * once the window moved past it; by place, never by time.
   */
  placeOf(id: string, events: readonly SessionEvent[]): number | undefined {
    if (id === '') return this.fromLogStart ? -1 : undefined
    if (this.keyPlace?.id !== id) this.keyPlace = { id, searched: this.contiguousStart ?? events.length }
    const found = this.keyPlace
    while (found.index === undefined && found.searched < Math.min(events.length, this.count)) {
      if (events[found.searched].id === id) found.index = found.searched
      found.searched += 1
    }
    return found.index
  }

  /** The user messages and stops logged after the log's `index`th event, in log order. */
  marksAfter(index: number): KeyMark[] {
    let low = 0
    let high = this.keyMarks.length
    while (low < high) {
      const middle = (low + high) >> 1
      if (this.keyMarks[middle].index <= index) low = middle + 1
      else high = middle
    }
    return this.keyMarks.slice(low)
  }

  /** The user messages and stops in the contiguous part of the log. */
  contiguousMarks(): KeyMark[] {
    return this.contiguousStart === undefined ? [] : this.marksAfter(this.contiguousStart - 1)
  }

  /** Whether a turn ended (completed, or Copilot shut down or resumed) after the log's `index`th event. */
  endedAfter(index: number): boolean {
    return this.lastEndIndex > index
  }

  /** The place in the log of the user message with the event ID `id`, if it is still there. */
  messageLoggedAs(id: string): number | undefined {
    return this.messageIndexById.get(id)
  }

  /**
   * Whether a turn ended in the contiguous part of the log. The records the
   * reader carried in front of it never count.
   */
  endedInContiguousPart(): boolean {
    return this.contiguousStart !== undefined && this.lastEndIndex >= this.contiguousStart
  }

  /** Whether the read log has a part after the records carried in front of it. */
  hasContiguousPart(): boolean {
    return this.contiguousStart !== undefined
  }
}

/**
 * A digest of a message's text as Copilot logs it: as drawn, composed
 * canonically, without control (but tab and line feed), format and variation
 * characters, as Copilot drops a vertical tab, with each run of whitespace one
 * space or, holding a line break, one line break, and trimmed, as Copilot
 * logs a tab as four spaces and trims. `a b` and `ab` differ.
 */
function deliveredTextDigest(content: string): string {
  const text = asDrawn(typedText(content)).normalize('NFC')
    .replace(/(?![\t\n])[\p{Cc}\p{Cf}\p{Variation_Selector}]/gu, '')
    .replace(/\s*\n\s*/gu, '\n')
    .replace(/\s+/gu, (run) => run.includes('\n') ? run : ' ')
    .trim()
  return createHash('sha256').update(text).digest('base64')
}

/**
 * How one event after a queue delivery's key bears on it. Its message started
 * only if it is our text, after either key; never one an agent sent (never
 * kept), an autopilot continuation, or, behind Ctrl+Q, a steer. A stop or the
 * process ending drops it with Copilot's own queue.
 */
function afterKey(mark: KeyMark, handoff: TerminalHandoff, own: string): 'started' | 'dropped' | undefined {
  if (mark.kind === 'stop') return 'dropped'
  return candidateMessage(mark, handoff) && mark.text === own ? 'started' : undefined
}

/** A message that may be a queue delivery's: not an autopilot continuation, nor, behind Ctrl+Q, a steer. */
function candidateMessage(mark: KeyMark, handoff: TerminalHandoff): boolean {
  return mark.kind === 'message' && !mark.continuation && !(handoff.submitKey === 'queue' && mark.steering)
}

/**
 * A queue delivery is decided by the first event that bears on it after the
 * last one logged before it was typed, by place in the log, never by time. A
 * stop is overruled by a later message with exactly our text before the
 * process typed into ends, as what was logged between that read and the key
 * counts as after it. Only when the log could not be read before the key does
 * time count: our text logged at or after the dispatch.
 */
function deliveryOutcome(
  projection: SessionEventProjection,
  handoff: TerminalHandoff,
  events: readonly SessionEvent[],
): { kind: 'started' | 'dropped'; index: number; id?: string; ended?: boolean } | undefined {
  if (handoff.submitKey === undefined) return undefined
  const own = deliveredTextDigest(handoff.content)
  const ours = (mark: KeyMark) => candidateMessage(mark, handoff) && mark.text === own
  if (handoff.keyAfter === undefined) {
    // The log couldn't be read before the key: our text counts only if it
    // was logged at or after the dispatch.
    const dispatchedAt = Date.parse(handoff.dispatchedAt)
    const ran = projection.contiguousMarks().find((mark) =>
      ours(mark) && Date.parse(events[mark.index]?.timestamp ?? '') >= dispatchedAt)
    return ran && { kind: 'started', index: ran.index, id: ran.id }
  }
  const place = projection.placeOf(handoff.keyAfter, events)
  if (place === undefined) {
    // The window moved past the key: everything in its contiguous part came
    // after it, but what came first is gone, so only our own text is evidence.
    const ran = projection.contiguousMarks().find(ours)
    return ran && { kind: 'started', index: ran.index, id: ran.id }
  }
  const marks = projection.marksAfter(place)
  for (const [index, mark] of marks.entries()) {
    const outcome = afterKey(mark, handoff, own)
    if (outcome === 'started') return { kind: 'started', index: mark.index, id: mark.id }
    if (outcome === 'dropped') {
      // Our text overrules the stop only until the process typed into ends:
      // the same text typed again after that is a new message.
      const rest = marks.slice(index)
      const end = rest.findIndex((next, at) => endsProcess(next, at, rest))
      const ran = rest.slice(1, end === -1 ? undefined : end).find(ours)
      return ran
        ? { kind: 'started', index: ran.index, id: ran.id }
        : { kind: 'dropped', index: mark.index, id: mark.id, ended: end !== -1 }
    }
  }
  return undefined
}

/**
 * Whether a stop after a key ended the process typed into. A resume that no
 * shutdown after the key preceded is that process's own: Copilot relaunched
 * with --resume writes it only with the next input, so our message can still
 * follow it in a later read. It waits the settle as an abort does.
 */
function endsProcess(mark: KeyMark, index: number, marks: readonly KeyMark[]): boolean {
  if (mark.kind !== 'stop' || !mark.ended) return false
  return !mark.resume || marks.slice(0, index).some((before) => before.kind === 'stop' && before.ended && !before.resume)
}

/**
 * Whether a handoff's message started a turn. A queue delivery counts only by
 * its own message after its key, which no turn begun before it can have, or
 * by its start kept once seen.
 */
function handoffStarted(
  projection: SessionEventProjection,
  handoff: TerminalHandoff,
  events: readonly SessionEvent[],
): boolean {
  return handoff.submitKey === undefined
    ? projection.foregroundTurnRecordedSince(Date.parse(handoff.dispatchedAt))
    : handoff.startedEventId !== undefined || deliveryOutcome(projection, handoff, events)?.kind === 'started'
}

/**
 * A queue delivery is finished by a root turn completion, or Copilot shutting
 * down or resuming, logged after the message that confirmed it, by place in
 * the log. A confirmed message is found by its kept event ID, never read again
 * as an outcome a later repeat of its text could take; once it has left the
 * log's contiguous part, every event there came after it, and the records
 * carried in front of it never count but to tell that no root turn is open,
 * which with nothing waiting finishes it too.
 */
function handoffFinished(
  projection: SessionEventProjection,
  handoff: TerminalHandoff,
  events: readonly SessionEvent[],
): boolean {
  if (handoff.startedEventId !== undefined) {
    const echo = projection.messageLoggedAs(handoff.startedEventId)
    if (echo !== undefined) return projection.endedAfter(echo)
    // Its turn may have ended before the window too: no root turn open (the
    // reader carries lifecycle events in front of it) and nothing waiting.
    // A log that briefly reads empty finishes nothing.
    return projection.endedInContiguousPart() || (projection.hasContiguousPart() &&
      projection.status() !== 'waiting' && !foregroundTurnOpen(events, projection.metadataStart))
  }
  const outcome = deliveryOutcome(projection, handoff, events)
  return outcome?.kind === 'started' && projection.endedAfter(outcome.index)
}

/** `pendingUserInputFromEvents` that takes in its log a few events at a time. */
export interface PendingUserInputTracker {
  /** Takes in events that follow every event applied so far. */
  apply(events: readonly SessionEvent[]): void
  /** The question still waiting as of the events applied so far, as a copy. */
  pending(): PendingUserInput | undefined
}

export function pendingUserInputFromEvents(
  events: readonly SessionEvent[],
): PendingUserInput | undefined {
  const tracker = createPendingUserInputTracker()
  tracker.apply(events)
  return tracker.pending()
}

export function createPendingUserInputTracker(): PendingUserInputTracker {
  const pendingInputFromTool = (
    toolCallIdValue: unknown,
    toolNameValue: unknown,
    argumentsValue: unknown,
  ):
    | {
        toolCallId: string
        input: PendingUserInput
      }
    | undefined => {
    const toolCallId = stringValue(toolCallIdValue)
    const toolName = (stringValue(toolNameValue) || '')
      .toLowerCase()
      .replaceAll('-', '_')
    if (!toolCallId || toolName !== 'ask_user') {
      return undefined
    }
    const argumentsRecord = recordValue(argumentsValue)
    const question =
      (
        stringValue(argumentsRecord.question) ||
        stringValue(argumentsRecord.message) ||
        ''
      ).trim()
    if (!question) {
      return undefined
    }
    const choices = Array.isArray(argumentsRecord.choices)
      ? argumentsRecord.choices.flatMap((choice) =>
          typeof choice === 'string' && choice.trim()
            ? [choice.trim()]
            : [],
        )
      : []
    const form = userInputFormFromSchema(argumentsRecord.requestedSchema)
    return {
      toolCallId,
      input: {
        requestId: `persisted-user-input:${toolCallId}`,
        question,
        choices,
        allowFreeform:
          form
            ? false
            : typeof argumentsRecord.allowFreeform === 'boolean'
              ? argumentsRecord.allowFreeform
              : true,
        ...(form ? { form } : {}),
      },
    }
  }

  let pending:
    | {
        toolCallId: string
        input: PendingUserInput
      }
    | undefined
  return {
    apply(events) {
      for (const event of events) {
        if (eventAgentId(event)) {
          continue
        }
        if (event.type === 'user.message') {
          pending = undefined
          continue
        }
        if (event.type === 'assistant.message') {
          const toolRequests = recordValue(event.data).toolRequests
          if (Array.isArray(toolRequests)) {
            for (const requestValue of toolRequests) {
              const request = recordValue(requestValue)
              const next = pendingInputFromTool(
                request.toolCallId,
                request.name || request.toolName,
                request.arguments,
              )
              if (next) {
                pending = next
              }
            }
          }
          continue
        }
        if (event.type === 'tool.execution_start') {
          const data = recordValue(event.data)
          const next = pendingInputFromTool(
            data.toolCallId,
            data.toolName,
            data.arguments,
          )
          if (next) {
            pending = next
          }
          continue
        }
        if (
          event.type === 'tool.execution_complete' &&
          pending?.toolCallId === stringValue(recordValue(event.data).toolCallId)
        ) {
          pending = undefined
        } else if (
          event.type === 'abort' ||
          event.type === 'session.error' ||
          event.type === 'session.shutdown'
        ) {
          pending = undefined
        }
      }
    },
    pending() {
      return pending && structuredClone(pending.input)
    },
  }
}

/**
 * Turns an answered form into the moves that fill the agent's own form.
 * Anything that cannot be mapped confidently returns undefined, so the caller
 * falls back to cancelling the prompt and answering in a message rather than
 * submitting a value the user did not choose.
 */
export function terminalFormSteps(
  form: UserInputForm,
  values: Record<string, UserInputFieldValue>,
): TerminalFormStep[] | undefined {
  const steps: TerminalFormStep[] = []
  for (const field of form.fields) {
    const value = values[field.name]
    if (field.type === 'array') {
      const options = field.options
      if (!options || options.length === 0) {
        return undefined
      }
      const chosen = Array.isArray(value) ? value.map(String) : undefined
      if (!chosen) {
        return undefined
      }
      const wanted = new Set(chosen)
      if (
        [...wanted].some(
          (entry) => !options.some((option) => String(option.value) === entry),
        )
      ) {
        // The reader picked something this checklist does not offer, so the
        // rows cannot be walked with any confidence about where they are.
        return undefined
      }
      // What the reader chose, as rows. Which of them have to be pressed
      // depends on what the checklist is showing, which only the screen knows.
      const selected: number[] = []
      options.forEach((option, index) => {
        if (wanted.has(String(option.value))) {
          selected.push(index)
        }
      })
      steps.push({
        kind: 'checklist',
        // The CLI adds a freeform row under the options, as it does for a
        // single-choice list, and it is one of the rows on screen.
        optionCount: options.length + 1,
        selected,
      })
      continue
    }
    if (field.type === 'boolean') {
      if (typeof value !== 'boolean') {
        return undefined
      }
      // The agent lists Yes, No, then a freeform row.
      steps.push({ kind: 'select', optionCount: 3, index: value ? 0 : 1 })
      continue
    }
    const options = field.options
    if (options && options.length > 0) {
      const index = options.findIndex((option) => option.value === value)
      if (index < 0) {
        return undefined
      }
      steps.push({
        kind: 'select',
        optionCount: options.length + 1,
        index,
      })
      continue
    }
    if (value !== undefined && typeof value !== 'string' && typeof value !== 'number') {
      return undefined
    }
    steps.push({ kind: 'text', value: value === undefined ? '' : String(value) })
  }
  return steps.length === form.fields.length ? steps : undefined
}

/**
 * A cancelled prompt leaves the agent without its answer, so the reply spells
 * out every field it asked for instead of sending an opaque JSON blob.
 */
function persistedFormAnswer(
  request: PendingUserInput,
  values: Record<string, UserInputFieldValue>,
): string {
  const lines = (request.form?.fields || []).map((field) => {
    const value = values[field.name]
    const rendered = Array.isArray(value)
      ? value.join(', ')
      : value === undefined
        ? ''
        : String(value)
    return `- ${field.name}: ${rendered}`
  })
  return [
    'Answering the question you just asked, from the Agentic Remote app:',
    ...lines,
  ].join('\n')
}

/**
 * A user message as the transcript shows it: undefined for one an agent sent,
 * empty for skill or system context, otherwise its text.
 */
function transcriptUserContent(event: Extract<SessionEvent, { type: 'user.message' }>): string | undefined {
  return stringValue(recordValue(event.data).source)?.startsWith('agent-')
    ? undefined
    : visibleUserContent(event.data.content)
}

function visibleUserContent(content: string): string {
  const direct = content.trim()
  if (direct) {
    return direct.startsWith('<skill-context') ||
      direct.startsWith('<system_reminder')
      ? ''
      : direct
  }
  return ''
}

function readableToolName(value: string): string {
  return value
    .replace(/^github-mcp-server-/, 'GitHub · ')
    .replaceAll('_', ' ')
    .replaceAll('-', ' ')
    .replace(/\b\w/g, (character) => character.toUpperCase())
}

function readableMcpServerName(value: string): string {
  const label = readableToolName(
    value
      .replace(/^mcp:/i, '')
      .replace(/(?:-mcp)?-server$/i, ''),
  )
  return label === 'Github' ? 'GitHub' : label
}

function sameToolLabel(left: string, right: string): boolean {
  return left.replace(/[^a-z0-9]/gi, '').toLowerCase() ===
    right.replace(/[^a-z0-9]/gi, '').toLowerCase()
}

function previewText(value: unknown, multiline = false): string | undefined {
  if (typeof value !== 'string') {
    return undefined
  }
  const normalized = stripAnsi(value).replaceAll('\0', '').trim()
  if (!normalized) {
    return undefined
  }
  const preview = multiline
    ? normalized
        .split(/\r?\n/)
        .slice(0, 3)
        .map((line) => line.trim())
        .join('\n')
    : normalized.replace(/\s+/g, ' ')
  return preview.length > 320 ? `${preview.slice(0, 319)}…` : preview
}

/** Whether a call went to an MCP server, and which server and tool it named. */
function mcpIdentity(
  tool: Record<string, unknown>,
  toolName: string,
): { isMcp: boolean; serverName?: string; toolName?: string } {
  const serverName = previewText(tool.mcpServerName)
  const mcpToolName = previewText(tool.mcpToolName)
  const inferred = toolName
    .replace(/^mcp:/i, '')
    .match(/^(.+?)-mcp-server-(.+)$/i)
  return {
    isMcp:
      Boolean(serverName || mcpToolName || inferred) || /^mcp:/i.test(toolName),
    serverName: serverName || inferred?.[1],
    toolName: mcpToolName || inferred?.[2],
  }
}

function toolActivityContent(data: unknown): string {
  const tool = recordValue(data)
  const toolName = stringValue(tool.toolName) || 'tool'
  const argumentsValue = recordValue(tool.arguments)
  const toolDescription = recordValue(tool.toolDescription)
  const normalizedToolName = toolName.toLowerCase().replaceAll('-', '_')
  const rawToolName = toolName.replace(/^mcp:/i, '')
  const mcp = mcpIdentity(tool, toolName)
  const skillName =
    normalizedToolName === 'skill'
      ? previewText(argumentsValue.skill) || previewText(argumentsValue.name)
      : undefined
  // A background agent keeps the turn open long after the parent's last
  // message, so its row has to name the agent instead of reading like an
  // ordinary finished tool call.
  const agentType =
    normalizedToolName === 'task'
      ? previewText(argumentsValue.agent_type) ||
        previewText(argumentsValue.name)
      : undefined
  const description =
    previewText(tool.toolTitle) ||
    previewText(toolDescription.description) ||
    previewText(argumentsValue.description) ||
    previewText(argumentsValue.message)
  const command = previewText(argumentsValue.command, true)
  const detail =
    normalizedToolName === 'skill' || normalizedToolName === 'task'
      ? undefined
      : command ||
        previewText(argumentsValue.path) ||
        previewText(argumentsValue.file_path) ||
        previewText(argumentsValue.query) ||
        previewText(argumentsValue.pattern) ||
        previewText(argumentsValue.url) ||
        previewText(argumentsValue.agent_type) ||
        previewText(argumentsValue.name)
  const baseTitle = mcp.isMcp
    ? [
        'MCP',
        mcp.serverName ? readableMcpServerName(mcp.serverName) : undefined,
        mcp.toolName
          ? readableToolName(mcp.toolName)
          : readableToolName(rawToolName),
      ]
        .filter(Boolean)
        .join(' · ')
    : agentType
      ? 'Agent'
      : readableToolName(toolName)
  const titleDescription =
    description &&
    (mcp.isMcp
      ? !sameToolLabel(description, mcp.toolName || toolName)
      : true)
      ? ` · ${description}`
      : ''
  const title = `${baseTitle}${
    skillName
      ? ` (${skillName})${titleDescription}`
      : agentType
        ? ` (${agentType})${titleDescription}`
        : titleDescription
  }`
  if (!detail) {
    return title
  }
  const commandLike = /(?:bash|shell|powershell)/i.test(toolName)
  return `${title}\n${commandLike ? `$ ${detail}` : detail}`
}

// A slash command's name, and its argument kept exactly as it was written
// after the one whitespace character that separates them.
function slashCommandParts(command: string): { name: string; argument: string } {
  const body = command.slice(1)
  const name = body.split(/\s+/, 1)[0] ?? ''
  return { name, argument: body.slice(name.length).replace(/^\s/, '') }
}

// The command as it is typed: the name, then one space and the argument.
function typedSlashCommand(name: string, argument: string): string {
  return `/${name}${argument ? ` ${argument}` : ''}`
}

function commandShortcut(value: string): string {
  const parts = value.split(/[-_]/)
  return parts.length > 1
    ? parts
    .map((part) => part[0] || '')
    .join('')
    .toLowerCase()
    : ''
}

const foregroundLifecycleEvents = new Set<SessionEvent['type']>([
  'assistant.turn_start',
  'permission.requested',
  'permission.completed',
  'session.error',
  'assistant.turn_end',
  'session.idle',
  'abort',
  'session.shutdown',
])

function eventAgentId(event: SessionEvent): string | undefined {
  return (
    stringValue(event.agentId) ||
    stringValue(recordValue(event.data).agentId)
  )
}

/** Copilot's own process starting or resuming the session; an agent's start or resume is not. */
function rootProcessStart(event: SessionEvent): boolean {
  return (event.type === 'session.start' || event.type === 'session.resume') && !eventAgentId(event)
}

function isForegroundLifecycleEvent(event: SessionEvent): boolean {
  return !eventAgentId(event) && foregroundLifecycleEvents.has(event.type)
}

function hasUnresolvedPermissionEvent(events: SessionEvent[]): boolean {
  const pending = new Set<string>()
  for (const event of events) {
    if (event.type !== 'permission.requested' && event.type !== 'permission.completed') {
      continue
    }
    const requestId = stringValue(recordValue(event.data).requestId)
    if (!requestId) continue
    if (event.type === 'permission.requested') pending.add(requestId)
    else pending.delete(requestId)
  }
  return pending.size > 0
}

function hasOtherPendingTerminalPermission(events: readonly SessionEvent[], answeredRequestId: string): boolean {
  const completed = new Set<string>()
  for (let index = events.length - 1; index >= 0; index -= 1) {
    const event = events[index]
    if (event.type === 'session.start' || event.type === 'session.resume' || isForegroundCompletionEvent(event)) break
    if (event.type === 'permission.completed') completed.add(event.data.requestId)
    if (event.type === 'permission.requested' && !event.data.resolvedByHook &&
        event.data.requestId && event.data.requestId !== answeredRequestId &&
        !completed.has(event.data.requestId)) return true
  }
  return false
}

function isForegroundCompletionEvent(event: SessionEvent): boolean {
  return (
    isForegroundLifecycleEvent(event) &&
    (event.type === 'assistant.turn_end' ||
      event.type === 'session.idle' ||
      event.type === 'session.error' ||
      event.type === 'abort' ||
      event.type === 'session.shutdown')
  )
}

function isBackgroundTaskEvent(event: SessionEvent): boolean {
  if (
    eventAgentId(event) ||
    event.type === 'session.background_tasks_changed' ||
    event.type === 'subagent.started' ||
    event.type === 'subagent.completed' ||
    event.type === 'subagent.failed'
  ) {
    return true
  }
  if (event.type !== 'system.notification') {
    return false
  }
  const data = recordValue(event.data)
  const kind = recordValue(data.kind)
  return [
    'agent_idle',
    'agent_completed',
    'shell_completed',
    'shell_detached_completed',
  ].includes(stringValue(kind.type) || '')
}

// Copilot's notice for a turn that ended without a word, matched in full so
// any other error, including the longer "No response was returned because
// ... exceed this model's context budget", stays visible.
const EMPTY_RESPONSE_NOTICE = 'No response was returned. Send your message again to retry.'

function isEmptyResponseNotice(event: SessionEvent): boolean {
  if (event.type !== 'session.error') return false
  const data = recordValue(event.data)
  return data.errorType === 'query' && data.message === EMPTY_RESPONSE_NOTICE
}

function isLiveTask(task: BackgroundTask): boolean {
  return task.status === 'running' || task.status === 'queued'
}

/** `statusFromEvents` that takes in its log a few events at a time. */
export interface StatusTracker {
  /** Takes in events that follow every event applied so far. */
  apply(events: readonly SessionEvent[]): void
  /**
   * The status as of the events applied so far. `tasksLiveAt` answers whether
   * background tasks were running as of an event, for a tracker that could
   * not ask as it took that event in.
   */
  status(tasksLiveAt?: (index: number) => boolean): SessionStatus
}

export function statusFromEvents(events: readonly SessionEvent[]): SessionStatus {
  const tracker = createStatusTracker()
  tracker.apply(events)
  return tracker.status((index) =>
    backgroundTasksFromEvents(events.slice(0, index + 1), {
      assumeBackground: true,
      limit: Infinity,
    }).some(isLiveTask))
}

/**
 * `tasksLive`, when given, answers whether background tasks are running as of
 * the event being taken in. A projection that keeps its tasks in step with the
 * tracker passes it, so an empty-response notice is judged as it is taken in.
 */
export function createStatusTracker(tasksLive?: () => boolean): StatusTracker {
  let status: SessionStatus = 'idle'
  // Work a turn handed to background agents outlives the turn itself, so the
  // agents still running are tracked separately from it.
  const workingAgents = new Set<string>()
  // Set while the latest foreground event is Copilot's empty-response notice:
  // where it is, whether background agents were working when it came, and
  // whether background tasks were, if that was asked then.
  let emptyResponse:
    | { index: number; agentsWorking: boolean; tasksLive?: boolean }
    | undefined
  let applied = 0
  return {
    apply(events) {
      for (const event of events) {
        const index = applied
        applied += 1
        if (rootProcessStart(event)) {
          workingAgents.clear()
          status = 'idle'
          emptyResponse = undefined
          continue
        }
        if (!isForegroundLifecycleEvent(event)) {
          const agentId = eventAgentId(event)
          if (agentId) {
            if (event.type === 'subagent.started') {
              workingAgents.add(agentId)
            } else if (
              event.type === 'subagent.completed' ||
              event.type === 'subagent.failed'
            ) {
              // Failing ends an agent just as completing does. Tracking only the
              // completions would leave a failed agent working for good, and the
              // session running with it.
              workingAgents.delete(agentId)
            }
          }
          continue
        }
        emptyResponse = isEmptyResponseNotice(event)
          ? {
              index,
              agentsWorking: workingAgents.size > 0,
              ...(workingAgents.size === 0 && tasksLive
                ? { tasksLive: tasksLive() }
                : {}),
            }
          : undefined
        switch (event.type) {
          case 'assistant.turn_start':
            status = 'running'
            break
          case 'permission.requested':
            status = 'waiting'
            break
          case 'permission.completed':
            status = 'running'
            break
          case 'session.error':
            status = 'error'
            break
          case 'assistant.turn_end':
          case 'session.idle':
            status = 'idle'
            break
          case 'abort':
          case 'session.shutdown':
            // Nothing outlives the session ending, so agents it was waiting on
            // are not still working.
            workingAgents.clear()
            status = 'idle'
            break
        }
      }
    },
    status(tasksLiveAt) {
      let current = status
      if (
        current === 'error' &&
        emptyResponse &&
        (emptyResponse.agentsWorking ||
          (emptyResponse.tasksLive ?? tasksLiveAt?.(emptyResponse.index) ?? false))
      ) {
        // A steer typed over a foreground command makes Copilot move the command
        // to the background and tell the model to wait for it, so the turn that
        // reads the steer often returns nothing. The work it waits on finishing
        // starts the turn that answers, so this is the session waiting on its
        // background work, as when the turn says so in words. Decided as of the
        // notice: judged afresh, it would flash back to an error in the moment
        // between that work finishing and the next turn starting.
        current = 'idle'
      }
      // A turn that handed its work to background agents and then ended has not
      // finished it. Reporting the session as idle offers it for the next prompt
      // and calls the work done while it is still going on.
      return current === 'idle' && workingAgents.size > 0 ? 'running' : current
    },
  }
}

/**
 * Whether the CLI is in a turn of its own, by its event log rather than by
 * anything it draws. Background agents do not count: the prompt is back with
 * the person while they run. A process that started or resumed since closes
 * whatever the previous one left open.
 */
export function foregroundTurnOpen(events: readonly SessionEvent[], start = 0): boolean {
  for (let index = events.length - 1; index >= start; index -= 1) {
    const event = events[index]
    if (rootProcessStart(event)) {
      return false
    }
    if (isForegroundLifecycleEvent(event)) {
      return (
        event.type === 'assistant.turn_start' ||
        event.type === 'permission.completed'
      )
    }
  }
  return false
}

/**
 * What the event log says of the work a finished turn left behind: whether
 * the turn is over with no background agent running, which would hold queued
 * text, and whether a background shell is still running. Every task counts,
 * not only the panel's newest: a woken agent keeps its first start, and
 * shells started since can push it out of that list while it works.
 */
function backgroundShellsEvidence(
  tasks: readonly BackgroundTask[],
  status: SessionStatus,
): BackgroundShellsEvidence {
  const live = tasks.filter(isLiveTask)
  return {
    turnOver: status === 'idle' && !live.some((task) => task.type === 'agent'),
    shellsRunning: live.some((task) => task.type === 'shell'),
  }
}

/** The log's work a Ctrl+Q delivery waits for. Copilot waits for an attached shell, never for a detached one. */
function attachedWork(projection: SessionEventProjection): BackgroundShellsEvidence {
  return backgroundShellsEvidence(projection.tasks(Infinity).filter((task) => task.attachmentMode !== 'detached'), 'idle')
}

function recordValue(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object'
    ? (value as Record<string, unknown>)
    : {}
}

function stringValue(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value : undefined
}

function agentMode(value: unknown): AgentMode | undefined {
  return value === 'interactive' || value === 'plan' || value === 'autopilot'
    ? value
    : undefined
}

function numberValue(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined
}

function contextTextLength(value: unknown): number {
  if (typeof value === 'string') {
    return value.length
  }
  if (Array.isArray(value)) {
    return value.reduce((total, entry) => total + contextTextLength(entry), 0)
  }
  if (value && typeof value === 'object') {
    const content = (value as Record<string, unknown>).content
    return content === undefined ? 0 : contextTextLength(content)
  }
  return 0
}

function eventContextLength(event: SessionEvent): number {
  const data = recordValue(event.data)
  if (event.type === 'user.message') {
    const source = stringValue(data.source)
    return source?.startsWith('agent-')
      ? 0
      : contextTextLength(data.content)
  }

  if (event.type === 'assistant.message') {
    return eventAgentId(event) ? 0 : contextTextLength(data.content)
  }
  if (event.type === 'tool.execution_complete') {
    return eventAgentId(event) ? 0 : contextTextLength(data.result)
  }
  return 0
}

/** The session's own working folder, as the log last named it. */
export function workingDirectoryFromEvents(
  events: readonly SessionEvent[],
  fallback?: string,
): string | undefined {
  let cwd = fallback
  for (const event of events) {
    if (eventAgentId(event)) {
      continue
    }
    const data = recordValue(event.data)
    if (event.type === 'session.start' || event.type === 'session.resume') {
      cwd = stringValue(recordValue(data.context).cwd) || cwd
    } else if (event.type === 'session.context_changed') {
      cwd = stringValue(data.cwd) || cwd
    }
  }
  return cwd
}

/** Whether the session itself, not one of its agents, changed folder. */
export function contextChangedInEvents(events: readonly SessionEvent[]): boolean {
  return events.some(
    (event) =>
      event.type === 'session.context_changed' &&
      !eventAgentId(event),
  )
}

/** Whether the foreground finished a turn at or after `time`. */
export function foregroundCompletedSince(
  events: readonly SessionEvent[],
  time: number,
): boolean {
  return events.some(
    (event) =>
      Date.parse(event.timestamp) >= time &&
      isForegroundCompletionEvent(event),
  )
}

/**
 * The context the log adds up to: the last successful compaction's summary,
 * or else the last compaction started, and everything said since, kept up as
 * the log goes by.
 */
function createContextEstimate() {
  let total = 0
  let sinceStart = 0
  let sinceCompleted = 0
  let lastStart: Record<string, unknown> | undefined
  let completedTokens: number | undefined
  return {
    add(event: SessionEvent): void {
      const length = eventContextLength(event)
      total += length
      sinceStart += length
      sinceCompleted += length
      if (event.type === 'session.compaction_start') {
        lastStart = recordValue(event.data)
        sinceStart = 0
      } else if (
        event.type === 'session.compaction_complete' &&
        recordValue(event.data).success === true
      ) {
        // Counted from the compaction started before it.
        const startData = recordValue(lastStart)
        completedTokens =
          (numberValue(startData.systemTokens) || 0) +
          (numberValue(startData.toolDefinitionsTokens) || 0) +
          Math.ceil(contextTextLength(recordValue(event.data).summaryContent) / 4)
        sinceCompleted = 0
      }
    },
    estimate(): number | undefined {
      let baselineTokens = 0
      let addedCharacters = total
      if (completedTokens !== undefined) {
        baselineTokens = completedTokens
        addedCharacters = sinceCompleted
      } else if (lastStart) {
        baselineTokens =
          (numberValue(lastStart.systemTokens) || 0) +
          (numberValue(lastStart.conversationTokens) || 0) +
          (numberValue(lastStart.toolDefinitionsTokens) || 0)
        addedCharacters = sinceStart
      }
      const estimate = baselineTokens + Math.ceil(addedCharacters / 4)
      return estimate > 0 ? estimate : undefined
    },
  }
}

/** The runtime a log gives, over what was stored before it. */
export type RuntimeProjection = (
  previous: SessionRuntimeInfo | undefined,
  modelLimits?: ReadonlyMap<string, ModelPromptLimits>,
  estimateContext?: boolean,
) => SessionRuntimeInfo | undefined

/** `runtimeInfoFromEvents` that takes in its log a few events at a time. */
export interface RuntimeTracker {
  /** Takes in events that follow every event applied so far. */
  apply(events: readonly SessionEvent[], metadataStart?: number): void
  /**
   * The runtime as of the events applied so far, unaffected by any applied
   * later: a caller that waits before using it still gets what it read.
   */
  runtime(): RuntimeProjection
}

export function runtimeInfoFromEvents(
  events: readonly SessionEvent[],
  previous: SessionRuntimeInfo | undefined,
  modelLimits: ReadonlyMap<string, ModelPromptLimits> = new Map(),
  estimateContext = true,
): SessionRuntimeInfo | undefined {
  return runtimeProjectionFromEvents(events)(previous, modelLimits, estimateContext)
}

function runtimeProjectionFromEvents(events: readonly SessionEvent[], metadataStart = 0): RuntimeProjection {
  const tracker = createRuntimeTracker()
  tracker.apply(events, metadataStart)
  return tracker.runtime()
}

/**
 * What a relaunched Copilot starts on: the session's runtime, which a `/model`
 * typed in it may have moved on from its command line. Copilot's settings
 * events leave out an effort or tier the session doesn't have, so once the
 * model is known a missing one is none; only a runtime without a model keeps
 * the command line's flags. A mode it doesn't know keeps its flag.
 */
function relaunchRuntime(runtime: SessionRuntimeInfo | undefined): RelaunchRuntime | undefined {
  const tier = runtime?.contextTier
  const mode = agentMode(runtime?.mode)
  const effort = isRuntimeReasoningEffort(runtime?.reasoningEffort) ? runtime.reasoningEffort : undefined
  const knownTier = tier === 'default' || tier === 'long_context' ? tier : undefined
  const known: RelaunchRuntime = {
    ...(runtime?.model
      ? { model: runtime.model, reasoningEffort: effort ?? null, contextTier: knownTier ?? null }
      : {
          ...(effort ? { reasoningEffort: effort } : {}),
          ...(knownTier ? { contextTier: knownTier } : {}),
        }),
    ...(mode ? { mode } : {}),
  }
  return Object.keys(known).length ? known : undefined
}

export function createRuntimeTracker(): RuntimeTracker {
  // Which fields the log set, and the last value it gave each. An event that
  // gives nothing keeps what came before it, the stored runtime included.
  const set = {
    allowAllPermissions: false,
  }
  const last: Pick<
    SessionRuntimeInfo,
    | 'allowAllPermissions'
    | 'contextTokens'
    | 'contextTokenLimit'
  > = {}
  let exactContext = false
  // The settings events, folded over the stored runtime when it is read, and
  // the last message's model, which counts only when none of them names one.
  const steps: RuntimeSettingsStep[] = []
  let message: { at: number; model: string } | undefined
  const context = createContextEstimate()
  return {
    apply(events, metadataStart = 0) {
      for (let index = 0; index < events.length; index += 1) {
        const event = events[index]
        // Copied fork history still occupies context, but its runtime settings
        // and usage reports describe the parent, not the running child.
        context.add(event)
        if (index < metadataStart || eventAgentId(event)) {
          continue
        }
        const data = recordValue(event.data)
        if (
          event.type === 'session.start' ||
          event.type === 'session.resume' ||
          event.type === 'session.model_change'
        ) {
          const tier = stringValue(data.contextTier)
          const effort = stringValue(data.reasoningEffort)
          const model = stringValue(
            event.type === 'session.model_change' ? data.newModel : data.selectedModel,
          ) || undefined
          const source = stringValue(data.source)
          steps.push({
            at: Date.parse(event.timestamp),
            kind: event.type,
            model,
            // Copilot leaves out the effort of a model without one: a model
            // change, or a start or resume naming its model, clears it.
            ...(effort
              ? { effort }
              : model || (event.type === 'session.model_change' && 'reasoningEffort' in data)
                ? { effort: null }
                : {}),
            tier: tier === 'default' || tier === 'long_context' ? tier : null,
            // Only `/model` (or a CLI that doesn't say) leaves the tier to the model.
            ...(event.type === 'session.model_change' && (!source || source === 'model_command')
              ? { slash: true }
              : {}),
          })
        } else if (event.type === 'session.mode_changed') {
          const mode = stringValue(data.newMode)
          if (mode) steps.push({ at: Date.parse(event.timestamp), kind: event.type, mode })
        } else if (
          event.type === 'session.permissions_changed' &&
          typeof data.allowAllPermissions === 'boolean'
        ) {
          last.allowAllPermissions = data.allowAllPermissions
          set.allowAllPermissions = true
        } else if (
          event.type === 'assistant.message' ||
          event.type === 'tool.execution_start'
        ) {
          const model = stringValue(data.model)
          if (model) message = { at: Date.parse(event.timestamp), model }
        } else if (event.type === 'session.usage_info') {
          last.contextTokens =
            numberValue(data.currentTokens) || last.contextTokens
          last.contextTokenLimit =
            numberValue(data.tokenLimit) || last.contextTokenLimit
          exactContext = true
        }
      }
    },
    runtime() {
      const logged = { ...last }
      const fields = { ...set }
      const exact = exactContext
      const settings = [...steps]
      const lastMessage = message
      const estimated = context.estimate()
      return (previous, modelLimits = new Map(), estimateContext = true) => {
        const runtime: SessionRuntimeInfo = { ...previous }
        // A configuration the hub relaunched with outranks what came before it.
        const since = previous?.configuredAt ? Date.parse(previous.configuredAt) : undefined
        const current = (at: number) => since === undefined || at >= since
        let named = false
        for (const step of settings) {
          if (!current(step.at)) continue
          if (step.mode) runtime.mode = step.mode
          if (step.kind === 'session.mode_changed') continue
          if (step.model) {
            runtime.model = step.model
            named = true
          }
          if (step.effort !== undefined) runtime.reasoningEffort = step.effort || undefined
          if (step.tier) {
            runtime.contextTier = step.tier
          } else if (step.slash && modelLimits.size) {
            // What `/model` gives: the long tier where the model offers it.
            runtime.contextTier = runtime.model && modelLimits.get(runtime.model)?.longContext
              ? 'long_context'
              : 'default'
          }
        }
        // A settings event's model, `auto` included, outranks what a message ran on.
        // `auto` picks per message, so a message's model doesn't replace it.
        if (!named && lastMessage && current(lastMessage.at) && runtime.model !== 'auto') {
          runtime.model = lastMessage.model
        }
        if (fields.allowAllPermissions) {
          runtime.allowAllPermissions = logged.allowAllPermissions
        }
        if (exact) {
          runtime.contextTokens = logged.contextTokens || runtime.contextTokens
          runtime.contextTokenLimit =
            logged.contextTokenLimit || runtime.contextTokenLimit
          runtime.contextEstimated = false
        }
        const limits = runtime.model ? modelLimits.get(runtime.model) : undefined
        if (!exact && previous?.contextEstimated !== false) {
          if (limits) runtime.contextTokenLimit = windowOf(limits, runtime.contextTier)
          else if (runtime.model && modelLimits.size) runtime.contextTokenLimit = undefined
        }

        if (
          !exact &&
          estimateContext &&
          previous?.contextEstimated !== false &&
          estimated !== undefined
        ) {
          runtime.contextTokens = estimated
          runtime.contextEstimated = true
        }
        return Object.values(runtime).some((value) => value !== undefined)
          ? runtime
          : undefined
      }
    },
  }
}

function runtimeInfoMatches(
  left: SessionRuntimeInfo | undefined,
  right: SessionRuntimeInfo,
): boolean {
  return (
    left?.model === right.model &&
    left?.reasoningEffort === right.reasoningEffort &&
    left?.contextTier === right.contextTier &&
    left?.contextTokens === right.contextTokens &&
    left?.contextTokenLimit === right.contextTokenLimit &&
    left?.contextEstimated === right.contextEstimated &&
    left?.mode === right.mode &&
    left?.allowAllPermissions === right.allowAllPermissions
  )
}

/**
 * A terminal session's stored runtime as its log is folded over. usage_info
 * never reaches a terminal's log, so its context is always the log's estimate:
 * an exact count from its SDK days doesn't stand, and without an estimate there
 * is no size rather than the old count.
 */
function terminalLogBase(runtime: SessionRuntimeInfo | undefined): SessionRuntimeInfo | undefined {
  return runtime && {
    ...runtime,
    ...(runtime.contextEstimated === false ? { contextTokens: undefined } : {}),
    contextEstimated: true,
  }
}

function isMissingSessionError(error: unknown): boolean {
  const details = recordValue(error)
  const nestedDetails = recordValue(details.error)
  const detailData = recordValue(details.data)
  const nestedData = recordValue(nestedDetails.data)
  const codes = [
    details.code,
    nestedDetails.code,
    detailData.code,
    nestedData.code,
  ].flatMap((code) =>
    typeof code === 'string' || typeof code === 'number'
      ? [String(code).toLowerCase().replaceAll(/[\s_.-]+/g, '')]
      : [],
  )
  const message =
    error instanceof Error
      ? error.message
      : stringValue(details.message) ||
        stringValue(nestedDetails.message) ||
        stringValue(detailData.message) ||
        stringValue(nestedData.message)
  const normalizedMessage = message?.toLowerCase()

  if (
    codes.some((code) =>
      code === '32601' ||
      code === 'methodnotfound' ||
      code === 'endpointnotfound',
    ) ||
    (normalizedMessage &&
      (/\b(?:method|endpoint)\s+(?:was\s+)?not found\b/.test(normalizedMessage) ||
        /\b(?:unknown|unhandled|unsupported)\s+(?:rpc\s+)?(?:method|endpoint)\b/.test(
          normalizedMessage,
        ) ||
        /\bsession\.delete\b.*\bnot supported\b/.test(normalizedMessage)))
  ) {
    return false
  }
  if (
    codes.some((code) =>
      code === 'sessionnotfound' ||
      code === 'sessiondoesnotexist' ||
      code === 'nosuchsession',
    )
  ) {
    return true
  }
  return Boolean(
    normalizedMessage &&
      (/\bsession\s+(?:not found|does not exist)\b/.test(normalizedMessage) ||
        /\bsession\s+(?:(?:with\s+)?id\s+)?["'`]?[a-z0-9-]+["'`]?\s+(?:was\s+)?(?:not found|does not exist)\b/.test(
          normalizedMessage,
        ) ||
        /\bno such session\b/.test(normalizedMessage) ||
        /\bno session (?:was )?found\b/.test(normalizedMessage)),
  )
}

function isUnsupportedBackgroundTaskError(error: unknown): boolean {
  const details = recordValue(error)
  const nestedDetails = recordValue(details.error)
  const code = details.code ?? nestedDetails.code
  if (
    code === -32601 ||
    code === '-32601' ||
    (typeof code === 'string' &&
      code.toLowerCase().replaceAll(/[\s_-]+/g, '') === 'methodnotfound')
  ) {
    return true
  }
  const message =
    error instanceof Error
      ? error.message
      : stringValue(details.message) || stringValue(nestedDetails.message)
  if (!message) {
    return false
  }
  const normalizedMessage = message.toLowerCase()
  return (
    normalizedMessage.includes('method not found') ||
    normalizedMessage.includes('methodnotfound') ||
    normalizedMessage.includes('unknown method') ||
    normalizedMessage.includes('unhandled method') ||
    normalizedMessage.includes('not supported')
  )
}

function normalizedTitle(value: string | undefined, fallback: string): string {
  const firstLine = value?.trim().split(/\r?\n/, 1)[0]?.trim() || fallback
  return firstLine.length > 72 ? `${firstLine.slice(0, 72)}…` : firstLine
}

function permissionTitle(request: PermissionRequest): string {
  // Older runtimes still send factory permissions after SDK 1.0.16 dropped the kind.
  const legacy = request as { kind: string; operation?: string; name?: string }
  if (legacy.kind === 'factory') {
    return `${legacy.operation === 'author' ? 'Author' : 'Run'} factory ${legacy.name}`
  }
  switch (request.kind) {
    case 'shell':
      return request.intention || request.fullCommandText
    case 'write':
      return request.intention || `Write ${request.fileName}`
    case 'read':
      return request.intention || `Read ${request.path}`
    case 'mcp':
      return `Use ${request.toolTitle || request.toolName}`
    case 'url':
      return request.intention || `Open ${request.url}`
    case 'memory':
      return request.subject || 'Update Copilot memory'
    case 'custom-tool':
      return request.toolDescription || `Use ${request.toolName}`
    case 'hook':
      return request.hookMessage || `Run hook for ${request.toolName}`
    case 'extension-management':
      return `Manage extension ${request.extensionName}`
    case 'extension-permission-access':
      return `Allow extension ${request.extensionName}`
  }
  return 'Permission required'
}

function recoveredPermissionTitle(request: Record<string, unknown>): string {
  return stringValue(request.intention) ||
    stringValue(request.toolTitle) ||
    stringValue(request.toolDescription) ||
    stringValue(request.hookMessage) ||
    (stringValue(request.fileName) ? `Write ${stringValue(request.fileName)}` : undefined) ||
    (stringValue(request.path) ? `Access ${stringValue(request.path)}` : undefined) ||
    (stringValue(request.url) ? `Open ${stringValue(request.url)}` : undefined) ||
    (stringValue(request.toolName) ? `Use ${stringValue(request.toolName)}` : undefined) ||
    (stringValue(request.extensionName)
      ? `Allow extension ${stringValue(request.extensionName)}`
      : undefined) ||
    'Permission required'
}

export class AgentService extends EventEmitter<AgentServiceEvents> {
  private readonly client: CopilotClientLike
  private readonly sessions = new Map<string, CopilotSessionLike>()
  private readonly sdkOwnerGenerations = new Map<string, number>()
  private readonly queuedDispatches: QueuedDispatches
  private readonly queuedPromptStops = new Map<string, () => void>()
  private readonly queuedPromptRuns = new Map<string, Promise<void>>()
  private readonly sdkPromptRuns = new Map<string, Promise<void>>()
  private readonly recoverySeedPromptRuns = new Map<string, Promise<void>>()
  private readonly recoverySeedDispatches = new Map<string, Promise<SessionDetail | undefined>>()
  private readonly pendingSessionMetadata = new Map<string, SessionEvent[]>()
  private readonly sessionCreations = new Set<Promise<void>>()
  private readonly hydratedSessions = new Set<string>()
  private readonly loadingSessions = new Map<
    string,
    Promise<CopilotSessionLike>
  >()
  private readonly hydratingSessions = new Map<string, Promise<SessionDetail>>()
  private readonly activePrompts = new Map<string, ActivePrompt>()
  private readonly pendingSdkFollowUps = new Map<
    string,
    PendingSdkFollowUp
  >()
  // Sessions whose original turn is still being awaited, and the tracker the
  // live follow-up is watching with. The turn closes the assistant of a
  // follow-up accepted while it runs; once it has returned the follow-up has
  // to close its own, and one it supersedes must stop watching.
  private readonly sdkTurnsAwaited = new Map<string, string>()
  private readonly retiredSdkPromptRuns = new Set<string>()
  private readonly sdkFollowUpTrackers = new Map<string, SdkFollowUpTracker>()
  private readonly drainingSessions = new Set<string>()
  /** Stops asked to hold, being decided, per session: the drain types nothing while any is (#1170). */
  private readonly stopping = new Map<string, number>()
  /** Old and replacement recovery tokens held by an in-flight dispatch. */
  private readonly claimedFailures = new Set<string>()
  private readonly recoveryClaims = new Map<string, RecoveryResendClaim>()
  /** What a cleared session became, so outstanding work can follow it. */
  private readonly replacedInto = new Map<string, string>()
  /** Sleeping acknowledgement retries, cleared when the service stops. */
  private readonly acknowledgementTimers = new Map<NodeJS.Timeout, () => void>()
  /** Marker clearances still outstanding after an accepted send. */
  private readonly pendingAcknowledgements = new Map<string, Promise<void>>()
  private readonly pendingTerminalQueueSettlements = new Map<string, PendingTerminalQueueSettlement>()
  private readonly pendingTerminalQueueClaims = new Map<string, { retryAt: number; retryDelay: number }>()
  private readonly terminalQueueRetryTimers = new Map<string, NodeJS.Timeout>()
  /** What the reader is shown of a waiting terminal queue head. */
  private readonly terminalQueueStates = new Map<string, QueueState>()
  /** Queue heads seen at rest, and since when (monotonic). */
  private readonly queuesAtRest = new Map<string, { promptId: string; since: number }>()
  /**
   * The head each terminal queue is known to be waiting with, whether or not
   * the reader is told: a wait for Copilot's prompt usually ends by itself.
   */
  private readonly terminalQueueWaits = new Map<string, string>()
  /** When a waiting head's pane was first found empty or unreadable. */
  private readonly terminalQueueUnreadable = new Map<string, { promptId: string; since: number }>()
  private terminalComposerUnreadableGraceMs = TERMINAL_COMPOSER_UNREADABLE_GRACE_MS
  /** Set when the service is shutting down, so retries stop with it. */
  private stopped = false
  private startupRecoveryPending = false
  // A settled owner must not be boot-recovered again while a peer is deferred.
  private terminalRecoveryStates?: Map<string, 'pending' | 'settled'>
  private startTask?: Promise<void>
  private stopTask?: Promise<void>
  private readonly admissions = new SessionAdmissions(() => this.stopped)
  private readonly launchCreations = new LaunchCreations()
  private readonly sdkDrainRequested = new Set<string>()
  private readonly startupTerminalQueues = new Set<string>()
  private readonly rediscoveredTerminalQueues = new Map<string, 'resume' | 'reopen'>()
  // Live owners the app queued work to without owning them yet, keyed to the
  // admission's sequence number. The queue write never grants recovery, since
  // a snapshot taken before it commits may no longer list the owner. The next
  // pass that lists the owner grants it; one whose snapshot followed the
  // admission and no longer lists the owner forgets it.
  private readonly liveTerminalAdmissions = new Map<string, number>()
  private liveTerminalAdmissionSequence = 0
  private nativeStartupDiscoveryReady = false
  private nativeDiscoveryCompleted = false
  private readonly sdkQueueWakeups = new Map<string, Promise<void>>()
  private readonly sdkRecoveryRuns = new Map<string, Promise<void>>()
  private readonly recoveredPermissionReplies = new Map<
    string,
    { optionId: string; completion: Promise<SessionDetail> }
  >()
  private readonly terminalDrainRequested = new Set<string>()
  /** Sessions whose queue waits for a relaunch; see withTerminalQueueHeld. */
  private readonly heldTerminalQueues = new Map<string, number>()
  private readonly terminalQueueWakeups = new Map<string, Promise<void>>()
  private readonly pendingSdkQueueAdmissions = new Map<string, PendingQueueAdmission>()
  private resourceEpoch = 0
  private readonly resourceReads = new ResourceReads()
  private readonly queueOperations = new Map<string, Promise<unknown>>()
  private readonly terminalAdmissionOperations = new Map<
    string,
    Promise<unknown>
  >()
  private readonly terminalImmediateOperations = new Map<string, Promise<unknown>>()
  private readonly terminalAdmissionDispatched = new Set<string>()
  private readonly pendingTerminalPromptDispatches = new Map<string, { dispatchedAt: string; handoff?: TerminalHandoff }>()
  private readonly deletingSessions = new Set<string>()
  private readonly deletedSessionIds = new Set<string>()
  /** Being closed to reopen later: nothing may attach or wake its runtime. */
  private readonly closingSessions = new Set<string>()
  /** SDK sessions owned by something else on this computer, such as the manager agent. */
  private readonly hiddenSessionIds = new Set<string>()
  private sideQuestionTimeoutMs = SIDE_QUESTION_TIMEOUT_MS
  private sideQuestionIdleMs = SIDE_QUESTION_RUNTIME_IDLE_MS
  private sideQuestionCleanupMs = SIDE_QUESTION_CLEANUP_MS
  private readonly sideQuestionCleanups = new Set<Promise<void>>()
  /** Scans of a log's head for a side question's record, which stop stops. */
  private readonly sideQuestionScans = new Set<AbortController>()
  private sideQuestionRuntime?: {
    client: CopilotClientLike
    started: Promise<void>
    active: number
    idleTimer?: ReturnType<typeof setTimeout>
  }
  private readonly backgroundTaskTracker = new BackgroundTaskTracker()
  // The panel is capped; queue decisions use the full SDK roster for its owner.
  private readonly runningSdkBackgroundAgents = new WeakSet<CopilotSessionLike>()
  private readonly unresolvedSdkBackgroundRosters = new WeakSet<CopilotSessionLike>()
  private readonly sdkQueuesAwaitingRoster = new WeakSet<CopilotSessionLike>()
  private readonly sdkRosterRetries = new Map<string, {
    owner: CopilotSessionLike
    delay: number
    timer?: NodeJS.Timeout
  }>()
  private readonly backgroundTaskSyncs = new Map<string, SdkBackgroundTaskSync>()
  private readonly backgroundTaskResyncNeeded = new Set<string>()
  // Bumped whenever the runtime a session's tasks describe is replaced. A read
  // already in flight then answers for a runtime that is gone, and installing
  // it would put a finished agent back and hold the queue closed again.
  private readonly backgroundTaskGenerations = new Map<string, number>()
  private readonly permissions = new Map<string, PendingSdkPermission>()
  private readonly userInputs = new Map<string, PendingSdkUserInput>()
  private readonly acceptedSdkReplies = new Map<string, AcceptedSdkReply>()
  private readonly terminalFormUncertainty = new Map<string, {
    error: TerminalFormReplyError
    choice: SdkReplyChoice
  }>()
  private readonly terminalFormContinuations = new Map<string, TerminalFormContinuation>()
  private readonly terminalInputReplies = new Map<string, {
    input: UserInputReplyInput
    completion: Promise<SessionDetail>
  }>()
  private readonly terminalUserInputChecks = new Map<string, number>()
  private readonly terminalUpdateChecks = new Map<string, number>()
  private readonly answeredTerminalPermissions = new Map<string, TerminalPermissionReplyState>()
  // Close, delete, restart, clear and migration each replace or remove a
  // session's runtime, so only one may be doing so at a time. Checking a flag
  // on the way in is not enough: they all await, and another can arrive while
  // one is waiting.
  private readonly lifecycleLocks = new Map<string, Promise<unknown>>()
  // Sessions with a prompt on its way to a runtime. Restarting has to leave
  // them alone: the store still says idle until the turn is recorded, and
  // tearing the runtime down here kills a turn that has already started.
  private readonly dispatchingSessions = new Map<string, number>()
  // Sessions whose runtime is not open for new work yet. Reopening a terminal
  // makes it open before it has claimed the queue, so admission is held shut
  // separately until the prompt that was already waiting has been taken.
  private readonly admissionClosed = new Set<string>()
  private readonly terminalActivations = new Set<string>()

  private async runSessionCreation<T>(run: () => Promise<T>): Promise<T> {
    if (this.stopped) {
      throw new Error('The session service is stopping')
    }
    let finish!: () => void
    const pending = new Promise<void>((resolve) => { finish = resolve })
    this.sessionCreations.add(pending)
    this.discoveryGeneration += 1
    try {
      return await run()
    } finally {
      this.sessionCreations.delete(pending)
      this.discoveryGeneration += 1
      finish()
    }
  }

  private async disposeSdkIdentity(
    id: string,
    session?: CopilotSessionLike,
  ): Promise<void> {
    const current = this.sessions.get(id)
    if (current && current !== session) {
      throw new Error(`SDK ownership changed before cleaning up session ${id}`)
    }
    this.deletedSessionIds.add(id)
    this.discoveryGeneration += 1
    await this.deleteSdkProviderIdentity(id)
  }

  private async deleteSdkProviderIdentity(id: string): Promise<void> {
    try {
      await this.client.deleteSession(id)
    } catch (error) {
      if (!isMissingSessionError(error)) throw error
      await this.client.retireMissingSession?.(id)
    }
    this.removeSdkOwner(id)
    this.hydratedSessions.delete(id)
    this.loadingSessions.delete(id)
    this.hydratingSessions.delete(id)
    this.pendingSessionMetadata.delete(id)
  }

  /** Marks a session as having a prompt on its way, and gives back the undo. */
  private holdDispatch(sessionId: string): () => void {
    // Counted rather than flagged: two sends can overlap, and the first to
    // finish would otherwise clear the mark while the second is still
    // awaiting delivery, leaving suspension free to tear it down.
    this.dispatchingSessions.set(
      sessionId,
      (this.dispatchingSessions.get(sessionId) || 0) + 1,
    )
    let released = false
    return () => {
      if (released) {
        return
      }
      released = true
      const held = (this.dispatchingSessions.get(sessionId) || 1) - 1
      if (held > 0) {
        this.dispatchingSessions.set(sessionId, held)
      } else {
        this.dispatchingSessions.delete(sessionId)
      }
    }
  }

  /** Runs lifecycle work for a session one at a time, in arrival order. */
  private serializeLifecycle<T>(
    sessionId: string,
    run: () => Promise<T>,
  ): Promise<T> {
    if (this.stopped) {
      return Promise.reject(new Error('The session service is stopping'))
    }
    const previous = this.lifecycleLocks.get(sessionId) ?? Promise.resolve()
    const next = previous.catch(() => undefined).then(run)
    // Only that it finished, never what it produced: holding the result keeps
    // a whole cloned transcript alive for as long as the session does. The
    // entry goes once nothing is waiting behind it.
    const settled = next.then(
      () => undefined,
      () => undefined,
    )
    this.lifecycleLocks.set(sessionId, settled)
    void settled.then(() => {
      if (this.lifecycleLocks.get(sessionId) === settled) {
        this.lifecycleLocks.delete(sessionId)
      }
    })
    return next
  }
  private readonly answeredTerminalInputs = new Map<
    string,
    { requestId: string; expiresAt: number; repliedAt: string }
  >()
  // An ask-user request answered from the UI stays unresolved in the event log
  // until the agent writes its completion, so the recovery below must not
  // resurrect the request the user just answered.
  private readonly answeredPersistedInputs = new Map<
    string,
    { requestId: string; expiresAt: number }
  >()
  private readonly elicitations = new Map<string, PendingSdkElicitation>()
  private readonly planApprovals: SdkPlanApprovals<ExitPlanModeResult>
  private discoveryTimer?: NodeJS.Timeout
  private discoveryInFlight?: Promise<void>
  private transcriptTimer?: NodeJS.Timeout
  private transcriptInFlight?: Promise<void>
  // The pass direct calls made during a running pass share once it ends.
  private transcriptRefreshAfterPass?: Promise<void>
  private transcriptWakeTimer?: NodeJS.Timeout
  private transcriptWake?: Promise<void>
  // One transcript sync per session at a time, whether the watcher or a wake
  // started it.
  private readonly transcriptSessionSyncs = new Map<string, Promise<void>>()
  // Polls and change wakes share this pool, so overlapping passes cannot
  // multiply transcript reads beyond the configured bound.
  private transcriptSyncActive = 0
  private readonly transcriptSyncWaiters: Array<() => void> = []
  // When each session last had a changed event log taken in.
  private readonly transcriptChangesTakenAt = new Map<string, number>()
  // What taking each session's changes in last cost, in milliseconds.
  private readonly transcriptTakeInCosts = new Map<string, number>()
  // Sessions just handed a message, and when: their changes are taken in at
  // once, even inside the watcher's interval, until that message is logged.
  private readonly awaitedTranscriptEchoes = new Map<string, number>()
  // When a handoff's outcome is read again though its log has not changed: a
  // stop read too early, or a write of the outcome that failed. In monotonic
  // time (`performance.now()`), so a clock step moves no recheck.
  private readonly terminalHandoffRechecks = new Map<string, number>()
  // By session: the stop that decides its handoff, and when, in monotonic
  // time, it was first read. Kept in memory only: a restart waits again.
  private readonly terminalDropsSeen = new Map<string, { key: string; at: number }>()
  // By session: the last steers typed into a running turn, each with the last
  // event logged before it (#1164). In memory only, never taken or emptied.
  private readonly terminalSteers = new Map<string, { id: string; content: string; keyAfter: string }[]>()
  // By session: since when, in monotonic time, nothing was seen holding its
  // handoff, and whether the last pass saw the log, or the last look the
  // pane, hold it, and whether the log showed Copilot holding a Ctrl+Q one not
  // yet started only for its background shells (#1127). In memory only: a
  // restart starts the start timeout again.
  private readonly terminalHandoffQuiet = new Map<string, {
    id: string; since: number; held: boolean; paneHeld: boolean; shells?: boolean
  }>()
  private externalSessionIds = new Set<string>()
  private readonly launchingTerminalSessionIds = new Set<string>()
  private readonly movingSdkToTerminal = new Set<string>()
  private discoveryGeneration = 0
  private readonly eventLogFingerprints = new Map<string, string>()
  private readonly eventLogVersions = new Map<string, string>()
  // Logs taken in without the model catalog: a tierless /model there is read
  // again once the catalog says what it gives.
  private readonly takenInWithoutCatalog = new Set<string>()
  // Each tmux session's event log as projected so far, least recently used
  // first. Shared by the transcript refresh and the background task list.
  private readonly eventProjections = new Map<string, SessionEventProjection>()
  private readonly workspaceVersions = new Map<string, string>()
  private readonly liveTranscriptWatermarks = new Map<string, string>()
  private readonly liveTaskCompletions = new Map<string, LiveTaskCompletion>()
  private readonly completedTaskPromptMessages = new Set<string>()
  private readonly liveActivityEvents = new Map<
    string,
    Map<
      string,
      {
        agentId?: string
        parentToolCallId?: string
        kind?: ActivityKind
        toolCallId?: string
        subagentToolCallId?: string
      }
    >
  >()
  private readonly modelPromptLimits = new Map<string, ModelPromptLimits>()
  private readonly runtimeModels = new Map<string, RuntimeModelOption>()
  private runtimeModelLoad?: Promise<void>
  private readonly externalCommandCache = new Map<
    string,
    {
      readAt: number
      commands: ExternalCommandCatalog
    }
  >()
  // One folder catalog read at a time, shared by everyone waiting on it.
  private readonly externalCommandReads = new Map<string, Promise<ExternalCommandCatalog>>()

  constructor(
    readonly store: SessionStore,
    client: CopilotClientLike = createCopilotSdkClient(),
    private readonly activeSessionFinder = findActiveCopilotSessions,
    private readonly activeSessionStopper = stopActiveCopilotSession,
    private readonly sessionEventReader = readSessionEvents,
    private readonly sessionEventVersion = sessionEventLogVersion,
    private readonly terminalController: TerminalSessionController =
      new TmuxTerminalSessionController(),
    private readonly workspaceReader = readSessionWorkspaceMetadata,
    private readonly workspaceVersion = sessionWorkspaceVersion,
    // Side questions fork through a runtime of their own. One that has the
    // source session loaded records the fork in that session's history.
    private readonly sideQuestionClientFactory: () => CopilotClientLike = () =>
      createCopilotSdkClient(),
  ) {
    super()
    this.planApprovals = new SdkPlanApprovals(
      store, (session) => this.publish(session), (id, error) => this.publishError(id, error),
      (id) => !this.stopped && !this.deletingSessions.has(id),
    )
    this.client = client
    this.queuedDispatches = new QueuedDispatches(store, (session) => this.publish(session))
  }

  providers(): AgentProviderCapability[] {
    return [
      {
        id: 'copilot',
        name: 'GitHub Copilot',
        available: true,
        terminalBacked: true,
        supportsTmuxMigration: true,
        supportsBackgroundTasks: true,
        supportsQueuedPromptDispatch: true,
        supportsSteering: true,
        supportsLaunchIdentity: true,
        supportsSessionResources: true,
        supportsContextRecovery: true,
        supportsSessionRetention: true,
        supportsRecoverableClose: true,
        supportsSideQuestions: true,
        supportsSkipFailedPrompt: true,
        supportsSessionFork: true,
        supportsForkContextTier: true,
        supportsActivityDetails: true,
        supportsBackgroundTaskDetails: true,
        supportsModelSwitchCommand: true,
      },
    ]
  }

  async forkManagedSession(id: string, input: ForkSessionInput): Promise<SessionDetail> {
    const options = forkSessionSchema.parse(input)
    const child = await this.runSessionCreation(() => this.serializeLifecycle(id, () =>
      this.forkManagedSerialized(id, options)))
    return this.publicSession(child)
  }

  private async forkManagedSerialized(id: string, options: ForkSessionInput): Promise<SessionDetail> {
    const parent = this.store.get(id, { window: 1 })
    if (!parent) throw new SideQuestionError('Session not found', 404)
    if (parent.provider !== 'copilot' || !parent.isOpen || parent.archivedAt || parent.interruption) {
      throw new SideQuestionError('Open a Copilot session before forking it.', 409)
    }
    const terminal = this.store.backend(id) === 'terminal'
    const reopen = this.terminalController.reopen?.bind(this.terminalController)
    if (terminal && !reopen) {
      throw new SideQuestionError('Resuming forks in tmux is unavailable on this computer.', 501)
    }
    const title = options.title ?? defaultForkTitle(parent.title)
    const model = options.model ?? parent.runtime?.model
    const inherited = model === parent.runtime?.model ? parent.runtime : undefined
    const effort = options.reasoningEffort ?? (isRuntimeReasoningEffort(inherited?.reasoningEffort) ? inherited.reasoningEffort : undefined)
    const tier = options.contextTier ?? inherited?.contextTier
    const contextTier = tier === 'default' || tier === 'long_context' ? tier : undefined
    const explicit = options.model !== undefined || options.reasoningEffort !== undefined || options.contextTier !== undefined
    // One catalog read checks everything chosen.
    const models = explicit && model ? (await this.providerRuntimeOptions('copilot')).models : undefined
    const offered = models?.find(({ id }) => id === model)
    if (options.contextTier && offered && !offered.contextTiers.includes(options.contextTier)) {
      // Named as the menu names sizes, for a catalog that changed after the menu was
      // shown; the refused size by which it is, as the model's limit for it is its maximum.
      const sizes = offered.contextTiers.map((offeredTier) => contextSizeLabel(offered, offeredTier))
      throw new RuntimeConfigurationError(`${offered.name} does not offer the ${
        contextSizeLabel(offered, options.contextTier).toLowerCase()} context size. Choose ${
        [...sizes, 'another model'].join(' or ')}.`, 400)
    }
    // Choosing only a size leaves an inherited effort the model no longer offers to Copilot;
    // one that comes with a chosen model or effort is checked.
    const onlySize = options.model === undefined && options.reasoningEffort === undefined
    const keptEffort = onlySize && effort && offered && !offered.reasoningEfforts.includes(effort) ? undefined : effort
    // Only a new model takes the catalog's effort; kept, an unrecorded effort stays Copilot's.
    const selection: Partial<CreationRuntime> = explicit
      ? await this.creationRuntime(model, keptEffort, contextTier, { models, defaultEffort: options.model !== undefined }) ?? {}
      : { model, reasoningEffort: effort, contextTier }
    const runtime: SessionRuntimeInfo = { ...selection, allowAllPermissions: false, mode: 'interactive' }
    const cwd = await this.validateSessionDirectory(parent.cwd)
    const deadline = Date.now() + this.sideQuestionTimeoutMs
    const inTime = <T>(work: Promise<T>) => withSideQuestionTimeout(work, Math.max(0, deadline - Date.now()),
      'Copilot did not finish preparing the fork in time.')
    const sourceEvents = await inTime(this.sessionEventReader(id))
    if (!sourceEvents.length) throw new SideQuestionError('Copilot history could not be read. Open the parent and try again.', 409)
    return this.withSideQuestionClient(inTime, async (client) => {
      if (!client.rpc.sessions?.fork) {
        throw new SideQuestionError('Session forks need a newer GitHub Copilot on this computer.', 501)
      }
      const provisional: string[] = []
      const copy = (sessionId: string, toEventId?: string) =>
        this.copyCopilotFork(client, sessionId, toEventId, inTime, provisional, title)
      let worktree: Awaited<ReturnType<typeof createSessionForkWorktree>> | undefined
      let committed: string | undefined
      let launching: string | undefined
      let preserved: string | undefined
      let sdk: CopilotSessionLike | undefined
      try {
        let forkId = await copy(id, sideQuestionBoundary(sourceEvents))
        let events = await inTime(this.sessionEventReader(forkId))
        const lateBoundary = sideQuestionBoundary(events)
        if (lateBoundary) {
          forkId = await copy(forkId, lateBoundary)
          events = await inTime(this.sessionEventReader(forkId))
        }
        if (!events.length || sideQuestionBoundary(events)) {
          throw new SideQuestionError('Copilot could not isolate the completed conversation. No fork was opened.', 409)
        }
        if (options.workspace === 'worktree') {
          worktree = await createSessionForkWorktree(cwd, (folder) => this.validateSessionDirectory(folder))
        }
        const forkCwd = worktree?.cwd ?? cwd
        if (this.stopped) throw new SideQuestionError('The session service is stopping', 503)
        launching = forkId
        const forkedAt = new Date().toISOString()
        if (terminal) {
          await reopen?.(forkId, forkCwd, title, false, runtime)
        } else {
          const resumed = await this.client.resumeSession(forkId, {
            ...COPILOT_SDK_SESSION_DISCOVERY,
            ...COPILOT_SDK_SESSION_INTERACTION,
            workingDirectory: forkCwd,
            ...selection,
            streaming: true,
            continuePendingWork: false,
            suppressResumeEvent: true,
            onPermissionRequest: (request, invocation) => this.requestPermission(invocation.sessionId, request),
            onUserInputRequest: (request, invocation) => this.requestUserInput(invocation.sessionId, request),
            onElicitationRequest: (context) => this.requestElicitation(context),
            onExitPlanModeRequest: this.copilotPlanHandler(() => sdk),
          })
          if (resumed.sessionId !== forkId) throw new SideQuestionError('Copilot returned the wrong session while resuming the fork.', 502)
          sdk = resumed
          this.pendingSessionMetadata.set(forkId, [])
          this.installSdkOwner(sdk)
          await sdk.rpc.mode.set({ mode: 'interactive' })
        }
        if (this.stopped) throw new SideQuestionError('The session service is stopping', 503)
        const now = new Date().toISOString()
        const child = await this.store.create({
          id: forkId, cwd: forkCwd, title, updatedAt: now, isOpen: true, status: 'idle',
          messages: messagesFromHistory(events),
          runtime: runtimeProjectionFromEvents(events, events.length)(runtime, this.modelPromptLimits),
          forkedFrom: { sessionId: id, title: parent.title, forkedAt },
        }, {
          managedOpen: true, backend: terminal ? 'terminal' : 'sdk', customTitle: true,
          forkCopiedThrough: events.at(-1)?.id,
        })
        committed = forkId
        this.deletedSessionIds.delete(forkId)
        if (terminal) this.externalSessionIds.add(forkId)
        else this.hydratedSessions.add(forkId)
        this.publish(child)
        this.flushSessionMetadata(forkId)
        return child
      } catch (error) {
        if (!committed && launching) {
          try {
            if (terminal) await this.activeSessionStopper(launching)
            if (sdk) {
              await sdk.disconnect()
              this.removeSdkOwner(launching, sdk)
            }
          } catch (cleanupError) {
            preserved = launching
            await this.store.retireSessionIds([launching])
            throw new AggregateError([error, cleanupError], 'Could not stop the failed fork safely. Its workspace was left in place.')
          } finally {
            this.pendingSessionMetadata.delete(launching)
          }
        }
        if (!committed && worktree) await worktree.remove()
        throw error
      } finally {
        for (const forkId of provisional) {
          if (forkId !== committed && forkId !== preserved) await this.discardSideQuestionFork(client, forkId)
        }
      }
    })
  }

  /**
   * Answers a question from a session's conversation without prompting it.
   *
   * The saved history is forked into a temporary SDK session, so neither an
   * SDK session nor a tmux one is touched; a turn still under way is left out
   * of the fork, since a question asked over it is answered as that turn.
   * Discovery waits while the fork exists, and the fork is always deleted.
   *
   * A conversation too long for the query is asked about once more, over a
   * written record of its latest prompts and replies in a fork that ends
   * before the first prompt.
   */
  async askSession(
    id: string,
    question: string,
    earlier: readonly SideQuestionExchange[] = [],
  ): Promise<SideQuestionAnswer> {
    const text = question.trim()
    if (!text) throw new SideQuestionError('Ask a question first.', 400)
    if (text.length > SIDE_QUESTION_MAX_LENGTH) {
      throw new SideQuestionError(
        `Side questions are limited to ${SIDE_QUESTION_MAX_LENGTH} characters.`,
        400,
      )
    }
    if (this.stopped) throw new SideQuestionError('The session service is stopping', 503)
    if (!this.store.get(id)) throw new SideQuestionError('Session not found', 404)
    // One deadline covers every step, so neither the request nor shutdown,
    // which waits for it, can outlast it.
    const deadline = Date.now() + this.sideQuestionTimeoutMs
    const inTime = <T>(work: Promise<T>) =>
      withSideQuestionTimeout(work, Math.max(0, deadline - Date.now()))
    const events = await inTime(this.sessionEventReader(id))
    const boundary = sideQuestionBoundary(events)
    return this.runSessionCreation(() => this.withSideQuestionClient(inTime, async (client) => {
      const fork = client.rpc.sessions?.fork
      if (!fork) {
        throw new SideQuestionError(
          'Side questions need a newer GitHub Copilot on this computer.',
          501,
        )
      }
      let refused: unknown
      const askInFork = async (
        toEventId: string | undefined,
        prompt: string,
        recheck: boolean,
        sending?: () => void,
      ) => {
        const forks: string[] = []
        const forkFrom = (sessionId: string, cut?: string) =>
          this.copyCopilotFork(client, sessionId, cut, inTime, forks)
        let forked: CopilotSessionLike | undefined
        try {
          let forkId = await forkFrom(id, toEventId)
          // A prompt can start between reading the history and forking it. The
          // fork's own copy says what it holds, and one that ends in an
          // unfinished turn is forked again before it.
          const late = recheck ? sideQuestionBoundary(await inTime(this.sessionEventReader(forkId))) : undefined
          if (late) forkId = await forkFrom(forkId, late)
          const resuming = client.resumeSession(forkId, {
            streaming: false,
            onPermissionRequest: () => ({ kind: 'user-not-available' }),
            onExitPlanModeRequest: () => ({ approved: false }),
          })
          forked = await inTime(resuming).catch((error: unknown) => {
            void resuming.then((late) => late.disconnect(), () => undefined).catch(() => undefined)
            throw error
          })
          const ask = forked.rpc.ui?.ephemeralQuery
          if (!ask) {
            throw new SideQuestionError(
              'Side questions need a newer GitHub Copilot on this computer.',
              501,
            )
          }
          sending?.()
          return (await inTime(ask({ question: prompt }).catch((error: unknown) => {
            if (!this.stopped) refused = error
            throw error
          }))).answer
        } finally {
          if (forked) {
            await withSideQuestionTimeout(forked.disconnect(), this.sideQuestionCleanupMs)
              .catch(() => undefined)
          }
          for (const forkId of forks) await this.discardSideQuestionFork(client, forkId)
        }
      }
      try {
        return { answer: await askInFork(boundary, sideQuestionPrompt(text, earlier), true) }
      } catch (error) {
        // Cleaning up the first fork can outlast the deadline or meet shutdown.
        const retrying = () => error === refused && !this.stopped && Date.now() < deadline
        if (!retrying()) throw error
        const budget = sideQuestionRecordBudget(
          this.store.inspect(id, ({ runtime }) => runtime?.contextTokenLimit),
        )
        // A turn that finished before the fork was copied is part of what was refused.
        const latest = await inTime(this.sessionEventReader(id)).catch(() => events)
        if (!retrying()) throw error
        const length = sideQuestionConversationLength(latest)
        const record = length > budget ? sideQuestionRecord(sideQuestionTranscript(latest), budget) : ''
        // Tool output can fill the window read, leaving no prompt or reply.
        if (length <= budget || !record) throw error
        // A fork cannot be empty, so the record's fork keeps what precedes the log's first prompt.
        // Any later prompt would be the wrong cut, so a scan that fails or finds none keeps the refusal.
        let first: string | undefined
        const scan = new AbortController()
        this.sideQuestionScans.add(scan)
        try {
          first = (await inTime(findFirstSessionEvent(id, isForegroundPrompt, scan.signal)))?.id
        } catch {
          throw error
        } finally {
          // A scan the deadline left behind stops reading.
          scan.abort()
          this.sideQuestionScans.delete(scan)
        }
        if (!first || !retrying()) throw error
        const category = error instanceof Error
          ? `${error.name}${'code' in error ? ` ${String(error.code)}` : ''}`
          : typeof error
        console.warn(
          `Side question in session ${id} was refused (${category}); asking over a record of ` +
          `${record.length} of ${length} characters (budget ${budget})`,
        )
        // Until the second query is sent, any failure, shutdown and the
        // deadline included, keeps the refusal; once sent, its own error.
        let sent = false
        try {
          const answer = await askInFork(first, sideQuestionRecordPrompt(record, text, earlier), false, () => {
            if (!retrying()) throw error
            sent = true
          })
          return { answer, contextTrimmed: true }
        } catch (second) {
          throw sent ? second : error
        }
      }
    }))
  }

  private isProvisionalFork(id: string, sourceId: string): boolean {
    return typeof id === 'string' && /^[A-Za-z0-9_-]{1,160}$/.test(id) && id !== sourceId &&
      !this.store.inspect(id, () => true) && !this.sessions.has(id) && !this.deletedSessionIds.has(id)
  }

  private async copyCopilotFork(
    client: CopilotClientLike,
    sessionId: string,
    toEventId: string | undefined,
    inTime: <T>(work: Promise<T>) => Promise<T>,
    provisional: string[],
    name?: string,
  ): Promise<string> {
    const forking = client.rpc.sessions!.fork({
      sessionId, ...(toEventId ? { toEventId } : {}), ...(name ? { name } : {}),
    })
    const result = await inTime(forking).catch((error: unknown) => {
      // A fork that lands late stays behind the discovery hold until retired.
      const settle = () => this.settleLateSideQuestionFork(client, forking, sessionId)
      const cleanup = (this.stopped ? settle() : this.runSessionCreation(settle)).catch(() => undefined)
      this.sideQuestionCleanups.add(cleanup)
      void cleanup.finally(() => this.sideQuestionCleanups.delete(cleanup))
      throw error
    })
    if (!this.isProvisionalFork(result.sessionId, sessionId)) {
      throw new SideQuestionError('Copilot returned an invalid or existing fork identity.', 502)
    }
    this.deletedSessionIds.add(result.sessionId)
    provisional.push(result.sessionId)
    return result.sessionId
  }

  /**
   * Discards a fork that landed after its question gave up. A runtime that
   * still owes one after the cleanup bound is stopped, so it cannot land later.
   */
  private async settleLateSideQuestionFork(
    client: CopilotClientLike,
    forking: Promise<{ sessionId: string }>,
    sourceId: string,
  ): Promise<void> {
    const landed = await withSideQuestionTimeout(forking, this.sideQuestionCleanupMs)
      .catch(() => undefined)
    if (landed) {
      if (!this.isProvisionalFork(landed.sessionId, sourceId)) return
      this.deletedSessionIds.add(landed.sessionId)
      await this.discardSideQuestionFork(client, landed.sessionId)
      return
    }
    const runtime = this.sideQuestionRuntime
    if (runtime?.client !== client) return
    this.sideQuestionRuntime = undefined
    await this.closeSideQuestionRuntime(runtime)
  }

  /**
   * Deletes a fork. One that cannot be deleted is retired durably, so it is
   * never discovered as a session after a restart.
   */
  private async discardSideQuestionFork(client: CopilotClientLike, forkId: string): Promise<void> {
    this.forgetEventLog(forkId)
    try {
      await withSideQuestionTimeout(client.deleteSession(forkId), this.sideQuestionCleanupMs)
    } catch (error) {
      console.error(`Could not delete side-question fork ${forkId}`, error)
      await this.store.retireSessionIds([forkId]).catch((retireError: unknown) => {
        console.error(`Could not retire side-question fork ${forkId}`, retireError)
      })
    }
  }

  /** Runs with the side-question runtime, starting it if it is not running. */
  private async withSideQuestionClient<T>(
    inTime: <W>(work: Promise<W>) => Promise<W>,
    run: (client: CopilotClientLike) => Promise<T>,
  ): Promise<T> {
    let runtime = this.sideQuestionRuntime
    if (!runtime) {
      const client = this.sideQuestionClientFactory()
      const started = client.start()
      runtime = { client, started, active: 0 }
      this.sideQuestionRuntime = runtime
      const current = runtime
      started.catch(() => {
        if (this.sideQuestionRuntime === current) this.sideQuestionRuntime = undefined
      })
    }
    if (runtime.idleTimer) clearTimeout(runtime.idleTimer)
    runtime.idleTimer = undefined
    runtime.active += 1
    try {
      try {
        await inTime(runtime.started)
      } catch (error) {
        // A runtime that did not start in time is replaced on the next question
        // rather than waited on again.
        if (this.sideQuestionRuntime === runtime) this.sideQuestionRuntime = undefined
        throw error
      }
      return await run(runtime.client)
    } finally {
      runtime.active -= 1
      if (!runtime.active && this.sideQuestionRuntime !== runtime) {
        void this.closeSideQuestionRuntime(runtime)
      } else if (!runtime.active && !this.stopped) {
        const idle = runtime
        idle.idleTimer = setTimeout(() => void this.closeSideQuestionRuntime(idle), this.sideQuestionIdleMs)
        idle.idleTimer.unref?.()
      }
    }
  }

  private async closeSideQuestionRuntime(
    runtime = this.sideQuestionRuntime,
  ): Promise<void> {
    if (!runtime || runtime.active) return
    if (this.sideQuestionRuntime === runtime) this.sideQuestionRuntime = undefined
    if (runtime.idleTimer) clearTimeout(runtime.idleTimer)
    const started = await withSideQuestionTimeout(runtime.started, this.sideQuestionCleanupMs)
      .then(() => true, () => false)
    const errors = await withSideQuestionTimeout(
      runtime.client.stop(),
      started ? this.sideQuestionCleanupMs : Math.min(1_000, this.sideQuestionCleanupMs),
    ).catch((error: unknown) => [error])
    if (errors.length && started) console.error('Could not stop the side-question runtime', errors)
  }

  start(phases: StartupPhases = silentStartupPhases): Promise<void> {
    if (this.stopped) {
      return Promise.reject(Object.assign(new Error('The session service is stopping'), { statusCode: 503 }))
    }
    if (this.startTask) return this.startTask
    this.resourceReads.start()
    this.resourceEpoch += 1
    const starting = this.admissions.run('@startup', () => this.startAdmitted(phases))
    this.startTask = starting
    void starting.then(
      () => {
        if (this.stopped) return
        this.dispatchReadyRecoverySeeds()
      },
      () => undefined,
    )
    void starting.catch(() => {
      if (this.startTask === starting) this.startTask = undefined
    })
    return starting
  }

  private async startAdmitted(phases: StartupPhases): Promise<void> {
    await phases.run('copilot.store', () => this.store.initialize())
    if (this.stopped) return
    this.startupRecoveryPending = true
    this.terminalRecoveryStates = undefined
    this.startupTerminalQueues.clear()
    this.nativeStartupDiscoveryReady = false
    // Capture persisted intent before discovery can mark other live terminals
    // open. A queue alone must not reopen an unmanaged or closed session.
    for (const session of this.store.terminalRecoverySessions()) {
      if (session.isOpen && session.queuedPrompts?.length) this.startupTerminalQueues.add(session.id)
    }
    await phases.run('copilot.sdk', () => this.client.start())
    if (this.stopped) return
    try {
      const diagnostic = await readCopilotSdkRuntimeDiagnostic(this.client)
      if (diagnostic) {
        console.info(
          `Copilot SDK runtime: runtimeVersion=${diagnostic.runtimeVersion} ` +
          `protocolVersion=${diagnostic.protocolVersion} ` +
          `authenticated=${diagnostic.authenticated} ` +
          `authType=${diagnostic.authType ?? 'unknown'}`,
        )
      }
    } catch {
      console.warn('Unable to read Copilot SDK runtime diagnostic')
    }
    if (this.stopped) return
    await phases.run('copilot.models', () => this.ensureRuntimeModels()).catch((error: unknown) => {
      console.warn('Unable to load runtime models:', error)
    })
    if (this.stopped) return
    for (const session of this.store.list()) {
      const resend = this.store.recoveryResend(session.id)
      if (resend?.accepted) this.restoreRecoveryAcknowledgement(
        session.id, resend.failedAt, resend.content, this.store.backend(session.id) === 'terminal',
      )
    }
    try {
      if (await phases.run('copilot.discovery', () => this.discoverSessions())) {
        await phases.run('copilot.recovery', () => this.finishStartupRecovery(phases))
      }
    } catch (error) {
      if (this.stopped) return
      if (!(error instanceof TerminalDiscoveryError)) throw error
      this.nativeStartupDiscoveryReady = false
      console.warn('Terminal discovery deferred during startup:', error)
      this.publishError('', error)
      await phases.run('copilot.recovery.persistence', () =>
        this.store.verifyPersistence())
      if (this.stopped) return
      await phases.run('copilot.recovery.sdk', () => this.recoverSdkSessions())
    }
    if (this.stopped) return
    await phases.run('copilot.queue.terminal', () =>
      Promise.all([...this.startupTerminalQueues].map((id) => this.drainTerminalQueue(id))))
    if (this.stopped) return
    this.discoveryTimer = setInterval(() => {
      void this.refreshDiscovery()
    }, 10_000)
    this.discoveryTimer.unref()
    this.transcriptTimer = setInterval(() => {
      void this.refreshTranscripts(Date.now())
    }, TRANSCRIPT_POLL_MS)
    this.transcriptTimer.unref()
    this.transcriptWakeTimer = setInterval(() => {
      this.transcriptWake ??= this.wakeChangedTranscripts().finally(() => {
        this.transcriptWake = undefined
      })
    }, TRANSCRIPT_WAKE_MS)
    this.transcriptWakeTimer.unref()
  }

  private async finishStartupRecovery(phases: StartupPhases = silentStartupPhases): Promise<void> {
    if (
      (!this.startupRecoveryPending && !this.terminalRecoveryStates?.size) ||
      this.stopped || this.lifecycleLocks.size || this.sessionCreations.size
    ) return
    // Discovery that changes nothing no longer writes the state file, so it
    // says nothing about whether the file can still be replaced. Recovery takes
    // terminal ownership, so it proves that first -- on every route here,
    // including discovery that was deferred at startup and retried later. Only
    // while recovery is pending; once it settles, this returns above.
    try {
      await phases.run('copilot.recovery.persistence', () => this.store.verifyPersistence())
    } catch (error) {
      this.nativeStartupDiscoveryReady = false
      throw error
    }
    this.terminalRecoveryStates ??= new Map(
      (this.terminalController.create ? this.store.terminalRecoverySessions() : [])
        .map(({ id }) => [id, 'pending']),
    )
    const recovered = await phases.run('copilot.recovery.terminal', () => this.recoverTerminalSessions())
    if (
      recovered > 0 &&
      !(await phases.run('copilot.recovery.discovery', () => this.discoverSessions()))
    ) return
    if (this.stopped) return
    await phases.run('copilot.recovery.sdk', () => this.recoverSdkSessions())
    if (this.stopped) return
    if (this.startupRecoveryPending) {
      // Terminal recovery reconciles each confirmed owner before admitting it.
      // Do not revisit those owners, or touch an indeterminate one's state.
      await phases.run('copilot.recovery.dispatches', () => this.reconcileUntrackedTerminalDispatches(
        this.store.list()
          .filter((session) => !this.terminalRecoveryStates!.has(session.id))
          .map((session) => session.id),
      ))
    }
    await phases.run('copilot.recovery.transcripts', () => this.refreshTranscripts())
    if (this.startupRecoveryPending) {
      await phases.run('copilot.queue.sdk', () => Promise.all(
        this.store.list()
          .filter((session) =>
            session.isOpen &&
            session.queuedPrompts?.length &&
            !this.store.recoverySeed(session.id) &&
            this.store.backend(session.id) !== 'terminal' &&
            !this.isTerminalRecoveryPending(session.id) &&
            !this.externalSessionIds.has(session.id),
          )
          .map((session) => this.drainSdkQueue(session.id)),
      ))
    }
    this.startupRecoveryPending = false
    this.dispatchRediscoveredTerminalQueues()
    if (![...this.terminalRecoveryStates.values()].includes('pending')) {
      this.terminalRecoveryStates = undefined
    }
  }

  private dispatchReadyRecoverySeeds(): void {
    if (this.stopped) return
    // Runs after every discovery cycle, so it reads identities rather than
    // copying every session's history.
    for (const session of this.store.discoveryIndex()) {
      const seed = this.store.recoverySeed(session.id)
      if (seed?.state !== 'pending') continue
      // A retained session's brief waits for Reopen, which dispatches it.
      if (session.interruptedAt || session.archivedAt) continue
      const terminal = this.store.backend(session.id) === 'terminal'
      if (terminal && this.isTerminalRecoveryPending(session.id)) continue
      this.scheduleRecoverySeedDispatch(session.id)
    }
  }

  private scheduleRecoverySeedDispatch(sessionId: string): void {
    void this.runRecoverySeedDispatch(sessionId).catch(
      (error: unknown) => this.publishError(sessionId, error),
    )
  }

  private runRecoverySeedDispatch(
    sessionId: string,
  ): Promise<SessionDetail | undefined> {
    const existing = this.recoverySeedDispatches.get(sessionId)
    if (existing) return existing
    if (this.stopped) return Promise.resolve(undefined)
    const dispatch = this.dispatchRecoverySeed(sessionId)
    this.recoverySeedDispatches.set(sessionId, dispatch)
    void dispatch.then(
      () => this.recoverySeedDispatches.delete(sessionId),
      () => this.recoverySeedDispatches.delete(sessionId),
    )
    return dispatch
  }

  private async dispatchRecoverySeed(sessionId: string): Promise<SessionDetail | undefined> {
    let prompt: string | undefined
    let terminal = false
    let completion: Promise<void> | undefined
    let handedOff = false
    try {
      const slot = await this.serializeLifecycle(sessionId, async () => {
        const delivery = this.admissions.run(sessionId, async () => {
          // Register the handoff while owning lifecycle admission, but release
          // that lease before provider I/O so discovery remains nonblocking.
          const release = this.holdDispatch(sessionId)
          try {
            const current = await this.store.readAfterWrites(sessionId)
            const seed = this.store.recoverySeed(sessionId)
            if (!seed || seed.state !== 'pending') return current
            terminal = this.store.backend(sessionId) === 'terminal' ||
              this.externalSessionIds.has(sessionId)
            if (
              this.stopped || this.deletingSessions.has(sessionId) ||
              current.interruption || current.archivedAt ||
              (terminal && this.isTerminalRecoveryPending(sessionId))
            ) return undefined
            let claimed: SessionDetail
            try {
              claimed = await this.store.claimRecoverySeed(sessionId, seed.prompt)
            } catch (error) {
              // Retained after the read above: the brief stays pending for Reopen.
              if (isRetainedRefusal(error)) return undefined
              prompt = seed.prompt
              throw error
            }
            prompt = seed.prompt
            this.publish(claimed)
            if (terminal) {
              let sent: boolean
              const handedAt = Date.now()
              try {
                sent = this.terminalController.sendWhenIdle
                  ? await this.terminalController.sendWhenIdle(sessionId, seed.prompt)
                  : await this.terminalController.send(sessionId, seed.prompt, false)
              } catch (error) {
                if (deliveryUncertaintyFromError(error) === true) {
                  handedOff = true
                  this.admissions.markCommitted(sessionId)
                }
                throw error
              }
              if (!sent) throw new Error('Fresh terminal session did not accept the recovery brief')
              this.awaitTranscriptEcho(sessionId, handedAt)
              handedOff = true
              this.admissions.markCommitted(sessionId)
              const admitted = await this.store.admitRecoverySeed(
                sessionId, seed.prompt, new Date().toISOString(),
              )
              this.publish(admitted)
              return admitted
            }
            handedOff = true
            await this.startMessage(
              sessionId, seed.prompt, true, undefined, undefined, undefined,
              { preserveTitle: true, recoverySeedPrompt: seed.prompt },
            )
            completion = this.recoverySeedPromptRuns.get(sessionId)
            return this.store.get(sessionId)
          } finally {
            release()
          }
        }, true)
        return { delivery }
      })
      const handoff = await slot.delivery
      if (terminal || prompt === undefined) return handoff
      await completion
      if (this.stopped) {
        throw new Error('The service stopped before the recovery brief completed')
      }
      const completed = this.store.get(sessionId)
      if (!completed) {
        throw new Error('The recovered session disappeared before the recovery brief completed')
      }
      if (completed.status !== 'idle') {
        throw new Error(
          completed.activity ||
          completed.messages.at(-1)?.content ||
          `The recovery brief did not complete successfully; session status is ${completed.status}`,
        )
      }
      const admitted = await this.store.admitRecoverySeed(sessionId, prompt)
      this.publish(admitted)
      if (admitted.queuedPrompts?.length) this.wakeSdkQueue(sessionId)
      return admitted
    } catch (error) {
      if (prompt === undefined) throw error
      const detail = error instanceof Error ? error.message : String(error)
      const message = handedOff
        ? `Conversation recovered, but recovery brief admission could not be recorded after provider handoff; delivery is uncertain: ${detail}`
        : `Conversation recovered, but the context brief could not be sent: ${detail}`
      try {
        const failed = await this.store.failRecoverySeed(sessionId, prompt, message)
        this.publish(failed)
        this.publishError(sessionId, new Error(message))
        return failed
      } catch (persistError) {
        throw new AggregateError(
          [error, persistError],
          'Recovery brief dispatch failed and its failure state could not be saved',
        )
      }
    }
  }

  /**
   * A level check behind every wake of a terminal queue: a head left at rest
   * on an idle session, with nothing else owning its next step, is drained
   * as a message queued on an idle session would be. It goes however old the
   * last completion is, since the hub tracks its own dispatches. A due head
   * is confirmed against the log as it is now: a version not yet taken in is
   * left to the pass that takes it in, and a log whose last root start or end
   * is a shutdown is left to discovery and Reopen, as is a terminal that is
   * gone. A relaunched Copilot may log its resume only with the next input,
   * but a message queued there goes by the direct drain; a lost wake needs a
   * turn's end, which comes after a resume.
   */
  private async drainQueueAtRest(sessionId: string): Promise<void> {
    const promptId = this.queueAtRest(sessionId)
    const atRest = this.queuesAtRest.get(sessionId)
    if (!promptId) {
      this.queuesAtRest.delete(sessionId)
    } else if (atRest?.promptId !== promptId) {
      this.queuesAtRest.set(sessionId, { promptId, since: performance.now() })
    } else if (performance.now() - atRest.since >= QUEUE_AT_REST_MS) {
      if (!(await this.terminalController.has(sessionId).catch(() => false))) {
        this.queuesAtRest.delete(sessionId)
        return
      }
      const events = await this.sessionEventReader(sessionId)
      const shutDown = events.findLast((event) => rootProcessStart(event) || isForegroundCompletionEvent(event))
        ?.type === 'session.shutdown'
      // Anything logged before this comparison fails it, and the pass that takes it in decides;
      // what comes after is the drain's own window, as for a message queued on an idle session.
      if (await this.sessionEventVersion(sessionId) !== this.eventLogVersions.get(sessionId)) return
      // The awaits above can change anything, so the head must still be at rest.
      this.queuesAtRest.delete(sessionId)
      if (!shutDown && this.queueAtRest(sessionId) === promptId) await this.drainTerminalQueue(sessionId)
    }
  }

  /** The head of a queue nothing else owns on an idle terminal session, if there is one. */
  private queueAtRest(sessionId: string): string | undefined {
    const promptId = this.store.inspect(sessionId, (session) => {
      const head = session.queuedPrompts?.[0]
      return this.externalSessionIds.has(sessionId) && session.status === 'idle' && head &&
        !head.folderTrustRequestId && !head.stoppedAt && !session.failedPrompt && !session.queuedDispatch &&
        !session.recoverySeed && !session.terminalQueueDispatch && session.queueState?.state !== 'error' &&
        !session.interruption && !session.archivedAt && !session.pendingPermission && !session.pendingUserInput
        ? head.id : undefined
    })
    if (!promptId || this.stopped || this.deletedSessionIds.has(sessionId) || this.isTerminalRecoveryPending(sessionId) ||
        this.pendingTerminalQueueClaims.has(sessionId) || this.pendingTerminalQueueSettlements.has(sessionId) ||
        this.drainingSessions.has(sessionId) || this.pendingTerminalPromptDispatches.has(sessionId) ||
        this.heldTerminalQueues.has(sessionId) || this.startupTerminalQueues.has(sessionId) ||
        this.rediscoveredTerminalQueues.has(sessionId) ||
        this.terminalQueueStates.get(sessionId)?.message === QUEUE_REOPEN_MESSAGE) return undefined
    return promptId
  }

  private isTerminalRecoveryPending(sessionId: string): boolean {
    const backend = this.store.backend(sessionId)
    if (this.startupRecoveryPending && backend === undefined) {
      return true
    }
    return backend === 'terminal' &&
      ((this.startupRecoveryPending && !this.terminalRecoveryStates) ||
        this.terminalRecoveryStates?.get(sessionId) === 'pending')
  }

  /**
   * Anything that could own, attach, or be delivering to the session. Checked
   * when an archival write commits, so an owner gained after a discovery
   * snapshot still keeps the record visible. Startup recovery must probe a
   * managed owner before any archival can clear its recovery intent.
   */
  private archivalBlocked(sessionId: string, recovering = false): boolean {
    return this.stopped ||
      this.sessions.has(sessionId) || this.loadingSessions.has(sessionId) ||
      this.hydratingSessions.has(sessionId) || this.activePrompts.has(sessionId) ||
      this.externalSessionIds.has(sessionId) || this.launchingTerminalSessionIds.has(sessionId) ||
      this.dispatchingSessions.has(sessionId) || this.drainingSessions.has(sessionId) ||
      this.terminalActivations.has(sessionId) ||
      this.recoverySeedDispatches.has(sessionId) || this.deletingSessions.has(sessionId) ||
      // Queued, running, or detached background work is still active work.
      hasActiveBackgroundTasks(this.backgroundTaskTracker.get(sessionId)) ||
      (!recovering && (
        this.startupRecoveryPending || this.isTerminalRecoveryPending(sessionId) ||
        this.admissions.hasPending(sessionId) || this.lifecycleLocks.has(sessionId)))
  }

  /**
   * Archive candidates whose owner is confirmed absent. A terminal-backed
   * record is probed directly, because discovery lists only processes it
   * recognizes; a live or unreadable pane is never treated as absent.
   */
  private async confirmArchivalAbsence(present: string[]): Promise<Set<string>> {
    const confirmed = new Set<string>()
    if (this.startupRecoveryPending) return confirmed
    await Promise.all(this.store.archivalCandidates(present).map(async (id) => {
      if (this.archivalBlocked(id)) return
      if (this.store.backend(id) !== 'sdk') {
        try {
          if (await this.terminalController.has(id)) return
        } catch {
          return
        }
      }
      confirmed.add(id)
    }))
    return confirmed
  }

  private assertNotRetained(sessionId: string, action: string, archivedOnly = false): void {
    assertSessionNotRetained(this.store.get(sessionId), action, archivedOnly)
  }

  private assertSendNotHeld(sessionId: string): void {
    const session = this.store.get(sessionId)
    if (session?.closedAt) {
      throw Object.assign(
        queueConflict('Reopen the closed session before sending. Nothing was sent.'),
        { uncertainDelivery: false },
      )
    }
    if (session?.launchStopping) {
      throw Object.assign(queueConflict('The launch is stopping; no new work can start.'), { uncertainDelivery: false })
    }
    if (session?.interruption || session?.archivedAt) {
      throw Object.assign(
        queueConflict('Reopen the interrupted session before sending. Nothing was sent.'),
        { uncertainDelivery: false },
      )
    }
  }

  private assertTerminalRecoverySettled(sessionId: string): void {
    if (this.isTerminalRecoveryPending(sessionId)) {
      throw Object.assign(
        new Error('Terminal discovery has not settled. Wait for ownership to be confirmed before sending work.'),
        { statusCode: 409, uncertainDelivery: false },
      )
    }
  }

  stop(): Promise<void> {
    this.resourceReads.stop()
    this.resourceEpoch += 1
    this.stopped = true
    this.queuesAtRest.clear()
    for (const scan of this.sideQuestionScans) scan.abort()
    this.stopTask ??= this.stopSettled()
    return this.stopTask
  }

  private async stopSettled(): Promise<void> {
    // stop() has already closed the service to new work, and provider teardown
    // is now guaranteed. SDK disconnect clears handlers without an event, so
    // release tracker-only waits before lifecycle shutdown waits on them.
    for (const tracker of [...this.sdkFollowUpTrackers.values()]) {
      tracker.settleForTeardown()
    }
    for (const stop of this.queuedPromptStops.values()) stop()
    for (const [timer, finish] of this.acknowledgementTimers) {
      clearTimeout(timer)
      finish()
    }
    this.acknowledgementTimers.clear()
    if (this.discoveryTimer) {
      clearInterval(this.discoveryTimer)
      this.discoveryTimer = undefined
    }
    if (this.transcriptTimer) {
      clearInterval(this.transcriptTimer)
      this.transcriptTimer = undefined
    }
    if (this.transcriptWakeTimer) {
      clearInterval(this.transcriptWakeTimer)
      this.transcriptWakeTimer = undefined
    }
    for (const permission of this.permissions.values()) {
      permission.resolve({ kind: 'user-not-available' })
    }
    this.permissions.clear()
    for (const input of this.userInputs.values()) {
      input.resolve({ answer: '', wasFreeform: true })
    }
    this.userInputs.clear()
    for (const elicitation of this.elicitations.values()) {
      elicitation.resolve({ action: 'cancel' })
    }
    this.elicitations.clear()
    await Promise.allSettled([
      this.planApprovals.stop(),
      ...[...this.recoverySeedPromptRuns.keys()].map(async (sessionId) => {
        const session = this.sessions.get(sessionId)
        if (!session) return
        await session.disconnect()
        this.removeSdkOwner(sessionId, session)
      }),
    ])
    await this.admissions.wait()
    // An already-admitted send can register its tracker after the first sweep.
    // Admission quiescence guarantees nothing can register after this one.
    for (const tracker of [...this.sdkFollowUpTrackers.values()]) {
      tracker.settleForTeardown()
    }
    await Promise.allSettled([...this.pendingAcknowledgements.values()])
    await Promise.allSettled([
      this.transcriptWake,
      ...this.transcriptSessionSyncs.values(),
      ...this.sdkQueueWakeups.values(),
      ...this.terminalQueueWakeups.values(),
      ...this.loadingSessions.values(),
      ...this.hydratingSessions.values(),
      // A background catalog read removes its temporary session through the client.
      ...this.externalCommandReads.values(),
      this.runtimeModelLoad,
    ])
    await Promise.allSettled([...this.terminalInputReplies.values()].map((reply) => reply.completion))
    await Promise.allSettled(this.sdkReplyWrites())
    this.acceptedSdkReplies.clear()
    this.terminalFormUncertainty.clear()
    this.terminalFormContinuations.clear()
    this.terminalUserInputChecks.clear()
    this.terminalUpdateChecks.clear()
    this.answeredTerminalPermissions.clear()
    this.answeredTerminalInputs.clear()
    for (const { timer } of this.sdkRosterRetries.values()) clearTimeout(timer)
    this.sdkRosterRetries.clear()
    this.backgroundTaskSyncs.clear()
    this.backgroundTaskResyncNeeded.clear()
    this.backgroundTaskGenerations.clear()
    await Promise.all([...this.sessionCreations])
    while (this.sideQuestionCleanups.size) await Promise.all([...this.sideQuestionCleanups])
    await this.closeSideQuestionRuntime()
    await Promise.all([...this.lifecycleLocks.values()])
    await Promise.allSettled([...this.queueOperations.values()])
    const admissionSettlements = await Promise.allSettled(
      [...this.pendingSdkQueueAdmissions.keys()].map((id) => this.settleQueueAdmission(id)),
    )
    this.pendingSdkQueueAdmissions.clear()
    this.sdkDrainRequested.clear()
    this.terminalDrainRequested.clear()
    this.startupTerminalQueues.clear()
    this.pendingTerminalQueueSettlements.clear()
    this.pendingTerminalQueueClaims.clear()
    for (const timer of this.terminalQueueRetryTimers.values()) clearTimeout(timer)
    this.terminalQueueRetryTimers.clear()
    this.terminalQueueStates.clear()
    this.terminalQueueWaits.clear()
    this.terminalQueueUnreadable.clear()
    for (const session of this.store.list()) {
      this.backgroundTaskTracker.remove(session.id)
    }
    const disconnected = await Promise.allSettled(
      [...this.sessions.values()].map((session) => session.disconnect()),
    )
    this.sessions.clear()
    const runtimeErrors = await this.client.stop()
    this.activePrompts.clear()
    for (const pending of this.pendingSdkFollowUps.values()) {
      pending.resolve()
    }
    this.pendingSdkFollowUps.clear()
    const synchronized = await Promise.allSettled([
      this.discoveryInFlight,
      this.transcriptInFlight,
    ])
    const errors = [
      ...[...disconnected, ...synchronized, ...admissionSettlements].flatMap((result) =>
        result.status === 'rejected'
          ? [
              result.reason instanceof Error
                ? result.reason
                : new Error(String(result.reason)),
            ]
          : [],
      ),
      ...runtimeErrors,
    ]
    // Sessions and the SDK are down, so settle any write they triggered. Once
    // stop() resolves no further write can land, which is what lets a caller
    // safely tear down the data directory.
    await Promise.allSettled([
      ...this.queuedPromptRuns.values(),
      ...this.recoverySeedPromptRuns.values(),
      ...this.recoverySeedDispatches.values(),
      ...this.queueOperations.values(),
    ])
    await this.store.close()
    const runtimeTimeouts = errors.filter((error) =>
      error.message.startsWith(
        'Failed to gracefully shut down runtime: runtime.shutdown timed out',
      ),
    )
    for (const timeout of runtimeTimeouts) {
      // The SDK reports this after disposing its connection and killing its owned CLI.
      console.warn('Copilot SDK graceful shutdown timed out:', timeout.message)
    }
    const fatalErrors = errors.filter((error) => !runtimeTimeouts.includes(error))
    if (fatalErrors.length > 0) {
      throw new AggregateError(fatalErrors, 'Copilot SDK did not stop cleanly')
    }
  }

  listSessions(): SessionDetail[] {
    return this.store
      .list()
      .filter((session) => session.isOpen && !this.hiddenSessionIds.has(session.id))
      .map((session) => ({
        ...this.publicSession(session),
        messages: [],
      }))
  }

  listHistory(): SessionDetail[] {
    return this.store.list()
      .filter((session) => !this.hiddenSessionIds.has(session.id))
      .map((session) => ({
        ...this.publicSession(session),
        messages: [],
      }))
  }

  /** Sessions closed through the app that can still be reopened, newest closure first. */
  listClosedSessions(): SessionDetail[] {
    return this.listHistory()
      .filter((session) => session.closedAt)
      .sort((left, right) => right.closedAt!.localeCompare(left.closedAt!))
  }

  /**
   * Keeps SDK sessions that belong to something else on this computer, such
   * as the manager agent's conversation, out of discovery and every list.
   * Called before they are created, so no discovery cycle can see them.
   */
  excludeFromDiscovery(ids: Iterable<string>): void {
    for (const id of ids) this.hiddenSessionIds.add(id)
  }

  listDirectories(path?: string, scope?: DirectoryScope) {
    return listHomeDirectories(path, scope)
  }

  validateSessionDirectory(inputPath: string): Promise<string> {
    return this.validateDirectory(inputPath)
  }

  validateKnowledgeRoot(
    inputPath: string,
    confinementPath?: string,
  ): Promise<string> {
    return validateKnowledgeRoot(inputPath, confinementPath)
  }

  ensureSessionKnowledgeBase(
    sessionId: string,
    relativePath: string,
    create: boolean,
  ): Promise<SessionKnowledgeBaseLocation> {
    return ensureKnowledgeDirectory(
      this.requireWorkspaceRoot(sessionId),
      relativePath,
      create,
    )
  }

  /**
   * Browses a knowledge root. The root is confined exactly like a session
   * working directory, and the requested path is confined within it by
   * `listWorkspace`, so no session is involved.
   */
  async listKnowledge(
    root: string,
    path = '.',
    confinementPath?: string,
  ) {
    return listWorkspace(root, path, confinementPath)
  }

  async readKnowledgeFile(
    root: string,
    path: string,
    confinementPath?: string,
  ) {
    return readWorkspaceFile(root, path, confinementPath)
  }

  listWorkspace(
    sessionId: string,
    requestedPath?: string,
  ): Promise<WorkspaceListing> {
    return listWorkspace(
      this.requireWorkspaceRoot(sessionId),
      requestedPath,
    )
  }

  readWorkspaceFile(
    sessionId: string,
    requestedPath: string,
  ): Promise<WorkspaceFile> {
    return readWorkspaceFile(
      this.requireWorkspaceRoot(sessionId),
      requestedPath,
    )
  }

  searchWorkspace(
    sessionId: string,
    query: string,
    requestedPath?: string,
  ): Promise<WorkspaceSearchResponse> {
    return searchWorkspace(
      this.requireWorkspaceRoot(sessionId),
      query,
      requestedPath,
    )
  }

  private requireWorkspaceRoot(sessionId: string): string {
    const session = this.store.get(sessionId)
    if (!session) {
      throw new Error('Session not found')
    }
    return session.cwd
  }

  private ensureRuntimeModels(): Promise<void> {
    if (this.stopped) return Promise.reject(new Error('The session service is stopping'))
    if (this.runtimeModels.size > 0) {
      return Promise.resolve()
    }
    return this.refreshRuntimeModels()
  }

  private refreshRuntimeModels(): Promise<void> {
    if (this.stopped) return Promise.reject(new Error('The session service is stopping'))
    if (this.runtimeModelLoad) {
      return this.runtimeModelLoad
    }
    const loading = this.loadRuntimeModels().finally(() => {
      if (this.runtimeModelLoad === loading) {
        this.runtimeModelLoad = undefined
      }
    })
    this.runtimeModelLoad = loading
    return loading
  }

  private async loadRuntimeModels(): Promise<void> {
    // listModels() caches for the client's lifetime. Ask the CLI directly so
    // opening a settings panel discovers changes without restarting sessions.
    const { models } = await this.client.rpc.models.list({})
    if (models.length === 0) {
      throw new RuntimeConfigurationError(
        'No runtime models are currently available',
        503,
      )
    }
    const promptLimits = new Map<string, ModelPromptLimits>()
    const runtimeModels = new Map<string, RuntimeModelOption>()
    for (const model of models) {
      const value = recordValue(model)
      const capabilities = recordValue(value.capabilities)
      const capabilityLimits = recordValue(capabilities.limits)
      const billing = recordValue(value.billing)
      const tokenPrices = recordValue(billing.tokenPrices)
      const longContext = recordValue(tokenPrices.longContext)
      const limits = {
        default: numberValue(tokenPrices.maxPromptTokens),
        long: numberValue(longContext.maxPromptTokens),
        maximum: numberValue(capabilityLimits.max_prompt_tokens),
        longContext: Object.keys(longContext).length > 0,
      }
      promptLimits.set(model.id, limits)
      const supportedEfforts = Array.isArray(value.supportedReasoningEfforts)
        ? value.supportedReasoningEfforts.filter(
            isRuntimeReasoningEffort,
          )
        : []
      const defaultEffort = supportedEfforts.find((effort) => effort === value.defaultReasoningEffort)
      const standardWindow = windowOf(limits, 'default')
      runtimeModels.set(model.id, {
        id: model.id,
        name: stringValue(value.name) || model.id,
        reasoningEfforts: supportedEfforts,
        ...(defaultEffort ? { defaultReasoningEffort: defaultEffort } : {}),
        contextTiers: limits.longContext
          ? ['default', 'long_context']
          : ['default'],
        contextTokenLimits: {
          // A model with a long tier has no standard window in its overall
          // maximum, which the dialog weighs a conversation against before it
          // offers /model; a model with one window has it as its maximum.
          ...(standardWindow ? { default: standardWindow } : {}),
          long_context: windowOf(limits, 'long_context'),
        },
      })
    }
    this.modelPromptLimits.clear()
    this.runtimeModels.clear()
    for (const [id, limits] of promptLimits) {
      this.modelPromptLimits.set(id, limits)
    }
    for (const [id, model] of runtimeModels) {
      this.runtimeModels.set(id, model)
    }
  }

  getSession(id: string, options?: SessionReadOptions): SessionDetail | undefined {
    const session = this.store.get(id, options)
    return session ? this.publicSession(session) : undefined
  }

  hasSession(id: string): boolean {
    return this.store.has(id)
  }

  readMessages(id: string, query: TranscriptPageQuery): TranscriptPage {
    const page = this.store.readMessages(id, query)
    if (!page) throw Object.assign(new Error('Session not found'), { statusCode: 404 })
    return page
  }

  async openSession(id: string, options: SessionReadOptions = {}): Promise<SessionDetail> {
    const stored = await this.store.readAfterWrites(id, options)
    // Read as kept: opening one of these must not start its runtime.
    if (stored.interruption || stored.archivedAt || stored.closedAt || this.closingSessions.has(id)) {
      return this.publicSession(stored)
    }
    if (
      this.externalSessionIds.has(id) ||
      this.isTerminalRecoveryPending(id)
    ) {
      return this.publicSession(stored)
    }
    if (this.hydratedSessions.has(id)) {
      return this.publicSession(stored)
    }
    // These read the whole session anyway, and what they publish stays whole.
    if (this.store.backend(id) === 'terminal') {
      await this.settleOwnerlessHandoff(id)
      const interrupted = await this.store.markInterrupted(id, 'terminal-stopped')
      this.publish(interrupted)
      return this.publicSession(windowSession(interrupted, options.window))
    }

    const inFlight = this.hydratingSessions.get(id)
    if (inFlight) {
      return this.publicSession(windowSession(await inFlight, options.window))
    }
    const hydration = this.hydrateSession(id)
    this.hydratingSessions.set(id, hydration)
    try {
      return this.publicSession(windowSession(await hydration, options.window))
    } finally {
      this.hydratingSessions.delete(id)
    }
  }

  async activateSession(id: string): Promise<SessionDetail> {
    const activated = await this.serializeLifecycle(
      id,
      () => this.admissions.run(
        id,
        () => this.activateSerialized(id),
        this.store.backend(id) === 'terminal',
      ),
    )
    // A context brief held while the session was retained goes out now,
    // once, ahead of its queue; the dispatcher takes the lifecycle lock itself.
    if (this.store.recoverySeed(id)?.state === 'pending') this.scheduleRecoverySeedDispatch(id)
    // While retained, an attached runtime's tasks were listed as none, and no
    // task event corrects what a browser kept from that.
    if (!this.externalSessionIds.has(id) && (this.sessions.has(id) || this.loadingSessions.has(id))) {
      void this.listBackgroundTasks(id).catch(() => undefined)
    }
    return this.publicSession(activated)
  }

  async configureRetention(
    id: string,
    input: import('../shared/contracts.js').SessionRetentionPatch,
  ): Promise<SessionDetail> {
    return this.serializeLifecycle(id, async () => {
      const session = await this.store.configureRetention(id, input)
      this.publish(session)
      return this.publicSession(session)
    })
  }

  private async activateSerialized(id: string): Promise<SessionDetail> {
    const terminal = this.store.backend(id) === 'terminal'
    if (terminal) {
      this.terminalActivations.add(id)
      this.admissionClosed.add(id)
      let releaseDispatch: (() => void) | undefined
      try {
        const stored = await this.store.readAfterWrites(id)
        this.assertTerminalQueueSettled(id, true)
        await this.retireSdkOwnerForTerminalActivation(id)
        const hasQueue = Boolean(stored.queuedPrompts?.length)
        releaseDispatch = hasQueue ? this.holdDispatch(id) : undefined
        let hasOwner: boolean
        try {
          hasOwner = await this.terminalController.has(id)
        } catch (error) {
          throw Object.assign(
            new Error(
              `Terminal discovery has not settled for this session: ${
                error instanceof Error ? error.message : String(error)
              }`,
              { cause: error },
            ),
            { statusCode: 409 },
          )
        }
        if (!hasOwner) {
          if (!this.terminalController.reopen) {
            throw Object.assign(
              new Error('Reopening saved terminal sessions is not available'),
              { statusCode: 409 },
            )
          }
          const reopenStored = await this.store.readAfterWrites(id)
          this.launchingTerminalSessionIds.add(id)
          this.discoveryGeneration += 1
          try {
            await this.terminalController.reopen(
              id,
              reopenStored.cwd,
              reopenStored.title,
              reopenStored.runtime?.allowAllPermissions ?? true,
              reopenStored.runtime,
            )
          } catch (error) {
            throw Object.assign(
              new Error(
                `Unable to reopen terminal session from its saved Copilot state: ${
                  error instanceof Error ? error.message : String(error)
                }`,
                { cause: error },
              ),
              { statusCode: 409 },
            )
          } finally {
            this.discoveryGeneration += 1
            this.launchingTerminalSessionIds.delete(id)
          }
        }
        this.externalSessionIds.add(id)
        const opened = await this.store.setOpen(id, true, true)
        const ready = await this.reconcileReopenedTerminalStatus(id, opened)
        this.settleTerminalRecoveryForActivation(id)
        this.publish(ready)
        if (ready.queuedPrompts?.length) {
          await this.drainTerminalQueue(id, true)
        }
        return this.store.readAfterWrites(id)
      } finally {
        this.admissionClosed.delete(id)
        this.terminalActivations.delete(id)
        releaseDispatch?.()
      }
    }
    await this.store.readAfterWrites(id)
    this.assertTerminalQueueSettled(id)
    await this.openSession(id)
    const opened = await this.store.setOpen(id, true, true)
    this.publish(opened)
    return opened
  }

  async createSession(
    inputPath: string,
    terminalBacked = false,
    allowAllPermissions = true,
    provider: AgentProvider = 'copilot',
    model?: string,
    reasoningEffort?: RuntimeReasoningEffort,
    contextTier?: 'default' | 'long_context',
    mode?: AgentMode,
    launchId?: string,
    assertActive?: () => void,
  ): Promise<SessionDetail> {
    return this.launchCreations.run(this.store, launchId, () => withSessionCreateBoundary(async (beginCreate) => {
      if (provider !== 'copilot') {
        throw new Error(`Provider ${provider} is not handled by Copilot`)
      }
      if (mode !== undefined && !agentMode(mode)) {
        throw new RuntimeConfigurationError('Selected agent mode is not supported', 400)
      }
      const cwd = await this.validateDirectory(inputPath)
      const runtime = await this.creationRuntime(
        model,
        reasoningEffort,
        contextTier,
      )
      return this.publicSession(await this.runSessionCreation(() => {
        assertActive?.()
        beginCreate()
        return terminalBacked
          ? this.createTerminalSession(
            cwd,
            allowAllPermissions,
            runtime || mode ? { ...runtime, ...(mode ? { mode } : {}) } : undefined,
            launchId,
          )
          : this.createSdkSession(cwd, allowAllPermissions, runtime, mode, launchId)
      }))
    }))
  }

  private async createSdkSession(
    cwd: string,
    allowAllPermissions: boolean,
    runtime?: CreationRuntime,
    mode?: AgentMode,
    launchId?: string,
  ): Promise<SessionDetail> {
    let sdkSession: CopilotSessionLike
    sdkSession = await this.client.createSession({
      ...COPILOT_SDK_SESSION_DISCOVERY,
      ...COPILOT_SDK_SESSION_INTERACTION,
      workingDirectory: cwd,
      streaming: true,
      ...runtime,
      onPermissionRequest: allowAllPermissions
        ? async () => ({ kind: this.stopped ? 'user-not-available' : 'approve-once' })
        : (request, invocation) =>
            this.requestPermission(invocation.sessionId, request),
      onUserInputRequest: (request, invocation) =>
        this.requestUserInput(invocation.sessionId, request),
      onElicitationRequest: (context) => this.requestElicitation(context),
      onExitPlanModeRequest: this.copilotPlanHandler(() => sdkSession),
    })
    if (this.store.get(sdkSession.sessionId) || this.sessions.has(sdkSession.sessionId)) {
      throw new Error('The provider returned an existing session identity')
    }
    this.deletedSessionIds.add(sdkSession.sessionId)
    this.pendingSessionMetadata.set(sdkSession.sessionId, [])
    let committed = false
    try {
      if (this.stopped) throw new Error('The session service is stopping')
      this.installSdkOwner(sdkSession)
      this.hydratedSessions.add(sdkSession.sessionId)
      // The SDK has no initial mode, so it is set before the session is kept;
      // a refusal discards the new session like any other creation failure.
      if (mode) await sdkSession.rpc.mode.set({ mode })

      const now = new Date().toISOString()
      const session = await this.store.create(
        {
          id: sdkSession.sessionId,
          ...(launchId !== undefined ? { launchId } : {}),
          cwd,
          title: path.basename(cwd) || 'New session',
          updatedAt: now,
          status: 'idle',
          isOpen: true,
          messages: [],
          runtime: {
            allowAllPermissions,
            ...runtime,
            ...(mode ? { mode } : {}),
          },
        },
        { managedOpen: true, backend: 'sdk' },
      )
      committed = true
      this.deletedSessionIds.delete(sdkSession.sessionId)
      this.publish(session)
      this.flushSessionMetadata(sdkSession.sessionId)
      return session
    } catch (error) {
      if (!committed) {
        try {
          await this.disposeSdkIdentity(sdkSession.sessionId, sdkSession)
        } catch (cleanupError) {
          throw new AggregateError(
            [error, cleanupError],
            'Session creation failed and SDK cleanup is incomplete',
          )
        }
      }
      throw error
    } finally {
      this.pendingSessionMetadata.delete(sdkSession.sessionId)
    }
  }

  uploadFile(
    sessionId: string,
    filename: string,
    data: Buffer,
  ): Promise<SessionFileUpload> {
    return this.store.saveUpload(sessionId, filename, data)
  }

  async renameSession(id: string, title: string): Promise<SessionDetail> {
    await this.store.readAfterWrites(id)
    if (this.externalSessionIds.has(id)) {
      await this.terminalController.rename?.(id, title)
    } else {
      const session = await this.ensureLoaded(id)
      await session.rpc.name.set({ name: title })
    }
    const renamed = await this.store.renameSession(id, title)
    this.publish(renamed)
    return this.publicSession(renamed)
  }

  async providerRuntimeOptions(
    provider: AgentProvider,
  ): Promise<ProviderRuntimeOptions> {
    if (provider !== 'copilot') {
      throw new Error(`Provider ${provider} is not handled by Copilot`)
    }
    try {
      await this.refreshRuntimeModels()
    } catch (error) {
      throw new RuntimeConfigurationError(
        'Runtime models are temporarily unavailable. Try again.',
        503,
        { cause: error },
      )
    }
    return { models: [...this.runtimeModels.values()] }
  }

  async runtimeOptions(id: string): Promise<RuntimeOptions> {
    // Join a concurrent catalog refresh before the ordered state read yields.
    const [stored, options] = await Promise.all([
      this.store.readAfterWrites(id).then((session) => this.reconcileRuntimeStatus(session)),
      this.providerRuntimeOptions('copilot'),
    ])
    return {
      current: stored.runtime || {},
      models: options.models,
      status: stored.status,
    }
  }

  async configureRuntime(
    id: string,
    { baseModel, ...input }: ConfigureRuntimeInput,
  ): Promise<SessionDetail> {
    this.assertNotRetained(id, 'changing its runtime')
    // The model the settings were based on: a /model taken in since, during
    // the catalog refresh too, would be undone by settings that name it.
    const knownModel = baseModel ?? this.store.get(id)?.runtime?.model
    // A terminal's status is known once its log is taken in, below.
    const current = await this.store.readAfterWrites(id)
    if (!this.externalSessionIds.has(id) && (current.status === 'running' || current.status === 'waiting')) {
      throw new RuntimeConfigurationError('Runtime settings can only change while the session is idle', 409)
    }
    // The catalog comes first: from taking in the log to the relaunch nothing
    // waits on the network, so a turn logged meanwhile can't be missed.
    try {
      await this.refreshRuntimeModels()
    } catch (error) {
      throw new RuntimeConfigurationError(
        'Runtime models are temporarily unavailable. Try again.',
        503,
        { cause: error },
      )
    }
    return this.withTerminalQueueHeld(id, () => this.serializeLifecycle(
      id,
      () => this.configureRuntimeSerialized(id, input, knownModel),
    ))
  }

  private async configureRuntimeSerialized(
    id: string,
    input: ConfigureRuntimeInput,
    knownModel: string | undefined,
  ): Promise<SessionDetail> {
    let stored = await this.store.readAfterWrites(id)
    this.assertTerminalQueueSettled(id)
    this.queuedDispatches.assertAvailable(id)
    this.assertNotRetained(id, 'changing its runtime')
    stored = await this.assertStillIdleForRelaunch(id, () => new RuntimeConfigurationError(
      'Runtime settings can only change while the session is idle',
      409,
    ))
    if (this.externalSessionIds.has(id) && knownModel !== undefined && stored.runtime?.model !== knownModel) {
      throw lifecycleRefusal(
        'The session had new activity meanwhile, so nothing was changed. Try again.',
        'terminal-log-changed',
      )
    }
    const model = this.runtimeModels.get(input.model)
    if (!model) {
      throw new RuntimeConfigurationError('Selected model is not available', 400)
    }
    if (
      input.reasoningEffort &&
      !model.reasoningEfforts.includes(input.reasoningEffort)
    ) {
      throw new RuntimeConfigurationError(
        'Selected reasoning effort is not supported by this model',
        400,
      )
    }
    if (!model.contextTiers.includes(input.contextTier)) {
      throw new RuntimeConfigurationError(
        'Selected context tier is not supported by this model',
        400,
      )
    }
    const mode = input.mode || agentMode(stored.runtime?.mode) || 'interactive'
    const configuration: ConfigureRuntimeInput = { ...input, mode }
    const limits = this.modelPromptLimits.get(input.model)
    // Right before the relaunch: what Copilot logs from here on is this.
    const configuredAt = new Date().toISOString()
    const persistRuntime = async (appliedMode: AgentMode | undefined) => {
      const updated = await this.store.update(id, (session) => {
        session.runtime = {
          ...session.runtime,
          model: input.model,
          reasoningEffort: input.reasoningEffort,
          contextTier: input.contextTier,
          mode: appliedMode || agentMode(session.runtime?.mode),
          contextTokenLimit: limits && windowOf(limits, input.contextTier),
          contextEstimated: true,
          configuredAt,
        }
      })
      this.publish(updated)
      return this.publicSession(updated)
    }

    if (this.externalSessionIds.has(id)) {
      if (!this.terminalController.configure) {
        throw new Error('Terminal runtime configuration is not available')
      }
      if (!(await this.terminalController.configure(
        id,
        stored.cwd,
        configuration,
        relaunchRuntime(stored.runtime),
      ))) {
        throw new Error('External terminal is no longer available')
      }
      // Reconfiguring relaunched its Copilot process from the app.
      await this.store.claimTerminalRecovery(id)
    } else {
      const session = await this.ensureLoaded(id)
      const previousRuntime = await session.rpc.model.getCurrent()
      await session.rpc.model.switchTo({
        modelId: input.model,
        reasoningEffort: input.reasoningEffort,
        contextTier: input.contextTier,
      })
      try {
        await session.rpc.mode.set({ mode })
      } catch (error) {
        if (
          previousRuntime.modelId
        ) {
          try {
            await session.rpc.model.switchTo({
              modelId: previousRuntime.modelId,
              reasoningEffort: previousRuntime.reasoningEffort,
              contextTier: previousRuntime.contextTier,
            })
          } catch (rollbackError) {
            throw new AggregateError(
              [error, rollbackError],
              'Runtime configuration failed and the previous model could not be restored',
            )
          }
        }
        throw error
      }
    }
    return this.publicSession(await persistRuntime(mode))
  }

  private async replyRecoveredSdkPermission(
    sessionId: string,
    requestId: string,
    optionId: string,
    generation: number,
    providerRequestId: string,
  ): Promise<SessionDetail> {
    const key = `${sessionId}:${requestId}`
    const inFlight = this.recoveredPermissionReplies.get(key)
    if (inFlight) {
      if (inFlight.optionId !== optionId) {
        throw Object.assign(
          new Error('A different permission response is already being delivered.'),
          { statusCode: 409 },
        )
      }
      return inFlight.completion
    }
    const completion = this.deliverRecoveredSdkPermission(
      sessionId,
      requestId,
      optionId,
      generation,
      providerRequestId,
    ).finally(() => {
      if (this.recoveredPermissionReplies.get(key)?.completion === completion) {
        this.recoveredPermissionReplies.delete(key)
      }
    })
    this.recoveredPermissionReplies.set(key, { optionId, completion })
    return completion
  }

  private async deliverRecoveredSdkPermission(
    sessionId: string,
    requestId: string,
    optionId: string,
    generation: number,
    providerRequestId: string,
  ): Promise<SessionDetail> {
    const sdkSession = this.sessions.get(sessionId)
    const permissionApi = sdkSession?.rpc.permissions
    if (
      !sdkSession ||
      !permissionApi ||
      !this.isCurrentSdkOwner(sessionId, sdkSession, generation)
    ) {
      throw Object.assign(
        new Error('The recovered permission belongs to an older SDK runtime. Nothing was sent.'),
        { statusCode: 409 },
      )
    }
    const previous = this.store.sdkAcceptedReply(sessionId)
    if (
      previous &&
      (previous.generation !== generation ||
        previous.requestId !== requestId ||
        previous.kind !== 'permission' ||
        previous.optionId !== optionId)
    ) {
      throw Object.assign(
        new Error('A different permission response was already accepted. Nothing was sent.'),
        { statusCode: 409 },
      )
    }
    if (!previous) {
      const accepted = await this.store.acceptSdkReply(sessionId, generation, {
        requestId,
        kind: 'permission',
        optionId,
        providerRequestId,
      })
      if (!accepted) {
        throw Object.assign(
          new Error('The recovered permission changed before the response was saved. Nothing was sent.'),
          { statusCode: 409 },
        )
      }
    }
    const delivery = await permissionApi.handlePendingPermissionRequest({
      requestId: providerRequestId,
      result: optionId === 'allow-once'
        ? { kind: 'approve-once', approvedInteractively: true }
        : { kind: 'reject', feedback: 'Rejected from Agentic Remote' },
    })
    if (!delivery.success) {
      const pending = await permissionApi.pendingRequests()
      const settled = await this.store.settleSdkRecovery(
        sessionId,
        generation,
        {
          state: 'interrupted',
          message: pending.items.some((item) => item.requestId === providerRequestId)
            ? 'The provider did not confirm the saved permission response. Delivery is uncertain; it was not sent again.'
            : 'The provider no longer reports this permission request. The saved response remains unconfirmed and was not sent again.',
        },
      )
      if (settled) this.publish(settled)
      if (settled) return this.publicSession(settled)
      throw Object.assign(
        new Error('The recovered permission changed while its provider state was reconciled.'),
        { statusCode: 409, uncertainDelivery: true },
      )
    }
    if (!this.isCurrentSdkOwner(sessionId, sdkSession, generation)) {
      throw Object.assign(
        new Error('The SDK runtime changed while the permission response was being delivered.'),
        { statusCode: 409 },
      )
    }
    const remaining = await permissionApi.pendingRequests()
    if (remaining.items.some((item) => item.requestId === providerRequestId)) {
      throw Object.assign(
        new Error('The provider has not confirmed the permission response yet. Retry the same response.'),
        { statusCode: 409 },
      )
    }
    await this.store.clearPendingRequest(
      sessionId,
      'pendingPermission',
      requestId,
      { status: 'running', activity: 'Continuing recovered turn' },
    )
    await this.store.clearSdkReply(sessionId, generation, requestId)
    const observation = this.store.observeTranscript(
      sessionId,
      () => this.isCurrentSdkOwner(sessionId, sdkSession, generation),
    )
    const events = await sdkSession.getEvents()
    if (events.length) {
      await this.store.replaceMessages(
        sessionId,
        messagesFromHistory(events),
        observation,
      )
    }
    const lastLifecycle = this.liveForkEvents(sessionId, events).findLast(isForegroundLifecycleEvent)
    const completed =
      lastLifecycle?.type === 'assistant.turn_end' ||
      lastLifecycle?.type === 'session.idle'
    const settled = await this.store.settleSdkRecovery(
      sessionId,
      generation,
      completed
        ? { state: 'ready' }
        : {
            state: 'recovering',
            message: 'Permission answered. Recovering the provider turn before queued work can continue.',
          },
    )
    if (!settled) {
      throw Object.assign(
        new Error('The SDK recovery generation changed before the response settled.'),
        { statusCode: 409 },
      )
    }
    this.publish(settled)
    if (completed) {
      this.wakeSdkQueue(sessionId)
    } else {
      await this.settleAttachedSdkRecovery(sessionId, sdkSession, generation)
    }
    return this.publicSession(settled)
  }

  private async reconcileRuntimeStatus(
    stored: SessionDetail,
  ): Promise<SessionDetail> {
    if (
      stored.status === 'idle' ||
      !this.externalSessionIds.has(stored.id) ||
      // A delivery in progress is ahead of what the log says.
      this.store.queueDispatchAt(stored.id) ||
      this.activePrompts.has(stored.id) ||
      stored.pendingPermission ||
      stored.pendingUserInput
    ) {
      return stored
    }
    const events = this.liveForkEvents(stored.id, await this.sessionEventReader(stored.id))
    const latestLifecycle = events.findLast(
      (event) =>
        isForegroundLifecycleEvent(event) &&
        (event.type === 'assistant.turn_start' ||
          event.type === 'assistant.turn_end' ||
          event.type === 'session.idle' ||
          event.type === 'session.error' ||
          event.type === 'abort' ||
          event.type === 'session.shutdown'),
    )
    if (!latestLifecycle) {
      return stored
    }
    const status = statusFromEvents(events)
    if (status === 'waiting') {
      return stored
    }
    const reconciled = await this.store.updateIf(stored.id, (session) => {
      if (
        session.pendingPermission ||
        session.pendingUserInput ||
        status === session.status ||
        Date.parse(latestLifecycle.timestamp) < Date.parse(session.updatedAt)
      ) {
        return false
      }
      session.status = status
      if (status !== 'running') {
        session.activity = undefined
      }
      return true
    })
    if (reconciled) {
      this.publish(reconciled)
      return reconciled
    }
    return this.store.readAfterWrites(stored.id)
  }

  async restartSession(id: string): Promise<SessionDetail> {
    this.queuedDispatches.assertAvailable(id)
    return this.publicSession(await this.withTerminalQueueHeld(id, () =>
      this.serializeLifecycle(id, () => this.restartSerialized(id))))
  }

  /**
   * Restart, Clear and a settings change on a terminal session act on what its
   * log says now: a turn logged but not yet taken in makes it busy, and a
   * `/model` that has finished is in the runtime it relaunches. The queue
   * waits meanwhile, so taking the log in delivers nothing; it goes on after.
   */
  private async withTerminalQueueHeld<T>(
    id: string,
    operation: () => Promise<T>,
    // Recover is for a session in trouble, an unreadable log included.
    readsBlind = false,
  ): Promise<T> {
    if (!this.externalSessionIds.has(id)) return operation()
    this.heldTerminalQueues.set(id, (this.heldTerminalQueues.get(id) ?? 0) + 1)
    try {
      try {
        await this.syncSessionTranscript(id)
      } catch (error) {
        if (!readsBlind) {
          throw lifecycleRefusal(
            'The session log could not be read, so nothing was changed. Try again.',
            'terminal-log-unavailable',
            503,
            error,
          )
        }
        this.publishError(id, error)
      }
      return await operation()
    } finally {
      const held = (this.heldTerminalQueues.get(id) ?? 1) - 1
      if (held > 0) {
        this.heldTerminalQueues.set(id, held)
      } else {
        this.heldTerminalQueues.delete(id)
        if (this.externalSessionIds.has(id) && this.store.get(id)?.queuedPrompts?.length) this.wakeTerminalQueue(id)
      }
    }
  }

  /**
   * A relaunch acts on the session as taken in: it is idle, and for a
   * terminal its log hasn't changed since (a turn logged while this waited, or
   * a take-in that returned early). Without a log only a session with no
   * conversation yet passes, or, for Restart, one whose delivery never got a
   * log (a failed message or a pending handoff), which it recovers. Returns
   * the session as read for the check.
   */
  private async assertStillIdleForRelaunch(
    id: string,
    notIdle: () => Error,
    // Restart waits for a recovery seed's delivery, and recovers a delivery
    // that never got a log.
    restart = false,
  ): Promise<SessionDetail> {
    const external = this.externalSessionIds.has(id)
    let version: string | undefined
    try {
      version = external ? await this.sessionEventVersion(id) : undefined
    } catch (error) {
      throw lifecycleRefusal(
        'The session log could not be read, so nothing was changed. Try again.',
        'terminal-log-unavailable',
        503,
        error,
      )
    }
    // Read after the version, with no await after it: a send that started
    // meanwhile counts.
    const stored = this.store.get(id)
    if (!stored) throw new Error(`Session ${id} does not exist`)
    if (
      stored.status === 'running' ||
      stored.status === 'waiting' ||
      this.drainingSessions.has(id) ||
      this.dispatchingSessions.has(id) ||
      (restart && this.store.recoverySeed(id)?.state === 'dispatching')
    ) {
      throw notIdle()
    }
    if (
      external && (
        version === undefined
          ? stored.messages.some(({ role }) => role !== 'notice') &&
            !(restart && (stored.failedPrompt || this.store.terminalHandoff(id)))
          : version !== this.eventLogVersions.get(id)
      )
    ) {
      throw lifecycleRefusal(
        'The session had new activity meanwhile, so nothing was changed. Try again.',
        'terminal-log-changed',
      )
    }
    return stored
  }

  private async restartSerialized(id: string): Promise<SessionDetail> {
    await this.store.readAfterWrites(id)
    this.assertTerminalQueueSettled(id)
    this.queuedDispatches.assertAvailable(id)
    // Restart attaches a provider owner; a retained record would be live yet
    // hidden or read-only. Reopen is the one path that clears retention.
    this.assertNotRetained(id, 'restarting it')
    const stored = await this.assertStillIdleForRelaunch(id, () =>
      lifecycleRefusal('Session can only restart while idle', 'restart.not-idle'), true)
    const pendingHandoff = this.store.terminalHandoff(id)
    let terminalRestarted = false
    if (this.externalSessionIds.has(id)) {
      let restartError: unknown
      try {
        terminalRestarted =
          Boolean(this.terminalController.restart) &&
          await this.terminalController.restart!(id, stored.cwd, relaunchRuntime(stored.runtime))
      } catch (error) {
        restartError = error
      }
      if (!terminalRestarted) {
        const ownerStopped =
          (await this.terminalController.ownerStopped?.(id)) === true
        if (!ownerStopped) {
          if (restartError) throw restartError
          throw new Error(
            'The terminal owner is still available or could not be confirmed stopped',
          )
        }
      }
      if (!terminalRestarted && !this.store.isManagedOpen(id)) {
        throw new Error('External terminal is no longer available')
      }
      // Restarted in place: the app relaunched its Copilot process.
      if (terminalRestarted) await this.store.claimTerminalRecovery(id)
    }
    if (!terminalRestarted) {
      // Retired before anything is torn down. A read that settles while the
      // old runtime is being disconnected still answers for it, and releasing
      // the queue on that answer sends the prompt into the runtime being
      // replaced.
      this.backgroundTaskGenerations.set(
        id, (this.backgroundTaskGenerations.get(id) ?? 0) + 1,
      )
      const active = this.sessions.get(id)
      if (active) {
        await active.disconnect()
        this.removeSdkOwner(id, active)
      }
      this.activePrompts.delete(id)
      const previousTasks = this.backgroundTaskTracker.get(id)
      this.backgroundTaskSyncs.delete(id)
      this.backgroundTaskResyncNeeded.delete(id)
      this.backgroundTaskTracker.remove(id)
      this.replaceBackgroundTasks(id, [], previousTasks.supported)
      const attached = await this.attachSdkSession(id)
      try {
        await this.store.setBackend(id, 'sdk')
      } catch (error) {
        if (this.sessions.get(id) === attached) {
          await attached.disconnect()
          this.removeSdkOwner(id, attached)
        }
        throw error
      }
      this.externalSessionIds.delete(id)
      const sync = this.syncSdkBackgroundRoster(id, attached, { wakeQueue: false })
      void this.syncBackgroundTasks(id, attached, sync).catch((error: unknown) =>
        this.publishError(id, error),
      )
      // The restarted queue needs the new owner's roster, not its progress output.
      await sync.roster.catch(() => undefined)
    }
    if (stored.failedPrompt && stored.failedPrompt.reason !== 'terminal-start-timeout') {
      await this.store.clearFailedPrompt(id, stored.failedPrompt.failedAt)
    }
    if (pendingHandoff) {
      await this.store.expireTerminalHandoff(id, pendingHandoff.id, this.store.observeTranscript(id), { afterRestart: true })
    }
    const restarted = await this.store.update(id, (session) => {
      session.status = 'idle'
      session.activity = undefined
      session.pendingPermission = undefined
      session.updatedAt = new Date().toISOString()
    })
    this.publish(restarted)
    // Only an SDK session drains through this path. A tmux session keeps its
    // own runtime, and waking it here would start a second owner beside it.
    if (restarted.queuedPrompts?.length && !terminalRestarted) {
      this.wakeSdkQueue(id)
    }
    return restarted
  }

  async moveToTerminal(id: string): Promise<SessionDetail> {
    this.queuedDispatches.assertAvailable(id)
    return this.publicSession(await this.serializeLifecycle(id, () => this.moveToTerminalSerialized(id)))
  }

  private async moveToTerminalSerialized(id: string): Promise<SessionDetail> {
    const stored = await this.store.readAfterWrites(id)
    this.assertTerminalQueueSettled(id)
    this.queuedDispatches.assertAvailable(id)
    this.assertNotRetained(id, 'moving it to tmux')
    if (this.store.backend(id) === 'terminal') {
      return stored
    }
    if (
      stored.status !== 'idle' ||
      this.drainingSessions.has(id) ||
      this.dispatchingSessions.has(id) ||
      this.store.recoverySeed(id)?.state === 'dispatching'
    ) {
      throw new Error('Session can only move to tmux while idle')
    }
    if (!this.terminalController.create) {
      throw new Error('Terminal-backed sessions are not available')
    }
    this.movingSdkToTerminal.add(id)
    try {
      return await this.completeMoveToTerminal(id, this.terminalController.create)
    } finally {
      this.movingSdkToTerminal.delete(id)
      if (this.store.inspect(id, (session) => Boolean(session.queuedPrompts?.length))) {
        if (this.externalSessionIds.has(id)) {
          this.sdkDrainRequested.delete(id)
          this.wakeTerminalQueue(id)
        } else if (this.sessions.has(id)) {
          this.wakeSdkQueue(id)
        }
      }
    }
  }

  private async completeMoveToTerminal(
    id: string,
    create: NonNullable<TerminalSessionController['create']>,
  ): Promise<SessionDetail> {
    const loading = this.loadingSessions.get(id)
    if (loading) {
      await loading
    }
    // Use the same socket for launch and rollback, even when default is
    // the selected socket or another server cannot be inventoried.
    const scope = { socket: await launchTmuxSocket() }
    const active = this.sessions.get(id)
    if (active) {
      // Disconnection would abandon live SDK work. Only a fresh full roster
      // can clear the owner, not the capped and possibly stale task panel.
      const sync = this.syncSdkBackgroundRoster(id, active, { wakeQueue: false })
      const requested = sync.roster
      const roster = await requested.catch(() => undefined)
      const current = this.backgroundTaskSyncs.get(id)
      if (
        roster?.listed === undefined || !roster.owns() ||
        sync.roster !== requested || (current && current.roster !== requested)
      ) {
        throw queueConflict('Cannot verify that background tasks have finished. Try moving to tmux again.')
      }
      if (roster.listed.some((task) => {
        const status = normalizeBackgroundTaskStatus(task.status)
        return status === 'running' || status === 'queued'
      })) {
        throw new Error('Session can only move to tmux once its background tasks finish')
      }
      await active.disconnect()
      this.removeSdkOwner(id, active)
    }
    this.hydratedSessions.delete(id)
    this.backgroundTaskTracker.remove(id)
    this.backgroundTaskSyncs.delete(id)
    this.launchingTerminalSessionIds.add(id)
    this.discoveryGeneration += 1
    let launchAttempted = false
    try {
      // The retiring SDK can still record permission changes during disconnect.
      let launch = await this.store.readAfterWrites(id)
      if (launch.runtime?.allowAllPermissions === undefined) {
        launch = await this.store.update(id, (session) => {
          if (session.runtime?.allowAllPermissions !== undefined) return
          session.runtime = {
            ...session.runtime,
            allowAllPermissions: false,
          }
        })
      }
      await create.call(this.terminalController,
        id,
        launch.cwd,
        launch.title,
        launch.runtime?.allowAllPermissions === true,
        launch.runtime,
        { ...scope, onLaunchAttempt: () => { launchAttempted = true } },
      )
      const migrated = await this.store.setBackend(id, 'terminal')
      this.externalSessionIds.add(id)
      this.publish(migrated)
      return migrated
    } catch (error) {
      try {
        if (launchAttempted) await this.activeSessionStopper(id, scope)
        await this.ensureLoaded(id)
      } catch (rollbackError) {
        throw new AggregateError(
          [error, rollbackError],
          'Moving the session to tmux failed and the SDK session could not be restored',
        )
      }
      throw error
    } finally {
      this.launchingTerminalSessionIds.delete(id)
      this.discoveryGeneration += 1
    }
  }

  async clearConversation(id: string): Promise<SessionDetail> {
    this.queuedDispatches.assertAvailable(id)
    this.assertRecoverySeedReplacementAvailable(id)
    const queuedAtClick = new Set(this.store.get(id)?.queuedPrompts?.map((prompt) => prompt.id))
    return this.withTerminalQueueHeld(id, () => this.clearHeld(id, queuedAtClick))
  }

  private async clearHeld(id: string, queuedAtClick: ReadonlySet<string>): Promise<SessionDetail> {
    const observed = this.store.observeTranscript(id)
    try {
      return this.publicSession(await this.admissions.exclusive(id, (ownership) =>
        this.serializeLifecycle(id, async () => {
          if (ownership.joinedActivity) {
            throw Object.assign(new Error('A prompt or command was admitted while Clear waited; nothing was cleared'), { statusCode: 409 })
          }
          return this.clearSerialized(id, {
            ...observed,
            isCurrent: () => ownership.isCurrent() &&
              !this.activePrompts.has(id) && !this.drainingSessions.has(id) &&
              !(this.dispatchingSessions.get(id) || 0),
          }, undefined, queuedAtClick)
        }),
      ))
    } finally {
      this.wakeDeferredQueue(id)
    }
  }

  async recoverConversation(
    id: string,
    reason: SessionRecoveryReason,
  ): Promise<SessionDetail> {
    this.queuedDispatches.assertAvailable(id)
    this.assertRecoverySeedReplacementAvailable(id)
    return this.withTerminalQueueHeld(id, () => this.recoverHeld(id, reason), true)
  }

  private async recoverHeld(id: string, reason: SessionRecoveryReason): Promise<SessionDetail> {
    const observed = this.store.observeTranscript(id)
    let recovered: SessionDetail
    try {
      recovered = await this.admissions.exclusive(id, (ownership) =>
        this.serializeLifecycle(id, async () => {
          if (ownership.joinedActivity) {
            throw Object.assign(
              new Error('A prompt or command was admitted while recovery waited; nothing was replaced'),
              { statusCode: 409 },
            )
          }
          await this.assertRecoveryBackgroundTasksSettled(id)
          return this.clearSerialized(id, {
            ...observed,
            isCurrent: () => ownership.isCurrent() &&
              !this.activePrompts.has(id) && !this.drainingSessions.has(id) &&
              !(this.dispatchingSessions.get(id) || 0),
          }, reason)
        }),
      )
    } finally {
      this.wakeDeferredQueue(id)
    }
    // The identity is durable; provider completion must not hold the node
    // response (and the hub's replacement metadata carry-over) open.
    this.scheduleRecoverySeedDispatch(recovered.id)
    return this.publicSession(recovered)
  }

  private async clearSerialized(
    id: string,
    observed: TranscriptObservation,
    recoveryReason?: SessionRecoveryReason,
    queuedAtClick?: ReadonlySet<string>,
  ): Promise<SessionDetail> {
    let stored = await this.store.readAfterWrites(id)
    // Clearing builds a live replacement; from a retained record it would be
    // live yet hidden behind the archive or interruption.
    this.assertNotRetained(id, recoveryReason ? 'recovering its conversation' : 'clearing it')
    this.assertTerminalQueueSettled(id)
    this.queuedDispatches.assertAvailable(id)
    this.assertRecoverySeedReplacementAvailable(id)
    const stalePending =
      stored.pendingPermission?.stale === true ||
      stored.pendingUserInput?.stale === true
    if (
      recoveryReason &&
      hasActiveBackgroundTasks(this.backgroundTaskTracker.get(id))
    ) {
      throw Object.assign(new Error(
        'Wait for queued or running background tasks to finish before recovering the conversation',
      ), { statusCode: 409 })
    }
    if (!recoveryReason) {
      stored = await this.assertStillIdleForRelaunch(id, () =>
        Object.assign(new Error('Conversation can only be cleared while the session is idle'), { statusCode: 409 }))
      // Taking in the log, or the wait for these locks, can accept a message; Clear would drop it.
      if (stored.queuedPrompts?.some((prompt) => !queuedAtClick?.has(prompt.id))) {
        throw Object.assign(new Error('A message was queued meanwhile; nothing was cleared'), { statusCode: 409 })
      }
    }
    if (
      (recoveryReason && (
        stored.status === 'running' ||
        stored.status === 'waiting' ||
        this.drainingSessions.has(id) ||
        (this.dispatchingSessions.get(id) || 0) > 0
      )) ||
      ((stored.pendingPermission || stored.pendingUserInput) &&
        !(recoveryReason && stalePending)) ||
      this.activePrompts.has(id) ||
      !this.store.isCurrentTranscript(id, observed)
    ) {
      throw Object.assign(new Error(
        recoveryReason
          ? 'Conversation can only be recovered from an idle, error, or stale-interaction state'
          : 'Conversation can only be cleared while the session is idle',
      ), { statusCode: 409 })
    }
    const pendingContext = stored.pendingUserInput?.stale
      ? `Unresolved user-input request before restart: ${stored.pendingUserInput.question}`
      : undefined
    const recoveryBrief = recoveryReason
      ? buildRecoveryBrief([
          ...stored.messages,
          ...(pendingContext
            ? [{
                id: randomUUID(),
                role: 'notice' as const,
                content: pendingContext,
                createdAt: new Date().toISOString(),
              }]
            : []),
        ])
      : undefined
    const runtime = relaunchRuntime(stored.runtime)
    const replacementId = randomUUID()
    this.deletedSessionIds.add(id)
    this.deletedSessionIds.add(replacementId)
    this.forgetEventLog(id)
    this.discoveryGeneration += 1
    this.pendingSessionMetadata.set(replacementId, [])
    let fresh: CopilotSessionLike | undefined
    let original: CopilotSessionLike | undefined
    let committed = false
    let cleared: SessionDetail | undefined
    const cleanupErrors: unknown[] = []
    const terminalBacked = this.externalSessionIds.has(id)
    const commitReplacement = async () => {
      try {
        const replacementObservation = {
          ...observed,
          isCurrent: () => observed.isCurrent?.() !== false &&
            (terminalBacked || this.sessions.get(id) === original),
        }
        cleared = recoveryReason && recoveryBrief
          ? await this.store.replaceWithRecoveredSession(
              id,
              replacementId,
              recoveryReason,
              recoveryBrief.messageCount,
              recoveryBrief.truncated,
              recoveryBrief.prompt,
              replacementObservation,
              terminalBacked,
            )
          : await this.store.replaceWithClearedSession(
              id,
              replacementId,
              replacementObservation,
              terminalBacked,
            )
      } catch (error) {
        if (!(error instanceof SessionReplacementCleanupError)) throw error
        cleared = error.replacement
        cleanupErrors.push(error)
      }
      committed = true
      this.terminalSteers.delete(id)
    }
    try {
      if (terminalBacked) {
        if (!this.terminalController.reset) {
          throw new Error('Terminal conversation reset is not available')
        }
        const reset = await this.terminalController.reset(
          id,
          replacementId,
          stored.cwd,
          runtime,
          commitReplacement,
        )
        if (!reset) {
          throw new Error('External terminal is no longer available')
        }
        if (!committed) {
          throw new Error('Terminal reset did not commit the replacement session')
        }
        this.externalSessionIds.delete(id)
        this.externalSessionIds.add(replacementId)
        try {
          if (this.terminalController.rename &&
            !(await this.terminalController.rename(replacementId, stored.title))) {
            throw new Error('The cleared terminal session is no longer available to rename')
          }
        } catch (error) {
          cleanupErrors.push(error)
        }
      } else {
        original = this.sessions.get(id)
        // The SDK takes a model and tier together, or neither.
        const full = runtime?.model && runtime.contextTier
          ? { model: runtime.model, contextTier: runtime.contextTier, reasoningEffort: runtime.reasoningEffort ?? undefined, mode: runtime.mode ?? undefined }
          : undefined
        try {
          fresh = await this.client.createSession({
            ...COPILOT_SDK_SESSION_DISCOVERY,
            ...COPILOT_SDK_SESSION_INTERACTION,
            sessionId: replacementId,
            workingDirectory: stored.cwd,
            streaming: true,
            model: full?.model,
            contextTier: full?.contextTier,
            onPermissionRequest: stored.runtime?.allowAllPermissions
              ? async () => ({ kind: this.stopped ? 'user-not-available' : 'approve-once' })
              : (request, invocation) =>
                  this.requestPermission(invocation.sessionId, request),
            onUserInputRequest: (request, invocation) =>
              this.requestUserInput(invocation.sessionId, request),
            onElicitationRequest: (context) => this.requestElicitation(context),
            onExitPlanModeRequest: this.copilotPlanHandler(() => fresh),
          })
        } catch (error) {
          this.publishError(replacementId, error)
        }
        if (fresh) {
          this.installSdkOwner(fresh, replacementId)
          this.hydratedSessions.add(replacementId)
        }
        if (fresh && full) {
          await fresh.rpc.model
            .switchTo({
              modelId: full.model,
              reasoningEffort: full.reasoningEffort,
              contextTier: full.contextTier,
            })
            .catch((error: unknown) =>
              this.publishError(replacementId, error),
            )
        }
        // A session can keep a mode without a model, and a fresh one always
        // starts Interactive.
        const storedMode = full?.mode || agentMode(stored.runtime?.mode)
        if (fresh && (full || (storedMode && storedMode !== 'interactive'))) {
          await fresh.rpc.mode
            .set({ mode: storedMode || 'interactive' })
            .catch((error: unknown) =>
              this.publishError(replacementId, error),
            )
        }
        await commitReplacement()
      }
      if (!cleared) throw new Error('Conversation replacement was not committed')
      this.deletedSessionIds.delete(replacementId)
      this.forgetSdkReplies(id)
      for (const [requestId, permission] of this.permissions) {
        if (permission.sessionId === id) {
          permission.resolve({ kind: 'user-not-available' })
          this.permissions.delete(requestId)
        }
      }
      for (const [requestId, input] of this.userInputs) {
        if (input.sessionId === id) {
          input.resolve({ answer: '', wasFreeform: true })
          this.userInputs.delete(requestId)
        }
      }
      this.eventLogFingerprints.delete(id)
      this.eventLogVersions.delete(id)
      this.takenInWithoutCatalog.delete(id)
      this.transcriptChangesTakenAt.delete(id)
      this.transcriptTakeInCosts.delete(id)
      this.awaitedTranscriptEchoes.delete(id)
      this.terminalHandoffRechecks.delete(id)
      this.terminalDropsSeen.delete(id)
      this.terminalHandoffQuiet.delete(id)
      this.workspaceVersions.delete(id)
      this.backgroundTaskSyncs.delete(id)
      this.backgroundTaskTracker.remove(id)
      this.liveTranscriptWatermarks.delete(id)
      this.liveActivityEvents.delete(id)
      this.activePrompts.delete(id)
      this.queueOperations.delete(id)
      this.clearTerminalQueueRetry(id)
      this.startupTerminalQueues.delete(id)
      this.terminalUserInputChecks.delete(id)
      this.terminalUpdateChecks.delete(id)
      this.answeredTerminalPermissions.delete(id)
      this.answeredTerminalInputs.delete(id)
      // Anything still waiting to be done for the old session has to follow it
      // here. A recovery marker moves across with the conversation, and a
      // clearance still being retried would otherwise look for a session that
      // is gone and give up, leaving the accepted prompt recoverable again.
      this.replacedInto.set(id, replacementId)
      this.emit('event', {
        type: 'session.removed',
        sessionId: id,
        replacedBy: replacementId,
      })
      this.publish(cleared)
      this.flushSessionMetadata(replacementId)
      // Both terminal and SDK histories remain recoverable until replacement
      // commits. Cleanup failure cannot undo an already accepted clear.
      try {
        await this.disposeSdkIdentity(id, original)
        await removeCopilotSessionFiles(id)
      } catch (error) {
        cleanupErrors.push(error)
      }
      for (const error of cleanupErrors) this.publishError(replacementId, error)
      return this.store.get(replacementId) || cleared
    } catch (error) {
      if (!committed) {
        try {
          if (terminalBacked) await this.activeSessionStopper(replacementId)
          await this.disposeSdkIdentity(replacementId, fresh)
          await removeCopilotSessionFiles(replacementId)
        } catch (cleanupError) {
          throw new AggregateError(
            [error, cleanupError],
            `Clearing failed and replacement ${terminalBacked ? 'terminal' : 'SDK'} cleanup is incomplete`,
          )
        }
      }
      throw error
    } finally {
      this.pendingSessionMetadata.delete(replacementId)
      if (this.transcriptInFlight) {
        await this.transcriptInFlight
      }
      if (!committed) this.deletedSessionIds.delete(id)
      this.discoveryGeneration += 1
    }
  }

  private async createTerminalSession(
    cwd: string,
    allowAllPermissions: boolean,
    runtime?: SessionRuntimeInfo,
    launchId?: string,
  ): Promise<SessionDetail> {
    if (!this.terminalController.create) {
      throw new Error('Terminal-backed sessions are not available')
    }
    const sessionId = randomUUID()
    const title = path.basename(cwd) || 'New session'
    let committed = false
    this.launchingTerminalSessionIds.add(sessionId)
    this.discoveryGeneration += 1
    try {
      if (runtime) {
        await this.terminalController.create(
          sessionId,
          cwd,
          title,
          allowAllPermissions,
          runtime,
        )
      } else {
        await this.terminalController.create(
          sessionId,
          cwd,
          title,
          allowAllPermissions,
        )
      }
      if (this.stopped) throw new Error('The session service is stopping')
      const now = new Date().toISOString()
      const session = await this.store.create(
        {
          id: sessionId,
          ...(launchId !== undefined ? { launchId } : {}),
          cwd,
          title,
          updatedAt: now,
          status: 'idle',
          isOpen: true,
          messages: [],
          runtime: {
            allowAllPermissions,
            ...runtime,
          },
        },
        { managedOpen: true, backend: 'terminal' },
      )
      committed = true
      this.externalSessionIds.add(sessionId)
      this.publish(session)
      return session
    } catch (error) {
      if (!committed) {
        this.deletedSessionIds.add(sessionId)
        try {
          await this.activeSessionStopper(sessionId)
          await removeCopilotSessionFiles(sessionId)
        } catch (cleanupError) {
          throw new AggregateError(
            [error, cleanupError],
            'Terminal creation failed and cleanup is incomplete',
          )
        }
      }
      throw error
    } finally {
      this.launchingTerminalSessionIds.delete(sessionId)
      this.discoveryGeneration += 1
    }
  }

  private async creationRuntime(
    model?: string,
    reasoningEffort?: RuntimeReasoningEffort,
    contextTier?: 'default' | 'long_context',
    { models, defaultEffort = true }: {
      /** A catalog the caller already read. */
      models?: readonly RuntimeModelOption[]
      /** Whether a missing effort takes the model's first one. */
      defaultEffort?: boolean
    } = {},
  ): Promise<CreationRuntime | undefined> {
    const modelId = model?.trim()
    if (!modelId) {
      if (reasoningEffort?.trim() || contextTier) {
        throw new RuntimeConfigurationError(
          'A model is required when setting effort or context',
          400,
        )
      }
      return undefined
    }
    const selected = (models ?? (await this.providerRuntimeOptions('copilot')).models)
      .find((candidate) => candidate.id === modelId)
    if (!selected) {
      throw new RuntimeConfigurationError('Selected model is not available', 400)
    }
    const effort = reasoningEffort || (defaultEffort ? selected.reasoningEfforts[0] : undefined)
    const tier = contextTier || 'default'
    if (effort && !selected.reasoningEfforts.includes(effort)) {
      throw new RuntimeConfigurationError(
        'Selected reasoning effort is not supported by this model',
        400,
      )
    }
    if (!selected.contextTiers.includes(tier)) {
      throw new RuntimeConfigurationError(
        'Selected context tier is not supported by this model',
        400,
      )
    }
    const limits = this.modelPromptLimits.get(modelId)
    return {
      model: modelId,
      ...(effort ? { reasoningEffort: effort } : {}),
      contextTier: tier,
      contextTokenLimit: limits && windowOf(limits, tier),
      contextEstimated: true,
    }
  }

  async steerMessage(_sessionId: string, _input: SteerMessageInput): Promise<SessionDetail> {
    // Immediate can start a turn when idle; clientTurnId labels delivery, it cannot guard it.
    throw Object.assign(queueConflict('This Copilot SDK cannot steer only the selected turn. Nothing was sent.'), {
      uncertainDelivery: false,
    })
  }

  async sendMessage(
    sessionId: string,
    rawContent: string,
    enqueue = false,
    acknowledgedFailure?: string,
    replaceTerminalDraft = false,
    deliveryId?: string,
  ): Promise<SessionDetail> {
    try {
      if (deliveryId !== undefined) {
        if (replaceTerminalDraft || acknowledgedFailure) {
          throw Object.assign(queueConflict('Identified delivery cannot replace a draft or acknowledge another prompt.'), { uncertainDelivery: false })
        }
        const receipt = this.store.get(sessionId)
        if (this.admissions.launchBlocked(sessionId) &&
            receipt?.promptReceipts?.some((entry) => entry.deliveryId === deliveryId)) return this.publicSession(receipt)
        return await this.admissions.run(sessionId, async () => {
          // A retry reads the durable receipt even after cancellation or retention.
          const existing = this.store.get(sessionId)
          if (!existing?.promptReceipts?.some((receipt) => receipt.deliveryId === deliveryId)) {
            if (this.stopped || this.deletingSessions.has(sessionId)) throw queueConflict('The session service is stopping.')
            this.assertSendNotHeld(sessionId)
            this.assertFitsTerminal(sessionId, rawContent.trim())
          }
          const accept = () => this.store.acceptIdentifiedPrompt(sessionId, deliveryId, rawContent, enqueue)
          const live = this.externalSessionIds.has(sessionId)
          const accepted = await (live ? this.admitToLiveTerminal(sessionId, { accepted: false }, accept) : accept())
          this.admissions.markCommitted(sessionId)
          if (live) this.terminalDrainRequested.add(sessionId)
          else this.sdkDrainRequested.add(sessionId)
          this.publish(accepted)
          return this.publicSession(accepted)
        })
      }
      return await this.admissions.run(sessionId, async () =>
        this.publicSession(await this.sendAdmittedMessage(
          sessionId,
          rawContent,
          enqueue,
          acknowledgedFailure,
          replaceTerminalDraft,
        )))
    } finally {
      this.wakeDeferredQueue(sessionId)
    }
  }

  private async sendAdmittedMessage(
    sessionId: string,
    rawContent: string,
    enqueue: boolean,
    acknowledgedFailure?: string,
    replaceTerminalDraft = false,
    answerDelivery?: TerminalAnswerDelivery,
    releaseTerminalImmediate?: () => void,
  ): Promise<SessionDetail> {
    const content = rawContent.trim()
    if (this.stopped) throw Object.assign(queueConflict('The session service is stopping.'), { uncertainDelivery: false })
    if (this.store.get(sessionId)?.queuedDispatch && (!enqueue || acknowledgedFailure)) {
      this.queuedDispatches.assertAvailable(sessionId)
    }
    if (!content) {
      throw Object.assign(new Error('Message cannot be empty'), { uncertainDelivery: false })
    }
    this.assertFitsTerminal(sessionId, content)
    if (replaceTerminalDraft && enqueue) {
      throw Object.assign(
        new Error('Terminal draft replacement is only available for immediate sends.'),
        { statusCode: 409, uncertainDelivery: false },
      )
    }
    this.assertRecoveryClaimAvailable(sessionId, acknowledgedFailure)
    this.assertRecoveryAttemptAvailable(sessionId, acknowledgedFailure)
    if (
      !releaseTerminalImmediate &&
      !answerDelivery &&
      (
        this.store.backend(sessionId) === 'terminal' ||
        this.externalSessionIds.has(sessionId)
      )
    ) {
      return this.serializeTerminalImmediate(sessionId, (releaseOrder) =>
        this.sendAdmittedMessage(
          sessionId,
          rawContent,
          enqueue,
          acknowledgedFailure,
          replaceTerminalDraft,
          answerDelivery,
          releaseOrder,
        ))
    }
    await this.store.readAfterWrites(sessionId)
    this.assertTerminalQueueSettled(sessionId)
    // Before any recovery token is claimed: a queued send must not consume it.
    this.assertSendNotHeld(sessionId)
    if (this.admissionClosed.has(sessionId)) {
      // Reopening, and the prompt that was already queued has not been
      // claimed yet. Starting a turn now would put this one in front of it.
      throw Object.assign(new Error('The session is still reopening'), {
        // Carries a status so the reason reaches the reader. Left
        // unclassified it was reported as a generic server error,
        // which says nothing about what to do next.
        statusCode: 409,
        uncertainDelivery: false,
      })
    }
    const claim = await this.claimFailure(sessionId, content, acknowledgedFailure)
    const delivery: DeliveryBoundary = claim ?? { accepted: false }
    delivery.ordered = releaseTerminalImmediate
    let sent: SessionDetail
    try {
      // The failure this send is answering, and only when it is answering
      // one. Passing the current marker for every send let an unrelated
      // message take it with it on its way to the queue.
      // Held for the whole dispatch, not just the checks. Detection, pane
      // capture and delivery are all awaited, and a suspension finishing
      // during any of them would put the runtime down under a turn already on
      // its way.
      const releaseDispatch = this.holdDispatch(sessionId)
      try {
        sent = await this.sendAdmitted(
          sessionId,
          content,
          enqueue,
          claim?.failedAt,
          delivery,
          replaceTerminalDraft,
          answerDelivery,
        )
      } finally {
        releaseDispatch()
      }
    } catch (error) {
      if (delivery.accepted) {
        await this.settleRecoveryResend(sessionId, content, claim, this.store.get(sessionId))
        throw this.submissionFailure(error, sessionId, claim, true)
      }
      claim?.release()
      throw this.submissionFailure(error, sessionId, claim, false)
    }
    return this.settleRecoveryResend(sessionId, content, claim, sent)
  }

  private async claimFailure(
    sessionId: string,
    submitted: string,
    acknowledged?: string,
  ): Promise<RecoveryResendClaim | undefined> {
    this.assertRecoveryClaimAvailable(sessionId, acknowledged)
    const stored = this.store.get(sessionId)?.failedPrompt
    if (acknowledged === undefined && stored?.failedAt?.startsWith('resend:') &&
      stored.content.trim() === submitted.trim()) {
      throw new SubmissionError(
        'This text belongs to an unresolved recovery. Check the conversation and use its current recovery decision before retrying.',
        409,
        { sessionId, failedAt: stored.failedAt, accepted: false },
      )
    }
    // A name this message had before a resend renamed it: the same message,
    // sent again meanwhile, answered with its current name and never sent.
    const renamed = acknowledged !== undefined && stored?.failedAt !== acknowledged &&
      stored?.replaces?.includes(acknowledged) === true
    if (acknowledged !== undefined && stored?.failedAt !== acknowledged && !renamed) {
      throw Object.assign(
        new Error(
          'That recovery decision has already been used. Review the current recovered prompt before sending it again.',
        ),
        // Refused before anything was handed over: a definite no.
        { statusCode: 409, uncertainDelivery: false },
      )
    }
    if (renamed) {
      // Nothing is written for an old name: the current one decides, as any
      // Send that carries it.
      throw new SubmissionError(
        "This message was sent again meanwhile. Nothing was sent now: check the conversation, then send it again only if it's needed.",
        409, { sessionId, failedAt: stored.failedAt, accepted: false }, { uncertainDelivery: true },
      )
    }
    if (!stored) {
      return undefined
    }
    const isResend =
      (acknowledged !== undefined && acknowledged === stored.failedAt) ||
      (stored.failedAt === undefined &&
        stored.content.trim() === submitted.trim())
    if (!isResend) {
      return undefined
    }
    const priorAttempt = this.store.recoveryResend(sessionId)
    if (priorAttempt) {
      if (priorAttempt.accepted) {
        this.restoreRecoveryAcknowledgement(sessionId, priorAttempt.failedAt, priorAttempt.content)
        throw new SubmissionError(
          'That recovery was already delivered. Only its saved acknowledgement will be retried; nothing was resent.',
          409, { sessionId, failedAt: priorAttempt.failedAt, accepted: false },
        )
      }
      // An attempted-delivery token is not another authorization. With no
      // durable receipt, prepare a distinct decision without sending input.
      const next = `resend:${randomUUID()}`
      const prepared = await this.store.prepareRecoveryDecision(sessionId, priorAttempt.failedAt, next)
      this.publish(prepared)
      throw new SubmissionError(
        'The earlier recovery attempt has an unresolved delivery receipt. Nothing was resent. A new decision is ready: check the conversation and terminal, then send again only if another attempt is needed.',
        409, { sessionId, failedAt: next, accepted: false }, { uncertainDelivery: true },
      )
    }
    const key = `${sessionId}:${stored.failedAt ?? 'legacy'}`
    if (this.claimedFailures.has(key)) {
      throw Object.assign(
        new Error('That recovery decision is still being dispatched.'),
        { statusCode: 409, uncertainDelivery: false },
      )
    }
    // Distinct from timestamp-based queue failures, including in the same
    // millisecond: this attempt's acknowledgement must not clear a later one.
    const failedAt = `resend:${randomUUID()}`
    const replacementKey = `${sessionId}:${failedAt}`
    this.claimedFailures.add(key)
    this.claimedFailures.add(replacementKey)
    const release = () => {
      this.claimedFailures.delete(key)
      this.claimedFailures.delete(replacementKey)
      this.recoveryClaims.delete(failedAt)
      // Hidden while it was out; a refused resend has to show again.
      const current = this.store.get(this.recoverySessionId(sessionId))
      if (current) {
        try {
          this.publish(current)
        } catch {
          // The caller's own error says what happened to the resend.
        }
      }
    }
    const claim: RecoveryResendClaim = { failedAt, accepted: false, release }
    let claimed: SessionDetail
    try {
      claimed = await this.store.claimFailedPrompt(sessionId, stored, submitted, failedAt)
    } catch (error) {
      release()
      throw error
    }
    this.recoveryClaims.set(failedAt, claim)
    try {
      this.publish(claimed)
      return claim
    } catch (error) {
      release()
      throw this.submissionFailure(error, sessionId, claim, false)
    }
  }

  private assertRecoveryClaimAvailable(
    sessionId: string,
    acknowledged?: string,
  ): void {
    const outstanding = acknowledged === undefined ? undefined : this.recoveryClaims.get(acknowledged)
    if (outstanding) {
      throw new SubmissionError(
        outstanding.accepted
          ? 'That recovery was already delivered. Its acknowledgement is still pending; do not resend it.'
          : 'That recovery decision is still being dispatched. Check the conversation before trying again.',
        409,
        { sessionId: this.recoverySessionId(sessionId), failedAt: acknowledged, accepted: false },
      )
    }
    if (acknowledged !== undefined && this.claimedFailures.has(`${sessionId}:${acknowledged}`)) {
      throw Object.assign(new Error('That recovery decision is still being dispatched.'), {
        statusCode: 409, uncertainDelivery: false,
      })
    }
  }

  private assertRecoveryAttemptAvailable(
    sessionId: string,
    acknowledged?: string,
  ): void {
    const attempt = this.store.recoveryResend(sessionId)
    if (!attempt || attempt.accepted || acknowledged !== undefined) return
    // Checked before anything of this message is claimed or written: a
    // definite no. Its receipt names the open attempt, which the browser
    // binds the words to unless a queue waits behind that failure.
    throw new SubmissionError(
      'A recovery attempt is still awaiting a durable delivery receipt. Resolve it before sending other work.',
      409,
      { sessionId, failedAt: attempt.failedAt, accepted: false },
      { uncertainDelivery: false },
    )
  }

  private recoverySessionId(sessionId: string): string {
    let current = sessionId
    const seen = new Set<string>()
    while (this.replacedInto.has(current) && !seen.has(current)) {
      seen.add(current)
      current = this.replacedInto.get(current)!
    }
    if (this.store.get(current)) return current
    return this.store.list().find((session) => session.replacedSessionIds?.includes(sessionId))?.id ?? sessionId
  }

  private restoreRecoveryAcknowledgement(
    sessionId: string, failedAt: string, content: string, startupNative = false,
  ): void {
    if (this.recoveryClaims.has(failedAt)) return
    const claim: RecoveryResendClaim = {
      failedAt, accepted: true,
      release: () => { this.recoveryClaims.delete(failedAt) },
    }
    this.recoveryClaims.set(failedAt, claim)
    this.scheduleFailureAcknowledgement(sessionId, content, claim, startupNative)
  }

  private async recordDelivery(
    sessionId: string,
    answers: string | undefined,
    delivery: DeliveryBoundary | undefined,
  ): Promise<void> {
    if (delivery) delivery.accepted = true
    if (answers) {
      const claim = this.recoveryClaims.get(answers)
      if (claim) claim.accepted = true
      const currentId = this.recoverySessionId(sessionId)
      const current = this.store.get(currentId)
      if (current) this.publish(current)
      const accepted = await this.store.acceptRecoveryResend(currentId, answers)
      this.publish(accepted)
    }
    delivery?.ordered?.()
  }

  private submissionFailure(
    error: unknown,
    sessionId: string,
    claim: RecoveryResendClaim | undefined,
    accepted: boolean,
  ): unknown {
    if (!claim && !accepted) {
      if (error instanceof SubmissionError) return error
      if (error && typeof error === 'object') {
        if (deliveryUncertaintyFromError(error) === undefined) {
          Reflect.set(error, 'uncertainDelivery', false)
        }
        return error
      }
      return new SubmissionError(
        'The request could not be completed. Check the session before retrying.',
        500,
        undefined,
        { uncertainDelivery: false },
      )
    }
    const status = error && typeof error === 'object' ? Reflect.get(error, 'statusCode') : undefined
    const statusCode = accepted ? 409 : typeof status === 'number' && status >= 400 && status < 600 ? status : 500
    const message = accepted
      ? 'The request was accepted, but later bookkeeping failed. It was not resent. Check the conversation before sending anything else.'
      : statusCode < 500 && error instanceof Error
        ? error.message
        : 'The recovery attempt could not be completed. Check the terminal before retrying.'
    return new SubmissionError(message, statusCode, {
      sessionId: this.recoverySessionId(sessionId),
      ...(claim ? { failedAt: claim.failedAt } : {}),
      accepted,
    }, {
      cause: error,
      terminalDraftConflict: terminalDraftConflictFromError(error),
      uncertainDelivery: accepted || isUncertainDelivery(error),
    })
  }

  private async settleRecoveryResend<T extends SessionDetail | undefined>(
    sessionId: string,
    submitted: string,
    claim: RecoveryResendClaim | undefined,
    delivered: T,
  ): Promise<SessionDetail | T> {
    if (!claim) return delivered
    claim.accepted = true
    try {
      const settled = await this.acknowledgeFailedPrompt(this.recoverySessionId(sessionId), submitted, claim.failedAt)
      claim.release()
      return settled ?? delivered
    } catch (error) {
      this.scheduleFailureAcknowledgement(sessionId, submitted, claim)
      throw new SubmissionError(
        'The resend was accepted, but its recovery acknowledgement did not complete. It will be retried without resending; check the conversation before sending more work.',
        409,
        { sessionId: this.recoverySessionId(sessionId), failedAt: claim.failedAt, accepted: true },
        { cause: error, uncertainDelivery: true },
      )
    }
  }

  /**
   * Keeps trying to clear a marker whose send has already been accepted.
   *
   * The durable accepted receipt keeps this token non-delivering across
   * restarts. Only clearing its marker releases the queue; this path never
   * enters dispatch.
   */
  private scheduleFailureAcknowledgement(
    sessionId: string,
    submitted: string,
    claim: RecoveryResendClaim,
    startupNative = false,
  ): void {
    const acknowledged = claim.failedAt
    const key = `${sessionId}:${acknowledged}`
    if (this.pendingAcknowledgements.has(key)) {
      return
    }
    const session = this.store.get(sessionId)
    const startupRecovery = startupNative && session?.queuedPrompts?.length
      ? this.startupTerminalQueues.has(sessionId) ? 'eligible' : 'ineligible'
      : this.awaitingAcceptedStartupRecovery(sessionId, session) ? 'eligible' : undefined
    // Kept up until it works or the service stops. Giving up after a few
    // tries left the marker holding the queue with its own resend refused,
    // and nothing to start it again once storage came back.
    const attempt = async (wait: number): Promise<void> => {
      let current = sessionId
      while (!this.stopped) {
        current = this.recoverySessionId(current)
        if (!this.store.get(current)) {
          // Cleared while this was sleeping. The replacement inherits the
          // marker, so the retry follows it rather than giving up and leaving
          // the accepted prompt recoverable all over again.
          const successor = this.replacedInto.get(current)
          if (!successor) {
            return
          }
          current = successor
          continue
        }
        if (!this.store.get(current)?.failedPrompt) {
          return
        }
        try {
          await this.admissions.run(current, () =>
            this.acknowledgeFailedPrompt(current, submitted, acknowledged, startupRecovery))
          return
        } catch (error) {
          console.warn(
            `Still could not clear the recovery marker for ${current}:`,
            error,
          )
          if (this.stopped) return
          await new Promise((resolve) => {
            // Unreferenced so a retry that is sleeping cannot hold the process
            // open after everything else has finished shutting down.
            const timer = setTimeout(() => {
              this.acknowledgementTimers.delete(timer)
              resolve(undefined)
            }, wait)
            timer.unref?.()
            this.acknowledgementTimers.set(timer, () => resolve(undefined))
          })
          // Backed off, so an outage costs one attempt a minute rather than
          // two a second.
          wait = Math.min(wait * 2, 60_000)
        }
      }
    }
    const running = attempt(500).finally(() => {
      this.pendingAcknowledgements.delete(key)
      claim.release()
    })
    this.pendingAcknowledgements.set(key, running)
  }

  private async sendAdmitted(
    sessionId: string,
    content: string,
    enqueue: boolean,
    // The failure this send answers, so a prompt that goes on the queue and
    // the marker it answers are written together rather than one after the
    // other with a crash possible in between.
    answers?: string,
    delivery?: DeliveryBoundary,
    replaceTerminalDraft = false,
    answerDelivery?: TerminalAnswerDelivery,
  ): Promise<SessionDetail> {
    await this.store.readAfterWrites(sessionId)
    if (this.store.get(sessionId)?.launchStopping) throw queueConflict('The launch is stopping; no new work can start.')
    this.assertTerminalQueueSettled(sessionId)
    if (this.movingSdkToTerminal.has(sessionId)) {
      if (enqueue) return this.enqueuePrompt(sessionId, content, false, answers, delivery)
      throw queueConflict('The session is moving to tmux. Queue this message or try again when the move finishes.')
    }
    if (this.store.recoverySeed(sessionId)) {
      if (enqueue) return this.enqueuePrompt(sessionId, content, false, answers, delivery)
      throw queueConflict('The recovery brief must be admitted before other work can run. Queue this message instead.')
    }
    if (
      this.drainingSessions.has(sessionId) ||
      this.store.get(sessionId)?.queuedDispatch
    ) {
      if (enqueue) {
        return this.enqueuePrompt(sessionId, content, false, answers)
      }
      throw queueConflict('The queue is dispatching or awaiting delivery confirmation. This message was not sent.')
    }
    if (this.admissionClosed.has(sessionId)) {
      throw Object.assign(new Error('The session is still reopening'), { statusCode: 409, uncertainDelivery: false })
    }
    if (
      this.terminalController.ownsStartupPrompt?.(sessionId) ||
      this.terminalAdmissionOperations.has(sessionId)
    ) {
      if (answerDelivery) throw terminalAnswerRefused()
      return this.serializeTerminalAdmission(sessionId, async () => {
        const terminalBacked = await this.terminalController.has(sessionId)
        return this.sendAdmittedWithBackend(
          sessionId,
          content,
          enqueue,
          answers,
          terminalBacked,
          true,
          delivery,
          replaceTerminalDraft,
        )
      })
    }
    const terminalBacked = await this.terminalController.has(sessionId)
    return this.sendAdmittedWithBackend(
      sessionId,
      content,
      enqueue,
      answers,
      terminalBacked,
      false,
      delivery,
      replaceTerminalDraft,
      answerDelivery,
    )
  }

  private async sendAdmittedWithBackend(
    sessionId: string,
    content: string,
    enqueue: boolean,
    answers: string | undefined,
    terminalBacked: boolean,
    startupLocked = false,
    delivery?: DeliveryBoundary,
    replaceTerminalDraft = false,
    answerDelivery?: TerminalAnswerDelivery,
  ): Promise<SessionDetail> {
    if (answerDelivery && (enqueue || !terminalBacked)) throw terminalAnswerRefused()
    if (!enqueue) {
      if (this.drainingSessions.has(sessionId)) {
        throw queueConflict('The queue is dispatching. This message was not sent.')
      }
      this.queuedDispatches.assertAvailable(sessionId)
    }
    if (this.stopped || this.deletingSessions.has(sessionId)) {
      throw queueConflict('The session is no longer available.')
    }
    if (replaceTerminalDraft && !terminalBacked) {
      throw Object.assign(
        new Error('Terminal draft replacement is only available for tmux-backed Copilot sessions.'),
        { statusCode: 409, uncertainDelivery: false },
      )
    }
    let resolvedStartup = false
    let startupIdle = false
    let terminalWorking = false
    let terminalPane: string | undefined
    if (terminalBacked) {
      if (
        answerDelivery &&
        (this.terminalAdmissionOperations.has(sessionId) ||
          this.terminalController.ownsStartupPrompt?.(sessionId))
      ) {
        throw terminalAnswerRefused()
      }
      if (
        !startupLocked &&
        this.terminalAdmissionOperations.has(sessionId)
      ) {
        return this.serializeTerminalAdmission(sessionId, () =>
          this.sendAdmittedWithBackend(
            sessionId,
            content,
            enqueue,
            answers,
            terminalBacked,
            true,
            delivery,
            replaceTerminalDraft,
          ),
        )
      }
      // A full-screen view takes the keyboard, so a prompt sent now is typed
      // into its search box: it filters a list, a stray Enter can pick from
      // it, and nothing says the prompt was never delivered. Refusing is
      // recoverable in a way that silently losing it is not.
      const pane = await this.terminalController.capture?.(sessionId)
      terminalPane = pane
      terminalWorking = Boolean(
        pane &&
          (isTerminalAgentWorking(pane) ||
            (!isTerminalVisiblyIdle(pane) &&
              (await this.terminalTurnOpen(sessionId)))),
      )
      // An answer is never steered into work that started after its stale
      // card was inspected; the terminal rechecks idleness under its lock.
      if (
        answerDelivery &&
        (!pane ||
          terminalWorking ||
          isTerminalOverlay(pane) ||
          this.terminalAdmissionOperations.has(sessionId) ||
          this.terminalController.ownsStartupPrompt?.(sessionId))
      ) {
        throw terminalAnswerRefused()
      }
      if (
        !startupLocked &&
        this.terminalAdmissionOperations.has(sessionId)
      ) {
        return this.serializeTerminalAdmission(sessionId, () =>
          this.sendAdmittedWithBackend(
            sessionId,
            content,
            enqueue,
            answers,
            terminalBacked,
            true,
            delivery,
            replaceTerminalDraft,
          ),
        )
      }
      const ownsStartup =
        startupLocked &&
        (this.terminalController.ownsStartupPrompt?.(sessionId) ?? false)
      if (ownsStartup || (pane && isTerminalOverlay(pane))) {
        if (
          enqueue &&
          pane &&
          isTerminalSessionInUseConflict(pane) &&
          !isTerminalSessionInUsePrompt(pane)
        ) {
          return this.enqueueTerminalPrompt(
            sessionId,
            content,
            false,
            answers,
            delivery,
          )
        }
        if (!startupLocked) {
          return this.serializeTerminalAdmission(sessionId, () =>
            this.sendAdmittedWithBackend(
              sessionId,
              content,
              enqueue,
              answers,
              terminalBacked,
              true,
              delivery,
              replaceTerminalDraft,
            ),
          )
        }
        const queueForTrust = async () => {
          if (answers || replaceTerminalDraft) return undefined
          const trust = await this.terminalController.pendingPermission?.(sessionId)
          if (!trust || !isTerminalFolderTrustPermission(trust)) return undefined
          return this.enqueueTerminalPrompt(sessionId, content, false, undefined, delivery, false, false, trust)
        }
        const awaitingTrust = await queueForTrust()
        if (awaitingTrust) return awaitingTrust
        const canHandleStartup =
          !(pane && isTerminalSessionInUseConflict(pane)) &&
          (ownsStartup ||
            (pane
              ? ((await this.terminalController.canHandleStartupPrompt?.(
                  sessionId,
                  pane,
                )) ?? false)
              : false))
        resolvedStartup =
          canHandleStartup &&
          ((await this.terminalController.resolveStartupPrompt?.(sessionId)) ??
            false)
        if (!resolvedStartup) {
          if (canHandleStartup) {
            const awaitingTrust = await queueForTrust()
            if (awaitingTrust) return awaitingTrust
          }
          // Carries a status so the reason reaches the reader: an unclassified
          // failure is reported as a generic server error, which would leave
          // them no better off than the silent loss this replaces.
          throw await this.startupRefusal(sessionId, pane, 'send this again')
        }
        const currentPane = await this.terminalController.capture?.(sessionId)
        if (!currentPane || isTerminalOverlay(currentPane)) {
          throw Object.assign(
            new Error(
              'The terminal changed while its startup prompt was being resolved. Check it, then send this again.',
            ),
            { statusCode: 409 },
          )
        }
        startupIdle =
          (await this.terminalController.inputReady?.(sessionId)) ??
          !isTerminalAgentWorking(currentPane)
      } else if (startupLocked && pane) {
        startupIdle =
          ((await this.terminalController.inputReady?.(sessionId)) ??
            !terminalWorking) &&
          !this.terminalAdmissionDispatched.has(sessionId)
      }
    }
    const startupReady = (resolvedStartup || startupLocked) && startupIdle
    if (
      startupReady &&
      this.store.get(sessionId)?.status !== 'idle'
    ) {
      const idle = await this.store.update(sessionId, (session) => {
        session.status = 'idle'
        session.activity = undefined
      })
      this.publish(idle)
    }
    const current = await this.store.readAfterWrites(sessionId)
    this.assertTerminalQueueSettled(sessionId)
    if (this.deletingSessions.has(sessionId)) {
      throw Object.assign(new Error('The session is changing state; try again once it settles'), { statusCode: 409, uncertainDelivery: false })
    }
    if (terminalBacked) this.assertStartupDispatchSettled(sessionId, enqueue)
    // Startup and owner detection are awaited, so FIFO may have grown meanwhile.
    // Only the claimed failure holding that queue may be resent ahead of it.
    // A retained answer replies to the question older prompts queued behind,
    // so it goes first and the queue drains after it.
    if (
      terminalBacked &&
      !enqueue &&
      !answerDelivery &&
      queueWaitsForSend(current) &&
      !terminalWorking &&
      (answers === undefined || current.failedPrompt?.failedAt !== answers)
    ) {
      throw Object.assign(
        new Error(
          'Older prompts are waiting in the queue. Wait for them to finish, or use Queue to add this message after them.',
        ),
        { statusCode: 409 },
      )
    }
    if (
      enqueue &&
      startupLocked &&
      // Only a startup message's handoff settles or expires on its own; a
      // command leaves none, and nothing resets `running` without a log.
      this.terminalAdmissionDispatched.has(sessionId) &&
      this.store.terminalHandoff(sessionId) &&
      this.store.get(sessionId)?.status === 'idle'
    ) {
      const running = await this.store.update(sessionId, (session) => {
        session.status = 'running'
        session.activity = 'Working in terminal'
      })
      this.publish(running)
    }
    if (
      enqueue &&
      startupReady &&
      this.store.get(sessionId)?.queuedPrompts?.length
    ) {
      return this.enqueueTerminalPrompt(sessionId, content, false, answers, delivery)
    }
    // Running with no log for anything but a message the hub sent, a Queue goes
    // to Copilot's own queue as on main (#1169): nothing would reset that `running` for the hub's.
    const nativeEnqueue = enqueue && !startupReady && terminalBacked &&
      (await this.behindUnloggedCommand(sessionId))
    if (
      enqueue &&
      !startupReady &&
      terminalBacked &&
      !nativeEnqueue &&
      (await this.shouldEnqueueTerminalMessage(sessionId, terminalWorking))
    ) {
      return this.enqueueTerminalPrompt(sessionId, content, false, answers, delivery)
    }
    const dispatchedAt = new Date().toISOString()
    const steer =
      terminalBacked && !answerDelivery && !nativeEnqueue && terminalWorking
    if (
      steer &&
      queueWaitsForSend(current) &&
      (answers === undefined || current.failedPrompt?.failedAt !== answers) &&
      (await this.shouldEnqueueTerminalMessage(sessionId))
    ) {
      if (
        replaceTerminalDraft &&
        (!terminalPane || composerHoldsText(terminalPane))
      ) {
        throw Object.assign(
          new Error(
            'Older prompts are waiting in the queue. The terminal draft was not replaced.',
          ),
          { statusCode: 409, uncertainDelivery: false },
        )
      }
      return this.enqueueTerminalPrompt(sessionId, content, false, answers, delivery, true)
    }
    // A paste a loaded Copilot drew too late to be sent stays in its prompt,
    // and replacing it means clearing it. When only shells outlive the turn,
    // Copilot keeps its busy row beside that draft, cut to fit, and the row
    // cannot tell that wait from work: the event log decides, as it does for
    // the queue, and the terminal asks it again around the clear.
    const besideBackgroundShells = steer && replaceTerminalDraft &&
      (await this.draftBesideBackgroundShells(sessionId, terminalPane))
    // Discovery can hold the queue behind Reopen while this send reads the
    // pane and decides, or while the controller reads it again before typing.
    // A held session is not eligible to queue, so the send would otherwise be
    // typed in front of the held work.
    const confirm = terminalBacked ? () => this.assertSendNotHeld(sessionId) : undefined
    confirm?.()
    let workingAtSubmit = steer && !besideBackgroundShells
    const handoffId = randomUUID()
    const remember = workingAtSubmit ? await this.steerMemory(sessionId, handoffId, content) : undefined
    const sendOptions: TerminalSendOptions | undefined = answerDelivery
      ? { idleOnly: true }
      : steer
        ? {
            allowDuringAgentExecution: true,
            ...(replaceTerminalDraft ? { replaceExistingInput: true } : {}),
            ...(besideBackgroundShells
              ? { backgroundShellsOnly: { eventLog: () => this.readBackgroundShellsEvidence(sessionId) } }
              : { onSubmitted: (working) => { remember?.(working); if (working !== undefined) workingAtSubmit = working } }),
          }
        : replaceTerminalDraft
          ? { replaceExistingInput: true }
          : undefined
    let terminalSent: boolean
    try {
      terminalSent = await this.sendTerminalInput(
        sessionId,
        content,
        nativeEnqueue,
        confirm ? { ...sendOptions, confirm } : sendOptions,
      )
    } catch (error) {
      // A steer the busy terminal could not take yet goes on the queue, just
      // as Queue would have put it, rather than coming back as an error. It
      // was refused before anything was typed, so it is queued exactly once.
      if (
        steer &&
        !replaceTerminalDraft &&
        !delivery?.accepted &&
        isTerminalNotReadyRefusal(error) &&
        this.canQueueRefusedSteer(sessionId)
      ) {
        console.warn('A steer found the terminal not ready, so it waits for the composer')
        const priorityRecovery =
          answers !== undefined &&
          this.store.get(sessionId)?.failedPrompt?.failedAt === answers
        return this.enqueueTerminalPrompt(
          sessionId,
          content,
          false,
          answers,
          delivery,
          true,
          priorityRecovery,
        )
      }
      throw error
    }
    if (terminalSent) {
      // The terminal has it. Anything that fails from here leaves a send that
      // went out, however ordinary the failure.
      if (startupLocked && !nativeEnqueue) {
        this.terminalAdmissionDispatched.add(sessionId)
      }
      if (nativeEnqueue) {
        await this.recordDelivery(sessionId, answers, delivery)
        await this.store.claimTerminalRecovery(sessionId)
        const queued = await this.store.update(sessionId, (session) => {
          session.activity = 'Queued in terminal'
        })
        this.publish(queued)
        return queued
      }
      if (delivery) delivery.accepted = true
      answerDelivery?.onAccepted()
      if (answers) {
        const claim = this.recoveryClaims.get(answers)
        if (claim) claim.accepted = true
      }
      // Receipt persistence may fail and release the recovery's FIFO. Install
      // its independent post-send barrier first, retaining failures for retry.
      const preceding = workingAtSubmit ? this.store.terminalHandoff(sessionId) : undefined
      const handoff = !answerDelivery
        ? {
            id: handoffId, dispatchedAt, content, handedAt: new Date().toISOString(), workingAtSubmit,
            precedingDispatchAt: preceding?.precedingDispatchAt ?? preceding?.dispatchedAt,
          }
        : undefined
      const dispatch = { dispatchedAt, handoff }
      this.pendingTerminalPromptDispatches.set(sessionId, dispatch)
      const accepted = this.store.get(sessionId)
      if (accepted) this.publish(accepted)
      const delivered = await this.persistTerminalPromptDispatch(sessionId, dispatch)
      await this.recordDelivery(sessionId, answers, delivery)
      this.publish(delivered)
      if (await this.waitForTerminalEventLog(sessionId)) {
        return this.store.get(sessionId) || delivered
      }
      const untracked = await this.store.clearUntrackedTerminalDispatch(
        sessionId,
        dispatchedAt,
      )
      this.publish(untracked)
      return untracked
    }
    // The terminal declined the answer without typing it. It must never fall
    // through to the SDK or the queue, where it would run behind other work.
    if (answerDelivery) throw terminalAnswerRefused()
    const sdkOwner = terminalBacked ? undefined : this.sessions.get(sessionId)
    const sdkBackgroundBlocksQueue = !terminalBacked && (!sdkOwner ||
      this.unresolvedSdkBackgroundRosters.has(sdkOwner) || this.runningSdkBackgroundAgents.has(sdkOwner))
    if (
      !terminalBacked &&
      current.status === 'error' &&
      current.failedPrompt?.uncertain &&
      current.failedPrompt.failedAt !== answers
    ) {
      throw Object.assign(
        new Error(
          'The previous SDK follow-up may already have been accepted. Resolve it or restart the session before sending again.',
        ),
        { statusCode: 409 },
      )
    }
    if (
      !terminalBacked &&
      !enqueue &&
      this.activePrompts.has(sessionId)
    ) {
      return this.sendSdkFollowUp(
        sessionId,
        content,
        answers,
        delivery,
      )
    }
    if (
      enqueue &&
      (this.activePrompts.has(sessionId) ||
        this.drainingSessions.has(sessionId) ||
        sdkBackgroundBlocksQueue)
    ) {
      return this.enqueuePrompt(sessionId, content, false, answers, delivery)
    }
    if (
      this.activePrompts.has(sessionId) ||
      this.drainingSessions.has(sessionId)
    ) {
      throw Object.assign(new Error('This session is already responding'), {
        statusCode: 409,
        uncertainDelivery: false,
      })
    }

    return this.startMessage(sessionId, content, false, undefined, answers, delivery)
  }

  private async sendSdkFollowUp(
    sessionId: string,
    content: string,
    answers?: string,
    delivery?: DeliveryBoundary,
  ): Promise<SessionDetail> {
    const sdkSession = await this.ensureLoaded(sessionId)
    if (!sdkSession?.send) {
      throw Object.assign(
        new Error(
          'This SDK runtime does not support immediate follow-up prompts. Use Queue instead.',
        ),
        { statusCode: 409, uncertainDelivery: false },
      )
    }
    const active = this.activePrompts.get(sessionId)
    if (!active) {
      return this.startMessage(
        sessionId,
        content,
        false,
        undefined,
        answers,
        delivery,
      )
    }
    if (this.pendingSdkFollowUps.has(sessionId)) {
      // Two follow-ups admitted at once would share one pending slot, so each
      // would take the turn the other is steering and the replies would attach
      // to whichever assistant message won the race. Nothing has been handed
      // over yet, so this is a plain refusal.
      throw Object.assign(
        new Error(
          'A follow-up prompt is already being sent. Wait for it, or use Queue to add this message after it.',
        ),
        { statusCode: 409, uncertainDelivery: false },
      )
    }
    let resolvePending = () => {}
    const pending: PendingSdkFollowUp = {
      settled: new Promise<void>((resolve) => {
        resolvePending = resolve
      }),
      resolve: () => resolvePending(),
      previousAssistantId: active.assistantMessageId,
      previousCompleted: false,
    }
    this.pendingSdkFollowUps.set(sessionId, pending)
    // Only ever releases this follow-up's own slot, so a release cannot take
    // away the one a later follow-up is relying on.
    const releasePending = () => {
      pending.resolve()
      if (this.pendingSdkFollowUps.get(sessionId) === pending) {
        this.pendingSdkFollowUps.delete(sessionId)
      }
    }
    const assistantId = randomUUID()
    let prepared: SessionDetail
    try {
      prepared = await this.store.beginSdkFollowUp(
        sessionId,
        content,
        assistantId,
        active.assistantMessageId,
        () =>
          this.pendingSdkFollowUps.get(sessionId) === pending &&
          this.activePrompts.get(sessionId)?.assistantMessageId ===
            active.assistantMessageId,
      )
    } catch (error) {
      releasePending()
      throw error
    }
    this.publish(prepared)
    const tracker = this.trackSdkFollowUp(sdkSession, assistantId)
    try {
      const messageId = await sdkSession.send({
        prompt: content,
        mode: 'immediate',
      })
      if (!messageId) {
        throw new Error('The SDK did not confirm the follow-up prompt')
      }
      this.admissions.markCommitted(sessionId)
      if (delivery) delivery.accepted = true
      this.activePrompts.set(sessionId, {
        assistantMessageId: assistantId,
      })
      if (pending.previousCompleted || !this.sdkTurnsAwaited.has(sessionId)) {
        tracker.activate()
        // Stopped while it was being handed over, so it may never write
        // anything and the idle is all that is left to end it.
        if (pending.stopped) tracker.settleWhenIdle()
        this.sdkFollowUpTrackers.get(sessionId)?.cancel()
        this.sdkFollowUpTrackers.set(sessionId, tracker)
      } else {
        tracker.cancel()
      }
      releasePending()
      await this.recordDelivery(sessionId, answers, delivery)
      void this.store.confirmPromptDelivery(sessionId, assistantId)
        .then((session) => { if (session) this.publish(session) })
        .catch((error: unknown) => this.publishError(sessionId, error))
      return this.store.get(sessionId) || prepared
    } catch (error) {
      if (delivery?.accepted) {
        throw error
      }
      try {
        const definitive = explicitlyRefused(error)
        if (definitive) {
          tracker.cancel()
          const restored = await this.store.cancelSdkFollowUp(
            sessionId,
            assistantId,
            active.assistantMessageId,
          )
          this.publish(restored)
        } else {
          // Handed to the SDK before this failed, so it may already be
          // steering the turn. Committing the admission stops the same
          // steering going out twice, and stops a clear assuming nothing ran.
          this.admissions.markCommitted(sessionId)
          this.activePrompts.set(sessionId, {
            assistantMessageId: assistantId,
          })
          if (pending.previousCompleted || !this.sdkTurnsAwaited.has(sessionId)) {
            tracker.activate()
            if (pending.stopped) tracker.settleWhenIdle()
            this.sdkFollowUpTrackers.get(sessionId)?.cancel()
            this.sdkFollowUpTrackers.set(sessionId, tracker)
          } else {
            tracker.cancel()
          }
          if (
            error &&
            typeof error === 'object' &&
            deliveryUncertaintyFromError(error) === undefined
          ) {
            Reflect.set(error, 'uncertainDelivery', true)
          }
          // Recording the failure never replaces the send's own uncertain error (#1083).
          try {
            this.publish(await this.store.failSdkFollowUp(
              sessionId,
              assistantId,
              error instanceof Error ? error.message : String(error),
              content,
            ))
          } catch (writeError) {
            console.error('Recording the lost SDK follow-up receipt failed', writeError)
          }
        }
      } finally {
        releasePending()
      }
      throw error
    }
  }

  private trackSdkFollowUp(
    sdkSession: CopilotSessionLike,
    assistantMessageId: string,
  ): SdkFollowUpTracker {
    const sessionId = sdkSession.sessionId
    let active = false
    let closed = false
    let responseStarted = false
    let resolveSettled = () => {}
    const settled = new Promise<void>((resolve) => {
      resolveSettled = resolve
    })
    const complete = (completion: Promise<void>) => {
      void completion
        .catch((error: unknown) => this.publishError(sessionId, error))
        .finally(resolveSettled)
    }
    const unsubscribe = sdkSession.on((event) => {
      if (!active || closed || eventAgentId(event)) return
      if (
        event.type === 'assistant.message_delta' ||
        event.type === 'assistant.message' ||
        event.type === 'tool.execution_start' ||
        event.type === 'tool.execution_complete'
      ) {
        responseStarted = true
      }
      if (event.type === 'session.idle') {
        if (!responseStarted) return
        closed = true
        unsubscribe()
        forget()
        complete(this.finishSdkFollowUp(sessionId, assistantMessageId))
      } else if (
        event.type === 'session.error' ||
        event.type === 'session.shutdown'
      ) {
        closed = true
        unsubscribe()
        forget()
        const message =
          event.type === 'session.error'
            ? event.data.message
            : 'The SDK session shut down.'
        complete(this.failTrackedSdkFollowUp(
          sessionId,
          assistantMessageId,
          message,
        ))
      }
    })
    // Whatever ends this tracker -- an idle, a shutdown, or being superseded
    // -- it stops being the session's live one. Left behind it would hold the
    // SDK session for a conversation that has finished.
    const forget = () => {
      if (this.sdkFollowUpTrackers.get(sessionId) === handle) {
        this.sdkFollowUpTrackers.delete(sessionId)
      }
    }
    const handle = {
      activate: () => {
        active = true
      },
      // After an explicit Stop the turn may end without ever producing
      // anything, and an idle is then the only thing that will arrive. Waiting
      // for output first would keep the follow-up owning the session, leaving
      // it running with Restart blocked.
      settleWhenIdle: () => {
        responseStarted = true
      },
      settled,
      settleForTeardown: () => {
        forget()
        if (closed) return
        closed = true
        unsubscribe()
        resolveSettled()
      },
      cancel: () => {
        forget()
        if (closed) return
        closed = true
        unsubscribe()
      },
    }
    return handle
  }

  private async finishSdkFollowUp(
    sessionId: string,
    assistantMessageId: string,
  ): Promise<void> {
    await this.store.finishMessage(sessionId, assistantMessageId)
    const updated = await this.store.updateIf(sessionId, (session) => {
      if (
        this.activePrompts.get(sessionId)?.assistantMessageId !==
        assistantMessageId
      ) {
        return false
      }
      for (const message of session.messages) {
        if (
          message.role === 'activity' &&
          message.activityStatus === 'running'
        ) {
          message.activityStatus = 'completed'
        }
      }
      if (session.failedPrompt?.uncertain) {
        session.failedPrompt = undefined
      }
      session.status = 'idle'
      session.activity = undefined
      return true
    })
    if (updated) this.publish(updated)
    if (
      this.activePrompts.get(sessionId)?.assistantMessageId ===
      assistantMessageId
    ) {
      this.activePrompts.delete(sessionId)
      this.wakeSdkQueue(sessionId)
    }
  }

  private async failTrackedSdkFollowUp(
    sessionId: string,
    assistantMessageId: string,
    message: string,
  ): Promise<void> {
    const updated = await this.store.updateIf(sessionId, (session) => {
      if (
        this.activePrompts.get(sessionId)?.assistantMessageId !==
        assistantMessageId
      ) {
        return false
      }
      const assistant = session.messages.find(
        (entry) => entry.id === assistantMessageId,
      )
      if (assistant) {
        assistant.streaming = false
        if (!assistant.content) {
          assistant.content = `Unable to complete the response: ${message}`
        }
      }
      session.status = 'error'
      session.activity = undefined
      return true
    })
    if (updated) {
      this.publish(updated)
      this.publishError(sessionId, new Error(message))
    }
    if (
      this.activePrompts.get(sessionId)?.assistantMessageId ===
      assistantMessageId
    ) {
      this.activePrompts.delete(sessionId)
    }
  }

  private async sendTerminalInput(
    sessionId: string,
    content: string,
    // Copilot's own queue (Ctrl+Q): queued slash commands, and a message in an unlogged session running for another reason (#1169).
    enqueue: boolean,
    options?: TerminalSendOptions,
  ): Promise<boolean> {
    const handedAt = Date.now()
    try {
      const sent = await this.terminalController.send(sessionId, content, enqueue, ...(options ? [options] : []))
      if (sent) {
        this.admissions.markCommitted(sessionId)
        // A message Copilot queues itself is only logged when its turn comes.
        if (!enqueue) this.awaitTranscriptEcho(sessionId, handedAt)
      }
      return sent
    } catch (error) {
      if (error && typeof error === 'object' &&
          'uncertainDelivery' in error && error.uncertainDelivery === true) {
        // The pane may have changed even though successful delivery is unknown.
        this.admissions.markCommitted(sessionId)
      }
      throw error
    }
  }

  async removeQueuedPrompt(
    sessionId: string,
    promptId: string,
    acknowledgesDispatch?: string,
  ): Promise<RemovedQueuedPrompt> {
    this.assertNotRetained(sessionId, 'changing its queue')
    if (this.queuedDispatches.isActive(sessionId)) throw queueConflict('The queue is still dispatching.')
    return this.admissions.run(sessionId, () => this.serializeQueue(sessionId, async () => {
      const original = this.getSession(sessionId)?.queuedPrompts
        ?.find((prompt) => prompt.id === promptId)
      const discarded = await this.queuedDispatches.discard(sessionId, promptId, acknowledgesDispatch)
      if (discarded && original) return { session: discarded, prompt: original }
      const { session, prompt } = await this.store.removeQueuedPrompt(
        sessionId,
        promptId,
      )
      if (!prompt) {
        throw new Error('Queued prompt not found')
      }
      this.resumeQueueAfterMutation(sessionId, session)
      this.publish(session)
      return { session: this.publicSession(session), prompt }
    }))
  }

  async updateQueuedPrompt(
    sessionId: string,
    promptId: string,
    rawContent: string,
  ): Promise<RemovedQueuedPrompt> {
    this.assertNotRetained(sessionId, 'changing its queue')
    const content = await this.normalizeQueuedContent(sessionId, rawContent)
    return this.admissions.run(sessionId, () => this.serializeQueue(sessionId, async () => {
      this.queuedDispatches.assertAvailable(sessionId)
      // Right before the write, where a move to tmux that began meanwhile shows.
      this.assertFitsTerminal(sessionId, content)
      const { session, prompt } = await this.store.updateQueuedPrompt(
        sessionId, promptId, content,
      )
      if (!prompt) throw queueConflict('Queued prompt not found')
      this.resumeQueueAfterMutation(sessionId, session)
      this.publish(session)
      return { session: this.publicSession(session), prompt }
    }))
  }

  // Refused on the way in, so an oversized message never waits in the queue.
  // `liveOwner` is a tmux owner the caller already found.
  private assertFitsTerminal(sessionId: string, content: string, liveOwner = false): void {
    if (this.typesIntoTerminal(sessionId, liveOwner)) assertTerminalMessageFits(content)
  }

  // Whether text for this session is typed into tmux: a live owner, or a
  // session stored as tmux, owned by the CLI, or moving there, even while
  // its owner is briefly not found.
  private typesIntoTerminal(sessionId: string, liveOwner = false): boolean {
    return liveOwner ||
      this.store.backend(sessionId) === 'terminal' ||
      this.externalSessionIds.has(sessionId) ||
      this.movingSdkToTerminal.has(sessionId)
  }

  private validateQueuedContent(
    rawContent: string,
    command: boolean,
  ): string {
    const content = command ? rawContent.trim() : rawContent
    if (!content.trim()) {
      throw new Error('Message cannot be empty')
    }
    if (command && isAppOnlyQueuedCommand(content)) {
      throw queueConflict('That command is answered by this app, not the queued provider. Cancel the edit before running it.')
    }
    if (command && content.length > 10_000) throw queueConflict('Queued commands cannot exceed 10000 characters.')
    return content
  }

  private async normalizeQueuedContent(
    sessionId: string,
    rawContent: string,
    command = rawContent.trimStart().startsWith('/'),
  ): Promise<string> {
    let content = this.validateQueuedContent(rawContent, command)
    // Asked here rather than trusted from the browser. This is reachable
    // directly, and a client can be holding the command list of a session it
    // no longer has open -- and a command this session does not have stops the
    // drain when it reaches it, with everything behind it waiting.
    if (command) {
      const name = content.slice(1).split(/\s+/, 1)[0]
      // A catalog that cannot be read is not permission to store anything: an
      // invalid command goes back to the head of the queue after every failed
      // drain, and nothing behind it ever moves again. Better to refuse a
      // rewrite now, which the reader can repeat, than to wedge the queue.
      // A lookup that failed is not a catalog without the command.
      const known = await this.knownQueueCommand(sessionId, name).catch((): never => {
        throw Object.assign(
          new Error("This session's commands could not be checked, so nothing was changed. Try again."),
          { statusCode: 409, uncertainDelivery: false },
        )
      })
      if (!known) {
        throw Object.assign(
          new Error(`This session has no /${name}`),
          { statusCode: 409 },
        )
      }
      // Written out in full. A shortcut is expanded on the way to the runtime
      // and the queue's drain expands nothing, so one stored as typed reached
      // the runtime as a command it has never heard of.
      if (name !== known) {
        content = `/${known}${content.slice(name.length + 1)}`
      }
      if (isAppOnlyQueuedCommand(content)) {
        throw queueConflict('An app-only command cannot be dispatched from this queue.')
      }
    }
    return content
  }

  async reorderQueuedPrompts(
    sessionId: string,
    order: string[],
    release?: string,
  ): Promise<SessionDetail> {
    this.assertNotRetained(sessionId, 'changing its queue')
    return this.admissions.run(sessionId, () => this.serializeQueue(sessionId, async () => {
      this.queuedDispatches.assertAvailable(sessionId)
      const session = await this.store.reorderQueuedPrompts(sessionId, order, release,
        this.store.backend(sessionId) === 'terminal' || this.externalSessionIds.has(sessionId))
      this.resumeQueueAfterMutation(sessionId, session)
      this.publish(session)
      return this.publicSession(session)
    }))
  }

  private resumeQueueAfterMutation(
    sessionId: string,
    session: SessionDetail,
  ): void {
    this.clearTerminalQueueRetry(sessionId)
    if (!session.queueState) this.forgetTerminalQueueWait(sessionId)
    const next = session.queuedPrompts?.[0]
    if (!next) return
    const terminalBacked =
      this.store.backend(sessionId) === 'terminal' ||
      this.externalSessionIds.has(sessionId)
    if (!terminalBacked) return
    if (this.terminalSteerRetryDelay(sessionId, session) !== undefined) {
      this.retryTerminalQueueClaim(sessionId)
    } else if (session.status === 'idle') {
      this.wakeTerminalQueue(sessionId)
    }
  }

  private async enqueuePrompt(
    sessionId: string,
    content: string,
    command = false,
    answers?: string,
    delivery?: DeliveryBoundary,
    steer = false,
    priority = false,
    folderTrust?: PendingPermission,
  ): Promise<SessionDetail> {
    const prompt: QueuedPrompt = {
      id: randomUUID(),
      content,
      createdAt: new Date().toISOString(),
      ...(command ? { command: true } : {}),
      ...(steer ? { steer: true } : {}),
    }
    return this.serializeQueue(sessionId, async () => {
      // Right before the write, where a move to tmux that began meanwhile shows.
      this.assertFitsTerminal(sessionId, content)
      // One write when this is the answer to a failure. Queued first and the
      // marker let go of afterwards, a crash in between leaves both on disk,
      // and after a restart the reader is handed the text again while the
      // copy they already sent is still waiting to go.
      const queued = answers
        ? await this.store.enqueueAnsweringPrompt(
            sessionId,
            prompt,
            answers,
            priority,
          )
        : await this.store.enqueuePrompt(sessionId, prompt, priority, folderTrust)
      if (delivery) delivery.accepted = true
      this.admissions.markCommitted(sessionId)
      if (!folderTrust) {
        if (this.externalSessionIds.has(sessionId)) this.terminalDrainRequested.add(sessionId)
        else this.sdkDrainRequested.add(sessionId)
      }
      this.publish(queued)
      delivery?.ordered?.()
      return queued
    })
  }

  private async enqueueTerminalPrompt(
    sessionId: string,
    content: string,
    command = false,
    answers?: string,
    delivery?: DeliveryBoundary,
    steer = false,
    priority = false,
    folderTrust?: PendingPermission,
  ): Promise<SessionDetail> {
    assertTerminalMessageFits(content)
    const wasIdle = this.store.get(sessionId)?.status === 'idle'
    const boundary = delivery ?? { accepted: false }
    const queued = await this.admitToLiveTerminal(sessionId, boundary, () => this.enqueuePrompt(
      sessionId,
      content,
      command,
      answers,
      boundary,
      steer,
      priority,
      folderTrust,
    ))
    if (!wasIdle || folderTrust) {
      // Nothing else drains mid-turn, so the queue is polled for the composer.
      if (steer) this.retryTerminalQueueClaim(sessionId)
      return queued
    }
    await this.drainTerminalQueue(sessionId, true)
    return this.store.get(sessionId) || queued
  }

  /**
   * Records that a live terminal took work, around the write that queues it.
   * Every caller found the owner live, but only discovery grants it recovery
   * (see liveTerminalAdmissions). Recorded before the write so a pass that
   * lands with it still sees the admission.
   *
   * `boundary` marks the committed write: publishing it can still throw, and
   * the admission is then what lets discovery grant the accepted work recovery.
   */
  private async admitToLiveTerminal<T>(sessionId: string, boundary: DeliveryBoundary, write: () => Promise<T>): Promise<T> {
    const previous = this.liveTerminalAdmissions.get(sessionId)
    const admission = this.store.isManagedOpen(sessionId)
      ? undefined
      : ++this.liveTerminalAdmissionSequence
    if (admission !== undefined) this.liveTerminalAdmissions.set(sessionId, admission)
    let written: T
    try {
      written = await write()
    } catch (error) {
      if (
        !boundary.accepted && admission !== undefined &&
        this.liveTerminalAdmissions.get(sessionId) === admission
      ) {
        if (previous === undefined) this.liveTerminalAdmissions.delete(sessionId)
        else this.liveTerminalAdmissions.set(sessionId, previous)
      }
      throw error
    }
    if (this.store.isManagedOpen(sessionId)) this.liveTerminalAdmissions.delete(sessionId)
    return written
  }

  // Asked when the pane neither offers the interrupt key nor shows an idle
  // prompt the grammar knows, which is how a CLI update that rewords its
  // footer would look.
  private async terminalTurnOpen(sessionId: string): Promise<boolean> {
    try {
      return foregroundTurnOpen(this.liveForkEvents(sessionId, await this.sessionEventReader(sessionId)))
    } catch {
      return false
    }
  }

  private canQueueRefusedSteer(sessionId: string): boolean {
    const session = this.store.get(sessionId)
    return (
      !this.stopped &&
      !this.deletingSessions.has(sessionId) &&
      session?.status === 'running'
    )
  }

  /** Queued slash commands only, as on main; messages use shouldEnqueueTerminalMessage. */
  private async shouldEnqueueTerminalPrompt(
    sessionId: string,
  ): Promise<boolean> {
    const stored = this.store.get(sessionId)
    const status = stored?.status
    const eligible =
      status === 'idle' ||
      status === 'running' ||
      status === 'waiting' ||
      this.drainingSessions.has(sessionId)
    // A Stop holds the queue: a queued command joins it, in an errored session too.
    if (stored && queueStoppedAt(stored)) return true
    if (!eligible) {
      return false
    }
    // Anything already waiting goes first. Sending straight out past a queue
    // that a failed drain left behind would put this message in front of one
    // written before it.
    if (stored?.queuedPrompts?.length) {
      return true
    }
    return Boolean(await this.sessionEventVersion(sessionId))
  }

  /**
   * Whether a Queue joins the hub's queue rather than going out now. A busy
   * session holds it there, log or no log: the drain waits for a free prompt
   * and Stop never touches it. Any other non-idle status (`error`) sends at
   * once, as the drain takes only an idle session. Only an idle, free prompt
   * asks the log, since a session without one is sent to directly.
   */
  private async shouldEnqueueTerminalMessage(
    sessionId: string,
    terminalWorking = false,
  ): Promise<boolean> {
    const stored = this.store.get(sessionId)
    const status = stored?.status
    if (
      status === 'running' ||
      status === 'waiting' ||
      this.drainingSessions.has(sessionId)
    ) {
      return true
    }
    // A Stop holds the queue: a Queue joins it, in an errored session too.
    if (stored && queueStoppedAt(stored)) return true
    if (status !== 'idle') return false
    // Anything already waiting goes first. Sending straight out past a queue
    // that a failed drain left behind would put this message in front of one
    // written before it.
    if (terminalWorking || this.terminalAdmissionDispatched.has(sessionId) || stored?.queuedPrompts?.length) return true
    return Boolean(await this.sessionEventVersion(sessionId))
  }

  /**
   * Running with no log, no handoff and nothing queued: for anything but a
   * message the hub sent, such as a slash command or a folder-trust card
   * answered in the terminal. Nothing resets that `running` for the hub's
   * queue, so a message queued here takes main's path, Copilot's own queue.
   */
  private async behindUnloggedCommand(sessionId: string): Promise<boolean> {
    const stored = this.store.get(sessionId)
    return stored?.status === 'running' &&
      !this.store.terminalHandoff(sessionId) &&
      !stored.queuedPrompts?.length &&
      !(await this.sessionEventVersion(sessionId))
  }

  private shouldUseNativeTerminalQueue(
    sessionId: string,
    enqueue: boolean,
  ): boolean {
    const status = this.store.get(sessionId)?.status
    return (
      enqueue &&
      (status === 'running' ||
        status === 'waiting' ||
        this.terminalAdmissionDispatched.has(sessionId) ||
        this.drainingSessions.has(sessionId))
    )
  }

  private async waitForTerminalEventLog(sessionId: string): Promise<boolean> {
    for (let attempt = 0; attempt < 10; attempt += 1) {
      if (await this.sessionEventVersion(sessionId)) {
        return true
      }
      await new Promise((resolve) => setTimeout(resolve, 50))
    }
    return false
  }

  private async persistTerminalPromptDispatch(
    sessionId: string,
    dispatch: { dispatchedAt: string; handoff?: TerminalHandoff },
  ): Promise<SessionDetail> {
    const delivered = await this.store.markTerminalPromptDispatched(
      sessionId, dispatch.dispatchedAt, 'Sent to terminal', dispatch.handoff,
    )
    // A recheck set for the handoff this one replaced must not delay its first look.
    if (dispatch.handoff) this.terminalHandoffRechecks.delete(sessionId)
    if (this.pendingTerminalPromptDispatches.get(sessionId) === dispatch) {
      this.pendingTerminalPromptDispatches.delete(sessionId)
    }
    return delivered
  }

  private async reconcileUntrackedTerminalDispatches(
    sessionIds: string[],
  ): Promise<void> {
    await Promise.all(
      sessionIds.map(async (sessionId) => {
        const dispatchedAt = this.store.queueDispatchAt(sessionId)
        if (
          !dispatchedAt ||
          this.store.hasTrackedTerminalHandoff(sessionId, dispatchedAt) ||
          (await this.sessionEventVersion(sessionId))
        ) {
          return
        }
        const reconciled = await this.store.clearUntrackedTerminalDispatch(
          sessionId,
          dispatchedAt,
        )
        this.publish(reconciled)
      }),
    )
  }

  private async startMessage(
    sessionId: string,
    content: string,
    fromQueue = false,
    reservation?: QueuedPromptReservation,
    answers?: string,
    delivery?: DeliveryBoundary | QueuedDelivery,
    options: {
      preserveTitle?: boolean
      recoverySeedPrompt?: string
    } = {},
  ): Promise<SessionDetail> {
    return this.admissions.run(sessionId, () =>
      this.startAdmittedMessage(
        sessionId, content, fromQueue, reservation, answers, delivery, options,
      ), true)
  }

  private async startAdmittedMessage(
    sessionId: string,
    content: string,
    fromQueue: boolean,
    reservation?: QueuedPromptReservation,
    answers?: string,
    delivery?: DeliveryBoundary | QueuedDelivery,
    options: {
      preserveTitle?: boolean
      recoverySeedPrompt?: string
    } = {},
  ): Promise<SessionDetail> {
    // Anything already waiting goes first. A drain that failed leaves the
    // prompt back on the queue, and a message written afterwards would
    // otherwise start straight away and run ahead of one written before it.
    if (!fromQueue && this.store.get(sessionId)?.queuedPrompts?.length) {
      const queued = await this.enqueuePrompt(sessionId, content, false, answers, delivery)
      // A drain that failed put its prompt back and left nothing running to
      // take it off again. Without this the queue stays where it is, and every
      // message written afterwards joins it rather than starting anything.
      this.wakeSdkQueue(sessionId)
      return queued
    }
    const sdkSession = await this.ensureLoaded(sessionId)
    const queuedDelivery = delivery instanceof QueuedDelivery ? delivery : undefined
    if (
      queuedDelivery?.closed || this.deletingSessions.has(sessionId) || this.stopped ||
      (!fromQueue && this.drainingSessions.has(sessionId))
    ) {
      throw queueConflict('The session is no longer available for this dispatch.')
    }
    this.queuedDispatches.assertAvailable(sessionId, queuedDelivery?.attemptId)
    if (queuedDelivery && !sdkSession.send) {
      throw queueConflict('This SDK cannot confirm prompt acceptance. Update the runtime before dispatching queued work.')
    }
    const assistantMessageId = randomUUID()
    const updated = queuedDelivery
      ? await preparePrompt(
          this.store, sessionId, content, randomUUID(), assistantMessageId,
          (session) => {
            if (
              this.stopped || this.deletingSessions.has(sessionId)
            ) throw queueConflict('The session is no longer available for this dispatch.')
            if (
              this.activePrompts.has(sessionId) || session.status === 'running' ||
              session.status === 'waiting' || session.pendingPermission || session.pendingUserInput
            ) throw queueConflict('The session is already running; queue this message instead.')
          },
          queuedDelivery,
        )
      : await this.store.beginPrompt(
          sessionId, content, assistantMessageId,
          () => !this.stopped && !this.deletingSessions.has(sessionId) &&
            !this.activePrompts.has(sessionId) &&
            (fromQueue || !this.drainingSessions.has(sessionId)),
          reservation,
          options,
        )
    this.admissions.markCommitted(sessionId)
    if (reservation) {
      this.pendingSdkQueueAdmissions.set(sessionId, { assistantId: assistantMessageId, started: false })
    }
    if (this.stopped || this.deletingSessions.has(sessionId) ||
        this.activePrompts.has(sessionId)) {
      if (queuedDelivery) {
        throw queueConflict('The session is no longer available for this dispatch.')
      } else if (reservation) await this.settleQueueAdmission(sessionId)
      else await this.store.cancelPromptAdmission(
        sessionId, assistantMessageId, () => !this.activePrompts.has(sessionId),
      )
      throw Object.assign(new Error(this.stopped
        ? 'The session service stopped before provider dispatch; the prompt was retained'
        : 'The session changed before provider dispatch; the prompt was retained'),
      { statusCode: this.stopped ? 503 : 409 })
    }
    this.activePrompts.set(sessionId, { assistantMessageId })
    const admission = this.pendingSdkQueueAdmissions.get(sessionId)
    if (admission?.assistantId === assistantMessageId) admission.started = true
    this.publish(updated)

    // runPrompt writes to the store from its own catch and finally paths, so a
    // failure there would escape this fire-and-forget call as an unhandled
    // rejection and abort the process.
    const receipt = queuedDelivery ? acceptanceReceipt() : undefined
    const run = this.runPrompt(
      sdkSession, content, assistantMessageId, queuedDelivery, receipt,
    ).catch(
      (error: unknown) => {
        this.publishError(sessionId, error)
      },
    )
    this.sdkPromptRuns.set(sessionId, run)
    void run.finally(() => {
      if (this.sdkPromptRuns.get(sessionId) === run) {
        this.sdkPromptRuns.delete(sessionId)
      }
    })
    if (options.recoverySeedPrompt) {
      this.recoverySeedPromptRuns.set(sessionId, run)
      void run.finally(() => {
        if (this.recoverySeedPromptRuns.get(sessionId) === run) {
          this.recoverySeedPromptRuns.delete(sessionId)
        }
      })
    }
    if (queuedDelivery) {
      this.queuedPromptRuns.set(sessionId, run)
      void run.finally(() => {
        if (this.queuedPromptRuns.get(sessionId) === run) this.queuedPromptRuns.delete(sessionId)
      })
    } else {
      if (delivery) delivery.accepted = true
      await this.recordDelivery(sessionId, answers, delivery)
    }
    if (reservation) await this.settleQueueAdmission(sessionId)
    if (receipt) {
      try {
        await receipt.promise
      } finally {
        receipt.dispose()
      }
    }
    return this.store.get(sessionId) || updated
  }

  /** The full name of a command this session has, by name, shortcut or alias. */
  private async knownQueueCommand(
    sessionId: string,
    name: string,
  ): Promise<string | undefined> {
    const wanted = name.toLowerCase()
    // A lone slash names nothing. Every single-word command has an empty
    // shortcut, so an empty name matched the first of them.
    if (!wanted) {
      return undefined
    }
    const shortcut = (value: string) => {
      const parts = value.split(/[-_]/)
      return parts.length > 1
        ? parts.map((part) => part[0] || '').join('').toLowerCase()
        : ''
    }
    const commands = await this.listCommands(sessionId)
    return commands.find(
      (command) =>
        command.name.toLowerCase() === wanted ||
        shortcut(command.name) === wanted ||
        command.aliases?.some((alias) => alias.toLowerCase() === wanted),
    )?.name
  }

  async listCommands(sessionId: string): Promise<SlashCommand[]> {
    return this.admissions.run(sessionId, () => this.listAdmittedCommands(sessionId))
  }

  private async listAdmittedCommands(sessionId: string): Promise<SlashCommand[]> {
    const commands = await this.commandCatalog(sessionId)
    return commands.map((command) => ({
      name: command.name,
      aliases: command.aliases,
      description: command.description,
      inputHint: command.input?.hint,
      inputRequired: command.input?.required,
      allowDuringAgentExecution: command.allowDuringAgentExecution,
    }))
  }

  private resourceOwner(sessionId: string) {
    if (this.stopped) throw new SessionResourceError('stopped')
    const stored = this.store.get(sessionId)
    if (!stored) throw new SessionResourceError('missing')
    if ((stored.provider ?? 'copilot') !== 'copilot') throw new SessionResourceError('changed')
    const epoch = this.resourceEpoch
    const ownsSession = this.store.captureOwnership(sessionId)
    const loaded = this.sessions.get(sessionId)
    if (loaded && loaded.sessionId !== sessionId) throw new SessionResourceError('changed')
    const terminal = this.externalSessionIds.has(sessionId)
    const assertCurrent = () => {
      if (this.stopped || epoch !== this.resourceEpoch) throw new SessionResourceError('stopped')
      if (!ownsSession() || this.sessions.get(sessionId) !== loaded ||
        this.externalSessionIds.has(sessionId) !== terminal ||
        this.lifecycleLocks.has(sessionId) || this.deletingSessions.has(sessionId) ||
        this.deletedSessionIds.has(sessionId)) {
        throw new SessionResourceError('changed')
      }
    }
    assertCurrent()
    const live = stored.executionMode !== 'tmux' && !terminal ? loaded : undefined
    return { stored, live, assertCurrent }
  }

  listSkills(sessionId: string, signal?: AbortSignal): Promise<SessionSkillsSnapshot> {
    return this.resourceReads.run(signal, (request) => this.readSkills(sessionId, request.signal))
  }

  private async readSkills(sessionId: string, signal: AbortSignal): Promise<SessionSkillsSnapshot> {
    const { stored, live, assertCurrent } = this.resourceOwner(sessionId)
    try {
      if (live?.rpc.skills?.list) {
        try {
          const result = await readCopilotResource<Awaited<ReturnType<NonNullable<typeof live.rpc.skills>['list']>>>(
            this.client, 'session.skills.list', { sessionId }, signal, live,
          )
          assertCurrent()
          return skillsSnapshot(sessionId, 'copilot', 'session', copilotSkills(result))
        } catch (error) {
          assertCurrent()
          if (!isResourceMethodUnavailable(error)) throw error
        }
      }
      if (this.client.rpc.skills?.discover) {
        try {
          assertCurrent()
          const result = await readCopilotResource<Awaited<ReturnType<CopilotClient['rpc']['skills']['discover']>>>(
            this.client, 'skills.discover', { projectPaths: [stored.cwd] }, signal,
          )
          assertCurrent()
          return skillsSnapshot(sessionId, 'copilot', 'workspace', copilotSkills(result))
        } catch (error) {
          assertCurrent()
          if (!isResourceMethodUnavailable(error)) throw error
        }
      }
      return unavailableSkills(sessionId, 'copilot')
    } catch (error) {
      throw safeResourceError(error)
    }
  }

  listMcpServers(sessionId: string, signal?: AbortSignal): Promise<SessionMcpServersSnapshot> {
    return this.resourceReads.run(signal, (request) => this.readMcpServers(sessionId, request.signal))
  }

  private async readMcpServers(sessionId: string, signal: AbortSignal): Promise<SessionMcpServersSnapshot> {
    const { stored, live, assertCurrent } = this.resourceOwner(sessionId)
    try {
      if (live?.rpc.mcp?.list) {
        try {
          const result = await readCopilotResource<Awaited<ReturnType<NonNullable<typeof live.rpc.mcp>['list']>>>(
            this.client, 'session.mcp.list', { sessionId }, signal, live,
          )
          assertCurrent()
          return mcpSnapshot(sessionId, 'copilot', 'session', copilotMcp(result))
        } catch (error) {
          assertCurrent()
          if (!isResourceMethodUnavailable(error)) throw error
        }
      }
      if (this.client.rpc.mcp?.discover) {
        try {
          assertCurrent()
          const result = await readCopilotResource<Awaited<ReturnType<CopilotClient['rpc']['mcp']['discover']>>>(
            this.client, 'mcp.discover', { workingDirectory: stored.cwd }, signal,
          )
          assertCurrent()
          return mcpSnapshot(sessionId, 'copilot', 'workspace', copilotWorkspaceMcp(result))
        } catch (error) {
          assertCurrent()
          if (!isResourceMethodUnavailable(error)) throw error
        }
      }
      return unavailableMcp(sessionId, 'copilot')
    } catch (error) {
      throw safeResourceError(error)
    }
  }

  private async commandCatalog(sessionId: string) {
    const retained = this.store.get(sessionId)
    this.assertTerminalRecoverySettled(sessionId)
    if (retained?.interruption || retained?.archivedAt) return []
    // A known terminal session's folder catalog, read within the minute,
    // answers without discovering processes again.
    const known = retained && this.externalSessionIds.has(sessionId)
      ? this.externalCommandCache.get(retained.cwd)
      : undefined
    if (known && Date.now() - known.readAt < COMMAND_CATALOG_FRESH_MS) {
      return known.commands
    }
    if (await this.terminalController.has(sessionId)) {
      const stored = this.store.get(sessionId)
      if (!stored) {
        throw new Error('Session not found')
      }
      return this.folderCommandCatalog(stored.cwd)
    }
    const session = await this.ensureLoaded(sessionId)
    return (
      await session.rpc.commands.list({
        includeBuiltins: true,
        includeSkills: true,
        includeClientCommands: true,
      })
    ).commands
  }

  /**
   * A terminal session's commands are its folder's, which only a temporary
   * SDK session can read. A failed background read keeps the catalog it was
   * replacing.
   */
  private async folderCommandCatalog(cwd: string): Promise<ExternalCommandCatalog> {
    const cached = this.externalCommandCache.get(cwd)
    const age = cached ? Date.now() - cached.readAt : Infinity
    if (!cached || age >= COMMAND_CATALOG_MAX_AGE_MS) {
      return this.readFolderCommands(cwd)
    }
    if (age >= COMMAND_CATALOG_FRESH_MS && !this.stopped && !this.externalCommandReads.has(cwd)) {
      this.readFolderCommands(cwd).catch((error: unknown) => {
        console.warn('Unable to refresh a folder command catalog:', error)
      })
    }
    return cached.commands
  }

  private readFolderCommands(cwd: string): Promise<ExternalCommandCatalog> {
    const pending = this.externalCommandReads.get(cwd)
    if (pending) return pending
    const read = (async () => {
      const temporarySession = await this.client.createSession({
        ...COPILOT_SDK_SESSION_DISCOVERY,
        workingDirectory: cwd,
        streaming: false,
        infiniteSessions: { enabled: false },
        onPermissionRequest: () => ({ kind: 'user-not-available' }),
        onExitPlanModeRequest: () => ({ approved: false }),
      })
      try {
        const commands = (
          await temporarySession.rpc.commands.list({
            includeBuiltins: true,
            includeSkills: true,
            includeClientCommands: true,
          })
        ).commands
        this.externalCommandCache.set(cwd, { readAt: Date.now(), commands })
        return commands
      } finally {
        await temporarySession.disconnect().catch(() => undefined)
        await this.client
          .deleteSession(temporarySession.sessionId)
          .catch(() => undefined)
      }
    })().finally(() => {
      if (this.externalCommandReads.get(cwd) === read) this.externalCommandReads.delete(cwd)
    })
    this.externalCommandReads.set(cwd, read)
    return read
  }

  private async sessionCommandCatalog(sessionId: string) {
    if (await this.terminalController.has(sessionId)) {
      return {
        commands: await this.commandCatalog(sessionId),
        session: undefined,
      }
    }
    const session = await this.ensureLoaded(sessionId)
    const result = await session.rpc.commands.list({
      includeBuiltins: true,
      includeSkills: true,
      includeClientCommands: true,
    })
    return { commands: result.commands, session }
  }

  /**
   * Marks a prompt handed back to the reader as dealt with.
   *
   * Submitting again is them saying they have it, whether it goes out as a
   * message or as the slash command it was. Left set, the next snapshot puts
   * the text they have just sent back into the composer.
   */
  private async acknowledgeFailedPrompt(
    sessionId: string,
    submitted: string,
    acknowledged?: string,
    startupRecovery?: 'eligible' | 'ineligible',
  ): Promise<SessionDetail | undefined> {
    const failed = this.store.get(sessionId)?.failedPrompt
    if (!failed) {
      return undefined
    }
    // Only when this is the text going back out. A reader whose composer
    // already held something newer never saw the failed prompt, so it lives
    // only here; clearing it because they sent that other thing would delete
    // the one copy without ever showing it to them.
    // The text going back out, or the reader saying outright that they have
    // it. Matching alone held the marker for good when they edited or
    // abandoned the recovered draft, and the marker stops the queue draining.
    // The reader saying outright which failure they are answering, or -- only
    // where there is nothing to say it with -- the text itself.
    //
    // A failure the browser never saw is one it cannot acknowledge, and it
    // deliberately does not attach a stamp to writing of its own. Taking the
    // words alone as proof cleared that unseen failure when an identical draft
    // was sent, and one of the two intended messages was never delivered.
    if (
      acknowledged !== failed.failedAt &&
      (failed.failedAt !== undefined ||
        failed.content.trim() !== submitted.trim())
    ) {
      return undefined
    }
    // Only a durable acknowledgement can release the queue. Propagate a
    // rejected transaction rather than reporting the marker as cleared.
    const pendingHandoff = this.pendingTerminalPromptDispatches.get(sessionId)
    if (pendingHandoff) {
      await this.persistTerminalPromptDispatch(sessionId, pendingHandoff)
    }
    if (failed.failedAt) await this.store.acceptRecoveryResend(sessionId, failed.failedAt)
    const cleared = await this.store.clearFailedPrompt(sessionId, failed.failedAt)
    this.publish(cleared)
    // The marker was holding the queue shut. Nothing else will come back to
    // it, so the prompts it was blocking are started here.
    if (cleared.queuedPrompts?.length &&
        (startupRecovery === undefined ||
          (startupRecovery === 'eligible' && this.startupTerminalQueues.has(sessionId) &&
            this.hasStartupQueueLifecycle(sessionId, cleared)))) {
      if (this.externalSessionIds.has(sessionId) || this.store.backend(sessionId) === 'terminal') {
        this.wakeTerminalQueue(sessionId)
      } else {
        this.wakeSdkQueue(sessionId)
      }
    }
    return cleared
  }

  /**
   * Skip it on a held queue (#1052): drops the failure `failedAt` names and
   * lets the queue behind it go on. Refused while that failure is being sent
   * again, from here or another window.
   */
  async skipFailedPrompt(sessionId: string, failedAt: string): Promise<SessionDetail> {
    if (this.recoveryClaims.has(failedAt)) {
      throw Object.assign(new Error('That message is being sent again. Wait for the answer.'), { statusCode: 409 })
    }
    const terminal = this.externalSessionIds.has(sessionId) || this.store.backend(sessionId) === 'terminal'
    const skipped = await this.store.skipFailedPrompt(sessionId, failedAt, !terminal && this.activePrompts.has(sessionId))
    this.publish(skipped)
    if (skipped.queuedPrompts?.length) {
      if (terminal) this.wakeTerminalQueue(sessionId)
      else this.wakeSdkQueue(sessionId)
    }
    return this.publicSession(skipped)
  }

  async executeCommand(
    sessionId: string,
    rawCommand: string,
    enqueue = false,
    acknowledgedFailure?: string,
    replaceTerminalDraft = false,
  ): Promise<SessionDetail> {
    try {
      return await this.admissions.run(sessionId, async () =>
        this.publicSession(await this.executeAdmittedCommand(
          sessionId,
          rawCommand,
          enqueue,
          acknowledgedFailure,
          replaceTerminalDraft,
        )))
    } finally {
      this.wakeDeferredQueue(sessionId)
    }
  }

  private async executeAdmittedCommand(
    sessionId: string,
    rawCommand: string,
    enqueue: boolean,
    acknowledgedFailure?: string,
    replaceTerminalDraft = false,
    releaseTerminalImmediate?: () => void,
  ): Promise<SessionDetail> {
    if (this.store.get(sessionId)?.launchStopping) throw queueConflict('The launch is stopping; no new work can start.')
    if (this.stopped) throw queueConflict('The session service is stopping.')
    this.queuedDispatches.assertAvailable(sessionId)
    const command = rawCommand.trim()
    if (!command.startsWith('/')) {
      throw new Error('Slash command must start with /')
    }
    if (!command.slice(1).split(/\s+/, 1)[0]) {
      throw new Error('Slash command name is required')
    }
    if (replaceTerminalDraft && enqueue) {
      throw Object.assign(
        new Error('Terminal draft replacement is only available for immediate commands.'),
        { statusCode: 409, uncertainDelivery: false },
      )
    }
    if (
      !releaseTerminalImmediate &&
      (
        this.store.backend(sessionId) === 'terminal' ||
        this.externalSessionIds.has(sessionId)
      )
    ) {
      this.assertRecoveryClaimAvailable(sessionId, acknowledgedFailure)
      this.assertRecoveryAttemptAvailable(sessionId, acknowledgedFailure)
      return this.serializeTerminalImmediate(sessionId, (releaseOrder) =>
        this.executeAdmittedCommand(
          sessionId,
          rawCommand,
          enqueue,
          acknowledgedFailure,
          replaceTerminalDraft,
          releaseOrder,
        ))
    }
    await this.store.readAfterWrites(sessionId)
    if (
      replaceTerminalDraft &&
      !(await this.terminalController.has(sessionId))
    ) {
      throw Object.assign(
        new Error('Terminal draft replacement is only available for tmux-backed Copilot sessions.'),
        { statusCode: 409, uncertainDelivery: false },
      )
    }
    this.assertRecoverySeedSettled(sessionId)
    this.assertNotRetained(sessionId, 'running commands')
    this.assertRecoveryAttemptAvailable(sessionId, acknowledgedFailure)
    const claim = await this.claimFailure(sessionId, command, acknowledgedFailure)
    const delivery: DeliveryBoundary = claim ?? { accepted: false }
    delivery.ordered = releaseTerminalImmediate
    let ran: SessionDetail
    try {
      ran = await this.runCommand(
        sessionId,
        command,
        enqueue,
        claim?.failedAt,
        false,
        delivery,
        replaceTerminalDraft,
      )
    } catch (error) {
      if (delivery.accepted) {
        await this.settleRecoveryResend(sessionId, command, claim, this.store.get(sessionId))
        throw this.submissionFailure(error, sessionId, claim, true)
      }
      claim?.release()
      throw this.submissionFailure(error, sessionId, claim, false)
    }
    return this.settleRecoveryResend(sessionId, command, claim, ran)
  }

  private async runCommand(
    sessionId: string,
    command: string,
    enqueue: boolean,
    // The failure this command answers, so a queued one and the marker it
    // answers are written together rather than one after the other.
    answers?: string,
    // The queue dispatching its own command. It holds the draining marker for
    // the whole of it, and that marker reads as busy, so a command taken off
    // the queue would be refused and put back for ever.
    fromQueue = false,
    delivery?: DeliveryBoundary | QueuedDelivery,
    replaceTerminalDraft = false,
  ): Promise<SessionDetail> {

    if (!command.startsWith('/')) {
      throw new Error('Slash command must start with /')
    }
    const { name, argument } = slashCommandParts(command)
    if (!name) {
      throw new Error('Slash command name is required')
    }
    await this.store.readAfterWrites(sessionId)
    this.assertTerminalQueueSettled(sessionId)
    this.assertRecoverySeedSettled(sessionId)
    if (!fromQueue && this.admissionClosed.has(sessionId)) {
      // Reopening, and the prompt already queued has not been claimed yet.
      // A command allowed during execution would otherwise slip past it.
      //
      // The queue's own command is the very work this gate is held for, so it
      // goes past rather than into it: refused here it was put back, and the
      // reader was told the session was still reopening when it was the
      // reopen that had asked for it.
      throw Object.assign(new Error('The session is still reopening'), {
        // Carries a status so the reason reaches the reader. Left
        // unclassified it was reported as a generic server error,
        // which says nothing about what to do next.
        statusCode: 409,
      })
    }
    if (!fromQueue && this.drainingSessions.has(sessionId)) {
      throw queueConflict('The queue is dispatching a prompt. This command was not sent.')
    }
    const queuedDelivery = delivery instanceof QueuedDelivery ? delivery : undefined
    this.queuedDispatches.assertAvailable(sessionId, queuedDelivery?.attemptId)
    // Kept exactly as it was written. Splitting on whitespace and rejoining
    // with single spaces rewrote the argument, and `/cwd` carries a directory
    // that was validated before it got here: a folder whose name holds two
    // spaces became a different folder, or none at all (slashCommandParts).
    // A command reaches the same runtime as a message and takes just as long
    // to get there, so it holds the session for the whole of it.
    const releaseDispatch = this.holdDispatch(sessionId)
    try {
      if (
        this.terminalController.ownsStartupPrompt?.(sessionId) ||
        this.terminalAdmissionOperations.has(sessionId)
      ) {
        return await this.serializeTerminalAdmission(sessionId, async () => {
          const queueForPassiveConflict =
            await this.prepareTerminalCommandAdmission(sessionId, enqueue)
          return this.dispatchCommand(
            sessionId,
            name,
            argument,
            enqueue,
            answers,
            fromQueue,
            delivery,
            replaceTerminalDraft,
            queueForPassiveConflict,
          )
        })
      }
      return await this.dispatchCommand(
        sessionId,
        name,
        argument,
        enqueue,
        answers,
        fromQueue,
        delivery,
        replaceTerminalDraft,
      )
    } finally {
      releaseDispatch()
    }
  }

  /**
   * Explains refused startup input from the screen startup ended on as well as
   * the one captured before it: a relaunched Copilot draws nothing until it
   * finds its session in use, and that card has its own way out.
   */
  private async startupRefusal(
    sessionId: string,
    captured: string | undefined,
    retry: string,
  ): Promise<Error> {
    const settled = await this.terminalController.capture?.(sessionId)
    const inUse = [settled, captured].find(
      (pane): pane is string =>
        pane !== undefined && isTerminalSessionInUseConflict(pane),
    )
    return Object.assign(
      new Error(
        inUse
          ? sessionInUseConflictMessage(inUse)
          : `The terminal is showing a full-screen view. Close it there, then ${retry}.`,
      ),
      { statusCode: 409, uncertainDelivery: false },
    )
  }

  private async prepareTerminalCommandAdmission(
    sessionId: string,
    enqueue: boolean,
  ): Promise<boolean> {
    const pane = await this.terminalController.capture?.(sessionId)
    if (!pane) {
      return false
    }
    let currentPane = pane
    if (isTerminalSessionInUseConflict(currentPane)) {
      if (enqueue && !isTerminalSessionInUsePrompt(currentPane)) {
        return true
      }
      throw Object.assign(
        new Error(sessionInUseConflictMessage(currentPane)),
        { statusCode: 409, uncertainDelivery: false },
      )
    }
    const ownsStartup =
      this.terminalController.ownsStartupPrompt?.(sessionId) ?? false
    if (ownsStartup || isTerminalOverlay(currentPane)) {
      const canHandle =
        !isTerminalSessionInUseConflict(currentPane) &&
        (ownsStartup ||
          ((await this.terminalController.canHandleStartupPrompt?.(
            sessionId,
            currentPane,
          )) ?? false))
      const resolved =
        canHandle &&
        ((await this.terminalController.resolveStartupPrompt?.(sessionId)) ??
          false)
      if (!resolved) {
        throw await this.startupRefusal(
          sessionId,
          currentPane,
          'run this command again',
        )
      }
      const refreshed = await this.terminalController.capture?.(sessionId)
      if (!refreshed || isTerminalOverlay(refreshed)) {
        throw Object.assign(
          new Error(
            'The terminal changed while its startup prompt was being resolved. Check it, then run this command again.',
          ),
          { statusCode: 409 },
        )
      }
      currentPane = refreshed
    }
    const ready =
      (await this.terminalController.inputReady?.(sessionId)) ??
      !isTerminalAgentWorking(currentPane)
    const working =
      !ready || this.terminalAdmissionDispatched.has(sessionId)
    const current = this.store.get(sessionId)
    if (working && current?.status === 'idle') {
      const running = await this.store.update(sessionId, (session) => {
        session.status = 'running'
        session.activity = 'Working in terminal'
      })
      this.publish(running)
    } else if (!working && current?.status !== 'idle') {
      const idle = await this.store.update(sessionId, (session) => {
        session.status = 'idle'
        session.activity = undefined
      })
      this.publish(idle)
    }
    return false
  }

  private async dispatchCommand(
    sessionId: string,
    name: string,
    argument: string,
    enqueue: boolean,
    // The failure this command answers, so a queued one and the marker it
    // answers are written together rather than one after the other.
    answers?: string,
    fromQueue = false,
    delivery?: DeliveryBoundary | QueuedDelivery,
    replaceTerminalDraft = false,
    queueForPassiveConflict = false,
  ): Promise<SessionDetail> {
    const queuedDelivery =
      delivery instanceof QueuedDelivery ? delivery : undefined
    const catalog = await this.sessionCommandCatalog(sessionId)
    const commandInfo = catalog.commands.find(
      (candidate) =>
        candidate.name.toLowerCase() === name.toLowerCase() ||
        candidate.aliases?.some(
          (alias) => alias.toLowerCase() === name.toLowerCase(),
        ) ||
        commandShortcut(candidate.name) === name.toLowerCase(),
    )
    const canonicalName = commandInfo?.name || name
    if (fromQueue && !commandInfo) {
      throw queueConflict(`This session has no /${name}. The queued message was not sent.`)
    }
    const canonicalCommand = typedSlashCommand(canonicalName, argument)
    this.assertFitsTerminal(sessionId, canonicalCommand)
    const stored = await this.store.readAfterWrites(sessionId)
    this.assertTerminalQueueSettled(sessionId)
    if (!catalog.session) this.assertStartupDispatchSettled(sessionId, enqueue)
    if (!catalog.session && enqueue && queueForPassiveConflict) {
      return this.enqueueTerminalPrompt(
        sessionId,
        canonicalCommand,
        true,
        answers,
        delivery,
      )
    }
    const busy =
      this.activePrompts.has(sessionId) ||
      // The queue's own command is the work the drain marker stands for, so it
      // goes past that gate rather than into it.
      (!fromQueue && this.drainingSessions.has(sessionId)) ||
      // A terminal the CLI owns is worked in directly, so a turn can be
      // running that this process never dispatched. Its recorded status is
      // the only account of that, and a command sent rather than queued would
      // otherwise be typed straight into it.
      ((this.externalSessionIds.has(sessionId) ||
        this.store.backend(sessionId) === 'terminal') &&
        (stored?.status === 'running' || stored?.status === 'waiting'))
    if (
      !enqueue &&
      busy &&
      !commandInfo?.allowDuringAgentExecution
    ) {
      throw new Error(`/${name} must be queued while the agent is running`)
    }
    if (
      !catalog.session &&
      enqueue &&
      // A model switch always waits its turn in the hub's queue, whatever
      // the session's status: it never passes a message queued before it.
      (isModelSwitchCommand(canonicalCommand) ||
        (await this.shouldEnqueueTerminalPrompt(sessionId)))
    ) {
      return this.enqueueTerminalPrompt(
        sessionId,
        canonicalCommand,
        true,
        answers,
        delivery,
      )
    }
    const nativeEnqueue =
      !catalog.session &&
      this.shouldUseNativeTerminalQueue(sessionId, enqueue)
    // Taken before the command is sent so the response can be told apart from
    // content the pane was already showing. While the agent is working its own
    // streaming output arrives in the same pane and cannot be told apart from
    // the command's response, so no attempt is made to report one.
    const before =
      nativeEnqueue || busy || this.store.get(sessionId)?.status === 'running'
        ? undefined
        : await this.terminalController.capture?.(sessionId)
    // Capturing the pane is awaited, and another reader's prompt can start a
    // turn while it is. The keystrokes themselves are serialized, but that
    // only orders them: it does not stop this one being typed into a turn
    // that began after the check above said there was none.
    const now = await this.store.readAfterWrites(sessionId)
    this.assertTerminalQueueSettled(sessionId)
    this.assertRecoverySeedSettled(sessionId)
    if (this.admissionClosed.has(sessionId) || this.deletingSessions.has(sessionId)) {
      throw Object.assign(new Error('The session is changing state; try again once it settles'), { statusCode: 409, uncertainDelivery: false })
    }
    // As for messages: discovery can hold the queue behind Reopen while the
    // command is read and decided, or while the controller reads the pane
    // again before typing, and a held session is not eligible to queue.
    const confirmNotHeld = !fromQueue && !catalog.session
      ? () => this.assertNotRetained(sessionId, 'running commands')
      : undefined
    confirmNotHeld?.()
    if (!catalog.session) this.assertStartupDispatchSettled(sessionId, enqueue)
    if (!nativeEnqueue && !enqueue && !commandInfo?.allowDuringAgentExecution) {
      if (
        this.activePrompts.has(sessionId) ||
        // As above: the queue's own command is the work this marker stands
        // for, so it is not something for that command to wait behind.
        (!fromQueue && this.drainingSessions.has(sessionId)) ||
        // Another prompt already inside the controller has not come back to
        // record itself yet, so the stored status still says idle. The
        // controller knows, and asking it is the only reading that is true at
        // the moment the keystrokes would go in.
        this.terminalController.sending?.(sessionId) === true ||
        now?.status === 'running' ||
        now?.status === 'waiting'
      ) {
        throw new Error(`/${name} must be queued while the agent is running`)
      }
    }
    if (!fromQueue && !catalog.session && !enqueue && queueWaitsForSend(now) &&
        (answers === undefined || now.failedPrompt?.failedAt !== answers)) {
      throw Object.assign(new Error(
        'Older prompts are waiting in the queue. Wait for them to finish, or use Queue to add this command after them.',
      ), { statusCode: 409 })
    }
    if (queuedDelivery) {
      const current = await this.store.readAfterWrites(sessionId)
      if (
        this.stopped || this.deletingSessions.has(sessionId) ||
        current.status !== 'idle' || current.pendingPermission || current.pendingUserInput ||
        this.activePrompts.has(sessionId) ||
        current.queuedDispatch?.attemptId !== queuedDelivery.attemptId
      ) throw queueConflict('The session is no longer idle and available for this command.')
    }
    // As for a message: a command drawn too late is left in the prompt too.
    const besideBackgroundShells = !catalog.session &&
      commandInfo?.allowDuringAgentExecution === true && replaceTerminalDraft &&
      (await this.draftBesideBackgroundShells(
        sessionId,
        before ?? (await this.terminalController.capture?.(sessionId)),
      ))
    const sendOptions: TerminalSendOptions | undefined = commandInfo?.allowDuringAgentExecution
      ? {
          allowDuringAgentExecution: true,
          ...(replaceTerminalDraft ? { replaceExistingInput: true } : {}),
          ...(besideBackgroundShells
            ? { backgroundShellsOnly: { eventLog: () => this.readBackgroundShellsEvidence(sessionId) } }
            : {}),
        }
      : replaceTerminalDraft
        ? { replaceExistingInput: true }
        : undefined
    let terminalSent: boolean
    try {
      queuedDelivery?.submit()
      terminalSent = await this.sendTerminalInput(
        sessionId,
        canonicalCommand,
        nativeEnqueue,
        confirmNotHeld ? { ...sendOptions, confirm: confirmNotHeld } : sendOptions,
      )
      if (!terminalSent && !catalog.session) queuedDelivery?.refuse()
    } catch (error) {
      if (queuedDelivery && terminalRefused(error)) queuedDelivery.refuse()
      throw error
    }
    if (terminalSent) {
      queuedDelivery?.accept()
      const ownsStartupDispatch = !nativeEnqueue &&
        this.terminalAdmissionOperations.has(sessionId) &&
        !this.terminalAdmissionDispatched.has(sessionId)
      if (ownsStartupDispatch) this.terminalAdmissionDispatched.add(sessionId)
      if (!queuedDelivery) await this.recordDelivery(sessionId, answers, delivery)
      // Before reading the feedback, which can fail after the command went in.
      await this.store.claimTerminalRecovery(sessionId)
      const feedback = await this.terminalCommandFeedback(
        sessionId,
        canonicalCommand,
        before,
      )
      const notice = await this.store.addMessage(sessionId, {
        id: randomUUID(),
        role: 'notice',
        content: feedback.notice,
        createdAt: new Date().toISOString(),
      })
      this.publish(notice)
      if (!feedback.startedTurn) {
        if (ownsStartupDispatch && feedback.responseObserved && !feedback.overlayOpen) {
          this.terminalAdmissionDispatched.delete(sessionId)
        }
        return notice
      }
      // A command sent directly can start a turn just as a queued one can, and
      // the session has to read as busy for it too, or the next prompt is sent
      // into the turn before polling notices it.
      const started = await this.store.markTerminalPromptDispatched(
        sessionId,
        new Date().toISOString(),
      )
      this.publish(started)
      return started
    }
    const session = catalog.session
    if (!session) {
      throw new Error('External terminal is no longer available')
    }
    if (enqueue) {
      let result: Awaited<ReturnType<typeof session.rpc.commands.enqueue>>
      try {
        queuedDelivery?.submit()
        result = await session.rpc.commands.enqueue({ command: canonicalCommand })
      } catch (error) {
        // A lost RPC result is uncertain; only an explicit refusal proves
        // that no command was accepted while Clear waited.
        this.admissions.markCommitted(sessionId)
        if (queuedDelivery && explicitlyRefused(error)) queuedDelivery.refuse()
        throw error
      }
      if (!result.queued) {
        queuedDelivery?.refuse()
        throw new Error('This session does not support command queueing')
      }
      this.admissions.markCommitted(sessionId)
      if (queuedDelivery) queuedDelivery.accept()
      else await this.recordDelivery(sessionId, answers, delivery)
    } else {
      this.admissions.markCommitted(sessionId)
      queuedDelivery?.submit()
      let result: Awaited<ReturnType<typeof session.rpc.commands.invoke>>
      try {
        result = await session.rpc.commands.invoke({
          name: canonicalName,
          input: argument,
        })
      } catch (error) {
        // The command was handed over before this failed. A lost result says
        // nothing about whether it ran, and only an explicit refusal proves it
        // did not, so the reply is left uncertain rather than reported as
        // definitely unsent -- which is what invites resending work the
        // provider already accepted.
        if (
          error &&
          typeof error === 'object' &&
          !explicitlyRefused(error) &&
          deliveryUncertaintyFromError(error) === undefined
        ) {
          Reflect.set(error, 'uncertainDelivery', true)
        }
        throw error
      }
      queuedDelivery?.accept()
      if (result.kind === 'agent-prompt') {
        const notice = await this.store.addMessage(sessionId, {
          id: randomUUID(),
          role: 'notice',
          content: result.notice || canonicalCommand,
          createdAt: new Date().toISOString(),
        })
        this.publish(notice)
        // A command the queue dispatched holds the drain marker, and the
        // ordinary send path reads that as the session already responding. The
        // prompt this command generated is the same piece of work, so it goes
        // in the way the queue's own messages do -- otherwise the command ran,
        // said so, and then produced nothing.
        if (fromQueue) {
          try {
            return await this.startMessage(sessionId, result.prompt, true, undefined, undefined, delivery)
          } catch (error) {
            if (queuedDelivery?.accepted && error instanceof QueuedSubmissionDeferredError) {
              throw new QueuedSubmissionDeferredError(result.prompt)
            }
            throw error
          }
        }
        // Command dispatch already owns the terminal-admission slot. Re-entering
        // sendMessage here can queue behind that same slot when a stale terminal
        // owner disappeared and the command fell back to the SDK.
        return this.sendAdmittedWithBackend(
          sessionId, result.prompt, busy, answers, false, false, delivery,
        )
      }
      if (!queuedDelivery) await this.recordDelivery(sessionId, answers, delivery)
      const content =
        result.kind === 'text'
          ? stripAnsi(result.text)
          : result.kind === 'completed'
            ? result.message || canonicalCommand
            : result.kind === 'select-subcommand'
              ? `${result.title}\n\n${result.options
                  .map(
                    (option) =>
                      `- /${canonicalName} ${option.name} — ${option.description}`,
                  )
                  .join('\n')}`
              : result.kind === 'add-timeline-entry'
                ? stripAnsi(result.entry.text) || canonicalCommand
                : result.kind === 'set-plan-model'
                  ? result.message || canonicalCommand
                  : result.kind === 'set-model'
                    ? [`Model set to ${result.model}`, result.warning].filter(Boolean).join('\n\n')
                    : canonicalCommand
      const notice = await this.store.addMessage(sessionId, {
        id: randomUUID(),
        role: 'notice',
        content,
        createdAt: new Date().toISOString(),
      })
      this.publish(notice)
      return notice
    }
    const notice = await this.store.addMessage(sessionId, {
      id: randomUUID(),
      role: 'notice',
      content: enqueue ? `Queued ${canonicalCommand}` : canonicalCommand,
      createdAt: new Date().toISOString(),
    })
    this.publish(notice)
    return notice
  }

  /**
   * The CLI writes a slash command's response into the terminal rather than
   * the event log, so without this the conversation only shows the command
   * that was sent. Polls briefly for the response and falls back to the
   * command itself when there is nothing to report.
   */
  /**
   * The notice a command produced, and what it left the terminal doing. Both
   * matter apart from the text: a command that began a turn, and one that
   * opened a full-screen view, each keep the keyboard, so nothing further may
   * be sent until they release it.
   */
  private async terminalCommandFeedback(
    sessionId: string,
    command: string,
    before: string | undefined,
    requireObservation = false,
    startsNoTurn = false,
  ): Promise<{ notice: string; startedTurn: boolean; overlayOpen: boolean; responseObserved: boolean }> {
    if (before === undefined || !this.terminalController.capture) {
      if (requireObservation) {
        throw new Error('Queued command feedback is unavailable; waiting for a readable terminal')
      }
      return { notice: command, startedTurn: false, overlayOpen: false, responseObserved: false }
    }
    let previous: string | undefined
    let consecutiveReadable = 0
    for (let attempt = 0; attempt < 20; attempt += 1) {
      await new Promise((resolve) => setTimeout(resolve, 150))
      const after = await this.terminalController.capture(sessionId)
      if (!after?.trim()) {
        consecutiveReadable = 0
        previous = undefined
        continue
      }
      consecutiveReadable += 1
      if (isTerminalOverlay(after)) {
        // The view takes the keyboard: anything sent now lands in its search
        // box instead of the composer, so the terminal counts as held.
        return {
          notice: `${command}\n\nOpened an interactive view in the terminal. Continue there; it cannot be shown here.`,
          startedTurn: false,
          overlayOpen: true,
          responseObserved: false,
        }
      }
      // The command started a turn, so anything appearing now is the agent
      // writing rather than the command answering. For a command that starts
      // none, the shells' wait is no turn, and its response is read as at an
      // idle prompt.
      if (isTerminalAgentWorking(after) &&
          !(startsNoTurn && terminalWorkIsOnlyBackgroundShells(after))) {
        return { notice: command, startedTurn: true, overlayOpen: false, responseObserved: false }
      }
      const output = terminalCommandOutput(before, after, command)
      // A response can be captured mid-paint, so report it only once it stops
      // growing; otherwise a multi-line response is cut short.
      if (output && output === previous) {
        return {
          notice: `${command}\n\n${output}`,
          startedTurn: false,
          overlayOpen: false,
          responseObserved: true,
        }
      }
      previous = output
    }
    if (requireObservation && consecutiveReadable < 2) {
      throw new Error('Queued command feedback is unavailable; waiting for a readable terminal')
    }
    return {
      notice: previous ? `${command}\n\n${previous}` : command,
      startedTurn: false,
      overlayOpen: false,
      responseObserved: false,
    }
  }

  private terminalEventCard(sessionId: string) {
    const permission = this.store.inspect(sessionId, ({ pendingPermission }) => pendingPermission)
    return permission && isEventBackedTerminalPermission(permission) ? permission : undefined
  }

  /** Stops the turn; asked to hold, a terminal's Stop holds the queue (#1170). */
  async cancel(sessionId: string, { hold = false }: CancelOptions = {}): Promise<void> {
    await this.runStop(sessionId, hold, async () => (await this.stopTurn(sessionId)) === true)
  }

  /**
   * Runs a Stop. Asked to hold, a Stop that went through marks the queue, and
   * the drain types nothing while it is being decided; failing to hold, it
   * still stops (#1170).
   */
  private async runStop(sessionId: string, hold: boolean, stop: () => Promise<boolean>): Promise<void> {
    const shown = this.terminalEventCard(sessionId)?.requestId
    // Only an answer this Stop registered counts as its own.
    const earlier = this.answeredTerminalPermissions.get(sessionId)
    let through = false
    if (hold) this.stopping.set(sessionId, (this.stopping.get(sessionId) ?? 0) + 1)
    try {
      through = await stop()
    } catch (error) {
      // The card's key went out; only its confirmation is missing.
      const reply = this.answeredTerminalPermissions.get(sessionId)
      through = shown !== undefined && reply !== undefined && reply !== earlier &&
        reply.requestId === shown && reply.eventBackedStop === true
      throw error
    } finally {
      if (through) {
        void this.tellDroppedSteers(sessionId).catch(() => undefined)
        if (hold) {
          await this.store.holdQueueAtStop(sessionId)
            .then((held) => { if (held) this.publish(held) })
            .catch((error: unknown) => console.warn('Stop could not hold the queue:', error))
        }
      }
      if (hold) {
        const left = (this.stopping.get(sessionId) ?? 1) - 1
        if (left > 0) this.stopping.set(sessionId, left)
        else this.stopping.delete(sessionId)
      }
    }
  }

  /** Stops the turn; true when a terminal's Stop went through. */
  private async stopTurn(sessionId: string): Promise<true | void> {
    const pendingPlan = this.store.inspect(sessionId, ({ pendingUserInput }) =>
      pendingUserInput?.requestId.startsWith(TERMINAL_PLAN_REQUEST_PREFIX) ? pendingUserInput.requestId : undefined)
    if (pendingPlan) {
      await this.replyTerminalPlan(sessionId, pendingPlan, { action: 'cancel', answer: '', wasFreeform: false })
      return true
    }
    const hadPlan = this.planApprovals.has(sessionId)
    if (hadPlan) void this.planApprovals.cancel(sessionId)
    const permission = this.terminalEventCard(sessionId)
    if (permission) {
      if (permission.answerInTerminal) throw queueConflict('This permission must be answered in the Copilot terminal.')
      await this.replyPermissionInternal(sessionId, permission.requestId, 'terminal:stop', true)
      return true
    }
    if (this.externalSessionIds.has(sessionId) &&
        (await this.terminalApprovalRequests(sessionId).catch(() => [])).some((request) => !request.completed)) {
      throw queueConflict('This permission must be answered in the Copilot terminal until the browser can verify it.')
    }
    if (
      await this.terminalController.cancel(sessionId, {
        turnOpen: () => this.terminalTurnOpen(sessionId),
      })
    ) {
      return true
    }

    const session = this.sessions.get(sessionId)
    if (!session) {
      await this.settleCompletedSdkCancellation(sessionId)
      return
    }
    const recovery = this.store.sdkRecovery(sessionId)
    if (recovery) {
      if (!this.isCurrentSdkOwner(sessionId, session, recovery.generation)) return
      const cancelled = await this.store.cancelSdkRecovery(
        sessionId,
        recovery.generation,
      )
      if (!cancelled) return
      this.publish(cancelled)
      await session.abort()
      return
    }
    if (!hadPlan && !this.activePrompts.has(sessionId)) {
      await this.settleCompletedSdkCancellation(sessionId)
      return
    }
    // Marked before the abort, so an idle that arrives straight after it
    // cannot reach the tracker while it is still waiting for output. A
    // follow-up still being handed over has no tracker yet, so the stop is
    // recorded on the admission it will be built from.
    const pendingFollowUp = this.pendingSdkFollowUps.get(sessionId)
    if (pendingFollowUp) pendingFollowUp.stopped = true
    this.sdkFollowUpTrackers.get(sessionId)?.settleWhenIdle()
    await session.abort()
  }

  /** Remembers a steer once its Enter found the turn running (#1164). In memory only. */
  private async steerMemory(sessionId: string, id: string, content: string) {
    const keyAfter = /^\s*[/!]/u.test(content) ? undefined
      : (await this.sessionEventReader(sessionId).catch(() => undefined))?.at(-1)?.id
    return (working?: boolean) => {
      if (working !== true || !keyAfter) return
      this.terminalSteers.set(sessionId,
        [...(this.terminalSteers.get(sessionId) ?? []), { id, content, keyAfter }].slice(-10))
    }
  }

  /**
   * After the app's Stop: tells of the steers Copilot never took in, by place
   * in the log, not by text (#1164): a stop after its key and no user message
   * of any kind. One it took in always has one after its key, whatever its form.
   * Best effort, and every doubt is silent.
   */
  private async tellDroppedSteers(sessionId: string): Promise<void> {
    if (!this.terminalSteers.has(sessionId)) return
    const observed = this.store.observeTranscript(sessionId)
    await new Promise((resolve) => setTimeout(resolve, TERMINAL_DROP_SETTLE_MS).unref())
    const events = await this.sessionEventReader(sessionId)
    const projection = this.eventProjection(sessionId, events)
    const handoff = this.store.terminalHandoff(sessionId)
    const dropped = (this.terminalSteers.get(sessionId) ?? []).filter((steer) => {
      const place = projection.placeOf(steer.keyAfter, events)
      if (place === undefined) return false
      // Any user message after its key, hidden, a continuation or an agent's,
      // may be the steer in some form, even after the stop. While it still owns
      // its handoff and the log shows no start, the handoff's own notice follows.
      return projection.marksAfter(place).some((mark) => mark.kind === 'stop') &&
        !events.slice(place + 1).some((event) => event.type === 'user.message') &&
        (handoff?.id !== steer.id || handoffStarted(projection, handoff, events))
    })
    if (!dropped.length) return
    const updated = await this.store.updateTranscriptIfCurrent(sessionId, observed, (session) => {
      const createdAt = new Date().toISOString()
      let changed = false
      for (const steer of dropped) {
        const id = `${terminalHandoffNoticePrefix}${steer.id}`
        const content = `Stopped before Copilot took this message in, so it was not sent. Its text:\n\n${steer.content}`
        // A later message's handoff may have said "start not confirmed" under this ID; this is surer.
        const told = session.messages.find((message) => message.id === id)
        if (told?.content === content) continue
        if (told) told.content = content
        else session.messages.push({ id, role: 'notice', createdAt, content })
        changed = true
      }
      if (changed) session.updatedAt = createdAt
      return changed
    })
    if (updated) this.publish(updated)
  }

  async reconcileLaunch(launchId: string) {
    return this.store.reconcileLaunch(launchId)
  }

  deliveryIdentity(deliveryId: string) {
    return this.store.deliveryIdentity(deliveryId)
  }

  async cancelWithAck(sessionId: string, timeoutMs = 10_000) {
    return awaitTermination(sessionId, timeoutMs, async () => {
      const approval = this.terminalEventCard(sessionId)
      const reply = this.answeredTerminalPermissions.get(sessionId)
      const plan = this.store.inspect(sessionId, ({ pendingUserInput }) => pendingUserInput?.planApproval)
      const terminalPlan = plan?.backend === 'terminal'
      const waitingForEscape = terminalPlan && (await this.observeTerminalPlan(sessionId)).delivery?.intent === 'cancel'
      if ((!approval || reply?.requestId !== approval.requestId || !reply.eventBackedStop) && !waitingForEscape) {
        await this.cancel(sessionId)
      }
      this.queuedPromptStops.get(sessionId)?.()
      await this.admissions.wait(sessionId)
      // The first Escape may be accepted while the same dialog is still
      // painted. Wait for provider termination rather than pressing it twice.
      if (!approval && !terminalPlan) await this.cancel(sessionId)
      const tasks = await this.listBackgroundTasks(sessionId, { forRuntimeAction: true })
      if (tasks.supported) {
        for (const task of tasks.tasks) {
          if (task.status === 'running' || task.status === 'queued') await this.cancelBackgroundTask(sessionId, task.id)
        }
      }
    }, async () => {
      const current = this.store.get(sessionId)
      if (!current || current.queuedPrompts?.length || this.activePrompts.has(sessionId) ||
          this.drainingSessions.has(sessionId) || this.dispatchingSessions.has(sessionId) ||
          this.admissions.hasPending(sessionId) ||
          current.pendingPermission || current.pendingUserInput) return false
      const tasks = await this.listBackgroundTasks(sessionId, { forRuntimeAction: true })
      if (!tasks.supported || tasks.tasks.some((task) => task.status === 'running' || task.status === 'queued')) return false
      const events = this.liveForkEvents(sessionId, await this.sessionEventReader(sessionId))
      const lifecycle = events.findLast(isForegroundLifecycleEvent)
      const providerStatus = statusFromEvents(events)
      const admittedAt = Math.max(0,
        ...(current.promptReceipts || []).filter((receipt) => receipt.state === 'accepted' || receipt.state === 'delivered')
          .map((receipt) => receipt.handedAt ? Date.parse(receipt.handedAt)
            : receipt.rootTurnId ? Date.parse(receipt.acceptedAt) : Infinity),
        ...current.messages.filter((message) => message.role === 'user').map((message) => Date.parse(message.createdAt)),
      )
      // A store's idle projection, an abort RPC result or a missing log is not proof.
      const stopped = Boolean(lifecycle && isForegroundCompletionEvent(lifecycle) &&
        Date.parse(lifecycle.timestamp) >= admittedAt &&
        (providerStatus === 'idle' || providerStatus === 'error') && !foregroundTurnOpen(events))
      if (stopped) this.publish(await this.store.confirmLaunchTermination(sessionId))
      return stopped
    }, async () => {
      this.admissions.blockLaunch(sessionId)
      await this.store.readAfterWrites(sessionId)
      const fenced = await this.store.stopLaunchWork(sessionId)
      this.sdkDrainRequested.delete(sessionId)
      this.terminalDrainRequested.delete(sessionId)
      this.publish(fenced)
    })
  }

  private async settleCompletedSdkCancellation(
    sessionId: string,
  ): Promise<void> {
    const stored = this.store.get(sessionId)
    if (
      !stored ||
      this.externalSessionIds.has(sessionId) ||
      this.store.sdkRecovery(sessionId) ||
      stored.status === 'idle' ||
      stored.pendingPermission ||
      stored.pendingUserInput ||
      stored.queuedPrompts?.length ||
      this.drainingSessions.has(sessionId) ||
      this.dispatchingSessions.has(sessionId)
    ) {
      return
    }
    const tasks = await this.listBackgroundTasks(sessionId, { forRuntimeAction: true })
    if (
      !tasks.supported ||
      tasks.tasks.some(
        (task) => task.status === 'running' || task.status === 'queued',
      )
    ) {
      return
    }
    const events = this.liveForkEvents(sessionId, await this.sessionEventReader(sessionId))
    const latestLifecycle = events.findLast(isForegroundLifecycleEvent)
    if (
      !latestLifecycle ||
      !isForegroundCompletionEvent(latestLifecycle) ||
      statusFromEvents(events) !== 'idle' ||
      backgroundTasksFromEvents(events, { limit: Infinity }).some(
        (task) => task.status === 'running' || task.status === 'queued',
      )
    ) {
      return
    }
    const settled = await this.store.updateIf(sessionId, (session) => {
      if (
        session.status === 'idle' ||
        session.pendingPermission ||
        session.pendingUserInput ||
        session.queuedPrompts?.length ||
        this.activePrompts.has(sessionId) ||
        this.drainingSessions.has(sessionId) ||
        this.dispatchingSessions.has(sessionId)
      ) {
        return false
      }
      session.status = 'idle'
      session.activity = undefined
      return true
    })
    if (settled) this.publish(settled)
  }

  /** A tool call's complete detail, read on request from this session's event log. */
  async readActivityDetail(
    sessionId: string,
    toolCallId: string,
  ): Promise<ActivityDetail> {
    if (!this.store.has(sessionId)) {
      throw new Error('Session not found')
    }
    const detail = activityDetailFromEvents(
      await this.sessionEventReader(sessionId),
      toolCallId,
    )
    if (!detail) {
      throw activityNotInLog()
    }
    return detail
  }

  async listBackgroundTasks(
    sessionId: string,
    { forRuntimeAction = false }: { forRuntimeAction?: boolean } = {},
  ): Promise<BackgroundTaskSnapshot> {
    // Asked for every session as the app loads, so the session is read where
    // it is kept rather than copied with its whole transcript.
    if (!this.store.has(sessionId)) {
      throw new Error('Session not found')
    }
    if (this.externalSessionIds.has(sessionId)) {
      // Projected from an event log rather than owned over RPC, so there is no
      // channel to cancel through and loading one would attach an SDK owner to
      // a session the live CLI already owns.
      const events = await this.sessionEventReader(sessionId)
      return this.replaceBackgroundTasks(
        sessionId,
        this.eventProjection(sessionId, events).tasks(),
        true,
      )
    }
    if (!this.sessions.has(sessionId) && !this.loadingSessions.has(sessionId)) {
      // Nothing is attached, and an SDK session's tasks belong to the runtime
      // that is not there: no process, nothing it started still running.
      // Attaching to ask would start a process for every session as the app
      // loads, so this is answered rather than left unknown.
      return this.replaceBackgroundTasks(sessionId, [], true)
    }
    if (!forRuntimeAction && this.retainedAttachedRuntime(sessionId)) {
      // A retained session's runtime stays unused until it is explicitly
      // reopened, and the app lists every session's tasks, not just the open
      // one's. Answered with what that runtime last published, uncleared, or
      // as having none rather than refused. None is not cached, so a later
      // read still meets the runtime's refusal.
      return this.backgroundTaskTracker.has(sessionId)
        ? this.backgroundTaskTracker.get(sessionId)
        : backgroundTaskSnapshot([], true)
    }
    const owner = await this.ensureLoaded(sessionId)
    const sync = this.syncSdkBackgroundRoster(sessionId, owner, { replayRoster: true })
    return this.syncBackgroundTasks(sessionId, owner, sync)
  }

  /** An attached SDK runtime that its interrupted or archived session must be reopened to use. */
  private retainedAttachedRuntime(sessionId: string): boolean {
    return !this.externalSessionIds.has(sessionId) &&
      (this.sessions.has(sessionId) || this.loadingSessions.has(sessionId)) &&
      !this.closingSessions.has(sessionId) &&
      Boolean(this.store.inspect(sessionId, ({ closedAt, interruption, archivedAt }) =>
        !closedAt && Boolean(interruption || archivedAt)))
  }

  /**
   * One task whole, as the list last published it. Asked as a browser opens a
   * task and again each time it changes, so it answers from what is already
   * known, 404 for a task that list does not have, rather than asking the
   * runtime for every task again. Only a session with no list yet is listed,
   * and a retained one missing the task, whose list was answered without its
   * runtime.
   */
  async readBackgroundTask(
    sessionId: string,
    taskId: string,
  ): Promise<BackgroundTask> {
    if (!this.store.has(sessionId)) {
      throw new Error('Session not found')
    }
    const listed = this.backgroundTaskTracker.has(sessionId)
    const task = listed ? this.backgroundTaskTracker.task(sessionId, taskId) : undefined
    if (task) return task
    if (!listed || this.retainedAttachedRuntime(sessionId)) {
      return listedBackgroundTask(await this.listBackgroundTasks(sessionId, { forRuntimeAction: true }), taskId)
    }
    throw backgroundTaskNotFound()
  }

  async cancelBackgroundTask(
    sessionId: string,
    taskId: string,
  ): Promise<BackgroundTaskSnapshot> {
    const current = await this.listBackgroundTasks(sessionId, { forRuntimeAction: true })
    const task = current.tasks.find((candidate) => candidate.id === taskId)
    if (!task) {
      throw new Error('Background task not found')
    }
    if (!task.canCancel) {
      throw new Error('Background task cannot be cancelled')
    }
    // Checked again before loading: ensureLoaded would attach an SDK owner to a
    // session the live CLI owns.
    if (this.externalSessionIds.has(sessionId)) {
      throw new Error('Background task cannot be cancelled')
    }
    const session = await this.ensureLoaded(sessionId)
    const cancel = session.rpc.tasks?.cancel
    if (!cancel) {
      throw new Error('Background task cancellation is not supported')
    }
    const result = await cancel({ id: taskId })
    if (!result.cancelled) {
      throw new Error('Background task could not be cancelled')
    }
    return this.listBackgroundTasks(sessionId)
  }

  async deleteSession(sessionId: string): Promise<void> {
    // In the same queue as the rest. Deleting takes the runtime and the state
    // with it, so a restart running beside it could build a new owner for a
    // session whose files are already going.
    return this.serializeLifecycle(sessionId, () =>
      this.deleteSerialized(sessionId),
    )
  }

  async deleteRetainedSession(sessionId: string, closedAt: string): Promise<boolean> {
    return this.serializeLifecycle(sessionId, async () => {
      const currentClosure = this.store.inspect(sessionId, (session) => session.closedAt)
      if (!currentClosure || currentClosure !== closedAt) return this.store.wasSessionRemoved(sessionId)
      await this.deleteSerialized(sessionId)
      return true
    })
  }

  /**
   * Deletes a closed session for good once its retention has ended. Decided
   * in the lifecycle queue, so a reopen that got there first keeps it.
   */
  async deleteExpiredClosedSession(sessionId: string, closedBefore: number): Promise<boolean> {
    return this.serializeLifecycle(sessionId, async () => {
      const closedAt = this.store.get(sessionId)?.closedAt
      if (!closedAt || !(Date.parse(closedAt) <= closedBefore)) return false
      await this.deleteSerialized(sessionId)
      return true
    })
  }

  /**
   * Closes a session so it can be reopened. What runs for it stops as a
   * delete would stop it, but its record, transcript, and provider data stay.
   */
  async closeSession(sessionId: string): Promise<SessionDetail> {
    return this.publicSession(await this.serializeLifecycle(sessionId, () =>
      this.closeSerialized(sessionId),
    ))
  }

  private async closeSerialized(sessionId: string): Promise<SessionDetail> {
    const stored = this.store.get(sessionId)
    if (!stored) {
      throw new Error('Session not found')
    }
    if (stored.closedAt) return stored
    const terminalBacked = this.store.backend(sessionId) === 'terminal'

    this.deletingSessions.add(sessionId)
    this.closingSessions.add(sessionId)
    // Discovery that started before the runtime went holds an answer that
    // predates the close.
    this.discoveryGeneration += 1
    try {
      const stopped = await this.stopSessionRuntime(sessionId, terminalBacked)
      if (!terminalBacked) {
        // An attachment already on its way would land behind the close.
        await this.loadingSessions.get(sessionId)?.catch(() => undefined)
        const owner = this.sessions.get(sessionId)
        if (owner) {
          try {
            await owner.disconnect()
          } catch (error) {
            await Promise.all([stopped.interruptedSdkRun, stopped.interruptedSdkFollowUp?.settled])
            await this.reconcileRetainedSdkDeletion(
              sessionId,
              stopped.interruptedPrompt,
              stopped.interruptedSdkTurn,
              error,
              'close',
            )
            throw error
          }
          this.removeSdkOwner(sessionId, owner)
        }
      }
      stopped.interruptedSdkFollowUp?.cancel()
      this.sdkFollowUpTrackers.delete(sessionId)
      const closed = await this.store.closeSession(sessionId)
      this.forgetSessionRuntime(sessionId)
      this.externalSessionIds.delete(sessionId)
      this.pendingTerminalPromptDispatches.delete(sessionId)
      this.rediscoveredTerminalQueues.delete(sessionId)
      this.liveTerminalAdmissions.delete(sessionId)
      this.eventLogVersions.delete(sessionId)
      this.eventLogFingerprints.delete(sessionId)
      this.takenInWithoutCatalog.delete(sessionId)
      this.forgetEventLog(sessionId)
      this.emit('event', { type: 'session.removed', sessionId, closed: true })
      return closed
    } finally {
      this.deletingSessions.delete(sessionId)
      this.closingSessions.delete(sessionId)
      this.discoveryGeneration += 1
    }
  }

  /**
   * Stops what runs for a session that is leaving the open list: queued and
   * running turns, its terminal process, and the requests it is waiting on.
   * What becomes of its SDK owner and provider data is the caller's.
   */
  private async stopSessionRuntime(sessionId: string, terminalBacked: boolean) {
    const queuedSdkRun = this.queuedPromptRuns.get(sessionId)
    let interruptedPrompt = queuedSdkRun
      ? this.activePrompts.get(sessionId)
      : undefined
    let interruptedSdkTurn = queuedSdkRun
      ? this.sdkTurnsAwaited.get(sessionId)
      : undefined
    let interruptedSdkRun = queuedSdkRun
    this.queuedPromptStops.get(sessionId)?.()
    await this.admissions.wait(sessionId)
    await Promise.allSettled(this.sdkReplyWrites(sessionId))
    await this.queueOperations.get(sessionId)?.catch(() => undefined)
    await this.queuedPromptRuns.get(sessionId)?.catch(() => undefined)
    const active = this.sessions.get(sessionId)
    const currentPrompt = this.activePrompts.get(sessionId)
    if (currentPrompt) {
      interruptedPrompt = currentPrompt
      interruptedSdkTurn = this.sdkTurnsAwaited.get(sessionId)
      interruptedSdkRun = this.sdkPromptRuns.get(sessionId)
    }
    const interruptedSdkFollowUp =
      this.sdkFollowUpTrackers.get(sessionId)
    await this.activeSessionStopper(sessionId)
    if (active) {
      if (this.activePrompts.has(sessionId)) {
        interruptedSdkFollowUp?.settleWhenIdle()
        this.activePrompts.delete(sessionId)
        await active.abort()
      }
      if (terminalBacked) {
        await active.disconnect()
        this.removeSdkOwner(sessionId, active)
      }
    }
    for (const [requestId, permission] of this.permissions) {
      if (permission.sessionId === sessionId) {
        permission.resolve({ kind: 'user-not-available' })
        this.permissions.delete(requestId)
      }
    }
    for (const [requestId, input] of this.userInputs) {
      if (input.sessionId === sessionId) {
        input.resolve({ answer: '', wasFreeform: true })
        this.userInputs.delete(requestId)
      }
    }
    for (const [requestId, elicitation] of this.elicitations) {
      if (elicitation.sessionId === sessionId) {
        elicitation.resolve({ action: 'cancel' })
        this.elicitations.delete(requestId)
      }
    }
    return { interruptedPrompt, interruptedSdkTurn, interruptedSdkRun, interruptedSdkFollowUp }
  }

  /** Drops what this service kept in memory for a session's runtime. */
  private forgetSessionRuntime(sessionId: string): void {
    void this.planApprovals.cancel(sessionId)
    this.terminalController.forgetPlanApproval?.(sessionId)
    this.pendingSdkQueueAdmissions.delete(sessionId)
    this.forgetSdkReplies(sessionId)
    this.hydratedSessions.delete(sessionId)
    this.loadingSessions.delete(sessionId)
    this.hydratingSessions.delete(sessionId)
    this.activePrompts.delete(sessionId)
    this.drainingSessions.delete(sessionId)
    this.queueOperations.delete(sessionId)
    this.pendingTerminalQueueSettlements.delete(sessionId)
    this.clearTerminalQueueRetry(sessionId)
    this.forgetTerminalQueueWait(sessionId)
    this.startupTerminalQueues.delete(sessionId)
    this.queuesAtRest.delete(sessionId)
    this.workspaceVersions.delete(sessionId)
    this.transcriptTakeInCosts.delete(sessionId)
    this.terminalHandoffRechecks.delete(sessionId)
    this.terminalDropsSeen.delete(sessionId)
    this.terminalSteers.delete(sessionId)
    this.terminalHandoffQuiet.delete(sessionId)
    this.backgroundTaskSyncs.delete(sessionId)
    this.backgroundTaskTracker.remove(sessionId)
    this.liveActivityEvents.delete(sessionId)
    this.terminalUserInputChecks.delete(sessionId)
    this.terminalUpdateChecks.delete(sessionId)
    this.answeredTerminalPermissions.delete(sessionId)
    this.answeredTerminalInputs.delete(sessionId)
  }

  private async deleteSerialized(sessionId: string): Promise<void> {
    const stored = this.store.get(sessionId)
    if (!stored) {
      throw new Error('Session not found')
    }
    const terminalBacked = this.store.backend(sessionId) === 'terminal'

    this.deletingSessions.add(sessionId)
    this.deletedSessionIds.add(sessionId)
    this.forgetEventLog(sessionId)
    let completed = false
    try {
      const {
        interruptedPrompt,
        interruptedSdkTurn,
        interruptedSdkRun,
        interruptedSdkFollowUp,
      } = await this.stopSessionRuntime(sessionId, terminalBacked)

      if (terminalBacked) {
        await removeCopilotSessionFiles(sessionId)
      } else {
        try {
          await this.deleteSdkProviderIdentity(sessionId)
        } catch (error) {
          await Promise.all([
            interruptedSdkRun,
            interruptedSdkFollowUp?.settled,
          ])
          await this.reconcileRetainedSdkDeletion(
            sessionId,
            interruptedPrompt,
            interruptedSdkTurn,
            error,
          )
          throw error
        }
      }
      // A successful destructive delete does not need a provider event to
      // retire the follow-up because no retry can reuse this SDK identity.
      interruptedSdkFollowUp?.cancel()
      this.sdkFollowUpTrackers.delete(sessionId)
      await this.store.remove(sessionId)
      this.forgetSessionRuntime(sessionId)
      completed = true
      this.emit('event', { type: 'session.removed', sessionId })
    } finally {
      this.deletingSessions.delete(sessionId)
      if (!completed) {
        this.deletedSessionIds.delete(sessionId)
      }
    }
  }

  private async reconcileRetainedSdkDeletion(
    sessionId: string,
    interruptedPrompt: ActivePrompt | undefined,
    interruptedSdkTurn: string | undefined,
    error: unknown,
    lifecycle: 'deletion' | 'close' = 'deletion',
  ): Promise<void> {
    const retained = this.store.get(sessionId)
    if (
      !retained ||
      (!interruptedPrompt &&
        retained.status !== 'running' &&
        retained.status !== 'waiting' &&
        !retained.pendingPermission &&
        !retained.pendingUserInput)
    ) {
      return
    }
    if (
      interruptedSdkTurn &&
      this.sdkTurnsAwaited.get(sessionId) === interruptedSdkTurn
    ) {
      this.retiredSdkPromptRuns.add(interruptedSdkTurn)
      this.sdkTurnsAwaited.delete(sessionId)
    }
    const message = error instanceof Error ? error.message : String(error)
    const explanation =
      `Unable to complete the response: Session ${lifecycle} failed before provider cleanup completed: ${message}`
    const queueAdmission = interruptedPrompt
      ? this.pendingSdkQueueAdmissions.get(sessionId)
      : undefined
    if (
      interruptedPrompt &&
      queueAdmission?.assistantId === interruptedPrompt.assistantMessageId
    ) {
      await this.store.failSdkQueueAdmission(
        sessionId,
        interruptedPrompt.assistantMessageId,
        explanation,
        () => false,
      )
    }
    const updated = await this.store.updateIf(sessionId, (session) => {
      const assistant = interruptedPrompt
        ? session.messages.find(
            (entry) => entry.id === interruptedPrompt.assistantMessageId,
          )
        : undefined
      if (assistant?.role === 'assistant') {
        assistant.streaming = false
        if (!assistant.content) assistant.content = explanation
      }
      for (const entry of session.messages) {
        if (
          entry.role === 'activity' &&
          entry.activityStatus === 'running'
        ) {
          entry.activityStatus = 'failed'
          entry.activityResult = `Error: ${message}`
        }
      }
      session.pendingPermission = undefined
      session.pendingUserInput = undefined
      session.status = 'error'
      session.activity = undefined
      return true
    })
    if (updated) this.publish(updated)
    this.pendingSdkQueueAdmissions.delete(sessionId)
    this.sdkFollowUpTrackers.get(sessionId)?.cancel()
    this.sdkFollowUpTrackers.delete(sessionId)
  }

  private sdkReplyWrites(sessionId?: string): Promise<SessionDetail>[] {
    return [...this.acceptedSdkReplies.values()].flatMap((reply) =>
      reply.completion && (!sessionId || reply.sessionId === sessionId)
        ? [reply.completion]
        : [],
    )
  }

  private forgetSdkReplies(sessionId: string): void {
    for (const [requestId, reply] of this.acceptedSdkReplies) {
      if (reply.sessionId === sessionId) {
        this.acceptedSdkReplies.delete(requestId)
      }
    }
    for (const key of this.terminalFormUncertainty.keys()) {
      if (JSON.parse(key)[0] === sessionId) this.terminalFormUncertainty.delete(key)
    }
    for (const key of this.terminalFormContinuations.keys()) {
      if (JSON.parse(key)[0] === sessionId) this.terminalFormContinuations.delete(key)
    }
  }

  private sdkInputChoice(
    input: UserInputReplyInput,
    kind: 'input' | 'elicitation',
  ): SdkReplyChoice {
    const action = input.action || 'accept'
    return kind === 'elicitation'
      ? {
          kind,
          response: action === 'accept'
            ? { action, content: input.values }
            : { action },
        }
      : {
          kind,
          action,
          response: { answer: input.answer.trim(), wasFreeform: input.wasFreeform },
        }
  }

  private settleSdkReply(
    sessionId: string,
    requestId: string,
    choice: SdkReplyChoice,
  ): Promise<SessionDetail> {
    const accepted = this.acceptedSdkReplies.get(requestId)!
    if (accepted.sessionId !== sessionId || !isDeepStrictEqual(accepted.choice, choice)) {
      throw Object.assign(new Error(
        'A different reply was already accepted. Retry the original reply to finish saving it.',
      ), { statusCode: 409 })
    }
    if (accepted.completion) return accepted.completion
    let settled = false
    const completion = this.store.clearPendingRequest(
      sessionId,
      choice.kind === 'permission' ? 'pendingPermission' : 'pendingUserInput',
      requestId,
      (stored) => {
        // Completion can be admitted while this confirmation is waiting to write.
        if (stored.status === 'idle' || stored.status === 'error') {
          return { status: stored.status, activity: stored.activity }
        }
        if (accepted.terminal) {
          return choice.kind === 'elicitation' && choice.response.action !== 'accept'
            ? { status: 'idle' }
            : { status: 'running', activity: 'Continuing' }
        }
        const current = this.activePrompts.get(sessionId)
        if (!current) return { status: 'idle' }
        return {
          status: 'running',
          activity: current.assistantMessageId === accepted.promptId && stored.status === 'waiting'
            ? 'Continuing'
            : stored.activity,
        }
      },
    ).then((updated) => {
      settled = true
      if (this.acceptedSdkReplies.get(requestId) === accepted) {
        this.acceptedSdkReplies.delete(requestId)
      }
      if (!this.stopped && !this.deletingSessions.has(sessionId) && this.store.get(sessionId)) {
        this.publish(updated)
      }
      return updated
    }, (error: unknown) => {
      throw Object.assign(new Error(
        `The reply was accepted, but its confirmation could not be saved: ${
          error instanceof Error ? error.message : String(error)
        }. Retry the same reply; it will not be sent to the agent again.`,
        { cause: error },
      ), { statusCode: 503 })
    }).finally(() => {
      accepted.completion = undefined
      if (settled && !accepted.terminal) this.wakeSdkQueue(sessionId)
    })
    accepted.completion = completion
    return completion
  }

  private acceptSdkReply(
    sessionId: string,
    requestId: string,
    choice: SdkReplyChoice,
    resolve: () => void,
  ): Promise<SessionDetail> {
    const accepted: AcceptedSdkReply = {
      sessionId,
      choice: structuredClone(choice),
      promptId: this.activePrompts.get(sessionId)?.assistantMessageId,
    }
    this.acceptedSdkReplies.set(requestId, accepted)
    const persisted = choice.kind === 'permission'
      ? { requestId, kind: choice.kind, optionId: choice.optionId } as const
      : choice.kind === 'input'
        ? {
            requestId,
            kind: 'user-input' as const,
            input: {
              answer: choice.response.answer,
              wasFreeform: choice.response.wasFreeform,
              action: choice.action,
            },
          }
        : {
            requestId,
            kind: choice.kind,
            input: {
              answer: '',
              wasFreeform: false,
              action: choice.response.action,
              values: choice.response.action === 'accept'
                ? choice.response.content
                : undefined,
            },
          }
    let delivered = false
    const completion = this.store.acceptLiveSdkReply(
      sessionId,
      persisted,
      choice.kind === 'permission' ? 'pendingPermission' : 'pendingUserInput',
      (currentRequestId) => choice.kind === 'permission'
        ? this.permissions.has(currentRequestId)
        : this.userInputs.has(currentRequestId) || this.elicitations.has(currentRequestId),
    ).then(() => {
      if (
        this.stopped || this.deletingSessions.has(sessionId) ||
        this.acceptedSdkReplies.get(requestId) !== accepted ||
        !this.store.get(sessionId) ||
        (choice.kind === 'permission'
          ? !this.permissions.has(requestId)
          : choice.kind === 'input'
            ? !this.userInputs.has(requestId)
            : !this.elicitations.has(requestId))
      ) {
        throw new Error('Session is no longer available')
      }
      if (choice.kind === 'permission') this.permissions.delete(requestId)
      else if (choice.kind === 'input') this.userInputs.delete(requestId)
      else this.elicitations.delete(requestId)
      resolve()
      delivered = true
      accepted.completion = undefined
      return this.settleSdkReply(sessionId, requestId, choice)
    }).catch((error: unknown) => {
      if (!delivered && this.acceptedSdkReplies.get(requestId) === accepted) {
        this.acceptedSdkReplies.delete(requestId)
      }
      throw error
    })
    accepted.completion = completion
    return completion
  }

  /** A card's Stop asked to hold is a Stop that holds the queue; any other card keeps main's reply (#1170). */
  async replyPermission(
    sessionId: string,
    requestId: string,
    optionId: string,
    { hold = false }: CancelOptions = {},
  ): Promise<SessionDetail> {
    const reply = () => this.replyPermissionInternal(sessionId, requestId, optionId)
    if (hold && optionId === 'terminal:stop' && this.terminalEventCard(sessionId)?.requestId === requestId) {
      let updated!: SessionDetail
      await this.runStop(sessionId, true, async () => { updated = await reply(); return true })
      return this.publicSession(this.store.get(sessionId) ?? updated)
    }
    const folderTrust = this.store.inspect(sessionId, ({ pendingPermission }) =>
      pendingPermission?.requestId === requestId && isTerminalFolderTrustPermission(pendingPermission),
    )
    return this.publicSession(await (folderTrust ? this.serializeTerminalAdmission(sessionId, reply) : reply()))
  }

  private async replyPermissionInternal(
    sessionId: string,
    requestId: string,
    optionId: string,
    terminalStop = false,
  ): Promise<SessionDetail> {
    const stored = this.store.get(sessionId)
    if (this.stopped || this.deletingSessions.has(sessionId) || !stored) {
      throw new Error('Session is no longer available')
    }
    const request = stored.pendingPermission
    // The launch fence blocks new input, but its own cancellation must still
    // be able to dismiss this exact terminal request without resuming it.
    const eventBacked = request !== undefined && isEventBackedTerminalPermission(request)
    const cancellingApproval = terminalStop && request?.requestId === requestId && eventBacked && optionId === 'terminal:stop'
    if (stored.launchStopping && !cancellingApproval) throw queueConflict('The launch is stopping; no input can resume it.')
    if (this.acceptedSdkReplies.has(requestId)) {
      return this.settleSdkReply(sessionId, requestId, { kind: 'permission', optionId })
    }
    if (!request || request.requestId !== requestId) {
      throw queueConflict('Permission request is no longer pending')
    }
    if (request.stale) {
      throw Object.assign(
        new Error('This SDK permission request expired when the service restarted. Recover the conversation to continue; the old callback cannot be resumed.'),
        { statusCode: 409 },
      )
    }
    if (request.answerInTerminal) throw queueConflict('This permission must be answered in the Copilot terminal.')
    if (!request.options.some((option) => option.optionId === optionId)) {
      throw new Error('The selected permission option is not available')
    }
    const restartRecovery = this.store.sdkRecovery(sessionId)
    if (
      restartRecovery?.state === 'waiting-permission' &&
      restartRecovery.providerRequestId
    ) {
      return this.replyRecoveredSdkPermission(
        sessionId,
        requestId,
        optionId,
        restartRecovery.generation,
        restartRecovery.providerRequestId,
      )
    }
    const sdkPending = this.permissions.get(requestId)
    let terminalReplied = false
    if (sdkPending) {
      if (sdkPending.sessionId !== sessionId) {
        throw new Error('Permission request belongs to another session')
      }
      const result: PermissionRequestResult =
        optionId === 'allow-once'
          ? { kind: 'approve-once' }
          : { kind: 'reject', feedback: 'Rejected from Agentic Remote' }
      return this.acceptSdkReply(
        sessionId, requestId, { kind: 'permission', optionId },
        () => sdkPending.resolve(result),
      )
    } else {
      if (
        !requestId.startsWith('terminal-permission:') ||
        !this.terminalController.replyPermission
      ) {
        throw new Error('Terminal permission reply is not available')
      }
      const reserve = (): TerminalPermissionReplyState => {
        if (eventBacked && this.answeredTerminalPermissions.get(sessionId)?.requestId === requestId) {
          throw queueConflict('A terminal permission response is already awaiting confirmation.')
        }
        const answer: TerminalPermissionReplyState = {
          requestId,
          expiresAt: Date.now() + 5_000,
          repliedAt: new Date().toISOString(),
          ...(eventBacked ? {
            ...(optionId === 'terminal:stop' ? { eventBackedStop: true as const } : {}),
            projectedPermissions: { requestIds: this.eventProjections.get(sessionId)?.terminalPermissionRequestIds() ?? [] },
          } : {}),
        }
        this.answeredTerminalPermissions.set(sessionId, answer)
        return answer
      }
      const answer = eventBacked
        ? await this.store.inspectAfterWrites(sessionId, (latest) => {
            if (this.stopped || this.deletingSessions.has(sessionId)) throw new Error('Session is no longer available')
            const current = latest.pendingPermission
            if (current?.requestId !== requestId || !isEventBackedTerminalPermission(current) || current.stale) {
              throw queueConflict('Permission request is no longer pending')
            }
            if (latest.launchStopping && !cancellingApproval) throw queueConflict('The launch is stopping; no input can resume it.')
            if (current.answerInTerminal) throw queueConflict('This permission must be answered in the Copilot terminal.')
            if (!current.options.some((option) => option.optionId === optionId)) {
              throw new Error('The selected permission option is not available')
            }
            // The poll's staged write is now visible. Register before its
            // next mutation can decide whether to replace or clear the card.
            return reserve()
          })
        : reserve()
      const { repliedAt } = answer
      let replied: Awaited<ReturnType<NonNullable<TerminalSessionController['replyPermission']>>> = false
      try {
        replied = await this.terminalController.replyPermission(
          sessionId,
          request,
          optionId,
          ...(eventBacked ? [() => this.terminalApprovalRequests(sessionId)] as const : []),
        )
      } catch (error) {
        if (eventBacked && error instanceof TerminalApprovalDeliveryUncertain) {
          replied = { providerRequestId: error.providerRequestId }
        } else {
          this.answeredTerminalPermissions.delete(sessionId)
          throw error
        }
      }
      if (!replied) {
        this.answeredTerminalPermissions.delete(sessionId)
        throw new Error('External terminal is no longer available')
      }
      if (eventBacked) {
        if (typeof replied !== 'object') {
          this.answeredTerminalPermissions.delete(sessionId)
          throw queueConflict('Copilot did not identify the terminal permission response.')
        }
        let outcome
        let updated: SessionDetail
        try {
          outcome = await this.waitForTerminalPermissionCompletion(sessionId, replied.providerRequestId, repliedAt)
          updated = await this.settleTerminalApproval(sessionId, answer, replied.providerRequestId)
        } catch (error) {
          // tmux may already have queued the key. Retry settlement, never
          // input, if either acknowledgment or storing the receipt failed.
          answer.reconcilingProviderRequestId = replied.providerRequestId
          throw error
        }
        if (outcome === 'turn-ended') {
          // The turn is over, so a Stop did its job; an Allow may not have.
          if (terminalStop || optionId === 'terminal:stop') return updated
          throw queueConflict('Copilot ended the turn without confirming the permission response.')
        }
        const expected = optionId === 'terminal:allow'
          ? outcome === 'approved'
          : outcome === 'cancelled' || outcome === 'denied-interactively-by-user'
        if (!expected) throw queueConflict('Copilot completed the request with a different permission outcome.')
        return updated
      }
      terminalReplied = true
      this.liveTranscriptWatermarks.set(sessionId, repliedAt)
      await this.store.claimTerminalRecovery(sessionId)
    }

    const folderTrust = terminalReplied && isTerminalFolderTrustPermission(request)
      ? optionId === 'terminal:stop' ? 'deny' : 'allow'
      : undefined
    const continuation = folderTrust === 'allow'
      ? { status: 'idle' as const }
      : terminalReplied ? await this.terminalContinuationState(
          sessionId,
          this.answeredTerminalPermissions.get(sessionId)?.repliedAt,
        )
      : { status: 'running' as const, activity: 'Continuing' }
    const updated = await this.store.clearPendingRequest(
      sessionId, 'pendingPermission', requestId, continuation, folderTrust,
    )
    this.publish(updated)
    if (folderTrust === 'allow' && updated.queuedPrompts?.length) {
      this.clearTerminalQueueRetry(sessionId)
      this.wakeTerminalQueue(sessionId)
    }
    return this.publicSession(updated)
  }

  private async waitForTerminalPermissionCompletion(sessionId: string, providerRequestId: string, sentSince: string) {
    const deadline = Date.now() + TERMINAL_PERMISSION_ACK_MS
    const initiatedAt = Date.parse(sentSince)
    do {
      if (this.stopped || this.deletingSessions.has(sessionId) || !this.store.has(sessionId)) {
        throw new Error('Session is no longer available')
      }
      const completed = await this.terminalPermissionCompletion(sessionId, providerRequestId)
      if (completed === 'turn-ended') return completed
      if (completed) {
        if (Date.parse(completed.timestamp) >= initiatedAt) return completed.data.result.kind
        throw queueConflict('Copilot had already completed this terminal permission request.')
      }
      const remaining = deadline - Date.now()
      if (remaining <= 0) break
      await new Promise((resolve) => setTimeout(resolve, Math.min(75, remaining)))
    } while (Date.now() < deadline)
    throw queueConflict('Copilot has not confirmed the permission response. Check the Copilot terminal.')
  }

  private async terminalPermissionCompletion(sessionId: string, providerRequestId: string) {
    const events = this.liveForkEvents(sessionId, await this.sessionEventReader(sessionId))
    let turnEnded = false
    for (let index = events.length - 1; index >= 0; index -= 1) {
      const event = events[index]
      if (event.type === 'session.start' || event.type === 'session.resume') return 'turn-ended' as const
      if (event.type === 'permission.completed' && event.data.requestId === providerRequestId) return event
      if (event.type === 'permission.requested' && event.data.requestId === providerRequestId) {
        return turnEnded ? 'turn-ended' as const : undefined
      }
      if (isForegroundCompletionEvent(event)) turnEnded = true
    }
    return undefined
  }

  private async terminalApprovalContinuationState(sessionId: string, providerRequestId: string) {
    const reply = this.answeredTerminalPermissions.get(sessionId)
    const projected = reply?.projectedPermissions
    let read: { count: number; events: readonly SessionEvent[] } | undefined
    const resume = (status: SessionStatus): { status: SessionStatus; activity?: string } =>
      status === 'waiting' || status === 'running' ? { status: 'running', activity: 'Continuing' } : { status }
    let continuation = resume('running')
    try {
      const log = await this.sessionEventReader(sessionId)
      const events = this.liveForkEvents(sessionId, log)
      // Earlier turns may still own background agents. Derive status from
      // the same full journal scope as the transcript projection.
      continuation = hasOtherPendingTerminalPermission(events, providerRequestId)
        ? { status: 'waiting' }
        : resume(events.some(isForegroundLifecycleEvent) ? statusFromEvents(events) : 'running')
      read = { count: log.length, events: log }
    } catch (error) {
      console.warn('Unable to derive terminal permission continuation state:', error)
    }
    return (): typeof continuation => {
      const latest = reply?.projectedPermissions
      if (!latest) return continuation
      const log = latest.log
      // Publication order can differ from journal order. The projection
      // cannot override a read that contains its entire observed prefix.
      if (read && (latest === projected || (log && log.count <= read.count &&
          (log.count === 0 ||
            (read.events[0]?.id === log.firstId && read.events[log.count - 1]?.id === log.lastId))))) {
        return continuation
      }
      if (latest.requestIds.some((requestId) => requestId !== providerRequestId)) return { status: 'waiting' }
      return latest.status ? resume(latest.status) : continuation
    }
  }

  private async settleTerminalApproval(sessionId: string, reply: TerminalPermissionReplyState, providerRequestId: string) {
    this.liveTranscriptWatermarks.set(sessionId, reply.repliedAt)
    await this.store.claimTerminalRecovery(sessionId)
    const continuation = await this.terminalApprovalContinuationState(sessionId, providerRequestId)
    const updated = await this.store.clearPendingRequest(sessionId, 'pendingPermission', reply.requestId, continuation)
    this.publish(updated)
    return updated
  }

  async replyUserInput(
    sessionId: string,
    requestId: string,
    input: UserInputReplyInput,
  ): Promise<SessionDetail> {
    if (requestId.startsWith(SDK_PLAN_REQUEST_PREFIX)) {
      return this.publicSession(await this.planApprovals.reply(sessionId, requestId, input))
    }
    if (requestId.startsWith(TERMINAL_PLAN_REQUEST_PREFIX)) {
      return this.publicSession(await this.replyTerminalPlan(sessionId, requestId, input))
    }
    if (!requestId.startsWith('persisted-user-input:')) {
      return this.publicSession(await this.replyUserInputInternal(sessionId, requestId, input))
    }
    const key = JSON.stringify([sessionId, requestId])
    const pending = this.terminalInputReplies.get(key)
    if (pending) {
      if (!isDeepStrictEqual(pending.input, input)) {
        throw Object.assign(new Error('Another reply to this terminal question is still being processed'), { statusCode: 409 })
      }
      return this.publicSession(await pending.completion)
    }
    const completion = this.replyUserInputInternal(sessionId, requestId, input)
      .finally(() => this.terminalInputReplies.delete(key))
    this.terminalInputReplies.set(key, { input: structuredClone(input), completion })
    return this.publicSession(await completion)
  }

  private async replyTerminalPlan(sessionId: string, requestId: string, input: UserInputReplyInput): Promise<SessionDetail> {
    const refused = () => queueConflict('Review this plan in the Copilot terminal. The browser could not verify its live choices.')
    const current = () => this.store.inspect(sessionId, (session) => {
      const card = session.pendingUserInput
      return card?.requestId === requestId && !card.stale && (!session.launchStopping || input.action === 'cancel') &&
        !session.pendingPermission && !session.closedAt && session.isOpen !== false ? card.planApproval : undefined
    })
    const plan = current()
    if (!plan || plan.backend !== 'terminal' || plan.terminalState || this.stopped ||
        this.deletingSessions.has(sessionId) || !this.terminalController.replyPlanApproval) throw refused()
    const { planAction } = input
    const action = input.action === 'cancel' && !planAction ? 'cancel'
      : input.action === 'accept' && planAction && planAction !== 'approve_plan' && plan.actions.includes(planAction)
        ? planAction : undefined
    if (!action || input.answer || input.wasFreeform || input.values || input.answers) throw refused()
    const ownsSession = this.store.captureOwnership(sessionId)
    const isCurrent = () => ownsSession() && !this.stopped && !this.deletingSessions.has(sessionId) && Boolean(current())
    const disposition = await this.terminalController.replyPlanApproval(
      sessionId, requestId, action, () => this.observeTerminalPlan(sessionId), isCurrent,
      (nativeId) => this.store.reserveTerminalPlanDelivery(
        sessionId, requestId, nativeId, action === 'cancel' ? 'cancel' : 'accept', isCurrent,
      ),
      async (nativeId, outcome) => {
        try {
          await this.store.settleTerminalPlanDelivery(sessionId, nativeId, outcome)
        } catch (error) {
          this.publishError(sessionId, error)
          throw error
        }
      },
    )
    const updated = await this.store.updateIf(sessionId, (session) => {
      const card = session.pendingUserInput
      if (card?.requestId !== requestId || !card.planApproval) return false
      card.planApproval = { ...card.planApproval, actions: [], terminalState: disposition }
      return true
    })
    if (updated) this.publish(updated)
    const latest = updated || this.store.get(sessionId)
    if (!latest) throw queueConflict('The plan session is no longer available.')
    return latest
  }

  private async handleTerminalFormReplyError(
    sessionId: string, requestId: string, input: UserInputReplyInput, error: unknown,
  ): Promise<boolean> {
    if (!(error instanceof TerminalFormReplyError)) return false
    this.publishError(sessionId, error)
    if (error.outcome === 'submitted') return true
    if (this.answeredPersistedInputs.get(sessionId)?.requestId === requestId) {
      this.answeredPersistedInputs.delete(sessionId)
    }
    if (error.outcome === 'uncertain') {
      this.terminalFormUncertainty.set(JSON.stringify([sessionId, requestId]), {
        error, choice: structuredClone(this.sdkInputChoice(input, 'elicitation')),
      })
      if (await this.isToolCallComplete(sessionId, requestId.slice('persisted-user-input:'.length))) return true
    }
    throw error
  }

  private acceptTerminalFormReply(
    sessionId: string, requestId: string, input: UserInputReplyInput,
  ): Promise<SessionDetail> {
    this.terminalFormUncertainty.delete(JSON.stringify([sessionId, requestId]))
    this.answeredPersistedInputs.set(sessionId, { requestId, expiresAt: Date.now() + 60_000 })
    const choice = this.sdkInputChoice(input, 'elicitation')
    this.acceptedSdkReplies.set(requestId, {
      sessionId, choice: structuredClone(choice), terminal: true,
    })
    return this.settleSdkReply(sessionId, requestId, choice)
  }

  /**
   * Types an answer whose question card is already cleared, so the card can no
   * longer hold it (#1083). A definite refusal that no receipt marks accepted
   * queues it first, behind a failed queue head. Send and queue share one
   * admission, and the queue wakes only once the answer is in it. A send that
   * may have been typed is reported as it is, so the answer is never both sent
   * and queued. If the queue refuses it too, the send's refusal is reported as
   * definite, so the answer can be retried.
   */
  private async sendClearedAnswer(sessionId: string, content: string): Promise<SessionDetail> {
    let queued: SessionDetail | undefined
    try {
      return await this.admissions.run(sessionId, async () => {
        try {
          return this.publicSession(await this.sendAdmittedMessage(sessionId, content, false))
        } catch (error) {
          if (deliveryUncertaintyFromError(error) !== false || submissionReceiptFromError(error)?.accepted) throw error
          const boundary: DeliveryBoundary = { accepted: false }
          try {
            queued = await this.enqueuePrompt(sessionId, content.trim(), false, undefined, boundary, false, true)
          } catch {
            if (!boundary.accepted) throw Object.assign(error as Error, { uncertainDelivery: false })
            // Queued, but publishing it failed: a retry must not queue it again.
            queued = await this.store.readAfterWrites(sessionId)
          }
          return this.publicSession(queued)
        }
      })
    } finally {
      if (queued) this.resumeQueueAfterMutation(sessionId, queued)
      this.wakeDeferredQueue(sessionId)
    }
  }

  private async continueTerminalFormReply(
    sessionId: string, requestId: string, input: UserInputReplyInput,
  ): Promise<SessionDetail> {
    const key = JSON.stringify([sessionId, requestId])
    const receipt = this.terminalFormContinuations.get(key)!
    if (!isDeepStrictEqual(receipt.input, input)) {
      throw Object.assign(new Error(
        'The original terminal answer is still pending. Retry that exact reply only; its values cannot be replaced.',
      ), { statusCode: 409, uncertainDelivery: true })
    }
    if (receipt.sendError) {
      if (receipt.stale) await this.clearAnsweredTerminalForm(sessionId, requestId).catch(() => undefined)
      throw receipt.sendError
    }
    if (receipt.delivered) return this.settleDeliveredTerminalFormAnswer(sessionId, requestId)
    if (!receipt.dismissed) {
      if (!(await this.isToolCallComplete(sessionId, requestId.slice('persisted-user-input:'.length)))) {
        throw receipt.dismissalError
      }
      receipt.dismissed = true
    }
    // The app's dismissal is confirmed, however late; record it before the
    // writes and send that follow can fail.
    await this.store.claimTerminalRecovery(sessionId)
    const current = await this.store.readAfterWrites(sessionId)
    if (current.pendingPermission || (current.pendingUserInput &&
        !isDeepStrictEqual(current.pendingUserInput, receipt.request))) {
      receipt.sendError = new TerminalFormReplyError(
        'The terminal question changed before its retained answer could be continued. Nothing was resent; check the conversation.',
        'uncertain',
      )
      throw receipt.sendError
    }
    // Escape only freed the keyboard; it did not deliver these values. Keep
    // the original continuation through a refused card write or send receipt.
    const cleared = await this.store.clearPendingRequest(
      sessionId, 'pendingUserInput', requestId, { status: 'idle' },
    )
    if (cleared.pendingUserInput || cleared.pendingPermission) {
      receipt.sendError = new TerminalFormReplyError(
        'A new terminal question arrived while saving the retained answer. Nothing was resent; check the conversation.',
        'uncertain',
      )
      throw receipt.sendError
    }
    this.publish(cleared)
    let sent: SessionDetail
    try {
      sent = await this.sendClearedAnswer(sessionId, receipt.content)
    } catch (error) {
      if (error instanceof SubmissionError && error.submission?.accepted) {
        receipt.sendError = error
        throw error
      }
      if (deliveryUncertaintyFromError(error) === false) throw error
      receipt.sendError = new TerminalFormReplyError(
        'The retained terminal answer may have been delivered, but its receipt was not confirmed. Do not resend it.',
        'uncertain', { cause: error },
      )
      this.publishError(sessionId, receipt.sendError)
      throw receipt.sendError
    }
    this.terminalFormContinuations.delete(key)
    return sent
  }

  /**
   * Read-only, so a probe that outlives its budget is abandoned and read as
   * not ready. Delivery rechecks readiness under the terminal's send lock.
   */
  private async terminalHasEmptyReadyComposer(sessionId: string, deadline: number): Promise<boolean> {
    const { capture, inputReady } = this.terminalController
    if (!capture || !inputReady) return false
    const budget = Math.min(deadline - Date.now(), STALE_FORM_PROBE_MS)
    if (!(budget > 0)) return false
    let timer: NodeJS.Timeout | undefined
    const expired = new Promise<false>((resolve) => { timer = setTimeout(() => resolve(false), budget) })
    const probe = (async () => {
      const pane = await capture.call(this.terminalController, sessionId)
      if (!pane || composerHoldsText(pane)) return false
      return (await inputReady.call(this.terminalController, sessionId)) === true
    })().catch(() => false)
    try {
      return await Promise.race([probe, expired])
    } finally {
      clearTimeout(timer)
    }
  }

  private async sendTerminalFormAnswer(
    sessionId: string,
    content: string,
    answerDelivery: TerminalAnswerDelivery,
  ): Promise<SessionDetail> {
    try {
      return await this.admissions.run(sessionId, () => this.sendAdmittedMessage(
        sessionId, content, false, undefined, false, answerDelivery,
      ))
    } finally {
      this.wakeDeferredQueue(sessionId)
    }
  }

  private async clearAnsweredTerminalForm(sessionId: string, requestId: string): Promise<SessionDetail> {
    // A card left behind by a delivered answer: keep the turn's status, or
    // release a session that was only waiting on this question.
    const cleared = await this.store.clearPendingRequest(
      sessionId, 'pendingUserInput', requestId,
      (session) => session.status === 'waiting'
        ? { status: 'idle' }
        : { status: session.status, activity: session.activity },
    )
    this.publish(cleared)
    return cleared
  }

  private async settleDeliveredTerminalFormAnswer(
    sessionId: string, requestId: string,
  ): Promise<SessionDetail> {
    let cleared: SessionDetail
    try {
      cleared = await this.clearAnsweredTerminalForm(sessionId, requestId)
    } catch (error) {
      throw Object.assign(new Error(
        'The answer was delivered, but its question could not be cleared. Retry to clear it; the answer will not be sent again.',
      ), { statusCode: 500, uncertainDelivery: true, cause: error })
    }
    this.terminalFormContinuations.delete(JSON.stringify([sessionId, requestId]))
    // The card held the queue back; let a deferred drain run after the answer.
    this.wakeDeferredQueue(sessionId)
    return cleared
  }

  /**
   * The card outlived its terminal form: tmux shows an empty composer that is
   * ready for input, and nothing was dismissed or submitted. The card stays
   * until the terminal accepts the answer, so a refusal leaves the question
   * open, and the queue cannot dispatch ahead of the answer meanwhile.
   */
  private async continueStaleTerminalFormReply(
    sessionId: string, requestId: string, input: UserInputReplyInput, receipt: TerminalFormContinuation,
  ): Promise<SessionDetail> {
    const key = JSON.stringify([sessionId, requestId])
    const forget = () => {
      this.terminalFormContinuations.delete(key)
      if (this.answeredPersistedInputs.get(sessionId)?.requestId === requestId) {
        this.answeredPersistedInputs.delete(sessionId)
      }
    }
    let complete: boolean
    try {
      // Rechecked immediately before delivery: completion recorded after the
      // parser miss means the agent already has its answer.
      complete = await this.isToolCallComplete(sessionId, requestId.slice('persisted-user-input:'.length))
    } catch (error) {
      forget()
      throw error
    }
    if (complete) {
      this.terminalFormContinuations.delete(key)
      return this.acceptTerminalFormReply(sessionId, requestId, input)
    }
    const current = this.store.get(sessionId)
    if (current?.pendingPermission || current?.pendingUserInput?.requestId !== requestId) {
      forget()
      throw Object.assign(new Error(
        'The terminal question changed before its answer could be sent. Nothing was sent; check the conversation.',
      ), { statusCode: 409, uncertainDelivery: false })
    }
    receipt.stale = true
    try {
      await this.sendTerminalFormAnswer(sessionId, receipt.content, {
        onAccepted: () => { receipt.delivered = true },
      })
    } catch (error) {
      // Only a paste whose outcome is unknown says otherwise; admission,
      // readiness, and lock refusals all happen before anything is typed.
      if (!receipt.delivered && !isUncertainDelivery(error)) {
        forget()
        if (terminalRefused(error) && !terminalRefusedText(error)) throw terminalAnswerRefused(error)
        if (error && typeof error === 'object' && deliveryUncertaintyFromError(error) === undefined) {
          Reflect.set(error, 'uncertainDelivery', false)
        }
        throw error
      }
      receipt.sendError = error instanceof SubmissionError && error.submission?.accepted
        ? error
        : new TerminalFormReplyError(
          'The retained terminal answer may have been delivered, but its receipt was not confirmed. Do not resend it.',
          'uncertain', { cause: error },
        )
      // It may already be in the terminal; a card left open invites a second copy.
      await this.clearAnsweredTerminalForm(sessionId, requestId).catch(() => undefined)
      this.publishError(sessionId, receipt.sendError)
      throw receipt.sendError
    }
    return this.settleDeliveredTerminalFormAnswer(sessionId, requestId)
  }

  private async dismissTerminalFormForContinuation(
    sessionId: string, request: PendingUserInput, input: UserInputReplyInput, deadline: number,
  ): Promise<SessionDetail> {
    const requestId = request.requestId
    const key = JSON.stringify([sessionId, requestId])
    const receipt: TerminalFormContinuation = {
      input: structuredClone(input),
      request: structuredClone(request),
      content: persistedFormAnswer(request, input.values || {}),
      dismissed: false,
      dismissalError: new TerminalFormReplyError(
        'The fallback dismissal was sent, but completion was not confirmed. The original answer is retained; do not resend the dismissal.',
        'uncertain',
      ),
    }
    this.terminalFormContinuations.set(key, receipt)
    let dismissed = false
    try {
      // Escape only hides current CLI forms and leaves ask_user pending.
      // Decline completes the tool before the fallback answer is sent.
      dismissed = await this.terminalController.dismissUserInput?.(sessionId, {
        question: receipt.request.question,
        fields: receipt.request.form!.fields.map((field) => field.title),
      }, 'decline', { deadline }) ?? false
    } catch (error) {
      this.publishError(sessionId, error)
      if (error instanceof TerminalFormReplyError && error.outcome === 'not-submitted') {
        this.terminalFormContinuations.delete(key)
        this.answeredPersistedInputs.delete(sessionId)
        throw error
      }
      if (error instanceof TerminalFormReplyError) {
        dismissed = error.outcome === 'submitted'
        if (!dismissed) receipt.dismissalError = error
      } else {
        receipt.sendError = new TerminalFormReplyError(
          'The fallback dismissal outcome could not be verified. The original answer is retained; check the conversation before sending more work.',
          'uncertain', { cause: error },
        )
      }
      if (!dismissed) return this.continueTerminalFormReply(sessionId, requestId, input)
    }
    if (!dismissed && await this.terminalHasEmptyReadyComposer(sessionId, deadline)) {
      return this.continueStaleTerminalFormReply(sessionId, requestId, input, receipt)
    }
    if (!dismissed) {
      this.terminalFormContinuations.delete(key)
      this.answeredPersistedInputs.delete(sessionId)
      throw Object.assign(new Error(
        'The agent is still showing its prompt, so the answer was not sent. Try again.',
      ), { statusCode: 409, uncertainDelivery: false })
    }
    await this.store.claimTerminalRecovery(sessionId)
    receipt.dismissed = await this.waitForToolCompletion(
      sessionId, requestId.slice('persisted-user-input:'.length), deadline,
    )
    return this.continueTerminalFormReply(sessionId, requestId, input)
  }

  private async replyUserInputInternal(
    sessionId: string,
    requestId: string,
    input: UserInputReplyInput,
  ): Promise<SessionDetail> {
    if (this.store.get(sessionId)?.launchStopping) throw queueConflict('The launch is stopping; no input can resume it.')
    const started = Date.now()
    if (this.stopped || this.deletingSessions.has(sessionId) || !this.store.get(sessionId)) {
      throw new Error('Session is no longer available')
    }
    if (this.terminalFormContinuations.has(JSON.stringify([sessionId, requestId]))) {
      return this.continueTerminalFormReply(sessionId, requestId, input)
    }
    const accepted = this.acceptedSdkReplies.get(requestId)
    if (accepted) {
      if (accepted.choice.kind === 'permission') {
        throw queueConflict('User input request is no longer pending')
      }
      return this.settleSdkReply(
        sessionId, requestId, this.sdkInputChoice(input, accepted.choice.kind),
      )
    }
    const uncertainKey = JSON.stringify([sessionId, requestId])
    const uncertain = this.terminalFormUncertainty.get(uncertainKey)
    if (uncertain) {
      if (!isDeepStrictEqual(uncertain.choice, this.sdkInputChoice(input, 'elicitation'))) {
        throw Object.assign(
          new Error('A different terminal reply may already have been submitted. Retry the original reply only to check its confirmation.'),
          { statusCode: 409, uncertainDelivery: true },
        )
      }
      if (!(await this.isToolCallComplete(sessionId, requestId.slice('persisted-user-input:'.length)))) {
        throw uncertain.error
      }
      // The app's uncertain fill or dismissal is now confirmed.
      await this.store.claimTerminalRecovery(sessionId)
      return this.acceptTerminalFormReply(sessionId, requestId, input)
    }
    const stored = this.store.get(sessionId)
    const request = stored?.pendingUserInput
    if (!stored || !request || request.requestId !== requestId) {
      throw queueConflict('User input request is no longer pending')
    }
    if (request.stale) {
      throw Object.assign(
        new Error('This SDK user-input request expired when the service restarted. Recover the conversation to continue; the old callback cannot be resumed.'),
        { statusCode: 409 },
      )
    }
    const action = input.action || 'accept'
    // One budget covers every terminal step of a persisted form reply,
    // including waiting behind other terminal work, so it always settles.
    const formDeadline = request.form
      ? started + terminalFormReplyBudget(request.form.fields.length)
      : Infinity
    const sdkElicitation = this.elicitations.get(requestId)
    if (sdkElicitation) {
      if (sdkElicitation.sessionId !== sessionId) {
        throw new Error('Elicitation request belongs to another session')
      }
      if (action === 'accept') {
        if (!request.form || !input.values) {
          throw new Error('Structured elicitation values are required')
        }
        validateUserInputForm(request.form, input.values)
      }
      return this.acceptSdkReply(
        sessionId, requestId, this.sdkInputChoice(input, 'elicitation'),
        () => sdkElicitation.resolve(action === 'accept'
          ? { action, content: input.values }
          : { action }),
      )
    }
    if (action !== 'accept') {
      if (requestId.startsWith('persisted-user-input:')) {
        const toolCallId = requestId.slice('persisted-user-input:'.length)
        if (
          (await this.terminalController.has(sessionId)) &&
          !(await this.isToolCallComplete(sessionId, toolCallId))
        ) {
          const dismissed =
            request.form &&
            (await this.terminalController.dismissUserInput?.(
              sessionId,
              {
                question: request.question,
                fields: request.form.fields.map((field) => field.title),
              },
              action,
              { deadline: formDeadline },
            ).catch((error: unknown) => this.handleTerminalFormReplyError(sessionId, requestId, input, error)))
          if (dismissed) await this.store.claimTerminalRecovery(sessionId)
          // Hiding the card cannot release the terminal's keyboard. Keep the
          // question actionable unless the owning CLI confirms it has ended.
          if (dismissed && !(await this.waitForToolCompletion(sessionId, toolCallId, formDeadline))) {
            const uncertain = new TerminalFormReplyError(
              'The terminal dismissal was sent, but completion was not confirmed. Do not resend it.',
              'uncertain',
            )
            this.terminalFormUncertainty.set(uncertainKey, {
              error: uncertain, choice: structuredClone(this.sdkInputChoice(input, 'elicitation')),
            })
            throw uncertain
          }
          // A card that outlived its prompt is dismissed here only once tmux
          // shows an empty, input-ready composer; nothing is typed for it.
          if (!dismissed && !(await this.terminalHasEmptyReadyComposer(sessionId, formDeadline))) {
            throw Object.assign(
              new Error(
                'The agent is still showing its prompt, so it was not dismissed. Try again.',
              ),
              { statusCode: 409, uncertainDelivery: false },
            )
          }
        }
        this.answeredPersistedInputs.set(sessionId, {
          requestId,
          expiresAt: Date.now() + 60_000,
        })
        return this.acceptTerminalFormReply(sessionId, requestId, input)
      }
      throw new Error('This user input request cannot be dismissed')
    }
    const answer = input.answer.trim()
    if (!answer) {
      throw new Error('Answer cannot be empty')
    }
    if (request.form) {
      if (!input.values) {
        throw new Error('Structured elicitation values are required')
      }
      validateUserInputForm(request.form, input.values)
    } else {
      if (input.wasFreeform && !request.allowFreeform) {
        throw new Error('This question does not allow a freeform response')
      }
      if (!input.wasFreeform && !request.choices.includes(answer)) {
        throw new Error('The selected answer is not available')
      }
    }
    const sdkPending = this.userInputs.get(requestId)
    let terminalReplied = false
    if (sdkPending) {
      if (sdkPending.sessionId !== sessionId) {
        throw new Error('User input request belongs to another session')
      }
      return this.acceptSdkReply(
        sessionId, requestId, this.sdkInputChoice(input, 'input'),
        () => sdkPending.resolve({ answer, wasFreeform: input.wasFreeform }),
      )
    } else if (requestId.startsWith('persisted-user-input:')) {
      this.answeredPersistedInputs.set(sessionId, {
        requestId,
        expiresAt: Date.now() + 60_000,
      })
      // The agent is still showing this prompt in its terminal. Typing the
      // answer while a structured form is open fills that form's focused
      // field and submits every other field at its default, which silently
      // turns confirmations into `false`. Close the prompt first, then answer.
      const toolCallId = requestId.slice('persisted-user-input:'.length)
      const terminalBacked = await this.terminalController.has(sessionId)
      if (
        terminalBacked &&
        (await this.isToolCallComplete(sessionId, toolCallId))
      ) {
        // The agent already stopped waiting on this request, so it was
        // answered or cancelled in the terminal. Whatever is on screen now
        // belongs to something else, and filling it would answer the wrong
        // prompt; the reply is dropped and the stale request cleared instead.
        this.answeredPersistedInputs.delete(sessionId)
        const settled = await this.store.clearPendingRequest(
          sessionId, 'pendingUserInput', requestId,
        )
        this.publish(settled)
        return this.publicSession(settled)
      }
      if (terminalBacked && request.form) {
        // Filling the agent's own form answers the tool it is waiting on, so
        // the values arrive as the result it asked for.
        const steps = terminalFormSteps(request.form, input.values || {})
        const identity = {
          question: request.question,
          fields: request.form.fields.map((field) => field.title),
        }
        const filled =
          steps &&
          (await this.terminalController
            .fillUserInputForm?.(sessionId, steps, identity, { deadline: formDeadline })
            .catch((error: unknown) => this.handleTerminalFormReplyError(sessionId, requestId, input, error)))
        // Filling reports failure for a capture that timed out as well as for
        // keys never sent, and the last Enter may already have submitted the
        // form. Answering again would then submit a second time, so the agent
        // is asked whether the request it was waiting on has finished.
        if (
          !filled &&
          (await this.isToolCallComplete(sessionId, toolCallId))
        ) {
          return this.acceptTerminalFormReply(sessionId, requestId, input)
        }
        if (filled) {
          await this.store.claimTerminalRecovery(sessionId)
          return this.acceptTerminalFormReply(sessionId, requestId, input)
        }
      }
      this.queuedDispatches.assertAvailable(sessionId)
      // The answer is typed only after the question is dismissed, so its
      // length is checked first, trimmed as delivery types it; a refusal
      // afterwards would lose the card. A tmux session whose owner is briefly
      // not found is still checked: the send below would refuse it.
      this.assertFitsTerminal(
        sessionId,
        (request.form ? persistedFormAnswer(request, input.values || {}) : answer).trim(),
        terminalBacked,
      )
      if (terminalBacked && request.form) {
        return this.dismissTerminalFormForContinuation(sessionId, request, input, formDeadline)
      }
      if (terminalBacked) {
        const dismissed =
          (await this.terminalController
            .dismissUserInput?.(sessionId)
            .catch((error: unknown) => this.handleTerminalFormReplyError(sessionId, requestId, input, error))) ?? false
        if (dismissed) {
          await this.store.claimTerminalRecovery(sessionId)
          await this.waitForToolCompletion(sessionId, toolCallId)
        }
      }
      const cleared = await this.store.clearPendingRequest(
        sessionId, 'pendingUserInput', requestId, { status: 'idle' },
      )
      this.publish(cleared)
      return this.sendClearedAnswer(
        sessionId,
        request.form
          ? persistedFormAnswer(request, input.values || {})
          : answer,
      )
    } else {
      if (!this.terminalController.replyUserInput) {
        throw new Error('Terminal user input is not available')
      }
      const previous = this.answeredTerminalInputs.get(sessionId)
      if (previous?.requestId === requestId && previous.expiresAt > Date.now()) {
        throw Object.assign(new Error('A reply to this terminal question is already being processed'), { statusCode: 409 })
      }
      const repliedAt = new Date().toISOString()
      const receipt = { requestId, expiresAt: Infinity, repliedAt }
      this.answeredTerminalInputs.set(sessionId, receipt)
      let replied = false
      try {
        const latest = await this.store.readAfterWrites(sessionId)
        if (latest.pendingUserInput?.requestId !== requestId || latest.pendingPermission) {
          throw Object.assign(new Error('The terminal question changed before the reply'), { statusCode: 409 })
        }
        const events = this.externalSessionIds.has(sessionId)
          ? await this.sessionEventReader(sessionId).catch(() => undefined)
          : undefined
        const reference = events && this.eventProjection(sessionId, events).pendingUserInput()
        replied = await this.terminalController.replyUserInput(
          sessionId,
          request,
          answer,
          input.wasFreeform,
          ...(reference ? [reference] as const : []),
        )
      } catch (error) {
        if (this.answeredTerminalInputs.get(sessionId) === receipt) this.answeredTerminalInputs.delete(sessionId)
        throw error
      }
      if (!replied) {
        if (this.answeredTerminalInputs.get(sessionId) === receipt) this.answeredTerminalInputs.delete(sessionId)
        throw new Error('External terminal is no longer available')
      }
      receipt.expiresAt = Date.now() + 5_000
      terminalReplied = true
      this.liveTranscriptWatermarks.set(sessionId, repliedAt)
      await this.store.claimTerminalRecovery(sessionId)
    }
    const continuation = terminalReplied
      ? await this.terminalContinuationState(
          sessionId,
          this.answeredTerminalInputs.get(sessionId)?.repliedAt,
        )
      : { status: 'running' as const, activity: 'Continuing' }
    const updated = await this.store.clearPendingRequest(
      sessionId, 'pendingUserInput', requestId, continuation,
    )
    this.publish(updated)
    return this.publicSession(updated)
  }

  private async ensureLoaded(sessionId: string): Promise<CopilotSessionLike> {
    if (this.stopped || this.deletedSessionIds.has(sessionId)) {
      throw new Error('Session is no longer available')
    }
    const retained = this.store.get(sessionId)
    if (retained?.closedAt || this.closingSessions.has(sessionId)) {
      throw queueConflict('Reopen the closed session before using its provider runtime.')
    }
    if (retained?.interruption || retained?.archivedAt) {
      throw queueConflict('Reopen the retained session before using its provider runtime.')
    }
    if (this.terminalActivations.has(sessionId)) {
      throw Object.assign(
        new Error('The terminal session is still reopening'),
        { statusCode: 409 },
      )
    }
    const active = this.sessions.get(sessionId)
    if (active) {
      return active
    }
    const inFlight = this.loadingSessions.get(sessionId)
    if (inFlight) {
      return inFlight
    }
    const loading = this.attachSdkSession(sessionId)
    this.loadingSessions.set(sessionId, loading)
    try {
      return await loading
    } finally {
      if (this.loadingSessions.get(sessionId) === loading) this.loadingSessions.delete(sessionId)
    }
  }

  private async retireSdkOwnerForTerminalActivation(
    sessionId: string,
  ): Promise<void> {
    const loading = this.loadingSessions.get(sessionId)
    if (loading) {
      await loading.catch((error: unknown) => {
        if (!(error instanceof TerminalActivationSupersededError)) throw error
      })
    }
    const active = this.sessions.get(sessionId)
    if (!active) return
    if (
      this.activePrompts.has(sessionId) ||
      this.dispatchingSessions.has(sessionId)
    ) {
      throw Object.assign(
        new Error('The SDK session is still handling work; wait before reopening it in the terminal'),
        { statusCode: 409 },
      )
    }
    await active.disconnect()
    if (this.sessions.get(sessionId) === active) {
      this.removeSdkOwner(sessionId, active)
      this.hydratedSessions.delete(sessionId)
    }
  }

  private async attachSdkSession(
    sessionId: string,
    ownerGeneration = 0,
    continuePendingWork = false,
  ): Promise<CopilotSessionLike> {
    this.assertTerminalQueueSettled(sessionId)
    const stored = this.store.get(sessionId)
    if (!stored) {
      throw new Error('Session not found')
    }
    let sdkSession: CopilotSessionLike
    try {
      sdkSession = await this.client.resumeSession(sessionId, {
        ...COPILOT_SDK_SESSION_DISCOVERY,
        ...COPILOT_SDK_SESSION_INTERACTION,
        workingDirectory: stored.cwd,
        streaming: true,
        onPermissionRequest: stored.runtime?.allowAllPermissions
          ? async () => ({ kind: this.stopped ? 'user-not-available' : 'approve-once' })
          : (request, invocation) =>
              this.requestPermission(invocation.sessionId, request),
        onUserInputRequest: (request, invocation) =>
          this.requestUserInput(invocation.sessionId, request),
        onElicitationRequest: (context) => this.requestElicitation(context),
        onExitPlanModeRequest: this.copilotPlanHandler(() => sdkSession),
        suppressResumeEvent: true,
        continuePendingWork,
      })
    } catch (error) {
      if (this.stopped || stored.messages.length > 0 || !isMissingSessionError(error)) {
        throw error
      }
      sdkSession = await this.client.createSession({
        ...COPILOT_SDK_SESSION_DISCOVERY,
        ...COPILOT_SDK_SESSION_INTERACTION,
        sessionId,
        workingDirectory: stored.cwd,
        streaming: true,
        onPermissionRequest: stored.runtime?.allowAllPermissions
          ? async () => ({ kind: this.stopped ? 'user-not-available' : 'approve-once' })
          : (request, invocation) =>
              this.requestPermission(invocation.sessionId, request),
        onUserInputRequest: (request, invocation) =>
          this.requestUserInput(invocation.sessionId, request),
        onElicitationRequest: (context) => this.requestElicitation(context),
        onExitPlanModeRequest: this.copilotPlanHandler(() => sdkSession),
      })
      // The replacement starts Interactive; the session keeps the mode it
      // was created or configured with.
      const storedMode = agentMode(stored.runtime?.mode)
      if (storedMode && storedMode !== 'interactive') {
        await sdkSession.rpc.mode
          .set({ mode: storedMode })
          .catch((error: unknown) => this.publishError(sessionId, error))
      }
    }
    // A close that began while this attached has already stopped the runtime.
    if (
      this.stopped || this.deletedSessionIds.has(sessionId) || !this.store.get(sessionId) ||
      this.closingSessions.has(sessionId) || this.store.isClosed(sessionId)
    ) {
      try {
        await sdkSession.disconnect()
      } catch (error) {
        // Still running, so kept where Close (and a later Reopen or Delete)
        // finds it rather than lost.
        if (
          (this.closingSessions.has(sessionId) || this.store.isClosed(sessionId)) &&
          !this.sessions.has(sessionId)
        ) {
          this.installSdkOwner(sdkSession, sessionId, ownerGeneration, true)
        }
        throw error
      }
      throw new Error('Session is no longer available')
    }
    if (this.terminalActivations.has(sessionId)) {
      try {
        await sdkSession.disconnect()
      } catch (error) {
        if (!this.sessions.has(sessionId)) {
          this.installSdkOwner(sdkSession, sessionId, ownerGeneration, true)
        }
        throw Object.assign(
          new Error(
            'Unable to retire the SDK owner before reopening the terminal',
            { cause: error },
          ),
          { statusCode: 409 },
        )
      }
      throw new TerminalActivationSupersededError()
    }
    const current = this.sessions.get(sessionId)
    if (current && current !== sdkSession) {
      await sdkSession.disconnect()
      return current
    }
    this.installSdkOwner(sdkSession, sessionId, ownerGeneration, true)
    return sdkSession
  }

  private async recoverSdkSessions(): Promise<void> {
    const candidates = this.store.list().filter((session) =>
      session.isOpen &&
      !session.archivedAt &&
      Boolean(session.interruption) &&
      this.store.backend(session.id) === 'sdk' &&
      !this.sessions.has(session.id) &&
      !this.externalSessionIds.has(session.id) &&
      !this.hiddenSessionIds.has(session.id))
    await Promise.all(candidates.map((session) => this.recoverSdkSessionOnce(session.id)))
  }

  private recoverSdkSessionOnce(sessionId: string): Promise<void> {
    const existing = this.sdkRecoveryRuns.get(sessionId)
    if (existing) return existing
    const run = this.admissions.run(
      sessionId,
      () => this.serializeLifecycle(sessionId, () => this.recoverSdkSession(sessionId)),
    ).finally(() => {
      if (this.sdkRecoveryRuns.get(sessionId) === run) {
        this.sdkRecoveryRuns.delete(sessionId)
      }
    })
    this.sdkRecoveryRuns.set(sessionId, run)
    return run
  }

  private async recoverSdkSession(sessionId: string): Promise<void> {
    const stored = await this.store.readAfterWrites(sessionId)
    const previousProviderRequestId = this.store.sdkRecovery(sessionId)?.providerRequestId
    if (
      this.stopped ||
      !stored.interruption ||
      stored.archivedAt ||
      this.store.backend(sessionId) !== 'sdk' ||
      this.externalSessionIds.has(sessionId) ||
      this.hiddenSessionIds.has(sessionId)
    ) {
      return
    }
    const recovery = await this.store.claimSdkRecovery(sessionId)
    const claimed = this.store.get(sessionId)
    if (claimed) this.publish(claimed)
    try {
      const sdkSession = await this.attachSdkSession(
        sessionId,
        recovery.generation,
        true,
      )
      if (!this.isCurrentSdkOwner(sessionId, sdkSession, recovery.generation)) {
        return
      }
      const observation = this.store.observeTranscript(
        sessionId,
        () => this.isCurrentSdkOwner(sessionId, sdkSession, recovery.generation),
      )
      const events = await sdkSession.getEvents()
      if (!this.isCurrentSdkOwner(sessionId, sdkSession, recovery.generation)) {
        return
      }
      if (events.length) {
        const reconciled = await this.store.replaceMessages(
          sessionId,
          messagesFromHistory(events),
          observation,
        )
        if (!reconciled ||
            !this.isCurrentSdkOwner(sessionId, sdkSession, recovery.generation)) {
          return
        }
      }
      this.hydratedSessions.add(sessionId)
      const liveEvents = this.liveForkEvents(sessionId, events)
      const lastLifecycle = liveEvents.findLast(isForegroundLifecycleEvent)
      const acceptedReply = this.store.sdkAcceptedReply(sessionId)
      if (acceptedReply &&
          (acceptedReply.kind !== 'permission' || !acceptedReply.providerRequestId)) {
        const interrupted = await this.store.settleSdkRecovery(
          sessionId,
          recovery.generation,
          {
            state: 'interrupted',
            message: `Your ${acceptedReply.kind === 'permission'
              ? 'permission choice' : 'answer'} was saved before the restart, but delivery to the lost provider callback is uncertain. It was not sent again.`,
          },
        )
        if (interrupted) this.publish(interrupted)
        return
      }
      if (this.store.get(sessionId)?.pendingUserInput?.stale) {
        const interrupted = await this.store.settleSdkRecovery(
          sessionId,
          recovery.generation,
          {
            state: 'interrupted',
            message: 'A provider question was pending when the runtime stopped. Its callback could not be recovered; queued work was not sent.',
          },
        )
        if (interrupted) this.publish(interrupted)
        return
      }
      const permissionApi = sdkSession.rpc.permissions
      if (permissionApi) {
        const pending = await permissionApi.pendingRequests()
        if (pending.items.length > 1) {
          const failed = await this.store.settleSdkRecovery(
            sessionId,
            recovery.generation,
            {
              state: 'failed',
              message: 'More than one provider permission is pending. Recovery cannot safely choose which request to present.',
            },
          )
          if (failed) this.publish(failed)
          return
        }
        const recoveredPermission = pending.items[0]
        if (recoveredPermission) {
          const acceptedMatches = acceptedReply?.kind === 'permission' &&
            acceptedReply.providerRequestId === recoveredPermission.requestId
          const existingCardMatches =
            previousProviderRequestId === recoveredPermission.requestId
          if (acceptedReply?.kind === 'permission' && !acceptedMatches) {
            const interrupted = await this.store.settleSdkRecovery(
              sessionId,
              recovery.generation,
              {
                state: 'interrupted',
                message: 'The saved permission response no longer matches the pending provider request. Delivery is uncertain; it was not sent again.',
              },
            )
            if (interrupted) this.publish(interrupted)
            return
          }
          const requestId =
            (acceptedMatches ? acceptedReply.requestId : undefined) ||
            (existingCardMatches
              ? this.store.get(sessionId)?.pendingPermission?.requestId
              : undefined) ||
            randomUUID()
          const request = recordValue(recoveredPermission.request)
          const bound = await this.store.bindRecoveredPermission(
            sessionId,
            recovery.generation,
            requestId,
            recoveredPermission.requestId,
            {
              requestId,
              title: recoveredPermissionTitle(request),
              kind: stringValue(request.kind),
              options: [
                { optionId: 'allow-once', name: 'Allow once', kind: 'allow_once' },
                { optionId: 'reject', name: 'Reject', kind: 'reject_once' },
              ],
            },
          )
          if (bound) this.publish(bound)
          if (bound && acceptedMatches && acceptedReply.optionId) {
            await this.replyRecoveredSdkPermission(
              sessionId,
              requestId,
              acceptedReply.optionId,
              recovery.generation,
              recoveredPermission.requestId,
            )
          }
          return
        }
        if (acceptedReply?.kind === 'permission') {
          const interrupted = await this.store.settleSdkRecovery(
            sessionId,
            recovery.generation,
            {
              state: 'interrupted',
              message: 'The provider no longer reports the saved permission request. Delivery is uncertain; the response was not sent again.',
            },
          )
          if (interrupted) this.publish(interrupted)
          return
        }
      } else if (
        acceptedReply?.kind === 'permission' ||
        lastLifecycle?.type === 'permission.requested' ||
        this.store.get(sessionId)?.pendingPermission ||
        hasUnresolvedPermissionEvent(liveEvents)
      ) {
        const interrupted = await this.store.settleSdkRecovery(
          sessionId,
          recovery.generation,
          {
            state: 'interrupted',
            message: acceptedReply?.kind === 'permission'
              ? 'A permission response was saved, but provider recovery is unavailable. Delivery is uncertain; the response was not sent again.'
              : 'A provider permission was pending, but permission recovery is not available in this runtime. Queued work was not sent.',
          },
        )
        if (interrupted) this.publish(interrupted)
        return
      }
      const completed =
        lastLifecycle?.type === 'assistant.turn_end' ||
        lastLifecycle?.type === 'session.idle'
      const settled = await this.store.settleSdkRecovery(
        sessionId,
        recovery.generation,
        completed
          ? { state: 'ready' }
          : {
              state: 'interrupted',
              message: 'The provider history was restored, but the active model turn or stream could not be resumed. Queued work was not sent.',
            },
      )
      if (settled) this.publish(settled)
    } catch (error) {
      const failed = await this.store.settleSdkRecovery(
        sessionId,
        recovery.generation,
        {
          state: 'failed',
          message: 'The saved provider identity could not be resumed. History and queued work remain retained.',
        },
      )
      if (failed) {
        this.publish(failed)
        this.publishError(
          sessionId,
          new Error(
            'SDK restart recovery failed. The saved provider identity could not be resumed.',
            { cause: error },
          ),
        )
      }
    }
  }

  private async recoverTerminalSessions(): Promise<number> {
    const states = this.terminalRecoveryStates
    if (!states || this.stopped) return 0
    const recovered = await Promise.all(
      [...states]
        .filter(([, state]) => state === 'pending')
        .map(([id]) => {
          if (!this.admissions.canEnter(id)) return 0
          return this.admissions.run(id, () => this.serializeLifecycle(id, async () => {
            const result = await this.recoverTerminalSession(id)
            if (result === 'deferred' || this.stopped) return 0
            if (result === 'created' || result === 'existing') {
              await this.reconcileUntrackedTerminalDispatches([id])
            }
            states.set(id, 'settled')
            return result === 'created' ? 1 : 0
          }), true)
        }),
    )
    return recovered.reduce<number>((total, count) => total + count, 0)
  }

  private async recoverTerminalSession(id: string): Promise<TerminalRecoveryResult> {
    const create = this.terminalController.create?.bind(this.terminalController)
    if (this.stopped) return 'deferred'
    if (!create || !this.store.shouldRecoverTerminalSession(id)) return 'skipped'
    await this.store.readAfterWrites(id)
    if (this.stopped) return 'deferred'
    if (!this.store.shouldRecoverTerminalSession(id)) return 'skipped'
    let exists: boolean
    try {
      exists = await this.terminalController.has(id)
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      this.publishError(
        id,
        new Error(`Terminal ownership probe deferred: ${message}`, { cause: error }),
      )
      return 'deferred'
    }
    if (this.stopped) return 'deferred'
    if (!this.store.shouldRecoverTerminalSession(id)) return 'skipped'
    if (exists) {
      this.externalSessionIds.add(id)
      const confirmed = await this.store.updateIf(id, (stored) => {
        if (stored.isOpen && !stored.interruption && !stored.archivedAt) return false
        stored.isOpen = true
        stored.interruption = undefined
        stored.archivedAt = undefined
        return true
      })
      if (confirmed) this.publish(confirmed)
      return 'existing'
    }
    // Configuration and eligibility may have changed while ownership was read.
    await this.settleOwnerlessHandoff(id)
    const session = await this.store.readAfterWrites(id)
    if (this.stopped) return 'deferred'
    if (!this.store.shouldRecoverTerminalSession(id)) return 'skipped'
    // The probe confirmed no owner, so an expired opted-in record archives
    // here instead of being relaunched only to be kept alive indefinitely.
    const archived = await this.store.archiveIfExpired(id, () => !this.archivalBlocked(id, true))
    if (archived) {
      this.publish(archived)
      console.info(JSON.stringify({ sessionLifecycle: 'archived', sessionId: id, at: archived.archivedAt }))
      return 'skipped'
    }
    // The startup pump needs a positive owner, even if recovery cleanup has
    // already removed its startup marker. A FIFO alone cannot launch one.
    if (this.startupTerminalQueues.has(id) || session.queuedPrompts?.length) {
      if (session.isOpen) this.publish(await this.store.markInterrupted(id, 'queue-held'))
      return 'deferred'
    }
    this.launchingTerminalSessionIds.add(id)
    this.discoveryGeneration += 1
    try {
      try {
        await create(
          id,
          session.cwd,
          session.title,
          session.runtime?.allowAllPermissions ?? true,
          session.runtime,
        )
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        try {
          if (this.store.get(id)) {
            const failed = await this.store.markInterrupted(id, 'relaunch-failed', { message, replace: true })
              .catch((cause: unknown) => {
                // Already durably interrupted, the record stays reviewable;
                // only the more specific cause could not be written.
                if (this.store.get(id)?.interruption) return undefined
                throw cause
              })
            if (failed) this.publish(failed)
          }
        } finally {
          this.publishError(
            id,
            new Error(`Unable to recover terminal session: ${message}`),
          )
        }
        return 'skipped'
      }
      this.externalSessionIds.add(id)
      const restored = await this.store.update(id, (stored) => {
        stored.isOpen = true
        stored.interruption = undefined
        stored.archivedAt = undefined
        stored.status = 'idle'
        stored.activity = undefined
      })
      this.publish(restored)
      return 'created'
    } finally {
      this.launchingTerminalSessionIds.delete(id)
      this.discoveryGeneration += 1
    }
  }

  private async hydrateSession(sessionId: string): Promise<SessionDetail> {
    const observed = this.observeTranscript(sessionId)
    if (!this.store.isCurrentTranscript(sessionId, observed)) return this.store.readAfterWrites(sessionId)
    const session = await this.ensureLoaded(sessionId)
    const hydrated = await this.store.replaceMessages(
      sessionId,
      messagesFromHistory(await session.getEvents()),
      observed,
    )
    if (!hydrated || !this.store.isCurrentTranscript(sessionId, observed)) {
      return this.store.readAfterWrites(sessionId)
    }
    this.hydratedSessions.add(sessionId)
    this.publish(hydrated)
    return hydrated
  }

  private async discoverTerminalSessions(): Promise<ActiveCopilotSessions> {
    try {
      return await this.activeSessionFinder()
    } catch (error) {
      throw new TerminalDiscoveryError(error)
    }
  }

  private async discoverSessions(): Promise<boolean> {
    if (this.stopped) return false
    const hadCompletedDiscovery = this.nativeDiscoveryCompleted
    this.nativeStartupDiscoveryReady = false
    let sessions: SessionMetadata[]
    let activeSessions: ActiveCopilotSessions
    let generation: number
    let admissionsBeforeSnapshot: number
    while (true) {
      // A provider may list a new session before createSession() has returned
      // its ID. Do not discover it before its identity write and cleanup settle.
      while (this.sessionCreations.size) {
        await Promise.all([...this.sessionCreations])
      }
      if (this.stopped || this.lifecycleLocks.size) return false
      generation = this.discoveryGeneration
      admissionsBeforeSnapshot = this.liveTerminalAdmissionSequence
      const discovery = await Promise.allSettled([
        this.client.listSessions(),
        this.discoverTerminalSessions(),
      ])
      // Terminal uncertainty may be deferred, but an independent SDK listing
      // failure must still fail startup even when both probes reject.
      if (discovery[0].status === 'rejected') {
        throw discovery[0].reason
      }
      if (discovery[1].status === 'rejected') {
        throw discovery[1].reason
      }
      sessions = discovery[0].value
      activeSessions = discovery[1].value
      if (this.stopped) return false
      if (generation === this.discoveryGeneration) {
        break
      }
    }
    const isCurrent = () =>
      !this.stopped &&
      generation === this.discoveryGeneration &&
      this.sessionCreations.size === 0 &&
      this.lifecycleLocks.size === 0
    if (!isCurrent()) return false
    // Identities and open state only: copying every session's history on each
    // discovery cycle cost more than the discovery itself.
    const storedBeforeDiscovery = this.store.discoveryIndex()
    const excluded = (id: string) =>
      this.deletedSessionIds.has(id) || this.hiddenSessionIds.has(id) ||
      this.store.isRetiredSession(id) || this.store.isClosed(id)
    const socketFailure = activeSessions.socketFailure
    activeSessions = activeSessions.filter((session) => !excluded(session.id))
    if (socketFailure && !activeSessions.length) throw new TerminalDiscoveryError(socketFailure.cause)
    const storedIds = new Set(storedBeforeDiscovery.map((session) => session.id))
    const previouslyExternal = this.externalSessionIds
    const rediscoveredTerminalQueues = hadCompletedDiscovery
      ? activeSessions
        .map((session) => session.id)
        .filter((id) => !previouslyExternal.has(id))
      : []
    // Capture intent before syncBackends marks every observed owner open.
    for (const id of rediscoveredTerminalQueues) {
      if (!this.store.get(id)?.queuedPrompts?.length) continue
      this.rediscoveredTerminalQueues.set(
        id,
        this.store.isManagedOpen(id) ? 'resume' : 'reopen',
      )
    }
    this.externalSessionIds = new Set(
      [
        ...activeSessions.map((session) => session.id),
        ...(socketFailure ? [...previouslyExternal].filter((id) => !excluded(id)) : []),
        ...this.launchingTerminalSessionIds,
      ],
    )
    if (!socketFailure) {
      await this.clearUpdateNoticeForExited(previouslyExternal, isCurrent)
      // Before syncOpen marks them interrupted, also on the first pass after a hub restart.
      for (const { id } of storedBeforeDiscovery) {
        if (!isCurrent()) return false
        if (this.externalSessionIds.has(id) || this.isTerminalRecoveryPending(id)) continue
        await this.settleOwnerlessHandoff(id)
      }
    }
    if (!isCurrent()) return false
    const indexedSessions = sessions.flatMap((session) => {
      if (excluded(session.sessionId)) {
        return []
      }
      const cwd = session.context?.workingDirectory?.trim()
      if (!cwd) {
        return []
      }
      return [
        {
          id: session.sessionId,
          cwd,
          title: normalizedTitle(
            session.summary,
            path.basename(cwd) || 'Untitled session',
          ),
          updatedAt: session.modifiedTime.toISOString(),
        },
      ]
    })
    const indexedIds = new Set(indexedSessions.map((session) => session.id))
    await this.store.syncDiscovered(
      [
        ...indexedSessions,
        ...activeSessions
          .filter(
            (session) =>
              !excluded(session.id) &&
              !indexedIds.has(session.id) && !storedIds.has(session.id),
          )
          .map((session) => ({
            ...session,
            title: path.basename(session.cwd) || session.title,
          })),
      ],
      isCurrent,
    )
    if (!isCurrent()) return false
    const released = await this.store.syncBackends(
      activeSessions.map((session) => session.id),
      socketFailure ? undefined : indexedSessions.map((session) => session.id),
      isCurrent,
      (id) => this.liveTerminalAdmissions.has(id),
    )
    // A grant this pass made lifted their hold, and their queue stopped there.
    for (const id of released) this.rediscoveredTerminalQueues.set(id, 'resume')
    if (!isCurrent()) return false
    const listed = new Set(activeSessions.map((session) => session.id))
    for (const [id, admission] of [...this.liveTerminalAdmissions]) {
      // Admitted before this snapshot yet not listed: that owner is gone.
      if (
        this.store.isManagedOpen(id) || !this.store.get(id) ||
        (!socketFailure && !listed.has(id) && admission <= admissionsBeforeSnapshot)
      ) {
        this.liveTerminalAdmissions.delete(id)
      }
    }
    const renameTerminal = this.terminalController.rename?.bind(
      this.terminalController,
    )
    if (renameTerminal) {
      await Promise.all(
        activeSessions.map(async (session) => {
          if (!isCurrent()) return
          const currentTitle = this.store.title(session.id)
          if (currentTitle) {
            await renameTerminal(session.id, currentTitle)
              .catch((error: unknown) => this.publishError(session.id, error))
          }
        }),
      )
    }
    if (!isCurrent()) return false
    if (!socketFailure) {
      const present = [
        ...this.externalSessionIds,
        ...[...this.sessions.keys()].filter((id) => !excluded(id)),
      ]
      const confirmedAbsent = await this.confirmArchivalAbsence(present)
      if (!isCurrent()) return false
      await this.store.syncOpen(
        present, isCurrent, (id) => confirmedAbsent.has(id) && !this.archivalBlocked(id),
      )
    }
    if (!isCurrent()) return false
    const before = new Map(storedBeforeDiscovery.map((session) => [session.id, session]))
    for (const indexed of this.store.discoveryIndex()) {
      const previous = before.get(indexed.id)
      if (previous?.revision === indexed.revision) continue
      const archived = Boolean(indexed.archivedAt && indexed.archivedAt !== previous?.archivedAt)
      const lifecycleChanged = archived ||
        Boolean(indexed.interruptedAt && indexed.interruptedAt !== previous?.interruptedAt)
      // History-only and closed records are not roster entries; publishing
      // them made every hub cache and re-probe them on each read.
      if (!indexed.isOpen && !lifecycleChanged) continue
      const session = this.store.get(indexed.id)
      if (!session) continue
      this.publish(session)
      // The store logs each interruption when it records one.
      if (archived) {
        console.info(JSON.stringify({ sessionLifecycle: 'archived', sessionId: session.id, at: session.archivedAt }))
      }
    }
    // Publish confirmed owners, but never start recovery from partial evidence.
    if (socketFailure) throw new TerminalDiscoveryError(socketFailure.cause)
    this.nativeStartupDiscoveryReady = isCurrent()
    if (this.nativeStartupDiscoveryReady) {
      this.nativeDiscoveryCompleted = true
      for (const [id, recovery] of [...this.rediscoveredTerminalQueues]) {
        if (!this.externalSessionIds.has(id) || !this.store.get(id)?.queuedPrompts?.length) {
          this.rediscoveredTerminalQueues.delete(id)
          continue
        }
        if (recovery !== 'reopen') continue
        // A Reopen or recovery grant that settled during this pass owns the
        // queue now; interrupting it again would strand that queue.
        if (this.store.isManagedOpen(id)) {
          this.rediscoveredTerminalQueues.set(id, 'resume')
          continue
        }
        const interrupted = await this.store.markInterrupted(id, 'queue-held', { retainedQueueOnly: true })
        if (!isCurrent()) {
          this.nativeStartupDiscoveryReady = false
          return false
        }
        if (this.store.isManagedOpen(id)) {
          this.rediscoveredTerminalQueues.set(id, 'resume')
          continue
        }
        this.rediscoveredTerminalQueues.delete(id)
        this.publish(interrupted)
        this.wakeTerminalQueue(id)
      }
      this.dispatchRediscoveredTerminalQueues()
    }
    return this.nativeStartupDiscoveryReady
  }

  private dispatchRediscoveredTerminalQueues(): void {
    if (this.startupRecoveryPending) return
    for (const [id, recovery] of [...this.rediscoveredTerminalQueues]) {
      if (!this.externalSessionIds.has(id) || !this.store.get(id)?.queuedPrompts?.length) {
        this.rediscoveredTerminalQueues.delete(id)
        continue
      }
      if (recovery !== 'resume') continue
      if (!this.store.isManagedOpen(id)) continue
      this.rediscoveredTerminalQueues.delete(id)
      this.wakeTerminalQueue(id)
    }
  }

  refreshDiscovery(): Promise<void> {
    if (this.discoveryInFlight) {
      return this.discoveryInFlight
    }
    const refresh = this.discoverSessions()
      .then(async (ready) => {
        if (ready) {
          await this.finishStartupRecovery()
          this.dispatchReadyRecoverySeeds()
        }
      })
      .catch((error: unknown) => {
        this.publishError('', error)
      })
      .finally(() => {
        this.discoveryInFlight = undefined
      })
    this.discoveryInFlight = refresh
    return refresh
  }

  /**
   * Takes in every session's latest events. The watcher passes when it
   * started, so a session a wake took in within its interval waits for the
   * next pass, and it joins a pass already running. A direct call takes
   * everything in now: a running pass or session sync may have read a log
   * before it changed, so a direct call takes it in again once that ends.
   * Startup recovery is the only direct caller outside tests; when discovery
   * defers it until after the watcher starts, it can take one extra pass.
   */
  refreshTranscripts(passStartedAt?: number): Promise<void> {
    if (this.transcriptInFlight) {
      if (passStartedAt !== undefined) return this.transcriptInFlight
      return this.transcriptRefreshAfterPass ??= this.transcriptInFlight.then(() => {
        this.transcriptRefreshAfterPass = undefined
        return this.refreshTranscripts()
      })
    }
    const refresh = this.syncTranscripts(passStartedAt)
      .catch((error: unknown) => {
        this.publishError('', error)
      })
      .finally(() => {
        this.transcriptInFlight = undefined
      })
    this.transcriptInFlight = refresh
    return refresh
  }

  private async syncTranscripts(passStartedAt?: number): Promise<void> {
    if (this.stopped) return
    for (const id of this.queuesAtRest.keys()) if (!this.externalSessionIds.has(id)) this.queuesAtRest.delete(id)
    const sessionIds = new Set([
      ...this.externalSessionIds,
      ...this.sessions.keys(),
      ...this.pendingTerminalPromptDispatches.keys(),
      ...this.pendingTerminalQueueSettlements.keys(),
      ...this.pendingTerminalQueueClaims.keys(),
    ])
    await this.runTranscriptSyncs(
      sessionIds,
      (sessionId) => this.syncSessionTranscript(sessionId, passStartedAt),
    )
  }

  private async runTranscriptSyncs(
    sessionIds: Iterable<string>,
    run: (sessionId: string) => Promise<void>,
  ): Promise<void> {
    await Promise.all([...sessionIds].map(async (sessionId) => {
      try {
        await this.withTranscriptSyncSlot(() => run(sessionId))
      } catch (error) {
        this.publishError(sessionId, error)
      }
    }))
  }

  private async withTranscriptSyncSlot(run: () => Promise<void>): Promise<void> {
    if (this.transcriptSyncActive < TRANSCRIPT_SYNC_CONCURRENCY) {
      this.transcriptSyncActive += 1
    } else {
      await new Promise<void>((resolve) => this.transcriptSyncWaiters.push(resolve))
    }
    try {
      if (!this.stopped) await run()
    } finally {
      const next = this.transcriptSyncWaiters.shift()
      if (next) next()
      else this.transcriptSyncActive -= 1
    }
  }

  /**
   * Takes in a terminal session's newly logged events as soon as they land,
   * rather than on the watcher's next pass up to an interval later -- which
   * is most of the wait between sending a message and seeing it. Only the
   * event log's size and time are read until something changed, and a session
   * already taken in within the watcher's interval waits for its next pass, so
   * a busy session is not synced any more often than before.
   */
  private async wakeChangedTranscripts(): Promise<void> {
    if (this.stopped) return
    const wokeAt = Date.now()
    try {
      await this.runTranscriptSyncs(this.externalSessionIds, async (sessionId) => {
        if (this.transcriptSessionSyncs.has(sessionId) || this.transcriptPaced(sessionId, wokeAt)) return
        const version = await this.sessionEventVersion(sessionId)
        if (!version || this.eventLogVersions.get(sessionId) === version) return
        await this.syncSessionTranscript(sessionId, wokeAt)
      })
    } catch (error) {
      this.publishError('', error)
    }
  }

  /**
   * Whether a session's changes were taken in too recently to take in again
   * at `at`, unless a message just handed to it is still to be logged. Either
   * way round, so a clock stepped back holds nothing for longer.
   */
  private transcriptPaced(sessionId: string, at: number): boolean {
    const handedAt = this.awaitedTranscriptEchoes.get(sessionId)
    if (handedAt !== undefined) {
      if (Math.abs(at - handedAt) <= TRANSCRIPT_ECHO_WAIT_MS) return false
      this.awaitedTranscriptEchoes.delete(sessionId)
    }
    const takenAt = this.transcriptChangesTakenAt.get(sessionId)
    return takenAt !== undefined && Math.abs(at - takenAt) < this.transcriptPace(sessionId)
  }

  /** How long after taking a session's changes in it waits to take more. */
  transcriptPace(sessionId: string): number {
    const cost = this.transcriptTakeInCosts.get(sessionId)
    if (cost === undefined || !Number.isFinite(cost)) return TRANSCRIPT_POLL_MS
    return Math.min(
      TRANSCRIPT_POLL_MS,
      Math.max(TRANSCRIPT_WAKE_MS, cost * TRANSCRIPT_PACE_COST_FACTOR),
    )
  }

  /** Watches for a message handed to a terminal at `handedAt` to be logged. */
  private awaitTranscriptEcho(sessionId: string, handedAt: number): void {
    this.awaitedTranscriptEchoes.set(sessionId, handedAt)
  }

  private syncSessionTranscript(sessionId: string, pacedAt?: number): Promise<void> {
    const running = this.transcriptSessionSyncs.get(sessionId)
    if (running) {
      if (pacedAt !== undefined) return running
      // A direct pass takes in what changed before it, which a sync already
      // running may have read too early, so it takes the session in again
      // unless the service is stopping.
      const again = async () => {
        if (!this.stopped) await this.syncSessionTranscript(sessionId)
      }
      return running.then(again, again)
    }
    // The at-rest check reads the status this pass took in, never one it is
    // about to change; a failed take-in skips it.
    const sync = this.syncTranscriptFor(sessionId, pacedAt)
      .then(() => this.drainQueueAtRest(sessionId))
      .finally(() => {
        if (this.transcriptSessionSyncs.get(sessionId) === sync) {
          this.transcriptSessionSyncs.delete(sessionId)
        }
      })
    this.transcriptSessionSyncs.set(sessionId, sync)
    return sync
  }

  private async syncTranscriptFor(sessionId: string, pacedAt?: number): Promise<void> {
    if (this.modelPromptLimits.size > 0 && this.takenInWithoutCatalog.has(sessionId)) {
      await this.refreshRuntimeWithCatalog(sessionId, pacedAt)
    }
    if (this.isTerminalRecoveryPending(sessionId)) return
    const pendingHandoff = this.pendingTerminalPromptDispatches.get(sessionId)
    if (pendingHandoff) {
      const current = this.store.get(sessionId)
      if (!current || this.deletedSessionIds.has(sessionId)) {
        this.pendingTerminalPromptDispatches.delete(sessionId)
      } else {
        if (!this.admissions.canEnter(sessionId)) return
        await this.admissions.run(sessionId, async () => {
          const delivered = await this.persistTerminalPromptDispatch(sessionId, pendingHandoff)
          this.publish(delivered)
        })
      }
    }
    const retry = this.pendingTerminalQueueClaims.get(sessionId)
    if (
      this.pendingTerminalQueueSettlements.has(sessionId) ||
      (retry && Date.now() >= retry.retryAt)
    ) {
      await this.drainTerminalQueue(sessionId)
    }
    if (
      this.stopped ||
      this.activePrompts.has(sessionId) ||
      this.deletedSessionIds.has(sessionId) ||
      !this.store.has(sessionId)
    ) {
      return
    }
    const observed = this.observeTranscript(sessionId)
    if (!this.store.isCurrentTranscript(sessionId, observed)) return
    const version = await this.sessionEventVersion(sessionId)
    const logChanged = Boolean(version && this.eventLogVersions.get(sessionId) !== version)
    if (this.externalSessionIds.has(sessionId)) {
      await this.syncExternalWorkspace(sessionId)
      await this.syncTerminalUserInput(sessionId, logChanged)
      await this.syncTerminalUpdateNotice(sessionId)
    }
    if (!version || this.eventLogVersions.get(sessionId) === version) {
      const handoff = this.store.terminalHandoff(sessionId)
      const recheck = this.terminalHandoffRechecks.get(sessionId)
      // A recheck set for later, in monotonic time, is honoured before the log is read again.
      const due = handoff && (recheck === undefined || performance.now() >= recheck)
      if (handoff && due) {
        const readAt = performance.now()
        const events = await this.sessionEventReader(sessionId)
        const projection = this.eventProjection(sessionId, events)
        if (await this.settleTerminalHandoff(sessionId, observed, handoff, projection, events, { readAt, version })) return
      }
      await this.recoverHiddenUserInput(sessionId)
      return
    }
    // A change taken in moments ago by a wake; the next pass takes this in.
    if (pacedAt !== undefined && this.transcriptPaced(sessionId, pacedAt)) return
    this.transcriptChangesTakenAt.set(sessionId, pacedAt ?? Date.now())
    const takeIn = { startedAt: performance.now(), endedAt: undefined as number | undefined }
    try {
      await this.takeInTranscript(sessionId, observed, version, takeIn)
    } finally {
      // Not for a session deleted while it was being read.
      if (this.store.has(sessionId)) {
        this.transcriptTakeInCosts.set(
          sessionId,
          (takeIn.endedAt ?? performance.now()) - takeIn.startedAt,
        )
      }
    }
  }

  /**
   * Gives a terminal log taken in without the model catalog what the catalog
   * says, such as the tier a /model gives. Only the runtime changes; the note
   * stays until a read and write succeed. A failure throws in a direct sync,
   * so Restart, Clear and Configure refuse instead of relaunching blind.
   */
  private async refreshRuntimeWithCatalog(sessionId: string, pacedAt?: number): Promise<void> {
    try {
      const runtimeFromLog = this.eventProjection(sessionId, await this.sessionEventReader(sessionId)).runtime()
      const updated = await this.store.updateIf(sessionId, (session) => {
        const next = runtimeFromLog(terminalLogBase(session.runtime), this.modelPromptLimits)
        if (isDeepStrictEqual(next, session.runtime)) return false
        session.runtime = next
        return true
      })
      this.takenInWithoutCatalog.delete(sessionId)
      if (updated) this.publish(updated)
    } catch (error) {
      if (pacedAt === undefined) throw error
    }
  }

  /** Reads, projects, installs and publishes a session's changed event log. */
  private async takeInTranscript(
    sessionId: string,
    observed: TranscriptObservation,
    version: string,
    takeIn: { endedAt?: number },
  ): Promise<void> {
    const readAt = performance.now()
    const events = await this.sessionEventReader(sessionId)
    const handedAt = this.awaitedTranscriptEchoes.get(sessionId)
    if (handedAt !== undefined && events.some((event) =>
      event.type === 'user.message' && Date.parse(event.timestamp) >= handedAt)) {
      this.awaitedTranscriptEchoes.delete(sessionId)
    }
    if (!this.store.isCurrentTranscript(sessionId, observed)) return
    // A terminal session's log is projected a few events at a time.
    const projection = this.externalSessionIds.has(sessionId)
      ? this.eventProjection(sessionId, events)
      : undefined
    if (projection && this.modelPromptLimits.size === 0) this.takenInWithoutCatalog.add(sessionId)
    const metadataStart = projection?.metadataStart ?? this.forkMetadataStart(sessionId, events)
    const metadata = !projection && metadataStart ? events.slice(metadataStart) : events
    if (projection) {
      this.replaceBackgroundTasks(
        sessionId,
        projection.tasks(),
        true,
      )
    }
    const queueDispatchAt = this.store.queueDispatchAt(sessionId)
    // Nothing is confirmed, cleared or expired while a delivery is unsettled,
    // and such a pass caches nothing, so the next one reads the log again.
    const unsettled = Boolean(this.store.terminalQueueDispatch(sessionId))
    const handoff = projection && !unsettled ? this.store.terminalHandoff(sessionId) : undefined
    const fingerprint = `${events.length}:${events.at(-1)?.id || ''}`
    if (this.eventLogFingerprints.get(sessionId) === fingerprint) {
      // Nothing new in it: what was taken in stands for this version too.
      if (!unsettled) this.eventLogVersions.set(sessionId, version)
      if (projection && handoff) await this.settleTerminalHandoff(sessionId, observed, handoff, projection, events, { readAt, version })
      await this.recoverHiddenUserInput(sessionId, events)
      return
    }
    const historyMessages = projection ? projection.messages() : messagesFromHistory(events)
    const eventUserInput = projection
      ? projection.pendingUserInput()
      : pendingUserInputFromEvents(metadata)
    const external = this.externalSessionIds.has(sessionId)
    const watermark = this.liveTranscriptWatermarks.get(sessionId)
    const lastEventTimestamp = events.at(-1)?.timestamp
    if (
      watermark &&
      (!lastEventTimestamp ||
        Date.parse(lastEventTimestamp) < Date.parse(watermark))
    ) {
      // The watermark protects the live transcript, not the fact that a turn started.
      if (handoff && projection) await this.settleTerminalHandoff(sessionId, observed, handoff, projection, events, { readAt, version })
      if (!unsettled) this.eventLogVersions.set(sessionId, version)
      await this.recoverHiddenUserInput(sessionId, events)
      return
    }
    const loggedStatus = projection ? projection.status() : statusFromEvents(metadata)
    const permissionReply = this.answeredTerminalPermissions.get(sessionId)
    if (projection && permissionReply?.projectedPermissions) {
      // The reply may outlive this session's slot in the transcript LRU.
      permissionReply.projectedPermissions = {
        requestIds: projection.terminalPermissionRequestIds(), status: loggedStatus,
        log: { count: events.length, firstId: events[0]?.id, lastId: events.at(-1)?.id },
      }
    }
    const loggedForeground = foregroundTurnOpen(metadata, projection?.metadataStart)
    // Taken from this read now: the shared projection can take in later
    // events while this refresh waits below.
    const runtimeFromLog = projection?.runtime() ?? runtimeProjectionFromEvents(events, metadataStart)
    const loggedCwd = projection?.workingDirectory(undefined)
    const contextCwd = projection
      ? projection.contextChanged()
      : contextChangedInEvents(metadata)
    const dispatchTime = queueDispatchAt ? Date.parse(queueDispatchAt) : NaN
    const tracked = handoff && handoff.dispatchedAt === queueDispatchAt ? handoff : undefined
    // A queue delivery's dispatch ends only in settleTerminalHandoff.
    const completion = queueDispatchAt && tracked?.submitKey === undefined && (projection
      ? projection.foregroundCompletedSince(dispatchTime)
      : foregroundCompletedSince(metadata, dispatchTime))
    const recordedTurn = projection?.foregroundTurnRecordedSince(dispatchTime)
    const settled = projection && handoff
      ? await this.settleTerminalHandoff(sessionId, observed, handoff, projection, events, { readAt, version }) : undefined
    let status = settled?.status ?? loggedStatus
    let foregroundTurnActive = settled?.foregroundTurnActive ?? loggedForeground
    if (queueDispatchAt && this.store.queueDispatchAt(sessionId) === queueDispatchAt) {
      // An idle or interrupt row by itself is not evidence that a tracked
      // handoff began. Keep the text until it starts or the deadline expires.
      if (!unsettled && completion && (!projection || recordedTurn ||
          !this.store.hasTrackedTerminalHandoff(sessionId, queueDispatchAt))) {
        await this.store.clearQueueDispatch(sessionId, queueDispatchAt)
        status = loggedStatus
        foregroundTurnActive = loggedForeground
      } else {
        status = 'running'
        // The accepted terminal handoff can precede its foreground lifecycle log.
        foregroundTurnActive = true
      }
    }
    const activity = historyMessages
      .findLast(
        (message) =>
          message.role === 'activity' &&
          message.activityStatus === 'running',
      )
      ?.content.split('\n', 1)[0]
    if (
      this.activePrompts.has(sessionId) ||
      this.deletedSessionIds.has(sessionId) ||
      !this.store.has(sessionId)
    ) {
      return
    }
    const wasIdle = this.store.inspect(sessionId, (session) => session.status === 'idle') ?? false
    const updated = await this.store.replaceTranscript(
      sessionId,
      (session) => [
        ...historyMessages,
        ...session.messages.filter((message) => message.role === 'notice'),
      ].sort((left, right) => left.createdAt.localeCompare(right.createdAt)),
      status,
      activity,
      (session) => runtimeFromLog(
        external ? terminalLogBase(session.runtime) : session.runtime,
        this.modelPromptLimits,
      ),
      (session) => projection
        ? loggedCwd || session.cwd
        : workingDirectoryFromEvents(metadata, session.cwd),
      contextCwd,
      (session) => {
        const request = session.pendingUserInput
        const storedUserInput = !external || request?.requestId.startsWith('terminal:') ||
          request?.requestId.startsWith(TERMINAL_PLAN_REQUEST_PREFIX) ? request : undefined
        return storedUserInput || eventUserInput || null
      },
      queueDispatchAt,
      observed,
      foregroundTurnActive,
    )
    if (!updated || !this.store.isCurrentTranscript(sessionId, observed)) return
    if (!unsettled) {
      this.eventLogFingerprints.set(sessionId, fingerprint)
      this.eventLogVersions.set(sessionId, version)
    }
    if (this.liveTranscriptWatermarks.get(sessionId) === watermark) {
      this.liveTranscriptWatermarks.delete(sessionId)
    }
    this.publish(updated)
    // What follows can wait on a terminal, which says nothing about how
    // costly taking this session's changes in is.
    takeIn.endedAt = performance.now()
    const firstQueuedAt = updated.queuedPrompts?.[0]?.createdAt
    if (status === 'idle' && this.externalSessionIds.has(sessionId) && firstQueuedAt) {
      // A turn that handed its work to background agents ends before
      // they do, so the last agent finishing is the completion a prompt
      // queued behind them is waiting on.
      const latestCompletionAt = events.findLast((event, index) =>
        index >= (projection?.metadataStart ?? 0) && (isForegroundCompletionEvent(event) ||
          event.type === 'subagent.completed' || event.type === 'subagent.failed'))?.timestamp
      if (latestCompletionAt && Date.parse(latestCompletionAt) >= Date.parse(firstQueuedAt)) {
        // The turn holding the queue just ended: its head goes in now, not
        // when its wait for Copilot's prompt was next due to look.
        if (!wasIdle) this.clearTerminalQueueRetry(sessionId)
        await this.drainTerminalQueue(sessionId)
      }
    }
  }

  /**
   * What the log shows Copilot holding a queue delivery for: a root turn that
   * is open or waits on a card, or, for a Ctrl+Q one, live background agents,
   * or, with its turn over, only attached shells (#1127). Never the aggregate
   * status, which reads running for an agent idled without completing.
   */
  private terminalHandoffHeldBy(
    handoff: TerminalHandoff,
    projection: SessionEventProjection,
    events: readonly SessionEvent[],
  ): 'turn' | 'agents' | 'shells' | undefined {
    if (handoff.submitKey === undefined) return undefined
    if (projection.status() === 'waiting' || foregroundTurnOpen(events, projection.metadataStart)) return 'turn'
    if (handoff.submitKey !== 'queue') return undefined
    const work = attachedWork(projection)
    return !work.turnOver ? 'agents' : work.shellsRunning ? 'shells' : undefined
  }

  /** Records whether Copilot holds this handoff for its shells alone, and publishes a change. */
  private showTerminalHandoffShellHold(sessionId: string, handoffId: string, shells: boolean): void {
    const quiet = this.terminalHandoffQuiet.get(sessionId)
    const current = quiet?.id === handoffId ? quiet : undefined
    if ((current?.shells === true) === shells) return
    this.terminalHandoffQuiet.set(sessionId, current
      ? { ...current, shells }
      : { id: handoffId, since: performance.now(), held: true, paneHeld: false, shells })
    const session = this.store.get(sessionId)
    if (session) this.publish(session)
  }

  /**
   * The one place a handoff's outcome is recorded, for every path that reads
   * the log (changed, unchanged, under the watermark, after a restart). A
   * queue delivery ends with its handoff and dispatch together: finished, the
   * session is what the log says and the queue goes on; dropped or expired, as
   * `expireTerminalHandoff` says. A restart ends the turn it started, and sets
   * the session idle and wakes its queue itself.
   *
   * A recheck is dropped only once what it waited for is written: a write
   * that fails keeps one due a poll later, so even an unchanged log is read
   * again.
   */
  private async settleTerminalHandoff(
    sessionId: string,
    observed: TranscriptObservation,
    handoff: TerminalHandoff,
    projection: SessionEventProjection,
    events: readonly SessionEvent[],
    // `readAt`: when the read of `events` began, in monotonic time; `version`: the log's version it read.
    // `ownerGone`: its terminal is gone, and the log as it stands decides.
    options: { ownerGone?: boolean; readAt?: number; version?: string } = {},
  ): Promise<SessionDetail | undefined> {
    if (this.store.terminalQueueDispatch(sessionId)) return
    try {
      return await this.settleTerminalHandoffOnce(sessionId, observed, handoff, projection, events, options)
    } catch (error) {
      this.terminalHandoffRechecks.set(sessionId, performance.now() + TRANSCRIPT_POLL_MS)
      throw error
    }
  }

  private async settleTerminalHandoffOnce(
    sessionId: string,
    observed: TranscriptObservation,
    handoff: TerminalHandoff,
    projection: SessionEventProjection,
    events: readonly SessionEvent[],
    { ownerGone = false, readAt = performance.now(), version }: {
      ownerGone?: boolean; readAt?: number; version?: string
    },
  ): Promise<SessionDetail | undefined> {
    const settled = (detail?: SessionDetail) => {
      this.terminalHandoffRechecks.delete(sessionId)
      this.terminalDropsSeen.delete(sessionId)
      this.terminalHandoffQuiet.delete(sessionId)
      return detail
    }
    if (handoffStarted(projection, handoff, events)) {
      this.showTerminalHandoffShellHold(sessionId, handoff.id, false)
      if (handoff.submitKey === undefined) {
        await this.store.acknowledgeTerminalHandoff(sessionId, handoff.id, observed)
        return settled()
      }
      // A queue delivery's handoff lasts until the turn its message started
      // ends. Its start is kept, as the log's window can move past its message.
      if (!ownerGone && !handoffFinished(projection, handoff, events)) {
        const outcome = deliveryOutcome(projection, handoff, events)
        if (handoff.startedEventId === undefined && outcome?.kind === 'started' && outcome.id) {
          await this.store.confirmTerminalHandoffStart(sessionId, handoff.id, outcome.id)
        }
        // An unchanged log is read again a start timeout later; a changed one at once.
        this.terminalHandoffRechecks.set(sessionId, performance.now() + TERMINAL_HANDOFF_START_TIMEOUT_MS)
        return
      }
      const finished = await this.store.acknowledgeTerminalHandoff(sessionId, handoff.id, observed, {
        endDispatch: true,
        logged: {
          status: projection.status(), foregroundTurnActive: foregroundTurnOpen(events, projection.metadataStart),
        },
      })
      settled()
      if (finished) {
        this.publish(finished)
        if (!ownerGone) this.wakeTerminalQueue(sessionId)
      }
      return finished
    }
    const outcome = deliveryOutcome(projection, handoff, events)
    const heldBy = this.terminalHandoffHeldBy(handoff, projection, events)
    // A question or permission open in the log holds it, not the shells; this
    // publish can run before the sync has stored that input on the session.
    this.showTerminalHandoffShellHold(sessionId, handoff.id, !ownerGone && outcome?.kind !== 'dropped' &&
      handoff.startedEventId === undefined && heldBy === 'shells' &&
      projection.pendingUserInput() === undefined && projection.terminalPermissionRequestIds().length === 0)
    if (ownerGone) {
      // Its process and queue went with the terminal: nothing can start it
      // now. Not sent only if the log shows a stop or the process ending after
      // its key; otherwise its delivery is uncertain.
      const dropped = outcome?.kind === 'dropped'
        ? { status: projection.status(), foregroundTurnActive: foregroundTurnOpen(events, projection.metadataStart) }
        : undefined
      const expired = settled(await this.store.expireTerminalHandoff(sessionId, handoff.id, observed, { ownerGone: true, dropped }))
      if (expired) this.publish(expired)
      return expired
    }
    if (outcome?.kind === 'dropped' && !outcome.ended) {
      // An abort, or a resume of the process typed into, decides only on a
      // read begun the settle wait, in monotonic time, after it was first
      // read; the wall clock can step. The process ending decides at once: no
      // message of ours can follow it.
      const key = `${handoff.id}\n${outcome.id ?? outcome.index}`
      const seen = this.terminalDropsSeen.get(sessionId)
      const firstReadAt = seen?.key === key ? seen.at : performance.now()
      if (seen?.key !== key) this.terminalDropsSeen.set(sessionId, { key, at: firstReadAt })
      const left = firstReadAt + TERMINAL_DROP_SETTLE_MS - readAt
      if (left > 0) {
        // Undecided: the next pass reads the log again then.
        this.terminalHandoffRechecks.set(sessionId, performance.now() + left)
        return
      }
    }
    if (outcome?.kind !== 'dropped') {
      // It expires once nothing was seen holding it for a start timeout of
      // monotonic time: from the first look, from the last pass that saw the
      // log or the pane hold it, or from the first pass or look that saw
      // that hold gone. An unchanged log is read again when that is due.
      const now = performance.now()
      const same = this.terminalHandoffQuiet.get(sessionId)
      const quiet = same?.id === handoff.id ? same : undefined
      const held = heldBy !== undefined
      const since = !quiet || held || quiet.held ? now : quiet.since
      this.terminalHandoffQuiet.set(sessionId, {
        id: handoff.id, since, held, paneHeld: !held && quiet?.paneHeld === true, shells: quiet?.shells,
      })
      if (now < since + TERMINAL_HANDOFF_START_TIMEOUT_MS) {
        this.terminalHandoffRechecks.set(sessionId, since + TERMINAL_HANDOFF_START_TIMEOUT_MS)
        return
      }
    }
    if (handoff.submitKey === 'queue' && outcome?.kind !== 'dropped') {
      // Copilot can hold a Ctrl+Q delivery behind work the log no longer
      // shows, as a background task whose start left its window. Before it
      // expires, the pane is looked at, at most once a start timeout.
      const recheck = this.terminalHandoffRechecks.get(sessionId)
      if (recheck !== undefined && performance.now() < recheck) return
      const pane = await this.terminalController.capture?.(sessionId).catch(() => undefined)
      const paneHeld = pane !== undefined && terminalHoldsQueuedText(pane)
      // Only a pane read with a live prompt and no held work expires it: one
      // that can't be read, or a blank repaint, says nothing. The first such
      // look after one that saw work held only starts the timeout again.
      const restarted = this.terminalHandoffQuiet.get(sessionId)?.paneHeld === true
      if (paneHeld || (pane !== undefined && restarted && terminalInputReady(pane, true))) {
        this.terminalHandoffQuiet.set(sessionId, { id: handoff.id, since: performance.now(), held: false, paneHeld, shells: false })
      }
      if (pane === undefined || paneHeld || restarted || !terminalInputReady(pane, true)) {
        this.terminalHandoffRechecks.set(sessionId, performance.now() + TERMINAL_HANDOFF_START_TIMEOUT_MS)
        return
      }
    }
    // A log changed since `events` were read can hold its message: the next
    // pass reads it before anything expires.
    if ((await this.sessionEventVersion(sessionId)) !== version) {
      this.terminalHandoffRechecks.set(sessionId, performance.now())
      return
    }
    // A busy-pane handoff may have joined an earlier real turn. Only
    // post-handoff evidence, not an old running log, can keep it active.
    const keepForeground = handoff.workingAtSubmit === true && projection.status() === 'running' &&
      (handoff.precedingDispatchAt === undefined ||
        projection.foregroundTurnRecordedSince(Date.parse(handoff.precedingDispatchAt)))
    // Dropped: the session is what the log says now.
    const dropped = outcome?.kind === 'dropped'
      ? { status: projection.status(), foregroundTurnActive: foregroundTurnOpen(events, projection.metadataStart) }
      : undefined
    const expired = settled(await this.store.expireTerminalHandoff(sessionId, handoff.id, observed, { keepForeground, dropped }))
    if (expired) this.publish(expired)
    // Copilot dropped it with the turn it waited behind: nothing holds the queue.
    if (expired && dropped) this.wakeTerminalQueue(sessionId)
    return expired
  }

  /**
   * Settles a delivery whose key was pressed and whose terminal a fresh look
   * finds gone, before the session is marked interrupted, which nothing
   * settles afterwards. A log that can't be read leaves it uncertain.
   */
  private async settleOwnerlessHandoff(sessionId: string): Promise<void> {
    const handoff = this.store.terminalHandoff(sessionId)
    if (handoff?.submitKey === undefined) return
    if (await this.terminalController.has(sessionId).catch(() => true)) return
    const observed = this.store.observeTranscript(sessionId)
    let events: SessionEvent[]
    try {
      events = await this.sessionEventReader(sessionId)
    } catch {
      this.terminalHandoffRechecks.delete(sessionId)
      this.terminalDropsSeen.delete(sessionId)
      this.terminalHandoffQuiet.delete(sessionId)
      // Its start was seen: it ran, whatever ended it.
      const settled = handoff.startedEventId !== undefined
        ? this.store.acknowledgeTerminalHandoff(sessionId, handoff.id, observed, { endDispatch: true })
        : this.store.expireTerminalHandoff(sessionId, handoff.id, observed, { ownerGone: true })
      const detail = await settled.catch((error: unknown) => this.publishError(sessionId, error))
      if (detail) this.publish(detail)
      return
    }
    await this.settleTerminalHandoff(sessionId, observed, handoff, this.eventProjection(sessionId, events), events, {
      ownerGone: true,
    }).catch((error: unknown) => this.publishError(sessionId, error))
  }

  /**
   * The notice is only true while the terminal that painted it is running.
   * Once discovery drops the session nothing polls it again, so a stale offer
   * would otherwise stay on screen until the terminal came back.
   */
  private async clearUpdateNoticeForExited(
    previouslyExternal: Set<string>,
    isCurrent: () => boolean = () => true,
  ): Promise<void> {
    for (const sessionId of previouslyExternal) {
      if (!isCurrent()) return
      if (this.externalSessionIds.has(sessionId) || this.isTerminalRecoveryPending(sessionId)) {
        continue
      }
      this.terminalUpdateChecks.delete(sessionId)
      if (!this.store.get(sessionId)) {
        continue
      }
      const updated = await this.store.updateIf(sessionId, (session) => {
        if (!isCurrent() || this.isTerminalRecoveryPending(sessionId)) return false
        if (session.runtime?.updateAvailable === undefined) {
          return false
        }
        session.runtime = { ...session.runtime, updateAvailable: undefined }
        return true
      })
      if (updated) this.publish(updated)
    }
  }

  /**
   * Mirrors the update the CLI is advertising in its own status bar, so a
   * session supervised from the web is not the only place the recommendation
   * is invisible. The CLI checks rarely, so this does too.
   */
  private async syncTerminalUpdateNotice(sessionId: string): Promise<void> {
    if (!this.terminalController.updateNotice) {
      return
    }
    if (!this.store.has(sessionId) || this.deletedSessionIds.has(sessionId)) {
      return
    }
    const now = Date.now()
    const lastCheck = this.terminalUpdateChecks.get(sessionId) || 0
    if (now - lastCheck < 60_000) {
      return
    }
    this.terminalUpdateChecks.set(sessionId, now)
    const updateAvailable = await this.terminalController
      .updateNotice(sessionId)
      .catch(() => undefined)
    try {
      const updated = await this.store.updateIf(sessionId, (session) => {
        if (session.runtime?.updateAvailable === updateAvailable) {
          return false
        }
        session.runtime = { ...session.runtime, updateAvailable }
        return true
      })
      if (updated) this.publish(updated)
    } catch (error) {
      if (this.terminalUpdateChecks.get(sessionId) === now) {
        this.terminalUpdateChecks.delete(sessionId)
      }
      throw error
    }
  }

  /**
   * An ask-user request only reaches the UI through a transcript sync, but the
   * agent stops writing events while it waits for the answer. Every sync
   * short-circuit therefore ends here, so a request recovered from the event
   * log cannot stay invisible while the session waits forever.
   */
  private async recoverHiddenUserInput(
    sessionId: string,
    events?: SessionEvent[],
  ): Promise<void> {
    if (
      this.activePrompts.has(sessionId) ||
      this.deletedSessionIds.has(sessionId) ||
      !this.store.inspect(sessionId, (session) =>
        !session.pendingUserInput &&
        !session.pendingPermission &&
        this.hasUnansweredUserInputRow(session))
    ) {
      return
    }
    const observed = this.observeTranscript(sessionId)
    const now = Date.now()
    const answered = this.answeredPersistedInputs.get(sessionId)
    if (answered && answered.expiresAt <= now) {
      this.answeredPersistedInputs.delete(sessionId)
    }
    const log = events || (await this.sessionEventReader(sessionId))
    const pending = this.externalSessionIds.has(sessionId)
      ? this.eventProjection(sessionId, log).pendingUserInput()
      : pendingUserInputFromEvents(this.liveForkEvents(sessionId, log))
    if (
      !pending ||
      this.answeredPersistedInputs.get(sessionId)?.requestId ===
        pending.requestId
    ) {
      return
    }
    const updated = await this.store.updateTranscriptIfCurrent(sessionId, observed, (session) => {
      if (session.pendingUserInput || session.pendingPermission) {
        return false
      }
      session.pendingUserInput = pending
      session.status = 'waiting'
      session.activity = pending.question
      return true
    })
    if (updated) this.publish(updated)
  }

  private observeTranscript(sessionId: string): TranscriptObservation {
    return this.store.observeTranscript(sessionId, () =>
      !this.stopped && !this.activePrompts.has(sessionId) &&
      !this.deletedSessionIds.has(sessionId) && !this.admissions.protectsTranscript(sessionId))
  }

  /**
   * Reads the newest running tool row only: an ask-user request that reached
   * the transcript but not the session keeps this cheap for every other poll.
   */
  private hasUnansweredUserInputRow(stored: Pick<SessionDetail, 'messages'>): boolean {
    for (let index = stored.messages.length - 1; index >= 0; index -= 1) {
      const message = stored.messages[index]
      if (
        message?.role !== 'activity' ||
        message.activityStatus !== 'running'
      ) {
        continue
      }
      return message.content.startsWith('Ask User')
    }
    return false
  }

  /**
   * Whether the agent has already recorded this tool call as finished. A
   * request answered or cancelled in an attached terminal completes there, so
   * this is what tells a reply that it is answering a prompt the agent has
   * stopped waiting on.
   */
  private async isToolCallComplete(
    sessionId: string,
    toolCallId: string,
  ): Promise<boolean> {
    const events = await this.sessionEventReader(sessionId).catch(() => [])
    return events.some(
      (event) =>
        event.type === 'tool.execution_complete' &&
        !event.agentId &&
        stringValue(recordValue(event.data).toolCallId) === toolCallId,
    )
  }

  /**
   * Waits for the agent to record the prompt as finished, so the answer that
   * follows is typed at the prompt instead of into the closing form. A reply
   * deadline ends the wait early, after one last look.
   */
  private async waitForToolCompletion(
    sessionId: string,
    toolCallId: string,
    deadline = Infinity,
  ): Promise<boolean> {
    for (let attempt = 0; attempt < 20; attempt += 1) {
      const wait = Math.min(150, deadline - Date.now())
      if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait))
      if (await this.isToolCallComplete(sessionId, toolCallId)) {
        return true
      }
      if (Date.now() >= deadline) return false
    }
    return false
  }

  private async syncTerminalUserInput(sessionId: string, logChanged = false): Promise<void> {
    if (
      !this.terminalController.pendingUserInput &&
      !this.terminalController.pendingPermission &&
      !this.terminalController.pendingPlanApproval
    ) {
      return
    }
    // Polled for every terminal session, so only which requests are pending
    // is read, not a copy of the session and its whole transcript.
    const stored = this.store.inspect(sessionId, (session) => ({
      waiting: Boolean(session.pendingUserInput || session.pendingPermission),
      status: session.status,
      permissionId: session.pendingPermission?.requestId,
      eventBacked: session.pendingPermission && isEventBackedTerminalPermission(session.pendingPermission),
      terminalOnly: session.pendingPermission?.answerInTerminal,
      userInputId: session.pendingUserInput?.requestId,
      planMode: session.runtime?.mode === 'plan',
    }))
    if (!stored || this.deletedSessionIds.has(sessionId)) {
      return
    }
    if (logChanged && this.store.terminalPlanDelivery(sessionId)) {
      await this.observeTerminalPlan(sessionId, true)
    }
    const now = Date.now()
    const lastCheck = this.terminalUserInputChecks.get(sessionId) || 0
    if (
      !stored.waiting &&
      now - lastCheck < 2_000
    ) {
      return
    }
    this.terminalUserInputChecks.set(sessionId, now)
    let requests: Promise<TerminalApprovalRequest[]> | undefined
    const readApprovals = () => requests ??= this.terminalApprovalRequests(sessionId)
    const livePermission = await this.terminalController.pendingPermission?.(sessionId, readApprovals).catch(async (error: unknown) => {
      if ((await readApprovals()).some((request) => 'permissionRequest' in request && !request.completed)) return undefined
      throw error
    })
    const currentEventReply = () => {
      const reply = this.answeredTerminalPermissions.get(sessionId)
      return stored.eventBacked && reply?.requestId === stored.permissionId ? reply : undefined
    }
    const inFlight = currentEventReply()
    if (inFlight) {
      // Capture above even while holding the old card: a brief composer
      // repaint can prove the next identical request is not the old frame.
      const providerRequestId = inFlight.reconcilingProviderRequestId
      if (!providerRequestId || !await this.terminalPermissionCompletion(sessionId, providerRequestId)) return
      await this.settleTerminalApproval(sessionId, inFlight, providerRequestId)
      if (this.answeredTerminalPermissions.get(sessionId) === inFlight) this.answeredTerminalPermissions.delete(sessionId)
      return
    }
    let permission = livePermission
    const verified = permission && (isEventBackedTerminalPermission(permission) ||
      isTerminalFolderTrustPermission(permission) || permission.options[0]?.name === 'Resume anyway')
    if (!verified && (requests || stored.waiting || stored.status === 'waiting' || logChanged)) {
      for (const request of await readApprovals()) {
        if (!('permissionRequest' in request)) continue
        const notice = terminalOnlyApproval(request)
        if (notice) {
          permission = notice
          break
        }
      }
    }
    if (permission) {
      const answered = this.answeredTerminalPermissions.get(sessionId)
      if (answered && answered.expiresAt <= now) {
        this.answeredTerminalPermissions.delete(sessionId)
      } else if (answered?.requestId === permission.requestId) {
        return
      }
      if (stored.permissionId === permission.requestId && stored.terminalOnly === permission.answerInTerminal) {
        return
      }
      const updated = await this.store.updateIf(sessionId, (session) => {
        if (session.pendingPermission?.requestId !== stored.permissionId || currentEventReply()) return false
        session.pendingPermission = permission
        session.pendingUserInput = undefined
        session.status = 'waiting'
        session.activity = permissionActivity(permission)
        return true
      })
      if (updated) this.publish(updated)
      return
    }
    if (
      stored.permissionId?.startsWith('terminal-permission:')
    ) {
      const permissionStillPending = stored.eventBacked &&
        (await readApprovals()).some((request) => !request.completed)
      const continuation = permissionStillPending
        ? { status: 'waiting' as const }
        : await this.terminalContinuationState(sessionId, this.answeredTerminalPermissions.get(sessionId)?.repliedAt)
      const updated = await this.store.updateIf(sessionId, (session) => {
        const permission = session.pendingPermission
        if (!permission || permission.requestId !== stored.permissionId || currentEventReply()) return false
        // While an explicit trust answer is settling, only that answer can
        // clear the card and release or discard the messages it holds.
        if (isTerminalFolderTrustPermission(permission) &&
            this.terminalAdmissionOperations.has(sessionId) &&
            this.answeredTerminalPermissions.get(sessionId)?.requestId === permission.requestId) return false
        session.pendingPermission = undefined
        session.status = continuation.status
        session.activity = continuation.activity
        return true
      })
      if (updated) this.publish(updated)
    }
    const answered = this.answeredTerminalInputs.get(sessionId)
    if (answered && answered.expiresAt <= now) this.answeredTerminalInputs.delete(sessionId)
    const wasPlan = stored.userInputId?.startsWith(TERMINAL_PLAN_REQUEST_PREFIX)
    const livePlan = wasPlan || stored.planMode || stored.waiting || stored.status === 'running' || logChanged
      ? await this.terminalController.pendingPlanApproval?.(sessionId, () => this.observeTerminalPlan(sessionId))
      : undefined
    const pending = livePlan?.card ?? await this.terminalController.pendingUserInput?.(
      sessionId, this.eventProjections.get(sessionId)?.pendingUserInput(),
      stored.userInputId, answered && answered.expiresAt > now ? answered.requestId : undefined,
    )
    const stillObserved = (session: SessionDetail) => {
      const latestReply = this.answeredTerminalInputs.get(sessionId)
      return !session.pendingPermission && session.pendingUserInput?.requestId === stored.userInputId &&
        !(latestReply && latestReply.expiresAt > Date.now() &&
          (latestReply.requestId === stored.userInputId || latestReply.requestId === pending?.requestId))
    }
    if (pending) {
      if (answered && answered.expiresAt > now && answered.requestId === pending.requestId) {
        return
      }
      if (!pending.planApproval && stored.userInputId === pending.requestId) {
        return
      }
      const updated = await this.store.updateIf(sessionId, (session) => {
        if (!stillObserved(session) || isDeepStrictEqual(session.pendingUserInput, pending)) return false
        if (livePlan?.nativeId) {
          const delivery = session.terminalPlanDeliveries?.find((entry) => entry.nativeId === livePlan.nativeId)
          const state = pending.planApproval?.terminalState
          if (delivery ? state !== delivery.state : state === 'submitted' || state === 'uncertain') return false
        }
        session.pendingUserInput = pending
        session.status = 'waiting'
        session.activity = pending.question
        return true
      })
      if (updated) this.publish(updated)
      return
    }
    if (wasPlan || stored.userInputId?.startsWith('terminal:')) {
      const continuation = await this.terminalContinuationState(
        sessionId,
        this.answeredTerminalInputs.get(sessionId)?.repliedAt,
      )
      const updated = await this.store.updateIf(sessionId, (session) => {
        if (!stillObserved(session)) return false
        session.pendingUserInput = undefined
        session.status = continuation.status
        session.activity = continuation.activity
        return true
      })
      if (updated) this.publish(updated)
    }
  }

  private async observeTerminalPlan(sessionId: string, reclaim = false): Promise<TerminalPlanObservation> {
    const events = this.liveForkEvents(sessionId, await this.sessionEventReader(sessionId))
    const completed = new Set<string>()
    const completedInLatestTurn = new Map<string, TerminalPlanRequest | undefined>()
    const priorPlans = new Set<string>()
    let active: TerminalPlanRequest | undefined
    let latestTurn = true
    let currentTurn = true
    let terminalEnded = false
    let ambiguous = false
    for (let index = events.length - 1; index >= Math.max(0, events.length - 256); index -= 1) {
      const event = events[index]
      if (event.checkpoint || eventAgentId(event)) continue
      if (event.type === 'session.start' || event.type === 'session.resume') break
      if (isForegroundCompletionEvent(event)) {
        if (currentTurn) terminalEnded = !active
        currentTurn = false
      }
      if (event.type === 'assistant.turn_start') {
        latestTurn = false
        if (!currentTurn && priorPlans.size) break
        currentTurn = false
      }
      if (event.type === 'exit_plan_mode.completed') {
        completed.add(event.data.requestId)
        if (latestTurn) completedInLatestTurn.set(event.data.requestId, undefined)
      }
      if (event.type !== 'exit_plan_mode.requested') continue
      const { requestId, planContent, actions } = event.data
      if (typeof requestId !== 'string' || !requestId.trim() || requestId.length > 256 ||
          typeof planContent !== 'string' || Buffer.byteLength(planContent) > 256 * 1024 || !Array.isArray(actions)) {
        if (currentTurn) ambiguous = true
        continue
      }
      if (completedInLatestTurn.has(requestId)) {
        completedInLatestTurn.set(requestId, { id: requestId, markdown: planContent, actions })
      }
      if (!currentTurn || completed.has(requestId)) {
        priorPlans.add(planContent.trimEnd())
      } else if (active && active.id !== requestId) {
        ambiguous = true
      } else if (!active) {
        if (verifiedPlanMarkdown(planContent)) active = { id: requestId, markdown: planContent, actions }
        else ambiguous = true
      }
    }
    if (ambiguous) active = undefined
    if (reclaim) {
      if (this.store.terminalPlanDeliveryLimitReached(sessionId)) {
        // A confirmed request can be older than the pane-matching window.
        // Search the owned journal only at capacity and only on a changed log.
        for (const event of events) {
          if (event.type === 'exit_plan_mode.completed' && !event.checkpoint && !eventAgentId(event)) {
            completed.add(event.data.requestId)
          }
        }
      }
      if (active) completed.delete(active.id)
      await this.store.reclaimTerminalPlanDeliveries(sessionId, completed)
    }
    return {
      active, priorPlans: [...priorPlans], completedInLatestTurn, terminalEnded,
      delivery: this.store.terminalPlanDelivery(sessionId, active?.id),
      deliveryLimitReached: this.store.terminalPlanDeliveryLimitReached(sessionId),
    }
  }

  private async terminalApprovalRequests(sessionId: string): Promise<TerminalApprovalRequest[]> {
    const events = this.liveForkEvents(sessionId, await this.sessionEventReader(sessionId))
    const seen = new Set<string>()
    const completed = new Set<string>()
    const requests: TerminalApprovalRequest[] = []
    for (let index = events.length - 1; index >= 0; index -= 1) {
      const event = events[index]
      if (event.type === 'session.start' || event.type === 'session.resume' || isForegroundCompletionEvent(event)) break
      if (event.type !== 'permission.requested' && event.type !== 'permission.completed') continue
      const { requestId } = event.data
      if (!requestId) continue
      if (event.type === 'permission.completed') {
        completed.add(requestId)
        continue
      }
      if (seen.has(requestId)) continue
      seen.add(requestId)
      if (event.data.resolvedByHook) continue
      const request = event.data.permissionRequest
      if (request?.kind === 'mcp' && request.toolName && request.serverName) {
        requests.push({ ...request, requestId, completed: completed.has(requestId) })
      } else if (terminalApprovalPresentation(event.data)) {
        requests.push({ ...event.data, completed: completed.has(requestId) })
      }
    }
    return requests
  }

  private async terminalContinuationState(
    sessionId: string,
    since?: string,
  ): Promise<{ status: SessionStatus; activity?: string }> {
    try {
      const events = this.liveForkEvents(sessionId, await this.sessionEventReader(sessionId))
      const relevant = since
        ? events.filter(
            (event) =>
              Date.parse(event.timestamp) >= Date.parse(since),
          )
        : events
      const hasLifecycleEvent = relevant.some(isForegroundLifecycleEvent)
      if (!hasLifecycleEvent) {
        const hasBackgroundTaskActivity =
          relevant.some(isBackgroundTaskEvent) ||
          backgroundTasksFromEvents(relevant, { assumeBackground: true, limit: Infinity }).some(
            (task) => task.executionMode === 'background',
          )
        if (
          hasBackgroundTaskActivity &&
          events.some(isForegroundLifecycleEvent)
        ) {
          // Background work can keep the session running after the turn that
          // launched it ended. That is the agents' own state rather than a
          // continuation of the turn just answered, so no activity is shown.
          return { status: statusFromEvents(events) }
        }
        return { status: 'running', activity: 'Continuing' }
      }
      const status = statusFromEvents(relevant)
      if (status === 'waiting' || status === 'running') {
        return { status: 'running', activity: 'Continuing' }
      }
      return { status }
    } catch (error) {
      console.warn('Unable to derive terminal continuation state:', error)
      return { status: 'running', activity: 'Continuing' }
    }
  }

  private async syncExternalWorkspace(sessionId: string): Promise<void> {
    const version = await this.workspaceVersion(sessionId)
    if (!version || this.workspaceVersions.get(sessionId) === version) {
      return
    }
    const metadata = await this.workspaceReader(sessionId)
    if (!metadata || this.deletedSessionIds.has(sessionId)) {
      return
    }
    if (!this.store.get(sessionId)) {
      return
    }
    const updated = await this.store.syncWorkspaceMetadata(sessionId, metadata)
    this.workspaceVersions.set(sessionId, version)
    this.publish(updated)
    if (metadata.title && this.terminalController.rename) {
      await this.terminalController
        .rename(sessionId, updated.title)
        .catch((error: unknown) => this.publishError(sessionId, error))
    }
  }

  private hasRunningSdkBackgroundAgent(sessionId: string): boolean {
    const owner = this.sessions.get(sessionId)
    return owner !== undefined && this.runningSdkBackgroundAgents.has(owner)
  }

  private deferSdkDrainWhileRosterUnresolved(sessionId: string): boolean {
    const owner = this.sessions.get(sessionId)
    if (!owner || !this.unresolvedSdkBackgroundRosters.has(owner)) return false
    this.sdkQueuesAwaitingRoster.add(owner)
    if (!this.backgroundTaskSyncs.get(sessionId)?.rosterPending) this.retrySdkBackgroundRoster(sessionId, owner)
    return true
  }

  private clearSdkRosterRetry(sessionId: string): void {
    clearTimeout(this.sdkRosterRetries.get(sessionId)?.timer)
    this.sdkRosterRetries.delete(sessionId)
  }

  private retrySdkBackgroundRoster(sessionId: string, owner: CopilotSessionLike): void {
    const ownerGeneration = this.sdkOwnerGenerations.get(sessionId)
    const generation = this.backgroundTaskGenerations.get(sessionId)
    const needsRoster = () =>
      !this.stopped && !this.deletingSessions.has(sessionId) &&
      !this.externalSessionIds.has(sessionId) &&
      this.sessions.get(sessionId) === owner &&
      this.sdkOwnerGenerations.get(sessionId) === ownerGeneration &&
      this.backgroundTaskGenerations.get(sessionId) === generation &&
      this.store.inspect(sessionId, (session) => Boolean(
        session.queuedPrompts?.length ||
        (session.queuedDispatch?.state === 'dispatching' &&
          this.queuedDispatches.isActive(sessionId, session.queuedDispatch.attemptId)),
      ))
    if (!needsRoster()) return
    let retry = this.sdkRosterRetries.get(sessionId)
    if (retry?.owner !== owner) {
      this.clearSdkRosterRetry(sessionId)
      retry = { owner, delay: SDK_ROSTER_RETRY_MS }
      this.sdkRosterRetries.set(sessionId, retry)
    }
    if (retry.timer) return
    const delay = retry.delay
    retry.delay = Math.min(delay * 2, SDK_ROSTER_RETRY_MAX_MS)
    const retryState = retry
    retry.timer = setTimeout(() => {
      if (this.sdkRosterRetries.get(sessionId) !== retryState) return
      retryState.timer = undefined
      if (!needsRoster()) {
        this.clearSdkRosterRetry(sessionId)
        return
      }
      void this.syncBackgroundTasks(sessionId, owner).catch(() => undefined)
    }, delay)
    retry.timer.unref()
  }

  private syncBackgroundTasks(
    sessionId: string,
    sdkSession = this.sessions.get(sessionId),
    sync = this.syncSdkBackgroundRoster(sessionId, sdkSession),
  ): Promise<BackgroundTaskSnapshot> {
    if (sync.panel) return sync.panel
    const refreshPanel = async (): Promise<BackgroundTaskSnapshot> => {
      try {
        // Keep one progress batch in flight. If a newer roster answered
        // meanwhile, discard the older panel result and hydrate only the latest.
        for (;;) {
          const requested = sync.roster
          try {
            const { listed, owns } = await requested
            if (sync.roster !== requested) continue
            if (!owns()) return this.backgroundTaskTracker.get(sessionId)
            const snapshot = await this.readBackgroundTaskPanel(
              sessionId, sdkSession, listed, () => owns() && sync.roster === requested,
            )
            if (sync.roster === requested) return snapshot
          } catch (error) {
            if (sync.roster === requested) throw error
          }
        }
      } finally {
        sync.panel = undefined
        this.clearIdleBackgroundTaskSync(sessionId, sync)
      }
    }
    sync.panel = Promise.resolve().then(refreshPanel)
    return sync.panel
  }

  private clearIdleBackgroundTaskSync(sessionId: string, sync: SdkBackgroundTaskSync): void {
    if (!sync.rosterPending && !sync.panel && this.backgroundTaskSyncs.get(sessionId) === sync) {
      this.backgroundTaskSyncs.delete(sessionId)
      this.backgroundTaskResyncNeeded.delete(sessionId)
    }
  }

  private syncSdkBackgroundRoster(
    sessionId: string,
    sdkSession: CopilotSessionLike | undefined,
    { wakeQueue = true, replayRoster = false }: { wakeQueue?: boolean; replayRoster?: boolean } = {},
  ): SdkBackgroundTaskSync {
    const current = this.backgroundTaskSyncs.get(sessionId)
    const existing = current?.owner === sdkSession ? current : undefined
    if (existing?.rosterPending) {
      this.backgroundTaskResyncNeeded.add(sessionId)
      existing.replayRoster ||= replayRoster
      return existing
    }
    const generation = this.backgroundTaskGenerations.get(sessionId) ?? 0
    const ownerGeneration = this.sdkOwnerGenerations.get(sessionId)
    if (sdkSession?.rpc.tasks?.list && this.sessions.get(sessionId) === sdkSession) {
      this.unresolvedSdkBackgroundRosters.add(sdkSession)
      const retry = this.sdkRosterRetries.get(sessionId)
      if (retry?.timer && retry.owner === sdkSession) {
        clearTimeout(retry.timer)
        retry.timer = undefined
      }
    }
    const refresh = async (): Promise<SdkBackgroundTaskRoster> => {
      let listed: CopilotTaskInfo[] | undefined
      let runningAgent = false
      // Reads are coalesced, so a whole run of an agent can begin and end
      // inside one sync. Whether anything was seen running is carried across
      // the loop: judging it by the state this sync opened on missed a turn
      // that started and finished within it, and the prompt queued behind
      // that agent was never woken.
      let sawRunning = this.hasRunningSdkBackgroundAgent(sessionId)
      // Everything this sync does belongs to the runtime it opened on. Once
      // that runtime is replaced it stops reading, stops answering, and stops
      // taking the resync request the sync that replaced it is waiting on.
      const owns = () =>
        (this.backgroundTaskGenerations.get(sessionId) ?? 0) === generation &&
        this.sessions.get(sessionId) === sdkSession &&
        this.sdkOwnerGenerations.get(sessionId) === ownerGeneration
      for (;;) {
        if (!owns()) return { listed: undefined, owns }
        this.backgroundTaskResyncNeeded.delete(sessionId)
        try {
          listed = await this.readSdkBackgroundRoster(sdkSession)
        } catch (error) {
          if (owns()) {
            if (this.backgroundTaskResyncNeeded.has(sessionId)) continue
            sync.rosterPending = false
            if (sdkSession) this.retrySdkBackgroundRoster(sessionId, sdkSession)
          }
          throw error
        }
        if (!owns()) return { listed: undefined, owns }
        runningAgent = listed?.some((task) =>
          task.type === 'agent' && task.status === 'running' && task.executionMode === 'background') ?? false
        if (runningAgent && sdkSession) this.runningSdkBackgroundAgents.add(sdkSession)
        sawRunning ||= runningAgent
        if (!this.backgroundTaskResyncNeeded.has(sessionId)) break
      }
      // Only the final roster settles delivery. Panel progress must not delay
      // either delivery or the next roster read.
      sync.rosterPending = false
      this.clearSdkRosterRetry(sessionId)
      if (sdkSession) this.unresolvedSdkBackgroundRosters.delete(sdkSession)
      if (!runningAgent && sdkSession) {
        this.runningSdkBackgroundAgents.delete(sdkSession)
        const deferred = wakeQueue && this.sdkQueuesAwaitingRoster.delete(sdkSession)
        if (!wakeQueue && sawRunning) this.sdkQueuesAwaitingRoster.add(sdkSession)
        if (!this.externalSessionIds.has(sessionId) && wakeQueue && (sawRunning || deferred)) {
          this.wakeSdkQueue(sessionId)
        }
      }
      if (listed !== undefined) {
        // An explicit read may be from a socket that missed the last publication.
        // Replay the roster with the last good panel while progress is still pending.
        const snapshot = this.backgroundTaskTracker.reportSdkRoster(sessionId, runningAgent, sync.replayRoster)
        if (snapshot) this.publishBackgroundTasks(sessionId, snapshot)
      }
      return { listed, owns }
    }
    const roster = Promise.resolve().then(refresh).finally(() => {
      if (sync.roster !== roster) return
      sync.rosterPending = false
      this.clearIdleBackgroundTaskSync(sessionId, sync)
    })
    // The panel may still be reading progress when this roster fails.
    void roster.catch(() => undefined)
    const sync: SdkBackgroundTaskSync = existing ?? { owner: sdkSession, roster, rosterPending: true, replayRoster }
    sync.roster = roster
    sync.rosterPending = true
    sync.replayRoster = replayRoster
    this.backgroundTaskSyncs.set(sessionId, sync)
    return sync
  }

  private async readSdkBackgroundRoster(
    sdkSession: CopilotSessionLike | undefined,
  ): Promise<CopilotTaskInfo[] | undefined> {
    const tasks = sdkSession?.rpc.tasks
    if (!tasks?.list) return undefined

    try {
      await tasks.refresh?.()
    } catch (error) {
      if (!isUnsupportedBackgroundTaskError(error)) {
        throw error
      }
    }

    try {
      return (await tasks.list()).tasks.filter(isBackgroundTaskInfo)
    } catch (error) {
      if (isUnsupportedBackgroundTaskError(error)) return undefined
      throw error
    }
  }

  private async readBackgroundTaskPanel(
    sessionId: string,
    sdkSession: CopilotSessionLike | undefined,
    listed: CopilotTaskInfo[] | undefined,
    owns: () => boolean,
  ): Promise<BackgroundTaskSnapshot> {
    const install = (tasks: BackgroundTask[], supported: boolean) => owns()
      ? this.replaceBackgroundTasks(sessionId, tasks, supported, { retainSdkRoster: supported })
      : this.backgroundTaskTracker.get(sessionId)
    const tasks = sdkSession?.rpc.tasks
    if (!listed || !tasks) return install([], false)
    const entries = [...listed]
      .sort(
        (left, right) =>
          Number(
            right.status === 'running' ||
              right.status === 'idle' ||
              right.status === 'queued',
          ) -
            Number(
              left.status === 'running' ||
                left.status === 'idle' ||
                left.status === 'queued',
            ) ||
          right.startedAt.localeCompare(left.startedAt),
      )
      .slice(0, MAX_BACKGROUND_TASKS)
    const progressReads = await Promise.allSettled(
      entries.map(async (task) => {
        let progress: CopilotTaskProgress | null | undefined
        if (tasks.getProgress) {
          try {
            const current = (await tasks.getProgress({ id: task.id })).progress
            progress = isBackgroundTaskProgress(current) ? current : current === null ? null : undefined
          } catch (error) {
            if (!isUnsupportedBackgroundTaskError(error)) {
              throw error
            }
          }
        }
        return normalizeBackgroundTask(
          task,
          progress,
          typeof tasks.cancel === 'function',
        )
      }),
    )
    const normalized = progressReads.map((result) => {
      if (result.status === 'rejected') throw result.reason
      return result.value
    })
    return install(normalized, true)
  }

  /**
   * A tmux session's projection as of `events`, taking in only what was
   * appended since the last read.
   */
  private eventProjection(
    sessionId: string,
    events: readonly SessionEvent[],
  ): SessionEventProjection {
    const cached = this.eventProjections.get(sessionId)
    this.eventProjections.delete(sessionId)
    const projection = cached?.continues(events)
      ? cached
      : new SessionEventProjection(this.forkMetadataStart(sessionId, events), cached)
    projection.takeIn(events)
    // Not kept for a session on its way out, which nothing would forget again.
    if (this.deletedSessionIds.has(sessionId)) return projection
    this.eventProjections.set(sessionId, projection)
    for (const oldest of this.eventProjections.keys()) {
      if (this.eventProjections.size <= MAX_EVENT_PROJECTIONS) break
      this.eventProjections.delete(oldest)
    }
    return projection
  }

  private forkMetadataStart(sessionId: string, events: readonly SessionEvent[]): number {
    const fork = this.store.forkHistory(sessionId)
    if (!fork) return 0
    // Keep the whole conversation, but copied events are not evidence of
    // the child's selected model, working folder, or pending work.
    if (fork.copiedThrough) {
      const boundary = events.findIndex(({ id }) => id === fork.copiedThrough)
      if (boundary >= 0) return boundary + 1
    }
    const forkedAt = Date.parse(fork.forkedAt)
    const start = events.findIndex(({ timestamp }) => Date.parse(timestamp) >= forkedAt)
    return start >= 0 ? start : events.length
  }

  private liveForkEvents(sessionId: string, events: SessionEvent[]): SessionEvent[] {
    const start = this.forkMetadataStart(sessionId, events)
    return start ? events.slice(start) : events
  }

  /** Drops what is cached about a session's event log: its events and projection. */
  private forgetEventLog(sessionId: string): void {
    forgetSessionEvents(sessionId)
    this.eventProjections.delete(sessionId)
  }

  private replaceBackgroundTasks(
    sessionId: string,
    tasks: BackgroundTask[],
    supported: boolean,
    options?: { retainSdkRoster?: boolean },
  ): BackgroundTaskSnapshot {
    // An externally owned session is projected from its event log, so there is
    // no channel to cancel a task through however that projection was
    // produced. Enforcing it here rather than at each call site keeps a path
    // that publishes a raw projection from re-enabling the control.
    const owned = this.externalSessionIds.has(sessionId)
      ? tasks.map((task) =>
          task.canCancel ? { ...task, canCancel: false } : task,
        )
      : tasks
    const update = this.backgroundTaskTracker.replace(
      sessionId,
      owned,
      supported,
      options,
    )
    if (update.changed) this.publishBackgroundTasks(sessionId, update.snapshot)
    return update.snapshot
  }

  private publishBackgroundTasks(sessionId: string, snapshot: BackgroundTaskSnapshot): void {
    this.emit('event', { type: 'session.tasks.updated', sessionId, ...snapshot })
  }

  private rememberLiveActivityEvent(
    sessionId: string,
    event: SessionEvent,
    kind?: ActivityKind,
    toolCallId?: string,
  ): void {
    const events =
      this.liveActivityEvents.get(sessionId) ||
      new Map<
        string,
        {
          agentId?: string
          parentToolCallId?: string
          kind?: ActivityKind
          toolCallId?: string
          subagentToolCallId?: string
        }
      >()
    const data = recordValue(event.data)
    events.set(event.id, {
      agentId: event.agentId,
      parentToolCallId: stringValue(data.parentToolCallId),
      kind,
      toolCallId,
      subagentToolCallId:
        event.type === 'subagent.started'
          ? stringValue(data.toolCallId)
          : undefined,
    })
    while (events.size > 2_000) {
      const oldest = events.keys().next().value
      if (!oldest) {
        break
      }
      events.delete(oldest)
    }
    this.liveActivityEvents.set(sessionId, events)
  }

  private liveActivityGroupId(
    sessionId: string,
    event: SessionEvent,
  ): string | undefined {
    const events = this.liveActivityEvents.get(sessionId)
    const toolStartsByCallId = new Map<string, ActivityToolStart>()
    const subagentParentsByAgentId = new Map<string, string>()
    for (const activity of events?.values() || []) {
      if (activity.toolCallId && activity.kind) {
        toolStartsByCallId.set(activity.toolCallId, {
          kind: activity.kind,
          parentToolCallId: activity.parentToolCallId,
          toolCallId: activity.toolCallId,
        })
      }
      if (activity.agentId && activity.subagentToolCallId) {
        subagentParentsByAgentId.set(
          activity.agentId,
          activity.subagentToolCallId,
        )
      }
    }
    return activityGroupIdFor(
      stringValue(recordValue(event.data).parentToolCallId),
      event.agentId,
      toolStartsByCallId,
      subagentParentsByAgentId,
    )
  }

  private attachSession(
    session: CopilotSessionLike,
    sessionId = session.sessionId,
    ownerGeneration = this.sdkOwnerGenerations.get(sessionId) ?? 0,
  ): void {
    session.on((event) => {
      if (
        !this.isCurrentSdkOwner(sessionId, session, ownerGeneration) ||
        (this.deletedSessionIds.has(sessionId) &&
          !this.pendingSessionMetadata.has(sessionId))
      ) {
        return
      }
      this.handleSessionEvent(sessionId, event)
      if (
        isForegroundLifecycleEvent(event) &&
        (event.type === 'assistant.turn_end' || event.type === 'session.idle')
      ) {
        void this.settleAttachedSdkRecovery(
          sessionId,
          session,
          ownerGeneration,
          true,
        ).catch((error: unknown) => this.publishError(sessionId, error))
      }
    })
  }

  private async settleAttachedSdkRecovery(
    sessionId: string,
    session: CopilotSessionLike,
    generation: number,
    terminalObserved = false,
  ): Promise<void> {
    if (
      !this.isCurrentSdkOwner(sessionId, session, generation) ||
      this.store.sdkRecovery(sessionId)?.state !== 'recovering'
    ) {
      return
    }
    if (this.store.sdkAcceptedReply(sessionId)) return
    const permissionApi = session.rpc.permissions
    if (permissionApi) {
      const pending = await permissionApi.pendingRequests()
      if (pending.items.length > 0) return
    }
    if (!terminalObserved) {
      const events = await session.getEvents()
      if (!this.isCurrentSdkOwner(sessionId, session, generation)) return
      const lastLifecycle = this.liveForkEvents(sessionId, events).findLast(isForegroundLifecycleEvent)
      if (
        lastLifecycle?.type !== 'assistant.turn_end' &&
        lastLifecycle?.type !== 'session.idle'
      ) {
        return
      }
    }
    const settled = await this.store.settleSdkRecovery(
      sessionId,
      generation,
      { state: 'ready' },
    )
    if (!settled) return
    this.publish(settled)
    this.wakeSdkQueue(sessionId)
  }

  private installSdkOwner(
    session: CopilotSessionLike,
    sessionId = session.sessionId,
    generation = 0,
    reattached = false,
  ): void {
    this.clearSdkRosterRetry(sessionId)
    this.runningSdkBackgroundAgents.delete(session)
    this.unresolvedSdkBackgroundRosters.delete(session)
    // A resumed owner can already have agents working before its first event.
    if (reattached && session.rpc.tasks?.list) this.unresolvedSdkBackgroundRosters.add(session)
    this.sdkQueuesAwaitingRoster.delete(session)
    this.sessions.set(sessionId, session)
    this.sdkOwnerGenerations.set(sessionId, generation)
    this.attachSession(session, sessionId, generation)
  }

  private removeSdkOwner(
    sessionId: string,
    expected?: CopilotSessionLike,
  ): boolean {
    if (expected && this.sessions.get(sessionId) !== expected) return false
    const removed = this.sessions.delete(sessionId)
    if (removed) {
      void this.planApprovals.cancel(sessionId)
      this.sdkOwnerGenerations.delete(sessionId)
      this.clearSdkRosterRetry(sessionId)
    }
    return removed
  }

  private isCurrentSdkOwner(
    sessionId: string,
    session: CopilotSessionLike,
    generation: number,
  ): boolean {
    return this.sessions.get(sessionId) === session &&
      this.sdkOwnerGenerations.get(sessionId) === generation
  }

  private flushSessionMetadata(sessionId: string): void {
    const events = this.pendingSessionMetadata.get(sessionId)
    this.pendingSessionMetadata.delete(sessionId)
    if (!events?.length) {
      return
    }
    const exists = Boolean(this.store.get(sessionId))
    for (const event of events) {
      try {
        this.handleSessionMetadata(sessionId, event, exists)
      } catch (error) {
        this.publishError(sessionId, error)
      }
    }
  }

  private handleSessionMetadata(
    sessionId: string,
    event: SessionEvent,
    exists: boolean,
  ): void {
    if (
      this.deletingSessions.has(sessionId) ||
      (event.type !== 'session.context_changed' &&
        event.type !== 'session.title_changed' &&
        !runtimeEventTypes.has(event.type))
    ) {
      return
    }
    // Registering an SDK object does not admit its store identity. In particular,
    // clear configures the new runtime before queuing the replacement. Keep only
    // metadata here until that operation succeeds, without changing RPC ordering
    // or allowing an optional metadata write to change the lifecycle's outcome.
    const pending = this.pendingSessionMetadata.get(sessionId)
    if (pending) {
      pending.push(event)
      return
    }
    if (!exists) {
      return
    }

    if (
      event.type === 'session.context_changed' &&
      !eventAgentId(event)
    ) {
      const cwd = event.data.cwd?.trim()
      if (cwd) {
        void this.store
          .updateWorkingDirectory(sessionId, cwd, event.timestamp)
          .then((session) => this.publish(session))
          .catch((error: unknown) => this.publishError(sessionId, error))
      }
      return
    }

    if (
      event.type === 'session.title_changed' &&
      !eventAgentId(event)
    ) {
      const title = event.data.title.trim()
      if (title) {
        void this.store
          .updateAutomaticTitle(sessionId, title, event.timestamp)
          .then((session) => this.publish(session))
          .catch((error: unknown) => this.publishError(sessionId, error))
      }
      return
    }

    if (runtimeEventTypes.has(event.type)) {
      void this.store
        .updateIf(sessionId, (session) => {
          const runtime = runtimeInfoFromEvents(
            [event],
            session.runtime,
            this.modelPromptLimits,
            false,
          )
          if (!runtime || runtimeInfoMatches(session.runtime, runtime)) {
            return false
          }
          session.runtime = runtime
          return true
        })
        .then((session) => {
          if (session) this.publish(session)
        })
        .catch((error: unknown) => this.publishError(sessionId, error))
    }
  }

  private finishLiveTaskCompletion(
    sessionId: string,
    completion: LiveTaskCompletion,
    summary: string,
  ): void {
    if (!completion.completedAt) {
      return
    }
    if (completion.assistantMessageId) {
      this.completedTaskPromptMessages.add(
        `${sessionId}:${completion.assistantMessageId}`,
      )
    }
    void this.store
      .finishTaskCompletion(
        sessionId,
        completion.toolCallId,
        summary,
        completion.completedAt,
        completion.assistantMessageId,
      )
      .then((stored) => this.publish(stored))
      .catch((error: unknown) => this.publishError(sessionId, error))
  }

  private handleSessionEvent(sessionId: string, event: SessionEvent): void {
    if (event.type === 'exit_plan_mode.completed') {
      if (!eventAgentId(event)) void this.planApprovals.cancel(sessionId, event.data.requestId)
      return
    }
    if (!eventAgentId(event) && (event.type === 'abort' || event.type === 'session.idle' ||
        event.type === 'session.shutdown' || event.type === 'session.error')) {
      void this.planApprovals.cancel(sessionId)
    }
    if (event.type === 'user_input.completed') {
      this.completeSdkUserInput(sessionId, event.data)
      return
    }
    const activePrompt = this.activePrompts.get(sessionId)
    const stored = this.store.get(sessionId)
    this.rememberLiveActivityEvent(sessionId, event)
    this.handleSessionMetadata(sessionId, event, Boolean(stored))

    if (activePrompt && event.type === 'user.message' && !eventAgentId(event) &&
      !stringValue(recordValue(event.data).source)?.startsWith('agent-')) {
      void this.store.confirmPromptDelivery(sessionId, activePrompt.assistantMessageId, {
        content: visibleUserContent(event.data.content), createdAt: event.timestamp,
      })
        .then((session) => { if (session) this.publish(session) })
        .catch((error: unknown) => this.publishError(sessionId, error))
    }

    if (
      (event.type === 'session.background_tasks_changed' ||
        event.type === 'subagent.started' ||
        event.type === 'subagent.completed' ||
        event.type === 'subagent.failed') &&
      stored &&
      !this.deletingSessions.has(sessionId)
    ) {
      void this.syncBackgroundTasks(sessionId).catch((error: unknown) =>
        this.publishError(sessionId, error),
      )
    }

    if (
      event.type === 'assistant.message_delta' &&
      !eventAgentId(event) &&
      activePrompt
    ) {
      this.publish(
        this.store.streamMessage(
          sessionId,
          activePrompt.assistantMessageId,
          event.data.deltaContent,
        ),
      )
      return
    }

    if (
      event.type === 'assistant.message' &&
      !eventAgentId(event) &&
      activePrompt
    ) {
      this.liveTranscriptWatermarks.set(sessionId, event.timestamp)
      this.publish(
        this.store.setMessageContent(
          sessionId,
          activePrompt.assistantMessageId,
          event.data.content,
        ),
      )
      return
    }

    if (event.type === 'tool.execution_start') {
      if (this.stopped || this.deletingSessions.has(sessionId) || !this.store.get(sessionId)) {
        return
      }
      const toolName = event.data.toolName
        .toLowerCase()
        .replaceAll('-', '_')
      if (toolName === 'task_complete' && !eventAgentId(event)) {
        this.liveTaskCompletions.set(sessionId, {
          fallbackSummary:
            stringValue(recordValue(event.data.arguments).summary)?.trim() ||
            undefined,
          toolCallId: event.data.toolCallId,
        })
      }
      this.rememberLiveActivityEvent(
        sessionId,
        event,
        activityKind(event.data),
        event.data.toolCallId,
      )
      void this.store
        .startToolActivity(
          sessionId,
          event.data.toolCallId,
          toolActivityContent(event.data),
          event.timestamp,
          activityKind(event.data),
          this.liveActivityGroupId(sessionId, event),
        )
        .then((stored) => this.publish(stored))
        .catch((error: unknown) => this.publishError(sessionId, error))
      return
    }

    if (event.type === 'session.task_complete' && !eventAgentId(event)) {
      if (this.stopped || this.deletingSessions.has(sessionId) || !this.store.get(sessionId)) {
        this.liveTaskCompletions.delete(sessionId)
        return
      }
      const completion = this.liveTaskCompletions.get(sessionId)
      if (!completion) {
        return
      }
      completion.completionEventReceived = true
      completion.completionAccepted = taskCompletionAccepted(event)
      completion.canonicalSummary = event.data.summary?.trim() || undefined
      if (!completion.completedAt) {
        return
      }
      this.liveTaskCompletions.delete(sessionId)
      const summary =
        completion.canonicalSummary || completion.fallbackSummary
      if (!completion.completionAccepted || !summary) {
        return
      }
      this.finishLiveTaskCompletion(sessionId, completion, summary)
      return
    }

    if (event.type === 'tool.execution_complete') {
      if (this.stopped || this.deletingSessions.has(sessionId) || !this.store.get(sessionId)) {
        return
      }
      const completion = this.liveTaskCompletions.get(sessionId)
      const isTaskCompletion =
        completion?.toolCallId === event.data.toolCallId
      if (isTaskCompletion) {
        completion.completedAt = event.timestamp
        completion.assistantMessageId = activePrompt?.assistantMessageId
      }
      const taskCompletionSummary =
        completion?.canonicalSummary || completion?.fallbackSummary
      const presentationResult = activityResult(event.data, event.data.success)
      const update =
        isTaskCompletion &&
        event.data.success &&
        completion.completionEventReceived &&
        completion.completionAccepted &&
        taskCompletionSummary
          ? this.store.finishTaskCompletion(
              sessionId,
              event.data.toolCallId,
              taskCompletionSummary,
              event.timestamp,
              activePrompt?.assistantMessageId,
            )
          : this.store.finishToolActivity(
              sessionId,
              event.data.toolCallId,
              event.data.success,
              event.timestamp,
              presentationResult,
            )
      if (
        isTaskCompletion &&
        event.data.success &&
        completion.completionEventReceived &&
        completion.completionAccepted &&
        taskCompletionSummary &&
        activePrompt?.assistantMessageId
      ) {
        this.completedTaskPromptMessages.add(
          `${sessionId}:${activePrompt.assistantMessageId}`,
        )
      }
      if (
        isTaskCompletion &&
        (!event.data.success || completion.completionEventReceived)
      ) {
        this.liveTaskCompletions.delete(sessionId)
      }
      void update
        .then((stored) => this.publish(stored))
        .catch((error: unknown) => this.publishError(sessionId, error))
      return
    }

    if (
      !eventAgentId(event) &&
      (event.type === 'session.idle' ||
        event.type === 'abort' ||
        event.type === 'session.error' ||
        event.type === 'session.shutdown')
    ) {
      const completion = this.liveTaskCompletions.get(sessionId)
      this.liveTaskCompletions.delete(sessionId)
      if (
        event.type === 'session.idle' &&
        completion?.completedAt &&
        completion.fallbackSummary
      ) {
        this.finishLiveTaskCompletion(
          sessionId,
          completion,
          completion.fallbackSummary,
        )
      }
    }
  }

  private async runPrompt(
    sdkSession: CopilotSessionLike,
    content: string,
    assistantMessageId: string,
    delivery?: QueuedDelivery,
    receipt?: ReturnType<typeof acceptanceReceipt>,
  ): Promise<void> {
    const sessionId = sdkSession.sessionId
    let completionAssistantMessageId = assistantMessageId
    let providerOutcome: 'succeeded' | 'failed' | 'stopped' | 'unknown' = 'unknown'
    const unsubscribeOutcome = sdkSession.on((event) => {
      if (eventAgentId(event)) return
      if (event.type === 'abort') providerOutcome = 'stopped'
      else if (event.type === 'session.error') providerOutcome = 'failed'
      else if (event.type === 'session.idle' && providerOutcome === 'unknown') providerOutcome = 'succeeded'
    })
    this.sdkTurnsAwaited.set(sessionId, assistantMessageId)
    try {
      if (this.stopped) return
      const response = delivery && receipt
        ? await queuedSdkPrompt(sdkSession, content, delivery, receipt, (stop) => {
            this.queuedPromptStops.set(sessionId, stop)
            return () => {
              if (this.queuedPromptStops.get(sessionId) === stop) this.queuedPromptStops.delete(sessionId)
            }
          })
        : await sdkSession.sendAndWait(content, 60 * 60 * 1000)
      if (response?.timestamp) {
        this.liveTranscriptWatermarks.set(sessionId, response.timestamp)
      }
      if (
        this.retiredSdkPromptRuns.has(assistantMessageId) ||
        this.stopped ||
        this.deletingSessions.has(sessionId) ||
        !this.store.get(sessionId)
      ) {
        return
      }
      const pendingFollowUp = this.pendingSdkFollowUps.get(sessionId)
      if (pendingFollowUp) pendingFollowUp.previousCompleted = true
      await pendingFollowUp?.settled
      if (
        this.retiredSdkPromptRuns.has(assistantMessageId) ||
        this.stopped ||
        this.deletingSessions.has(sessionId) ||
        !this.store.get(sessionId)
      ) {
        return
      }
      // A rejected steer restores its immediate predecessor, which may
      // itself be a follow-up rather than the original sendAndWait row.
      completionAssistantMessageId = pendingFollowUp?.previousAssistantId ??
        this.activePrompts.get(sessionId)?.assistantMessageId ?? assistantMessageId
      if (response || delivery?.accepted) {
        void this.store.confirmPromptDelivery(sessionId, assistantMessageId)
          .then((session) => { if (session) this.publish(session) })
          .catch((error: unknown) => this.publishError(sessionId, error))
      }
      if (
        response?.data.content &&
        !this.completedTaskPromptMessages.has(
          `${sessionId}:${completionAssistantMessageId}`,
        )
      ) {
        this.store.setMessageContent(
          sessionId,
          completionAssistantMessageId,
          response.data.content,
        )
      }
      await this.store.finishMessage(sessionId, completionAssistantMessageId)
      await this.store.settlePromptOutcome(sessionId, assistantMessageId, providerOutcome)
      const updated = await this.store.updateIf(sessionId, (session) => {
        if (this.activePrompts.get(sessionId)?.assistantMessageId !== completionAssistantMessageId) return false
        for (const message of session.messages) {
          if (
            message.role === 'activity' &&
            message.activityStatus === 'running'
          ) {
            message.activityStatus = 'completed'
          }
        }
        if (
          completionAssistantMessageId !== assistantMessageId &&
          session.failedPrompt?.uncertain
        ) {
          session.failedPrompt = undefined
        }
        session.status = 'idle'
        session.activity = undefined
        return true
      })
      if (updated) this.publish(updated)
    } catch (error) {
      receipt?.reject(error)
      if (error instanceof QueuedSubmissionDeferredError ||
        (delivery && !delivery.accepted &&
          (!delivery.submitted || delivery.refused || explicitlyRefused(error)))) {
        return
      }
      if (
        this.retiredSdkPromptRuns.has(assistantMessageId) ||
        this.stopped ||
        this.deletingSessions.has(sessionId) ||
        !this.store.get(sessionId)
      ) {
        return
      }
      const message = error instanceof Error ? error.message : String(error)
      await this.store.settlePromptOutcome(sessionId, assistantMessageId, providerOutcome)
      const pendingFollowUp = this.pendingSdkFollowUps.get(sessionId)
      if (pendingFollowUp) pendingFollowUp.previousCompleted = true
      await pendingFollowUp?.settled
      if (
        this.retiredSdkPromptRuns.has(assistantMessageId) ||
        this.stopped ||
        this.deletingSessions.has(sessionId) ||
        !this.store.get(sessionId)
      ) {
        return
      }
      completionAssistantMessageId = pendingFollowUp?.previousAssistantId ??
        this.activePrompts.get(sessionId)?.assistantMessageId ?? assistantMessageId
      const updated = await this.store.updateIf(sessionId, (session) => {
        if (this.activePrompts.get(sessionId)?.assistantMessageId !== completionAssistantMessageId) return false
        for (const entry of session.messages) {
          if (
            entry.role === 'activity' &&
            entry.activityStatus === 'running'
          ) {
            entry.activityStatus = 'failed'
            entry.activityResult = `Error: ${message}`
          }
        }
        const assistant = session.messages.find(
          (entry) => entry.id === completionAssistantMessageId,
        )
        if (assistant) {
          assistant.streaming = false
          if (!assistant.content) {
            assistant.content = `Unable to complete the response: ${message}`
          }
        }
        session.status = 'error'
        session.activity = undefined
        return true
      })
      if (updated) {
        this.publish(updated)
        this.publishError(sessionId, new Error(message))
      }
    } finally {
      unsubscribeOutcome()
      // Released last: a follow-up accepted while this turn was awaited is
      // closed by it, and one accepted afterwards has to close itself.
      if (this.sdkTurnsAwaited.get(sessionId) === assistantMessageId) {
        this.sdkTurnsAwaited.delete(sessionId)
      }
      this.retiredSdkPromptRuns.delete(assistantMessageId)
      this.completedTaskPromptMessages.delete(
        `${sessionId}:${assistantMessageId}`,
      )
      this.completedTaskPromptMessages.delete(
        `${sessionId}:${completionAssistantMessageId}`,
      )
      if (this.activePrompts.get(sessionId)?.assistantMessageId === completionAssistantMessageId) {
        this.activePrompts.delete(sessionId)
        if (!delivery || delivery.accepted) this.wakeSdkQueue(sessionId)
      }
    }
  }

  private async settleQueueAdmission(sessionId: string): Promise<SessionDetail | undefined> {
    const pending = this.pendingSdkQueueAdmissions.get(sessionId)
    if (!pending) return
    if (pending.completion) return pending.completion
    const completion = this.store.settleSdkQueueAdmission(
      sessionId, pending.assistantId, pending.started, () => !this.activePrompts.has(sessionId),
    ).then((session) => {
      if (this.pendingSdkQueueAdmissions.get(sessionId) === pending) {
        this.pendingSdkQueueAdmissions.delete(sessionId)
      }
      this.publish(session)
      return session
    }).finally(() => { pending.completion = undefined })
    pending.completion = completion
    return completion
  }

  private wakeDeferredQueue(sessionId: string): void {
    const session = this.store.get(sessionId)
    // Until discovery says who owns the session, the SDK must not claim its queue.
    if (this.stopped || !session || this.isTerminalRecoveryPending(sessionId)) return
    if (this.externalSessionIds.has(sessionId) && session.status === 'idle' &&
        this.terminalDrainRequested.has(sessionId)) {
      this.wakeTerminalQueue(sessionId)
    } else if (!this.externalSessionIds.has(sessionId) && this.sdkDrainRequested.has(sessionId)) {
      this.wakeSdkQueue(sessionId)
    }
  }

  private wakeSdkQueue(sessionId: string): void {
    if (this.stopped || this.deletingSessions.has(sessionId) || this.externalSessionIds.has(sessionId) ||
        this.movingSdkToTerminal.has(sessionId) || this.store.get(sessionId)?.launchStopping) return
    this.sdkDrainRequested.add(sessionId)
    if (!this.admissions.canEnter(sessionId)) return
    if (this.drainingSessions.has(sessionId) || this.sdkQueueWakeups.has(sessionId)) return
    const waking = Promise.resolve().then(async () => {
      if (!this.stopped) await this.drainSdkQueue(sessionId)
    }).catch((error: unknown) => this.publishError(sessionId, error)).finally(() => {
      this.sdkQueueWakeups.delete(sessionId)
      if (this.sdkDrainRequested.has(sessionId)) this.wakeSdkQueue(sessionId)
    })
    this.sdkQueueWakeups.set(sessionId, waking)
  }

  private wakeTerminalQueue(sessionId: string): void {
    if (this.stopped || this.deletingSessions.has(sessionId) || this.store.get(sessionId)?.launchStopping) return
    this.terminalDrainRequested.add(sessionId)
    if (!this.admissions.canEnter(sessionId)) return
    if (this.drainingSessions.has(sessionId) || this.terminalQueueWakeups.has(sessionId)) return
    const waking = Promise.resolve().then(async () => {
      this.terminalDrainRequested.delete(sessionId)
      if (!this.stopped) {
        await this.drainTerminalQueue(sessionId)
      }
    }).catch((error: unknown) => this.publishError(sessionId, error)).finally(() => {
      this.terminalQueueWakeups.delete(sessionId)
      if (this.terminalDrainRequested.has(sessionId)) this.wakeTerminalQueue(sessionId)
    })
    this.terminalQueueWakeups.set(sessionId, waking)
  }

  private async drainSdkQueue(sessionId: string): Promise<void> {
    if (this.stopped || this.deletingSessions.has(sessionId) || this.externalSessionIds.has(sessionId) ||
        this.movingSdkToTerminal.has(sessionId) || this.store.get(sessionId)?.launchStopping) return
    if (!this.admissions.canEnter(sessionId)) {
      this.sdkDrainRequested.add(sessionId)
      return
    }
    if (this.drainingSessions.has(sessionId)) {
      this.sdkDrainRequested.add(sessionId)
      return
    }
    this.sdkDrainRequested.delete(sessionId)
    if (
      this.store.get(sessionId)?.failedPrompt ||
      this.store.recoverySeed(sessionId) ||
      this.store.terminalQueueDispatch(sessionId)
    ) {
      return
    }
    this.drainingSessions.add(sessionId)
    let finishDrain!: () => void
    const drainFinished = new Promise<void>((resolve) => { finishDrain = resolve })
    try {
      await this.admissions.run(sessionId, async () => {
        await this.settleQueueAdmission(sessionId)
        if (this.stopped || this.deletingSessions.has(sessionId) || !this.store.get(sessionId)) return
        const current = await this.store.readAfterWrites(sessionId)
        const backgroundBlocksDelivery = () =>
          this.deferSdkDrainWhileRosterUnresolved(sessionId) || this.hasRunningSdkBackgroundAgent(sessionId)
        if (current.interruption || current.archivedAt ||
            current.pendingPermission || current.pendingUserInput || current.failedPrompt ||
            this.store.recoverySeed(sessionId) ||
            this.activePrompts.has(sessionId) ||
            (current.status !== 'idle' && current.status !== 'error')) return
        if (current.queuedPrompts?.length && backgroundBlocksDelivery()) return
        const assertIdle = (session: SessionDetail) => {
          if (session.queuedPrompts?.length && backgroundBlocksDelivery()) {
            throw new StaleQueuedPromptReservationError()
          }
          if (
            this.stopped || this.deletingSessions.has(sessionId) ||
            session.interruption || session.archivedAt ||
            session.failedPrompt || session.pendingPermission ||
            session.pendingUserInput || this.store.recoverySeed(sessionId) ||
            this.activePrompts.has(sessionId) ||
            (session.status !== 'idle' && session.status !== 'error')
          ) {
            throw queueConflict(
              'The session changed before queued delivery; nothing was sent.',
            )
          }
        }
        const result = await this.serializeQueue(
          sessionId,
          () => this.queuedDispatches.run(
            sessionId,
            undefined,
            async (content, command) => command ? this.validateQueuedContent(content, true) : content,
            async (prompt, delivery) => {
              // Attaching can activate provider work, so it follows the durable claim.
              const owner = await this.ensureLoaded(sessionId)
              if (delivery.timedOut) {
                await drainFinished
                if (this.sessions.get(sessionId) === owner &&
                    this.store.inspect(sessionId, (stored) => Boolean(stored.queuedPrompts?.length))) {
                  this.wakeSdkQueue(sessionId)
                }
              }
              if (delivery.closed || delivery.timedOut) {
                throw queueConflict('The dispatch attempt ended before delivery.')
              }
              if (backgroundBlocksDelivery()) throw new QueuedSubmissionDeferredError()
              if (!prompt.command) {
                return this.startMessage(sessionId, prompt.content, true, undefined, undefined, delivery)
              }
              const command = await this.normalizeQueuedContent(sessionId, prompt.content, true)
              if (delivery.closed || delivery.timedOut) {
                throw queueConflict('The dispatch attempt ended before delivery.')
              }
              return this.runCommand(sessionId, command, false, undefined, true, delivery)
            },
            assertIdle,
            () => {
              if (backgroundBlocksDelivery()) throw new QueuedSubmissionDeferredError()
            },
          ),
        )
        if (result && result.outcome !== 'sent') {
          this.publishError(sessionId, new Error(result.message))
        }
        const remaining = this.store.get(sessionId)
        if (result?.outcome === 'sent' && remaining?.queuedPrompts?.length &&
            remaining.status === 'idle' && !remaining.failedPrompt &&
            !remaining.queuedDispatch && !this.store.recoverySeed(sessionId) &&
            !this.activePrompts.has(sessionId)) {
          this.sdkDrainRequested.add(sessionId)
        }
      })
    } catch (error) {
      if (error instanceof StaleQueuedPromptReservationError) this.sdkDrainRequested.add(sessionId)
      // Retention landed at the claim: the queue is intact and Reopen drains it.
      else if (isRetainedRefusal(error)) this.sdkDrainRequested.delete(sessionId)
      else {
        this.sdkDrainRequested.delete(sessionId)
        this.publishError(sessionId, error)
      }
    } finally {
      this.drainingSessions.delete(sessionId)
      finishDrain()
      if (this.sdkDrainRequested.has(sessionId)) this.wakeSdkQueue(sessionId)
      if (this.terminalDrainRequested.has(sessionId)) this.wakeTerminalQueue(sessionId)
    }
  }

  dispatchQueuedPrompt(
    sessionId: string,
    promptId: string,
    content: string,
  ): Promise<QueuedPromptDispatchResult> {
    return this.dispatchQueuedPromptTarget(sessionId, { promptId, content })
  }

  dispatchConfirmedQueuedPrompt(
    sessionId: string,
    promptId: string,
    input: DispatchConfirmedQueuedPromptInput,
  ): Promise<QueuedPromptDispatchResult> {
    return this.dispatchQueuedPromptTarget(sessionId, { ...input, promptId })
  }

  private async dispatchQueuedPromptTarget(
    sessionId: string,
    target: QueuedDispatchTarget,
  ): Promise<QueuedPromptDispatchResult> {
    if (this.admissions.launchBlocked(sessionId)) throw queueConflict('The launch is stopping; no queued work can dispatch.')
    if (this.stopped || this.deletingSessions.has(sessionId)) {
      throw queueConflict('The session is no longer available.')
    }
    this.assertNotRetained(sessionId, 'dispatching its queue')
    // Refuse before marking a drain; the move wakes the settled owner.
    if (this.movingSdkToTerminal.has(sessionId)) {
      throw queueConflict('The session is moving to tmux. Your rewrite was not sent.')
    }
    if (this.drainingSessions.has(sessionId)) {
      throw queueConflict('This queue is already dispatching. Your rewrite was not sent.')
    }
    this.drainingSessions.add(sessionId)
    const releaseDispatch = this.holdDispatch(sessionId)
    // A refused confirmation must not start a new automatic drain, and a
    // refused terminal Send now does not wake the queue itself either: the
    // original keeps its place and goes in its turn.
    let resumeQueue = target.expectedContent === undefined
    try {
      return await this.serializeQueue(sessionId, async () => {
        const stored = await this.store.readAfterWrites(sessionId)
        let terminal = this.store.backend(sessionId) === 'terminal' ||
          this.externalSessionIds.has(sessionId)
        const assertIdle = (session: SessionDetail) => {
          if (
            this.stopped || this.deletingSessions.has(sessionId) ||
            !session.isOpen || session.status !== 'idle' ||
            session.failedPrompt || session.pendingPermission ||
            session.pendingUserInput || this.store.recoverySeed(sessionId) ||
            this.activePrompts.has(sessionId) ||
            this.terminalController.sending?.(sessionId)
          ) {
            throw queueConflict(
              'The session is not idle and available. The original queued message has not been sent.',
            )
          }
        }
        assertSessionNotRetained(stored, 'dispatching its queue')
        assertIdle(stored)
        let commandRefusal: unknown
        // What a terminal types, checked in full before the claim.
        let typed: string | undefined
        const result = await this.queuedDispatches.run(
          sessionId,
          target,
          async (queuedContent, command) => {
            terminal ||= await this.terminalController.has(sessionId)
            const content = this.validateQueuedContent(queuedContent, command)
            // Written out and counted as it will be typed, before the queue
            // item is claimed; a catalog that cannot answer refuses it here.
            if (terminal) {
              const expanded = command ? await this.normalizeQueuedContent(sessionId, content, true) : content
              assertTerminalMessageFits(expanded)
              typed = expanded
            }
            return content
          },
          async (prompt, delivery) => {
            const content = typed ?? (prompt.command
              ? await this.normalizeQueuedContent(sessionId, prompt.content, true).catch((error: unknown) => {
                if (!delivery.closed && !delivery.timedOut) commandRefusal = error
                throw error
              })
              : prompt.content)
            if (delivery.closed || delivery.timedOut) {
              throw queueConflict('The dispatch attempt ended before delivery.')
            }
            const current = this.store.get(sessionId)
            if (!current) throw queueConflict('The session was removed before dispatch.')
            assertIdle(this.queuedDispatches.view(current))
            if (terminal) {
              await this.dispatchTargetedTerminalPrompt(sessionId, { ...prompt, content }, delivery)
                .catch((error: unknown) => {
                  if (terminalRefusedText(error)) commandRefusal = error
                  throw error
                })
            } else if (prompt.command) {
              await this.runCommand(
                sessionId, content, false, undefined, true, delivery,
              )
            } else {
              await this.startMessage(
                sessionId, content, true, undefined, undefined, delivery,
              )
            }
          },
          assertIdle,
        ).catch((error: unknown) => {
          // Refused before the claim: nothing changed.
          if (terminal) resumeQueue = false
          throw error
        })
        if (!result) throw queueConflict('The named queued prompt was not dispatched.')
        resumeQueue = true
        if (result.outcome === 'refused' && result.restored && commandRefusal !== undefined) {
          // Refused by tmux; restored in place.
          if (terminal) resumeQueue = false
          throw commandRefusal
        }
        if (result.outcome !== 'sent') {
          this.publishError(sessionId, new Error(result.message))
        }
        return result
      })
    } finally {
      this.drainingSessions.delete(sessionId)
      releaseDispatch()
      const current = this.store.get(sessionId)
      if (current?.queuedPrompts?.length && current.status === 'idle' &&
          !current.failedPrompt && !current.queuedDispatch &&
          !this.store.recoverySeed(sessionId)) {
        if (this.store.backend(sessionId) === 'terminal' ||
            this.externalSessionIds.has(sessionId)) {
          if (resumeQueue || this.terminalDrainRequested.has(sessionId)) this.wakeTerminalQueue(sessionId)
        } else if (resumeQueue || this.sdkDrainRequested.has(sessionId)) {
          this.wakeSdkQueue(sessionId)
        }
      }
    }
  }

  private async drainTerminalQueue(sessionId: string, withinAdmission = false): Promise<void> {
    // Released by withTerminalQueueHeld, which wakes the queue then.
    if (this.stopped || this.deletingSessions.has(sessionId) || this.heldTerminalQueues.has(sessionId)) return
    if (this.isTerminalRecoveryPending(sessionId)) {
      this.retryTerminalQueueClaim(sessionId, true)
      return
    }
    if (!this.admissions.canEnter(sessionId)) {
      this.terminalDrainRequested.add(sessionId)
      return
    }
    return this.admissions.run(sessionId, () => this.drainAdmittedTerminalQueue(sessionId, withinAdmission))
  }

  private async drainAdmittedTerminalQueue(sessionId: string, withinAdmission: boolean): Promise<void> {
    if (this.stopped || this.deletingSessions.has(sessionId) || this.store.get(sessionId)?.launchStopping) return
    if (this.drainingSessions.has(sessionId)) {
      this.terminalDrainRequested.add(sessionId)
      return
    }
    this.terminalDrainRequested.delete(sessionId)
    this.drainingSessions.add(sessionId)
    try {
      // A command answers in the pane instead of starting a turn, so it adds
      // no completion event and nothing else would drain what is queued behind
      // it. Draining continues here until the queue is empty or a turn begins.
      while (await this.drainNextTerminalPrompt(sessionId, withinAdmission)) {
        // Keep draining while commands keep answering.
      }
    } catch (error) {
      if (!this.stopped && !this.store.terminalQueueDispatch(sessionId)) {
        this.retryTerminalQueueClaim(sessionId, true)
      }
      this.publishError(sessionId, error)
    } finally {
      this.drainingSessions.delete(sessionId)
      if (this.terminalDrainRequested.has(sessionId)) this.wakeTerminalQueue(sessionId)
    }
  }

  /**
   * Sends the next queued entry. Returns true when the caller should drain
   * again immediately, which is only the case for a command that answered
   * without starting a turn: a dispatched prompt and a command that began a
   * turn both leave the terminal busy, and their completion drains the rest.
   */
  private async drainNextTerminalPrompt(sessionId: string, withinAdmission: boolean): Promise<boolean> {
    return await this.serializeQueue(sessionId, async () => {
      if (this.stopped || this.deletingSessions.has(sessionId) || !this.store.get(sessionId)) {
        this.clearTerminalQueueRetry(sessionId)
        this.startupTerminalQueues.delete(sessionId)
        return false
      }
      if (this.pendingTerminalQueueSettlements.has(sessionId)) {
        return this.settleTerminalQueue(sessionId)
      }
      const retry = this.pendingTerminalQueueClaims.get(sessionId)
      if (retry && Date.now() < retry.retryAt) return false
      const stored = await this.store.readAfterWrites(sessionId)
      const next = stored.queuedPrompts?.[0]
      if (stored.interruption || stored.archivedAt) {
        // Retained work waits, untouched and unpolled, for Reopen to drain it.
        this.clearTerminalQueueRetry(sessionId)
        this.startupTerminalQueues.delete(sessionId)
        if (next) this.holdTerminalQueueForReopen(sessionId, stored, next.id)
        else this.forgetTerminalQueueWait(sessionId)
        return false
      }
      const terminalDispatch = this.store.terminalQueueDispatch(sessionId)
      const startup = this.startupTerminalQueues.has(sessionId)
      if (!next) {
        this.clearTerminalQueueRetry(sessionId)
        this.startupTerminalQueues.delete(sessionId)
        return false
      }
      if (next.folderTrustRequestId) {
        this.clearTerminalQueueRetry(sessionId)
        return false
      }
      // A Stop holds it, unpolled, until the reader lets it go (#1170).
      if (next.stoppedAt) {
        this.clearTerminalQueueRetry(sessionId)
        this.forgetTerminalQueueWait(sessionId)
        this.startupTerminalQueues.delete(sessionId)
        return false
      }
      if (startup && !this.hasStartupQueueLifecycle(sessionId, stored)) {
        this.startupTerminalQueues.delete(sessionId)
        this.clearTerminalQueueRetry(sessionId)
        this.holdTerminalQueueForReopen(sessionId, stored, next.id)
        return false
      }
      if (stored.failedPrompt ||
          (stored.queueState?.state === 'error' && stored.queueState.promptId === next.id) ||
          terminalDispatch ||
          this.store.recoverySeed(sessionId) ||
          this.pendingTerminalPromptDispatches.has(sessionId)) {
        this.clearTerminalQueueRetry(sessionId)
        // The acknowledgement's later wake still needs startup owner/composer/claim checks.
        if (!this.awaitingAcceptedStartupRecovery(sessionId, stored)) this.startupTerminalQueues.delete(sessionId)
        return false
      }
      const isCurrent = () =>
        !this.stopped &&
        !this.deletingSessions.has(sessionId) &&
        (this.dispatchingSessions.get(sessionId) || 0) === (withinAdmission ? 1 : 0) &&
        !this.terminalController.sending?.(sessionId) &&
        (!startup || (this.nativeStartupDiscoveryReady && this.externalSessionIds.has(sessionId) &&
          !this.admissionClosed.has(sessionId) && !this.lifecycleLocks.has(sessionId)))
      if (startup && (!stored.isOpen || !this.nativeStartupDiscoveryReady ||
          !this.externalSessionIds.has(sessionId))) {
        this.retryTerminalQueueClaim(sessionId, true)
        return false
      }
      // A steer at the head goes into the running turn once the composer is
      // back, including a turn that outlived a hub restart. Anything queued
      // before it still waits for the turn to end, and the steer waits behind it.
      const midTurnSteer =
        next.steer === true && !next.command &&
        stored.status === 'running' &&
        !stored.pendingPermission && !stored.pendingUserInput
      if (stored.status !== 'idle' && !midTurnSteer) {
        this.retryTerminalQueueClaim(sessionId)
        // Copilot is working by its log, which ends this wait by itself.
        this.quietTerminalQueueWait(sessionId, stored)
        return false
      }
      if (!isCurrent()) {
        this.retryTerminalQueueClaim(sessionId)
        return false
      }
      if (startup && !(await this.terminalController.has(sessionId))) {
        this.retryTerminalQueueClaim(sessionId, true)
        return false
      }
      let before = await this.terminalController.capture?.(sessionId)
      // The desktop offer can follow folder trust. If we leave it to the
      // send routine, the queue's overlay check never lets that routine run.
      if (before && isTerminalDesktopInstallPrompt(before) &&
          await this.terminalController.canHandleStartupPrompt?.(sessionId, before)) {
        const resolved = await this.terminalController.resolveStartupPrompt?.(sessionId)
        before = await this.terminalController.capture?.(sessionId)
        if (!resolved || !before?.trim()) {
          this.waitForTerminalQueueComposer(sessionId, stored, next.id, before)
          return false
        }
      }
      if (before && isTerminalSessionInUseConflict(before)) {
        if (this.retryTerminalQueueClaim(sessionId)) {
          this.terminalQueueUnreadable.delete(sessionId)
          this.showTerminalQueueNotice(sessionId, stored, next.id, sessionInUseQueueMessage(before))
        }
        return false
      }
      if (startup && (!before?.trim() || composerHoldsText(before))) {
        if (this.retryTerminalQueueClaim(sessionId, !before?.trim(), true)) {
          this.showTerminalComposerWait(sessionId, stored, next.id, before ?? '')
        }
        return false
      }
      const knownWait = this.terminalQueueWaits.get(sessionId)
      // A turn can end with shells it started still running. Copilot keeps
      // its interrupt key on the row, but its empty prompt takes a message as
      // it would a steer, and background shells do not hold queued text. The
      // row is cut to fit, often to a few letters or its spinner, and cannot
      // tell that wait from other work: the event log decides, finding the
      // turn over, a shell running and no background agent, and the pane only
      // has to agree. A prompt already waiting for the composer goes in too,
      // and so does `/model <id>`, which switches in place and leaves the
      // shells running; any other command waits for them to end. The pane,
      // which costs less to read than the log, is asked first.
      const modelSwitch = next.command === true && isModelSwitchCommand(next.content)
      let besideBackgroundShells = false
      if (!midTurnSteer && (!next.command || modelSwitch) && stored.status === 'idle' &&
          before !== undefined && !terminalInputReady(before) &&
          terminalMayBeWaitingForBackgroundShells(before)) {
        const log = await this.readBackgroundShellsEvidence(sessionId)
        besideBackgroundShells = log.turnOver && log.shellsRunning
      }
      const composerKnownUnavailable = before !== undefined &&
        !besideBackgroundShells &&
        !terminalInputReady(before) &&
        (
          !before.trim() ||
          isTerminalOverlay(before) ||
          isTerminalAgentWorking(before) ||
          /waiting for background shells/i.test(before) ||
          knownWait === next.id
        )
      if (!midTurnSteer && composerKnownUnavailable) {
        this.waitForTerminalQueueComposer(sessionId, stored, next.id, before)
        return false
      }
      if (next.command && !before?.trim()) {
        throw new Error('The terminal could not be read before command delivery; the command remains queued')
      }
      if (midTurnSteer
        ? !before || !terminalInputReady(before, true) || composerHoldsText(before)
        : !besideBackgroundShells && before && (isTerminalOverlay(before) || isTerminalAgentWorking(before))) {
        this.retryTerminalQueueClaim(sessionId)
        // A steer waits on the turn running by the log, which ends by itself.
        if (midTurnSteer) this.quietTerminalQueueWait(sessionId, stored)
        return false
      }
      let claimed: Awaited<ReturnType<SessionStore['claimTerminalQueuedPrompt']>>
      try {
        claimed = await this.store.claimTerminalQueuedPrompt(sessionId, next, isCurrent, startup, midTurnSteer)
      } catch (error) {
        // A Stop that landed after the checks above holds the queue: nothing was claimed.
        const held = error instanceof Error && Reflect.get(error, 'statusCode') === 409 &&
          this.store.inspect(sessionId, (session) => session.queuedPrompts?.[0]?.stoppedAt)
        if (!isRetainedRefusal(error) && !held) throw error
        if (held) this.forgetTerminalQueueWait(sessionId)
        this.clearTerminalQueueRetry(sessionId)
        this.startupTerminalQueues.delete(sessionId)
        return false
      }
      const { session, dispatch } = claimed
      this.admissions.markCommitted(sessionId)
      this.clearTerminalQueueRetry(sessionId)
      this.forgetTerminalQueueWait(sessionId)
      if (this.stopped || this.deletingSessions.has(sessionId)) return false
      this.publish(session)

      // Once this claim is durable, neither a refused completion write nor a
      // process restart can put the externally delivered action back in FIFO.
      let outcome: PendingTerminalQueueSettlement['outcome']
      let failureReason: string | undefined
      let failureMessage: string | undefined
      let quiet = false
      let submitKey: SubmitKey | undefined
      let keyAfter: string | undefined
      // Only the queue's own messages choose their key from the last reading.
      const delivery = next.command ? undefined : {
        // The last reading before the key reads the log too: every event
        // logged after its last one came after that reading. Unset when the
        // log can't be read.
        queueDelivery: {
          shellEvidence: () => this.readBackgroundShellsEvidence(sessionId, (events) => {
            keyAfter = events === undefined ? undefined : events.length === 0 ? '' : events.at(-1)?.id || undefined
          }),
        },
        onSubmitted: (_working: boolean | undefined, key: SubmitKey) => {
          submitKey = key
        },
      }
      // Under the send lock, right before the paste: while a Stop is being
      // decided, or once it holds the claimed message, nothing is typed and
      // the message goes back to the head (#1170).
      const confirm = () => {
        if (this.stopping.has(sessionId) ||
            this.store.inspect(sessionId, (session) => session.terminalQueueDispatch?.prompt.stoppedAt)) {
          throw Object.assign(new Error('A Stop is holding the queue; nothing was sent.'), {
            statusCode: 409, uncertainDelivery: false, reasonCode: 'terminal-not-ready.queue',
          })
        }
      }
      try {
        const handedAt = Date.now()
        const remember = midTurnSteer ? await this.steerMemory(sessionId, next.id, next.content) : undefined
        const sent = midTurnSteer
          ? await this.terminalController.send(sessionId, next.content, false, { allowDuringAgentExecution: true, confirm, onSubmitted: remember })
          : besideBackgroundShells
            // Typed in as a steer is, but only while the pane and the event
            // log still agree under the send lock, before the paste and again
            // before Enter: a turn or background agent begun since is refused.
            ? await this.terminalController.send(sessionId, next.content, false, {
                allowDuringAgentExecution: true,
                backgroundShellsOnly: { eventLog: () => this.readBackgroundShellsEvidence(sessionId) },
                ...delivery,
                confirm,
              })
            : this.terminalController.sendWhenIdle
              ? await this.terminalController.sendWhenIdle(sessionId, next.content, { ...delivery, confirm })
              : await this.terminalController.send(sessionId, next.content, false, { confirm })
        if (!sent) {
          throw new Error('External terminal is no longer available')
        }
        this.awaitTranscriptEcho(sessionId, handedAt)
        // Use the confirmed handoff, not FIFO acceptance or a pre-readiness timestamp.
        const confirmedAt = new Date().toISOString()
        outcome = next.command
          ? { kind: 'feedback', command: next.content, before, handedAt: confirmedAt }
          // A steer joins the turn already running rather than starting one.
          : { kind: 'accepted', startedTurn: !midTurnSteer, handedAt: confirmedAt, ...(submitKey ? { submitKey, ...(keyAfter !== undefined ? { keyAfter } : {}) } : {}) }
      } catch (error) {
        const uncertain = isUncertainDelivery(error)
        quiet = !uncertain && isTerminalNotReadyRefusal(error)
        failureReason = error instanceof Error ? error.message : String(error)
        outcome = {
          kind: 'failed',
          uncertain,
          ...(!uncertain && !quiet
            ? {
                queueState: {
                  state: 'error' as const,
                  promptId: next.id,
                  message: `${failureReason}${failureReason.endsWith('.') ? '' : '.'} The queued prompt was not sent.`,
                  updatedAt: new Date().toISOString(),
                },
              }
            : {}),
        }
        failureMessage = `${failureReason}${
          uncertain
            ? ''
            : ' The original queued message is unchanged; it was not sent.'
        }`
      }
      this.pendingTerminalQueueSettlements.set(sessionId, {
        dispatchId: dispatch.id,
        outcome,
        overlayOpen: false,
        failureReason,
        failureMessage,
        retryAt: 0,
        retryDelay: 750,
        ...(quiet ? { quiet } : {}),
        ...(modelSwitch ? { startsNoTurn: true as const } : {}),
      })
      return await this.settleTerminalQueue(sessionId)
    })
  }

  /** What a session's event log says of the work its finished turn left. */
  private async readBackgroundShellsEvidence(
    sessionId: string,
    onRead?: (events: SessionEvent[] | undefined) => void,
  ): Promise<BackgroundShellsEvidence> {
    let events: SessionEvent[]
    try {
      events = await this.sessionEventReader(sessionId)
    } catch {
      onRead?.(undefined)
      return { turnOver: false, shellsRunning: false }
    }
    onRead?.(events)
    try {
      if (this.externalSessionIds.has(sessionId)) {
        const projection = this.eventProjection(sessionId, events)
        return backgroundShellsEvidence(projection.tasks(Infinity), projection.status())
      }
      const liveEvents = this.liveForkEvents(sessionId, events)
      return backgroundShellsEvidence(
        backgroundTasksFromEvents(liveEvents, { assumeBackground: true, limit: Infinity }),
        statusFromEvents(liveEvents),
      )
    } catch {
      return { turnOver: false, shellsRunning: false }
    }
  }

  /**
   * Whether the pane holds a draft beside what may be Copilot's wait for
   * background shells, and the event log agrees that only shells are left.
   */
  private async draftBesideBackgroundShells(sessionId: string, pane: string | undefined): Promise<boolean> {
    if (pane === undefined || !terminalDraftMayBeBesideBackgroundShells(pane)) return false
    const log = await this.readBackgroundShellsEvidence(sessionId)
    return log.turnOver && log.shellsRunning
  }

  private hasStartupQueueLifecycle(sessionId: string, session: SessionDetail | undefined): boolean {
    return Boolean(session && !this.stopped && !this.deletingSessions.has(sessionId) &&
      this.store.isManagedOpen(sessionId) && this.store.backend(sessionId) === 'terminal')
  }

  private awaitingAcceptedStartupRecovery(sessionId: string, session: SessionDetail | undefined): boolean {
    const token = session?.failedPrompt?.failedAt
    const claim = token ? this.recoveryClaims.get(token) : undefined
    return this.startupTerminalQueues.has(sessionId) && Boolean(session?.queuedPrompts?.length) &&
      !this.store.terminalQueueDispatch(sessionId) && claim?.accepted === true && claim.failedAt === token
  }

  private clearTerminalQueueRetry(sessionId: string): void {
    this.pendingTerminalQueueClaims.delete(sessionId)
    const timer = this.terminalQueueRetryTimers.get(sessionId)
    if (timer) clearTimeout(timer)
    this.terminalQueueRetryTimers.delete(sessionId)
  }

  private terminalSteerRetryDelay(
    sessionId: string,
    session = this.store.get(sessionId),
  ): number | undefined {
    const next = session?.queuedPrompts?.[0]
    return session &&
      session.status === 'running' &&
      !session.interruption &&
      !session.archivedAt &&
      !session.pendingPermission &&
      !session.pendingUserInput &&
      !session.failedPrompt &&
      !session.queuedDispatch &&
      !(session.queueState?.state === 'error' && session.queueState.promptId === next?.id) &&
      !this.store.terminalQueueDispatch(sessionId) &&
      !this.store.recoverySeed(sessionId) &&
      !this.pendingTerminalPromptDispatches.has(sessionId) &&
      next?.steer === true &&
      !next.command &&
      (this.store.backend(sessionId) === 'terminal' || this.externalSessionIds.has(sessionId))
      ? TERMINAL_STEER_RETRY_MS
      : undefined
  }

  /**
   * Schedules the next look at a queue head. A wait for Copilot's prompt
   * (`composer`) backs off to 5 s at most, on a timer of its own, so its
   * looks never stretch to the watcher's next pass.
   */
  private retryTerminalQueueClaim(
    sessionId: string,
    failed = false,
    composer = false,
  ): boolean {
    const session = this.store.get(sessionId)
    if (!session?.queuedPrompts?.length || session.queuedPrompts[0]!.stoppedAt || this.stopped || this.deletingSessions.has(sessionId) ||
        (this.startupTerminalQueues.has(sessionId) && !this.hasStartupQueueLifecycle(sessionId, session)) ||
        (session.failedPrompt && !this.awaitingAcceptedStartupRecovery(sessionId, session))) {
      this.clearTerminalQueueRetry(sessionId)
      this.forgetTerminalQueueWait(sessionId)
      this.startupTerminalQueues.delete(sessionId)
      return false
    }
    const maxDelay = composer ? TERMINAL_COMPOSER_RETRY_MAX_MS : TERMINAL_QUEUE_RETRY_MAX_MS
    const readyDelay = this.terminalSteerRetryDelay(sessionId, session)
    const delay = readyDelay ?? (
      failed
        ? Math.min(this.pendingTerminalQueueClaims.get(sessionId)?.retryDelay || 750, maxDelay)
        : 750
    )
    const retryAt = Date.now() + delay
    this.pendingTerminalQueueClaims.set(sessionId, {
      retryAt,
      retryDelay: failed ? Math.min(delay * 2, maxDelay) : 750,
    })
    const previous = this.terminalQueueRetryTimers.get(sessionId)
    if (previous) clearTimeout(previous)
    this.terminalQueueRetryTimers.delete(sessionId)
    if (readyDelay === undefined && !composer) return true
    let timer: NodeJS.Timeout
    const wake = () => {
      if (this.terminalQueueRetryTimers.get(sessionId) !== timer) return
      if (this.pendingTerminalQueueClaims.get(sessionId)?.retryAt !== retryAt) {
        this.terminalQueueRetryTimers.delete(sessionId)
        return
      }
      const remaining = retryAt - Date.now()
      if (remaining > 0) {
        timer = setTimeout(wake, remaining)
        timer.unref()
        this.terminalQueueRetryTimers.set(sessionId, timer)
        return
      }
      // The fired timer still owns liveness while its wake waits for queue
      // serialization. Claim, invalidation, or rearm clears or replaces it.
      this.wakeTerminalQueue(sessionId)
    }
    timer = setTimeout(wake, delay)
    timer.unref()
    this.terminalQueueRetryTimers.set(sessionId, timer)
    return true
  }

  /**
   * Holds the head until Copilot's prompt is back, looking again within
   * seconds, and tells the reader only what they can do about the wait.
   * Without a pane, as after input the terminal refused, nothing is shown
   * until the next look. Returns whether the session was published.
   */
  private waitForTerminalQueueComposer(
    sessionId: string,
    session: SessionDetail,
    promptId: string,
    pane?: string,
  ): boolean {
    const previous = this.terminalQueueStates.get(sessionId)
    if (session.interruption || session.archivedAt) {
      this.clearTerminalQueueRetry(sessionId)
      this.startupTerminalQueues.delete(sessionId)
      return this.holdTerminalQueueForReopen(sessionId, session, promptId)
    }
    const startup = this.startupTerminalQueues.has(sessionId)
    if (!this.retryTerminalQueueClaim(sessionId, true, true)) {
      const current = this.store.get(sessionId)
      if (!this.stopped && !this.deletingSessions.has(sessionId) &&
          current?.queuedPrompts?.[0]?.id === promptId &&
          (current.interruption || current.archivedAt ||
            (startup && !this.hasStartupQueueLifecycle(sessionId, current)))) {
        return this.holdTerminalQueueForReopen(sessionId, current, promptId, previous)
      }
      if (previous) this.publish(session)
      return Boolean(previous)
    }
    this.terminalQueueWaits.set(sessionId, promptId)
    return pane === undefined
      ? this.showTerminalQueueNotice(sessionId, session, promptId, undefined)
      : this.showTerminalComposerWait(sessionId, session, promptId, pane)
  }

  /**
   * Tells the reader, from the pane holding Copilot's prompt back, what they
   * can do: close a full-screen view, or look at a pane that has stayed
   * empty or unreadable past the grace period. Copilot working, waiting on
   * background shells or agents, or redrawing ends by itself and is not
   * shown. Returns whether the session was published.
   */
  private showTerminalComposerWait(
    sessionId: string,
    session: SessionDetail,
    promptId: string,
    pane: string,
  ): boolean {
    const now = Date.now()
    let unreadableSince: number | undefined
    if (!terminalInputReady(pane) && terminalComposerUnreadable(pane)) {
      const seen = this.terminalQueueUnreadable.get(sessionId)
      unreadableSince = seen?.promptId === promptId ? seen.since : now
      this.terminalQueueUnreadable.set(sessionId, { promptId, since: unreadableSince })
    } else {
      this.terminalQueueUnreadable.delete(sessionId)
    }
    return this.showTerminalQueueNotice(
      sessionId,
      session,
      promptId,
      isTerminalOverlay(pane)
        ? TERMINAL_QUEUE_OVERLAY_MESSAGE
        : unreadableSince !== undefined && now - unreadableSince >= this.terminalComposerUnreadableGraceMs
          ? TERMINAL_QUEUE_UNREADABLE_MESSAGE
          : undefined,
    )
  }

  /** Holds a terminal queue head behind Reopen, telling the reader once. */
  private holdTerminalQueueForReopen(
    sessionId: string,
    session: SessionDetail,
    promptId: string,
    previous = this.terminalQueueStates.get(sessionId),
  ): boolean {
    this.terminalQueueWaits.set(sessionId, promptId)
    this.terminalQueueUnreadable.delete(sessionId)
    this.terminalQueueStates.set(sessionId, {
      state: 'waiting',
      promptId,
      message: QUEUE_REOPEN_MESSAGE,
      updatedAt: new Date().toISOString(),
    })
    if (previous?.state === 'waiting' && previous.promptId === promptId &&
        previous.message === QUEUE_REOPEN_MESSAGE) {
      return false
    }
    this.publish(session)
    return true
  }

  /**
   * Shows the reader what they can do to let a waiting head go out, or, with
   * no message, nothing at all. Returns whether the session was published.
   */
  private showTerminalQueueNotice(
    sessionId: string,
    session: SessionDetail,
    promptId: string,
    message: string | undefined,
  ): boolean {
    const previous = this.terminalQueueStates.get(sessionId)
    if (!message) {
      if (!previous) return false
      this.terminalQueueStates.delete(sessionId)
    } else if (previous?.state === 'waiting' && previous.promptId === promptId && previous.message === message) {
      return false
    } else {
      this.terminalQueueStates.set(sessionId, {
        state: 'waiting',
        promptId,
        message,
        updatedAt: new Date().toISOString(),
      })
    }
    this.publish(session)
    return true
  }

  /**
   * Copilot is at work, which ends the wait by itself: takes back what the
   * reader was told to do, and a blank pane seen next starts a new grace
   * period. Reopen stays only while the session is interrupted or archived.
   */
  private quietTerminalQueueWait(sessionId: string, session: SessionDetail): void {
    this.terminalQueueUnreadable.delete(sessionId)
    const previous = this.terminalQueueStates.get(sessionId)
    if (!previous || (previous.message === QUEUE_REOPEN_MESSAGE &&
        (session.interruption || session.archivedAt))) return
    this.terminalQueueStates.delete(sessionId)
    this.publish(session)
  }

  /** Forgets that a terminal queue head waits, and what was shown of it. */
  private forgetTerminalQueueWait(sessionId: string): void {
    this.terminalQueueStates.delete(sessionId)
    this.terminalQueueWaits.delete(sessionId)
    this.terminalQueueUnreadable.delete(sessionId)
  }

  private settleTerminalRecoveryForActivation(sessionId: string): void {
    if (!this.isTerminalRecoveryPending(sessionId)) return
    this.terminalRecoveryStates ??= new Map(
      (this.terminalController.create ? this.store.terminalRecoverySessions() : [])
        .map(({ id }) => [id, 'pending']),
    )
    this.terminalRecoveryStates.set(sessionId, 'settled')
    this.startupTerminalQueues.delete(sessionId)
    this.clearTerminalQueueRetry(sessionId)
    this.forgetTerminalQueueWait(sessionId)
  }

  private async reconcileReopenedTerminalStatus(
    sessionId: string,
    session: SessionDetail,
  ): Promise<SessionDetail> {
    if (
      session.status === 'idle' ||
      session.pendingPermission ||
      session.pendingUserInput ||
      session.failedPrompt ||
      session.queuedDispatch
    ) {
      return session
    }
    if (await this.terminalController.inputReady?.(sessionId) !== true) {
      return session
    }
    this.liveTranscriptWatermarks.set(sessionId, new Date().toISOString())
    const updated = await this.store.updateIf(sessionId, (current) => {
      if (
        current.status === 'idle' ||
        current.pendingPermission ||
        current.pendingUserInput ||
        current.failedPrompt ||
        current.queuedDispatch
      ) {
        return false
      }
      current.status = 'idle'
      current.activity = undefined
      return true
    })
    return updated ?? this.store.readAfterWrites(sessionId)
  }

  private assertTerminalQueueSettled(
    sessionId: string,
    allowRecoveryPending = false,
  ): void {
    if (this.stopped) {
      throw Object.assign(new Error('The session service is stopping'), { uncertainDelivery: false })
    }
    if (!allowRecoveryPending) this.assertTerminalRecoverySettled(sessionId)
    if (this.store.terminalQueueDispatch(sessionId) ||
        this.pendingTerminalPromptDispatches.has(sessionId)) {
      throw Object.assign(
        new Error('A queued prompt is still awaiting durable delivery confirmation. Wait before sending more work.'),
        { statusCode: 409, uncertainDelivery: false },
      )
    }
  }

  private assertRecoverySeedSettled(sessionId: string): void {
    if (this.store.recoverySeed(sessionId)) {
      throw queueConflict('The recovery brief must be admitted before slash commands can run. Recover the conversation if context rebuilding failed.')
    }
  }

  private assertRecoverySeedReplacementAvailable(sessionId: string): void {
    const seed = this.store.recoverySeed(sessionId)
    if (
      this.recoverySeedDispatches.has(sessionId) ||
      (seed && seed.state !== 'failed')
    ) {
      throw queueConflict('The recovery brief has not settled. Wait before replacing the conversation.')
    }
  }

  private async assertRecoveryBackgroundTasksSettled(
    sessionId: string,
  ): Promise<void> {
    let snapshot: BackgroundTaskSnapshot
    try {
      snapshot = await this.listBackgroundTasks(sessionId, { forRuntimeAction: true })
    } catch (error) {
      throw Object.assign(new Error(
        'Background tasks could not be checked. Retry before recovering the conversation.',
        { cause: error },
      ), { statusCode: 409 })
    }
    if (hasActiveBackgroundTasks(snapshot)) {
      throw Object.assign(new Error(
        'Wait for queued or running background tasks to finish before recovering the conversation',
      ), { statusCode: 409 })
    }
  }

  private async settleTerminalQueue(sessionId: string): Promise<boolean> {
    const pending = this.pendingTerminalQueueSettlements.get(sessionId)
    if (!pending || this.stopped || this.deletingSessions.has(sessionId) || Date.now() < pending.retryAt) {
      return false
    }
    if (!this.store.get(sessionId)) {
      this.pendingTerminalQueueSettlements.delete(sessionId)
      this.startupTerminalQueues.delete(sessionId)
      return false
    }
    let settled: SessionDetail
    try {
      if (pending.outcome.kind === 'feedback') {
        const feedback = await this.terminalCommandFeedback(
          sessionId, pending.outcome.command, pending.outcome.before, true, pending.startsNoTurn,
        )
        if (this.stopped) return false
        pending.outcome = {
          kind: 'accepted', startedTurn: feedback.startedTurn, notice: feedback.notice, handedAt: pending.outcome.handedAt,
        }
        pending.overlayOpen = feedback.overlayOpen
      }
      if (
        pending.retryAt > 0 &&
        pending.outcome.kind === 'accepted' &&
        !pending.outcome.startedTurn &&
        !pending.startsNoTurn &&
        this.terminalController.capture
      ) {
        const pane = await this.terminalController.capture(sessionId)
        if (!pane) throw new Error('The terminal is unavailable for delivery confirmation')
        pending.overlayOpen = isTerminalOverlay(pane)
        if (isTerminalAgentWorking(pane)) {
          pending.outcome = { ...pending.outcome, startedTurn: true }
        }
      }
      settled = await this.store.settleTerminalQueuedPrompt(
        sessionId, pending.dispatchId, pending.outcome,
      )
    } catch (error) {
      pending.retryAt = Date.now() + pending.retryDelay
      pending.retryDelay = Math.min(pending.retryDelay * 2, 60_000)
      this.publishError(sessionId, new Error(
        pending.outcome.kind === 'feedback'
          ? 'The queued command was delivered, but its response could not be read. The queue is held while observation is retried; the command will not be sent again.'
          : 'The queued prompt is held pending durable delivery confirmation and will not be sent again automatically.',
        { cause: error },
      ))
      return false
    }
    this.pendingTerminalQueueSettlements.delete(sessionId)
    if ((pending.outcome.kind === 'failed' && !pending.quiet) ||
        (pending.outcome.kind === 'accepted' && pending.outcome.startedTurn) ||
        !settled.queuedPrompts?.length) {
      this.startupTerminalQueues.delete(sessionId)
    }
    if (this.stopped) return false
    if (pending.outcome.kind === 'failed' && pending.quiet) {
      // The head is back in the queue whether or not the wait is shown.
      if (!this.waitForTerminalQueueComposer(sessionId, settled, settled.queuedPrompts?.[0]?.id || '')) {
        this.publish(settled)
      }
      return false
    }
    if (pending.outcome.kind === 'failed' && pending.outcome.uncertain) {
      this.forgetTerminalQueueWait(sessionId)
      this.publish(settled)
      this.emit('event', {
        type: 'error',
        sessionId,
        message: pending.failureMessage || 'The queued prompt delivery could not be confirmed',
        failedPrompt: settled.failedPrompt?.content,
        failedPromptAt: settled.failedPrompt?.failedAt,
      })
      return false
    }
    if (pending.outcome.kind === 'failed') {
      this.forgetTerminalQueueWait(sessionId)
      this.publish(settled)
      this.emit('event', {
        type: 'error',
        sessionId,
        message: pending.failureMessage || 'The queued prompt could not be delivered',
        failedPrompt: settled.failedPrompt?.content,
        failedPromptAt: settled.failedPrompt?.failedAt,
      })
      return false
    }
    this.forgetTerminalQueueWait(sessionId)
    this.publish(settled)
    // A steer now at the head is polled for while the turn runs: the one this
    // delivery started, or the one a delivered steer joined.
    if (pending.overlayOpen) {
      this.retryTerminalQueueClaim(sessionId)
    } else if (settled.queuedPrompts?.[0]?.steer) {
      this.retryTerminalQueueClaim(sessionId)
    }
    return !pending.overlayOpen && settled.status === 'idle'
  }

  private async dispatchTargetedTerminalPrompt(
    sessionId: string,
    prompt: QueuedPrompt,
    delivery: QueuedDelivery,
  ): Promise<void> {
    const before = await this.terminalController.capture?.(sessionId)
    if (before && (isTerminalOverlay(before) || isTerminalAgentWorking(before))) {
      throw queueConflict('The terminal is busy or showing a dialog. Close it or wait before sending this edit.')
    }
    const current = await this.store.readAfterWrites(sessionId)
    if (
      this.stopped || this.deletingSessions.has(sessionId) ||
      current.status !== 'idle' || current.pendingPermission || current.pendingUserInput
    ) {
      throw queueConflict('The session is changing state. This edit was not sent.')
    }
    const dispatchedAt = new Date().toISOString()
    try {
      delivery.submit()
      const handedAt = Date.now()
      if (!(await this.terminalController.send(sessionId, prompt.content, false))) {
        delivery.refuse()
        throw queueConflict('The owning terminal is no longer available.')
      }
      this.awaitTranscriptEcho(sessionId, handedAt)
    } catch (error) {
      if (terminalRefused(error)) delivery.refuse()
      throw error
    }
    delivery.accept()
    const handedAt = new Date().toISOString()
    if (prompt.command) {
      const feedback = await this.terminalCommandFeedback(sessionId, prompt.content, before)
      this.publish(await this.store.addMessage(sessionId, {
        id: randomUUID(), role: 'notice', content: feedback.notice,
        createdAt: new Date().toISOString(),
      }))
      if (!feedback.startedTurn) return
    }
    this.publish(await this.store.markTerminalPromptDispatched(
      sessionId, dispatchedAt, undefined, prompt.command ? undefined : {
        id: randomUUID(), dispatchedAt, content: prompt.content, handedAt,
      },
    ))
  }

  private async serializeQueue<T>(
    sessionId: string,
    operation: () => Promise<T>,
  ): Promise<T> {
    if (this.stopped) throw new Error('The session service is stopping')
    const previous = this.queueOperations.get(sessionId) || Promise.resolve()
    const current = previous.catch(() => undefined).then(operation)
    this.queueOperations.set(sessionId, current)
    try {
      return await current
    } finally {
      if (this.queueOperations.get(sessionId) === current) {
        this.queueOperations.delete(sessionId)
      }
    }
  }

  private async serializeTerminalAdmission<T>(
    sessionId: string,
    operation: () => Promise<T>,
  ): Promise<T> {
    const previous =
      this.terminalAdmissionOperations.get(sessionId) || Promise.resolve()
    const current = previous.catch(() => undefined).then(operation)
    this.terminalAdmissionOperations.set(sessionId, current)
    try {
      return await current
    } finally {
      if (this.terminalAdmissionOperations.get(sessionId) === current) {
        this.terminalAdmissionOperations.delete(sessionId)
        this.terminalAdmissionDispatched.delete(sessionId)
      }
    }
  }

  private async serializeTerminalImmediate<T>(
    sessionId: string,
    operation: (releaseOrder: () => void) => Promise<T>,
  ): Promise<T> {
    const previous =
      this.terminalImmediateOperations.get(sessionId) || Promise.resolve()
    let released = false
    let resolveOrder = () => {}
    const current = new Promise<void>((resolve) => {
      resolveOrder = resolve
    })
    const releaseOrder = () => {
      if (released) return
      released = true
      resolveOrder()
    }
    const result = previous.catch(() => undefined).then(() => operation(releaseOrder))
    this.terminalImmediateOperations.set(sessionId, current)
    try {
      return await result
    } finally {
      releaseOrder()
      if (this.terminalImmediateOperations.get(sessionId) === current) {
        this.terminalImmediateOperations.delete(sessionId)
      }
    }
  }

  private assertStartupDispatchSettled(sessionId: string, enqueue: boolean): void {
    if (!enqueue && this.terminalAdmissionDispatched.has(sessionId)) {
      throw Object.assign(new Error(
        'An earlier startup request was already dispatched. Wait for its turn or use Queue for this request.',
      ), { statusCode: 409 })
    }
  }

  private requestPermission(
    sessionId: string,
    request: PermissionRequest,
  ): Promise<PermissionRequestResult> {
    if (this.stopped || this.deletingSessions.has(sessionId) || !this.store.get(sessionId)) {
      return Promise.resolve({ kind: 'user-not-available' })
    }
    const requestId = randomUUID()
    const permission: PendingPermission = {
      requestId,
      title: permissionTitle(request),
      kind: request.kind,
      options: [
        { optionId: 'allow-once', name: 'Allow once', kind: 'allow_once' },
        { optionId: 'reject', name: 'Reject', kind: 'reject_once' },
      ],
    }

    return new Promise<PermissionRequestResult>((resolve) => {
      const pending = { sessionId, resolve }
      this.permissions.set(requestId, pending)
      void this.store
        .update(sessionId, (session) => {
          if (this.stopped || this.deletingSessions.has(sessionId) ||
              this.permissions.get(requestId) !== pending) {
            throw new Error('Permission request is no longer pending')
          }
          session.pendingPermission = permission
          session.status = 'waiting'
          session.activity = permission.title
        })
        .then((session) => {
          if (this.permissions.get(requestId) === pending) this.publish(session)
        })
        .catch((error: unknown) => {
          if (this.permissions.get(requestId) !== pending) return
          this.permissions.delete(requestId)
          pending.resolve({ kind: 'user-not-available' })
          this.publishError(sessionId, error)
        })
    })
  }

  private copilotPlanHandler(owner: () => CopilotSessionLike | undefined): ExitPlanModeHandler {
    return (request, { sessionId }) => {
      const session = owner()
      if (!session || this.sessions.get(sessionId) !== session) return { approved: false }
      const generation = this.sdkOwnerGenerations.get(sessionId)
      const transportIsOpen = captureCopilotPlanTransport(this.client, session)
      const isLive = () => !this.stopped && !this.closingSessions.has(sessionId) &&
        !this.deletingSessions.has(sessionId) && this.sessions.get(sessionId) === session &&
        this.sdkOwnerGenerations.get(sessionId) === generation && session._isDisconnected?.() === false && transportIsOpen()
      const markdown = verifiedPlanMarkdown(request.planContent)
      const actions = COPILOT_PLAN_ACTIONS.filter((action) => request.actions.includes(action))
      if (!markdown || !actions.length || !request.requestId?.trim()) {
        this.publishError(sessionId, new Error('Copilot did not supply a verifiable plan and choices. The plan was not approved.'))
        return { approved: false }
      }
      return this.planApprovals.request(sessionId, request.requestId, { provider: 'copilot', markdown, actions }, isLive,
        (action, feedback) => action
          ? { approved: true, selectedAction: action }
          : { approved: false, ...(feedback ? { feedback } : {}) })
    }
  }

  private requestElicitation(
    context: ElicitationContext,
  ): Promise<ElicitationResult> {
    const sessionId = context.sessionId
    if (this.stopped || this.deletingSessions.has(sessionId) || !this.store.get(sessionId)) {
        return Promise.resolve({ action: 'cancel' })
    }
    if (this.planApprovals.has(sessionId)) return Promise.resolve({ action: 'cancel' })
    if (context.mode === 'url') {
        return Promise.reject(
          new Error('URL elicitation is not supported by Agentic Remote'),
        )
    }
    const question = context.message.trim()
    const form = userInputFormFromSchema(context.requestedSchema)
    if (!question || !form) {
        return Promise.reject(
          new Error('Agentic Remote received an unsupported elicitation form'),
        )
    }
    const requestId = randomUUID()
    const pending: PendingUserInput = {
        requestId,
        question,
        choices: [],
        allowFreeform: false,
        form,
    }
    return new Promise<ElicitationResult>((resolve) => {
        const owner = { sessionId, resolve }
        this.elicitations.set(requestId, owner)
        void this.store
          .update(sessionId, (session) => {
            if (this.stopped || this.deletingSessions.has(sessionId) ||
                session.pendingUserInput?.planApproval || this.planApprovals.has(sessionId) ||
                this.elicitations.get(requestId) !== owner) {
              throw new Error('Elicitation request is no longer pending')
            }
            session.pendingUserInput = pending
            session.status = 'waiting'
            session.activity = pending.question
          })
          .then((session) => {
            if (this.elicitations.get(requestId) === owner) this.publish(session)
          })
          .catch((error: unknown) => {
            if (this.elicitations.get(requestId) !== owner) return
            this.elicitations.delete(requestId)
            owner.resolve({ action: 'cancel' })
            this.publishError(sessionId, error)
          })
    })
  }

  private requestUserInput(
    sessionId: string,
    request: UserInputRequest,
  ): Promise<UserInputResponse> {
    if (this.stopped || this.deletingSessions.has(sessionId) || !this.store.get(sessionId)) {
      return Promise.resolve({ answer: '', wasFreeform: true })
    }
    if (this.planApprovals.has(sessionId)) return Promise.resolve({ answer: '', wasFreeform: true })
    const requestId = randomUUID()
    const pending: PendingUserInput = {
      requestId,
      question: request.question,
      choices: request.choices || [],
      allowFreeform: request.allowFreeform ?? true,
    }
    return new Promise<UserInputResponse>((resolve) => {
      const owner = { sessionId, providerRequestId: request.requestId, resolve }
      this.userInputs.set(requestId, owner)
      void this.store
        .update(sessionId, (session) => {
          if (this.stopped || this.deletingSessions.has(sessionId) ||
              session.pendingUserInput?.planApproval || this.planApprovals.has(sessionId) ||
              this.userInputs.get(requestId) !== owner) {
            throw new Error('User input request is no longer pending')
          }
          session.pendingUserInput = pending
          session.status = 'waiting'
          session.activity = pending.question
        })
        .then((session) => {
          if (this.userInputs.get(requestId) === owner) this.publish(session)
        })
        .catch((error: unknown) => {
          if (this.userInputs.get(requestId) !== owner) return
          this.userInputs.delete(requestId)
          owner.resolve({ answer: '', wasFreeform: true })
          this.publishError(sessionId, error)
        })
    })
  }

  private completeSdkUserInput(
    sessionId: string,
    result: { requestId: string; answer?: string; wasFreeform?: boolean },
  ): void {
    if (!result.requestId || this.stopped || this.deletingSessions.has(sessionId)) return
    for (const [requestId, owner] of this.userInputs) {
      if (owner.sessionId !== sessionId || owner.providerRequestId !== result.requestId) continue
      this.userInputs.delete(requestId)
      void retryPromptSettlement(
        () => !this.stopped && !this.deletingSessions.has(sessionId) && this.store.has(sessionId),
        () => this.store.clearPendingRequest(sessionId, 'pendingUserInput', requestId, (stored) => {
          if (stored.status !== 'waiting') return { status: stored.status, activity: stored.activity }
          return this.activePrompts.has(sessionId)
            ? { status: 'running', activity: 'Continuing' }
            : { status: 'idle' }
        }),
        (error) => this.publishError(sessionId, error),
      ).then((updated) => {
        if (!updated) return
        this.publish(updated)
        this.wakeSdkQueue(sessionId)
      }).catch((error: unknown) => this.publishError(sessionId, error))
      owner.resolve({ answer: result.answer ?? '', wasFreeform: result.wasFreeform ?? (result.answer === undefined) })
      return
    }
  }

  private publish(session: SessionDetail): void {
    if (this.stopped) return
    // A closed session left the list with its removal; a write that lands
    // afterwards must not put it back on any client.
    if (this.store.isClosed(session.id)) return
    this.emit('event', { type: 'session.upserted', session: this.publicSession(session) })
  }

  private publicSession(session: SessionDetail): SessionDetail {
    session = this.queuedDispatches.view(session)
    if (session.executionMode !== 'tmux' && !this.externalSessionIds.has(session.id)) {
      const foregroundTurnActive = session.status === 'running' && this.activePrompts.has(session.id)
      session = { ...session, foregroundTurnActive, foregroundTurnId: undefined }
    } else if (session.foregroundTurnActive !== undefined && session.status !== 'running') {
      session = { ...session, foregroundTurnActive: false }
    }
    const queued = session.queuedPrompts?.[0]
    const unresolvedFolderTrust: QueueState | undefined =
      queued?.folderTrustRequestId && queued.folderTrustRequestId !== session.pendingPermission?.requestId
        ? {
          state: 'waiting',
          promptId: queued.id,
          message: 'Folder trust was not answered in Agentic Remote. Remove this queued message and send it again after trusting the folder.',
          updatedAt: queued.createdAt,
        }
        : undefined
    const retainedQueueState: QueueState | undefined =
      queued && (session.interruption || session.archivedAt)
        ? {
          state: 'waiting',
          promptId: queued.id,
          message: QUEUE_REOPEN_MESSAGE,
          updatedAt: session.interruption?.detectedAt ?? session.archivedAt ?? session.updatedAt,
        }
        : undefined
    const queueState =
      retainedQueueState ?? unresolvedFolderTrust ?? this.terminalQueueStates.get(session.id) ?? session.queueState
    session = queueState && session.queuedPrompts?.[0]?.id === queueState.promptId
      ? { ...session, queueState }
      : session.queueState
        ? { ...session, queueState: undefined }
        : session
    const quiet = this.terminalHandoffQuiet.get(session.id)
    const handoff = quiet?.shells ? this.store.terminalHandoff(session.id) : undefined
    // A question or permission still open is what the session waits on,
    // whatever the log's status says once the turn is over.
    if (
      handoff !== undefined && handoff.id === quiet?.id && handoff.startedEventId === undefined &&
      !session.pendingUserInput && !session.pendingPermission
    ) {
      session = { ...session, deliveryHeldBy: 'background-commands' }
    }
    const failed = session.failedPrompt
    if (!failed) return session
    const current = this.store.failedPrompt(session.id)
    const receipt = this.store.recoveryResend(session.id)
    const obsolete = !current || current.failedAt !== failed.failedAt || current.content !== failed.content
    // A resend still out is hidden too: shown under its new token, the line
    // would flip to a different failure mid-send and lose its button.
    const accepted = this.recoveryClaims.has(failed.failedAt) ||
      (receipt && receipt.failedAt === failed.failedAt && receipt.accepted)
    return obsolete
      ? { ...session, failedPrompt: undefined }
      : accepted
        ? { ...session, failedPrompt: undefined, recoveryAcknowledgementPending: true }
        : { ...session, failedPrompt: current }
  }

  private publishError(sessionId: string, error: unknown): void {
    if (this.stopped) return
    this.emit('event', {
      type: 'error',
      sessionId,
      message: error instanceof Error ? error.message : String(error),
    })
  }

  listSessionPaneRoots() {
    return this.terminalController.listSessionPaneRoots?.() ?? Promise.resolve([])
  }

  /** Retires probes before the CLI canary removes their abandoned workspaces. */
  async retireLeftoverTerminalProbes(workspaces: string): Promise<void> {
    if (!this.terminalController.endLeftoverProbes) {
      throw new Error('This computer cannot start terminal sessions')
    }
    // Remove provider files only for sessions previously retired as probes.
    await this.terminalController.endLeftoverProbes(
      workspaces, (id) => this.store.isRetiredSession(id),
      async (leftover) => {
        if (!this.store.isRetiredSession(leftover)) return
        this.forgetEventLog(leftover)
        await removeCopilotSessionFiles(leftover)
      },
    )
  }

  /**
   * Starts Copilot in a disposable tmux session to see whether this version
   * still starts in a way the app can drive, then removes it and its files.
   */
  async probeTerminalStartup(cwd: string, signal?: AbortSignal, id: string = randomUUID()): Promise<void> {
    if (!isCliCanarySessionId(id)) throw new Error('Invalid CLI canary session ID')
    if (!this.terminalController.probeStartup) {
      throw new Error('This computer cannot start terminal sessions')
    }
    // Never offered as a session: discovery ignores it from the start, and it
    // stays retired should the service stop before it is removed.
    this.deletedSessionIds.add(id)
    await this.store.retireSessionIds([id])
    try {
      await this.terminalController.probeStartup(id, cwd, signal)
    } finally {
      this.forgetEventLog(id)
      await removeCopilotSessionFiles(id)
    }
  }

  /** Ends any probe still running; its own call then removes its files. */
  async endTerminalProbes(workspaces: string): Promise<void> {
    await this.terminalController.endLeftoverProbes?.(workspaces, (id) => this.store.isRetiredSession(id))
  }

  /** A problem that needs someone's attention: shown and sent as a notification. */
  publishAlert(message: string): void {
    if (this.stopped) return
    this.emit('event', { type: 'error', message, notify: true })
  }

  private async validateDirectory(inputPath: string): Promise<string> {
    return validateSessionDirectory(inputPath)
  }
}
