import type { DreamerSnapshot } from '../shared/dreamer'
import { HUB_ERROR_RESPONSE_HEADER, isTransientHubReadStatus } from '../shared/hub-read-failure'
import { hubReadUnavailable } from './hub-reachability'
import { hubFetch } from './hub-sign-in'

export class DreamerApiError extends Error {
  readonly status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
    this.name = 'DreamerApiError'
  }
}

export interface DreamerSettingsEdit {
  revision: number
  enabled: boolean
  timeZone: string
}

async function request(
  path: string,
  input?: DreamerSettingsEdit,
  signal?: AbortSignal,
): Promise<DreamerSnapshot> {
  const response = await hubFetch(`/api/manager/dreamer${path}`, {
    cache: 'no-store',
    ...(signal ? { signal } : {}),
    ...(input ? {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(input),
    } : {}),
  })
  if (!response.ok) {
    const payload = (!input && response.status === 503
      ? await response.json().catch(() => undefined)
      : undefined) as { error?: unknown; message?: unknown } | undefined
    const message = payload?.message ?? payload?.error
    const error = new DreamerApiError(
      response.status === 409
        ? 'Dreamer changed elsewhere. Refresh and review before saving again.'
        : response.status === 400
          ? 'Dreamer input was refused. Check the timezone and try again.'
          : 'Dreamer is unavailable. Try refreshing later.',
      response.status,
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

export const getDreamer = (signal?: AbortSignal) => request('', undefined, signal)
export const saveDreamerSettings = (input: DreamerSettingsEdit) => request('/settings', input)
