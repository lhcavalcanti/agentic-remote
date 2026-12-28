import { describe, expect, it } from 'vitest'
import {
  causeFromAnswer,
  causeFromError,
  type ConnectionCause,
  connectionMessage,
  connectionMessageText,
  type HubAnswer,
  withHubAnswer,
} from './connection-cause'
import { hubReadUnavailable, hubUnreachable } from './hub-reachability'
import { HubSignInExpiredError } from './hub-sign-in'

const CLOUDFLARE_5XX = 'https://developers.cloudflare.com/support/troubleshooting/http-status-codes/cloudflare-5xx-errors/'
const CLOUDFLARE_1033 = 'https://developers.cloudflare.com/support/troubleshooting/http-status-codes/cloudflare-1xxx-errors/error-1033/'

/**
 * What each provider answers when the hub can't be used, and where that is
 * known from. Only rows marked `measured` were seen for real; the rest come
 * from the provider's documentation and are confirmed by real drops later.
 */
const providerAnswers: Array<{ answer: HubAnswer; source: string; cause: ConnectionCause['kind'] | undefined }> = [
  // curl https://agentic.lcavalcanti.cc/api/version without a sign-in, Dec 27 2026:
  // HTTP/2 401, www-authenticate: Bearer realm="OAuth", server: cloudflare, cf-ray.
  { answer: { kind: 'sign-in' }, source: 'measured: Cloudflare Access, 401 + www-authenticate', cause: 'sign-in' },
  { answer: { kind: 'response', status: 403 }, source: 'documented, not measured: Cloudflare Access, an account without access', cause: 'account-refused' },
  { answer: { kind: 'response', status: 403, hubRefusal: 'host-not-allowed' }, source: 'the hub (server/refusal-metrics-routes.test.ts)', cause: 'address-refused' },
  { answer: { kind: 'response', status: 403, hubRefusal: 'origin-not-allowed' }, source: 'the hub (server/refusal-metrics-routes.test.ts)', cause: 'address-refused' },
  { answer: { kind: 'response', status: 502 }, source: `documented, not measured: ${CLOUDFLARE_5XX}`, cause: 'hub-not-answering' },
  { answer: { kind: 'response', status: 503 }, source: 'kept: read as a restart since before slice 1', cause: 'hub-not-answering' },
  { answer: { kind: 'response', status: 504 }, source: `documented, not measured: ${CLOUDFLARE_5XX}`, cause: 'hub-not-answering' },
  ...[520, 521, 522, 523, 524].map((status) => ({
    answer: { kind: 'response', status } as const, source: `documented, not measured: ${CLOUDFLARE_5XX}`, cause: 'hub-not-answering' as const,
  })),
  ...[525, 526].map((status) => ({
    answer: { kind: 'response', status } as const, source: `documented, not measured: ${CLOUDFLARE_5XX}`, cause: 'failed' as const,
  })),
  { answer: { kind: 'response', status: 530 }, source: `documented, not measured: ${CLOUDFLARE_1033}`, cause: 'cloudflare' },
]

describe('connection causes', () => {
  it.each(providerAnswers)('reads $source as $cause', ({ answer, cause }) => {
    expect(causeFromAnswer(answer, true)?.kind).toBe(cause)
  })

  it('names the code of a failure it has no better word for', () => {
    expect(causeFromAnswer({ kind: 'response', status: 525 }, true)).toEqual({ kind: 'failed', code: '525' })
    expect(connectionMessageText({ kind: 'failed', code: '525' }))
      .toBe('Something between you and the hub failed (525).')
  })

  it("leaves the hub's own answers to the hub's own message", () => {
    expect(causeFromAnswer({ kind: 'response', status: 200 }, true)).toBeUndefined()
    // A 403 the hub sends for another reason is about that request, not this browser.
    expect(causeFromAnswer({ kind: 'response', status: 403, hubRefusal: 'workspace.path-escapes-root' }, true)).toBeUndefined()
    // Marked transient reads come from the hub, which is answering.
    expect(causeFromAnswer({ kind: 'response', status: 503, hubRefusal: '1' }, true)).toEqual({ kind: 'failed', code: '503' })
  })

  it('tells offline, unreachable and a silent hub apart when nothing answers', () => {
    expect(causeFromAnswer({ kind: 'no-answer', timedOut: false }, false)).toEqual({ kind: 'offline' })
    expect(causeFromAnswer({ kind: 'no-answer', timedOut: false }, true)).toEqual({ kind: 'unreachable' })
    expect(causeFromAnswer({ kind: 'no-answer', timedOut: true }, true)).toEqual({ kind: 'hub-not-answering' })
    expect(connectionMessage({ kind: 'unreachable' }, 'agentic.example.test').title).toBe("Can't reach agentic.example.test.")
  })

  it('reads the cause of a failed request', () => {
    expect(causeFromError(new HubSignInExpiredError(), true)).toEqual({ kind: 'sign-in' })
    expect(causeFromError(new TypeError('Failed to fetch'), false)).toEqual({ kind: 'offline' })
    expect(causeFromError(hubUnreachable(new Error('No answer')), true)).toEqual({ kind: 'hub-not-answering' })
    expect(causeFromError(hubReadUnavailable(new Error('Bad gateway')), true)).toEqual({ kind: 'hub-not-answering' })
    expect(causeFromError(withHubAnswer(new Error('Forbidden'), { kind: 'response', status: 403 }), true))
      .toEqual({ kind: 'account-refused' })
    expect(causeFromError(new Error('Session not found'), true)).toBeUndefined()
  })
})
