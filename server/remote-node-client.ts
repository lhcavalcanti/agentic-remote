import type { DirectoryScope } from './directory-browser.js'
import { SKILL_SETTINGS_CAPABILITY, skillSettingsSchema } from '../shared/skill-settings.js'
import type { SkillToggle } from '../shared/skill-settings.js'
import { SESSION_REFERENCES_VERSION } from '../shared/session-references.js'
import type { StoredSessionReference, StoreSessionReferenceInput } from '../shared/session-references.js'
import { SkillSettingsError } from './skill-settings.js'
import type { SkillSettingsTarget } from './skill-settings-routes.js'
import {
  cancellationAckSchema, launchReconciliationSchema, promptAcceptanceReceiptSchema, terminationAcknowledgementSchema,
  type LaunchReconciliation, type TerminationAcknowledgement,
} from '../shared/launch-identity.js'
import { EventEmitter } from 'node:events'
import { randomUUID } from 'node:crypto'
import WebSocket from 'ws'
import type { FastifyBaseLogger } from 'fastify'
import { EVENT_SOCKET_MAX_RECONNECT_MS, eventReconnectDelay, NODE_EVENT_IDENTITY_HEADER, NODE_EVENT_IDENTITY_TYPE } from '../shared/event-socket.js'
import { keepEventSocketAlive } from './event-socket-heartbeat.js'
import type {
  ActivityDetail,
  AgentProvider,
  AudioTranscription,
  CreateSessionInput,
  ConfigureRuntimeInput,
  BackgroundTask,
  BackgroundTaskSnapshot,
  DirectoryListing,
  DispatchConfirmedQueuedPromptInput,
  DispatchQueuedPromptInput,
  ExecuteCommandInput,
  NodeInfo,
  PermissionReplyInput,
  ProviderRuntimeOptions,
  RenameSessionInput,
  RemovedQueuedPrompt,
  QueuedPromptDispatchResult,
  RuntimeOptions,
  SessionRecoveryReason,
  SendMessageInput,
  SteerMessageInput,
  ServerEvent,
  SessionDetail,
  SessionFileUpload,
  SessionSkillsSnapshot,
  SessionMcpServersSnapshot,
  SideQuestionAnswer,
  SideQuestionInput,
  SlashCommand,
  UserInputReplyInput,
  WorkspaceFile,
  WorkspaceListing,
  WorkspaceSearchResponse,
  SideQuestionExchange,
} from '../shared/contracts.js'
import { TRANSCRIPTION_MODEL_ACTIONS, type SpeechModelId, type TranscriptionModelAction } from '../shared/transcription-models.js'
import { NO_SPEECH } from '../shared/audio-owners.js'
import type { DictationCapabilities } from '../shared/dictation.js'
import type { RegisteredComputer } from './computer-registry.js'
import type { CancelOptions } from './session-service.js'
import {
  RemoteVoiceClient,
  type RemoteVoiceClientOptions,
} from './remote-voice-client.js'
import { openNodeDictationSocket } from './remote-dictation-client.js'
import { AUDIO_FILENAME_HEADER, AUDIO_TYPE_HEADER } from './node-routes.js'
import { LONGEST_TRANSCRIPTION_MS } from './transcription-service.js'
import { parseSubmissionReceipt } from '../shared/submission-error.js'
import { TERMINAL_REQUEST_TIMEOUT_MS } from '../shared/terminal-timing.js'
import {
  InvalidRemoteNodeIdentityError,
  RemoteNodeCapabilityError,
  RemoteNodeRedirectError,
  RemoteNodeRequestError,
  RemoteNodeTransportError,
} from './remote-node-errors.js'
import {
  safeResourceError,
  sanitizeSkillsSnapshot,
  sanitizeMcpSnapshot,
  SessionResourceError,
  ResourceReads,
} from './session-resources.js'
import type { SessionKnowledgeBaseLocation } from './session-directory.js'
import type { TranscriptPage, TranscriptPageQuery } from '../shared/transcript-window.js'
import {
  HOST_TELEMETRY_CAPABILITY_VERSION, HostSnapshotSchema, HostHistorySchema, HostProcessesSchema,
} from '../shared/host-telemetry.js'
import { hostTelemetryError, type HostTelemetryTarget } from './host-telemetry/service.js'
import { subscribeRemoteHost, HOST_TELEMETRY_REMOTE_TIMEOUT_MS } from './host-telemetry/remote.js'
import {
  SCHEDULE_WORKTREE_VERSION, scheduleWorktreeRecordSchema, updateComputerForScheduleWorktrees,
  type ScheduleWorktreeInput, type ScheduleWorktreeRecord,
} from '../shared/schedule-worktrees.js'

/**
 * Keep the old fallback allowance during rolling upgrades: older paired
 * computers can still spend ten extra minutes on a recording.
 */
export const TRANSCRIPTION_TIMEOUT_MS = LONGEST_TRANSCRIPTION_MS + 10 * 60_000 + 60_000
const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308])
const MAX_PENDING_NODE_ALERTS = 128
const MAX_PENDING_NODE_ALERT_BYTES = 256 * 1024
const NODE_TRANSCRIPTION_PATH = '/node-api/transcriptions'

const DEFINITE_DISPATCH_REFUSALS = new Set([
  400, 401, 403, 404, 405, 409, 410, 413, 415, 422, 429,
])

class RemoteNodeVerificationError extends RemoteNodeRequestError {
  constructor(cause: unknown) {
    // Keep actionable credential errors, but never confuse a probe's
    // resource status (for example 404) with the requested operation.
    const refusal = cause instanceof RemoteNodeRequestError &&
      (cause.statusCode === 401 || cause.statusCode === 403)
      ? cause : undefined
    super(
      refusal?.message ?? 'The paired computer identity could not be verified. Reconnect and retry.',
      refusal?.statusCode ?? 503,
      undefined,
      false,
    )
    this.name = 'RemoteNodeVerificationError'
    this.cause = cause
  }
}

function headerSafe(value: string): string {
  return value.replace(/[^\x20-\x7e]/g, '').slice(0, 200)
}

/**
 * Fetch's DOM typing accepts only ArrayBuffer-backed bytes. View the buffer's
 * memory directly, copying only the rare buffer over shared memory.
 */
function requestBytes(data: Buffer): Uint8Array<ArrayBuffer> {
  return data.buffer instanceof ArrayBuffer
    ? new Uint8Array(data.buffer, data.byteOffset, data.byteLength)
    : new Uint8Array(data)
}

interface RemoteNodeClientEvents {
  event: [event: ServerEvent]
  status: [online: boolean]
}

export function normalizeNodeUrl(value: string): string {
  const url = new URL(value.trim())
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error('Computer URL must use http or https')
  }
  if (url.username || url.password || (url.pathname !== '/' && url.pathname !== '')) {
    throw new Error('Computer URL must contain only scheme, host, and port')
  }
  url.pathname = ''
  url.search = ''
  url.hash = ''
  return url.toString().replace(/\/$/, '')
}

export class RemoteNodeClient extends EventEmitter<RemoteNodeClientEvents> {
  version?: string
  readonly registrationId = randomUUID()
  private readonly resourceReads = new ResourceReads()
  private readonly resourceLifetime = new AbortController()
  private socket?: WebSocket
  private verifiedEventSocket?: WebSocket
  private stopHeartbeat?: () => void
  private reconnectTimer?: NodeJS.Timeout
  private reconnectDelay = 1_000
  private stopped = false
  private _online = false
  private identityVerified = false
  private eventIdentitySupport?: boolean
  private identityCheck?: Promise<NodeInfo>
  private readonly verificationRefusals = new WeakSet<RemoteNodeRequestError>()
  private _providers: NodeInfo['providers']
  private _voice: NodeInfo['voice']

  constructor(
    readonly computer: RegisteredComputer,
    private readonly onIdentityMismatch?: () => void,
    verifiedInfo?: NodeInfo,
    private readonly stoppingLaunches = new Set<string>(),
    private readonly logger?: Pick<FastifyBaseLogger, 'warn'>,
  ) {
    super()
    if (verifiedInfo?.id === this.expectedNodeId) this.acceptInfo(verifiedInfo)
  }

  get expectedNodeId(): string {
    return this.computer.nodeId ?? this.computer.id
  }

  get online(): boolean {
    return this._online
  }

  get transcriptionViaHttp(): boolean | undefined {
    if (this.stopped) return false
    return this.eventIdentitySupport === undefined ? undefined : !this.eventIdentitySupport
  }

  get requiresEventSocketIdentity(): boolean {
    return this.eventIdentitySupport === true
  }

  get providers(): NonNullable<NodeInfo['providers']> {
    return (
      this._providers || [
        {
          id: 'copilot',
          name: 'GitHub Copilot',
          available: true,
          terminalBacked: true,
          supportsTmuxMigration: false,
          supportsSideQuestions: false,
        },
      ]
    )
  }

  get voice(): NodeInfo['voice'] {
    return this._voice
  }

  async getInfo(signal?: AbortSignal): Promise<NodeInfo> {
    const info = await this.request<NodeInfo>(
      '/node-api/info',
      { signal: signal ? AbortSignal.any([signal, this.resourceLifetime.signal]) : undefined },
      signal ? 0 : 15_000,
      false,
    ).catch((error: unknown) => {
      if (error instanceof SyntaxError) this.rejectInvalidIdentity()
      throw error
    })
    if (typeof info?.id !== 'string' || !info.id || info.id !== info.id.trim()) {
      this.rejectInvalidIdentity()
    }
    if (typeof info.name !== 'string' || !info.name.trim()) {
      this.rejectInvalidIdentity('an invalid computer name')
    }
    if (info.providers !== undefined && (!Array.isArray(info.providers) ||
      info.providers.some((provider) => !provider || typeof provider.id !== 'string'))) {
      this.rejectInvalidIdentity('an invalid provider list')
    }
    if (this.onIdentityMismatch && info.id !== this.expectedNodeId) {
      this.identityVerified = false
      this.onIdentityMismatch()
      throw new RemoteNodeRequestError('The paired endpoint answered as a different computer', 409)
    }
    this.acceptInfo(info)
    this.setOnline(true)
    return info
  }

  private rejectInvalidIdentity(detail?: string): never {
    this.identityVerified = false
    this.onIdentityMismatch?.()
    throw new InvalidRemoteNodeIdentityError(detail)
  }

  private acceptInfo(info: NodeInfo): void {
    this.identityVerified = true
    // A verified socket or advertised support must never be downgraded by
    // later HTTP metadata that omits the capability.
    if (info.id === this.expectedNodeId && this.eventIdentitySupport !== true) {
      this.eventIdentitySupport = info.eventSocketIdentity !== undefined
    }
    this.version = info.version
    this._providers = info.providers
    this._voice = info.voice
  }

  async skillSettingsTarget(): Promise<SkillSettingsTarget> {
    const signal = this.resourceLifetime.signal
    try {
      const info = await this.getInfo(AbortSignal.any([signal, AbortSignal.timeout(10_000)]))
      if (info.skillSettings?.version !== SKILL_SETTINGS_CAPABILITY) {
        throw new SkillSettingsError(`Update this computer (${this.computer.name}) to manage skills.`)
      }
    } catch (error) {
      if (error instanceof SkillSettingsError || error instanceof RemoteNodeRequestError) throw error
      throw new RemoteNodeTransportError(this.computer.name, error)
    }
    const request = async (input?: SkillToggle) => {
      if (signal.aborted) throw new RemoteNodeTransportError(this.computer.name, signal.reason)
      try {
        const result = await this.request('/node-api/skills', {
          signal, method: input ? 'PATCH' : 'GET',
          ...(input ? { body: JSON.stringify(input) } : {}),
        }, 15_000)
        const parsed = skillSettingsSchema.safeParse(result)
        if (!parsed.success) throw new SkillSettingsError('This computer returned invalid skill settings.', 502)
        return parsed.data
      } catch (error) {
        if (error instanceof SkillSettingsError || error instanceof RemoteNodeRequestError) throw error
        throw new RemoteNodeTransportError(this.computer.name, error)
      }
    }
    return { snapshot: () => request(), update: (input) => request(input) }
  }

  async hostTelemetryTarget(): Promise<HostTelemetryTarget> {
    const signal = this.resourceLifetime.signal
    let info: NodeInfo
    try {
      info = await this.getInfo(AbortSignal.any([signal, AbortSignal.timeout(HOST_TELEMETRY_REMOTE_TIMEOUT_MS)]))
    } catch (error) {
      if (error instanceof InvalidRemoteNodeIdentityError) throw hostTelemetryError('This computer returned invalid host telemetry', 502, 'HOST_TELEMETRY_INVALID')
      if (error instanceof RemoteNodeRequestError) throw error
      throw new RemoteNodeTransportError(this.computer.name, error)
    }
    if (info.hostTelemetry?.version !== HOST_TELEMETRY_CAPABILITY_VERSION) {
      throw hostTelemetryError(`Update this computer (${this.computer.name}) to use host monitoring.`, 409)
    }
    if (info.hostTelemetry.enabled !== true) {
      throw hostTelemetryError(`Host monitoring is turned off on this computer (${this.computer.name}).`, 409)
    }
    const read = async <T>(path: string, schema: { safeParse(value: unknown): { success: true; data: T } | { success: false } }): Promise<T> => {
      let payload: unknown
      try {
        payload = await this.request(path, { signal }, HOST_TELEMETRY_REMOTE_TIMEOUT_MS, false)
      } catch (error) {
        if (error instanceof SyntaxError) throw hostTelemetryError('This computer returned invalid host telemetry', 502, 'HOST_TELEMETRY_INVALID')
        if (error instanceof RemoteNodeRequestError) throw error
        throw new RemoteNodeTransportError(this.computer.name, error)
      }
      const parsed = schema.safeParse(payload)
      if (!parsed.success) throw hostTelemetryError('This computer returned invalid host telemetry', 502, 'HOST_TELEMETRY_INVALID')
      return parsed.data
    }
    return {
      snapshot: () => read('/node-api/host', HostSnapshotSchema),
      history: () => read('/node-api/host/history?range=24h', HostHistorySchema),
      processes: () => read('/node-api/host/processes', HostProcessesSchema),
      subscribe: (sample, ended) => subscribeRemoteHost(this.computer, signal, sample, ended),
    }
  }

  async connectVoice(
    streamId: string,
    options: Omit<RemoteVoiceClientOptions, 'registrationSignal'> = {},
  ): Promise<RemoteVoiceClient> {
    await this.verifyIdentity(options.signal)
    return RemoteVoiceClient.connect(this.computer, streamId, {
      ...options,
      registrationSignal: this.resourceLifetime.signal,
    })
  }

  /** Opens the node's live dictation socket; a node without it rejects with status 404. */
  async connectDictation(signal?: AbortSignal): Promise<WebSocket> {
    await this.verifyIdentity(signal)
    return openNodeDictationSocket(this.computer, {
      signal,
      registrationSignal: this.resourceLifetime.signal,
    })
  }

  dictationCapabilities(signal?: AbortSignal): Promise<DictationCapabilities> {
    return this.request<DictationCapabilities>(
      '/node-api/dictation/capabilities',
      { signal: signal ? AbortSignal.any([signal, this.resourceLifetime.signal]) : this.resourceLifetime.signal },
      5_000,
      false,
    )
  }

  /** The node's speech-to-text models; a node without them rejects with status 404. */
  transcriptionModels(signal?: AbortSignal): Promise<unknown> {
    return this.request<unknown>(
      '/node-api/transcription/models',
      { signal: signal ? AbortSignal.any([signal, this.resourceLifetime.signal]) : this.resourceLifetime.signal },
      5_000,
      false,
    )
  }

  /** Downloads, deletes, or switches one of the node's models; answers its models after. */
  manageTranscriptionModel(action: TranscriptionModelAction, modelId: SpeechModelId, signal: AbortSignal, assertOwner: () => void): Promise<unknown> {
    const route = TRANSCRIPTION_MODEL_ACTIONS.find((entry) => entry.action === action)!
    return this.request<unknown>(
      `/node-api/transcription/models/${encodeURIComponent(modelId)}${route.suffix}`,
      {
        method: route.method,
        signal: AbortSignal.any([signal, this.resourceLifetime.signal]),
      },
      15_000,
      false,
      assertOwner,
    )
  }

  async listSessions(): Promise<SessionDetail[]> {
    const includeArchived = this.providers.some((provider) => provider.supportsSessionRetention === true)
    const response = await this.request<{ sessions: SessionDetail[] }>(
      `/node-api/sessions${includeArchived ? '?includeArchived=1' : ''}`,
    )
    return response.sessions
  }

  async listHistory(signal?: AbortSignal): Promise<SessionDetail[]> {
    const response = await this.request<{ sessions: SessionDetail[] }>(
      '/node-api/history',
      { signal: signal ? AbortSignal.any([signal, this.resourceLifetime.signal]) : undefined },
      signal ? 0 : 15_000,
    )
    return response.sessions
  }

  async listDirectories(
    path = '~',
    scope: DirectoryScope = 'home',
  ): Promise<DirectoryListing> {
    return this.request<DirectoryListing>(
      `/node-api/directories?path=${encodeURIComponent(path)}&scope=${encodeURIComponent(scope)}`,
    )
  }

  async validateSessionDirectory(inputPath: string): Promise<string> {
    const response = await this.request<{ path: string }>(
      '/node-api/directories/validate',
      {
        method: 'POST',
        body: JSON.stringify({ path: inputPath }),
      },
    )
    return response.path
  }

  async validateKnowledgeRoot(
    inputPath: string,
    confinementPath?: string,
  ): Promise<string> {
    const response = await this.request<{ path: string }>(
      '/node-api/knowledge/validate',
      {
        method: 'POST',
        body: JSON.stringify({
          path: inputPath,
          ...(confinementPath ? { confinement: confinementPath } : {}),
        }),
      },
    )
    return response.path
  }

  async ensureSessionKnowledgeBase(
    sessionId: string,
    relativePath: string,
    create: boolean,
  ): Promise<SessionKnowledgeBaseLocation> {
    try {
      const response = await this.request<SessionKnowledgeBaseLocation>(
        `/node-api/sessions/${encodeURIComponent(sessionId)}/knowledge-base`,
        {
          method: 'PUT',
          body: JSON.stringify({ path: relativePath, create }),
        },
      )
      if (!response.confinementPath) {
        throw new RemoteNodeCapabilityError(this.computer.name)
      }
      return response
    } catch (error) {
      if (
        error instanceof RemoteNodeRequestError &&
        error.statusCode >= 500
      ) {
        throw new RemoteNodeTransportError(this.computer.name, error)
      }
      if (typeof Reflect.get(error as object, 'statusCode') === 'number') {
        throw error
      }
      throw new RemoteNodeTransportError(this.computer.name, error)
    }
  }

  async listKnowledge(
    root: string,
    path = '.',
    confinementPath?: string,
  ): Promise<WorkspaceListing> {
    const confinement = confinementPath
      ? `&confinement=${encodeURIComponent(confinementPath)}`
      : ''
    const response = await this.request<
      WorkspaceListing & { confinementApplied?: boolean }
    >(
      `/node-api/knowledge/entries?root=${encodeURIComponent(root)}&path=${encodeURIComponent(path)}${confinement}`,
    )
    if (confinementPath && response.confinementApplied !== true) {
      throw new RemoteNodeCapabilityError(this.computer.name)
    }
    const { confinementApplied: _confinementApplied, ...listing } = response
    return listing
  }

  async readKnowledgeFile(
    root: string,
    path: string,
    confinementPath?: string,
  ): Promise<WorkspaceFile> {
    const confinement = confinementPath
      ? `&confinement=${encodeURIComponent(confinementPath)}`
      : ''
    const response = await this.request<
      WorkspaceFile & { confinementApplied?: boolean }
    >(
      `/node-api/knowledge/file?root=${encodeURIComponent(root)}&path=${encodeURIComponent(path)}${confinement}`,
    )
    if (confinementPath && response.confinementApplied !== true) {
      throw new RemoteNodeCapabilityError(this.computer.name)
    }
    const { confinementApplied: _confinementApplied, ...file } = response
    return file
  }

  async listWorkspace(
    sessionId: string,
    path = '.',
  ): Promise<WorkspaceListing> {
    return this.request<WorkspaceListing>(
      `/node-api/sessions/${encodeURIComponent(sessionId)}/workspace?path=${encodeURIComponent(path)}`,
    )
  }

  async readWorkspaceFile(
    sessionId: string,
    path: string,
  ): Promise<WorkspaceFile> {
    return this.request<WorkspaceFile>(
      `/node-api/sessions/${encodeURIComponent(sessionId)}/workspace/file?path=${encodeURIComponent(path)}`,
    )
  }

  async searchWorkspace(
    sessionId: string,
    query: string,
    path = '.',
  ): Promise<WorkspaceSearchResponse> {
    return this.request<WorkspaceSearchResponse>(
      `/node-api/sessions/${encodeURIComponent(sessionId)}/workspace/search?query=${encodeURIComponent(query)}&path=${encodeURIComponent(path)}`,
      {},
      30_000,
    )
  }

  /**
   * `passive` reads the session as recorded, without opening it. A node from
   * before passive reads ignores it and opens the session, as it always did.
   * `window` asks for only the latest messages; a node from before windows
   * ignores it too and answers with the whole transcript.
   */
  async getSession(
    sessionId: string,
    options: { passive?: boolean; window?: number } = {},
  ): Promise<SessionDetail> {
    const query = new URLSearchParams()
    if (options.passive) query.set('passive', '1')
    if (options.window !== undefined) query.set('window', String(options.window))
    const response = await this.request<{ session: SessionDetail }>(
      `/node-api/sessions/${encodeURIComponent(sessionId)}${query.size ? `?${query}` : ''}`,
    )
    return response.session
  }

  /** The messages before a browser's first one. A node from before pages has no such route (404). */
  async readMessages(sessionId: string, page: TranscriptPageQuery): Promise<TranscriptPage> {
    const query = new URLSearchParams({
      before: String(page.before), beforeId: page.beforeId, limit: String(page.limit),
    })
    return this.request<TranscriptPage>(
      `/node-api/sessions/${encodeURIComponent(sessionId)}/messages?${query}`,
    )
  }

  async listCommands(sessionId: string): Promise<SlashCommand[]> {
    const response = await this.request<{ commands: SlashCommand[] }>(
      `/node-api/sessions/${encodeURIComponent(sessionId)}/commands`,
    )
    return response.commands
  }

  private async readResource<T>(
    sessionId: string,
    endpoint: 'skills' | 'mcp',
    normalize: (raw: unknown) => T,
    signal: AbortSignal,
  ): Promise<T> {
    if (this.stopped) throw new SessionResourceError('stopped')
    try {
      const raw = await this.request<unknown>(
        `/node-api/sessions/${encodeURIComponent(sessionId)}/${endpoint}`,
        { cache: 'no-store', signal },
        0,
      )
      if (this.stopped) throw new SessionResourceError('stopped')
      return normalize(raw)
    } catch (error) {
      if (error instanceof RemoteNodeRedirectError) throw error
      if (error instanceof RemoteNodeRequestError) {
        throw new SessionResourceError(
          error.statusCode === 404 ? 'missing' :
            error.statusCode === 409 ? 'changed' :
              error.statusCode === 503 ? 'stopped' :
                error.statusCode === 504 ? 'timeout' :
                  error.statusCode === 499 ? 'cancelled' : 'failed',
        )
      }
      throw safeResourceError(error)
    }
  }

  listSkills(sessionId: string, provider: AgentProvider, signal?: AbortSignal): Promise<SessionSkillsSnapshot> {
    return this.resourceReads.run(signal, (request) =>
      this.readResource(sessionId, 'skills', (raw) =>
        sanitizeSkillsSnapshot(raw, sessionId, provider), request.signal))
  }

  listMcpServers(sessionId: string, provider: AgentProvider, signal?: AbortSignal): Promise<SessionMcpServersSnapshot> {
    return this.resourceReads.run(signal, (request) =>
      this.readResource(sessionId, 'mcp', (raw) =>
        sanitizeMcpSnapshot(raw, sessionId, provider), request.signal))
  }

  async createSession(input: CreateSessionInput, assertActive?: () => void): Promise<SessionDetail> {
    const response = await this.request<{ session: SessionDetail }>(
      '/node-api/sessions',
      {
        method: 'POST',
        body: JSON.stringify(input),
      },
      undefined, true, assertActive,
    )
    if (input.launchId !== undefined && response?.session?.launchId !== input.launchId) {
      throw new RemoteNodeRequestError('The owning computer did not confirm launch identity. Reconcile before retrying.', 502, undefined, true)
    }
    return response.session
  }

  async providerRuntimeOptions(
    provider: 'copilot' | 'claude',
  ): Promise<ProviderRuntimeOptions> {
    return this.request<ProviderRuntimeOptions>(
      `/node-api/providers/${encodeURIComponent(provider)}/runtime`,
    )
  }

  async supportsSessionReferences(): Promise<boolean> {
    return (await this.getInfo()).sessionReferences?.version === SESSION_REFERENCES_VERSION
  }

  async storeSessionReference(sessionId: string, input: StoreSessionReferenceInput): Promise<StoredSessionReference> {
    if (!await this.supportsSessionReferences()) {
      return {
        file: await this.uploadFile(sessionId, input.name, Buffer.from(input.text)),
        summaryOnly: `Update ${this.computer.name} so that its sessions can ask others.`,
      }
    }
    return this.request<StoredSessionReference>(
      `/node-api/sessions/${encodeURIComponent(sessionId)}/references`,
      { method: 'POST', body: JSON.stringify(input) },
    )
  }

  async uploadFile(
    sessionId: string,
    filename: string,
    data: Buffer,
  ): Promise<SessionFileUpload> {
    const response = await this.request<{ file: SessionFileUpload }>(
      `/node-api/sessions/${encodeURIComponent(sessionId)}/files`,
      {
        method: 'POST',
        headers: {
          'content-type': 'application/octet-stream',
          'x-agentic-filename': Buffer.from(filename).toString('base64url'),
        },
        body: requestBytes(data),
      },
      120_000,
    )
    return response.file
  }

  async transcribe(
    filename: string,
    mimeType: string,
    data: Buffer,
    signal?: AbortSignal,
    assertOwner?: () => void,
  ): Promise<AudioTranscription> {
    if (!this.online && this.transcriptionViaHttp !== false) {
      const deadline = AbortSignal.timeout(15_000)
      const info = await this.getInfo(signal ? AbortSignal.any([signal, deadline]) : deadline)
      if (info.id !== this.expectedNodeId) throw this.verificationRefusal(new Error('The saved binding is not verified'))
    }
    return this.request<AudioTranscription>(
      NODE_TRANSCRIPTION_PATH,
      {
        method: 'POST',
        headers: {
          'content-type': 'application/octet-stream',
          [AUDIO_FILENAME_HEADER]: Buffer.from(filename).toString('base64url'),
          [AUDIO_TYPE_HEADER]: headerSafe(mimeType),
        },
        body: requestBytes(data),
        signal,
      },
      TRANSCRIPTION_TIMEOUT_MS,
      true,
      () => {
        assertOwner?.()
        if (!this.online && !this.transcriptionViaHttp) {
          throw new RemoteNodeRequestError(`${this.computer.name} is offline`, 503, undefined, false)
        }
      },
    )
  }

  async activateSession(sessionId: string): Promise<SessionDetail> {
    const response = await this.request<{ session: SessionDetail }>(
      `/node-api/sessions/${encodeURIComponent(sessionId)}/open`,
      {
        method: 'POST',
        body: '{}',
      },
    )
    return response.session
  }

  async renameSession(
    sessionId: string,
    input: RenameSessionInput,
  ): Promise<SessionDetail> {
    const response = await this.request<{ session: SessionDetail }>(
      `/node-api/sessions/${encodeURIComponent(sessionId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(input),
      },
    )
    return response.session
  }

  async configureRetention(
    sessionId: string,
    input: import('../shared/contracts.js').SessionRetentionPatch,
  ): Promise<SessionDetail> {
    const response = await this.request<{ session: SessionDetail }>(
      `/node-api/sessions/${encodeURIComponent(sessionId)}/retention`,
      { method: 'PATCH', body: JSON.stringify(input) },
    )
    return response.session
  }

  async removeQueuedPrompt(
    sessionId: string,
    promptId: string,
    acknowledgesDispatch?: string,
  ): Promise<RemovedQueuedPrompt> {
    return this.request<RemovedQueuedPrompt>(
      `/node-api/sessions/${encodeURIComponent(sessionId)}/queue/${encodeURIComponent(promptId)}`,
      {
        method: 'DELETE',
        ...(acknowledgesDispatch ? { body: JSON.stringify({ acknowledgesDispatch }) } : {}),
      },
    )
  }

  dispatchQueuedPrompt(
    sessionId: string,
    promptId: string,
    content: string,
  ): Promise<QueuedPromptDispatchResult> {
    return this.requestQueuedDispatch(sessionId, promptId, 'dispatch', { content })
  }

  dispatchConfirmedQueuedPrompt(
    sessionId: string,
    promptId: string,
    input: DispatchConfirmedQueuedPromptInput,
  ): Promise<QueuedPromptDispatchResult> {
    return this.requestQueuedDispatch(sessionId, promptId, 'dispatch/confirmed', input)
  }

  private async requestQueuedDispatch(
    sessionId: string,
    promptId: string,
    route: 'dispatch' | 'dispatch/confirmed',
    input: DispatchQueuedPromptInput | DispatchConfirmedQueuedPromptInput,
  ): Promise<QueuedPromptDispatchResult> {
    try {
      const result = await this.request<QueuedPromptDispatchResult>(
        `/node-api/sessions/${encodeURIComponent(sessionId)}/queue/${encodeURIComponent(promptId)}/${route}`,
        { method: 'POST', body: JSON.stringify(input) },
        30_000,
      )
      if (
        !result || result.promptId !== promptId ||
        !['sent', 'refused', 'uncertain'].includes(result.outcome) ||
        (result.session && result.session.id !== sessionId) ||
        (result.outcome === 'sent' && (
          typeof result.attemptId !== 'string' ||
          !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(result.attemptId)
        ))
      ) throw new Error('The owning computer returned an invalid dispatch receipt.')
      return result
    } catch (error) {
      if (error instanceof RemoteNodeRequestError &&
        (this.verificationRefusals.has(error) || DEFINITE_DISPATCH_REFUSALS.has(error.statusCode))) {
        if (route === 'dispatch/confirmed' && !this.verificationRefusals.has(error) &&
          (error.statusCode === 404 || error.statusCode === 405)) {
          throw new RemoteNodeRequestError('Update the owning runtime to dispatch confirmed queued edits. Nothing was sent.', 409)
        }
        throw error
      }
      return {
        outcome: 'uncertain', promptId, delivery: 'unknown',
        message: 'The owning computer did not confirm dispatch. Check its queue and provider before retrying; no automatic retry was made.',
      }
    }
  }

  async updateQueuedPrompt(
    sessionId: string,
    promptId: string,
    content: string,
  ): Promise<RemovedQueuedPrompt> {
    return this.request<RemovedQueuedPrompt>(
      `/node-api/sessions/${encodeURIComponent(sessionId)}/queue/${encodeURIComponent(promptId)}`,
      { method: 'PATCH', body: JSON.stringify({ content }) },
    )
  }

  async reorderQueuedPrompts(
    sessionId: string,
    order: string[],
    release?: string,
  ): Promise<SessionDetail> {
    return this.request<SessionDetail>(
      `/node-api/sessions/${encodeURIComponent(sessionId)}/queue`,
      { method: 'PUT', body: JSON.stringify({ order, release }) },
    )
  }

  async skipFailedPrompt(sessionId: string, failedAt: string): Promise<SessionDetail> {
    return this.request<SessionDetail>(
      `/node-api/sessions/${encodeURIComponent(sessionId)}/failed-prompt/skip`,
      { method: 'POST', body: JSON.stringify({ failedAt }) },
    )
  }

  async runtimeOptions(sessionId: string): Promise<RuntimeOptions> {
    return this.request<RuntimeOptions>(
      `/node-api/sessions/${encodeURIComponent(sessionId)}/runtime`,
    )
  }

  async configureRuntime(
    sessionId: string,
    input: ConfigureRuntimeInput,
  ): Promise<SessionDetail> {
    const response = await this.request<{ session: SessionDetail }>(
      `/node-api/sessions/${encodeURIComponent(sessionId)}/runtime`,
      {
        method: 'PATCH',
        body: JSON.stringify(input),
      },
    )
    return response.session
  }

  async clearConversation(sessionId: string): Promise<SessionDetail> {
    const response = await this.request<{ session: SessionDetail }>(
      `/node-api/sessions/${encodeURIComponent(sessionId)}/clear`,
      {
        method: 'POST',
        body: '{}',
      },
    )
    return response.session
  }

  async recoverConversation(
    sessionId: string,
    reason: SessionRecoveryReason,
  ): Promise<SessionDetail> {
    const response = await this.request<{ session: SessionDetail }>(
      `/node-api/sessions/${encodeURIComponent(sessionId)}/recover`,
      {
        method: 'POST',
        body: JSON.stringify({ reason }),
      },
    )
    return response.session
  }

  async restartSession(sessionId: string): Promise<SessionDetail> {
    const response = await this.request<{ session: SessionDetail }>(
      `/node-api/sessions/${encodeURIComponent(sessionId)}/restart`,
      {
        method: 'POST',
        body: '{}',
      },
    )
    return response.session
  }

  async moveToTerminal(sessionId: string): Promise<SessionDetail> {
    const response = await this.request<{ session: SessionDetail }>(
      `/node-api/sessions/${encodeURIComponent(sessionId)}/tmux`,
      {
        method: 'POST',
        body: '{}',
      },
      TERMINAL_REQUEST_TIMEOUT_MS,
    )
    return response.session
  }

  async steerMessage(
    sessionId: string,
    input: SteerMessageInput,
    assertActive?: () => void,
  ): Promise<SessionDetail> {
    const response = await this.request<{ session: SessionDetail }>(
      `/node-api/sessions/${encodeURIComponent(sessionId)}/steer`,
      { method: 'POST', body: JSON.stringify(input) },
      undefined, true, assertActive,
    )
    if (response?.session?.id !== sessionId) {
      throw new RemoteNodeRequestError('The owning computer did not confirm steering.', 502, undefined, true)
    }
    return response.session
  }

  async sendMessage(
    sessionId: string,
    input: SendMessageInput,
    assertActive?: () => void,
  ): Promise<SessionDetail> {
    const response = await this.request<{ session: SessionDetail }>(
      `/node-api/sessions/${encodeURIComponent(sessionId)}/messages`,
      {
        method: 'POST',
        body: JSON.stringify(input),
      },
      undefined, true, assertActive,
    )
    if (input.deliveryId !== undefined) {
      const receipt = response?.session?.promptReceipts?.find((entry) => entry.deliveryId === input.deliveryId)
      if (!promptAcceptanceReceiptSchema.safeParse(receipt).success || receipt?.sessionId !== sessionId) {
        throw new RemoteNodeRequestError('The owning computer did not confirm prompt acceptance. Reconcile before retrying.', 502, undefined, true)
      }
    }
    return response.session
  }

  async executeCommand(
    sessionId: string,
    input: ExecuteCommandInput,
  ): Promise<SessionDetail> {
    const response = await this.request<{ session: SessionDetail }>(
      `/node-api/sessions/${encodeURIComponent(sessionId)}/commands`,
      {
        method: 'POST',
        body: JSON.stringify(input),
      },
    )
    return response.session
  }

  async cancel(sessionId: string, options?: CancelOptions): Promise<void> {
    await this.request(
      `/node-api/sessions/${encodeURIComponent(sessionId)}/cancel`,
      {
        method: 'POST',
        body: JSON.stringify({ hold: options?.hold }),
      },
    )
  }

  async reconcileLaunch(launchId: string): Promise<LaunchReconciliation | undefined> {
    const response = await this.request<{ launch: LaunchReconciliation | null }>(
      `/node-api/launches/${encodeURIComponent(launchId)}`,
    )
    if (response?.launch === null) return undefined
    const parsed = launchReconciliationSchema.safeParse(response?.launch)
    if (!parsed.success) throw new RemoteNodeRequestError('The owning computer returned invalid launch evidence.', 502)
    const launch = parsed.data
    if (launch.launchId !== launchId || launch.receipts.some((receipt) => receipt.sessionId !== launch.sessionId) ||
        (launch.termination && launch.termination.sessionId !== launch.sessionId)) {
      throw new RemoteNodeRequestError('The owning computer returned a mismatched launch identity.', 502)
    }
    return launch
  }

  private async scheduleWorktreeRequest(launchId: string, route: string, body?: unknown): Promise<ScheduleWorktreeRecord | undefined> {
    const info = await this.getInfo()
    if (info.scheduleWorktrees?.version !== SCHEDULE_WORKTREE_VERSION) throw updateComputerForScheduleWorktrees()
    const response = await this.request<{ worktree: unknown }>(route,
      body === undefined ? undefined : { method: 'POST', body: JSON.stringify(body) }, 35_000)
    if (response?.worktree === null) return undefined
    const record = scheduleWorktreeRecordSchema.parse(response?.worktree)
    if (record.launchId !== launchId) throw new RemoteNodeRequestError('Mismatched worktree ownership evidence.', 502)
    return record
  }

  async allocateScheduleWorktree(input: ScheduleWorktreeInput): Promise<ScheduleWorktreeRecord> {
    const record = await this.scheduleWorktreeRequest(input.launchId, '/node-api/schedule-worktrees', input)
    if (!record) throw new RemoteNodeRequestError('Missing worktree ownership evidence.', 502)
    return record
  }

  readScheduleWorktree(launchId: string): Promise<ScheduleWorktreeRecord | undefined> {
    return this.scheduleWorktreeRequest(launchId, `/node-api/schedule-worktrees/${encodeURIComponent(launchId)}`)
  }

  cleanupScheduleWorktree(launchId: string): Promise<ScheduleWorktreeRecord | undefined> {
    return this.scheduleWorktreeRequest(launchId, `/node-api/schedule-worktrees/${encodeURIComponent(launchId)}/cleanup`, {})
  }

  async cancelWithAck(sessionId: string, timeoutMs: number): Promise<TerminationAcknowledgement> {
    cancellationAckSchema.parse({ timeoutMs })
    this.stoppingLaunches.add(sessionId)
    try {
      const parsed = terminationAcknowledgementSchema.safeParse(await this.request<TerminationAcknowledgement>(
        `/node-api/sessions/${encodeURIComponent(sessionId)}/cancel-with-ack`,
        { method: 'POST', body: JSON.stringify({ timeoutMs }) },
        timeoutMs + 5_000,
      ))
      if (!parsed.success || parsed.data.sessionId !== sessionId) {
        throw new RemoteNodeRequestError('The owning computer returned invalid termination evidence.', 502)
      }
      return parsed.data
    } catch (error) {
      if (error instanceof RemoteNodeRequestError) throw error
      if (error instanceof SyntaxError) throw new RemoteNodeRequestError('The owning computer returned invalid termination evidence.', 502)
      if (!(error instanceof TypeError || (error instanceof Error && ['AbortError', 'TimeoutError'].includes(error.name)))) throw error
      return {
        sessionId, outcome: 'unknown', checkedAt: new Date().toISOString(), scope: 'provider-owned',
        reason: 'The owning computer did not confirm termination.',
      }
    }
  }

  async askSession(
    sessionId: string,
    question: string,
    earlier?: readonly SideQuestionExchange[],
  ): Promise<SideQuestionAnswer> {
    const response = await this.request<SideQuestionAnswer>(
      `/node-api/sessions/${encodeURIComponent(sessionId)}/ask`,
      {
        method: 'POST',
        body: JSON.stringify({
          question,
          ...(earlier?.length ? { earlier: [...earlier] } : {}),
        } satisfies SideQuestionInput),
      },
    )
    // A node older than the trimming flag sends the answer alone.
    return { answer: response.answer, ...(response.contextTrimmed === true ? { contextTrimmed: true } : {}) }
  }

  async forkSession(sessionId: string, input: ForkSessionInput, assertActive?: () => void): Promise<SessionDetail> {
    const response = await this.request<{ session: SessionDetail }>(
      `/node-api/sessions/${encodeURIComponent(sessionId)}/fork`,
      { method: 'POST', body: JSON.stringify(input) },
      undefined, true, assertActive, FORK_REFUSAL_STATUSES,
    )
    if (response?.session?.forkedFrom?.sessionId !== sessionId || response.session.id === sessionId) {
      throw new RemoteNodeRequestError('The owning computer did not confirm the new fork. Reload sessions before retrying.', 502, undefined, true)
    }
    return response.session
  }

  /**
   * `summary` asks for summaries. A node from before them ignores it and
   * answers whole.
   */
  async listBackgroundTasks(
    sessionId: string,
    options: { summary?: boolean } = {},
  ): Promise<BackgroundTaskSnapshot> {
    return this.request<BackgroundTaskSnapshot>(
      `/node-api/sessions/${encodeURIComponent(sessionId)}/tasks${options.summary ? '?summary=1' : ''}`,
    )
  }

  /** One task whole. A node from before task details has no such route (404). */
  async readBackgroundTask(sessionId: string, taskId: string): Promise<BackgroundTask> {
    return this.request<BackgroundTask>(
      `/node-api/sessions/${encodeURIComponent(sessionId)}/tasks/${encodeURIComponent(taskId)}`,
    )
  }

  async readActivityDetail(
    sessionId: string,
    toolCallId: string,
  ): Promise<ActivityDetail> {
    return this.request<ActivityDetail>(
      `/node-api/sessions/${encodeURIComponent(sessionId)}/activities/${encodeURIComponent(toolCallId)}`,
    )
  }

  async cancelBackgroundTask(
    sessionId: string,
    taskId: string,
  ): Promise<BackgroundTaskSnapshot> {
    return this.request<BackgroundTaskSnapshot>(
      `/node-api/sessions/${encodeURIComponent(sessionId)}/tasks/${encodeURIComponent(taskId)}/cancel`,
      {
        method: 'POST',
        body: '{}',
      },
    )
  }

  async deleteSession(sessionId: string): Promise<void> {
    await this.request(
      `/node-api/sessions/${encodeURIComponent(sessionId)}`,
      { method: 'DELETE' },
    )
  }

  async deleteRetainedSession(sessionId: string, closedAt: string): Promise<void> {
    try {
      // Never send the old unguarded DELETE to a node during a rolling upgrade.
      await this.request(`/node-api/sessions/${encodeURIComponent(sessionId)}/closed?closedAt=${encodeURIComponent(closedAt)}`, {
        method: 'DELETE',
      })
    } catch (error) {
      if (error instanceof RemoteNodeRequestError && error.statusCode === 404) {
        throw new RemoteNodeRequestError('This computer must be updated before deleting a retained session. Nothing was deleted.', 409)
      }
      throw error
    }
  }

  async closeSession(sessionId: string): Promise<SessionDetail> {
    const response = await this.request<{ session: SessionDetail }>(
      `/node-api/sessions/${encodeURIComponent(sessionId)}/close`,
      { method: 'POST', body: '{}' },
    )
    return response.session
  }

  async listClosedSessions(): Promise<SessionDetail[]> {
    const response = await this.request<{ sessions: SessionDetail[] }>('/node-api/closed-sessions')
    return response.sessions
  }

  async replyPermission(
    sessionId: string,
    requestId: string,
    input: PermissionReplyInput,
    assertActive?: () => void,
  ): Promise<SessionDetail> {
    const response = await this.request<{ session: SessionDetail }>(
      `/node-api/sessions/${encodeURIComponent(sessionId)}/permissions/${encodeURIComponent(requestId)}`,
      {
        method: 'POST',
        body: JSON.stringify(input),
      },
      undefined, true, assertActive,
    )
    return response.session
  }

  async replyUserInput(
    sessionId: string,
    requestId: string,
    input: UserInputReplyInput,
  ): Promise<SessionDetail> {
    const response = await this.request<{ session: SessionDetail }>(
      `/node-api/sessions/${encodeURIComponent(sessionId)}/user-input/${encodeURIComponent(requestId)}`,
      {
        method: 'POST',
        body: JSON.stringify(input),
      },
    )
    return response.session
  }

  connect(): void {
    if (this.socket || this.reconnectTimer || this.stopped) {
      return
    }
    const url = new URL(this.computer.baseUrl)
    url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:'
    url.pathname = '/node-api/events'
    const socket = new WebSocket(url, {
      handshakeTimeout: 5_000,
      headers: {
        authorization: `Bearer ${this.computer.token}`,
        [NODE_EVENT_IDENTITY_HEADER]: '1',
      },
    })
    this.socket = socket
    const lifetime = new AbortController()
    let identityTimer: NodeJS.Timeout | undefined
    let peerIdentified = false
    let closeReason: string | undefined
    let socketError: string | undefined
    let closeLogged = false
    const pendingAlerts: ServerEvent[] = []
    let pendingAlertBytes = 0
    let alertOverflowLogged = false
    const logClose = (code: number, reason: string) => {
      if (closeLogged) return
      closeLogged = true
      const redact = (text: string) => this.computer.token ? text.replaceAll(this.computer.token, '[redacted]') : text
      this.logger?.warn({
        computerId: this.computer.id,
        code,
        reason: redact(reason),
        ...(socketError ? { socketError: redact(socketError) } : {}),
      }, 'Paired computer event socket closed')
    }
    const rejectSocketIdentity = (reason: string) => {
      closeReason = reason
      socket.close(1008, reason)
    }
    const publishVerified = (frame: unknown): boolean => {
      if (this.socket !== socket || socket.readyState !== WebSocket.OPEN ||
        this.verifiedEventSocket !== socket || !this.identityVerified) return false
      try {
        this.emit('event', frame as ServerEvent)
        return true
      } catch {
        socket.close(1003, 'Invalid event payload')
        return false
      }
    }
    socket.on('open', () => {
      if (this.socket !== socket) return
      this.stopHeartbeat = keepEventSocketAlive(socket, {
        onMissedPong: () => { closeReason = 'Missed pong' },
      })
      identityTimer = setTimeout(() => {
        if (this.socket === socket && !peerIdentified) rejectSocketIdentity('Node event identity missing; update the node')
      }, 5_000)
      identityTimer.unref()
    })
    const refreshSocketMetadata = () => {
      // This separate HTTP read can refresh capabilities but cannot prove who
      // owns the event socket. Only the authenticated socket's first frame can.
      void this.getInfo(AbortSignal.any([lifetime.signal, AbortSignal.timeout(15_000)])).then(() => {
        if (this.socket !== socket || socket.readyState !== WebSocket.OPEN) return
        this.verifiedEventSocket = socket
        this.reconnectDelay = 1_000
        this.setOnline(true)
        for (const alert of pendingAlerts.splice(0)) {
          if (!publishVerified(alert)) break
        }
      }, () => {
        if (this.socket !== socket || lifetime.signal.aborted) return
        closeReason = 'Node info request failed'
        socket.close()
      })
    }
    socket.on('message', (data, binary) => {
      if (this.socket !== socket || socket.readyState !== WebSocket.OPEN) return
      const payload = data.toString()
      let frame: unknown
      try {
        frame = JSON.parse(payload)
      } catch {
        socket.close(1003, 'Invalid event payload')
        return
      }
      const identity = typeof frame === 'object' && frame !== null && 'type' in frame &&
        frame.type === NODE_EVENT_IDENTITY_TYPE ? frame : undefined
      if (!peerIdentified) {
        if (binary || !identity || !('nodeId' in identity) || typeof identity.nodeId !== 'string' || !identity.nodeId) {
          rejectSocketIdentity('Node event identity missing; update the node')
          return
        }
        if (identity.nodeId !== this.expectedNodeId) {
          this.identityVerified = false
          const reason = 'Node event socket identifies a different computer'
          rejectSocketIdentity(reason)
          logClose(1008, reason)
          this.onIdentityMismatch?.()
          return
        }
        peerIdentified = true
        this.eventIdentitySupport = true
        clearTimeout(identityTimer)
        refreshSocketMetadata()
        return
      }
      if (identity) return
      if (this.verifiedEventSocket === socket) {
        publishVerified(frame)
        return
      }
      // Resync restores sessions and tasks after admittance, but not alerts.
      if (typeof frame === 'object' && frame !== null && 'type' in frame && frame.type === 'error') {
        const bytes = Buffer.byteLength(payload)
        if (pendingAlerts.length < MAX_PENDING_NODE_ALERTS && pendingAlertBytes + bytes <= MAX_PENDING_NODE_ALERT_BYTES) {
          pendingAlerts.push(frame as ServerEvent)
          pendingAlertBytes += bytes
        } else if (!alertOverflowLogged) {
          alertOverflowLogged = true
          this.logger?.warn({ computerId: this.computer.id }, 'Too many node alerts while verifying event socket')
        }
      }
    })
    socket.on('error', (error) => {
      socketError ??= error.message
      socket.close()
    })
    socket.once('close', (code, reason) => {
      clearTimeout(identityTimer)
      lifetime.abort()
      pendingAlerts.length = 0
      if (this.socket !== socket) return
      this.identityVerified = false
      this.verifiedEventSocket = undefined
      this.stopHeartbeat?.()
      this.stopHeartbeat = undefined
      this.socket = undefined
      this.setOnline(false)
      if (!this.stopped) {
        logClose(code, closeReason ?? reason.toString())
        const delay = eventReconnectDelay(this.reconnectDelay)
        this.reconnectDelay = Math.min(this.reconnectDelay * 2, EVENT_SOCKET_MAX_RECONNECT_MS)
        this.reconnectTimer = setTimeout(() => {
          this.reconnectTimer = undefined
          this.connect()
        }, delay)
        this.reconnectTimer.unref()
      }
    })
  }

  stop(): void {
    this.stopped = true
    this.identityVerified = false
    this.resourceReads.stop()
    this.resourceLifetime.abort(new SessionResourceError('stopped'))
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer)
      this.reconnectTimer = undefined
    }
    this.stopHeartbeat?.()
    this.stopHeartbeat = undefined
    this.socket?.close()
    this.socket = undefined
    this.verifiedEventSocket = undefined
    this.setOnline(false)
  }

  private async request<TResult = unknown>(
    path: string,
    init: RequestInit = {},
    timeoutMs = init.method && init.method !== 'GET' && path.startsWith('/node-api/sessions')
      ? TERMINAL_REQUEST_TIMEOUT_MS
      : 15_000,
    markOnline = true,
    assertActive?: () => void,
    definiteStatuses?: ReadonlySet<number>,
  ): Promise<TResult> {
    const callerSignal = init.signal ?? undefined
    const checkIdentity = path !== '/node-api/info' && this.onIdentityMismatch !== undefined
    if (!this.stopped && checkIdentity && !this.identityVerified) {
      await this.verifyIdentity(callerSignal)
    }
    if (this.stopped || (checkIdentity && !this.identityVerified)) {
      throw this.verificationRefusal(new Error('The saved binding is not verified'))
    }
    const session = /^\/node-api\/sessions\/([^/]+)(?:\/(.*))?$/.exec(path.split('?', 1)[0])
    if (session && init.method && init.method !== 'GET' && this.stoppingLaunches.has(decodeURIComponent(session[1]))) {
      // Stop intent remains authoritative even if the request/response was lost.
      // Only reads, metadata-only rename, and further teardown may cross it.
      const teardown = ['cancel', 'cancel-with-ack', 'close'].includes(session[2] || '') ||
        (session[2] === 'closed' && init.method === 'DELETE')
      const metadataOrDelete = !session[2] && ['PATCH', 'DELETE'].includes(init.method)
      if (!teardown && !metadataOrDelete) {
        throw new RemoteNodeRequestError('The launch is stopping; no work may dispatch until cancellation is resolved.', 409, undefined, false)
      }
    }
    const headers = new Headers(init.headers)
    headers.set('authorization', `Bearer ${this.computer.token}`)
    if (init.body != null && !headers.has('content-type')) {
      headers.set('content-type', 'application/json')
    }
    // A pairing change fences new dispatch but cannot recover a recording
    // already handed to its verified node. Its caller and deadline still apply.
    const finishRecording = path === NODE_TRANSCRIPTION_PATH && init.method === 'POST'
    // The node's HTTP budget belongs to the operation, not the identity read.
    const signal = AbortSignal.any([
      ...(finishRecording ? [] : [this.resourceLifetime.signal]),
      ...(callerSignal ? [callerSignal] : []),
      ...(timeoutMs === 0 ? [] : [AbortSignal.timeout(timeoutMs)]),
    ])
    assertActive?.()
    this.resourceLifetime.signal.throwIfAborted()
    signal.throwIfAborted()
    let response: Response
    try {
      response = await fetch(`${this.computer.baseUrl}${path}`, {
        ...init,
        redirect: 'manual',
        headers,
        signal,
      })
      signal.throwIfAborted()
      if (REDIRECT_STATUSES.has(response.status)) {
        const refusal = new RemoteNodeRedirectError(this.computer.name, response.status)
        try {
          await response.body?.cancel()
        } catch (error) {
          // Keep the actionable refusal primary without hiding cleanup failure.
          throw Object.assign(refusal, { cause: error })
        }
        throw refusal
      }
    } catch (error) {
      // A poll that must not flap the online state, and a request the caller
      // abandoned, are both failures that say nothing about the node.
      if (markOnline && !callerSignal?.aborted && !this.stopped) {
        this.setOnline(false)
      }
      throw error
    }
    if (!response.ok) {
      const payload = (await response.json().catch(() => null)) as
        | {
            error?: string
            code?: unknown
            submission?: unknown
            terminalDraftConflict?: boolean
            uncertainDelivery?: boolean
          }
        | null
      signal.throwIfAborted()
      throw new RemoteNodeRequestError(
        payload?.error || `${this.computer.name} request failed (${response.status})`,
        response.status,
        parseSubmissionReceipt(payload?.submission),
        payload?.uncertainDelivery,
        payload?.terminalDraftConflict,
        // A body that can't be read may have stated a doubt.
        payload ? definiteStatuses : undefined,
        payload?.code === NO_SPEECH ? NO_SPEECH : undefined,
      )
    }
    if (markOnline) {
      this.setOnline(true)
    }
    if (response.status === 204) {
      return undefined as TResult
    }
    const result = await response.json() as TResult
    signal.throwIfAborted()
    return result
  }

  private async verifyIdentity(signal?: AbortSignal): Promise<void> {
    // HTTP can remain healthy when the events socket is blocked. Verify the
    // saved binding directly before allowing requests to use it again.
    let abort: (() => void) | undefined
    try {
      signal?.throwIfAborted()
      if (!this.stopped && this.onIdentityMismatch && !this.identityVerified) {
        this.identityCheck ??= this.getInfo(AbortSignal.timeout(15_000))
          .finally(() => { this.identityCheck = undefined })
        if (signal) {
          // A caller may stop waiting without cancelling the shared check.
          const cancelled = new Promise<never>((_resolve, reject) => {
            abort = () => reject(signal.reason)
            signal.addEventListener('abort', abort, { once: true })
            if (signal.aborted) abort()
          })
          await Promise.race([this.identityCheck, cancelled])
        } else {
          await this.identityCheck
        }
      }
      signal?.throwIfAborted()
      if (this.stopped || (this.onIdentityMismatch && !this.identityVerified)) {
        throw new Error('The saved binding is not verified')
      }
    } catch (cause) {
      // Only the identity read could have left this process; the requested
      // operation was never sent, including schedule creation.
      throw this.verificationRefusal(cause)
    } finally {
      if (abort) signal?.removeEventListener('abort', abort)
    }
  }

  private verificationRefusal(cause: unknown): RemoteNodeRequestError {
    const refusal = cause instanceof RemoteNodeRedirectError ? cause : new RemoteNodeVerificationError(cause)
    this.verificationRefusals.add(refusal)
    return refusal
  }

  private setOnline(online: boolean): void {
    if (online && (this.socket?.readyState !== WebSocket.OPEN ||
      this.verifiedEventSocket !== this.socket || !this.identityVerified)) return
    if (this._online === online) {
      return
    }
    this._online = online
    this.emit('status', online)
  }
}
import { FORK_REFUSAL_STATUSES, type ForkSessionInput } from '../shared/session-fork.js'
