import type { DreamerPlanItem, DreamerSnapshot } from '../shared/dreamer'
import { HUB_ERROR_RESPONSE_HEADER, isTransientHubReadStatus } from '../shared/hub-read-failure'
import { hubReadUnavailable } from './hub-reachability'
import { hubFetch } from './hub-sign-in'

export class DreamerApiError extends Error {
  readonly status: number
  readonly notOffered: boolean
  constructor(message: string, status: number, notOffered = false) {
    super(message)
    this.status = status
    this.notOffered = notOffered
    this.name = 'DreamerApiError'
  }
}

export interface DreamerSettingsEdit {
  revision: number
  enabled: boolean
  timeZone: string
}

export interface DreamerPlanEdit {
  revision: number
  planId: string
  order?: string[]
  item?: { id: string; status: DreamerPlanItem['status'] }
  completion?: {
    itemId: string
    computerId: string
    sessionId: string
    sessionRevision: number
    messageId: string
    resultDigest: string
  }
  investigate?: {
    itemId: string
    requestId: string
  }
  taskCompletion?: {
    taskId: string
    taskRevision: number
    attemptId: string
    computerId: string
    sessionId: string
    sessionRevision: number
    messageId: string
    resultDigest: string
  }
}

export interface DreamerTaskDispatch {
  revision: number
  requestId: string
}

export interface DreamerTaskCompletion {
  revision: number
  attemptId: string
  computerId: string
  sessionId: string
  sessionRevision: number
  messageId: string
  resultDigest: string
}

export interface DreamerTaskDisposition {
  revision: number
  status: 'completed' | 'dismissed'
}

async function request(
  path: string,
  input?:
    | DreamerSettingsEdit
    | DreamerPlanEdit
    | DreamerTaskDispatch
    | DreamerTaskCompletion
    | DreamerTaskDisposition,
  method: 'PUT' | 'POST' = 'PUT',
  signal?: AbortSignal,
): Promise<DreamerSnapshot> {
  const response = await hubFetch(`/api/manager/dreamer${path}`, {
    cache: 'no-store',
    ...(signal ? { signal } : {}),
    ...(input ? {
      method,
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(input),
    } : {}),
  })
  if (!response.ok) {
    const payload = (!input && response.status === 503
      ? await response.json().catch(() => undefined)
      : undefined) as { error?: unknown; message?: unknown } | undefined
    const message = payload?.message ?? payload?.error
    // The generic unavailable response is also used for runtime storage failures.
    const notOffered = message === 'Dreamer is unavailable because Oracle is not running on this hub.'
    const error = new DreamerApiError(
      response.status === 409
        ? 'Dreamer changed elsewhere. Refresh and review before saving again.'
        : response.status === 400
          ? 'Dreamer input was refused. Check the timezone and try again.'
          : 'Dreamer is unavailable. Try refreshing later.',
      response.status,
      notOffered,
    )
    if (!input && isTransientHubReadStatus(response.status) && !response.headers.has(HUB_ERROR_RESPONSE_HEADER)) {
      // Older hubs have no header; only their known Dreamer refusals count as an answer.
      if (typeof message !== 'string' || !/^Dreamer (?:is |storage is )/.test(message)) {
        throw hubReadUnavailable(error)
      }
    }
    throw error
  }
  const snapshot: DreamerSnapshot = await response.json()
  if (
    !snapshot || typeof snapshot.available !== 'boolean' ||
    !Number.isSafeInteger(snapshot.revision) || snapshot.revision < 0 ||
    typeof snapshot.settings?.enabled !== 'boolean' ||
    typeof snapshot.settings.timeZone !== 'string'
  ) {
    throw new DreamerApiError('This hub returned an unreadable Dreamer response.', 502)
  }
  return snapshot
}

export const getDreamer = (signal?: AbortSignal) => request('', undefined, undefined, signal)
export const saveDreamerSettings = (input: DreamerSettingsEdit) => request('/settings', input)
export const updateDreamerPlan = (input: DreamerPlanEdit) => request('/plan', input)
export const dispatchDreamerTask = (taskId: string, input: DreamerTaskDispatch) =>
  request(`/tasks/${encodeURIComponent(taskId)}/dispatch`, input, 'POST')
export const completeDreamerTask = (taskId: string, input: DreamerTaskCompletion) =>
  request(`/tasks/${encodeURIComponent(taskId)}/complete`, input, 'POST')
export const resolveDreamerTask = (taskId: string, input: DreamerTaskDisposition) =>
  request(`/tasks/${encodeURIComponent(taskId)}/disposition`, input, 'POST')
