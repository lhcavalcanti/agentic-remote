/**
 * How the page's address came to name a session. The app keeps the open
 * session in the address, so the address alone doesn't say:
 *
 * - `asked`: the reader followed a link or a notification to it.
 * - `kept`: the reader is still in the page showing it, and reloaded it.
 * - `left`: this tab showed it when the page went away, and is back, restored
 *   with the browser or returned from signing in.
 * - `typed`: none of these, such as an address the browser completed from its
 *   history, or a bookmark.
 */
export type AddressOrigin = 'asked' | 'kept' | 'left' | 'typed'

/** What this tab remembers, for as long as it lasts, across its pages. */
interface TabMemory {
  /** The session its address names. */
  key?: string
  /** When the hub's last open that this tab knows of was made: a later one is news. */
  knownOpen?: string
  /** When its page last went out of sight, by this computer's clock. */
  hiddenAt?: number
}

const TAB_MEMORY_KEY = 'agentic-remote:tab'
/** A page back after longer than this was restored by the browser, whatever the browser calls it. */
const RELOAD_GAP_MS = 30 * 60_000
/** Where the reader passes through to sign in, on the way back to the address they had. */
const SIGN_IN_HOSTS = [
  'cloudflareaccess.com', 'github.com', 'login.microsoftonline.com', 'login.live.com', 'accounts.google.com',
]

export function readTabMemory(): TabMemory {
  try {
    const stored: unknown = JSON.parse(sessionStorage.getItem(TAB_MEMORY_KEY) ?? '{}')
    return stored && typeof stored === 'object' ? stored : {}
  } catch {
    return {}
  }
}

/** Without storage, a restored tab reads as an address the reader typed. */
export function rememberInTab(change: TabMemory): void {
  const memory = readTabMemory()
  const next = { ...memory, ...change }
  if (JSON.stringify(next) === JSON.stringify(memory)) return
  try {
    sessionStorage.setItem(TAB_MEMORY_KEY, JSON.stringify(next))
  } catch {
    // As above.
  }
}

/** Another page's address, unless it is one the reader signs in at. */
function linkedFrom(referrer: string): boolean {
  try {
    const { hostname } = new URL(referrer)
    return !SIGN_IN_HOSTS.some((host) => hostname === host || hostname.endsWith(`.${host}`))
  } catch {
    return false
  }
}

export function readAddressOrigin(key: string, memory = readTabMemory(), now = Date.now()): AddressOrigin {
  if (new URLSearchParams(window.location.search).get('open') === '1') return 'asked'
  const [navigation] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[]
  const here = memory.key === key
  if (navigation?.type === 'reload') {
    return here && now - (memory.hiddenAt ?? now) > RELOAD_GAP_MS ? 'left' : 'kept'
  }
  // A restored tab counts as Back too, but only at the address it was left on.
  if (navigation?.type === 'back_forward') return here ? 'left' : 'asked'
  if (linkedFrom(document.referrer)) return 'asked'
  return here ? 'left' : 'typed'
}
