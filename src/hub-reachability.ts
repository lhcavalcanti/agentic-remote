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

export function isTransientHubReadStatus(status: number): boolean {
  return status === 502 || status === 503 || status === 504
}

export function hubReadUnavailable<T extends Error>(error: T): T {
  return Object.assign(error, { hubReadUnavailable: true })
}

export function isHubReadUnavailable(error: unknown): boolean {
  return error instanceof Error && Reflect.get(error, 'hubReadUnavailable') === true
}
