import type { LastOpenedSession } from '../shared/contracts'

/**
 * How the page's address came to name a session. The app keeps the open
 * session in the address, so the address alone doesn't say:
 *
 * - `asked`: the reader followed a link or a notification to it, went Back to
 *   it from elsewhere, or gave an address that also names a document in it.
 * - `kept`: the reader was in the page showing it moments ago, and reloaded it
 *   or came Back to it. A browser that restores a tab this soon says the same.
 * - `left`: this tab showed it when the page went away, and is back, restored
 *   with the browser or returned from signing in.
 * - `typed`: none of these, such as an address the browser completed from its
 *   history, or a bookmark.
 */
export type AddressOrigin = 'asked' | 'kept' | 'left' | 'typed'

/** What this tab remembers, for as long as it lasts, across its pages. */
interface TabMemory {
  /** The session its address names, and the document. */
  key?: string
  file?: string
  /** The hub's last open that this tab was told of in time to follow (`openName`): another is news. */
  knownOpen?: string
  /** When its page last went out of sight, by this computer's clock. */
  hiddenAt?: number
}

const TAB_MEMORY_KEY = 'agentic-remote:tab'
/** A page back after longer than this was restored by the browser, which calls that a reload or Back as well. */
const MOMENTS_MS = 5 * 60_000
/** Where the reader signs in to reach the hub. */
const ACCESS_HOST = '.cloudflareaccess.com'
/** Pages the reader may pass through to sign in there, though links come from them too. */
const IDENTITY_HOSTS = ['github.com', 'login.microsoftonline.com', 'login.live.com', 'accounts.google.com']

export function openName({ openedAt, open }: LastOpenedSession): string {
  return [openedAt, open?.browser, open?.count].join(' ')
}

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

/** Whether another page led here, or `here`, back at what this tab showed, only signing in did. */
function linkedFrom(referrer: string, here: boolean): boolean {
  try {
    const { hostname } = new URL(referrer)
    return !hostname.endsWith(ACCESS_HOST) && !(here && IDENTITY_HOSTS.includes(hostname))
  } catch {
    return false
  }
}

export function readAddressOrigin(key: string, memory = readTabMemory(), now = Date.now()): AddressOrigin {
  const params = new URLSearchParams(window.location.search)
  if (params.get('open') === '1') return 'asked'
  const [navigation] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[]
  const file = params.get('file') ?? undefined
  const here = memory.key === key && (!file || memory.file === file)
  if (navigation?.type === 'reload' || navigation?.type === 'back_forward') {
    // A restored tab is at the address it was left on; Back to another entry asks for that one.
    if (!here) return navigation.type === 'reload' ? 'kept' : 'asked'
    return now - (memory.hiddenAt ?? now) > MOMENTS_MS ? 'left' : 'kept'
  }
  if (linkedFrom(document.referrer, here)) return 'asked'
  if (here) return 'left'
  return file ? 'asked' : 'typed'
}
