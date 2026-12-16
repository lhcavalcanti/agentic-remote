import { setTimeout as delay } from 'node:timers/promises'

/** Reattempt only the guarded store write after a provider has already settled a prompt. */
export async function retryPromptSettlement<T>(
  isLive: () => boolean,
  write: () => Promise<T>,
  reportError: (error: unknown) => void,
): Promise<T | undefined> {
  let backoff = 100
  let reported = false
  while (isLive()) {
    try {
      return await write()
    } catch (error) {
      if (!reported) reportError(error)
      reported = true
      await delay(backoff, undefined, { ref: false })
      backoff = Math.min(backoff * 2, 5_000)
    }
  }
}
