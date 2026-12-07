/**
 * Whether a request never got an answer from the hub: the browser could not
 * reach it ("Failed to fetch" and its equivalents), or a snapshot timed out.
 * Errors the hub or its gateway returned are not unreachability.
 */
export function isHubUnreachable(error: unknown): boolean {
  return error instanceof TypeError || isHubReadTimeout(error)
}

export function isHubReadTimeout(error: unknown): boolean {
  return error instanceof Error && Reflect.get(error, 'hubUnreachable') === true
}

/** Marks an error raised because the hub gave no answer in time. */
export function hubUnreachable(error: Error): Error {
  return Object.assign(error, { hubUnreachable: true })
}

export const HUB_SNAPSHOT_TIMEOUT_MS = 15_000

export async function withinHubSnapshotTimeout<T>(
  read: (signal: AbortSignal) => Promise<T>,
): Promise<T> {
  const controller = new AbortController()
  let timer: ReturnType<typeof setTimeout> | undefined
  const deadline = new Promise<never>((_resolve, reject) => {
    timer = globalThis.setTimeout(() => {
      const error = hubUnreachable(new Error(
        'Agentic Remote did not answer within 15 seconds. Check the hub service and tunnel, then retry.',
      ))
      reject(error)
      controller.abort(error)
    }, HUB_SNAPSHOT_TIMEOUT_MS)
  })
  try {
    return await Promise.race([read(controller.signal), deadline])
  } finally {
    globalThis.clearTimeout(timer)
  }
}

export function hubReadUnavailable<T extends Error>(error: T): T {
  return Object.assign(error, { hubReadUnavailable: true })
}

export function isHubReadUnavailable(error: unknown): boolean {
  return error instanceof Error && Reflect.get(error, 'hubReadUnavailable') === true
}

export function hubReadErrorMessage(error: unknown): string {
  if (isHubReadUnavailable(error) || isHubReadTimeout(error)) {
    return 'The hub may be restarting. Try again shortly.'
  }
  return error instanceof Error ? error.message : String(error)
}

export function preferredRefreshFailure(
  results: readonly PromiseSettledResult<unknown>[],
  retryable: (error: unknown) => boolean = () => false,
): PromiseRejectedResult | undefined {
  const failures = results.filter((result): result is PromiseRejectedResult => result.status === 'rejected')
  return failures.find(({ reason }) => !retryable(reason)) ?? failures[0]
}
