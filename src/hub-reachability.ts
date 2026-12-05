/**
 * Whether a request never got an answer from the hub: the browser could not
 * reach it ("Failed to fetch" and its equivalents), or a snapshot timed out.
 * A gateway response is classified separately so it can start a refresh
 * recovery without a prior visibility return.
 */
export function isHubUnreachable(error: unknown): boolean {
  return error instanceof TypeError ||
    (error instanceof Error && Reflect.get(error, 'hubUnreachable') === true)
}

/** Marks an error raised because the hub gave no answer in time. */
export function hubUnreachable(error: Error): Error {
  return Object.assign(error, { hubUnreachable: true })
}

export function hubReadUnavailable<T extends Error>(error: T): T {
  return Object.assign(error, { hubReadUnavailable: true })
}

export function isHubReadUnavailable(error: unknown): boolean {
  return error instanceof Error && Reflect.get(error, 'hubReadUnavailable') === true
}

export function hubReadErrorMessage(error: unknown): string {
  if (isHubReadUnavailable(error)) return 'The hub may be restarting. Try again shortly.'
  return error instanceof Error ? error.message : String(error)
}

export const hubReadRecoveryRequested = 'agentic-remote:hub-read-recovery'

/** Returns whether the visible workspace accepted responsibility for this read. */
export function requestHubReadRecovery(error: unknown): boolean {
  return isHubReadUnavailable(error) && typeof window !== 'undefined' &&
    !window.dispatchEvent(new CustomEvent(hubReadRecoveryRequested, { detail: error, cancelable: true }))
}
