import type { DirectoryScope } from './directory-browser.js'
import { EventEmitter } from 'node:events'
import type {
  ActivityDetail,
  AgentMode,
  AgentProvider,
  AgentProviderCapability,
  BackgroundTask,
  BackgroundTaskSnapshot,
  ConfigureRuntimeInput,
  DirectoryListing,
  DispatchConfirmedQueuedPromptInput,
  ProviderRuntimeOptions,
  RuntimeReasoningEffort,
  RemovedQueuedPrompt,
  QueuedPromptDispatchResult,
  RuntimeOptions,
  SessionRecoveryReason,
  ServerEvent,
  SessionDetail,
  SessionFileUpload,
  SessionSkillsSnapshot,
  SessionMcpServersSnapshot,
  SlashCommand,
  SteerMessageInput,
  UserInputReplyInput,
  WorkspaceFile,
  WorkspaceListing,
  WorkspaceSearchResponse,
  SideQuestionAnswer,
  SideQuestionExchange,
} from '../shared/contracts.js'
import { dispatchConfirmedQueuedPromptOnOwner, skipFailedPromptOnOwner, type SessionService } from './session-service.js'
import { steerOnOwner } from './steering.js'
import { readBackgroundTaskFrom } from './background-task-tracker.js'
import type { SessionKnowledgeBaseLocation } from './session-directory.js'
import {
  readSessionSkills,
  readSessionMcpServers,
  safeResourceError,
  SessionResourceError,
  ResourceReads,
} from './session-resources.js'
import { silentStartupPhases, type StartupPhases } from './startup-phases.js'
import { ClosedSessionSweeper } from './closed-session-sweeper.js'
import { launchIdentitySchema } from '../shared/launch-identity.js'
import { updateComputerForLaunchIdentity } from './launch-identity.js'
import { activityDetailsUnavailable } from './activity-details.js'
import {
  pageWholeSession, type SessionReadOptions, type TranscriptPage, type TranscriptPageQuery,
} from '../shared/transcript-window.js'

interface ProviderSessionServiceEvents {
  event: [event: ServerEvent]
}

/**
 * Whether a provider owns a session. A copy of the session carries its whole
 * transcript, so it is asked without one wherever the provider can.
 */
function owns(service: SessionService, sessionId: string): boolean {
  return service.hasSession
    ? service.hasSession(sessionId)
    : Boolean(service.getSession(sessionId))
}

export class ProviderSessionService
  extends EventEmitter<ProviderSessionServiceEvents>
  implements SessionService
{
  private resourcesStopped = false
  private resourceEpoch = 0
  private readonly resourceReads = new ResourceReads()
  private readonly closedSessions = new ClosedSessionSweeper(this)
  private readonly pendingLaunches = new Map<string, Promise<SessionDetail>>()
  private readonly pendingDeliveries = new Map<string, { sessionId: string; promise: Promise<SessionDetail> }>()

  constructor(
    private readonly copilot: SessionService,
    private readonly claude: SessionService,
  ) {
    super()
    this.copilot.on('event', (event) => this.emit('event', event))
    this.claude.on('event', (event) => this.emit('event', event))
  }

  providers(): AgentProviderCapability[] {
    return [...this.copilot.providers(), ...this.claude.providers()]
  }

  async listSessionPaneRoots() {
    return [
      ...await this.copilot.listSessionPaneRoots?.() ?? [],
      ...await this.claude.listSessionPaneRoots?.() ?? [],
    ]
  }

  async start(phases: StartupPhases = silentStartupPhases): Promise<void> {
    this.resourceReads.start()
    this.resourcesStopped = false
    this.resourceEpoch += 1
    await phases.run('copilot.start', () => this.copilot.start(phases))
    try {
      await phases.run('claude.start', () => this.claude.start(phases))
    } catch (error) {
      await this.copilot.stop()
      throw error
    }
    this.closedSessions.start()
  }

  async stop(): Promise<void> {
    this.resourceReads.stop()
    this.resourcesStopped = true
    this.resourceEpoch += 1
    await this.closedSessions.stop()
    const results = await Promise.allSettled([
      this.claude.stop(),
      this.copilot.stop(),
    ])
    const errors = results.flatMap((result) =>
      result.status === 'rejected'
        ? [result.reason instanceof Error ? result.reason : new Error(String(result.reason))]
        : [],
    )
    if (errors.length > 0) {
      throw new AggregateError(errors, 'Agent providers did not stop cleanly')
    }
  }

  listSessions(): SessionDetail[] {
    return this.sorted([
      ...this.copilot.listSessions(),
      ...this.claude.listSessions(),
    ])
  }

  listHistory(): SessionDetail[] {
    return this.sorted([
      ...this.copilot.listHistory(),
      ...this.claude.listHistory(),
    ])
  }

  listClosedSessions(): SessionDetail[] {
    return [
      ...(this.copilot.listClosedSessions?.() ?? []),
      ...(this.claude.listClosedSessions?.() ?? []),
    ].sort((left, right) => (right.closedAt ?? '').localeCompare(left.closedAt ?? ''))
  }

  getSession(id: string, options?: SessionReadOptions): SessionDetail | undefined {
    return this.copilot.getSession(id, options) || this.claude.getSession(id, options)
  }

  openSession(id: string, options?: SessionReadOptions): Promise<SessionDetail> {
    return this.serviceFor(id).openSession(id, options)
  }

  readMessages(id: string, query: TranscriptPageQuery): TranscriptPage {
    const service = this.serviceFor(id)
    return service.readMessages
      ? service.readMessages(id, query)
      : pageWholeSession(service.getSession(id), query)
  }

  activateSession(id: string): Promise<SessionDetail> {
    return this.serviceFor(id).activateSession(id)
  }

  configureRetention(
    id: string,
    input: import('../shared/contracts.js').SessionRetentionPatch,
  ): Promise<SessionDetail> {
    const service = this.serviceFor(id)
    if (!service.configureRetention) {
      throw Object.assign(new Error('Session retention is not supported by this provider'), { statusCode: 409 })
    }
    return service.configureRetention(id, input)
  }

  createSession(
    cwd: string,
    terminalBacked = true,
    allowAllPermissions = true,
    provider: AgentProvider = 'copilot',
    model?: string,
    reasoningEffort?: RuntimeReasoningEffort,
    contextTier?: 'default' | 'long_context',
    mode?: AgentMode,
    launchId?: string,
    assertActive?: () => void,
  ): Promise<SessionDetail> {
    const service = provider === 'claude' ? this.claude : this.copilot
    const launchArguments: [launchId?: string, assertActive?: () => void] = assertActive
      ? [launchId, assertActive]
      : launchId !== undefined ? [launchId] : []
    const create = () => service.createSession(
      cwd,
      terminalBacked,
      allowAllPermissions,
      provider,
      model,
      reasoningEffort,
      contextTier,
      mode,
      ...launchArguments,
    )
    if (launchId === undefined) return create()
    launchIdentitySchema.parse(launchId)
    if (!service.reconcileLaunch) return Promise.reject(updateComputerForLaunchIdentity())
    const pending = this.pendingLaunches.get(launchId)
    if (pending) return pending
    const created = (async () => {
      const existing = await this.reconcileLaunch(launchId)
      if (existing) {
        const session = this.getSession(existing.sessionId)
        if (session) return session
        throw Object.assign(new Error('This launch session has been deleted; its identity cannot be reused.'), { statusCode: 409 })
      }
      return create()
    })().finally(() => this.pendingLaunches.delete(launchId))
    this.pendingLaunches.set(launchId, created)
    return created
  }

  async reconcileLaunch(launchId: string) {
    launchIdentitySchema.parse(launchId)
    return await this.copilot.reconcileLaunch?.(launchId) ?? await this.claude.reconcileLaunch?.(launchId)
  }

  deliveryIdentity(deliveryId: string): { sessionId?: string; historyComplete: boolean } {
    launchIdentitySchema.parse(deliveryId)
    if (!this.copilot.deliveryIdentity || !this.claude.deliveryIdentity) throw updateComputerForLaunchIdentity()
    const identities = [this.copilot.deliveryIdentity(deliveryId), this.claude.deliveryIdentity(deliveryId)]
    const owners = new Set(identities.flatMap((identity) => identity.sessionId ? [identity.sessionId] : []))
    if (owners.size > 1) {
      throw Object.assign(new Error('Delivery identity has conflicting provider owners.'), { statusCode: 409, uncertainDelivery: false })
    }
    return {
      ...(owners.size ? { sessionId: [...owners][0] } : {}),
      historyComplete: identities.every((identity) => identity.historyComplete),
    }
  }

  cancelWithAck(sessionId: string, timeoutMs?: number) {
    const service = this.serviceFor(sessionId)
    if (!service.cancelWithAck) throw updateComputerForLaunchIdentity()
    return service.cancelWithAck(sessionId, timeoutMs)
  }

  uploadFile(
    sessionId: string,
    filename: string,
    data: Buffer,
  ): Promise<SessionFileUpload> {
    return this.serviceFor(sessionId).uploadFile(sessionId, filename, data)
  }

  renameSession(id: string, title: string): Promise<SessionDetail> {
    return this.serviceFor(id).renameSession(id, title)
  }

  providerRuntimeOptions(
    provider: AgentProvider,
  ): Promise<ProviderRuntimeOptions> {
    const service = provider === 'claude' ? this.claude : this.copilot
    return service.providerRuntimeOptions(provider)
  }

  runtimeOptions(id: string): Promise<RuntimeOptions> {
    return this.serviceFor(id).runtimeOptions(id)
  }

  configureRuntime(
    id: string,
    input: ConfigureRuntimeInput,
  ): Promise<SessionDetail> {
    return this.serviceFor(id).configureRuntime(id, input)
  }

  replyUserInput(
    sessionId: string,
    requestId: string,
    input: UserInputReplyInput,
  ): Promise<SessionDetail> {
    return this.serviceFor(sessionId).replyUserInput(
      sessionId,
      requestId,
      input,
    )
  }

  clearConversation(id: string): Promise<SessionDetail> {
    return this.serviceFor(id).clearConversation(id)
  }

  recoverConversation(
    id: string,
    reason: SessionRecoveryReason,
  ): Promise<SessionDetail> {
    const service = this.serviceFor(id)
    const provider = service.getSession(id)?.provider || 'copilot'
    if (!service.providers().some((capability) =>
      capability.id === provider && capability.supportsContextRecovery === true)) {
      throw Object.assign(
        new Error('This provider does not support conversation recovery.'),
        { statusCode: 409 },
      )
    }
    return service.recoverConversation(id, reason)
  }

  restartSession(id: string): Promise<SessionDetail> {
    return this.serviceFor(id).restartSession(id)
  }

  moveToTerminal(id: string): Promise<SessionDetail> {
    return this.serviceFor(id).moveToTerminal(id)
  }

  removeQueuedPrompt(
    sessionId: string,
    promptId: string,
    acknowledgesDispatch?: string,
  ): Promise<RemovedQueuedPrompt> {
    return this.serviceFor(sessionId).removeQueuedPrompt(sessionId, promptId, acknowledgesDispatch)
  }

  dispatchQueuedPrompt(
    sessionId: string,
    promptId: string,
    content: string,
  ): Promise<QueuedPromptDispatchResult> {
    const service = this.serviceFor(sessionId)
    const provider = service.getSession(sessionId)?.provider || 'copilot'
    if (!service.dispatchQueuedPrompt || !service.providers().some((capability) =>
      capability.id === provider && capability.supportsQueuedPromptDispatch === true)) {
      throw Object.assign(new Error('Update the owning runtime to dispatch queued edits.'), { statusCode: 409 })
    }
    return service.dispatchQueuedPrompt(sessionId, promptId, content)
  }

  dispatchConfirmedQueuedPrompt(
    sessionId: string,
    promptId: string,
    input: DispatchConfirmedQueuedPromptInput,
  ): Promise<QueuedPromptDispatchResult> {
    return dispatchConfirmedQueuedPromptOnOwner(this.serviceFor(sessionId), sessionId, promptId, input)
  }

  updateQueuedPrompt(
    sessionId: string,
    promptId: string,
    content: string,
  ): Promise<RemovedQueuedPrompt> {
    return this.serviceFor(sessionId).updateQueuedPrompt(
      sessionId,
      promptId,
      content,
    )
  }

  reorderQueuedPrompts(
    sessionId: string,
    order: string[],
  ): Promise<SessionDetail> {
    return this.serviceFor(sessionId).reorderQueuedPrompts(sessionId, order)
  }

  skipFailedPrompt(sessionId: string, failedAt: string): Promise<SessionDetail> {
    return skipFailedPromptOnOwner(this.serviceFor(sessionId), sessionId, failedAt)
  }

  releaseQueueStop(sessionId: string, stoppedAt: string): Promise<SessionDetail> {
    const service = this.serviceFor(sessionId)
    if (!service.releaseQueueStop) {
      throw Object.assign(new Error('Update the owning runtime to send messages held since Stop.'), { statusCode: 409 })
    }
    return service.releaseQueueStop(sessionId, stoppedAt)
  }

  async steerMessage(sessionId: string, input: SteerMessageInput): Promise<SessionDetail> {
    return steerOnOwner(this.serviceFor(sessionId), sessionId, input)
  }

  sendMessage(
    sessionId: string,
    content: string,
    enqueue?: boolean,
    acknowledgesFailure?: string,
    replaceTerminalDraft?: boolean,
    deliveryId?: string,
  ): Promise<SessionDetail> {
    const send = () => this.serviceFor(sessionId).sendMessage(
      sessionId,
      content,
      enqueue,
      acknowledgesFailure,
      replaceTerminalDraft,
      ...(deliveryId !== undefined ? [deliveryId] : []),
    )
    if (deliveryId === undefined) return send()
    launchIdentitySchema.parse(deliveryId)
    const pending = this.pendingDeliveries.get(deliveryId)
    let identity: ReturnType<ProviderSessionService['deliveryIdentity']>
    try { identity = this.deliveryIdentity(deliveryId) }
    catch (error) { return Promise.reject(error) }
    if ((pending && pending.sessionId !== sessionId) || (identity.sessionId !== undefined && identity.sessionId !== sessionId)) {
      return Promise.reject(Object.assign(new Error('Delivery identity belongs to another session.'), {
        statusCode: 409, uncertainDelivery: false,
      }))
    }
    if (pending) return pending.promise
    if (identity.sessionId === undefined && !identity.historyComplete) {
      return Promise.reject(Object.assign(new Error('Delivery identity history is incomplete; new identified prompts are disabled.'), {
        statusCode: 409, uncertainDelivery: false,
      }))
    }
    const promise = send().finally(() => this.pendingDeliveries.delete(deliveryId))
    this.pendingDeliveries.set(deliveryId, { sessionId, promise })
    return promise
  }

  listCommands(sessionId: string): Promise<SlashCommand[]> {
    return this.serviceFor(sessionId).listCommands(sessionId)
  }

  private async readResources<T>(
    sessionId: string,
    signal: AbortSignal,
    read: (service: SessionService, sessionId: string, signal: AbortSignal) => Promise<T>,
  ): Promise<T> {
    if (this.resourcesStopped) throw new SessionResourceError('stopped')
    if (!this.getSession(sessionId)) throw new SessionResourceError('missing')
    const service = this.serviceFor(sessionId)
    const epoch = this.resourceEpoch
    try {
      const result = await read(service, sessionId, signal)
      if (this.resourcesStopped || epoch !== this.resourceEpoch) throw new SessionResourceError('stopped')
      if (!service.getSession(sessionId) || this.serviceFor(sessionId) !== service) {
        throw new SessionResourceError('changed')
      }
      return result
    } catch (error) {
      throw safeResourceError(error)
    }
  }

  listSkills(sessionId: string, signal?: AbortSignal): Promise<SessionSkillsSnapshot> {
    return this.resourceReads.run(signal, (request) => this.readResources(sessionId, request.signal, readSessionSkills))
  }

  listMcpServers(sessionId: string, signal?: AbortSignal): Promise<SessionMcpServersSnapshot> {
    return this.resourceReads.run(signal, (request) => this.readResources(sessionId, request.signal, readSessionMcpServers))
  }

  executeCommand(
    sessionId: string,
    command: string,
    enqueue?: boolean,
    acknowledgesFailure?: string,
    replaceTerminalDraft?: boolean,
  ): Promise<SessionDetail> {
    return this.serviceFor(sessionId).executeCommand(
      sessionId,
      command,
      enqueue,
      acknowledgesFailure,
      replaceTerminalDraft,
    )
  }

  cancel(sessionId: string, options?: { hold?: boolean }): Promise<void> {
    if (options?.hold) return this.serviceFor(sessionId).cancel(sessionId, options)
    return this.serviceFor(sessionId).cancel(sessionId)
  }

  askSession(
    sessionId: string,
    question: string,
    earlier?: readonly SideQuestionExchange[],
  ): Promise<SideQuestionAnswer> {
    const service = this.serviceFor(sessionId)
    const provider = service.getSession(sessionId)?.provider || 'copilot'
    if (!service.askSession || !service.providers().some((capability) =>
      capability.id === provider && capability.supportsSideQuestions === true)) {
      return Promise.reject(Object.assign(
        new Error('Side questions are available for GitHub Copilot sessions only.'),
        { statusCode: 400 },
      ))
    }
    return service.askSession(sessionId, question, earlier)
  }

  forkManagedSession(sessionId: string, input: ForkSessionInput): Promise<SessionDetail> {
    const service = this.serviceFor(sessionId)
    if (service !== this.copilot || !service.forkManagedSession) {
      throw Object.assign(new Error('Session forks are available for GitHub Copilot sessions only.'), { statusCode: 409 })
    }
    return service.forkManagedSession(sessionId, input)
  }

  async readActivityDetail(sessionId: string, toolCallId: string): Promise<ActivityDetail> {
    const service = this.serviceFor(sessionId)
    // Named by the service that owns it: a copy of the session would carry
    // its whole transcript, on every open of a tool row.
    const provider: AgentProvider = service === this.claude ? 'claude' : 'copilot'
    if (!service.readActivityDetail || !service.providers().some((capability) =>
      capability.id === provider && capability.supportsActivityDetails === true)) {
      throw activityDetailsUnavailable()
    }
    return service.readActivityDetail(sessionId, toolCallId)
  }

  listBackgroundTasks(sessionId: string): Promise<BackgroundTaskSnapshot> {
    return this.serviceFor(sessionId).listBackgroundTasks(sessionId)
  }

  readBackgroundTask(sessionId: string, taskId: string): Promise<BackgroundTask> {
    return readBackgroundTaskFrom(this.serviceFor(sessionId), sessionId, taskId)
  }

  cancelBackgroundTask(
    sessionId: string,
    taskId: string,
  ): Promise<BackgroundTaskSnapshot> {
    return this.serviceFor(sessionId).cancelBackgroundTask(sessionId, taskId)
  }

  deleteSession(sessionId: string): Promise<void> {
    return this.serviceFor(sessionId).deleteSession(sessionId)
  }

  async deleteRetainedSession(sessionId: string, closedAt: string): Promise<boolean> {
    for (const service of [this.copilot, this.claude]) {
      if (owns(service, sessionId)) return await service.deleteRetainedSession?.(sessionId, closedAt) ?? false
    }
    // Neither provider has a live record; only its durable retirement can acknowledge a retry.
    return await this.copilot.deleteRetainedSession?.(sessionId, closedAt) ||
      await this.claude.deleteRetainedSession?.(sessionId, closedAt) || false
  }

  async closeSession(sessionId: string): Promise<SessionDetail> {
    const service = this.serviceFor(sessionId)
    if (!service.closeSession) {
      throw Object.assign(new Error('This provider cannot keep a closed session to reopen.'), { statusCode: 409 })
    }
    return service.closeSession(sessionId)
  }

  async deleteExpiredClosedSession(sessionId: string, closedBefore: number): Promise<boolean> {
    const service = this.copilot.getSession(sessionId)
      ? this.copilot
      : this.claude.getSession(sessionId) ? this.claude : undefined
    return service?.deleteExpiredClosedSession?.(sessionId, closedBefore) ?? false
  }

  replyPermission(
    sessionId: string,
    requestId: string,
    optionId: string,
  ): Promise<SessionDetail> {
    return this.serviceFor(sessionId).replyPermission(
      sessionId,
      requestId,
      optionId,
    )
  }

  listDirectories(
    path?: string,
    scope?: DirectoryScope,
  ): Promise<DirectoryListing> {
    return this.copilot.listDirectories(path, scope)
  }

  validateSessionDirectory(inputPath: string): Promise<string> {
    return this.copilot.validateSessionDirectory(inputPath)
  }

  validateKnowledgeRoot(
    inputPath: string,
    confinementPath?: string,
  ): Promise<string> {
    return this.copilot.validateKnowledgeRoot(inputPath, confinementPath)
  }

  ensureSessionKnowledgeBase(
    sessionId: string,
    relativePath: string,
    create: boolean,
  ): Promise<SessionKnowledgeBaseLocation> {
    return this.serviceFor(sessionId).ensureSessionKnowledgeBase(
      sessionId,
      relativePath,
      create,
    )
  }

  listKnowledge(
    root: string,
    path?: string,
    confinementPath?: string,
  ): Promise<WorkspaceListing> {
    return this.copilot.listKnowledge(root, path, confinementPath)
  }

  readKnowledgeFile(
    root: string,
    path: string,
    confinementPath?: string,
  ): Promise<WorkspaceFile> {
    return this.copilot.readKnowledgeFile(root, path, confinementPath)
  }

  listWorkspace(
    sessionId: string,
    path?: string,
  ): Promise<WorkspaceListing> {
    return this.serviceFor(sessionId).listWorkspace(sessionId, path)
  }

  readWorkspaceFile(
    sessionId: string,
    path: string,
  ): Promise<WorkspaceFile> {
    return this.serviceFor(sessionId).readWorkspaceFile(sessionId, path)
  }

  searchWorkspace(
    sessionId: string,
    query: string,
    path?: string,
  ): Promise<WorkspaceSearchResponse> {
    return this.serviceFor(sessionId).searchWorkspace(sessionId, query, path)
  }

  private serviceFor(sessionId: string): SessionService {
    if (owns(this.copilot, sessionId)) {
      return this.copilot
    }
    if (owns(this.claude, sessionId)) {
      return this.claude
    }
    throw new Error('Session not found')
  }

  private sorted(sessions: SessionDetail[]): SessionDetail[] {
    return sessions.sort((left, right) =>
      right.updatedAt.localeCompare(left.updatedAt),
    )
  }
}
import type { ForkSessionInput } from '../shared/session-fork.js'
