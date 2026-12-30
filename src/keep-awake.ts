import { useEffect } from 'react'

let needed = 0
let holding = false
const locks = new Set<WakeLockSentinel>()

async function request(): Promise<void> {
  try {
    const lock = await navigator.wakeLock?.request('screen')
    if (!lock) return
    if (holding) locks.add(lock)
    else await lock.release()
  } catch {
    // A hidden page or a low battery: the screen turns off as it always did.
  }
}

/** The browser drops the lock of a page it hides. */
function returned() {
  if (needed > 0 && document.visibilityState === 'visible') void request()
}

/**
 * Keeps the screen on, where the browser can, until every caller has called
 * what it got back. Call it in the tap itself: Safari refuses a page's first
 * request anywhere else.
 */
export function keepAwake(): () => void {
  needed += 1
  if (!holding) {
    holding = true
    document.addEventListener('visibilitychange', returned)
    void request()
  }
  let ended = false
  return () => {
    if (ended) return
    ended = true
    needed -= 1
    // A moment later, so that a recording taking over from dictation gets this
    // lock: past the tap, older Safari refuses another.
    queueMicrotask(letGo)
  }
}

function letGo() {
  if (needed > 0 || !holding) return
  holding = false
  document.removeEventListener('visibilitychange', returned)
  for (const lock of locks) lock.release().catch(() => undefined)
  locks.clear()
}

/** Keeps the screen on while `active`. */
export function useKeepAwake(active: boolean): void {
  useEffect(() => active ? keepAwake() : undefined, [active])
}
