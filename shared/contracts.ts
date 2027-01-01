import type { ManagerEvent } from './manager.js'
import type { SettingsProfileSnapshot } from './settings-profile.js'
import type { NotificationsChanged, ScheduleRunNotification } from './notification-center.js'
import type { SchedulerChanged } from './schedules.js'
import type { ScheduleProposalsChanged } from './schedule-proposals.js'
import type { PromptAcceptanceReceipt, TerminationAcknowledgement } from './launch-identity.js'

export type SessionStatus = 'idle' | 'running' | 'waiting' | 'error'
export type AgentMode = 'interactive' | 'plan' | 'autopilot'
export type AgentProvider = 'copilot' | 'claude'
export type SessionExecutionMode = 'tmux' | 'sdk'
export type RuntimeReasoningEffort = 'low' | 'medium' | 'high' | 'xhigh' | 'max'

export interface AgentProviderCapability {
  id: AgentProvider
  name: string
  available: boolean
  terminalBacked: boolean
  supportsTmuxMigration?: boolean
  supportsBackgroundTasks?: boolean
  supportsQueuedPromptDispatch?: boolean
  /** Existing immediate follow-up delivery; absence means steering is unknown. */
  supportsSteering?: boolean
  supportsSessionResources?: boolean
  supportsContextRecovery?: boolean
  supportsSessionRetention?: boolean
  /** Close keeps the session reopenable instead of deleting it. */
  supportsRecoverableClose?: boolean
  /** Answers side questions about a session without prompting it. */
  supportsSideQuestions?: boolean
  /** Skips the failed message a queue waits behind (#1052). */
  supportsSkipFailedPrompt?: boolean
  supportsSessionFork?: boolean
  /** A fork can be given its own context size (`contextTier`). */
  supportsForkContextTier?: boolean
  /** Reads a tool call's complete arguments and output from the session's event log. */
  supportsActivityDetails?: boolean
  /** Reads one background task whole (`…/tasks/:taskId`), and lists summaries on request. */
  supportsBackgroundTaskDetails?: boolean
  supportsLaunchIdentity?: boolean
  /** A queued `/model <id>` switches a terminal session's model in place, beside background shells too. */
  supportsModelSwitchCommand?: boolean
  unavailableReason?: string
}

export type SessionResourceScope = 'session' | 'workspace' | 'last-known' | 'unavailable'

export interface SessionResourceSnapshot {
  sessionId: string
  provider: AgentProvider
  scope: SessionResourceScope
  capturedAt: string
  message?: string
  totalCount?: number
  truncated?: boolean
}

export type SessionResourceSource =
  | 'project' | 'inherited' | 'user' | 'plugin' | 'builtin' | 'custom' | 'unknown'

export interface SessionSkillSummary {
  name: string
  description?: string
  commandName?: string
  argumentHint?: string
  source?: SessionResourceSource
  enabled?: boolean
  userInvocable?: boolean
  pluginName?: string
}

export interface SessionSkillsSnapshot extends SessionResourceSnapshot {
  skills: SessionSkillSummary[]
}

export interface ManagedSessionSkillsSnapshot extends SessionSkillsSnapshot {
  computerId: string
}

export type SessionMcpStatus =
  | 'connected' | 'failed' | 'needs-auth' | 'pending' | 'disabled'
  | 'stopped' | 'not_configured' | 'unknown'

export interface SessionMcpServerSummary {
  name: string
  status: SessionMcpStatus
  source?: SessionResourceSource
  transport?: 'stdio' | 'http' | 'sse' | 'memory'
  enabled?: boolean
  toolCount?: number
  pluginName?: string
}

export interface SessionMcpServersSnapshot extends SessionResourceSnapshot {
  servers: SessionMcpServerSummary[]
}

export interface ManagedSessionMcpServersSnapshot extends SessionMcpServersSnapshot {
  computerId: string
}

export type MessageRole = 'user' | 'assistant' | 'activity' | 'notice'
export type ActivityStatus = 'pending' | 'running' | 'completed' | 'failed'
export type ActivityKind = 'tool' | 'skill' | 'agent'

/** One text of a tool call, as plain text without terminal colours or NUL. */
export interface ActivityDetailText {
  /** At most `ACTIVITY_DETAIL_TEXT_LIMIT_BYTES` of UTF-8. */
  text: string
  /** Whether `text` is only the start of a longer value. */
  truncated: boolean
  /** The UTF-8 size of the whole value, in bytes. */
  originalBytes: number
}

export interface ActivityDetailArguments extends ActivityDetailText {
  /** A shell `command`, other arguments as pretty JSON, or arguments given as text. */
  format: 'command' | 'json' | 'text'
}

/** A tool call's complete detail, read from its session's event log on request. */
export interface ActivityDetail {
  toolCallId: string
  toolName: string
  mcpServerName?: string
  mcpToolName?: string
  kind: ActivityKind
  status: 'running' | 'completed' | 'failed'
  startedAt?: string
  completedAt?: string
  durationMs?: number
  arguments?: ActivityDetailArguments
  result?: ActivityDetailText
  error?: ActivityDetailText
}

export interface TaskCompletionEvidence {
  source: 'root-task-complete'
  toolCallId: string
  completedAt: string
}

export interface ChatMessage {
  id: string
  role: MessageRole
  content: string
  createdAt: string
  /** Positive provider handoff evidence; admission or a retained user row is not delivery. */
  deliveryConfirmed?: boolean
  /** Locally retained user echoes, unlike records read from the provider's transcript. */
  deliveryState?: 'pending' | 'refused' | 'uncertain'
  /** App-owned context/control input, not a prompt authored by the user. */
  appGenerated?: boolean
  streaming?: boolean
  activityStatus?: ActivityStatus
  activityKind?: ActivityKind
  activityGroupId?: string
  activityResult?: string
  activityDurationMs?: number
  taskCompletion?: TaskCompletionEvidence
}

export interface PermissionOption {
  optionId: string
  name: string
  kind: string
}

export interface PendingPermission {
  requestId: string
  title: string
  kind?: string
  choiceCount?: number
  options: PermissionOption[]
  answerInTerminal?: true
  stale?: boolean
}

export type UserInputFieldValue = string | number | boolean | string[]
export const USER_INPUT_ARRAY_LIMIT = 32
export const USER_INPUT_TEXT_LIMIT = 20_000
export const USER_INPUT_REPLY_BODY_LIMIT = 1024 * 1024

export interface UserInputFieldOption {
  value: string
  label: string
}

export interface UserInputField {
  name: string
  title: string
  description?: string
  type: 'string' | 'number' | 'integer' | 'boolean' | 'array'
  required: boolean
  default?: UserInputFieldValue
  options?: UserInputFieldOption[]
  minLength?: number
  maxLength?: number
  minimum?: number
  maximum?: number
  minItems?: number
  maxItems?: number
  format?: 'email' | 'uri' | 'date' | 'date-time'
}

export interface UserInputForm {
  fields: UserInputField[]
}

export const COPILOT_PLAN_ACTIONS = ['interactive', 'exit_only', 'autopilot', 'autopilot_fleet'] as const
export const PLAN_APPROVAL_ACTIONS = [...COPILOT_PLAN_ACTIONS, 'approve_plan'] as const
export type PlanApprovalAction = typeof PLAN_APPROVAL_ACTIONS[number]
export const PLAN_FEEDBACK_LIMIT = 2_000

export interface PlanApproval {
  provider: 'copilot' | 'claude'
  markdown: string
  actions: PlanApprovalAction[]
  backend?: 'terminal'
  terminalState?: 'review-in-terminal' | 'submitted' | 'uncertain'
  nativeLabels?: Partial<Record<PlanApprovalAction, string>>
}

export interface PendingUserInput {
  requestId: string
  question: string
  choices: string[]
  allowFreeform: boolean
  multiSelect?: boolean
  form?: UserInputForm
  mcpServerName?: string
  planApproval?: PlanApproval
  stale?: boolean
}

export type SessionRecoveryReason =
  | 'provider-error'
  | 'stale-sdk-interaction'
  | 'manual'

export interface SessionRecoveryInfo {
  recoveredAt: string
  archivedMessageCount: number
  contextMessageCount: number
  contextTruncated: boolean
  reason: SessionRecoveryReason
}

export interface SessionRestartRecovery {
  state: 'recovering' | 'waiting-permission' | 'interrupted' | 'failed'
  detectedAt: string
  message?: string
}

export interface QueuedPrompt {
  id: string
  content: string
  createdAt: string
  // A first message held until this particular folder-trust card is answered.
  folderTrustRequestId?: string
  // A slash command reports what it printed rather than starting a turn, so
  // draining it has to follow the command path and not the prompt one.
  command?: boolean
  // A steer the busy terminal could not take yet. It is typed into the
  // running turn as soon as the composer is back, rather than after the turn.
  steer?: boolean
  // When the reader pressed Stop with this waiting. Nothing drains it until
  // they let that Stop's queue go (#1170).
  stoppedAt?: string
}

export interface QueuedPromptDispatch {
  attemptId: string
  promptId: string
  content: string
  command?: boolean
  startedAt: string
  state: 'dispatching' | 'uncertain'
  message?: string
  original?: QueuedPrompt
  originalIndex?: number
  recoveryFailedAt?: string
  prepared?: {
    status: SessionStatus
    activity?: string
    updatedAt: string
    revision: number
  }
}

export interface DispatchQueuedPromptInput {
  content: string
}

export interface DispatchConfirmedQueuedPromptInput extends DispatchQueuedPromptInput {
  /** Exact text of the selected queue row, before editing. */
  expectedContent: string
}

export interface QueuedPromptDispatchResult {
  promptId: string
  attemptId?: string
  outcome: 'sent' | 'refused' | 'uncertain'
  session?: SessionDetail
  message?: string
  /** True only after the original queue item has durably been released. */
  restored?: boolean
  /** An accepted delivery can still have an uncommitted queue disposition. */
  delivery?: 'accepted' | 'unknown'
}

export interface QueueState {
  state: 'waiting' | 'error'
  promptId: string
  message: string
  updatedAt: string
  retryAt?: string
}

export interface SessionRuntimeInfo {
  model?: string
  reasoningEffort?: string
  contextTier?: string
  contextTokens?: number
  contextTokenLimit?: number
  contextEstimated?: boolean
  mode?: string
  allowAllPermissions?: boolean
  updateAvailable?: string
  /** When the hub last relaunched with these settings; older log events don't override them. */
  configuredAt?: string
}

export type BackgroundTaskStatus =
  | 'queued'
  | 'running'
  | 'completed'
  | 'failed'
  | 'cancelled'
export type BackgroundTaskKind = 'agent' | 'shell'
export type BackgroundTaskExecutionMode = 'sync' | 'background'
export type BackgroundTaskAttachmentMode = 'attached' | 'detached'

export interface BackgroundTaskProgressLine {
  message: string
  timestamp: string
}

export interface BackgroundTaskProgress {
  type: BackgroundTaskKind
  recentActivity?: BackgroundTaskProgressLine[]
  latestIntent?: string
  recentOutput?: string
  pid?: number
}

export interface BackgroundTask {
  id: string
  type: BackgroundTaskKind
  description: string
  status: BackgroundTaskStatus
  startedAt: string
  completedAt?: string
  activeTimeMs?: number
  activeStartedAt?: string
  error?: string
  agentType?: string
  prompt?: string
  result?: string
  latestResponse?: string
  model?: string
  resolvedModel?: string
  executionMode?: BackgroundTaskExecutionMode
  command?: string
  attachmentMode?: BackgroundTaskAttachmentMode
  pid?: number
  progress?: BackgroundTaskProgress
  canCancel: boolean
}

export interface BackgroundTaskSnapshot {
  tasks: BackgroundTask[]
  runningCount: number
  supported: boolean
  /** From the full SDK roster, even when the running agent is outside `tasks`. */
  hasRunningBackgroundAgent?: boolean
  /**
   * Set when `tasks` are summaries (`summarizeBackgroundTask`), as a browser
   * that asks is sent: a task's long text is cut or left out, and
   * `GET …/tasks/:taskId` reads it whole. Absent, every task is whole.
   */
  summary?: true
}

export interface RuntimeModelOption {
  id: string
  name: string
  description?: string
  reasoningEfforts: RuntimeReasoningEffort[]
  /** The provider's default; set only when it is one of `reasoningEfforts`. */
  defaultReasoningEffort?: RuntimeReasoningEffort
  contextTiers: Array<'default' | 'long_context'>
  contextTokenLimits?: {
    default?: number
    long_context?: number
  }
}

export interface RuntimeOptions {
  current: SessionRuntimeInfo
  models: RuntimeModelOption[]
  status?: SessionStatus
}

export interface ProviderRuntimeOptions {
  models: RuntimeModelOption[]
}

export interface ConfigureRuntimeInput {
  model: string
  reasoningEffort?: RuntimeReasoningEffort
  contextTier: 'default' | 'long_context'
  mode?: AgentMode
  /** The model the settings were based on; checked, never stored or passed to Copilot. */
  baseModel?: string
}

export interface SessionRetention {
  pinned: boolean
  idleDays?: number
}

/**
 * A field-level retention edit. Omitted fields keep their current value and
 * `idleDays: null` disables archival, so concurrent edits of different fields
 * from separate devices never overwrite each other.
 */
export interface SessionRetentionPatch {
  pinned?: boolean
  idleDays?: number | null
}

/**
 * What a closed session was about, kept with it so it can be recognised and
 * reopened: worked out from its transcript when it closed, with no model call.
 */
export interface ClosedSessionContext {
  title: string
  cwd: string
  /** The last few prompts, oldest first, each on one line and bounded. */
  prompts: string[]
  /** An excerpt of the last reply, when there was one. */
  reply?: string
}

/**
 * Why a session was interrupted:
 * - `terminal-stopped`: its terminal was not running when the session was
 *   viewed or recovered.
 * - `restart`: the service restarted while the session was working, or while
 *   an SDK reply was in flight.
 * - `relaunch-failed`: starting its terminal again failed.
 * - `queue-held`: queued work waits for an explicit Reopen.
 * - `recovery-cancelled`: a recovered SDK turn was cancelled.
 */
export type SessionInterruptionCause =
  | 'terminal-stopped'
  | 'restart'
  | 'relaunch-failed'
  | 'queue-held'
  | 'recovery-cancelled'

export interface SessionInterruption {
  detectedAt: string
  previousStatus: SessionStatus
  /** Absent on interruptions recorded before causes were kept. */
  cause?: SessionInterruptionCause
  /** The error behind the cause, bounded; only a failed relaunch has one. */
  message?: string
}

export interface SessionSummary {
  /** Same-computer parent, retained even when the original is no longer listed. */
  forkedFrom?: { sessionId: string; title: string; forkedAt: string }
  id: string
  launchId?: string
  promptReceipts?: PromptAcceptanceReceipt[]
  /** Durable admission fence for acknowledged cancellation. */
  launchStopping?: boolean
  launchTermination?: TerminationAcknowledgement
  revision?: number
  provider?: AgentProvider
  executionMode?: SessionExecutionMode
  cwd: string
  title: string
  updatedAt: string
  status: SessionStatus
  /** Independent of aggregate running status, which includes background agents. */
  foregroundTurnActive?: boolean
  /** Ephemeral owner-issued target for guarded steering, never inferred from a revision. */
  foregroundTurnId?: string
  isOpen?: boolean
  retention?: SessionRetention
  retentionLastUsedAt?: string
  interruption?: SessionInterruption
  archivedAt?: string
  /**
   * Closed through Agentic Remote: nothing runs for it, and it stays
   * reopenable until it is deleted for good once its retention ends.
   */
  closedAt?: string
  closedContext?: ClosedSessionContext
  queuedCount?: number
  queuedPrompts?: QueuedPrompt[]
  /** A claimed terminal queue head is still awaiting a safe delivery outcome. */
  terminalQueueDispatchPending?: boolean
  /** A queued message is being admitted to the SDK session. */
  sdkQueueAdmissionPending?: boolean
  /**
   * Derived, never stored: Copilot holds the hub's Ctrl+Q delivery, not yet
   * started, until the background commands its finished turn left end (#1127).
   */
  deliveryHeldBy?: 'background-commands'
  /**
   * An accepted recovery resend is still clearing its marker. The marker stays
   * hidden so it cannot be sent twice, but queued work waits until it clears.
   */
  recoveryAcknowledgementPending?: boolean
  queueState?: QueueState
  /** A durable dispatch intent. It must never be retried automatically. */
  queuedDispatch?: QueuedPromptDispatch
  /**
   * A prompt the queue accepted and then could not deliver.
   *
   * The browser cleared its draft the moment the queue took the prompt, and a
   * failure afterwards leaves the text nowhere else. Carried on the session so
   * it survives a disconnected socket and reaches the next snapshot, rather
   * than only being announced once to whoever happened to be listening.
   */
  failedPrompt?: {
    content: string
    /** Opaque recovery decision token; older records use an ISO timestamp. */
    failedAt: string
    reason?: 'terminal-start-timeout'
    /**
     * Set when the text may still be sitting in the terminal's prompt.
     *
     * A paste tmux accepted but that was never seen to arrive is not known to
     * have failed, so sending again can put a second copy beside the first.
     * Carried with the text so the warning survives a reload or a reconnect,
     * where a bare draft looks like anything else waiting to be sent.
     */
    uncertain?: boolean
    /**
     * The tokens this same message had before, oldest first: a resend renames
     * its failure, and a copy in a message box follows the new name.
     */
    replaces?: string[]
  }
  activity?: string
  runtime?: SessionRuntimeInfo
  /**
   * The sessions this one replaced, oldest first, as its conversation was
   * cleared over and over.
   *
   * Clearing is announced as a removal and an arrival, which a client that is
   * asleep or offline never sees. Carrying the lineage in the session itself
   * means a client can still tell, from a snapshot alone, that what it is
   * holding for a session that is gone belongs to this one. It is the whole
   * ancestry rather than the last step because a client can miss several
   * clears in a row, and the ones in between are gone with them.
   */
  replacedSessionIds?: string[]
  recovery?: SessionRecoveryInfo
  /** Recovery of the durable part of an SDK session after its runtime stopped. */
  restartRecovery?: SessionRestartRecovery
  /** A recovery brief that still owns the session and must settle first. */
  recoverySeedState?: 'pending' | 'dispatching' | 'failed'
}

export interface SessionDetail extends SessionSummary {
  messages: ChatMessage[]
  /**
   * Set when `messages` is only the latest part of the transcript, as a read
   * or event socket that asked for a window is sent: the absolute index of
   * the first of them. Absent, `messages` is the whole transcript.
   */
  messagesStart?: number
  /** How many messages the whole transcript has, with `messagesStart`. */
  messagesTotal?: number
  /**
   * Rows from before `messagesStart` the conversation still draws, with a
   * window: running activities, and the activity rows the window's activity
   * is grouped under.
   */
  carriedMessages?: ChatMessage[]
  pendingPermission?: PendingPermission
  pendingUserInput?: PendingUserInput
}

export interface ComputerSummary {
  id: string
  /** Its own identity, where this hub routes to it by another ID since it was paired again. */
  nodeId?: string
  name: string
  isLocal: boolean
  online: boolean
  /** The hub exposes /steer; the owner must also supply a foregroundTurnId. */
  supportsSteerRoute?: boolean
  /** True for verified legacy nodes; absent until the node's support is checked. */
  transcriptionViaHttp?: boolean
  version?: string
  baseUrl?: string
  /** Durable pairing lifetime; stable across reconnects and process restarts. */
  lifecycleGeneration?: string
  /** A fresh hub route cannot inherit a legacy, name-based audio selection. */
  requiresExplicitAudioSelection?: true
  /** Opaque runtime registration lifetime; changes on a same-ID re-pair. */
  registrationId?: string
  providers?: AgentProviderCapability[]
  voice?: VoiceBackendCapability
}

export type SessionOrigin = 'manager' | 'user' | 'discovered' | 'schedule'

export interface SessionProvenance {
  origin: SessionOrigin
  scheduleId?: string
  scheduleRunId?: string
  scheduleName?: string
}

export interface ManagedSession extends SessionDetail {
  /** Hub-owned provenance; never inferred from title, provider or runtime. */
  provenance?: SessionProvenance
  computerId: string
  computerName: string
  /** Hub-derived delivery metadata, not owner-side session provenance. */
  suppressOrdinaryNotifications?: true
}

export interface ManagedRemovedQueuedPrompt {
  session: ManagedSession
  prompt: QueuedPrompt
}

export interface ManagedQueuedPromptDispatchResult
  extends Omit<QueuedPromptDispatchResult, 'session'> {
  session?: ManagedSession
}

export interface PushSettings {
  mutedSessions: string[]
}

export interface PushDeviceSummary {
  managementId: string
  label: string
  generic: boolean
}

export interface PushDeviceEnrollment {
  managementId: string
  grant: string
}

export interface PushDeviceEnrollmentResult extends PushDeviceEnrollment {
  created: boolean
}

export interface NodeInfo {
  id: string
  name: string
  version: string
  eventSocketIdentity?: 1
  skillSettings?: { version: number }
  /** Stores mentions of other sessions with the permission to ask them. */
  sessionReferences?: { version: number }
  providers?: AgentProviderCapability[]
  voice?: VoiceBackendCapability
  hostTelemetry?: import('./host-telemetry.js').HostTelemetryCapability
  scheduleWorktrees?: { version: 1; enabled: boolean }
}

export type VoiceBackendCapability =
  | {
      available: false
      reason: string
    }
  | {
      available: true
      sampleRate: 16_000
      playbackSampleRate: number
      languages: string[]
      sttProfile: string
      ttsVoice: string
      resourceClass: 'low' | 'quality'
    }

export type ServerEvent =
  | { type: 'session.upserted'; session: SessionDetail }
  | {
      type: 'session.removed'
      sessionId: string
      /**
       * Set when the session was replaced rather than deleted, as clearing a
       * conversation does. Without it a client cannot tell the two apart, and
       * discards state that should have moved to the replacement.
       */
      replacedBy?: string
      /** Set when the session was closed and stays reopenable, not deleted. */
      closed?: boolean
    }
  | ({ type: 'session.tasks.updated'; sessionId: string } & BackgroundTaskSnapshot)
  | {
      type: 'error'
      sessionId?: string
      message: string
      /** Needs attention even with the app closed, so it is also notified. */
      notify?: boolean
      /**
       * A prompt the reader had already handed over and can no longer see. The
       * browser cleared its draft when the queue accepted it, so a send that
       * fails afterwards has to give the text back for the draft to be
       * restored.
       */
      failedPrompt?: string
      /** Identifies the same failure the session snapshot carries. */
      failedPromptAt?: string
    }

export type HubEvent =
  | ManagerEvent
  | NotificationsChanged
  | SchedulerChanged
  | ScheduleProposalsChanged
  | ScheduleRunNotification
  | {
      type: 'session.upserted'
      session: ManagedSession
      lifecycleGeneration?: string
      /**
       * A roster summary whose `messages` were never read, as a node resync
       * sends. Its metadata applies; the transcript already held is kept.
       */
      summary?: true
    }
  | {
      type: 'session.order.updated'
      order: SessionOrderSnapshot
    }
  | {
      type: 'session.categories.updated'
      categories: import('./session-categories.js').SessionCategoriesSnapshot
    }
  | { type: 'settings.updated'; settings: SettingsProfileSnapshot }
  | {
      type: 'session.knowledge.updated'
      computerId: string
      sessionId: string
      binding: SessionKnowledgeBinding
    }
  | {
      type: 'session.removed'
      computerId: string
      sessionId: string
      lifecycleGeneration?: string
      /** See the node event above. */
      replacedBy?: string
      closed?: boolean
    }
  | ({
      type: 'session.tasks.updated'
      computerId: string
      sessionId: string
      lifecycleGeneration?: string
    } & BackgroundTaskSnapshot)
  | { type: 'computer.updated'; computer: ComputerSummary }
  | {
      type: 'computer.removed'
      computerId: string
      /** The generation of the retired registration. */
      lifecycleGeneration?: string
    }
  | {
      type: 'error'
      computerId?: string
      sessionId?: string
      lifecycleGeneration?: string
      message: string
      /** See the node event above. */
      notify?: boolean
      /** See the node event above. */
      failedPrompt?: string
      /** See the node event above. */
      failedPromptAt?: string
    }

/**
 * What changed in a session's messages since the publication a socket was
 * last sent: the first `keep` messages it already holds, then `messages`.
 */
export interface SessionMessagesPatch {
  /** The publication this applies to. */
  from: number
  /** The publication this produces. */
  to: number
  keep: number
  /** How many messages the session has once applied. */
  count: number
  messages: ChatMessage[]
}

/**
 * What changed in a session's task list since the publication a socket was
 * last sent: the summaries of the tasks that are new or changed, and the ids
 * of those no longer listed. Every other task is as the socket holds it.
 * Applied, the list is the new tasks in the order given, then the held ones in
 * their order; a change that would order the list otherwise is not sent as one.
 */
export interface BackgroundTasksPatch {
  /** The publication this applies to. */
  from: number
  /** The publication this produces. */
  to: number
  /** How many tasks the list has once applied. */
  count: number
  tasks: BackgroundTask[]
  removed: string[]
}

type SessionTasksUpdated = Extract<HubEvent, { type: 'session.tasks.updated' }>

/**
 * The browser event stream. A socket opened with `?patches=1` is sent a
 * session it already holds as `session.patched`, and every whole session
 * with the `patchVersion` patches build on. One that adds `&window=n` is sent
 * a window of each session in place of the whole one (`messagesStart`,
 * `messagesTotal`, `carriedMessages`), and patches that count from the start
 * of the whole transcript. Any other socket is sent whole sessions only,
 * exactly as before.
 *
 * A socket opened with `tasks=changes` is sent each session's task list as
 * summaries with the `patchVersion` changes build on, then only what changed
 * as `session.tasks.patched`. Any other socket is sent whole lists of whole
 * tasks, exactly as before.
 */
export type HubWireEvent =
  | Exclude<HubEvent, { type: 'session.upserted' } | SessionTasksUpdated>
  | (Extract<HubEvent, { type: 'session.upserted' }> & { patchVersion?: number })
  | {
      type: 'session.patched'
      session: Omit<ManagedSession, 'messages'>
      patch: SessionMessagesPatch
      lifecycleGeneration?: string
    }
  | (SessionTasksUpdated & { patchVersion?: number })
  | ({
      type: 'session.tasks.patched'
      computerId: string
      sessionId: string
      lifecycleGeneration?: string
      patch: BackgroundTasksPatch
    } & Pick<BackgroundTaskSnapshot, 'runningCount' | 'supported' | 'hasRunningBackgroundAgent'>)

/** Sent by a socket whose patch did not apply, for the whole session again. */
export interface HubResyncRequest {
  type: 'session.resync'
  computerId: string
  sessionId: string
}

/** Sent by a socket whose task change did not apply, for the whole list again. */
export interface HubTasksResyncRequest {
  type: 'session.tasks.resync'
  computerId: string
  sessionId: string
}

export interface CreateSessionInput {
  cwd: string
  launchId?: string
  provider?: AgentProvider
  terminalBacked?: boolean
  allowAllPermissions?: boolean
  model?: string
  reasoningEffort?: RuntimeReasoningEffort
  contextTier?: 'default' | 'long_context'
  /** A session started without one is Interactive. */
  mode?: AgentMode
}

/** An earlier side question and its answer, carried by a follow-up. */
export interface SideQuestionExchange {
  question: string
  answer: string
}

export interface SideQuestionInput {
  question: string
  /** Earlier side answers in this thread, oldest first. */
  earlier?: SideQuestionExchange[]
}

export interface SideQuestionAnswer {
  answer: string
  /** The conversation was too long to ask about whole, so earlier parts were left out. */
  contextTrimmed?: boolean
}

export interface SteerMessageInput {
  content: string
  expectedForegroundTurnId: string
}

export interface SendMessageInput {
  content: string
  deliveryId?: string
  enqueue?: boolean
  /** Explicitly replace verified unsent text in a tmux composer before sending. */
  replaceTerminalDraft?: boolean
  /**
   * The failure this submission is the reader's answer to.
   *
   * Carries the `failedAt` of the prompt they were handed back, so an edited
   * or abandoned one can be let go of. Matching on the text alone held the
   * marker for good, and the marker stops the queue draining.
   */
  acknowledgesFailure?: string
}

export interface AudioTranscription {
  transcript: string
  durationSeconds: number
  /** The engine that produced the text; computers before 2.12 omit it. */
  /** Older paired computers may still report Whisper during rollout. */
  engine?: 'whisper' | 'parakeet'
}

export interface SessionFileUpload {
  name: string
  path: string
  size: number
}

export interface RenameSessionInput {
  title: string
}

export interface RemovedQueuedPrompt {
  session: SessionDetail
  prompt: QueuedPrompt
}

export interface PermissionReplyInput {
  optionId: string
  /** A card's Stop asks to hold the queue (#1170); an older hub or node drops it. */
  hold?: boolean
}

export interface UserInputReplyInput {
  answer: string
  wasFreeform: boolean
  answers?: string[]
  values?: Record<string, UserInputFieldValue>
  action?: 'accept' | 'decline' | 'cancel'
  planAction?: PlanApprovalAction
}

export interface AddComputerInput {
  baseUrl: string
  token: string
  name?: string
}

export interface ReplaceComputerInput extends AddComputerInput {
  confirm: true
  expectedLifecycleGeneration: string
}

export interface SlashCommand {
  name: string
  aliases?: string[]
  description: string
  inputHint?: string
  inputRequired?: boolean
  allowDuringAgentExecution: boolean
}

export interface ExecuteCommandInput {
  command: string
  enqueue?: boolean
  /** See `SendMessageInput`. */
  replaceTerminalDraft?: boolean
  /** See `SendMessageInput`. */
  acknowledgesFailure?: string
}

export interface DirectoryListing {
  path: string
  parent?: string
  directories: Array<{
    name: string
    path: string
  }>
}

export type WorkspaceEntryKind =
  | 'directory'
  | 'markdown'
  | 'html'
  | 'pdf'
  | 'image'
  | 'file'

export interface WorkspaceEntry {
  name: string
  path: string
  kind: WorkspaceEntryKind
  size?: number
}

export interface WorkspaceListing {
  path: string
  parent?: string
  entries: WorkspaceEntry[]
}

export interface WorkspaceFile {
  name: string
  path: string
  kind: Exclude<WorkspaceEntryKind, 'directory'>
  mimeType: string
  size: number
  content?: string
  base64?: string
}

export interface WorkspaceSearchResult {
  name: string
  path: string
  kind: Exclude<WorkspaceEntryKind, 'directory'>
  line?: number
  snippet?: string
}

export interface WorkspaceSearchResponse {
  results: WorkspaceSearchResult[]
  truncated: boolean
}

/**
 * The custom session order the hub owns on behalf of every browser client
 * connected to it.
 *
 * Keys are the canonical `computerId:sessionId` form, grouped into one lane per
 * computer so a session id cannot collide across computers. `revision` is the
 * hub's ordering authority: clients apply a snapshot only when it is at least
 * as new as the one they already hold, which is what makes concurrent writes
 * from several devices converge instead of fighting.
 */
export interface SessionOrderSnapshot {
  revision: number
  /**
   * Whether a browser's pre-hub order has already been taken. Discovery
   * appends on its own, so a non-empty order does not mean a migration ran.
   */
  bootstrapped: boolean
  /** Shared visibility for hidden sessions. A hub that predates it sends none: false. */
  showHidden?: boolean
  /**
   * Keys of the sessions left out of the Sessions list, in the same canonical
   * form as `order`. Hiding changes nothing about a session's runtime. A hub
   * that predates it sends none: nothing is hidden.
   */
  hidden?: string[]
  /**
   * Keys of the sessions whose last turn ended while nobody was reading them,
   * or that someone marked unread. Shared by every browser on the hub. A hub
   * that predates it sends none: nothing is unread.
   */
  unread?: string[]
  order: Record<string, string[]>
}

/** Which open of which browser this is: clocks differ, and opens may arrive out of order. */
export interface SessionOpen {
  browser: string
  count: number
}

/**
 * The session a reader last opened in any browser of a hub, which a browser
 * starting with no session in its address opens. Only one is kept, with the
 * hub's time of the open.
 */
export interface LastOpenedSession {
  computerId: string
  sessionId: string
  openedAt: string
  /** Absent when an earlier release recorded it. */
  open?: SessionOpen
}

/** What `PUT /api/last-opened-session` takes: the session the reader opened. */
export interface LastOpenedSessionInput {
  computerId: string
  sessionId: string
  open?: SessionOpen
}

/** What `/api/last-opened-session` answers; null before any session was opened. */
export interface LastOpenedSessionResponse {
  lastOpened: LastOpenedSession | null
}

/** A folder on a computer that is browsable without any session existing. */
export interface KnowledgeRoot {
  id: string
  computerId: string
  computerName: string
  lifecycleGeneration?: string
  /** Absolute path on the owning computer. */
  path: string
  name: string
  createdAt: string
}

export interface AddKnowledgeRootInput {
  computerId: string
  path: string
  name?: string
}

export interface SessionKnowledgeBinding {
  /** The session's owning computer, which may differ from the root's. */
  computerId: string
  sessionId: string
  rootId: string | null
  /** Relative folder within the saved root that acts as this session's root. */
  rootPath?: string
  /**
   * Canonical absolute folder represented by the retained root snapshot.
   * Older hubs omit this additive field.
   */
  knowledgeBasePath?: string | null
  /** Zero means never linked; an explicit unlink retains a newer revision. */
  revision: number
  /** Retained metadata, including when the shared root has been removed. */
  root?: KnowledgeRoot
  /** Whether the shared catalog still contains this root, not its online status. */
  available: boolean
}

export interface UpdateSessionKnowledgeRootInput {
  rootId: string | null
  rootPath?: string
  expectedRevision: number
}

export interface UpdateSessionKnowledgeBasePathInput {
  knowledgeBasePath: string
  create?: boolean
  expectedRevision: number
}

export type SessionKnowledgeRootMutationInput =
  | UpdateSessionKnowledgeRootInput
  | UpdateSessionKnowledgeBasePathInput
