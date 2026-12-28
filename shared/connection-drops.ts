/** Why a page lost the hub, as the hub logs it: a notice's cause, or `other` when the probe named none. */
export const CONNECTION_DROP_CAUSES = ['offline', 'sign-in', 'unreachable', 'hub-not-answering', 'cloudflare', 'live-updates', 'other'] as const

export type ConnectionDropCause = (typeof CONNECTION_DROP_CAUSES)[number]

export const CONNECTION_DROP_PATH = '/api/diagnostics/connection-drop'

export const CONNECTION_DROP_MAX_SECONDS = 30 * 86_400
