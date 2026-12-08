import { createHash } from 'node:crypto'
import type {
  BackgroundTask,
  BackgroundTasksPatch,
  ChatMessage,
  HubEvent,
  ManagedSession,
  SessionMessagesPatch,
} from '../shared/contracts.js'
import { summarizeBackgroundTask } from '../shared/background-tasks.js'
import { transcriptOf, windowTranscript } from '../shared/transcript-window.js'

/** What a browser socket needs to be told about its patch state. */
export interface PatchSocket {
  send: (payload: string) => void
  readyState: number
  /** The publication each session was last sent at, for sockets that take patches. */
  patchVersions?: Map<string, number>
  /**
   * Set on a patching socket that asked for a window: how many of a
   * session's latest messages it is sent in place of the whole transcript.
   */
  transcriptWindow?: number
  /** Where each session a windowed socket holds starts; kept by the publications. */
  windowStarts?: Map<string, number>
  /**
   * Set on a socket that asked for task changes: the task list publication
   * each session was last sent at.
   */
  taskVersions?: Map<string, number>
}

interface PublishedTask {
  summary: BackgroundTask
  /** Of the whole task, so a change its summary leaves out is still sent. */
  fingerprint: string
}

interface TaskPublication {
  version: number
  computerId: string
  sessionId: string
  lifecycleGeneration?: string
  /** By id, in list order. */
  tasks: Map<string, PublishedTask>
  runningCount: number
  supported: boolean
  hasRunningBackgroundAgent?: boolean
  /** Serialized once, for every socket sent the whole list. */
  whole?: string
}

type SessionTasksUpdated = Extract<HubEvent, { type: 'session.tasks.updated' }>

interface Publication {
  version: number
  session: ManagedSession
  lifecycleGeneration?: string
  /** Roster summaries only, so its transcript was never read. */
  unread?: true
}

/**
 * At most this many rows that changed in place before a window go with a
 * fresh one, so a browser holding older rows can update them; past it, the
 * browser lets those rows go instead.
 */
const CHANGED_BEFORE_WINDOW = 100

type SessionUpserted = Extract<HubEvent, { type: 'session.upserted' }>

function sessionKey(computerId: string, sessionId: string): string {
  return `${computerId}:${sessionId}`
}

function taskFingerprint(task: BackgroundTask): string {
  return createHash('sha1').update(JSON.stringify(task)).digest('base64')
}

function sameOrder(left: readonly string[], right: readonly string[]): boolean {
  return left.length === right.length && left.every((id, index) => id === right[index])
}

/**
 * Message fields are primitives or, like `taskCompletion`, plain objects of
 * primitives. A transcript rebuilt from the event log makes those objects
 * afresh, so they are compared by their fields rather than by identity;
 * otherwise every message after the first one breaks the shared prefix and the
 * whole rest of the transcript is resent on every change.
 */
function sameField(left: unknown, right: unknown): boolean {
  if (left === right) return true
  if (
    left === null || right === null ||
    typeof left !== 'object' || typeof right !== 'object' ||
    Array.isArray(left) || Array.isArray(right)
  ) return false
  const leftKeys = Object.keys(left)
  if (leftKeys.length !== Object.keys(right).length) return false
  return leftKeys.every((key) =>
    (left as Record<string, unknown>)[key] === (right as Record<string, unknown>)[key])
}

function sameMessage(left: ChatMessage, right: ChatMessage): boolean {
  if (left === right) return true
  const leftKeys = Object.keys(left) as (keyof ChatMessage)[]
  if (leftKeys.length !== Object.keys(right).length) return false
  for (const key of leftKeys) {
    if (!sameField(left[key], right[key])) return false
  }
  return true
}

/**
 * How a new transcript differs from the one last published: the length of
 * the prefix they share, and everything after it.
 */
export function diffMessages(
  base: readonly ChatMessage[],
  next: readonly ChatMessage[],
): { keep: number; messages: ChatMessage[] } {
  const limit = Math.min(base.length, next.length)
  let keep = 0
  while (keep < limit && sameMessage(base[keep], next[keep])) keep += 1
  return { keep, messages: next.slice(keep) }
}

/**
 * The rows in [from, before) that changed in place -- the same row, as an old
 * activity finishing is -- or nothing when rows moved there, or too many did.
 */
function changedInPlace(
  base: readonly ChatMessage[],
  next: readonly ChatMessage[],
  from: number,
  before: number,
): ChatMessage[] {
  const changed: ChatMessage[] = []
  for (let index = from; index < before; index += 1) {
    if (index >= base.length || index >= next.length || base[index].id !== next[index].id) return []
    if (sameMessage(base[index], next[index])) continue
    if (changed.length === CHANGED_BEFORE_WINDOW) return []
    changed.push(next[index])
  }
  return changed
}

/**
 * Turns session upserts into the smallest message each browser socket can
 * apply. A socket that asked for patches and holds the previous publication of
 * a session is sent only what changed; one that does not -- or never asked --
 * is sent the whole session, as before.
 *
 * A patching socket that also asked for a window is sent the latest part of a
 * session in place of the whole one, with where it starts, and patches only
 * while what changed lies inside what it holds and fits in a window. Anything
 * else -- an old activity finishing far back, a burst of new rows -- is sent
 * as a fresh window, so no frame to it grows with the transcript.
 *
 * Each payload is serialized at most once per event, however many sockets it
 * goes to. Publications are kept only while a patching socket is connected.
 */
export class SessionPublications {
  private readonly publications = new Map<string, Publication>()
  private readonly taskPublications = new Map<string, TaskPublication>()
  private readonly sockets = new Set<PatchSocket>()

  constructor(
    private readonly isCurrentPairing: (computerId: string, generation?: string) => boolean = () => true,
  ) {}

  add(socket: PatchSocket): void {
    this.sockets.add(socket)
  }

  delete(socket: PatchSocket): void {
    this.sockets.delete(socket)
    if (![...this.sockets].some((entry) => entry.patchVersions)) this.publications.clear()
    if (![...this.sockets].some((entry) => entry.taskVersions)) this.taskPublications.clear()
  }

  broadcast(event: HubEvent): void {
    if (event.type === 'session.upserted') {
      this.upsert(event)
      return
    }
    if (event.type === 'session.tasks.updated') {
      this.publishTasks(event)
      return
    }
    if (event.type === 'session.removed') {
      const key = sessionKey(event.computerId, event.sessionId)
      if (this.holdsOtherPairing(key, event.lifecycleGeneration)) return
      this.forget((candidate) => candidate === key)
    } else if (event.type === 'computer.removed') {
      this.forget((key) => {
        if (!key.startsWith(`${event.computerId}:`)) return false
        return !this.holdsOtherPairing(key, event.lifecycleGeneration)
      })
    }
    this.sendAll(JSON.stringify(event))
  }

  /**
   * A socket whose patch did not apply asked for the whole session again.
   * It is sent the latest publication, which every later patch builds on.
   */
  resync(socket: PatchSocket, computerId: string, sessionId: string): void {
    if (!socket.patchVersions || socket.readyState !== 1) return
    const key = sessionKey(computerId, sessionId)
    const current = this.publications.get(key)
    if (!current || !this.isCurrentPairing(computerId, current.lifecycleGeneration)) {
      socket.patchVersions.delete(key)
      socket.windowStarts?.delete(key)
      return
    }
    socket.patchVersions.set(key, current.version)
    if (socket.transcriptWindow !== undefined) {
      const windowed = this.windowed(current, socket.transcriptWindow)
      socket.windowStarts ??= new Map()
      socket.windowStarts.set(key, windowed.start)
      socket.send(windowed.payload)
      return
    }
    socket.send(JSON.stringify({
      type: 'session.upserted', session: current.session, patchVersion: current.version,
      lifecycleGeneration: current.lifecycleGeneration,
    }))
  }

  /**
   * A socket whose task change did not apply asked for the whole list again.
   * It is sent the latest publication, which every later change builds on.
   */
  resyncTasks(socket: PatchSocket, computerId: string, sessionId: string): void {
    if (!socket.taskVersions || socket.readyState !== 1) return
    const key = sessionKey(computerId, sessionId)
    const current = this.taskPublications.get(key)
    if (!current || !this.isCurrentPairing(computerId, current.lifecycleGeneration)) {
      socket.taskVersions.delete(key)
      return
    }
    socket.taskVersions.set(key, current.version)
    socket.send(this.wholeTasks(current))
  }

  private sendAll(payload: string): void {
    for (const socket of this.sockets) {
      if (socket.readyState === 1) socket.send(payload)
    }
  }

  private holdsOtherPairing(key: string, generation?: string): boolean {
    return generation !== undefined && [this.publications.get(key), this.taskPublications.get(key)]
      .some((entry) => entry?.lifecycleGeneration !== undefined && entry.lifecycleGeneration !== generation)
  }

  private forget(matches: (key: string) => boolean): void {
    for (const publications of [this.publications, this.taskPublications]) {
      for (const key of [...publications.keys()]) {
        if (matches(key)) publications.delete(key)
      }
    }
    for (const socket of this.sockets) {
      for (const versions of [socket.patchVersions, socket.windowStarts, socket.taskVersions]) {
        for (const key of [...(versions?.keys() ?? [])]) {
          if (matches(key)) versions!.delete(key)
        }
      }
    }
  }

  /**
   * Sends a socket that asked for task changes the summaries of a session's
   * tasks once, then only those that changed and the ids of those gone; the
   * whole list again whenever that is no larger, or the socket does not hold
   * the publication a change builds on. A task counts as changed when any of
   * it did, so a reader who opened it reads it again. Any other socket is sent
   * the event as it always was.
   */
  private publishTasks(event: SessionTasksUpdated): void {
    const key = sessionKey(event.computerId, event.sessionId)
    const asking = [...this.sockets].some((socket) => socket.taskVersions && socket.readyState === 1)
    if (!asking) this.taskPublications.clear()
    const previous = this.taskPublications.get(key)
    const current = asking ? this.taskPublication(event, previous) : undefined
    if (current) this.taskPublications.set(key, current)
    let whole: string | undefined
    let patch: string | null | undefined
    for (const socket of this.sockets) {
      if (socket.readyState !== 1) continue
      if (!socket.taskVersions) {
        whole ??= JSON.stringify(event)
        socket.send(whole)
        continue
      }
      const holds = previous !== undefined && previous.lifecycleGeneration === event.lifecycleGeneration &&
        socket.taskVersions.get(key) === previous.version
      if (holds && current === previous) continue
      socket.taskVersions.set(key, current!.version)
      if (holds) patch ??= this.taskPatch(previous!, current!)
      socket.send(holds && patch ? patch : this.wholeTasks(current!))
    }
  }

  /** The publication `event` makes, or `previous` when nothing in it changed. */
  private taskPublication(event: SessionTasksUpdated, previous: TaskPublication | undefined): TaskPublication {
    const tasks = new Map<string, PublishedTask>()
    let changed = !previous || previous.lifecycleGeneration !== event.lifecycleGeneration ||
      previous.runningCount !== event.runningCount ||
      previous.supported !== event.supported ||
      previous.hasRunningBackgroundAgent !== event.hasRunningBackgroundAgent
    for (const task of event.tasks) {
      const fingerprint = taskFingerprint(task)
      const before = previous?.tasks.get(task.id)
      if (before?.fingerprint === fingerprint) {
        tasks.set(task.id, before)
      } else {
        changed = true
        tasks.set(task.id, { summary: summarizeBackgroundTask(task), fingerprint })
      }
    }
    if (!changed && sameOrder([...tasks.keys()], [...previous!.tasks.keys()])) return previous!
    return {
      version: (previous?.version ?? 0) + 1,
      computerId: event.computerId,
      sessionId: event.sessionId,
      lifecycleGeneration: event.lifecycleGeneration,
      tasks,
      runningCount: event.runningCount,
      supported: event.supported,
      hasRunningBackgroundAgent: event.hasRunningBackgroundAgent,
    }
  }

  /**
   * What changed from `previous` to `current`, or null when the whole list is
   * no larger, or when applying the change would not give the list's order:
   * a browser puts new tasks first and keeps the rest where they were.
   */
  private taskPatch(previous: TaskPublication, current: TaskPublication): string | null {
    const tasks = [...current.tasks.values()]
      .filter((entry) => previous.tasks.get(entry.summary.id) !== entry)
      .map((entry) => entry.summary)
    const removed = [...previous.tasks.keys()].filter((id) => !current.tasks.has(id))
    if (tasks.length + removed.length >= current.tasks.size) return null
    const applied = [
      ...tasks.filter((task) => !previous.tasks.has(task.id)).map((task) => task.id),
      ...[...previous.tasks.keys()].filter((id) => current.tasks.has(id)),
    ]
    if (!sameOrder(applied, [...current.tasks.keys()])) return null
    const patch: BackgroundTasksPatch = {
      from: previous.version,
      to: current.version,
      count: current.tasks.size,
      tasks,
      removed,
    }
    return JSON.stringify({
      type: 'session.tasks.patched',
      computerId: current.computerId,
      sessionId: current.sessionId,
      lifecycleGeneration: current.lifecycleGeneration,
      runningCount: current.runningCount,
      supported: current.supported,
      hasRunningBackgroundAgent: current.hasRunningBackgroundAgent,
      patch,
    })
  }

  private wholeTasks(publication: TaskPublication): string {
    publication.whole ??= JSON.stringify({
      type: 'session.tasks.updated',
      computerId: publication.computerId,
      sessionId: publication.sessionId,
      lifecycleGeneration: publication.lifecycleGeneration,
      tasks: [...publication.tasks.values()].map((entry) => entry.summary),
      runningCount: publication.runningCount,
      supported: publication.supported,
      hasRunningBackgroundAgent: publication.hasRunningBackgroundAgent,
      summary: true,
      patchVersion: publication.version,
    })
    return publication.whole
  }

  private upsert(received: SessionUpserted): void {
    const key = sessionKey(received.session.computerId, received.session.id)
    const patching = [...this.sockets].some((socket) => socket.patchVersions && socket.readyState === 1)
    const cached = this.publications.get(key)
    const { lifecycleGeneration } = received
    const previous = cached?.lifecycleGeneration === lifecycleGeneration ? cached : undefined
    // A roster summary never read the transcript. Publishing its empty list
    // would clear what every browser shows, so the published one is kept.
    const event: SessionUpserted = received.summary && previous
      ? { type: 'session.upserted', session: { ...received.session, messages: previous.session.messages }, lifecycleGeneration }
      : received
    const version = (cached?.version ?? 0) + 1
    // Detached from the event, which other listeners also hold, so a later
    // change to it cannot alter what this socket is known to have.
    const publication: Publication | undefined = patching
      ? {
          version,
          lifecycleGeneration,
          session: { ...event.session, messages: event.session.messages.map((message) => ({ ...message })) },
          ...(received.summary && !received.session.messages.length && (!previous || previous.unread)
            ? { unread: true as const }
            : {}),
        }
      : undefined
    if (publication) {
      this.publications.set(key, publication)
    } else {
      this.publications.clear()
    }
    let full: string | undefined
    let versioned: string | undefined
    let patch: string | undefined
    let diff: { keep: number; messages: ChatMessage[] } | undefined
    const changes = () => {
      diff ??= diffMessages(previous!.session.messages, event.session.messages)
      return diff
    }
    const windows = new Map<number, { payload: string; start: number }>()
    for (const socket of this.sockets) {
      if (socket.readyState !== 1) continue
      if (!socket.patchVersions) {
        full ??= JSON.stringify(event)
        socket.send(full)
        continue
      }
      const holds = previous !== undefined && socket.patchVersions.get(key) === previous.version
      const size = socket.transcriptWindow
      socket.patchVersions.set(key, version)
      if (size === undefined) {
        if (holds) {
          patch ??= this.patch(event, previous, version, changes())
          socket.send(patch)
        } else {
          versioned ??= JSON.stringify({ ...event, patchVersion: version })
          socket.send(versioned)
        }
        continue
      }
      socket.windowStarts ??= new Map()
      if (holds && !publication!.unread) {
        const { keep, messages } = changes()
        if (keep >= (socket.windowStarts.get(key) ?? 0) && messages.length <= size) {
          patch ??= this.patch(event, previous, version, changes())
          socket.send(patch)
          continue
        }
      }
      let windowed = windows.get(size)
      if (!windowed) {
        windowed = this.windowed(publication!, size, previous && { previous, keep: changes().keep })
        windows.set(size, windowed)
      }
      socket.windowStarts.set(key, windowed.start)
      socket.send(windowed.payload)
    }
  }

  private patch(
    event: SessionUpserted,
    previous: Publication,
    version: number,
    { keep, messages: tail }: { keep: number; messages: ChatMessage[] },
  ): string {
    const { messages, ...summary } = event.session
    const patch: SessionMessagesPatch = {
      from: previous.version,
      to: version,
      keep,
      count: messages.length,
      messages: tail,
    }
    return JSON.stringify({ type: 'session.patched', session: summary, patch, lifecycleGeneration: event.lifecycleGeneration })
  }

  /**
   * A publication as a windowed socket is sent it whole: its latest messages,
   * where they start, and the rows from before them the browser draws or, when
   * it is replacing `changed.previous`, holds and must update.
   */
  private windowed(
    publication: Publication,
    size: number,
    changed?: { previous: Publication; keep: number },
  ): { payload: string; start: number } {
    const { session, version, lifecycleGeneration } = publication
    if (publication.unread) {
      // Its transcript was never read: saying it is empty would blank the
      // browser's copy, so it goes as the summary it is.
      return {
        payload: JSON.stringify({ type: 'session.upserted', session, summary: true, patchVersion: version, lifecycleGeneration }),
        start: 0,
      }
    }
    const window = windowTranscript(transcriptOf(session.messages), size)
    let carried = window.carriedMessages
    if (changed && changed.keep < window.messagesStart) {
      const updated = changedInPlace(
        changed.previous.session.messages, session.messages, changed.keep, window.messagesStart,
      ).filter((message) => !carried.includes(message))
      if (updated.length) {
        const order = new Map(session.messages.map((message, index) => [message, index]))
        carried = [...carried, ...updated].sort((left, right) => order.get(left)! - order.get(right)!)
      }
    }
    return {
      payload: JSON.stringify({
        type: 'session.upserted',
        session: { ...session, ...window, carriedMessages: carried },
        patchVersion: version,
        lifecycleGeneration,
      }),
      start: window.messagesStart,
    }
  }
}
