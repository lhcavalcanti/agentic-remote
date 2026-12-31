import type { SessionFileUpload } from './contracts.js'

/** A session referred to from another one. */
export interface SessionReferenceTarget {
  computerId: string
  sessionId: string
}

/** What the hub sends to the computer of the session a reference is made in. */
export interface StoreSessionReferenceInput {
  name: string
  text: string
  target: SessionReferenceTarget & {
    /** Its computer's own identity, since hubs can route to one computer by different IDs. */
    computerId: string
    computerName: string
    title: string
    provider: 'copilot' | 'claude'
  }
}

export interface StoredSessionReference {
  file: SessionFileUpload
  /** Why the session it was made in can read about the target, but not ask it. */
  summaryOnly?: string
}

/** What a node says in its info when it stores references with their permission. */
export const SESSION_REFERENCES_VERSION = 1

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
