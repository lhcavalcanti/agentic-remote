import type { ManagedSession } from '../../shared/contracts'
import { parseSessionReferenceFilename, type SessionReferenceTarget } from '../../shared/session-references'
import { sessionKey, sortSessionView } from '../session-presentation'

const MENTION_CHOICES = 8

/** An `@` being typed: where it is, and what follows it up to the caret. */
export interface SessionMention {
  start: number
  query: string
}

/**
 * The mention the caret is in, if any. Session names hold spaces, so it runs
 * from an `@` that starts the text or follows white space to the caret, on one
 * line.
 */
export function mentionAt(text: string, caret: number): SessionMention | undefined {
  const line = text.slice(0, caret).split(/[\r\n]/).at(-1)!
  const lineStart = caret - line.length
  for (let at = line.lastIndexOf('@'); at >= 0; at = line.lastIndexOf('@', at - 1)) {
    if (at > 0 && !/\s/.test(line[at - 1]!)) continue
    const query = line.slice(at + 1)
    // A lone at sign, as in "9 @ 5", names nothing.
    return /^\s/.test(query) ? undefined : { start: lineStart + at, query }
  }
  return undefined
}

/** A title as it is written in a message: on one line. */
export function mentionName(title: string): string {
  return title.replace(/\s+/g, ' ').trim()
}

/** Whether the text has the line of a file about this session. */
export function attachesReference(text: string, target: SessionReferenceTarget): boolean {
  return [...text.matchAll(/^Attached file: `(?:[^`\n]*\/)?([^`/\n]+)`[ \t]*$/gm)].some(([, name]) => {
    const found = parseSessionReferenceFilename(name!)
    return found?.computerId === target.computerId && found.sessionId === target.sessionId
  })
}

/** The open sessions with every word of the query in their title, the latest activity first. */
export function matchingSessions(
  sessions: readonly ManagedSession[],
  query: string,
  exceptKey: string,
): ManagedSession[] {
  const words = query.toLowerCase().split(/\s+/)
  const matching = sessions.filter((session) => {
    const title = session.title.toLowerCase()
    return sessionKey(session) !== exceptKey &&
      session.isOpen !== false && !session.closedAt && !session.archivedAt &&
      words.every((word) => title.includes(word))
  })
  return sortSessionView(matching, 'recent', {}).slice(0, MENTION_CHOICES)
}

/** The element a choice is drawn in, for the message box to name as the active one. */
export function mentionOptionId(session: ManagedSession): string {
  return `session-mention-${sessionKey(session)}`
}
