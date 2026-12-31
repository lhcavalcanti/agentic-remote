import { defaultHubFeatureFlags, type HubFeatureFlags } from '../shared/feature-flags'
import { FORK_REFUSAL_STATUSES, type ForkSessionInput } from '../shared/session-fork'
import { CONNECTION_DROP_PATH, type ConnectionDropCause } from '../shared/connection-drops'
import { PINNED_TRANSCRIPTION_PATH, TRANSCRIPTION_OWNER_HEADER, TRANSCRIPTION_PIN_PROTOCOL_UNAVAILABLE, type AudioOwnerPin } from '../shared/audio-owners'
import { devTunnelsUploadError } from './dev-tunnels-upload'
import type { HubHealth } from '../shared/hub-health'
import type {
  CollapsedCategoryShows,
  SessionCategoriesSnapshot,
  SessionCategoryChange,
} from '../shared/session-categories'
import { skillSettingsSchema, type SkillSettingsSnapshot, type SkillToggle } from '../shared/skill-settings'
import {
  hubTranscriptionModelsSchema,
  PINNED_TRANSCRIPTION_MODELS_PATH,
  TRANSCRIPTION_MODEL_ACTIONS,
  type SpeechModelId,
  type TranscriptionModelAction,
  type TranscriptionModels,
} from '../shared/transcription-models'

export async function listComputerSkills(computerId: string, signal?: AbortSignal): Promise<SkillSettingsSnapshot> {
  return skillSettingsSchema.parse(await request(`/api/computers/${encodeURIComponent(computerId)}/skills`, { signal, cache: 'no-store' }))
}

export async function toggleComputerSkill(computerId: string, input: SkillToggle): Promise<SkillSettingsSnapshot> {
  return skillSettingsSchema.parse(await request(`/api/computers/${encodeURIComponent(computerId)}/skills`, {
    method: 'PATCH', body: JSON.stringify(input),
  }))
}

export async function getHubHealth(signal?: AbortSignal): Promise<HubHealth> {
  return request('/api/diagnostics/health', { signal, cache: 'no-store' })
}

/** The speech-to-text models of the computer that transcribes for this hub. */
export async function fetchTranscriptionModels(signal?: AbortSignal): Promise<TranscriptionModels> {
  return hubTranscriptionModelsSchema.parse(await request('/api/transcription/models', { signal, cache: 'no-store' }))
}

/** Downloads, cancels, deletes, or switches to a model there; answers its models after. */
export async function manageTranscriptionModel(action: TranscriptionModelAction, modelId: SpeechModelId, owner?: AudioOwnerPin): Promise<TranscriptionModels> {
  const route = TRANSCRIPTION_MODEL_ACTIONS.find((entry) => entry.action === action)!
  const path = owner ? PINNED_TRANSCRIPTION_MODELS_PATH : '/api/transcription/models'
  try {
    return hubTranscriptionModelsSchema.parse(await request(
      `${path}/${encodeURIComponent(modelId)}${route.suffix}`,
      {
        method: route.method, cache: 'no-store',
        headers: owner ? { [TRANSCRIPTION_OWNER_HEADER]: encodeURIComponent(JSON.stringify(owner)) } : undefined,
      },
    ))
  } catch (error) {
    if (owner && error instanceof SubmissionError && error.statusCode === 404) {
      throw new SubmissionError(TRANSCRIPTION_PIN_PROTOCOL_UNAVAILABLE, 404)
    }
    throw error
  }
}
import type {
  ActivityDetail,
  ActivityDetailText,
  AddComputerInput,
  ReplaceComputerInput,
  AgentProvider,
  AudioTranscription,
  BackgroundTask,
  BackgroundTaskSnapshot,
  ComputerSummary,
  ConfigureRuntimeInput,
  CreateSessionInput,
  DirectoryListing,
  ExecuteCommandInput,
  ManagedSession,
  AddKnowledgeRootInput,
  KnowledgeRoot,
  LastOpenedSession,
  LastOpenedSessionInput,
  LastOpenedSessionResponse,
  SessionOpen,
  PushDeviceEnrollment,
  PushDeviceEnrollmentResult,
  PushDeviceSummary,
  PushSettings,
  SessionOrderSnapshot,
  ProviderRuntimeOptions,
  ManagedRemovedQueuedPrompt,
  ManagedQueuedPromptDispatchResult,
  ManagedSessionSkillsSnapshot,
  ManagedSessionMcpServersSnapshot,
  SessionResourceSnapshot,
  SessionSkillSummary,
  SessionMcpServerSummary,
  PermissionReplyInput,
  RenameSessionInput,
  RuntimeOptions,
  SessionRecoveryReason,
  SendMessageInput,
  SessionKnowledgeBinding,
  SessionKnowledgeRootMutationInput,
  SessionFileUpload,
  SideQuestionAnswer,
  SideQuestionInput,
  SlashCommand,
  UserInputReplyInput,
  WorkspaceFile,
  WorkspaceListing,
  WorkspaceSearchResponse,
  SideQuestionExchange,
} from '../shared/contracts'
import type {
  ManagerClientDefaults,
  ManagerAttachment,
  ManagerMessage,
  ManagerSettingsSnapshot,
  ManagerSnapshot,
  ResolveManagerConfirmationInput,
  SendManagerMessageInput,
  UpdateManagerSettingsInput,
} from '../shared/manager'
import type { VoiceCapabilities } from '../shared/oracle-voice'
import type { SessionReferenceTarget } from '../shared/session-references'
import {
  httpDeliveryUncertain,
  parseSubmissionReceipt,
  SubmissionError,
} from '../shared/submission-error'
import type {
  SettingsChange,
  SettingsProfileKey,
  SettingsProfileSnapshot,
  SettingsProfileValues,
  SettingsUpdateResult,
} from '../shared/settings-profile'
import { HubSignInExpiredError, hubFetch } from './hub-sign-in'
import { HUB_ERROR_RESPONSE_HEADER, isTransientHubReadStatus } from '../shared/hub-read-failure'
import { hubReadUnavailable, isHubReadTimeout, withinHubSnapshotTimeout } from './hub-reachability'
import { type ConnectionCause, causeFromGatewayStatus, causeFromNoAnswer, rememberNoAnswerRead } from './connection-cause'
import { currentSessionEventSequence, rememberSessionResponse } from './session-response-order'
import {
  TRANSCRIPT_WINDOW,
  type TranscriptPage,
  type TranscriptPageQuery,
} from '../shared/transcript-window'

/**
 * Sent with every hub request: the browser holds a window of each transcript,
 * so the session a change answers with is cut to one too.
 */
const TRANSCRIPT_WINDOW_HEADER = 'x-transcript-window'

async function responseError(
  response: Response,
  definiteStatuses?: ReadonlySet<number>,
  retrySafe = false,
): Promise<Error> {
  const payload = (await response.json().catch(() => null)) as
    | {
        error?: string
        message?: string
        statusCode?: number
        code?: unknown
        submission?: unknown
        terminalDraftConflict?: unknown
        uncertainDelivery?: unknown
      }
    | null
  const retryGuidance = retrySafe
    ? 'Check the hub service and tunnel, then retry.'
    : 'Check the hub service and tunnel before retrying; the request outcome is unknown.'
  const fallback = response.status === 502
    ? `The gateway could not reach Agentic Remote (502). ${retryGuidance}`
    : response.status === 504
      ? `Agentic Remote did not answer the gateway in time (504). ${retryGuidance}`
      : `Request failed (${response.status})`
  const submission = parseSubmissionReceipt(payload?.submission)
  const options = {
    code: typeof payload?.code === 'string' ? payload.code : undefined,
    terminalDraftConflict: payload?.terminalDraftConflict === true,
    uncertainDelivery: httpDeliveryUncertain(
      response.status,
      payload?.uncertainDelivery,
      submission,
      // A body that can't be read may have stated a doubt.
      payload ? definiteStatuses : undefined,
    ),
  }
  const gatewayRead = retrySafe && isTransientHubReadStatus(response.status) &&
    !response.headers.has(HUB_ERROR_RESPONSE_HEADER) &&
    // Older hubs still identify deliberate refusals such as a node redirect.
    typeof payload?.uncertainDelivery !== 'boolean'
  // Fastify's built-in envelope carries a numeric `statusCode`, a generic
  // `error` label, and the real reason in `message`; the app's own handler
  // sends `{ error }` with optional metadata. `statusText` can be empty over
  // HTTP/2. A 5xx `message` is the raw exception and must not reach the UI.
  const isDefaultEnvelope =
    typeof payload?.statusCode === 'number' &&
    typeof payload?.message === 'string'
  const detail = isDefaultEnvelope && response.status < 500 ? payload?.message : undefined
  const error = new SubmissionError(
    detail || payload?.error || fallback,
    response.status,
    submission,
    options,
  )
  return gatewayRead ? hubReadUnavailable(error) : error
}

export async function request<TResult>(
  path: string,
  init?: RequestInit,
  definiteStatuses?: ReadonlySet<number>,
): Promise<TResult> {
  const startedAtSequence = currentSessionEventSequence()
  const headers = new Headers(init?.headers)
  headers.set(TRANSCRIPT_WINDOW_HEADER, String(TRANSCRIPT_WINDOW))
  if (
    init?.body != null &&
    !(init.body instanceof FormData) &&
    !headers.has('content-type')
  ) {
    headers.set('content-type', 'application/json')
  }
  const read = !init?.method || init.method.toUpperCase() === 'GET'
  try {
    const response = await hubFetch(path, {
      ...init,
      headers,
    })
    if (!response.ok) {
      throw await responseError(response, definiteStatuses, read)
    }
    return rememberSessionResponse(await response.json() as TResult, startedAtSequence)
  } catch (caught) {
    if (read) rememberNoAnswerRead(caught)
    throw caught
  }
}

export { HUB_SNAPSHOT_TIMEOUT_MS } from './hub-reachability'

function hubSnapshotRequest<TResult>(path: string): Promise<TResult> {
  // The deadline can reject before the aborted fetch reaches request's record.
  return withinHubSnapshotTimeout((signal) => request<TResult>(path, { signal })).catch((caught: unknown) => {
    rememberNoAnswerRead(caught)
    throw caught
  })
}

async function requestVoid(path: string, init: RequestInit): Promise<void> {
  const headers = new Headers(init.headers)
  if (
    init.body != null &&
    !(init.body instanceof FormData) &&
    !headers.has('content-type')
  ) {
    headers.set('content-type', 'application/json')
  }
  const response = await hubFetch(path, { ...init, headers })
  if (!response.ok) {
    throw await responseError(response)
  }
}

function sessionPath(computerId: string, sessionId?: string): string {
  const base = `/api/computers/${encodeURIComponent(computerId)}/sessions`
  return sessionId ? `${base}/${encodeURIComponent(sessionId)}` : base
}

const resourceScopes = new Set(['session', 'workspace', 'last-known', 'unavailable'])
const resourceSources = new Set(['project', 'inherited', 'user', 'plugin', 'builtin', 'custom', 'unknown'])
const mcpStatuses = new Set(['connected', 'failed', 'needs-auth', 'pending', 'disabled', 'stopped', 'not_configured', 'unknown'])
const mcpTransports = new Set(['stdio', 'http', 'sse', 'memory'])

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value))
}

function optionalText(value: unknown): boolean {
  return value === undefined || typeof value === 'string'
}

function optionalBoolean(value: unknown): boolean {
  return value === undefined || typeof value === 'boolean'
}

function optionalCount(value: unknown): boolean {
  return value === undefined || (typeof value === 'number' && Number.isSafeInteger(value) && value >= 0)
}

function resourceMetadata(
  value: unknown,
  computerId: string,
  sessionId: string,
  provider: AgentProvider,
): value is SessionResourceSnapshot & { computerId: string } {
  return isRecord(value) &&
    value.computerId === computerId && value.sessionId === sessionId && value.provider === provider &&
    typeof value.scope === 'string' && resourceScopes.has(value.scope) &&
    typeof value.capturedAt === 'string' && Number.isFinite(Date.parse(value.capturedAt)) &&
    optionalText(value.message) && optionalCount(value.totalCount) && optionalBoolean(value.truncated) &&
    (value.scope !== 'unavailable' || (typeof value.message === 'string' && Boolean(value.message.trim())))
}

function isSkillSummary(value: unknown): value is SessionSkillSummary {
  return isRecord(value) && typeof value.name === 'string' && Boolean(value.name.trim()) &&
    optionalText(value.description) && optionalText(value.commandName) &&
    optionalText(value.argumentHint) && optionalText(value.pluginName) &&
    optionalBoolean(value.enabled) && optionalBoolean(value.userInvocable) &&
    (value.source === undefined || (typeof value.source === 'string' && resourceSources.has(value.source)))
}

function isMcpSummary(value: unknown): value is SessionMcpServerSummary {
  return isRecord(value) && typeof value.name === 'string' && Boolean(value.name.trim()) &&
    typeof value.status === 'string' && mcpStatuses.has(value.status) &&
    optionalText(value.pluginName) && optionalBoolean(value.enabled) && optionalCount(value.toolCount) &&
    (value.source === undefined || (typeof value.source === 'string' && resourceSources.has(value.source))) &&
    (value.transport === undefined || (typeof value.transport === 'string' && mcpTransports.has(value.transport)))
}

function resourceSummary(value: SessionResourceSnapshot & { computerId: string }) {
  return {
    computerId: value.computerId,
    sessionId: value.sessionId,
    provider: value.provider,
    scope: value.scope,
    capturedAt: value.capturedAt,
    message: value.message,
    totalCount: value.totalCount,
    truncated: value.truncated,
  }
}

async function readResourceSnapshot(url: string, signal?: AbortSignal): Promise<unknown> {
  try {
    return await request<unknown>(url, { signal, cache: 'no-store' })
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new Error('The computer returned an invalid resource response.')
    }
    throw error
  }
}

export async function listSessionSkills(
  computerId: string,
  sessionId: string,
  provider: AgentProvider,
  signal?: AbortSignal,
): Promise<ManagedSessionSkillsSnapshot> {
  const value = await readResourceSnapshot(`${sessionPath(computerId, sessionId)}/skills`, signal)
  if (!resourceMetadata(value, computerId, sessionId, provider) ||
    !('skills' in value) || !Array.isArray(value.skills) || !value.skills.every(isSkillSummary) ||
    (value.scope === 'unavailable' && value.skills.length > 0)) {
    throw new Error('The computer returned an invalid skills response for this session.')
  }
  return {
    ...resourceSummary(value),
    skills: value.skills.map((skill) => ({
      name: skill.name,
      description: skill.description,
      commandName: skill.commandName,
      argumentHint: skill.argumentHint,
      source: skill.source,
      enabled: skill.enabled,
      userInvocable: skill.userInvocable,
      pluginName: skill.pluginName,
    })),
  }
}

export async function listSessionMcpServers(
  computerId: string,
  sessionId: string,
  provider: AgentProvider,
  signal?: AbortSignal,
): Promise<ManagedSessionMcpServersSnapshot> {
  const value = await readResourceSnapshot(`${sessionPath(computerId, sessionId)}/mcp`, signal)
  if (!resourceMetadata(value, computerId, sessionId, provider) ||
    !('servers' in value) || !Array.isArray(value.servers) || !value.servers.every(isMcpSummary) ||
    (value.scope === 'unavailable' && value.servers.length > 0)) {
    throw new Error('The computer returned an invalid MCP response for this session.')
  }
  return {
    ...resourceSummary(value),
    servers: value.servers.map((server) => ({
      name: server.name,
      status: server.status,
      source: server.source,
      transport: server.transport,
      enabled: server.enabled,
      toolCount: server.toolCount,
      pluginName: server.pluginName,
    })),
  }
}

export async function fetchHubFeatureFlags(signal?: AbortSignal): Promise<HubFeatureFlags> {
  const response = await request<{ hubFlags?: unknown }>('/api/features', {
    cache: 'no-store',
    signal,
  })
  const flags = response.hubFlags
  if (!flags || typeof flags !== 'object' ||
    Object.keys(defaultHubFeatureFlags).some(
      (key) => typeof (flags as Record<string, unknown>)[key] !== 'boolean',
    )) {
    throw new Error('The hub returned invalid feature flags')
  }
  return Object.fromEntries(Object.keys(defaultHubFeatureFlags).map(
    (key) => [key, (flags as Record<string, unknown>)[key]],
  )) as HubFeatureFlags
}

/** The hub's settings profile, shared by every device that opens this hub. */
export async function fetchSettingsProfile(): Promise<SettingsProfileSnapshot> {
  const response = await request<{ settings: SettingsProfileSnapshot }>('/api/settings', {
    cache: 'no-store',
  })
  return response.settings
}

/** Sends this device's edits with the revision each was made from. */
export async function saveSettingsChanges(
  changes: Partial<Record<SettingsProfileKey, SettingsChange>>,
  deviceId?: string,
): Promise<SettingsUpdateResult> {
  return request<SettingsUpdateResult>('/api/settings', {
    method: 'PATCH',
    cache: 'no-store',
    body: JSON.stringify({ ...(deviceId ? { deviceId } : {}), changes }),
  })
}

/** Offers this browser's earlier settings; the hub keeps only unset ones. */
export async function importSettingsProfile(
  values: SettingsProfileValues,
  deviceId?: string,
): Promise<SettingsProfileSnapshot> {
  const response = await request<{ settings: SettingsProfileSnapshot }>('/api/settings/import', {
    method: 'POST',
    cache: 'no-store',
    body: JSON.stringify({ ...(deviceId ? { deviceId } : {}), values }),
  })
  return response.settings
}

/**
 * The hub's custom session order. It is fetched rather than read from
 * localStorage so every browser on this hub renders the same arrangement.
 */
export async function fetchSessionOrder(): Promise<SessionOrderSnapshot> {
  const response = await request<{ sessionOrder: SessionOrderSnapshot }>(
    '/api/session-order',
  )
  return response.sessionOrder
}

/** Saves whether every browser on this hub lists hidden sessions. */
export async function saveHiddenSessionVisibility(
  showHidden: boolean,
): Promise<SessionOrderSnapshot> {
  const response = await request<{ sessionOrder: SessionOrderSnapshot }>(
    '/api/session-order',
    { method: 'PUT', body: JSON.stringify({ showHidden }) },
  )
  return response.sessionOrder
}

/** Leaves a session out of the Sessions list, or puts it back. It keeps running either way. */
export async function saveSessionHidden(
  computerId: string,
  sessionId: string,
  hidden: boolean,
): Promise<SessionOrderSnapshot> {
  const response = await request<{ sessionOrder: SessionOrderSnapshot }>(
    `/api/session-order/${encodeURIComponent(computerId)}/${encodeURIComponent(sessionId)}`,
    { method: 'PUT', body: JSON.stringify({ hidden }) },
  )
  return response.sessionOrder
}

/** Marks a session read or unread for every browser on this hub. */
export async function saveSessionUnread(
  computerId: string,
  sessionId: string,
  unread: boolean,
): Promise<SessionOrderSnapshot> {
  const response = await request<{ sessionOrder: SessionOrderSnapshot }>(
    `/api/session-order/${encodeURIComponent(computerId)}/${encodeURIComponent(sessionId)}`,
    { method: 'PUT', body: JSON.stringify({ unread }) },
  )
  return response.sessionOrder
}

/** Submits one computer's lane, so a stale view cannot rewrite the others. */
export async function saveSessionOrderLane(
  computerId: string,
  order: string[],
): Promise<SessionOrderSnapshot> {
  const response = await request<{ sessionOrder: SessionOrderSnapshot }>(
    `/api/session-order/${encodeURIComponent(computerId)}`,
    { method: 'PUT', body: JSON.stringify({ order }) },
  )
  return response.sessionOrder
}

/** Offers a legacy browser-local order; the hub keeps it only if it has none. */
export async function bootstrapSessionOrder(
  order: Record<string, string[]>,
): Promise<SessionOrderSnapshot> {
  const response = await request<{ sessionOrder: SessionOrderSnapshot }>(
    '/api/session-order/bootstrap',
    { method: 'POST', body: JSON.stringify({ order }) },
  )
  return response.sessionOrder
}

function lastOpenedSessionFrom(value: unknown): LastOpenedSession | null {
  if (!isRecord(value)) return null
  const { computerId, sessionId, openedAt, open } = value
  return typeof computerId === 'string' && computerId &&
    typeof sessionId === 'string' && sessionId &&
    typeof openedAt === 'string'
    ? {
        computerId, sessionId, openedAt,
        ...(isRecord(open) && typeof open.browser === 'string' && typeof open.count === 'number'
          ? { open: { browser: open.browser, count: open.count } }
          : {}),
      }
    : null
}

/**
 * The session last opened in any browser of this hub, or null when none has
 * been, or when the hub predates keeping it.
 */
export async function fetchLastOpenedSession(): Promise<LastOpenedSession | null> {
  try {
    const response = await request<Partial<LastOpenedSessionResponse>>(
      '/api/last-opened-session',
      { cache: 'no-store' },
    )
    return lastOpenedSessionFrom(response.lastOpened)
  } catch (error) {
    if (error instanceof SubmissionError && error.statusCode === 404) return null
    throw error
  }
}

/** Tells the hub the reader opened a session, for every browser that starts without one. */
export async function saveLastOpenedSession(
  computerId: string,
  sessionId: string,
  open: SessionOpen,
): Promise<LastOpenedSession> {
  const response = await request<{ lastOpened: LastOpenedSession }>('/api/last-opened-session', {
    method: 'PUT',
    cache: 'no-store',
    // Still sent when the reader closes the page right after opening it.
    keepalive: true,
    body: JSON.stringify({ computerId, sessionId, open } satisfies LastOpenedSessionInput),
  })
  return response.lastOpened
}

/** The hub's session categories, shared by every browser connected to it. */
export async function fetchSessionCategories(): Promise<SessionCategoriesSnapshot> {
  const response = await request<{ sessionCategories: SessionCategoriesSnapshot }>(
    '/api/session-categories',
  )
  return response.sessionCategories
}

function sessionRefs(keys: readonly string[]) {
  return keys.map((key) => {
    const separator = key.indexOf(':')
    return { computerId: key.slice(0, separator), sessionId: key.slice(separator + 1) }
  })
}

/**
 * Sends one category change, made against the revision this browser holds.
 * The hub refuses it once another change has moved the revision on.
 */
export async function saveSessionCategoryChange(
  revision: number,
  change: SessionCategoryChange,
): Promise<SessionCategoriesSnapshot> {
  const send = async (path: string, method: string, body?: object) =>
    (await request<{ sessionCategories: SessionCategoriesSnapshot }>(path, {
      method,
      ...(body ? { body: JSON.stringify(body) } : {}),
    })).sessionCategories
  const category = (id: string) => `/api/session-categories/${encodeURIComponent(id)}`
  switch (change.type) {
    case 'create':
      return send('/api/session-categories', 'POST', {
        revision, id: change.id, name: change.name, sessions: sessionRefs(change.sessions ?? []),
      })
    case 'update': {
      const { type: _type, categoryId, ...fields } = change
      return send(category(categoryId), 'PATCH', { revision, ...fields })
    }
    case 'delete':
      return send(`${category(change.categoryId)}?revision=${revision}`, 'DELETE')
    case 'move':
      return send('/api/session-categories/move', 'POST', {
        revision,
        categoryId: change.categoryId,
        ...(change.index === undefined ? {} : { index: change.index }),
        sessions: sessionRefs(change.sessions),
      })
  }
}

/** Chooses what a collapsed category keeps in sight, for every browser, against the revision this one holds. */
export async function saveCollapsedCategoryShows(
  revision: number,
  collapsedShows: CollapsedCategoryShows,
): Promise<SessionCategoriesSnapshot> {
  const response = await request<{ sessionCategories: SessionCategoriesSnapshot }>('/api/session-categories', {
    method: 'PATCH',
    body: JSON.stringify({ revision, collapsedShows }),
  })
  return response.sessionCategories
}

/**
 * Why a WebSocket failed, which it never says itself: `answered` when the hub
 * itself replied, `undefined` when nothing is known (an expired sign-in goes
 * through `hubFetch` to its own notice).
 */
export async function probeHubConnection(): Promise<ConnectionCause | 'answered' | undefined> {
  try {
    return await withinHubSnapshotTimeout(async (signal) => {
      const response = await hubFetch('/api/version', { cache: 'no-store', signal })
      // A gateway's 5xx can carry JSON too; only the hub marks its own.
      if (response.status < 500 || response.headers.has(HUB_ERROR_RESPONSE_HEADER)) return 'answered'
      return causeFromGatewayStatus(response.status)
    })
  } catch (caught) {
    return caught instanceof HubSignInExpiredError ? undefined : causeFromNoAnswer(isHubReadTimeout(caught))
  }
}

/** Logs in the hub why this page lost it. */
export function postConnectionDrop(drop: { cause: ConnectionDropCause; seconds: number; samePage: boolean }): Promise<void> {
  return requestVoid(CONNECTION_DROP_PATH, { method: 'POST', body: JSON.stringify(drop) })
}

export async function listComputers(): Promise<ComputerSummary[]> {
  const response = await hubSnapshotRequest<{ computers: ComputerSummary[] }>(
    '/api/computers',
  )
  return response.computers
}

export async function addComputer(
  input: AddComputerInput,
): Promise<ComputerSummary> {
  const response = await request<{ computer: ComputerSummary }>('/api/computers', {
    method: 'POST',
    body: JSON.stringify(input),
  })
  return response.computer
}

export async function reconnectComputer(computerId: string): Promise<ComputerSummary> {
  const response = await request<{ computer: ComputerSummary }>(
    `/api/computers/${encodeURIComponent(computerId)}/reconnect`,
    { method: 'POST', body: JSON.stringify({}) },
  )
  return response.computer
}

export async function replaceComputer(
  computerId: string,
  input: Omit<ReplaceComputerInput, 'confirm'>,
): Promise<ComputerSummary> {
  const response = await request<{ computer: ComputerSummary }>(
    `/api/computers/${encodeURIComponent(computerId)}/replace`,
    {
      method: 'POST',
      body: JSON.stringify({ ...input, confirm: true }),
    },
  )
  return response.computer
}

export async function removeComputer(computerId: string, generation?: string): Promise<void> {
  await requestVoid(`/api/computers/${encodeURIComponent(computerId)}`, {
    method: 'DELETE',
    headers: pairingGenerationHeader(generation),
  })
}

export interface SessionListing {
  sessions: ManagedSession[]
  /**
   * Which computers answered for their own sessions.
   *
   * A hub answers for a paired computer out of its cache when the node does
   * not reply, so a session missing from the list is only known to be missing
   * for a computer named here.
   */
  answeredComputerIds: string[]
  /** Durable pairing generations captured with this listing, when the hub supports them. */
  pairingGenerations?: Record<string, string>
}

export async function listSessions(): Promise<ManagedSession[]> {
  return (await listSessionListing()).sessions
}

export async function listSessionListing(): Promise<SessionListing> {
  const response = await hubSnapshotRequest<{
    sessions: ManagedSession[]
    answeredComputerIds?: string[]
    pairingGenerations?: Record<string, string>
  }>('/api/sessions')
  return {
    sessions: response.sessions,
    // An older hub says nothing about authority, and it answers for a node it
    // could not reach out of its own cache -- so the computers named in the
    // list are not the computers that were asked. Inferring authority from
    // them let a cached row settle a replacement that nothing had looked for.
    // Silence is read as silence: absence settles nothing and evicts nothing,
    // and a replacement is still settled by its own arrival or by an explicit
    // removal.
    answeredComputerIds: response.answeredComputerIds ?? [],
    ...(response.pairingGenerations !== undefined ? { pairingGenerations: response.pairingGenerations } : {}),
  }
}

export async function listHistory(): Promise<ManagedSession[]> {
  const response = await request<{ sessions: ManagedSession[] }>('/api/history')
  return response.sessions
}

/** Sessions closed on every reachable computer that can still be reopened. */
export async function listClosedSessions(): Promise<ManagedSession[]> {
  const response = await request<{ sessions: ManagedSession[] }>('/api/closed-sessions')
  return response.sessions
}

export async function listKnowledgeRoots(): Promise<KnowledgeRoot[]> {
  const response = await request<{ roots: KnowledgeRoot[] }>(
    '/api/knowledge/roots',
  )
  return response.roots
}

export async function addKnowledgeRoot(
  input: AddKnowledgeRootInput,
): Promise<KnowledgeRoot> {
  const response = await request<{ root: KnowledgeRoot }>(
    '/api/knowledge/roots',
    { method: 'POST', body: JSON.stringify(input) },
  )
  return response.root
}

export async function deleteKnowledgeRoot(rootId: string): Promise<void> {
  await requestVoid(`/api/knowledge/roots/${encodeURIComponent(rootId)}`, {
    method: 'DELETE',
  })
}

export class SessionKnowledgeRequestError extends Error {
  readonly status: number
  readonly binding?: SessionKnowledgeBinding

  constructor(
    message: string,
    status: number,
    binding?: SessionKnowledgeBinding,
  ) {
    super(message)
    this.name = 'SessionKnowledgeRequestError'
    this.status = status
    this.binding = binding
  }
}

async function requestSessionKnowledgeRoot(
  computerId: string,
  sessionId: string,
  input?: SessionKnowledgeRootMutationInput,
): Promise<SessionKnowledgeBinding> {
  const read = input === undefined
  // A read is recorded as the other GETs are, so a notice naming why can stand for it.
  const response = await hubFetch(`${sessionPath(computerId, sessionId)}/knowledge-root`, {
    cache: 'no-store',
    ...(read
      ? {}
      : {
          method: 'PUT',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(input),
        }),
  }).catch((caught: unknown) => {
    if (read) rememberNoAnswerRead(caught)
    throw caught
  })
  if (!response.ok) {
    const payload = await response.clone().json().catch(() => null) as {
      binding?: SessionKnowledgeBinding
    } | null
    const failure = await responseError(response, undefined, read)
    if (read) rememberNoAnswerRead(failure)
    throw new SessionKnowledgeRequestError(failure.message, response.status, payload?.binding)
  }
  const payload = await response.json() as { binding: SessionKnowledgeBinding }
  return payload.binding
}

export async function getSessionKnowledgeRoot(
  computerId: string,
  sessionId: string,
): Promise<SessionKnowledgeBinding> {
  return requestSessionKnowledgeRoot(computerId, sessionId)
}

export async function updateSessionKnowledgeRoot(
  computerId: string,
  sessionId: string,
  input: SessionKnowledgeRootMutationInput,
): Promise<SessionKnowledgeBinding> {
  return requestSessionKnowledgeRoot(computerId, sessionId, input)
}

export async function listKnowledgeEntries(
  rootId: string,
  path = '.',
  basePath = '.',
): Promise<WorkspaceListing> {
  return request<WorkspaceListing>(
    `/api/knowledge/roots/${encodeURIComponent(rootId)}/entries?path=${encodeURIComponent(path)}${
      basePath === '.' ? '' : `&basePath=${encodeURIComponent(basePath)}`
    }`,
  )
}

export async function readKnowledgeFile(
  rootId: string,
  path: string,
  basePath = '.',
): Promise<WorkspaceFile> {
  return request<WorkspaceFile>(
    `/api/knowledge/roots/${encodeURIComponent(rootId)}/file?path=${encodeURIComponent(path)}${
      basePath === '.' ? '' : `&basePath=${encodeURIComponent(basePath)}`
    }`,
  )
}

export async function listDirectories(
  computerId: string,
  path = '~',
  scope: 'home' | 'all' = 'home',
): Promise<DirectoryListing> {
  return request<DirectoryListing>(
    `/api/computers/${encodeURIComponent(computerId)}/directories?path=${encodeURIComponent(path)}&scope=${encodeURIComponent(scope)}`,
  )
}

export async function validateSessionDirectory(
  computerId: string,
  path: string,
): Promise<string> {
  const response = await request<{ path: string }>(
    `/api/computers/${encodeURIComponent(computerId)}/directories/validate`,
    {
      method: 'POST',
      body: JSON.stringify({ path }),
    },
  )
  return response.path
}

export async function listWorkspace(
  computerId: string,
  sessionId: string,
  path = '.',
): Promise<WorkspaceListing> {
  return request<WorkspaceListing>(
    `${sessionPath(computerId, sessionId)}/workspace?path=${encodeURIComponent(path)}`,
  )
}

export async function readWorkspaceFile(
  computerId: string,
  sessionId: string,
  path: string,
): Promise<WorkspaceFile> {
  return request<WorkspaceFile>(
    `${sessionPath(computerId, sessionId)}/workspace/file?path=${encodeURIComponent(path)}`,
  )
}

export async function searchWorkspace(
  computerId: string,
  sessionId: string,
  query: string,
  path = '.',
): Promise<WorkspaceSearchResponse> {
  return request<WorkspaceSearchResponse>(
    `${sessionPath(computerId, sessionId)}/workspace/search?query=${encodeURIComponent(query)}&path=${encodeURIComponent(path)}`,
  )
}

/** `computerId:sessionId` of each session read now on its way, and how many. */
const sessionReads = new Map<string, number>()

/** Whether a read of this session is on its way. */
export function sessionReadInFlight(computerId: string, sessionId: string): boolean {
  return sessionReads.has(`${computerId}:${sessionId}`)
}

/**
 * A session with the latest window of its transcript. A hub from before
 * windows answers with the whole transcript, which reads the same way.
 */
export async function getSession(
  computerId: string,
  sessionId: string,
  signal?: AbortSignal,
  options: { passive?: boolean } = {},
): Promise<ManagedSession> {
  const query = new URLSearchParams()
  if (options.passive) query.set('passive', '1')
  query.set('window', String(TRANSCRIPT_WINDOW))
  const key = `${computerId}:${sessionId}`
  sessionReads.set(key, (sessionReads.get(key) ?? 0) + 1)
  try {
    const response = await request<{ session: ManagedSession }>(
      `${sessionPath(computerId, sessionId)}?${query}`,
      { signal, cache: 'no-store' },
    )
    return response.session
  } finally {
    const left = (sessionReads.get(key) ?? 1) - 1
    if (left > 0) sessionReads.set(key, left)
    else sessionReads.delete(key)
  }
}

/**
 * The messages before the first one the browser holds. A 409 means that
 * message has moved -- the transcript was rebuilt -- and a fresh window is
 * read instead of splicing this page onto it.
 */
export async function readSessionMessages(
  computerId: string,
  sessionId: string,
  page: TranscriptPageQuery,
  signal?: AbortSignal,
): Promise<TranscriptPage> {
  const query = new URLSearchParams({
    before: String(page.before), beforeId: page.beforeId, limit: String(page.limit),
  })
  return request<TranscriptPage>(
    `${sessionPath(computerId, sessionId)}/messages?${query}`,
    { signal, cache: 'no-store' },
  )
}

export async function listCommands(
  computerId: string,
  sessionId: string,
): Promise<SlashCommand[]> {
  const response = await request<{ commands: SlashCommand[] }>(
    `${sessionPath(computerId, sessionId)}/commands`,
  )
  return response.commands
}

function pairingGenerationHeader(generation?: string): HeadersInit | undefined {
  return generation === undefined ? undefined : { 'x-agentic-remote-pairing-generation': generation }
}

export async function createSession(
  computerId: string,
  input: CreateSessionInput,
  expectedLifecycleGeneration?: string,
): Promise<ManagedSession> {
  const response = await request<{ session: ManagedSession }>(
    sessionPath(computerId),
    {
      method: 'POST',
      body: JSON.stringify(input),
      headers: pairingGenerationHeader(expectedLifecycleGeneration),
    },
  )
  return response.session
}

export async function getProviderRuntimeOptions(
  computerId: string,
  provider: 'copilot' | 'claude',
): Promise<ProviderRuntimeOptions> {
  return request<ProviderRuntimeOptions>(
    `/api/computers/${encodeURIComponent(computerId)}/providers/${encodeURIComponent(provider)}/runtime`,
    { cache: 'no-store' },
  )
}

export async function forkSession(
  computerId: string, parentId: string, input: ForkSessionInput, expectedLifecycleGeneration?: string,
): Promise<ManagedSession> {
  const response = await request<{ session: ManagedSession }>(
    `${sessionPath(computerId, parentId)}/fork`,
    { method: 'POST', body: JSON.stringify(input), headers: pairingGenerationHeader(expectedLifecycleGeneration) },
    FORK_REFUSAL_STATUSES,
  )
  return response.session
}

export async function activateSession(
  computerId: string,
  sessionId: string,
): Promise<ManagedSession> {
  const response = await request<{ session: ManagedSession }>(
    `${sessionPath(computerId, sessionId)}/open`,
    {
      method: 'POST',
      body: '{}',
    },
  )
  return response.session
}

export async function renameSession(
  computerId: string,
  sessionId: string,
  input: RenameSessionInput,
): Promise<ManagedSession> {
  const response = await request<{ session: ManagedSession }>(
    sessionPath(computerId, sessionId),
    {
      method: 'PATCH',
      body: JSON.stringify(input),
    },
  )
  return response.session
}

export async function removeQueuedPrompt(
  computerId: string,
  sessionId: string,
  promptId: string,
  acknowledgesDispatch?: string,
): Promise<ManagedRemovedQueuedPrompt> {
  return request<ManagedRemovedQueuedPrompt>(
    `${sessionPath(computerId, sessionId)}/queue/${encodeURIComponent(promptId)}`,
    {
      method: 'DELETE',
      ...(acknowledgesDispatch ? { body: JSON.stringify({ acknowledgesDispatch }) } : {}),
    },
  )
}

export async function dispatchQueuedPrompt(
  computerId: string,
  sessionId: string,
  promptId: string,
  content: string,
): Promise<ManagedQueuedPromptDispatchResult> {
  let response: Response
  try {
    response = await hubFetch(
      `${sessionPath(computerId, sessionId)}/queue/${encodeURIComponent(promptId)}/dispatch`,
      {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          [TRANSCRIPT_WINDOW_HEADER]: String(TRANSCRIPT_WINDOW),
        },
        body: JSON.stringify({ content }),
        signal: AbortSignal.timeout(35_000),
      },
    )
  } catch (caught) {
    // The gateway refused it before anything reached the hub.
    if (caught instanceof HubSignInExpiredError) throw caught
    throw Object.assign(new Error(
      'Dispatch could not be confirmed. Your rewrite is still here; check the queue and provider before trying again.',
    ), { uncertainDelivery: true })
  }
  if (!response.ok) {
    // A dispatch that might have gone is answered in the body, as an uncertain
    // outcome. A 409 is the queue refusing before anything was handed over, so
    // it is definite -- left to the conservative default it stranded a rewrite
    // that was plainly rejected behind a warning offering only to discard it.
    throw await responseError(response, definiteDispatchRefusals)
  }
  const result: unknown = await response.json().catch(() => null)
  if (!isQueuedDispatchResult(result, computerId, sessionId, promptId)) {
    throw Object.assign(new Error('The server returned no valid dispatch confirmation. Do not resend without checking the session.'), {
      uncertainDelivery: true,
    })
  }
  return result
}

const definiteDispatchRefusals: ReadonlySet<number> = new Set([409])

function isQueuedDispatchResult(
  result: unknown,
  computerId: string,
  sessionId: string,
  promptId: string,
): result is ManagedQueuedPromptDispatchResult {
  if (
    !result || typeof result !== 'object' ||
    !('promptId' in result) || result.promptId !== promptId ||
    !('outcome' in result) || typeof result.outcome !== 'string' ||
    !['sent', 'refused', 'uncertain'].includes(result.outcome) ||
    ('message' in result && typeof result.message !== 'string') ||
    (result.outcome === 'refused' && (!('restored' in result) || typeof result.restored !== 'boolean')) ||
    (result.outcome === 'uncertain' && (!('delivery' in result) ||
      (result.delivery !== 'accepted' && result.delivery !== 'unknown')))
  ) return false
  const attemptId = 'attemptId' in result ? result.attemptId : undefined
  if (attemptId === undefined) {
    if (result.outcome !== 'uncertain' || !('delivery' in result) || result.delivery !== 'unknown') {
      return false
    }
  } else if (typeof attemptId !== 'string' || !attemptId) {
    return false
  }
  if (!('session' in result) || result.session === undefined) return result.outcome !== 'sent'
  const session = result.session
  return Boolean(
    session && typeof session === 'object' &&
    'id' in session && session.id === sessionId &&
    'computerId' in session && session.computerId === computerId &&
    'computerName' in session && typeof session.computerName === 'string' &&
    'title' in session && typeof session.title === 'string' &&
    'cwd' in session && typeof session.cwd === 'string' &&
    'updatedAt' in session && typeof session.updatedAt === 'string' &&
    'isOpen' in session && typeof session.isOpen === 'boolean' &&
    'status' in session && typeof session.status === 'string' &&
    ['idle', 'running', 'waiting', 'error'].includes(session.status) &&
    'messages' in session && Array.isArray(session.messages),
  )
}

export async function updateQueuedPrompt(
  computerId: string,
  sessionId: string,
  promptId: string,
  content: string,
): Promise<ManagedRemovedQueuedPrompt> {
  return request<ManagedRemovedQueuedPrompt>(
    `${sessionPath(computerId, sessionId)}/queue/${encodeURIComponent(promptId)}`,
    { method: 'PATCH', body: JSON.stringify({ content }) },
  )
}

/** `release` lets go of the queue the Stop at that time holds (#1170). */
export async function reorderQueuedPrompts(
  computerId: string,
  sessionId: string,
  order: string[],
  release?: string,
): Promise<ManagedSession> {
  const response = await request<{ session: ManagedSession }>(
    `${sessionPath(computerId, sessionId)}/queue`,
    { method: 'PUT', body: JSON.stringify({ order, release }) },
  )
  return response.session
}

export async function skipFailedPrompt(
  computerId: string,
  sessionId: string,
  failedAt: string,
): Promise<ManagedSession> {
  const response = await request<{ session: ManagedSession }>(
    `${sessionPath(computerId, sessionId)}/failed-prompt/skip`,
    { method: 'POST', body: JSON.stringify({ failedAt }) },
  )
  return response.session
}

export async function getRuntimeOptions(
  computerId: string,
  sessionId: string,
): Promise<RuntimeOptions> {
  return request<RuntimeOptions>(
    `${sessionPath(computerId, sessionId)}/runtime`,
    { cache: 'no-store' },
  )
}

export async function configureRuntime(
  computerId: string,
  sessionId: string,
  input: ConfigureRuntimeInput,
): Promise<ManagedSession> {
  const response = await request<{ session: ManagedSession }>(
    `${sessionPath(computerId, sessionId)}/runtime`,
    {
      method: 'PATCH',
      body: JSON.stringify(input),
    },
  )
  return response.session
}

export async function clearConversation(
  computerId: string,
  sessionId: string,
): Promise<ManagedSession> {
  const response = await request<{ session: ManagedSession }>(
    `${sessionPath(computerId, sessionId)}/clear`,
    {
      method: 'POST',
      body: '{}',
    },
  )
  return response.session
}

export async function recoverConversation(
  computerId: string,
  sessionId: string,
  reason: SessionRecoveryReason,
): Promise<ManagedSession> {
  const response = await request<{ session: ManagedSession }>(
    `${sessionPath(computerId, sessionId)}/recover`,
    {
      method: 'POST',
      body: JSON.stringify({ reason }),
    },
  )
  return response.session
}

export async function restartSession(
  computerId: string,
  sessionId: string,
): Promise<ManagedSession> {
  const response = await request<{ session: ManagedSession }>(
    `${sessionPath(computerId, sessionId)}/restart`,
    {
      method: 'POST',
      body: '{}',
    },
  )
  return response.session
}

export async function moveSessionToTmux(
  computerId: string,
  sessionId: string,
): Promise<ManagedSession> {
  const response = await request<{ session: ManagedSession }>(
    `${sessionPath(computerId, sessionId)}/tmux`,
    {
      method: 'POST',
      body: '{}',
    },
  )
  return response.session
}

export async function sendMessage(
  computerId: string,
  sessionId: string,
  input: SendMessageInput,
  expectedLifecycleGeneration?: string,
): Promise<ManagedSession> {
  const response = await request<{ session: ManagedSession }>(
    `${sessionPath(computerId, sessionId)}/messages`,
    {
      method: 'POST',
      body: JSON.stringify(input),
      headers: pairingGenerationHeader(expectedLifecycleGeneration),
    },
  )
  return response.session
}

function fileUploadBody(field: 'audio' | 'file', file: File): FormData {
  const error = devTunnelsUploadError(file)
  if (error) throw new Error(error)
  const body = new FormData()
  body.append(field, file, file.name)
  return body
}

export async function getTranscriptionOwner(): Promise<AudioOwnerPin | undefined> {
  try {
    const result = await request<{ owner: AudioOwnerPin }>('/api/transcriptions/owner', { cache: 'no-store' })
    if (!result.owner?.computerId || !result.owner.lifecycleGeneration) {
      throw new Error('The hub did not confirm the transcription computer.')
    }
    return result.owner
  } catch (error) {
    if (error instanceof SubmissionError && error.statusCode === 404) return undefined
    throw error
  }
}

export async function transcribeAudio(file: File, owner?: AudioOwnerPin): Promise<AudioTranscription> {
  try {
    return await request<AudioTranscription>(owner ? PINNED_TRANSCRIPTION_PATH : '/api/transcriptions', {
      method: 'POST',
      body: fileUploadBody('audio', file),
      headers: owner ? { [TRANSCRIPTION_OWNER_HEADER]: encodeURIComponent(JSON.stringify(owner)) } : undefined,
    })
  } catch (error) {
    if (owner && error instanceof SubmissionError && error.statusCode === 404) {
      throw new SubmissionError(TRANSCRIPTION_PIN_PROTOCOL_UNAVAILABLE, 404)
    }
    throw error
  }
}

export interface OracleVoiceTicket {
  ticket: string
  expiresAt: string
}

export function getOracleVoiceCapabilities(): Promise<VoiceCapabilities> {
  return request<VoiceCapabilities>('/api/oracle-voice/capabilities', {
    cache: 'no-store',
  })
}

export function createOracleVoiceTicket(): Promise<OracleVoiceTicket> {
  return request<OracleVoiceTicket>('/api/oracle-voice/tickets', {
    method: 'POST',
    cache: 'no-store',
  })
}

export async function uploadSessionFile(
  computerId: string,
  sessionId: string,
  file: File,
): Promise<SessionFileUpload> {
  const response = await request<{ file: SessionFileUpload }>(
    `${sessionPath(computerId, sessionId)}/files`,
    {
      method: 'POST',
      body: fileUploadBody('file', file),
    },
  )
  return response.file
}

/** Has the hub write a file about another session, and store it with this one. */
export async function createSessionReference(
  computerId: string,
  sessionId: string,
  target: SessionReferenceTarget,
): Promise<SessionFileUpload> {
  const response = await request<{ file: SessionFileUpload }>(
    `${sessionPath(computerId, sessionId)}/references`,
    { method: 'POST', body: JSON.stringify(target) },
  )
  return response.file
}

export async function executeCommand(
  computerId: string,
  sessionId: string,
  input: ExecuteCommandInput,
  expectedLifecycleGeneration?: string,
): Promise<ManagedSession> {
  const response = await request<{ session: ManagedSession }>(
    `${sessionPath(computerId, sessionId)}/commands`,
    {
      method: 'POST',
      body: JSON.stringify(input),
      headers: pairingGenerationHeader(expectedLifecycleGeneration),
    },
  )
  return response.session
}

export async function cancelSession(
  computerId: string,
  sessionId: string,
  options?: { hold?: boolean },
): Promise<void> {
  await request<{ ok: true }>(`${sessionPath(computerId, sessionId)}/cancel`, {
    method: 'POST',
    body: JSON.stringify({ hold: options?.hold }),
  })
}

/** Answers a question from the session's conversation without prompting it. */
export async function askSession(
  computerId: string,
  sessionId: string,
  question: string,
  earlier: readonly SideQuestionExchange[] = [],
): Promise<SideQuestionAnswer> {
  return request<SideQuestionAnswer>(
    `${sessionPath(computerId, sessionId)}/ask`,
    {
      method: 'POST',
      body: JSON.stringify({
        question,
        ...(earlier.length ? { earlier: [...earlier] } : {}),
      } satisfies SideQuestionInput),
    },
  )
}

/**
 * A session's tasks as summaries; `readBackgroundTask` reads one whole. A hub
 * from before summaries answers whole, without `summary`.
 */
export async function listBackgroundTasks(
  computerId: string,
  sessionId: string,
): Promise<BackgroundTaskSnapshot> {
  return hubSnapshotRequest<BackgroundTaskSnapshot>(
    `${sessionPath(computerId, sessionId)}/tasks?summary=1`,
  )
}

/** One task whole, as a reader opens it. Its output is not kept in caches. */
export async function readBackgroundTask(
  computerId: string,
  sessionId: string,
  taskId: string,
): Promise<BackgroundTask> {
  return request<BackgroundTask>(
    `${sessionPath(computerId, sessionId)}/tasks/${encodeURIComponent(taskId)}`,
    { cache: 'no-store' },
  )
}

const activityKinds = new Set(['tool', 'skill', 'agent'])
const activityDetailStatuses = new Set(['running', 'completed', 'failed'])
const activityArgumentFormats = new Set(['command', 'json', 'text'])

function isActivityText(value: unknown): value is ActivityDetailText {
  return isRecord(value) &&
    typeof value.text === 'string' &&
    typeof value.truncated === 'boolean' &&
    value.originalBytes !== undefined &&
    optionalCount(value.originalBytes)
}

function isActivityDetail(value: unknown): value is ActivityDetail {
  if (!isRecord(value)) return false
  const { arguments: args, result, error } = value
  return typeof value.toolCallId === 'string' &&
    typeof value.toolName === 'string' &&
    activityKinds.has(value.kind as string) &&
    activityDetailStatuses.has(value.status as string) &&
    [value.mcpServerName, value.mcpToolName, value.startedAt, value.completedAt].every(optionalText) &&
    optionalCount(value.durationMs) &&
    (args === undefined || (isActivityText(args) && activityArgumentFormats.has(Reflect.get(args, 'format')))) &&
    (result === undefined || isActivityText(result)) &&
    (error === undefined || isActivityText(error))
}

/**
 * A tool call's complete detail, read on request from its owning computer's
 * session log. Every text in it is shown as plain text.
 */
export async function getActivityDetail(
  computerId: string,
  sessionId: string,
  toolCallId: string,
): Promise<ActivityDetail> {
  const detail = await request<unknown>(
    `${sessionPath(computerId, sessionId)}/activities/${encodeURIComponent(toolCallId)}`,
    { cache: 'no-store' },
  )
  if (!isActivityDetail(detail)) {
    throw new Error('The computer returned tool call details this app cannot show.')
  }
  return detail
}

export async function cancelBackgroundTask(
  computerId: string,
  sessionId: string,
  taskId: string,
): Promise<BackgroundTaskSnapshot> {
  return request<BackgroundTaskSnapshot>(
    `${sessionPath(computerId, sessionId)}/tasks/${encodeURIComponent(taskId)}/cancel?summary=1`,
    {
      method: 'POST',
      body: '{}',
    },
  )
}

export async function deleteSession(
  computerId: string,
  sessionId: string,
): Promise<void> {
  await requestVoid(sessionPath(computerId, sessionId), { method: 'DELETE' })
}

/** Stops a session but keeps it to reopen; `deleteSession` deletes for good. */
export async function closeSession(
  computerId: string,
  sessionId: string,
): Promise<ManagedSession> {
  const response = await request<{ session: ManagedSession }>(
    `${sessionPath(computerId, sessionId)}/close`,
    { method: 'POST', body: '{}' },
  )
  return response.session
}

export async function replyPermission(
  computerId: string,
  sessionId: string,
  requestId: string,
  input: PermissionReplyInput,
): Promise<ManagedSession> {
  const response = await request<{ session: ManagedSession }>(
    `${sessionPath(computerId, sessionId)}/permissions/${encodeURIComponent(requestId)}`,
    {
      method: 'POST',
      body: JSON.stringify(input),
    },
  )
  return response.session
}

export async function replyUserInput(
  computerId: string,
  sessionId: string,
  requestId: string,
  input: UserInputReplyInput,
): Promise<ManagedSession> {
  const response = await request<{ session: ManagedSession }>(
    `${sessionPath(computerId, sessionId)}/user-input/${encodeURIComponent(requestId)}`,
    {
      method: 'POST',
      body: JSON.stringify(input),
    },
  )
  return response.session
}

export async function getPushPublicKey(): Promise<string> {
  const response = await request<{ publicKey: string }>(
    '/api/push/public-key',
  )
  return response.publicKey
}

export async function savePushSubscription(
  subscription: PushSubscriptionJSON,
): Promise<void> {
  await request<{ ok: true }>('/api/push/subscriptions', {
    method: 'POST',
    body: JSON.stringify(subscription),
  })
}

export async function getPushDevices(): Promise<PushDeviceSummary[]> {
  const response = await request<{ devices: PushDeviceSummary[] }>(
    '/api/push/devices',
    { cache: 'no-store' },
  )
  return response.devices
}

export async function enrollPushDevice(
  subscription: PushSubscriptionJSON,
  label = 'This device',
): Promise<PushDeviceEnrollmentResult> {
  return request<PushDeviceEnrollmentResult>('/api/push/devices', {
    method: 'POST',
    body: JSON.stringify({ subscription, label }),
  })
}

export async function claimPushDevice(
  subscription: PushSubscriptionJSON,
  label = 'This device',
): Promise<PushDeviceEnrollment | null | undefined> {
  const response = await request<{ enrollment?: PushDeviceEnrollment | null }>(
    '/api/push/devices/claim',
    {
      method: 'POST',
      body: JSON.stringify({ subscription, label }),
    },
  )
  return response.enrollment
}

export async function refreshPushDevice(
  managementId: string,
  grant: string,
  subscription: PushSubscriptionJSON,
): Promise<void> {
  await requestVoid(
    `/api/push/devices/${encodeURIComponent(managementId)}/refresh`,
    {
      method: 'POST',
      body: JSON.stringify({ grant, subscription }),
    },
  )
}

export async function updatePushDevice(
  managementId: string,
  updates: { label?: string; generic?: boolean },
): Promise<void> {
  await requestVoid(`/api/push/devices/${encodeURIComponent(managementId)}`, {
    method: 'PATCH',
    body: JSON.stringify(updates),
  })
}

export async function revokePushDevice(managementId: string): Promise<void> {
  await requestVoid(`/api/push/devices/${encodeURIComponent(managementId)}`, {
    method: 'DELETE',
  })
}

export async function deletePushSubscription(endpoint: string): Promise<void> {
  await requestVoid('/api/push/subscriptions', {
    method: 'DELETE',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ endpoint }),
  })
}

export async function getPushSettings(signal?: AbortSignal): Promise<PushSettings> {
  return request<PushSettings>('/api/push/settings', signal ? { signal } : undefined)
}

export async function setSessionNotificationsMuted(
  computerId: string,
  sessionId: string,
  muted: boolean,
): Promise<PushSettings> {
  return request<PushSettings>('/api/push/session-mute', {
    method: 'PUT',
    body: JSON.stringify({ computerId, sessionId, muted }),
  })
}

export async function sendTestPushNotification(): Promise<{ sent: number }> {
  return request<{ sent: number }>('/api/push/test', {
    method: 'POST',
    body: JSON.stringify({ confirm: true }),
  })
}

export function getManager(signal?: AbortSignal): Promise<ManagerSnapshot> {
  return request<ManagerSnapshot>('/api/manager', signal ? { signal } : undefined)
}

export async function uploadManagerFile(file: File): Promise<ManagerAttachment> {
  const response = await request<{ file: ManagerAttachment }>('/api/manager/files', {
    method: 'POST',
    body: fileUploadBody('file', file),
  })
  return response.file
}

export async function removeManagerFile(id: string): Promise<void> {
  const controller = new AbortController()
  let timedOut = false
  const timeout = globalThis.setTimeout(() => {
    timedOut = true
    controller.abort()
  }, 15_000)
  try {
    await requestVoid(`/api/manager/files/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      signal: controller.signal,
    })
  } catch (error) {
    if (error instanceof HubSignInExpiredError) throw error
    if (timedOut) throw new Error('Removing the upload timed out. Try Remove again.')
    throw error
  } finally {
    globalThis.clearTimeout(timeout)
  }
}

export async function sendManagerMessage(
  content: string,
  defaults?: ManagerClientDefaults,
  options: { answerOnly?: boolean; attachmentIds?: string[] } = {},
): Promise<ManagerMessage> {
  const response = await request<{ message: ManagerMessage }>('/api/manager/messages', {
    method: 'POST',
    body: JSON.stringify({
      content,
      ...(defaults ? { defaults } : {}),
      ...(options.answerOnly ? { answerOnly: true } : {}),
      ...(options.attachmentIds?.length ? { attachmentIds: options.attachmentIds } : {}),
    } satisfies SendManagerMessageInput),
  })
  return response.message
}

export async function removeQueuedManagerMessage(messageId: string): Promise<ManagerMessage> {
  const response = await request<{ message: ManagerMessage }>(
    `/api/manager/messages/${encodeURIComponent(messageId)}/remove`,
    { method: 'POST' },
  )
  return response.message
}

/** Rewrites a waiting Oracle message in place, keeping its place in the queue. */
export async function editQueuedManagerMessage(messageId: string, content: string): Promise<ManagerMessage> {
  const response = await request<{ message: ManagerMessage }>(
    `/api/manager/messages/${encodeURIComponent(messageId)}`,
    { method: 'PUT', body: JSON.stringify({ content }) },
  )
  return response.message
}

export async function updateManagerSettings(
  input: UpdateManagerSettingsInput,
): Promise<ManagerSettingsSnapshot> {
  const response = await request<{ settings: ManagerSettingsSnapshot }>('/api/manager/settings', {
    method: 'PUT',
    body: JSON.stringify(input),
  })
  return response.settings
}

export async function retryManagerMessage(messageId: string): Promise<ManagerMessage> {
  const response = await request<{ message: ManagerMessage }>(
    `/api/manager/messages/${encodeURIComponent(messageId)}/retry`,
    { method: 'POST' },
  )
  return response.message
}

export async function resolveManagerConfirmation(
  messageId: string,
  accept: boolean,
): Promise<ManagerMessage> {
  const response = await request<{ message: ManagerMessage }>(
    `/api/manager/messages/${encodeURIComponent(messageId)}/confirmation`,
    { method: 'POST', body: JSON.stringify({ accept } satisfies ResolveManagerConfirmationInput) },
  )
  return response.message
}

export async function listScheduleProposals(): Promise<import('../shared/schedule-proposals').ScheduleProposal[]> {
  const response = await request<{ proposals: import('../shared/schedule-proposals').ScheduleProposal[] }>(
    '/api/schedules/proposals', { cache: 'no-store' },
  )
  return response.proposals
}

export async function getSchedule(id: string): Promise<import('../shared/schedules').Schedule> {
  const response = await request<{ schedule: import('../shared/schedules').Schedule }>(
    `/api/schedules/${encodeURIComponent(id)}`, { cache: 'no-store' },
  )
  return response.schedule
}

export async function resolveScheduleProposal(id: string, approve: boolean): Promise<import('../shared/schedule-proposals').ScheduleProposal> {
  const response = await request<{ proposal: import('../shared/schedule-proposals').ScheduleProposal }>(
    `/api/schedules/proposals/${encodeURIComponent(id)}/${approve ? 'approve' : 'reject'}`,
    { method: 'POST', body: '{}' },
  )
  return response.proposal
}

export function cancelManager(): Promise<void> {
  return requestVoid('/api/manager/cancel', { method: 'POST' })
}

export function resetManager(): Promise<ManagerSnapshot> {
  return request<ManagerSnapshot>('/api/manager/reset', { method: 'POST' })
}
