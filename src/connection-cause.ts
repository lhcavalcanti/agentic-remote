import { HUB_ADDRESS_REFUSAL_REASONS } from '../shared/hub-read-failure'
import { isHubReadTimeout, isHubReadUnavailable } from './hub-reachability'
import { HubSignInExpiredError } from './hub-sign-in'

/** The most likely reason this page cannot use the hub, from what it saw. */
export type ConnectionCause =
  | { kind: 'offline' }
  | { kind: 'sign-in' }
  | { kind: 'address-refused' }
  | { kind: 'account-refused' }
  | { kind: 'hub-not-answering' }
  | { kind: 'cloudflare' }
  | { kind: 'unreachable' }
  // The hub answers requests, but the event socket still cannot open.
  | { kind: 'live-updates' }
  | { kind: 'failed'; code: string }

/** What one request to the hub came back with. */
export type HubAnswer =
  | { kind: 'sign-in' }
  // `hubRefusal` is the hub's error header; `fromHub` is set when the reply is
  // the hub's own (that header, or its JSON `error` body), whose sentence stands.
  | { kind: 'response'; status: number; hubRefusal?: string; fromHub?: boolean }
  | { kind: 'no-answer'; timedOut: boolean }

// What a gateway answers when the hub behind it does not: 502-504 as the app
// has always read them, 520-524 from Cloudflare's documentation (not measured).
const NOT_ANSWERING = new Set([502, 503, 504, 520, 521, 522, 523, 524])
// Cloudflare's 530 (error 1033): its tunnel has no connector, so the hub's computer is down or cut off.
const CLOUDFLARE_NO_TUNNEL = 530

export function causeFromAnswer(answer: HubAnswer, online: boolean): ConnectionCause | undefined {
  if (answer.kind === 'sign-in') return answer
  if (answer.kind === 'no-answer') {
    if (!online) return { kind: 'offline' }
    // A 15 s silence after the gateway let the request through is how a restart looks.
    return { kind: answer.timedOut ? 'hub-not-answering' : 'unreachable' }
  }
  const { status, hubRefusal } = answer
  if (status === 403 && hubRefusal !== undefined && HUB_ADDRESS_REFUSAL_REASONS.has(hubRefusal)) {
    return { kind: 'address-refused' }
  }
  // The hub answered: a paired computer offline, its own 500, an older hub's error.
  if (hubRefusal !== undefined || answer.fromHub) return undefined
  if (status === 403) return { kind: 'account-refused' }
  if (NOT_ANSWERING.has(status)) return { kind: 'hub-not-answering' }
  if (status === CLOUDFLARE_NO_TUNNEL) return { kind: 'cloudflare' }
  if (status >= 400) return { kind: 'failed', code: String(status) }
  return undefined
}

const answers = new WeakMap<Error, HubAnswer>()

/** Records the answer an error was raised for, so its cause can be told later. */
export function withHubAnswer<T extends Error>(error: T, answer: HubAnswer): T {
  answers.set(error, answer)
  return error
}

/**
 * The cause of a failed hub request, or `undefined` when the request itself was
 * refused or failed and the hub's own message says why.
 */
export function causeFromError(error: unknown, online: boolean): ConnectionCause | undefined {
  if (error instanceof HubSignInExpiredError) return { kind: 'sign-in' }
  if (isHubReadTimeout(error)) return causeFromAnswer({ kind: 'no-answer', timedOut: true }, online)
  if (error instanceof TypeError) return causeFromAnswer({ kind: 'no-answer', timedOut: false }, online)
  const answer = error instanceof Error ? answers.get(error) : undefined
  if (answer) return causeFromAnswer(answer, online)
  if (isHubReadUnavailable(error)) return { kind: 'hub-not-answering' }
  return undefined
}

export function isRefusalCause(cause: ConnectionCause): boolean {
  return cause.kind === 'sign-in' || cause.kind === 'address-refused' || cause.kind === 'account-refused'
}

/** How long a page waits before saying so: a hub restart takes 10 to 17 s. */
export function connectionNoticeDelay(cause: ConnectionCause): number {
  // Radios can take several seconds to come back after sleep.
  if (cause.kind === 'offline') return 10_000
  return 30_000
}

export interface ConnectionMessage {
  title: string
  detail?: string
}

export function connectionMessage(cause: ConnectionCause, hostname?: string): ConnectionMessage {
  switch (cause.kind) {
    case 'offline':
      return { title: "You're offline.", detail: 'Reconnecting when your network returns.' }
    case 'sign-in':
      return { title: 'Your sign-in expired.', detail: 'Drafts stay on this device.' }
    case 'address-refused':
      return { title: "The hub doesn't allow this address.", detail: 'Open it at its usual address.' }
    case 'account-refused':
      return { title: "This account can't open the hub.", detail: 'Sign in with an account that has access.' }
    case 'hub-not-answering':
      return { title: "The hub isn't answering.", detail: 'It may be restarting.' }
    case 'cloudflare':
      return { title: "Cloudflare can't reach the hub.", detail: "Check that the hub's computer is on." }
    case 'unreachable':
      return { title: `Can't reach ${hostname ?? window.location.hostname}.` }
    case 'live-updates':
      return { title: "Live updates can't connect." }
    case 'failed':
      return { title: `Something between you and the hub failed (${cause.code}).` }
  }
}

export function connectionMessageText(cause: ConnectionCause): string {
  const { title, detail } = connectionMessage(cause)
  return detail ? `${title} ${detail}` : title
}

/** What to say about a failed read: its connection cause, or the hub's own message. */
export function hubReadErrorMessage(error: unknown): string {
  const cause = causeFromError(error, navigator.onLine)
  if (cause) return connectionMessageText(cause)
  return error instanceof Error ? error.message : String(error)
}
