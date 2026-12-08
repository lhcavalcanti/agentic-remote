import { randomUUID } from 'node:crypto'
import { EventEmitter } from 'node:events'
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { z } from 'zod'
import type {
  KnowledgeRoot,
  SessionKnowledgeBinding,
  UpdateSessionKnowledgeRootInput,
} from '../shared/contracts.js'
import {
  knowledgeAbsolutePath,
  normalizeKnowledgeRelativePath,
} from '../shared/knowledge-path.js'

const rootSchema = z.object({
  id: z.string().min(1),
  computerId: z.string().min(1),
  computerName: z.string(),
  path: z.string().min(1),
  name: z.string(),
  createdAt: z.string().min(1),
  // Recover snapshots from builds that copied the newer catalog shape.
  lifecycleGeneration: z.string().min(1).optional(),
}).strict().transform(({ lifecycleGeneration: _embeddedPairing, ...root }) => root)

const bindingVersionSchema = z.object({
  computerId: z.string().min(1),
  sessionId: z.string().min(1),
  rootId: z.string().min(1).nullable(),
  revision: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
})

const bindingSchema = bindingVersionSchema.extend({
  root: rootSchema.optional(),
}).strict().refine(
  (binding) => binding.rootId === null
    ? binding.root === undefined
    : binding.root?.id === binding.rootId,
  'A linked Knowledge folder must retain its matching metadata',
)

const stateSchema = z.object({
  version: z.literal(1),
  bindings: z.array(bindingSchema),
}).strict().refine(
  ({ bindings }) => new Set(bindings.map(bindingKey)).size === bindings.length,
  'A session cannot have more than one Knowledge binding',
)

const recoverySchema = z.object({
  version: z.literal(1),
  previous: z.string().nullable(),
}).strict()

const pathRecordSchema = bindingVersionSchema.extend({
  rootId: z.string().min(1),
  rootPath: z.string().transform((value) =>
    normalizeKnowledgeRelativePath(value),
  ).refine((value) => value !== '.', 'A nested path record cannot name the root'),
}).strict()
const pathStateSchema = z.object({
  version: z.literal(1),
  paths: z.array(pathRecordSchema),
}).strict().refine(
  ({ paths }) =>
    new Set(paths.map(bindingRevisionKey)).size === paths.length,
  'A binding revision cannot have more than one nested Knowledge path',
)

const pairingRecordSchema = bindingVersionSchema.extend({
  ownerGeneration: z.string().min(1),
}).strict()
const pairingStateSchema = z.object({
  version: z.literal(1),
  bindings: z.array(pairingRecordSchema),
}).strict().refine(
  ({ bindings }) => new Set(bindings.map(bindingRevisionKey)).size === bindings.length,
  'A binding revision cannot have more than one owner pairing',
)

type PersistedBinding = z.infer<typeof bindingSchema>
type PersistedState = z.infer<typeof stateSchema>
type PathRecord = z.infer<typeof pathRecordSchema>
type PathState = z.infer<typeof pathStateSchema>
type PairingRecord = z.infer<typeof pairingRecordSchema>
type PairingState = z.infer<typeof pairingStateSchema>
type StoredBinding = PersistedBinding & { rootPath: string; ownerGeneration?: string }
type State = { version: 1; bindings: StoredBinding[] }
type Identity = Pick<SessionKnowledgeBinding, 'computerId' | 'sessionId'>

interface RootCatalog {
  getRoot(id: string): KnowledgeRoot | undefined
}

interface PairingPolicy {
  ownerGeneration(computerId: string): string | undefined
  isCurrent(computerId: string, generation?: string): boolean
}

interface SessionKnowledgeEvents {
  updated: [binding: SessionKnowledgeBinding]
}

function bindingKey({ computerId, sessionId }: Identity): string {
  return JSON.stringify([computerId, sessionId])
}

function bindingRevisionKey(
  { computerId, sessionId, rootId, revision }: z.infer<typeof bindingVersionSchema>,
): string {
  return JSON.stringify([computerId, sessionId, rootId, revision])
}

function persistedState(state: State): PersistedState {
  return {
    version: 1,
    bindings: state.bindings.map(({ rootPath: _rootPath, ownerGeneration: _ownerGeneration, ...binding }) =>
      binding),
  }
}

function stateWithMetadata(
  state: PersistedState,
  paths: PathState,
  pairings: PairingState,
): State {
  const generations = new Map(pairings.bindings.map((binding) =>
    [bindingRevisionKey(binding), binding.ownerGeneration]))
  return {
    version: 1,
    bindings: state.bindings.map((binding) => ({
      ...binding,
      ownerGeneration: generations.get(bindingRevisionKey(binding)),
      rootPath:
        binding.rootId === null
          ? '.'
          : paths.paths.find(
              (entry) =>
                entry.computerId === binding.computerId &&
                entry.sessionId === binding.sessionId &&
                entry.rootId === binding.rootId &&
                entry.revision === binding.revision,
            )?.rootPath || '.',
    })),
  }
}

function pathStateFor(current: State, next: State): PathState {
  const records = new Map<string, PathRecord>()
  for (const binding of [...current.bindings, ...next.bindings]) {
    if (binding.rootId === null || binding.rootPath === '.') continue
    const record: PathRecord = {
      computerId: binding.computerId,
      sessionId: binding.sessionId,
      rootId: binding.rootId,
      revision: binding.revision,
      rootPath: binding.rootPath,
    }
    records.set(bindingRevisionKey(record), record)
  }
  return { version: 1, paths: [...records.values()] }
}

function pairingStateFor(current: State, next: State): PairingState {
  const records = new Map<string, PairingRecord>()
  for (const { computerId, sessionId, rootId, revision, ownerGeneration } of [...current.bindings, ...next.bindings]) {
    if (!ownerGeneration) continue
    const record = { computerId, sessionId, rootId, revision, ownerGeneration }
    records.set(bindingRevisionKey(record), record)
  }
  return { version: 1, bindings: [...records.values()] }
}

function rollbackRoot(root: KnowledgeRoot): PersistedBinding['root'] {
  const { id, computerId, computerName, path, name, createdAt } = root
  return { id, computerId, computerName, path, name, createdAt }
}

function nextBindingRevision(previous: number): number {
  const revision = previous + 1
  if (!Number.isSafeInteger(revision)) {
    throw new SessionKnowledgeReferenceError('The Knowledge binding revision cannot advance.', 409)
  }
  return revision
}

export class SessionKnowledgeConflictError extends Error {
  readonly statusCode = 409

  constructor(readonly binding: SessionKnowledgeBinding) {
    super('This session’s Knowledge folder changed in another client. Reload its saved folder and try again.')
    this.name = 'SessionKnowledgeConflictError'
  }
}

export class SessionKnowledgeReferenceError extends Error {
  constructor(message: string, readonly statusCode = 404) {
    super(message)
    this.name = 'SessionKnowledgeReferenceError'
  }
}

export class SessionKnowledgePersistenceError extends Error {
  readonly statusCode = 503

  constructor(cause: unknown) {
    super('Could not save the session Knowledge folder. Try again.', { cause })
    this.name = 'SessionKnowledgePersistenceError'
  }
}

export class SessionKnowledgeRecoveryError extends Error {
  readonly statusCode = 503

  constructor(cause: unknown) {
    super('Session Knowledge metadata recovery could not finish. Restore writable storage and retry; no new binding was accepted.', {
      cause,
    })
    this.name = 'SessionKnowledgeRecoveryError'
  }
}

export class SessionKnowledgeStore extends EventEmitter<SessionKnowledgeEvents> {
  private readonly statePath: string
  private readonly recoveryPath: string
  private readonly pathStatePath: string
  private readonly pairingStatePath: string
  private pairingPolicy: PairingPolicy = { ownerGeneration: () => undefined, isCurrent: () => true }
  private state: State = { version: 1, bindings: [] }
  private pathState: PathState = { version: 1, paths: [] }
  private persisted: string | null = null
  private recovery?: z.infer<typeof recoverySchema>
  private unavailable?: SessionKnowledgeRecoveryError
  private writeQueue: Promise<void> = Promise.resolve()
  private initialized = false

  constructor(
    private readonly directory: string,
    private readonly catalog: RootCatalog,
  ) {
    super()
    this.statePath = path.join(directory, 'session-knowledge.json')
    this.recoveryPath = `${this.statePath}.recovery`
    this.pathStatePath = path.join(directory, 'session-knowledge-paths.json')
    this.pairingStatePath = path.join(directory, 'session-knowledge-pairings.json')
  }

  setPairingPolicy(policy: PairingPolicy): void {
    this.pairingPolicy = policy
  }

  async initialize(): Promise<void> {
    if (this.initialized) return this.recover()
    try {
      const recovery = recoverySchema.parse(JSON.parse(await readFile(this.recoveryPath, 'utf8')))
      if (recovery.previous !== null) stateSchema.parse(JSON.parse(recovery.previous))
      this.recovery = recovery
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
        throw new Error('Cannot load session Knowledge recovery metadata; the existing files were not changed.', { cause: error })
      }
    }
    if (this.recovery) await this.restore()
    try {
      const contents = await readFile(this.statePath, 'utf8')
      const state = stateSchema.parse(JSON.parse(contents))
      this.persisted = contents
      try {
        this.pathState = pathStateSchema.parse(
          JSON.parse(await readFile(this.pathStatePath, 'utf8')),
        )
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
          throw new Error(
            'Cannot load session Knowledge path metadata; the existing files were not changed.',
            { cause: error },
          )
        }
      }
      let pairings: PairingState = { version: 1, bindings: [] }
      try {
        pairings = pairingStateSchema.parse(JSON.parse(await readFile(this.pairingStatePath, 'utf8')))
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
          throw new Error('Cannot load session Knowledge pairing metadata; the existing files were not changed.', { cause: error })
        }
      }
      this.state = stateWithMetadata(state, this.pathState, pairings)
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
        throw new Error('Cannot load session Knowledge metadata; the existing file was not changed.', {
          cause: error,
        })
      }
    }
    // Merely reading an unbound session must not create a file or a link.
    this.initialized = true
  }

  get(computerId: string, sessionId: string): SessionKnowledgeBinding {
    this.requireReadable()
    return this.snapshot({ computerId, sessionId })
  }

  listBindings(): SessionKnowledgeBinding[] {
    this.requireReadable()
    return this.state.bindings.filter((binding) => this.bindingIsCurrent(binding)).map((binding) => this.snapshot(binding))
  }

  storedComputerIds(): string[] {
    this.requireReadable()
    return this.state.bindings.flatMap(({ computerId, root }) => root ? [computerId, root.computerId] : [computerId])
  }

  nextUpdateRevision(computerId: string, sessionId: string, expectedRevision: number): number {
    this.requireReadable()
    const stored = this.state.bindings.find((binding) =>
      binding.computerId === computerId && binding.sessionId === sessionId,
    )
    return nextBindingRevision(Math.max(expectedRevision, stored?.revision ?? 0))
  }

  update(
    computerId: string,
    sessionId: string,
    input: UpdateSessionKnowledgeRootInput,
    validate?: () => void,
    options: { force?: boolean; root?: KnowledgeRoot; reservedRevision?: number } = {},
  ): Promise<SessionKnowledgeBinding> {
    const identity = { computerId, sessionId }
    return this.change((next) => {
      const current = this.snapshot(identity)
      if (!Number.isSafeInteger(input.expectedRevision) || input.expectedRevision < 0) {
        throw new SessionKnowledgeReferenceError('Expected revision must be a nonnegative integer.', 400)
      }
      if (current.revision !== input.expectedRevision) {
        throw new SessionKnowledgeConflictError(current)
      }
      let rootPath: string
      try {
        rootPath = normalizeKnowledgeRelativePath(input.rootPath)
      } catch {
        throw new SessionKnowledgeReferenceError(
          'Knowledge root path must stay inside the saved folder.',
          400,
        )
      }
      if (input.rootId === null && rootPath !== '.') {
        throw new SessionKnowledgeReferenceError(
          'An unlinked session cannot retain a nested Knowledge path.',
          400,
        )
      }
      const catalogRoot =
        input.rootId === null ? undefined : this.catalog.getRoot(input.rootId)
      const root = options.root ?? catalogRoot
      if (input.rootId !== null && !root) {
        throw new SessionKnowledgeReferenceError('Knowledge root not found. Choose a saved folder again.')
      }
      if (root && root.id !== input.rootId) {
        throw new SessionKnowledgeReferenceError(
          'Knowledge root metadata does not match the selected root.',
        )
      }
      const stored = next.bindings.find(
        (binding) => bindingKey(binding) === bindingKey(identity),
      )
      const ownerGeneration = this.pairingPolicy.ownerGeneration(computerId)
      // Do not reuse the tuple of a hidden binding: both revisions must be
      // distinguishable while the sidecar and the rollback file commit.
      const minimumRevision = nextBindingRevision(stored?.revision ?? 0)
      const revision = options.reservedRevision ?? minimumRevision
      if (!Number.isSafeInteger(revision) || revision < minimumRevision) {
        throw new SessionKnowledgeConflictError(current)
      }
      if (
        !options.force &&
        stored &&
        this.bindingIsCurrent(stored) &&
        stored.ownerGeneration === ownerGeneration &&
        stored.rootId === input.rootId &&
        stored.rootPath === rootPath &&
        stored.root?.path === root?.path
      ) {
        return {
          changed: false,
          result: () => this.snapshot(identity),
        }
      }
      const binding: StoredBinding = {
        ...identity,
        rootId: input.rootId,
        rootPath,
        revision,
        ownerGeneration,
        ...(root ? { root: rollbackRoot(root) } : {}),
      }
      next.bindings = [
        ...next.bindings.filter((entry) => bindingKey(entry) !== bindingKey(identity)),
        binding,
      ]
      return { changed: true, updated: [identity], result: () => this.snapshot(identity) }
    }, () => {
      validate?.()
      if (input.rootId !== null && !this.catalog.getRoot(input.rootId)) {
        throw new SessionKnowledgeReferenceError('Knowledge root not found. Choose a saved folder again.')
      }
    })
  }

  /**
   * An ancestry is oldest first. The nearest saved predecessor wins, including
   * an explicit unlink, but an existing recipient is never overwritten.
   */
  replaceSession(
    computerId: string,
    sessionId: string,
    replacedSessionIds: readonly string[],
    validate?: () => void,
  ): Promise<SessionKnowledgeBinding> {
    const identity = { computerId, sessionId }
    const previous = new Set(replacedSessionIds.filter((id) => id !== sessionId))
    return this.change((next) => {
      const storedRecipient = next.bindings.find(
        (binding) => bindingKey(binding) === bindingKey(identity),
      )
      const recipient = storedRecipient && this.bindingIsCurrent(storedRecipient) ? storedRecipient : undefined
      const source = [...previous].reverse().map((id) => next.bindings.find(
        (binding) => binding.computerId === computerId && binding.sessionId === id && this.bindingIsCurrent(binding),
      )).find((binding) => binding !== undefined)
      const before = next.bindings.length
      next.bindings = next.bindings.filter(
        (binding) => binding.computerId !== computerId || !previous.has(binding.sessionId),
      )
      if (!recipient && source) {
        const revision = Math.max(source.revision, (storedRecipient?.revision ?? 0) + 1)
        if (!Number.isSafeInteger(revision)) {
          throw new SessionKnowledgeReferenceError('The Knowledge binding revision cannot advance.', 409)
        }
        next.bindings = next.bindings.filter((binding) => bindingKey(binding) !== bindingKey(identity))
        next.bindings.push({
          ...source, sessionId, revision, ownerGeneration: this.pairingPolicy.ownerGeneration(computerId),
        })
      }
      return {
        changed: before !== next.bindings.length || (!recipient && source !== undefined),
        updated: !recipient && source ? [identity] : [],
        result: () => this.snapshot(identity),
      }
    }, validate)
  }

  removeSession(computerId: string, sessionId: string, validate?: () => void): Promise<void> {
    return this.remove(
      (binding) => binding.computerId === computerId && binding.sessionId === sessionId,
      validate,
    )
  }

  removeComputer(computerId: string, retiredOnly = false): Promise<void> {
    return this.remove((binding) => binding.computerId === computerId &&
      (!retiredOnly || !this.bindingIsCurrent(binding)))
  }

  /** Called only after the shared catalog's removal has persisted. */
  refreshAvailability(rootIds: readonly string[]): Promise<void> {
    const roots = new Set(rootIds)
    const task = this.writeQueue.then(() => {
      this.requireReadable()
      for (const binding of this.state.bindings) {
        if (binding.rootId !== null && roots.has(binding.rootId) && this.bindingIsCurrent(binding)) {
          this.emit('updated', this.snapshot(binding))
        }
      }
    })
    this.writeQueue = task.catch(() => undefined)
    return task
  }

  flush(): Promise<void> {
    return this.writeQueue
  }

  recover(): Promise<void> {
    const task = this.writeQueue.then(async () => {
      if (this.unavailable) await this.restore()
    })
    this.writeQueue = task.catch(() => undefined)
    return task
  }

  private remove(matches: (binding: StoredBinding) => boolean, validate?: () => void): Promise<void> {
    return this.change((next) => {
      const before = next.bindings.length
      next.bindings = next.bindings.filter((binding) => !matches(binding))
      return { changed: before !== next.bindings.length, result: () => undefined }
    }, validate)
  }

  private snapshot(identity: Identity): SessionKnowledgeBinding {
    const stored = this.state.bindings.find(
      (binding) => bindingKey(binding) === bindingKey(identity) && this.bindingIsCurrent(binding),
    )
    if (!stored) return Object.freeze({
      computerId: identity.computerId,
      sessionId: identity.sessionId,
      rootId: null,
      rootPath: '.',
      knowledgeBasePath: null,
      revision: 0,
      available: false,
    })
    const { ownerGeneration: _ownerGeneration, ...binding } = structuredClone(stored)
    if (binding.root) Object.freeze(binding.root)
    return Object.freeze({
      ...binding,
      knowledgeBasePath: binding.root ? knowledgeAbsolutePath(binding.root.path, binding.rootPath) : null,
      available: binding.rootId !== null && this.catalog.getRoot(binding.rootId) !== undefined,
    })
  }

  private bindingIsCurrent(binding: StoredBinding): boolean {
    return this.pairingPolicy.isCurrent(binding.computerId, binding.ownerGeneration)
  }

  private change<TResult>(
    mutate: (next: State) => {
      changed: boolean
      updated?: Identity[]
      result: () => TResult
    },
    validate?: () => void,
  ): Promise<TResult> {
    const task = this.writeQueue.then(async () => {
      this.requireInitialized()
      if (this.unavailable) await this.restore()
      validate?.()
      const next = structuredClone(this.state)
      const mutation = mutate(next)
      if (mutation.changed) {
        const paths = pathStateFor(this.state, next)
        await this.persist(next, paths, validate)
        this.state = next
        this.pathState = paths
        // Persistence already checked the guard after rename. A later
        // retirement can suppress delivery, but cannot reject that commit.
        let current = true
        try {
          validate?.()
        } catch {
          current = false
        }
        if (current) {
          for (const identity of mutation.updated ?? []) {
            this.emit('updated', this.snapshot(identity))
          }
        }
      }
      return mutation.result()
    })
    this.writeQueue = task.then(() => undefined, () => undefined)
    return task
  }

  private async persist(
    state: State,
    paths: PathState,
    validate?: () => void,
  ): Promise<void> {
    const pending = `${this.statePath}.${randomUUID()}.pending`
    const pendingRecovery = `${this.recoveryPath}.${randomUUID()}.pending`
    const contents = JSON.stringify(persistedState(state))
    try {
      await mkdir(this.directory, { recursive: true, mode: 0o700 })
      await this.persistCompanion(this.pathStatePath, paths.paths.length ? paths : undefined)
      const pairings = pairingStateFor(this.state, state)
      await this.persistCompanion(this.pairingStatePath, pairings.bindings.length ? pairings : undefined)
      validate?.()
      await writeFile(pending, contents, { mode: 0o600, flag: 'wx' })
      validate?.()
      const recovery: z.infer<typeof recoverySchema> = { version: 1, previous: this.persisted }
      await writeFile(pendingRecovery, JSON.stringify(recovery), { mode: 0o600, flag: 'wx' })
      validate?.()
      // Startup only reads the published journal, never a partially written
      // temporary file left by an interrupted process.
      await rename(pendingRecovery, this.recoveryPath)
      this.recovery = recovery
      validate?.()
      await rename(pending, this.statePath)
      // This is the guarded commit point. Keep both queue ownership and the
      // durable undo record until validation and finalization have succeeded.
      validate?.()
      await rm(this.recoveryPath)
      this.recovery = undefined
      this.persisted = contents
    } catch (error) {
      await rm(pending, { force: true }).catch(() => undefined)
      await rm(pendingRecovery, { force: true }).catch(() => undefined)
      if (this.recovery) {
        try {
          await this.restore()
        } catch (recoveryError) {
          this.unavailable = new SessionKnowledgeRecoveryError(new AggregateError([error, recoveryError]))
          throw this.unavailable
        }
      }
      if (error instanceof SessionKnowledgeReferenceError) throw error
      throw new SessionKnowledgePersistenceError(error)
    }
  }

  private async persistCompanion(file: string, metadata?: PathState | PairingState): Promise<void> {
    if (!metadata) {
      await rm(file, { force: true })
      return
    }
    const pending = `${file}.${randomUUID()}.pending`
    try {
      await writeFile(pending, JSON.stringify(metadata), {
        mode: 0o600,
        flag: 'wx',
      })
      await rename(pending, file)
    } catch (error) {
      await rm(pending, { force: true }).catch(() => undefined)
      throw error
    }
  }

  private async restore(): Promise<void> {
    if (!this.recovery) return
    const pending = `${this.statePath}.${randomUUID()}.pending`
    try {
      if (this.recovery.previous === null) {
        await rm(this.statePath, { force: true })
      } else {
        await writeFile(pending, this.recovery.previous, { mode: 0o600, flag: 'wx' })
        await rename(pending, this.statePath)
      }
      await rm(this.recoveryPath, { force: true })
      this.recovery = undefined
      this.unavailable = undefined
    } catch (error) {
      await rm(pending, { force: true }).catch(() => undefined)
      this.unavailable = new SessionKnowledgeRecoveryError(error)
      throw this.unavailable
    }
  }

  private requireReadable(): void {
    this.requireInitialized()
    if (this.unavailable) throw this.unavailable
  }

  private requireInitialized(): void {
    if (!this.initialized) throw new Error('Session Knowledge store is not initialized')
  }
}
