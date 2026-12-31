import { randomUUID } from 'node:crypto'
import { rename, rm, stat, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import path from 'node:path'
import type { ComputerSummary, ManagedSession, SessionDetail, SessionFileUpload, SideQuestionAnswer } from '../shared/contracts.js'
import { versionReadsPassively } from '../shared/passive-reads.js'
import { sessionMessage } from '../shared/session-references.js'
import type { SessionReferenceTarget, StoredSessionReference, StoreSessionReferenceInput } from '../shared/session-references.js'
import { deliveryUncertaintyFromError } from '../shared/submission-error.js'
import { REFERENCE_LIMITS, SessionReferenceError, type ReferenceUse, type SessionReferenceGrants } from './session-reference-grants.js'
import { SESSION_REFERENCE_RECORD } from './session-reference.js'
import type { SessionReferenceActions } from './session-reference-routes.js'

/** The sessions this computer can reach: a hub's own and its paired computers', a node's own. */
export interface ReachableSessions {
  /** The ID to route by for the computer with this identity, if it can be reached from here. */
  route(identity: string): string | undefined
  /** Reads it without opening it, where it can be used so. */
  read(computerId: string, sessionId: string, use: ReferenceUse): Promise<ManagedSession | SessionDetail | undefined>
  ask(computerId: string, sessionId: string, question: string): Promise<SideQuestionAnswer>
  /** Puts a message in its queue, to be read once it is free. It answers nothing the session waits on. */
  send(computerId: string, sessionId: string, content: string): Promise<unknown>
  /** The session on this computer whose uploads those are, by this computer's identity. No recovery changes its `lineage`. */
  self(ownerId: string): SessionReferenceTarget & { title: string; lineage: string }
}

/** From this many uses left, an answer says so. */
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

function leftNote(left: number, what: string): string | undefined {
  return left < FEW_LEFT ? `${left === 1 ? `1 ${what}` : `${left || 'no'} ${what}s`} left for this mention.` : undefined
}

function withNotes(text: string, notes: (string | false | undefined)[]): string {
  const said = notes.filter(Boolean)
  return [text, ...(said.length ? [''] : []), ...said.map((note) => `Note: ${note}`)].join('\n')
}

const shellWord = (word: string) => /^[\w./-]+$/.test(word) ? word : `'${word.replaceAll("'", "'\\''")}'`

const refused = (statusCode: number, message: string) => Object.assign(new Error(message), { statusCode })

export function onlineComputer(computers: readonly ComputerSummary[], id: string): ComputerSummary {
  const computer = computers.find((entry) => entry.id === id)
  if (!computer) throw refused(404, 'Computer not found')
  if (!computer.online) throw refused(503, `${computer.name} is offline. Reconnect it and try again.`)
  return computer
}

/** A computer whose sessions can be read for another one without opening them. */
export function referableComputer(computers: readonly ComputerSummary[], id: string): ComputerSummary {
  const computer = onlineComputer(computers, id)
  if (!computer.isLocal && !versionReadsPassively(computer.version)) {
    throw refused(409, `Update ${computer.name} to refer to its sessions.`)
  }
  return computer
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
  /** The sessions using a mention now. */
  private readonly using = new Set<string>()

  constructor(
    private readonly uploads: { uploadFile(sessionId: string, name: string, data: Buffer): Promise<SessionFileUpload> },
    private readonly grants: Pick<SessionReferenceGrants, 'grant' | 'revoke' | 'open' | 'spend'>,
    private readonly sessions: ReachableSessions,
    private readonly computerName: () => string,
    private readonly log: { error(details: object, message: string): void },
    private readonly command: () => Promise<string | undefined> = installedCommand,
  ) {}

  /** Keeps the file with the session it is for, and says there how to use the target, when that session can. */
  async store(sessionId: string, { name, text, target }: StoreSessionReferenceInput): Promise<StoredSessionReference> {
    const command = await this.command()
    const summaryOnly = target.provider !== 'copilot' ? 'Only Copilot sessions can be asked or told anything.'
      : this.sessions.route(target.computerId) === undefined ? `${this.computerName()} cannot reach ${target.computerName}.`
        : command === undefined ? `The agentic-remote command is not installed on ${this.computerName()}.`
          : undefined
    const stored = await this.uploads.uploadFile(sessionId, name, Buffer.from(text))
    // The commands run in the session's folder, not in this service's.
    const file = { ...stored, path: path.resolve(stored.path) }
    if (summaryOnly || command === undefined) return { file, summaryOnly }
    // The commands name the file, which has its path only now.
    const [program, mention] = [command, file.path].map(shellWord)
    const howTo = `## Use it

If the user's request needs something about this session that is not below, ask it. It answers from its history and is not interrupted. An answer can take over two minutes, so allow the command four. You can ask ${REFERENCE_LIMITS.asks} questions, one at a time:

    ${program} ask ${mention} 'your question'

If the user wants you to tell this session something, or to have it do something, leave it a message. It reads the message once it is free, as from you and not from the user, and can start working on it. You can leave ${REFERENCE_LIMITS.tells} messages:

    ${program} tell ${mention} 'your message'

Keep the single quotes, and write an apostrophe inside them as '\\''.

## Its record

`
    const next = `${file.path}.${randomUUID()}.tmp`
    const usable = Buffer.from(text.replace(SESSION_REFERENCE_RECORD, () => `${howTo}${SESSION_REFERENCE_RECORD}`))
    try {
      const { computerId, sessionId: targetId, title } = target
      await writeFile(next, usable, { flag: 'wx', mode: 0o600 })
      await this.grants.grant(file.path, { computerId, sessionId: targetId, title })
      await rename(next, file.path)
      return { file: { ...file, size: usable.length } }
    } catch (error) {
      await Promise.all([rm(next, { force: true }), this.grants.revoke(file.path)])
      this.log.error({ err: error }, 'A mentioned session cannot be used, since the permission could not be stored')
      return { file, summaryOnly: 'The permission to use it could not be stored.' }
    }
  }

  ask(file: string, question: string): Promise<string> {
    return this.use(file, 'asks', async ({ computerId, session, title, spend }) => {
      const left = await spend()
      const { answer, contextTrimmed } = await this.sessions.ask(computerId, session.id, question)
      return withNotes(answer, [
        contextTrimmed && `${title} is too long to read whole, so this comes from its latest messages.`,
        stateNote(title, session, contextTrimmed),
        leftNote(left, 'question'),
      ])
    }, (title) => `${title} could not answer. Try again later, or read its summary.`)
  }

  tell(file: string, message: string): Promise<string> {
    return this.use(file, 'tells', async ({ asker, computerId, session, title, spend }) => {
      const stopped = session.isOpen === false ? 'closed' : session.interruption ? 'interrupted' : undefined
      if (stopped) {
        throw new SessionReferenceError(`${title} is ${stopped}. Nothing was sent. Ask the user to reopen it first.`, 409)
      }
      const left = await spend()
      try {
        await this.sessions.send(computerId, session.id, sessionMessage(asker, message))
      } catch (error) {
        const uncertain = deliveryUncertaintyFromError(error) ?? !isForTheUser(statusOf(error))
        if (!uncertain) throw error
        this.log.error({ err: error }, 'It is not known whether a message reached a mentioned session')
        throw new SessionReferenceError(
          `${title} may or may not have your message. Do not send it again: ask the user to look there.`, 502)
      }
      return withNotes(
        `${title} has your message in its queue, and reads it once it is free. Nothing comes back here by itself.`,
        [leftNote(left, 'message')])
    }, (title) => `${title} could not be reached. Nothing was sent. Try again later.`)
  }

  /** Uses a mention for the session that holds it, one use at a time. `failed` is what is said of a failure only a log explains. */
  private async use(
    file: string,
    use: ReferenceUse,
    run: (reached: {
      asker: ReturnType<ReachableSessions['self']>; computerId: string; session: ManagedSession | SessionDetail; title: string
      /** Takes the use, once nothing is left that could refuse it. */
      spend: () => Promise<number>
    }) => Promise<string>,
    failed: (title: string) => string,
  ): Promise<string> {
    const { ownerId, target: { computerId: identity, sessionId, title } } = await this.grants.open(file, use)
    const asker = this.sessions.self(ownerId)
    if (this.using.has(asker.lineage)) {
      throw new SessionReferenceError('Your last question is still being answered. Wait for it, then try again.', 409)
    }
    this.using.add(asker.lineage)
    try {
      const computerId = this.sessions.route(identity)
      const session = computerId === undefined ? undefined
        : await this.sessions.read(computerId, sessionId, use).catch((error: unknown) => {
          if (statusOf(error) === 404) return undefined
          throw error
        })
      if (computerId === undefined || !session) {
        throw new SessionReferenceError(
          `${title} is not there any more: it was cleared or deleted, or its computer is no longer paired. ` +
          'Ask the user to mention the session again with @.', 404)
      }
      return await run({ asker, computerId, session, title, spend: () => this.grants.spend(file, use) })
    } catch (error) {
      if (error instanceof SessionReferenceError) throw error
      const status = statusOf(error)
      if (isForTheUser(status) && error instanceof Error) throw new SessionReferenceError(error.message, status)
      this.log.error({ err: error }, 'A mentioned session could not be used')
      throw new SessionReferenceError(failed(title), 502)
    } finally {
      this.using.delete(asker.lineage)
    }
  }
}
