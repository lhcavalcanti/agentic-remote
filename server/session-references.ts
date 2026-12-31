import { stat } from 'node:fs/promises'
import { homedir } from 'node:os'
import path from 'node:path'
import type { ManagedSession, SessionDetail, SessionFileUpload, SideQuestionAnswer } from '../shared/contracts.js'
import type { StoredSessionReference, StoreSessionReferenceInput } from '../shared/session-references.js'
import { REFERENCE_LIMITS, SessionReferenceError, type ReferenceTarget, type SessionReferenceGrants } from './session-reference-grants.js'
import { SESSION_REFERENCE_RECORD } from './session-reference.js'
import type { ReferenceAnswer, SessionReferenceActions } from './session-reference-routes.js'

/** The sessions this computer can reach: a hub's own and its paired computers', a node's own. */
export interface ReachableSessions {
  /** The ID to route by for the computer with this identity, if it can be reached from here. */
  route(identity: string): string | undefined
  read(computerId: string, sessionId: string): Promise<ManagedSession | SessionDetail | undefined>
  ask(computerId: string, sessionId: string, question: string): Promise<SideQuestionAnswer>
}

const statusOf = (error: unknown) => (error as { statusCode?: unknown } | undefined)?.statusCode

function gone(title: string): SessionReferenceError {
  return new SessionReferenceError(
    `${title} is not there any more: it was cleared or deleted, or its computer was paired again. ` +
    'Ask the user to mention the session again with @.', 404)
}

/** What a session is in the middle of, which its finished turns do not show. */
function busyWith(session: ManagedSession | SessionDetail): string | undefined {
  if (session.pendingPermission && !session.pendingPermission.stale) return 'It waits for the user to allow something.'
  if (session.pendingUserInput && !session.pendingUserInput.stale) return 'It waits for the user to answer a question.'
  if (session.status !== 'running') return undefined
  return session.activity ? `It is running: ${session.activity.replace(/\s+/g, ' ').trim().slice(0, 200)}.` : 'It is running.'
}

async function installedCommand(): Promise<string | undefined> {
  const link = path.join(homedir(), '.local', 'bin', 'agentic-remote')
  return await stat(link).then((entry) => entry.isFile(), () => false) ? link : undefined
}

/**
 * Mentions of other sessions, on the computer of the session they were made
 * in: their files, with the permission to use them, and what they are used for.
 */
export class SessionReferences implements SessionReferenceActions {
  constructor(
    private readonly uploads: { uploadFile(sessionId: string, name: string, data: Buffer): Promise<SessionFileUpload> },
    private readonly grants: SessionReferenceGrants,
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
    const howTo = `## Ask it

If the user's request needs something about this session that is not below, ask it:

    ${command} ask <the path of this file> "your question"

It answers from its history, usually within a minute, and is not interrupted. You can ask ${REFERENCE_LIMITS.ask} questions, one at a time.
`
    const record = `\n${SESSION_REFERENCE_RECORD}\n`
    const file = await this.uploads.uploadFile(sessionId, name,
      Buffer.from(summaryOnly ? text : text.replace(record, () => `\n${howTo}${record}`)))
    if (summaryOnly) return { file, summaryOnly }
    try {
      const { computerId, sessionId: targetId, title } = target
      await this.grants.grant(file.path, { computerId, sessionId: targetId, title })
      return { file }
    } catch (error) {
      this.log.error({ err: error }, 'A mentioned session cannot be asked, since the permission could not be stored')
      return { file, summaryOnly: 'The permission to ask it could not be stored.' }
    }
  }

  async ask({ computerId: identity, sessionId, title }: ReferenceTarget, question: string): Promise<ReferenceAnswer> {
    const computerId = this.sessions.route(identity)
    if (computerId === undefined) throw gone(title)
    try {
      const session = await this.sessions.read(computerId, sessionId)
      if (!session) throw gone(title)
      const busy = busyWith(session)
      return { ...await this.sessions.ask(computerId, sessionId, question), ...(busy ? { busy } : {}) }
    } catch (error) {
      const status = statusOf(error)
      if (status === 404) throw error instanceof SessionReferenceError ? error : gone(title)
      // Every refusal with a status is written for the user, as the app shows it.
      if (typeof status === 'number' && error instanceof Error) throw new SessionReferenceError(error.message, status)
      throw error
    }
  }
}
