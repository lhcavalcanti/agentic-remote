import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import path from 'node:path'
import type { LastOpenedSession, SessionOpen } from '../shared/contracts.js'

/** Bumped only when a load-breaking shape change ships. */
const STATE_VERSION = 1
/** As long as the session order's own ids may be. */
const ID_MAX_LENGTH = 200

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function isId(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && value.length <= ID_MAX_LENGTH
}

/** The open a file of this release's version holds, or none when it holds none. */
function parseRecord(parsed: unknown): LastOpenedSession | null {
  if (!isRecord(parsed)) return null
  const { version, computerId, sessionId, openedAt, open } = parsed
  if (
    version !== STATE_VERSION || !isId(computerId) || !isId(sessionId) ||
    typeof openedAt !== 'string' || !Number.isFinite(Date.parse(openedAt))
  ) {
    return null
  }
  return {
    computerId, sessionId, openedAt,
    ...(isRecord(open) && isId(open.browser) && typeof open.count === 'number'
      ? { open: { browser: open.browser, count: open.count } }
      : {}),
  }
}

/**
 * The session a reader last opened in any browser of this hub, kept in
 * `last-opened-session.json` beside, and never inside, the session order. It
 * changes on every open, and in that file each open would move the revision
 * other browsers' order changes are checked against. A release that predates
 * it never opens this file, so rolling back loses nothing else with it.
 *
 * It only chooses which session a browser opens first, so reading it never
 * fails: a missing or unreadable file is no open, and the next open replaces
 * it. A file a newer release wrote is left untouched, and opens are then kept
 * in memory only, until that release runs again.
 */
export class LastOpenedSessionStore {
  private readonly statePath: string
  private readonly now: () => number
  private last: LastOpenedSession | null = null
  private newerRelease = false
  /** Each browser's latest open, as far as this hub has run. */
  private readonly latest = new Map<string, number>()
  /** One write at a time, so two opens cannot share the temporary file. */
  private writes: Promise<unknown> = Promise.resolve()

  constructor(private readonly directory: string, options: { now?: () => number } = {}) {
    this.statePath = path.join(directory, 'last-opened-session.json')
    this.now = options.now ?? Date.now
  }

  async initialize(): Promise<void> {
    await mkdir(this.directory, { recursive: true, mode: 0o700 })
    let parsed: unknown
    try {
      parsed = JSON.parse(await readFile(this.statePath, 'utf8'))
    } catch {
      return
    }
    const version = isRecord(parsed) ? parsed.version : undefined
    if (typeof version === 'number' && version > STATE_VERSION) {
      this.newerRelease = true
      return
    }
    this.last = parseRecord(parsed)
    if (this.last?.open) this.latest.set(this.last.open.browser, this.last.open.count)
  }

  current(): LastOpenedSession | null {
    return this.last ? { ...this.last } : null
  }

  /**
   * Records an open at the hub's time, persisted before it is reported. One
   * that arrives after a later open of the same browser changes nothing.
   */
  record(computerId: string, sessionId: string, open?: SessionOpen): Promise<LastOpenedSession> {
    const next: LastOpenedSession = {
      computerId,
      sessionId,
      openedAt: new Date(this.now()).toISOString(),
      ...(open ? { open } : {}),
    }
    if (open) {
      if (open.count < (this.latest.get(open.browser) ?? 0)) {
        return this.writes.then(() => this.current() ?? next)
      }
      this.latest.set(open.browser, open.count)
    }
    const run = this.writes.then(async () => {
      if (!this.newerRelease) await this.persist(next)
      this.last = next
      return { ...next }
    })
    this.writes = run.catch(() => undefined)
    return run
  }

  private async persist(record: LastOpenedSession): Promise<void> {
    const temporary = `${this.statePath}.tmp`
    await writeFile(
      temporary,
      JSON.stringify({ version: STATE_VERSION, ...record }, null, 2),
      { mode: 0o600 },
    )
    await rename(temporary, this.statePath)
  }
}
