import { afterEach, describe, expect, it, vi } from 'vitest'
import { SubmissionError } from '../shared/submission-error'
import { causeFromError, causeFromGatewayStatus, firstLoadErrorMessage, isNoAnswer } from './connection-cause'
import { hubReadUnavailable, hubUnreachable } from './hub-reachability'

const CLOUDFLARE_5XX = 'https://developers.cloudflare.com/support/troubleshooting/http-status-codes/cloudflare-5xx-errors/'
const CLOUDFLARE_1033 = 'https://developers.cloudflare.com/support/troubleshooting/http-status-codes/cloudflare-1xxx-errors/error-1033/'

/**
 * What a gateway answers when the hub can't be used, and where that is known
 * from. None of these was seen for real (the one measured answer, Cloudflare
 * Access's 401 with www-authenticate, is the sign-in check's); the record of
 * real drops confirms or corrects them later.
 */
const gatewayAnswers = [
  ...[502, 504, 520, 521, 522, 523, 524].map((status) => ({ status, source: `documented, not measured: ${CLOUDFLARE_5XX}`, cause: 'hub-not-answering' })),
  { status: 503, source: 'kept: read as a restart since before slice 1', cause: 'hub-not-answering' },
  ...[525, 526].map((status) => ({ status, source: `documented, not measured: ${CLOUDFLARE_5XX}`, cause: undefined })),
  { status: 530, source: `documented, not measured: ${CLOUDFLARE_1033}`, cause: 'cloudflare' },
]

describe('connection causes', () => {
  afterEach(() => vi.unstubAllGlobals())

  it.each(gatewayAnswers)('reads $status ($source) as $cause', ({ status, cause }) => {
    expect(causeFromGatewayStatus(status)?.kind).toBe(cause)
  })

  it('names the cause of a first load the hub never answered, and leaves any other error its own words', () => {
    vi.stubGlobal('navigator', { onLine: true })
    expect(firstLoadErrorMessage(hubReadUnavailable(new Error('Bad gateway'))))
      .toBe("The hub isn't answering. It may be restarting.")
    expect(firstLoadErrorMessage(hubUnreachable(new Error('timed out')))).toBe("The hub isn't answering. It may be restarting.")
    expect(firstLoadErrorMessage(new SubmissionError('<html>', 530))).toBe("Cloudflare can't reach the hub. Check that the hub's computer is on.")
    // A paired computer's marked 503 and the hub's own 500 are the hub's own sentence.
    expect(firstLoadErrorMessage(new SubmissionError('Computer "Laptop" is offline', 503))).toBe('Computer "Laptop" is offline')
    expect(causeFromError(new SubmissionError('Internal error', 500))).toBeUndefined()
    expect(firstLoadErrorMessage(new TypeError('Failed to fetch'))).toBe("Can't reach the hub. Check your network, and that the hub's computer is on.")
    expect(isNoAnswer(new TypeError('Failed to fetch'))).toBe(true)
    vi.stubGlobal('navigator', { onLine: false })
    expect(firstLoadErrorMessage(new TypeError('Failed to fetch'))).toBe("You're offline. Reconnecting when your network returns.")
    expect(firstLoadErrorMessage(hubUnreachable(new Error('timed out')))).toBe("You're offline. Reconnecting when your network returns.")
  })
})
