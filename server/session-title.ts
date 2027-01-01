import type { SessionDetail } from '../shared/contracts.js'

const TITLE_LIMIT = 52

/** Names a session after its first prompt, unless the user has named it already. */
export function nameAfterFirstPrompt(session: SessionDetail & { customTitle?: boolean }, content: string): void {
  if (session.customTitle || session.messages.filter((message) => message.role === 'user').length !== 1) return
  const title = content.trim()
  session.title = title.length > TITLE_LIMIT ? `${title.slice(0, TITLE_LIMIT)}…` : title
}
