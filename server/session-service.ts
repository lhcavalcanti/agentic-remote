import { z } from 'zod'
import type { DirectoryScope } from './directory-browser.js'
import type {
  ActivityDetail,
  AgentMode,
  AgentProvider,
  AgentProviderCapability,
  BackgroundTask,
  BackgroundTaskSnapshot,
  DirectoryListing,
  ConfigureRuntimeInput,
  DispatchConfirmedQueuedPromptInput,
  ProviderRuntimeOptions,
  RuntimeOptions,
  RuntimeReasoningEffort,
  SessionRecoveryReason,
  SessionFileUpload,
  WorkspaceFile,
  WorkspaceListing,
  WorkspaceSearchResponse,
  UserInputReplyInput,
  RemovedQueuedPrompt,
  QueuedPromptDispatchResult,
  ServerEvent,
  SessionDetail,
  SessionRetentionPatch,
  SessionSkillsSnapshot,
  SessionMcpServersSnapshot,
  SlashCommand,
  SteerMessageInput,
  SideQuestionAnswer,
  SideQuestionExchange,
} from '../shared/contracts.js'
import type { SessionKnowledgeBaseLocation } from './session-directory.js'
import type { SessionReadOptions, TranscriptPage, TranscriptPageQuery } from '../shared/transcript-window.js'
import type { StartupPhases } from './startup-phases.js'
import type { LaunchReconciliation, TerminationAcknowledgement } from '../shared/launch-identity.js'
import type { SessionPaneRoot } from './host-telemetry/session-pane-roots.js'

export const retainedDeleteQuerySchema = z.object({ closedAt: z.iso.datetime({ offset: true }) })

export async function deleteRetainedSession(service: SessionService, sessionId: string, closedAt: string): Promise<void> {
  if (!await service.deleteRetainedSession?.(sessionId, closedAt)) {
    throw Object.assign(new Error('This session is no longer closed as confirmed. Reload and retry. Nothing was deleted.'), {
      statusCode: 409, uncertainDelivery: false,
    })
  }
}

export function dispatchConfirmedQueuedPromptOnOwner(
  service: SessionService,
  sessionId: string,
  promptId: string,
  input: DispatchConfirmedQueuedPromptInput,
): Promise<QueuedPromptDispatchResult> {
  const provider = service.getSession(sessionId)?.provider || 'copilot'
  if (!service.dispatchConfirmedQueuedPrompt || !service.providers().some((capability) =>
    capability.id === provider && capability.supportsQueuedPromptDispatch === true)) {
    throw Object.assign(new Error('Update the owning runtime to dispatch confirmed queued edits. Nothing was sent.'), { statusCode: 409 })
  }
  return service.dispatchConfirmedQueuedPrompt(sessionId, promptId, input)
}

/** Skip it on a held queue, where the session's provider offers it. */
export function skipFailedPromptOnOwner(
  service: SessionService,
  sessionId: string,
  failedAt: string,
): Promise<SessionDetail> {
  const provider = service.getSession(sessionId)?.provider || 'copilot'
  if (!service.skipFailedPrompt || !service.providers().some((capability) =>
    capability.id === provider && capability.supportsSkipFailedPrompt === true)) {
    throw Object.assign(new Error('Update the owning runtime to skip a held message.'), { statusCode: 409 })
  }
  return service.skipFailedPrompt(sessionId, failedAt)
}

export interface SessionService {
  providers(): AgentProviderCapability[]
  /** Starts the provider, labelling its awaited startup phases on `phases`. */
  start(phases?: StartupPhases): Promise<void>
  stop(): Promise<void>
  /** Read-only ownership observations; must not start providers. */
  listSessionPaneRoots?(): Promise<SessionPaneRoot[]>
  listSessions(): SessionDetail[]
  listHistory(): SessionDetail[]
  /** Sessions closed through the app that can still be reopened. */
  listClosedSessions?(): SessionDetail[]
  /** With `window`, only the latest messages, without copying the rest. */
  getSession(id: string, options?: SessionReadOptions): SessionDetail | undefined
  /** Whether this provider owns a session, answered without copying it. */
  hasSession?(id: string): boolean
  openSession(id: string, options?: SessionReadOptions): Promise<SessionDetail>
  /**
   * The messages before a browser's first one: 404 for a session that is not
   * here, 409 when that message is no longer where the browser holds it.
   */
  readMessages?(id: string, query: TranscriptPageQuery): TranscriptPage
  activateSession(id: string): Promise<SessionDetail>
  configureRetention?(id: string, input: SessionRetentionPatch): Promise<SessionDetail>
  /** An internal admission fence, checked by the owner after creation preparation. */
  createSession(
    cwd: string,
    terminalBacked?: boolean,
    allowAllPermissions?: boolean,
    provider?: AgentProvider,
    model?: string,
    reasoningEffort?: RuntimeReasoningEffort,
    contextTier?: 'default' | 'long_context',
    mode?: AgentMode,
    launchId?: string,
    assertActive?: () => void,
  ): Promise<SessionDetail>
  uploadFile(
    sessionId: string,
    filename: string,
    data: Buffer,
  ): Promise<SessionFileUpload>
  renameSession(id: string, title: string): Promise<SessionDetail>
  providerRuntimeOptions(provider: AgentProvider): Promise<ProviderRuntimeOptions>
  runtimeOptions(id: string): Promise<RuntimeOptions>
  configureRuntime(
    id: string,
    input: ConfigureRuntimeInput,
  ): Promise<SessionDetail>
  replyUserInput(
    sessionId: string,
    requestId: string,
    input: UserInputReplyInput,
  ): Promise<SessionDetail>
  clearConversation(id: string): Promise<SessionDetail>
  recoverConversation(id: string, reason: SessionRecoveryReason): Promise<SessionDetail>
  restartSession(id: string): Promise<SessionDetail>
  moveToTerminal(id: string): Promise<SessionDetail>
  removeQueuedPrompt(
    sessionId: string,
    promptId: string,
    acknowledgesDispatch?: string,
  ): Promise<RemovedQueuedPrompt>
  updateQueuedPrompt(
    sessionId: string,
    promptId: string,
    content: string,
  ): Promise<RemovedQueuedPrompt>
  /** `release` lets go of the queue the Stop at that time holds (#1170). */
  reorderQueuedPrompts(
    sessionId: string,
    order: string[],
    release?: string,
  ): Promise<SessionDetail>
  /** Present only where a provider reports supportsSkipFailedPrompt. */
  skipFailedPrompt?(sessionId: string, failedAt: string): Promise<SessionDetail>
  dispatchQueuedPrompt?(
    sessionId: string,
    promptId: string,
    content: string,
  ): Promise<QueuedPromptDispatchResult>
  dispatchConfirmedQueuedPrompt?(
    sessionId: string,
    promptId: string,
    input: DispatchConfirmedQueuedPromptInput,
  ): Promise<QueuedPromptDispatchResult>
  steerMessage?(sessionId: string, input: SteerMessageInput): Promise<SessionDetail>
  sendMessage(
    sessionId: string,
    content: string,
    enqueue?: boolean,
    acknowledgesFailure?: string,
    replaceTerminalDraft?: boolean,
    deliveryId?: string,
  ): Promise<SessionDetail>
  listCommands(sessionId: string): Promise<SlashCommand[]>
  /** Resource readers must settle and release their own work on cancellation. */
  listSkills?(sessionId: string, signal?: AbortSignal): Promise<SessionSkillsSnapshot>
  listMcpServers?(sessionId: string, signal?: AbortSignal): Promise<SessionMcpServersSnapshot>
  executeCommand(
    sessionId: string,
    command: string,
    enqueue?: boolean,
    acknowledgesFailure?: string,
    replaceTerminalDraft?: boolean,
  ): Promise<SessionDetail>
  /** `hold` keeps what is waiting until the reader lets it go (#1170). */
  cancel(sessionId: string, options?: CancelOptions): Promise<void>
  /** Durable authority, including deleted sessions and pruned receipt details. */
  deliveryIdentity?(deliveryId: string): { sessionId?: string; historyComplete: boolean }
  reconcileLaunch?(launchId: string): Promise<LaunchReconciliation | undefined>
  cancelWithAck?(sessionId: string, timeoutMs?: number): Promise<TerminationAcknowledgement>
  /** Answers a side question from the conversation without prompting it. */
  askSession?(
    sessionId: string,
    question: string,
    earlier?: readonly SideQuestionExchange[],
  ): Promise<SideQuestionAnswer>
  forkManagedSession?(sessionId: string, input: ForkSessionInput): Promise<SessionDetail>
  /** A tool call's complete arguments and output, from the session's event log. */
  readActivityDetail?(sessionId: string, toolCallId: string): Promise<ActivityDetail>
  listBackgroundTasks(sessionId: string): Promise<BackgroundTaskSnapshot>
  /**
   * One task whole, as the list last published it, for a browser opening it.
   * Without it, the task is found in a fresh list.
   */
  readBackgroundTask?(sessionId: string, taskId: string): Promise<BackgroundTask>
  cancelBackgroundTask(
    sessionId: string,
    taskId: string,
  ): Promise<BackgroundTaskSnapshot>
  deleteSession(sessionId: string): Promise<void>
  /** Deletes only a still-closed session, or acknowledges its durable removal on retry. */
  deleteRetainedSession?(sessionId: string, closedAt: string): Promise<boolean>
  /** Stops a session but keeps it, with its provider data, to reopen. */
  closeSession?(sessionId: string): Promise<SessionDetail>
  /** Deletes a session still closed at or before `closedBefore`; false when it is not. */
  deleteExpiredClosedSession?(sessionId: string, closedBefore: number): Promise<boolean>
  replyPermission(
    sessionId: string,
    requestId: string,
    optionId: string,
  ): Promise<SessionDetail>
  on(event: 'event', listener: (event: ServerEvent) => void): unknown
  off(event: 'event', listener: (event: ServerEvent) => void): unknown
  listDirectories(
    path?: string,
    scope?: DirectoryScope,
  ): Promise<DirectoryListing>
  validateSessionDirectory(inputPath: string): Promise<string>
  validateKnowledgeRoot(
    inputPath: string,
    confinementPath?: string,
  ): Promise<string>
  ensureSessionKnowledgeBase(
    sessionId: string,
    relativePath: string,
    create: boolean,
  ): Promise<SessionKnowledgeBaseLocation>
  listKnowledge(
    root: string,
    path?: string,
    confinementPath?: string,
  ): Promise<WorkspaceListing>
  readKnowledgeFile(
    root: string,
    path: string,
    confinementPath?: string,
  ): Promise<WorkspaceFile>
  listWorkspace(
    sessionId: string,
    path?: string,
  ): Promise<WorkspaceListing>
  readWorkspaceFile(
    sessionId: string,
    path: string,
  ): Promise<WorkspaceFile>
  searchWorkspace(
    sessionId: string,
    query: string,
    path?: string,
  ): Promise<WorkspaceSearchResponse>
}
import type { ForkSessionInput } from '../shared/session-fork.js'

/**
 * A Stop's options (#1170): `hold` keeps what is waiting until the reader
 * lets it go; `card` names the permission card whose Stop it is, refused
 * once that card is gone. An older node ignores both.
 */
export interface CancelOptions {
  hold?: boolean
  card?: string
}
