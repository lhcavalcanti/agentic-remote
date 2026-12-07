export const HUB_ERROR_RESPONSE_HEADER = 'x-agentic-remote-hub-error'

export function isTransientHubReadStatus(status: number): boolean {
  return status === 502 || status === 503 || status === 504
}
