import { appendFile, chmod, lstat, mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { isDeepStrictEqual } from 'node:util'
import type { AgentProvider, ManagedSession, SessionOrigin, SessionProvenance, SessionStatus } from '../shared/contracts.js'
import type {
  ManagerClientDefaults,
  ManagerAttachment,
  ManagerMessage,
  ManagerMessageSource,
  ManagerSettings,
} from '../shared/manager.js'
import { ManagerMemory } from './manager-memory.js'
import { ManagerUploads } from './manager-uploads.js'

export type { SessionOrigin } from '../shared/contracts.js'

export interface ManagerState {
  /** The SDK session holding the manager's conversation. */
  sdkSessionId?: string
  /** Exact SDK session that has received acoustically untrusted voice content. */
  voiceTaintedSdkSessionId?: string
  /** Bumped every time the conversation moves to a new SDK session. */
  generation: number
  /**
   * Every SDK session the manager has used or is about to create. Recorded
   * before creation, so none of them is ever listed as one of your sessions,
   * even if deleting a retired one failed or the hub stopped mid-creation.
   */
  knownSdkSessionIds: string[]
  /** How often each queued message has been interrupted by a restart. */
  interruptions?: Record<string, number>
  /** Things the agent learns on its next turn, such as your answer to a confirmation. */
  pendingNotes?: string[]
  /** Your choice of model and effort for Oracle; unset uses the hub default. */
  settings?: ManagerSettings
  /**
   * The model and effort the conversation in `sdkSessionId` runs on, so a
   * change of choice is put into effect even across a restart. Unset for a
   * conversation from before Oracle's settings, which ran on the hub default.
   */
  sessionRuntime?: ManagerSettings
  /** Where Oracle starts new sessions, by computer ID, as validated on that computer. */
  sessionFolders?: Record<string, string>
  /** Set only to open Oracle's sessions in a terminal; unset opens them with the Copilot SDK. */
  sessionBackend?: 'terminal'
  /** Set only when the user lets Oracle close idle sessions it started; unset asks every time. */
  sessionClosePolicy?: 'oracle-started'
  /** A model and effort that could not start; Copilot's default answers until the choice changes. */
  unavailableRuntime?: ManagerSettings
  /** The newest journal entry a completed turn has shown the agent. */
  acknowledgedJournalSeq: number
  /** Hash of the MEMORY.md the agent last saw in a prompt. */
  memoryHashShown?: string
  /** When the registry first took in the sessions that already existed. */
  baselineAt?: string
  /** The browser defaults the last message carried. */
  defaults?: ManagerClientDefaults
}

export type JournalKind = 'created' | 'status' | 'renamed' | 'replaced' | 'removed' | 'schedule-proposal'

export interface JournalDraft {
  kind: JournalKind
  computerId: string
  sessionId: string
  computerName?: string
  title?: string
  from?: string
  to?: string
  replacedBy?: string
  origin?: SessionOrigin
  proposalId?: string
  proposalOperation?: string
  proposalStatus?: string
}

export interface JournalEntry extends JournalDraft {
  seq: number
  at: string
}

export interface RegistryEntry {
  computerId: string
  sessionId: string
  title: string
  computerName?: string
  cwd?: string
  provider?: AgentProvider
  origin: SessionOrigin
  originEvidence?: 'launch' | 'discovery'
  scheduleId?: string
  scheduleRunId?: string
  /** What the session was started to do, from its first prompt. */
  task?: string
  firstSeenAt: string
  lastStatus?: SessionStatus | 'closed'
  lastSeenAt?: string
  removedAt?: string
  replacedBy?: string
}

export type ManagerRegistry = Record<string, RegistryEntry>
type ProvenanceListener = (sessions: ReadonlyArray<Pick<RegistryEntry, 'computerId' | 'sessionId'>>) => void

function projectProvenance(entry: RegistryEntry | undefined, computerId: string, sessionId: string): SessionProvenance | undefined {
  if (!entry || entry.computerId !== computerId || entry.sessionId !== sessionId) return undefined
  if (entry.origin === 'user' && entry.originEvidence !== 'launch') return undefined
  if (entry.origin === 'discovered' && entry.originEvidence !== 'discovery') return undefined
  return entry.origin === 'schedule'
    ? { origin: entry.origin, scheduleId: entry.scheduleId, scheduleRunId: entry.scheduleRunId }
    : { origin: entry.origin }
}

export function applySessionReplacement(
  registry: ManagerRegistry, computerId: string, sessionId: string, replacedBy: string, now: string,
): boolean {
  const key = registryKey(computerId, sessionId)
  const previous = registry[key]
  if (!previous || previous.computerId !== computerId || previous.sessionId !== sessionId || sessionId === replacedBy) return false
  const successorKey = registryKey(computerId, replacedBy)
  const current = registry[successorKey]
  const explicit = current && (current.origin === 'manager' || current.origin === 'schedule' ||
    (current.origin === 'user' && current.originEvidence === 'launch'))
  const retired = { ...previous, removedAt: previous.removedAt ?? now, replacedBy }
  const successor: RegistryEntry = explicit ? { ...current } : {
    ...previous, ...current, computerId, sessionId: replacedBy,
    origin: previous.origin, originEvidence: previous.originEvidence,
    scheduleId: previous.scheduleId, scheduleRunId: previous.scheduleRunId, task: previous.task,
    firstSeenAt: current?.firstSeenAt ?? now,
  }
  if (!explicit) {
    delete successor.removedAt
    delete successor.replacedBy
  }
  if (isDeepStrictEqual(previous, retired) && isDeepStrictEqual(current, successor)) return false
  registry[key] = retired
  registry[successorKey] = successor
  return true
}

export interface ManagerStoreOptions {
  now?: () => Date
  conversationKeep?: number
  journalLimit?: number
  journalKeep?: number
  tombstoneDays?: number
  tombstoneMax?: number
}

const emptyState = (): ManagerState => ({
  generation: 0,
  knownSdkSessionIds: [],
  acknowledgedJournalSeq: 0,
})

function messageSource(source: unknown): ManagerMessageSource {
  return source === 'voice' ||
    source === 'proactive' ||
    source === 'task'
    ? source
    : 'typed'
}

function storedMessage(
  message: ManagerMessage,
  previous?: ManagerMessage,
): ManagerMessage {
  const stored = structuredClone(message)
  if (stored.role !== 'user') return stored
  // Deletion stays terminal when an old queue row is replayed or recovered.
  const removedAttachmentNames = previous?.removedAttachmentNames
    ?? stored.removedAttachmentNames
    ?? (previous?.attachments?.length && !stored.attachments?.length
      ? previous.attachments.map((file) => file.name)
      : undefined)
  return {
    ...stored,
    ...(removedAttachmentNames?.length ? {
      removedAttachmentNames: [...removedAttachmentNames],
      attachments: undefined,
      state: 'cancelled' as const,
    } : {}),
    source: previous?.role === 'user'
      ? messageSource(previous.source)
      : messageSource(stored.source),
    ...(previous?.role === 'user'
      ? (previous.automatic
          ? { automatic: structuredClone(previous.automatic) }
          : { automatic: undefined })
      : {}),
  }
}

export function registryKey(computerId: string, sessionId: string): string {
  return `${computerId}:${sessionId}`
}

/**
 * The files the app keeps for the manager agent, under `<data>/manager/`.
 * Every write is serialized; JSON files are replaced atomically and the logs
 * are append-only, so a crash leaves at worst a torn last line, which loading
 * skips. A file that cannot be parsed at all is set aside, never fatal.
 */
export class ManagerStore {
  readonly memory: ManagerMemory
  private readonly uploads: ManagerUploads
  private readonly now: () => Date
  private readonly conversationKeep: number
  private readonly journalLimit: number
  private readonly journalKeep: number
  private readonly tombstoneMs: number
  private readonly tombstoneMax: number
  private current: ManagerState = emptyState()
  private conversation = new Map<string, ManagerMessage>()
  private conversationLines = 0
  private journal: JournalEntry[] = []
  private journalSeq = 0
  private proposalJournal = new Map<string, Set<string>>()
  private retainedProposals?: Set<string>
  private legacyProposalCutoff?: number
  private sessions: ManagerRegistry = {}
  private committedSessions: ManagerRegistry = {}
  private readonly provenanceListeners = new Set<ProvenanceListener>()
  private work: Promise<unknown> = Promise.resolve()

  constructor(readonly directory: string, options: ManagerStoreOptions = {}) {
    this.now = options.now ?? (() => new Date())
    this.conversationKeep = options.conversationKeep ?? 1000
    this.journalLimit = options.journalLimit ?? 4000
    this.journalKeep = options.journalKeep ?? 2000
    this.tombstoneMs = (options.tombstoneDays ?? 30) * 24 * 60 * 60 * 1000
    this.tombstoneMax = options.tombstoneMax ?? 500
    this.memory = new ManagerMemory(path.join(directory, 'memory'))
    this.uploads = new ManagerUploads(directory, this.now)
  }

  async initialize(): Promise<void> {
    await mkdir(path.join(this.directory, 'memory'), { recursive: true })
    await mkdir(path.join(this.directory, 'workspace'), { recursive: true })
    const state = await this.readJson<Partial<ManagerState>>('state.json')
    // Periodic checks were retired before any hub ran them; drop their state.
    const { proactive: _retired, ...current } = (state ?? {}) as Partial<ManagerState> & { proactive?: unknown }
    this.current = { ...emptyState(), ...current }
    if (!Array.isArray(this.current.knownSdkSessionIds)) this.current.knownSdkSessionIds = []
    await this.loadSessionRegistry()

    this.conversation = new Map()
    const conversationLines = await this.readLines<ManagerMessage>('conversation.jsonl')
    this.conversationLines = conversationLines.length
    for (const message of conversationLines) {
      if (typeof message?.id === 'string') {
        this.conversation.set(
          message.id,
          storedMessage(message, this.conversation.get(message.id)),
        )
      }
    }
    const previousAttachments = this.ownedUploads()
    this.trimConversation()
    await this.uploadsWork(() => this.uploads.cleanup(this.ownedUploads(), previousAttachments))

    this.journal = (await this.readLines<JournalEntry>('journal.jsonl'))
      .filter((entry) => Number.isInteger(entry?.seq))
    this.journalSeq = this.journal.reduce((highest, entry) => Math.max(highest, entry.seq), 0)
    let proposalJournalText: string | undefined
    try {
      proposalJournalText = await readFile(path.join(this.directory, 'proposal-journal.json'), 'utf8')
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
    }
    this.proposalJournal = new Map()
    let validProposalJournal = false
    if (proposalJournalText !== undefined) {
      try {
        const proposalJournal: unknown = JSON.parse(proposalJournalText)
        if (!proposalJournal || typeof proposalJournal !== 'object' || Array.isArray(proposalJournal) ||
          Reflect.get(proposalJournal, 'version') !== 1) throw new Error('Invalid Oracle proposal journal index')
        const proposals: unknown = Reflect.get(proposalJournal, 'proposals')
        if (!proposals || typeof proposals !== 'object' || Array.isArray(proposals)) throw new Error('Invalid Oracle proposal journal index')
        const loaded = new Map<string, Set<string>>()
        for (const [id, statuses] of Object.entries(proposals)) {
          if (!Array.isArray(statuses) || !statuses.every((status: unknown) => typeof status === 'string')) {
            throw new Error('Invalid Oracle proposal journal index')
          }
          loaded.set(id, new Set(statuses as string[]))
        }
        this.proposalJournal = loaded
        validProposalJournal = true
      } catch {
        await rename(path.join(this.directory, 'proposal-journal.json'),
          path.join(this.directory, `proposal-journal.json.corrupt-${randomUUID()}`))
        console.warn('Manager proposal-journal.json was corrupt; quarantined and using the legacy journal cutoff')
      }
    }
    // State from before the index existed may have rotated proposal statuses away. Only
    // proposals created before that loaded window are ambiguous; later ones are always new.
    const oldest = this.journal[0]
    this.legacyProposalCutoff = !validProposalJournal && oldest && oldest.seq > 1
      ? Date.parse(oldest.at)
      : undefined
  }

  /** Origin metadata does not require opening Oracle's conversation or uploads. */
  async initializeSessionRegistry(): Promise<void> {
    await this.prepareRegistryDirectory()
    await this.loadSessionRegistry()
  }

  private async loadSessionRegistry(): Promise<void> {
    this.sessions = (await this.readJson<ManagerRegistry>('sessions.json')) ?? {}
    this.committedSessions = this.sessions
  }

  recordUserSession(session: ManagedSession, assertCurrent?: () => void): Promise<void> {
    return this.recordSessionOrigin(session, 'user', assertCurrent)
  }

  recordDiscoveredSession(session: ManagedSession): Promise<void> {
    return this.recordSessionOrigin(session, 'discovered')
  }

  recordSessionReplacement(computerId: string, sessionId: string, replacedBy: string): Promise<void> {
    const key = registryKey(computerId, sessionId)
    const successorKey = registryKey(computerId, replacedBy)
    const records: ManagerRegistry = {}
    if (this.sessions[key]) records[key] = this.sessions[key]
    if (this.sessions[successorKey]) records[successorKey] = this.sessions[successorKey]
    if (!applySessionReplacement(records, computerId, sessionId, replacedBy, this.now().toISOString())) return Promise.resolve()
    return this.updateRegistry((registry) => {
      registry[key] = records[key]
      registry[successorKey] = records[successorKey]
    })
  }

  private async prepareRegistryDirectory(): Promise<void> {
    await mkdir(this.directory, { recursive: true, mode: 0o700 })
    const metadata = await lstat(this.directory)
    if (!metadata.isDirectory() || (process.getuid && metadata.uid !== process.getuid())) {
      throw new Error('Session provenance requires an owner-only real directory')
    }
    await chmod(this.directory, 0o700)
  }

  private async recordSessionOrigin(session: ManagedSession, origin: 'user' | 'discovered', assertCurrent?: () => void): Promise<void> {
    const key = registryKey(session.computerId, session.id)
    if (origin === 'discovered' && this.sessions[key]) return
    await this.prepareRegistryDirectory()
    assertCurrent?.()
    const current = this.sessions[key]
    if ((origin === 'discovered' && current) || current?.origin === 'manager' || current?.origin === 'schedule') return
    await this.updateRegistry((registry) => {
      registry[key] = {
        ...current, computerId: session.computerId, sessionId: session.id,
        title: session.title, computerName: session.computerName, cwd: session.cwd, provider: session.provider,
        origin, originEvidence: origin === 'user' ? 'launch' : 'discovery',
        firstSeenAt: current?.firstSeenAt ?? this.now().toISOString(),
        lastStatus: session.status, lastSeenAt: session.updatedAt,
      }
    })
  }

  state(): ManagerState {
    return structuredClone(this.current)
  }

  updateState(change: (state: ManagerState) => void): Promise<ManagerState> {
    return this.serialized(async () => {
      const next = structuredClone(this.current)
      change(next)
      const snapshot = structuredClone(next)
      await this.writeJson('state.json', snapshot)
      this.current = next
      return structuredClone(snapshot)
    })
  }

  messages(): ManagerMessage[] {
    return [...this.conversation.values()].map((message) => structuredClone(message))
  }

  message(id: string): ManagerMessage | undefined {
    const message = this.conversation.get(id)
    return message ? structuredClone(message) : undefined
  }

  upsertMessage(message: ManagerMessage): Promise<void> {
    return this.serialized(async () => {
      const conversation = new Map(this.conversation)
      const stored = storedMessage(message, conversation.get(message.id))
      if (stored.attachments?.length && !conversation.has(stored.id)) {
        stored.attachments = await this.uploadsWork(() => this.uploads.references(stored.attachments!.map((file) => file.id)))
      }
      conversation.set(stored.id, stored)
      const excess = conversation.size - this.conversationKeep
      if (excess > 0) {
        for (const key of [...conversation.keys()].slice(0, excess)) conversation.delete(key)
      }
      const conversationLines = this.conversationLines + 1
      const compact = conversationLines > this.conversationKeep * 4
      const lines = compact
        ? [...conversation.values()].map((entry) => JSON.stringify(entry)).join('\n') + '\n'
        : `${JSON.stringify(stored)}\n`
      if (compact) await this.writeAtomic('conversation.jsonl', lines)
      else await appendFile(path.join(this.directory, 'conversation.jsonl'), lines, 'utf8')
      const previousAttachments = this.ownedUploads()
      this.conversation = conversation
      this.conversationLines = compact ? conversation.size : conversationLines
      await this.uploadsWork(() => this.uploads.cleanup(this.ownedUploads(), previousAttachments))
    })
  }

  /** Starts an empty conversation, keeping the old log beside it. */
  resetConversation(): Promise<void> {
    const archive = `conversation-${this.now().toISOString().replaceAll(':', '-')}.jsonl`
    return this.serialized(async () => {
      await rename(
        path.join(this.directory, 'conversation.jsonl'),
        path.join(this.directory, archive),
      ).catch((error: NodeJS.ErrnoException) => {
        if (error.code !== 'ENOENT') throw error
      })
      this.conversation = new Map()
      this.conversationLines = 0
      await this.uploadsWork(() => this.uploads.cleanup(new Set(), new Set(), true))
    })
  }

  uploadFile(filename: string, data: Buffer): Promise<ManagerAttachment> {
    return this.serialized(() => this.uploadsWork(() => this.uploads.upload(filename, data)))
  }

  attachmentReferences(ids: string[]): Promise<ManagerAttachment[]> {
    return this.serialized(() => this.uploadsWork(() => this.uploads.references(ids)))
  }

  resolveAttachments(files: ManagerAttachment[]) {
    return this.serialized(() => this.uploadsWork(() => this.uploads.resolve(files)))
  }

  removeUpload(id: string): Promise<void> {
    return this.serialized(async () => {
      if (this.ownedUploads().has(id)) {
        throw Object.assign(new Error('This attachment belongs to an Oracle message.'), { statusCode: 409 })
      }
      await this.uploadsWork(async () => {
        await this.uploads.references([id])
        await this.uploads.cleanup(this.ownedUploads(), new Set([id]))
      })
    })
  }

  cleanupUploads(): Promise<void> {
    return this.serialized(() => this.uploadsWork(() => this.uploads.cleanup(this.ownedUploads())))
  }

  private uploadsWork<T>(operation: () => Promise<T>): Promise<T> {
    return operation().catch((error: unknown) => {
      if (error instanceof Error && typeof Reflect.get(error, 'statusCode') === 'number') throw error
      throw Object.assign(new Error('Oracle attachment storage is unavailable. Try again.'), { statusCode: 503 })
    })
  }

  private ownedUploads(): Set<string> {
    return new Set([...this.conversation.values()]
      .flatMap((message) => (message.attachments ?? []).map((file) => file.id)))
  }

  appendJournal(drafts: JournalDraft[]): Promise<JournalEntry[]> {
    if (!drafts.length) return Promise.resolve([])
    return this.serialized(() => this.writeJournal(drafts))
  }

  /** Receives the complete retained proposal snapshot, not an individual changed proposal. */
  appendProposalJournal(proposals: {
    entry: JournalDraft & { proposalId: string; proposalStatus: string }; createdAt: string; persistedStatus?: string
  }[]): Promise<JournalEntry[]> {
    return this.serialized(async () => {
      const retained = new Set(proposals.map(({ entry }) => entry.proposalId))
      this.retainedProposals = retained
      const fences = new Map([...this.proposalJournal]
        .filter(([id]) => retained.has(id))
        .map(([id, statuses]) => [id, new Set(statuses)]))
      const known = new Map([...fences].map(([id, statuses]) => [id, new Set(statuses)]))
      for (const entry of this.journal) {
        if (entry.proposalId && entry.proposalStatus) {
          const statuses = known.get(entry.proposalId) ?? new Set<string>()
          statuses.add(entry.proposalStatus)
          known.set(entry.proposalId, statuses)
        }
      }
      const drafts: JournalDraft[] = []
      for (const { entry, createdAt, persistedStatus } of proposals) {
        const id = entry.proposalId
        const status = entry.proposalStatus
        if (known.get(id)?.has(status)) continue
        // A legacy status already on disk before this process may have been journaled and rotated
        // away; a transition made since (such as startup expiry) is new and must be journaled.
        if (!known.has(id) && this.legacyProposalCutoff !== undefined &&
          persistedStatus === status && Date.parse(createdAt) <= this.legacyProposalCutoff) {
          fences.set(id, new Set([status]))
        } else {
          drafts.push(entry)
        }
        const statuses = known.get(id) ?? new Set<string>()
        statuses.add(status)
        known.set(id, statuses)
      }
      await this.writeProposalJournal(fences)
      const entries: JournalEntry[] = []
      const batchSize = Math.max(1, this.journalKeep)
      for (let offset = 0; offset < drafts.length; offset += batchSize) {
        entries.push(...await this.writeJournal(drafts.slice(offset, offset + batchSize)))
      }
      return entries
    })
  }

  private async writeProposalJournal(next: Map<string, Set<string>>): Promise<void> {
    const data = (proposals: Map<string, Set<string>>) => ({
      version: 1, proposals: Object.fromEntries([...proposals].map(([id, statuses]) => [id, [...statuses]])),
    })
    if (JSON.stringify(data(next)) === JSON.stringify(data(this.proposalJournal))) return
    await this.writeJson('proposal-journal.json', data(next))
    this.proposalJournal = next
  }

  private async writeJournal(drafts: JournalDraft[]): Promise<JournalEntry[]> {
    if (!drafts.length) return []
    const at = this.now().toISOString()
    let seq = this.journalSeq
    const entries = drafts.map((draft) => ({ ...draft, seq: ++seq, at }))
    const appended = [...this.journal, ...entries]
    const rotate = appended.length > this.journalLimit
    const journal = rotate ? appended.slice(-this.journalKeep) : appended
    if (rotate) {
      const fences = new Map([...this.proposalJournal].map(([id, statuses]) => [id, new Set(statuses)]))
      // Checkpoint persisted proposal statuses before rotation can remove their only durable record.
      for (const entry of this.journal) {
        if (!entry.proposalId || !entry.proposalStatus ||
          (this.retainedProposals && !this.retainedProposals.has(entry.proposalId))) continue
        const statuses = fences.get(entry.proposalId) ?? new Set<string>()
        statuses.add(entry.proposalStatus)
        fences.set(entry.proposalId, statuses)
      }
      await this.writeProposalJournal(fences)
    }
    const content = rotate
      ? journal.map((entry) => JSON.stringify(entry)).join('\n') + '\n'
      : entries.map((entry) => JSON.stringify(entry)).join('\n') + '\n'
    if (rotate) await this.writeAtomic('journal.jsonl', content)
    else await appendFile(path.join(this.directory, 'journal.jsonl'), content, 'utf8')
    this.journal = journal
    this.journalSeq = seq
    return entries.map((entry) => ({ ...entry }))
  }

  journalSince(seq: number): JournalEntry[] {
    return this.journal.filter((entry) => entry.seq > seq).map((entry) => ({ ...entry }))
  }

  latestJournalSeq(): number {
    return this.journalSeq
  }

  registry(): ManagerRegistry {
    return structuredClone(this.sessions)
  }

  sessionOrigin(computerId: string, sessionId: string): SessionOrigin | undefined {
    return this.sessions[registryKey(computerId, sessionId)]?.origin
  }

  /** UI/API projection only; Oracle policy continues to read the stored origin. */
  sessionProvenance(computerId: string, sessionId: string): SessionProvenance | undefined {
    return projectProvenance(this.sessions[registryKey(computerId, sessionId)], computerId, sessionId)
  }

  isSessionRetired(computerId: string, sessionId: string): boolean {
    const entry = this.sessions[registryKey(computerId, sessionId)]
    return Boolean(entry?.removedAt || entry?.replacedBy)
  }

  onSessionProvenanceChanged(listener: ProvenanceListener): () => void {
    this.provenanceListeners.add(listener)
    return () => { this.provenanceListeners.delete(listener) }
  }

  updateRegistry(change: (registry: ManagerRegistry) => void): Promise<void> {
    const next = structuredClone(this.sessions)
    change(next)
    this.sessions = this.pruneTombstones(next)
    const snapshot = structuredClone(this.sessions)
    return this.serialized(async () => {
      await this.writeJson('sessions.json', snapshot)
      const changed = [...new Set([...Object.keys(this.committedSessions), ...Object.keys(snapshot)])].flatMap((key) => {
        const { computerId, sessionId } = snapshot[key] ?? this.committedSessions[key]
        return isDeepStrictEqual(
          projectProvenance(this.committedSessions[key], computerId, sessionId),
          projectProvenance(snapshot[key], computerId, sessionId),
        ) ? [] : [{ computerId, sessionId }]
      })
      this.committedSessions = snapshot
      if (changed.length) for (const listener of [...this.provenanceListeners]) {
        try { listener(changed) }
        catch (error) { console.warn('Session provenance listener failed:', error) }
      }
    })
  }

  /** Settles once every write issued so far is on disk. */
  async flush(): Promise<void> {
    await this.work
  }

  private pruneTombstones(registry: ManagerRegistry): ManagerRegistry {
    const cutoff = this.now().getTime() - this.tombstoneMs
    const tombstones = Object.entries(registry)
      .filter(([, entry]) => entry.removedAt)
      .sort(([, left], [, right]) => right.removedAt!.localeCompare(left.removedAt!))
    tombstones.forEach(([key, entry], index) => {
      if (index >= this.tombstoneMax || Date.parse(entry.removedAt!) < cutoff) delete registry[key]
    })
    return registry
  }

  private trimConversation(): void {
    const excess = this.conversation.size - this.conversationKeep
    if (excess <= 0) return
    for (const key of [...this.conversation.keys()].slice(0, excess)) this.conversation.delete(key)
  }

  private async readJson<T>(name: string): Promise<T | undefined> {
    let text: string
    try {
      text = await readFile(path.join(this.directory, name), 'utf8')
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined
      // Unreadable is treated like corrupt: set aside, so the next write can
      // create it again, and started fresh, never fatal.
      console.warn(`Manager ${name} could not be read; starting without it:`, error)
      await this.setAside(name)
      return undefined
    }
    try {
      const value = JSON.parse(text) as unknown
      if (value && typeof value === 'object' && !Array.isArray(value)) return value as T
    } catch {
      // Set aside below.
    }
    console.warn(`Manager ${name} could not be parsed; starting fresh`)
    await this.setAside(name)
    return undefined
  }

  private async setAside(name: string): Promise<void> {
    const aside = `${name}.corrupt-${this.now().toISOString().replaceAll(':', '-')}`
    await rename(path.join(this.directory, name), path.join(this.directory, aside)).then(
      () => console.warn(`Moved manager ${name} to ${aside}`),
      (error: unknown) => console.warn(`Could not move manager ${name} aside:`, error),
    )
  }

  private async readLines<T>(name: string): Promise<T[]> {
    let text: string
    try {
      text = await readFile(path.join(this.directory, name), 'utf8')
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return []
      console.warn(`Manager ${name} could not be read; starting without it:`, error)
      await this.setAside(name)
      return []
    }
    const values: T[] = []
    for (const line of text.split('\n')) {
      if (!line.trim()) continue
      try {
        values.push(JSON.parse(line) as T)
      } catch {
        // A torn or damaged line is skipped; the rest of the log still counts.
      }
    }
    return values
  }

  private writeJson(name: string, value: unknown): Promise<void> {
    return this.writeAtomic(name, `${JSON.stringify(value)}\n`)
  }

  private async writeAtomic(name: string, content: string): Promise<void> {
    const target = path.join(this.directory, name)
    const temporary = `${target}.${randomUUID()}.tmp`
    await writeFile(temporary, content, { encoding: 'utf8', mode: 0o600, flag: 'wx' })
    await rename(temporary, target)
  }

  private serialized<T>(work: () => Promise<T>): Promise<T> {
    const next = this.work.then(work, work)
    this.work = next.catch((error: unknown) => {
      console.warn('Manager state write failed:', error)
    })
    return next
  }
}
