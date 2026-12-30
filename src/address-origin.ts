/**
 * How the page's address came to name a session:
 *
 * - `link`: the reader followed a link or a notification to it.
 * - `reload`: the reader reloaded the page showing it.
 * - `tab`: this tab showed it before the page was gone, and is back: restored
 *   with the browser, or returned from signing in.
 * - `typed`: none of these, such as an address the browser completed from its
 *   history, or a bookmark.
 *
 * The app keeps the open session in the address, so only a link and a reload
 * ask for it. The other two only say where a page was, however long ago.
 */
export type AddressOrigin = 'link' | 'reload' | 'tab' | 'typed'

const TAB_SESSION_KEY = 'agentic-remote:tab-session'

/** Remembers, for as long as this tab lasts, which session its address names. */
export function rememberTabSession(key: string): void {
  try {
    if (sessionStorage.getItem(TAB_SESSION_KEY) !== key) sessionStorage.setItem(TAB_SESSION_KEY, key)
  } catch {
    // Without it, a restored tab reads as an address the reader typed.
  }
}

/** Another page's address, unless the reader only passed through it to sign in. */
function linkedFrom(referrer: string): boolean {
  try {
    return !new URL(referrer).hostname.endsWith('.cloudflareaccess.com')
  } catch {
    return false
  }
}

export function readAddressOrigin(key: string): AddressOrigin {
  if (new URLSearchParams(window.location.search).get('open') === '1') return 'link'
  const [navigation] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[]
  if (navigation?.type === 'reload') return 'reload'
  // Asked before the referrer: a restored tab keeps the one it first had.
  try {
    if (sessionStorage.getItem(TAB_SESSION_KEY) === key) return 'tab'
  } catch {
    // As above.
  }
  return linkedFrom(document.referrer) ? 'link' : 'typed'
}
