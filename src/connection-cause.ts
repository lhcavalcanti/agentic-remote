import { SubmissionError } from '../shared/submission-error'
import { hubReadErrorMessage, isHubReadTimeout, isHubReadUnavailable } from './hub-reachability'

/** The most likely reason the event socket can't reach the hub. */
export type ConnectionCause = { kind: 'offline' | 'unreachable' | 'hub-not-answering' | 'cloudflare' | 'live-updates' }

/**
 * 502-504 as the app has always read them; 520-524 and 530 (Cloudflare's tunnel
 * has no connector, error 1033) from Cloudflare's documentation, not measured.
 */
export function causeFromGatewayStatus(status: number): ConnectionCause | undefined {
  if ((status >= 502 && status <= 504) || (status >= 520 && status <= 524)) return { kind: 'hub-not-answering' }
  return status === 530 ? { kind: 'cloudflare' } : undefined
}

/**
 * A request with no answer: offline; after 15 s a hub that may be restarting; or
 * none at all, usually this device's own network (behind Cloudflare the gateway
 * answers even when the hub is off), or on the LAN a hub's computer that is off.
 */
export function causeFromNoAnswer(timedOut: boolean): ConnectionCause {
  if (!navigator.onLine) return { kind: 'offline' }
  return { kind: timedOut ? 'hub-not-answering' : 'unreachable' }
}

/** A hub restart takes 10 to 17 s; radios take a while to return after sleep. */
export function connectionNoticeDelay(cause: ConnectionCause): number {
  return cause.kind === 'offline' ? 10_000 : 30_000
}

const MESSAGES: Record<ConnectionCause['kind'], { title: string; detail?: string }> = {
  offline: { title: "You're offline.", detail: 'Reconnecting when your network returns.' },
  unreachable: { title: "Can't reach the hub.", detail: "Check your network, and that the hub's computer is on." },
  'hub-not-answering': { title: "The hub isn't answering.", detail: 'It may be restarting.' },
  cloudflare: { title: "Cloudflare can't reach the hub.", detail: "Check that the hub's computer is on." },
  'live-updates': { title: "Live updates can't connect." },
}

export function connectionMessage(cause: ConnectionCause): { title: string; detail?: string } {
  return MESSAGES[cause.kind]
}

/** The cause a failed request names when the hub itself never answered it. */
export function causeFromError(error: unknown): ConnectionCause | undefined {
  if (isHubReadTimeout(error)) return causeFromNoAnswer(true)
  if (isHubReadUnavailable(error)) return { kind: 'hub-not-answering' }
  if (error instanceof TypeError) return causeFromNoAnswer(false)
  // The hub never sends 520-524 or 530 itself; its 502-504 are read above, as before.
  return error instanceof SubmissionError && error.statusCode >= 520 ? causeFromGatewayStatus(error.statusCode) : undefined
}

/** A request the hub itself never answered: a notice says why, its own banner adds nothing. */
export function isNoAnswer(error: unknown): boolean {
  return causeFromError(error) !== undefined
}

const noAnswerTexts = new Set<string>()

/**
 * Records, for a read the hub never answered, each text it may be shown as, so
 * a banner repeating the notice's cause can wait. Sends are never recorded.
 */
export function rememberNoAnswerRead(error: unknown): void {
  if (!(error instanceof Error) || !isNoAnswer(error)) return
  noAnswerTexts.add(error.message).add(hubReadErrorMessage(error)).add(firstLoadErrorMessage(error))
}

export function isNoAnswerMessage(text: string): boolean {
  return noAnswerTexts.has(text)
}

/** A failed first load names the cause as the notice would; any other error says itself, as before. */
export function firstLoadErrorMessage(error: unknown): string {
  const cause = causeFromError(error)
  if (!cause) return error instanceof Error ? error.message : String(error)
  const { title, detail } = connectionMessage(cause)
  return detail ? `${title} ${detail}` : title
}
