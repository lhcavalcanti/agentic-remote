import { createReadStream } from 'node:fs'
import { open, readFile, stat } from 'node:fs/promises'
import { createInterface } from 'node:readline'
import type { FileHandle } from 'node:fs/promises'
import path from 'node:path'
import type { SessionEvent } from '@github/copilot-sdk'

function copilotHome(): string {
  return (
    process.env.COPILOT_HOME?.trim() ||
    path.join(process.env.HOME || process.cwd(), '.copilot')
  )
}

function eventLogPath(sessionId: string): string {
  return path.join(
    copilotHome(),
    'session-state',
    sessionId,
    'events.jsonl',
  )
}

type ParsedLog = {
  /** Absolute byte offset where the retained event window begins. */
  start: number
  /** Bytes of the file already folded into `events` and `remainder`. */
  consumed: number
  mtimeMs: number
  ino: number
  /** Start of the file, used to detect a rewrite that also grew the file. */
  head: Buffer
  events: SessionEvent[]
  /** Trailing bytes that do not yet form a complete line. */
  remainder: Buffer
}

const headSampleBytes = 256
const maxReadBytes = 1024 * 1024
const retainedLogBytes = 16 * 1024 * 1024
const maxCachedLogBytes = 32 * 1024 * 1024
const maxLifecycleLineBytes = maxReadBytes
const maxRetainedLifecycleEvents = 32
const foregroundLifecycleTypes = new Set<SessionEvent['type']>([
  'assistant.turn_start',
  'permission.requested',
  'permission.completed',
  'session.error',
  'assistant.turn_end',
  'session.idle',
  'abort',
  'session.shutdown',
])
const foregroundLifecycleResetTypes = new Set<SessionEvent['type']>([
  'session.start',
  'session.resume',
])
const lifecycleTypeNeedles = [
  ...foregroundLifecycleTypes,
  ...foregroundLifecycleResetTypes,
]
  .map((type) => Buffer.from(type))

/**
 * Parsed tails are retained so an appended event log costs only the appended
 * bytes instead of re-parsing the whole file on every poll. Only a handful of
 * sessions append concurrently, so the cache is bounded and evicts the least
 * recently used entry.
 */
const parsedLogs = new Map<string, ParsedLog>()
const maxCachedLogs = 16

function cacheKey(sessionId: string): string {
  return `${copilotHome()}\u0000${sessionId}`
}

function takeCached(key: string): ParsedLog | undefined {
  const cached = parsedLogs.get(key)
  if (cached) {
    parsedLogs.delete(key)
  }
  return cached
}

function storeCached(key: string, log: ParsedLog): void {
  parsedLogs.set(key, log)
  while (parsedLogs.size > maxCachedLogs) {
    const oldest = parsedLogs.keys().next()
    if (oldest.done) {
      break
    }
    parsedLogs.delete(oldest.value)
  }
}

export function forgetSessionEvents(sessionId: string): void {
  parsedLogs.delete(cacheKey(sessionId))
}

function appendLines(log: ParsedLog, chunk: Buffer): void {
  let buffer = log.remainder.length > 0
    ? Buffer.concat([log.remainder, chunk])
    : chunk
  let start = 0
  for (
    let newline = buffer.indexOf(0x0a, start);
    newline !== -1;
    newline = buffer.indexOf(0x0a, start)
  ) {
    const line = buffer.toString('utf8', start, newline).trim()
    start = newline + 1
    if (!line) {
      continue
    }
    try {
      log.events.push(JSON.parse(line) as SessionEvent)
    } catch {
      // A truncated line is skipped; the writer rewrites it as it flushes.
    }
  }
  // `subarray` would keep the whole read buffer alive, so copy the few
  // trailing bytes instead of retaining a multi-megabyte allocation.
  log.remainder =
    start < buffer.length
      ? Buffer.from(buffer.subarray(start))
      : Buffer.alloc(0)
}

async function readAt(
  handle: FileHandle,
  position: number,
  length: number,
): Promise<Buffer> {
  if (length <= 0) {
    return Buffer.alloc(0)
  }
  const buffer = Buffer.allocUnsafe(length)
  const { bytesRead } = await handle.read(buffer, 0, length, position)
  return bytesRead === length ? buffer : Buffer.from(buffer.subarray(0, bytesRead))
}

function isForegroundLifecycleEvent(event: SessionEvent): boolean {
  const record = event as SessionEvent & { agentId?: unknown }
  const data = event.data && typeof event.data === 'object'
    ? event.data as Record<string, unknown>
    : undefined
  const agentId =
    (typeof record.agentId === 'string' && record.agentId) ||
    (typeof data?.agentId === 'string' && data.agentId)
  return (
    !agentId &&
    (foregroundLifecycleTypes.has(event.type) ||
      foregroundLifecycleResetTypes.has(event.type))
  )
}

/**
 * Set on each lifecycle event the reader carries over from before its retained
 * window. Those come first; the log is contiguous from the first event without
 * it.
 */
export const CARRIED_FROM_BEFORE_WINDOW = 'carriedFromBeforeWindow'

/** Where the contiguous part of a read log begins: after the events carried over from before its window. */
export function contiguousLogStart(events: readonly SessionEvent[]): number {
  let index = 0
  while ((events[index] as Record<string, unknown> | undefined)?.[CARRIED_FROM_BEFORE_WINDOW] === true) index += 1
  return index
}

// The byte offset in its file where a read log's window begins, by the array read.
const logWindowStarts = new WeakMap<readonly SessionEvent[], number>()

/**
 * Where in the log file the window `events` were read from begins, in bytes:
 * every event logged at or after that offset is among them, after the records
 * carried from before it. Unknown for an array no reader returned.
 */
export function logWindowStart(events: readonly SessionEvent[]): number | undefined {
  return logWindowStarts.get(events)
}

/** Records where the window `events` were read from begins, as a reader does. */
export function setLogWindowStart(events: readonly SessionEvent[], start: number): void {
  logWindowStarts.set(events, start)
}

function lifecycleEvent(line: Buffer): SessionEvent | undefined {
  if (!lifecycleTypeNeedles.some((needle) => line.includes(needle))) return undefined
  try {
    const event = JSON.parse(line.toString('utf8')) as SessionEvent
    return isForegroundLifecycleEvent(event) ? event : undefined
  } catch {
    return undefined
  }
}

async function lineAlignedStart(
  handle: FileHandle,
  desired: number,
  size: number,
): Promise<number> {
  if (desired <= 0) return 0
  let position = desired
  while (position < size) {
    const chunk = await readAt(handle, position, Math.min(maxReadBytes, size - position))
    if (chunk.length === 0) return size
    const newline = chunk.indexOf(0x0a)
    if (newline !== -1) return position + newline + 1
    position += chunk.length
  }
  return size
}

async function readLifecycleEventsBefore(
  handle: FileHandle,
  end: number,
): Promise<SessionEvent[]> {
  const events: SessionEvent[] = []
  let position = 0
  let remainder = Buffer.alloc(0)
  let droppingOversizedLine = false
  while (position < end) {
    const chunk = await readAt(handle, position, Math.min(maxReadBytes, end - position))
    if (chunk.length === 0) break
    position += chunk.length
    let start = 0
    if (droppingOversizedLine) {
      const newline = chunk.indexOf(0x0a)
      if (newline === -1) continue
      start = newline + 1
      droppingOversizedLine = false
    }
    const buffer = remainder.length > 0
      ? Buffer.concat([remainder, chunk.subarray(start)])
      : chunk.subarray(start)
    let lineStart = 0
    for (
      let newline = buffer.indexOf(0x0a, lineStart);
      newline !== -1;
      newline = buffer.indexOf(0x0a, lineStart)
    ) {
      const event = lifecycleEvent(buffer.subarray(lineStart, newline))
      if (event) {
        if (foregroundLifecycleResetTypes.has(event.type)) {
          events.length = 0
        } else {
          events.push(Object.assign(event, { [CARRIED_FROM_BEFORE_WINDOW]: true }))
          if (events.length > maxRetainedLifecycleEvents) events.shift()
        }
      }
      lineStart = newline + 1
    }
    const trailing = buffer.subarray(lineStart)
    if (trailing.length > maxLifecycleLineBytes) {
      remainder = Buffer.alloc(0)
      droppingOversizedLine = true
    } else {
      remainder = Buffer.from(trailing)
    }
  }
  return events
}

// The read in flight for each log. A read takes the cached prefix for its
// duration, so one that overlapped it would find nothing cached and parse the
// whole log again; each read waits for the one before it instead.
const readsInFlight = new Map<string, Promise<unknown>>()

export async function readSessionEvents(
  sessionId: string,
): Promise<SessionEvent[]> {
  const key = cacheKey(sessionId)
  const read = (readsInFlight.get(key) ?? Promise.resolve())
    .catch(() => undefined)
    .then(() => readAppendedEvents(sessionId, key))
  readsInFlight.set(key, read)
  try {
    return await read
  } finally {
    if (readsInFlight.get(key) === read) readsInFlight.delete(key)
  }
}

async function readAppendedEvents(
  sessionId: string,
  key: string,
): Promise<SessionEvent[]> {
  const filePath = eventLogPath(sessionId)
  let size: number
  let mtimeMs: number
  let ino: number
  try {
    const metadata = await stat(filePath)
    size = metadata.size
    mtimeMs = metadata.mtimeMs
    ino = Number(metadata.ino)
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      parsedLogs.delete(key)
      return []
    }
    throw error
  }

  const cached = takeCached(key)
  const handle = await open(filePath, 'r')
  try {
    const head = await readAt(handle, 0, Math.min(headSampleBytes, size))
    // Reuse the parsed prefix only for the same file growing by appending. A
    // shrunken file was rotated, an unchanged size with a new mtime was
    // rewritten in place, and a changed head means the file was rewritten even
    // if it also grew.
    const reusable =
      cached &&
      cached.ino === ino &&
      cached.consumed <= size &&
      size - cached.start <= maxCachedLogBytes &&
      cached.head.equals(head) &&
      (cached.consumed < size || cached.mtimeMs === mtimeMs)
    let log: ParsedLog
    if (reusable) {
      log = cached
    } else {
      const start = await lineAlignedStart(
        handle,
        Math.max(0, size - retainedLogBytes),
        size,
      )
      log = {
        start,
        consumed: start,
        mtimeMs,
        ino,
        head,
        events: await readLifecycleEventsBefore(handle, start),
        remainder: Buffer.alloc(0),
      }
    }
    log.mtimeMs = mtimeMs
    log.head = head

    while (size > log.consumed) {
      const chunk = await readAt(
        handle,
        log.consumed,
        Math.min(maxReadBytes, size - log.consumed),
      )
      if (chunk.length === 0) break
      appendLines(log, chunk)
      log.consumed += chunk.length
    }

    storeCached(key, log)
    // The parsed events are cached, so hand back a copy callers cannot mutate.
    const events = [...log.events]
    // A final line with no newline yet is still returned when it already
    // parses, matching the previous whole-file read. It stays in `remainder` so
    // it is not counted twice once its newline arrives.
    const trailing = log.remainder.toString('utf8').trim()
    if (trailing) {
      try {
        events.push(JSON.parse(trailing) as SessionEvent)
      } catch {
        // Still mid-flush; it is picked up once the writer completes the line.
      }
    }
    setLogWindowStart(events, log.start)
    return events
  } finally {
    await handle.close()
  }
}

/**
 * The first event in a session's log that `matches`, read from the start of
 * the file, which a long log's retained window may not reach. Aborting
 * `signal` stops the read and rejects.
 */
export async function findFirstSessionEvent(
  sessionId: string,
  matches: (event: SessionEvent) => boolean,
  signal?: AbortSignal,
): Promise<SessionEvent | undefined> {
  signal?.throwIfAborted()
  const stream = createReadStream(eventLogPath(sessionId), { encoding: 'utf8', ...(signal ? { signal } : {}) })
  const lines = createInterface({ input: stream, crlfDelay: Infinity })
  try {
    for await (const line of lines) {
      signal?.throwIfAborted()
      let event: SessionEvent
      try {
        event = JSON.parse(line) as SessionEvent
      } catch {
        continue
      }
      if (matches(event)) return event
    }
    signal?.throwIfAborted()
    return undefined
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined
    throw error
  } finally {
    lines.close()
    stream.destroy()
  }
}

/** The size of a session's event log in bytes, 0 when there is none yet. */
export async function sessionEventLogSize(sessionId: string): Promise<number> {
  try {
    return (await stat(eventLogPath(sessionId))).size
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return 0
    throw error
  }
}

export async function sessionEventLogVersion(
  sessionId: string,
): Promise<string | undefined> {
  const filePath = path.join(
    copilotHome(),
    'session-state',
    sessionId,
    'events.jsonl',
  )
  try {
    const metadata = await stat(filePath)
    return `${metadata.size}:${metadata.mtimeMs}`
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return undefined
    }
    throw error
  }
}

export interface SessionWorkspaceMetadata {
  cwd?: string
  title?: string
  updatedAt?: string
}

function yamlScalar(value: string): string {
  const trimmed = value.trim()
  if (trimmed.startsWith('"') && trimmed.endsWith('"')) {
    try {
      return JSON.parse(trimmed) as string
    } catch {
      return trimmed.slice(1, -1)
    }
  }
  if (trimmed.startsWith("'") && trimmed.endsWith("'")) {
    return trimmed.slice(1, -1).replaceAll("''", "'")
  }
  return trimmed
}

export async function readSessionWorkspaceMetadata(
  sessionId: string,
): Promise<SessionWorkspaceMetadata | undefined> {
  const filePath = path.join(
    copilotHome(),
    'session-state',
    sessionId,
    'workspace.yaml',
  )
  try {
    const content = await readFile(filePath, 'utf8')
    const values = new Map<string, string>()
    for (const line of content.split('\n')) {
      const match = line.match(/^([a-z_]+):\s*(.*)$/)
      if (match) {
        values.set(match[1], yamlScalar(match[2]))
      }
    }
    return {
      cwd: values.get('cwd') || undefined,
      title: values.get('name') || undefined,
      updatedAt: values.get('updated_at') || undefined,
    }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return undefined
    }
    throw error
  }
}

export async function sessionWorkspaceVersion(
  sessionId: string,
): Promise<string | undefined> {
  const filePath = path.join(
    copilotHome(),
    'session-state',
    sessionId,
    'workspace.yaml',
  )
  try {
    const metadata = await stat(filePath)
    return `${metadata.size}:${metadata.mtimeMs}`
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return undefined
    }
    throw error
  }
}
