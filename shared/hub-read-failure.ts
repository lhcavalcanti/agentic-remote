/**
 * Set on the hub's own failures and refusals, so the browser can tell them from
 * its gateway's: `1` on a transient read failure, or the refusal's reason.
 */
export const HUB_ERROR_RESPONSE_HEADER = 'x-agentic-remote-hub-error'

/** Refusal reasons that mean the hub turns away the address the page was opened at. */
export const HUB_ADDRESS_REFUSAL_REASONS: ReadonlySet<string> = new Set(['host-not-allowed', 'origin-not-allowed'])

export function isTransientHubReadStatus(status: number): boolean {
  return status === 502 || status === 503 || status === 504
}
