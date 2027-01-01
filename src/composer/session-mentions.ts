import type { ComputerSummary, ManagedSession } from '../../shared/contracts'
import { parseSessionReferenceFilename, type SessionReferenceTarget } from '../../shared/session-references'
import { sessionKey, sortSessionView } from '../session-presentation'
import type { ComposerAttachment } from './types'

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

/** The sessions the text has the line of a file about, each with that line. */
function attachedReferences(text: string): (SessionReferenceTarget & { line: string })[] {
  return [...text.matchAll(/^(Attached file: `(?:[^`\n]*\/)?([^`/\n]+)`)[ \t]*$/gm)].flatMap(([, line, name]) => {
    const target = parseSessionReferenceFilename(name!)
    return target ? { ...target, line: line! } : []
  })
}

/**
 * The listed session that a file or a message is about. Files have the
 * computer's own ID. Another hub, or this one before a new pairing, can know
 * that computer by another one.
 */
export function referredSession(
  sessions: readonly ManagedSession[],
  computers: readonly Pick<ComputerSummary, 'id' | 'nodeId'>[],
  { computerId, sessionId }: SessionReferenceTarget,
): ManagedSession | undefined {
  return sessions.find((session) => session.id === sessionId && (session.computerId === computerId ||
    computers.some(({ id, nodeId }) => id === session.computerId && nodeId === computerId)))
}

/** The line in the text of a file about this session, if it has one. */
export function attachesReference(
  text: string,
  session: ManagedSession,
  computers: Parameters<typeof referredSession>[1],
): string | undefined {
  return attachedReferences(text).find((target) => referredSession([session], computers, target))?.line
}

/** Where the text has `@name` whole: neither `me@Plan` nor `@Planning` has "Plan", and `@Plan,` does. */
function mentionsOf(text: string, name: string): number[] {
  const mention = `@${name}`
  const found: number[] = []
  for (let at = text.indexOf(mention); at >= 0; at = text.indexOf(mention, at + 1)) {
    const end = at + mention.length
    if (!/[\p{L}\p{M}\p{N}]$/u.test(text.slice(Math.max(0, at - 2), at)) &&
        !/^[\p{L}\p{M}\p{N}]/u.test(text.slice(end, end + 2))) found.push(at)
  }
  return found
}

/** Whether the text mentions a session by one of its names, and not only a longer one of `others` that starts with it. */
export function namesSession(text: string, names: readonly string[], others: readonly string[] = []): boolean {
  return names.some((name) => {
    const longer = others.filter((other) => other.length > name.length && other.startsWith(name))
      .flatMap((other) => mentionsOf(text, other))
    return mentionsOf(text, name).some((at) => !longer.includes(at))
  })
}

export type AttachmentRow = Pick<ComposerAttachment, 'name' | 'promptText' | 'reference'>
/** The title a session has now, while it is listed. */
export type TitleOf = (target: SessionReferenceTarget) => string | undefined

/**
 * Whether a text has an attachment of `rows`: its line or, until its file is
 * stored, a name of its session. A session's names are the titles it has had
 * since it got its row; one the text has only a line of has its title now.
 */
export function textHasAttachment(
  text: string,
  attachment: AttachmentRow,
  rows: readonly AttachmentRow[],
  titleOf: TitleOf,
): boolean {
  if (attachment.promptText !== undefined) return text.includes(attachment.promptText)
  const titled = (target: SessionReferenceTarget) => mentionName(titleOf(target) ?? '') || []
  const namesOf = ({ name, reference }: AttachmentRow) => reference
    ? [name, ...(reference.mentionedAs ?? []), titled(reference)].flat() : []
  return namesSession(text, namesOf(attachment), [...rows.flatMap(namesOf), ...attachedReferences(text).flatMap(titled)])
}

/**
 * The open sessions with every word of the query in their title: those already
 * `shown` in their places, then the others, the latest activity first.
 */
export function matchingSessions(
  sessions: readonly ManagedSession[],
  query: string,
  exceptKey: string,
  shown: readonly string[] = [],
): ManagedSession[] {
  const words = query.toLowerCase().split(/\s+/)
  const matching = sessions.filter((session) => {
    const title = session.title.toLowerCase()
    return sessionKey(session) !== exceptKey &&
      session.isOpen !== false && !session.closedAt && !session.archivedAt &&
      words.every((word) => title.includes(word))
  })
  const place = (session: ManagedSession) => {
    const at = shown.indexOf(sessionKey(session))
    return at < 0 ? shown.length : at
  }
  return sortSessionView(matching, 'recent', {})
    .sort((left, right) => place(left) - place(right))
    .slice(0, MENTION_CHOICES)
}

/** The element a choice is drawn in, for the message box to name as the active one. */
export function mentionOptionId(session: ManagedSession): string {
  return `session-mention-${sessionKey(session)}`
}
