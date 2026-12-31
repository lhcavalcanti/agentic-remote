import { stat, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import path from 'node:path'
import type { ManagedSession, SessionDetail, SessionFileUpload, SideQuestionAnswer } from '../shared/contracts.js'
import type { StoredSessionReference, StoreSessionReferenceInput } from '../shared/session-references.js'
import { REFERENCE_ASKS, SessionReferenceError, type SessionReferenceGrants } from './session-reference-grants.js'
import { SESSION_REFERENCE_RECORD } from './session-reference.js'
import type { SessionReferenceActions } from './session-reference-routes.js'

/** The sessions this computer can reach: a hub's own and its paired computers', a node's own. */
export interface ReachableSessions {
  /** The ID to route by for the computer with this identity, if it can be reached from here. */
  route(identity: string): string | undefined
  read(computerId: string, sessionId: string): Promise<ManagedSession | SessionDetail | undefined>
  ask(computerId: string, sessionId: string, question: string): Promise<SideQuestionAnswer>
}

/** From this many questions left, an answer says so. */
const FEW_LEFT = 3

const statusOf = (error: unknown) => (error as { statusCode?: unknown } | undefined)?.statusCode

/** Whether a failure was written for the user, as the app shows it. A 404 can be any computer's word for an unknown error. */
const isForTheUser = (status: unknown): status is number =>
  typeof status === 'number' && status !== 404 && ((status >= 400 && status < 500) || [501, 503, 504].includes(status))

/** What the session's finished turns, which it answers from, do not show. */
function stateNote(title: string, session: ManagedSession | SessionDetail, contextTrimmed = false): string | undefined {
  const doing = session.pendingPermission && !session.pendingPermission.stale ? 'It waits for the user to allow something.'
    : session.pendingUserInput && !session.pendingUserInput.stale ? 'It waits for the user to answer a question.'
      : session.status === 'waiting' ? 'It waits for the user.'
        : session.status !== 'running' ? undefined
          : session.activity ? `It is running: ${session.activity.replace(/\s+/g, ' ').trim().slice(0, 200)}.` : 'It is running.'
  // An answer from its latest messages has read those of the turn under way.
  if (doing) return `${title} is in the middle of its work${contextTrimmed ? '' : ', which this answer cannot see'}. ${doing}`
  return session.status === 'error' || session.interruption ? `${title} did not finish its last turn.` : undefined
}

const shellWord = (word: string) => /^[\w./-]+$/.test(word) ? word : `'${word.replaceAll("'", "'\\''")}'`

async function installedCommand(): Promise<string | undefined> {
  const link = path.join(homedir(), '.local', 'bin', 'agentic-remote')
  return await stat(link).then((entry) => entry.isFile(), () => false) ? link : undefined
}

/**
 * Mentions of other sessions, on the computer of the session they were made
 * in: their files, with the permission to use them, and what they are used for.
 */
export class SessionReferences implements SessionReferenceActions {
  private readonly asking = new Set<string>()

  constructor(
    private readonly uploads: { uploadFile(sessionId: string, name: string, data: Buffer): Promise<SessionFileUpload> },
    private readonly grants: Pick<SessionReferenceGrants, 'grant' | 'open' | 'spend'>,
    private readonly sessions: ReachableSessions,
    private readonly computerName: () => string,
    private readonly log: { error(details: object, message: string): void },
    private readonly command: () => Promise<string | undefined> = installedCommand,
  ) {}

  /** Keeps the file with the session it is for, and says there how to ask the target, when that session can. */
  async store(sessionId: string, { name, text, target }: StoreSessionReferenceInput): Promise<StoredSessionReference> {
    const command = await this.command()
    const summaryOnly = target.provider !== 'copilot' ? 'Only Copilot sessions can be asked.'
      : this.sessions.route(target.computerId) === undefined ? `${this.computerName()} cannot reach ${target.computerName}.`
        : command === undefined ? `The agentic-remote command is not installed on ${this.computerName()}.`
          : undefined
    const file = await this.uploads.uploadFile(sessionId, name, Buffer.from(text))
    if (summaryOnly || command === undefined) return { file, summaryOnly }
    // The commands name the file, which has its path only now.
    const [program, mention] = [command, file.path].map(shellWord)
    const howTo = `## Ask it

If the user's request needs something about this session that is not below, ask it:

    ${program} ask ${mention} 'your question'

Keep the single quotes, and write an apostrophe in the question as '\\''. It answers from its history and is not interrupted. An answer can take over two minutes, so allow the command four. You can ask ${REFERENCE_ASKS} questions, one at a time.

## Its record

`
    const usable = Buffer.from(text.replace(SESSION_REFERENCE_RECORD, () => `${howTo}${SESSION_REFERENCE_RECORD}`))
    try {
      const { computerId, sessionId: targetId, title } = target
      await this.grants.grant(file.path, { computerId, sessionId: targetId, title })
      await writeFile(file.path, usable)
      return { file: { ...file, size: usable.length } }
    } catch (error) {
      this.log.error({ err: error }, 'A mentioned session cannot be asked, since the permission could not be stored')
      return { file, summaryOnly: 'The permission to ask it could not be stored.' }
    }
  }

  async ask(file: string, question: string): Promise<string> {
    const { ownerId, target: { computerId: identity, sessionId, title } } = await this.grants.open(file)
    if (this.asking.has(ownerId)) {
      throw new SessionReferenceError('Your last question is still being answered. Wait for it, then ask again.', 409)
    }
    this.asking.add(ownerId)
    try {
      const computerId = this.sessions.route(identity)
      const session = computerId === undefined ? undefined
        : await this.sessions.read(computerId, sessionId).catch((error: unknown) => {
          if (statusOf(error) === 404) return undefined
          throw error
        })
      if (computerId === undefined || !session) {
        throw new SessionReferenceError(
          `${title} is not there any more: it was cleared or deleted, or its computer is no longer paired. ` +
          'Ask the user to mention the session again with @.', 404)
      }
      const left = await this.grants.spend(file)
      const { answer, contextTrimmed } = await this.sessions.ask(computerId, sessionId, question)
      const notes = [
        contextTrimmed && `${title} is too long to read whole, so this comes from its latest messages.`,
        stateNote(title, session, contextTrimmed),
        left < FEW_LEFT && `${left === 1 ? '1 question' : `${left || 'no'} questions`} left for this mention.`,
      ].filter((note) => typeof note === 'string')
      return [answer, ...(notes.length ? [''] : []), ...notes.map((note) => `Note: ${note}`)].join('\n')
    } catch (error) {
      if (error instanceof SessionReferenceError) throw error
      const status = statusOf(error)
      if (isForTheUser(status) && error instanceof Error) throw new SessionReferenceError(error.message, status)
      this.log.error({ err: error }, 'A mentioned session could not answer')
      throw new SessionReferenceError(`${title} could not answer. Try again later, or read its summary.`, 502)
    } finally {
      this.asking.delete(ownerId)
    }
  }
}
