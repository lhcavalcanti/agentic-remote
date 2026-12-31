/** A session referred to from another one. */
export interface SessionReferenceTarget {
  computerId: string
  sessionId: string
}

/** The most characters the file about a referred session holds. */
export const SESSION_REFERENCE_LIMIT = 24_000
/** The most characters it quotes of one message. */
export const SESSION_REFERENCE_MESSAGE_LIMIT = 2_000

// Computer IDs hold no underscore, so the first one after the prefix ends them.
const filename = /^(?:[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}-)?session_([a-z\d.-]+)_([\w.-]+)\.md$/i

export function sessionReferenceFilename(computerId: string, sessionId: string): string {
  return `session_${computerId}_${sessionId}.md`
}

/** The session such a file is about, by its own name or by the one its upload got. */
export function parseSessionReferenceFilename(name: string): SessionReferenceTarget | undefined {
  const [, computerId, sessionId] = filename.exec(name) ?? []
  return computerId && sessionId ? { computerId, sessionId } : undefined
}
