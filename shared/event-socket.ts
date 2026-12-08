export const EVENT_SOCKET_PING_MS = 25_000
export const EVENT_SOCKET_MAX_RECONNECT_MS = 30_000
export const HUB_EVENT_KEEPALIVE = '{"type":"keepalive"}'
export const NODE_EVENT_IDENTITY_HEADER = 'x-agentic-remote-event-identity'
export const NODE_EVENT_IDENTITY_TYPE = 'node.identity'

export function nodeEventIdentity(nodeId: string): string {
  return JSON.stringify({ type: NODE_EVENT_IDENTITY_TYPE, nodeId })
}

export function eventReconnectDelay(delay: number, random = Math.random()): number {
  return Math.min(EVENT_SOCKET_MAX_RECONNECT_MS, Math.round(delay * (0.8 + random * 0.4)))
}
