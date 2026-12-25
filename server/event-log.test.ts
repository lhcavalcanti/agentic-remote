import { appendFile, mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises'
import * as fs from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { filterSentMessages } from '../src/composer/composer-state.js'
import { checkedMessagesFromHistory as messagesFromHistory } from './transcript-test-helpers.js'
import {
  contiguousLogStart,
  findFirstSessionEvent,
  forgetSessionEvents,
  logWindowStart,
  readSessionEvents,
  readSessionWorkspaceMetadata,
  sessionEventLogSize,
  sessionEventLogVersion,
  sessionWorkspaceVersion,
} from './event-log.js'

const directories: string[] = []

afterEach(async () => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
  await Promise.all(
    directories.splice(0).map((directory) =>
      rm(directory, { recursive: true, force: true }),
    ),
  )
})

describe('findFirstSessionEvent', () => {
  it('finds the first matching event of a log longer than the window read', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'event-log-test-'))
    directories.push(directory)
    vi.stubEnv('COPILOT_HOME', directory)
    const sessionDirectory = path.join(directory, 'session-state', 'long-session')
    await mkdir(sessionDirectory, { recursive: true })
    const line = (event: object) => `${JSON.stringify(event)}\n`
    const filler = 'x'.repeat(1024 * 1024)
    await writeFile(path.join(sessionDirectory, 'events.jsonl'), [
      line({ id: 's1', type: 'session.start', data: {} }),
      line({ id: 'sub', type: 'user.message', data: { content: 'subagent', agentId: 'helper' } }),
      line({ id: 'u1', type: 'user.message', data: { content: 'first' } }),
      ...Array.from({ length: 18 }, (_, index) =>
        line({ id: `m${index}`, type: 'assistant.message', data: { content: filler } })),
      line({ id: 'u2', type: 'user.message', data: { content: 'later' } }),
    ].join(''))
    const prompt = (event: { type: string; data?: unknown }) => event.type === 'user.message' &&
      !(event.data as { agentId?: string }).agentId

    expect((await readSessionEvents('long-session')).some((event) => event.id === 'u1')).toBe(false)
    await expect(findFirstSessionEvent('long-session', prompt)).resolves.toMatchObject({ id: 'u1' })
    await expect(findFirstSessionEvent('long-session', (event) => event.type === 'abort')).resolves.toBeUndefined()
    await expect(findFirstSessionEvent('missing-session', prompt)).resolves.toBeUndefined()

    // An aborted scan stops reading at once.
    const scan = new AbortController()
    let read = 0
    await expect(findFirstSessionEvent('long-session', () => {
      read += 1
      scan.abort()
      return false
    }, scan.signal)).rejects.toMatchObject({ name: 'AbortError' })
    expect(read).toBe(1)
    await expect(findFirstSessionEvent('long-session', prompt, AbortSignal.abort()))
      .rejects.toMatchObject({ name: 'AbortError' })
  })
})

describe('readSessionEvents', () => {
  it('reads large logs in bounded chunks and preserves events spanning chunks', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'event-log-test-'))
    directories.push(directory)
    vi.stubEnv('COPILOT_HOME', directory)
    const sessionDirectory = path.join(directory, 'session-state', 'large-session')
    await mkdir(sessionDirectory, { recursive: true })
    const logPath = path.join(sessionDirectory, 'events.jsonl')
    const content = 'large history '.repeat(200_000)
    await writeFile(logPath, `${JSON.stringify({
      type: 'user.message',
      id: 'large-event',
      data: { content },
    })}\n{"id":"partial-event","data":`)
    const handle = await fs.open(logPath, 'r')
    const read = vi.spyOn(Object.getPrototypeOf(handle), 'read')
    await handle.close()

    const events = await readSessionEvents('large-session')

    expect(events).toHaveLength(1)
    expect(events[0]).toMatchObject({ id: 'large-event', data: { content } })
    expect(read.mock.calls.length).toBeGreaterThan(2)
    for (const call of read.mock.calls) {
      expect(call[2]).toBeLessThanOrEqual(1024 * 1024)
    }
    await appendFile(logPath, '{"content":"finished"}}\n')
    expect((await readSessionEvents('large-session')).map((event) => event.id))
      .toEqual(['large-event', 'partial-event'])
  })

  it('keeps a bounded recent window from oversized retained logs', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'event-log-test-'))
    directories.push(directory)
    vi.stubEnv('COPILOT_HOME', directory)
    const sessionDirectory = path.join(directory, 'session-state', 'oversized-session')
    await mkdir(sessionDirectory, { recursive: true })
    const logPath = path.join(sessionDirectory, 'events.jsonl')
    const content = 'x'.repeat(1024 * 1024)
    const event = (id: number) => JSON.stringify({
      type: 'assistant.message',
      id: `event-${id}`,
      data: { content },
    })
    await writeFile(
      logPath,
      `${Array.from({ length: 20 }, (_, id) => event(id)).join('\n')}\n`,
    )

    // Where the window's first event begins in the file, in bytes.
    const offsetOf = async (events: Array<{ id: string }>) => {
      const first = events[contiguousLogStart(events as never)]!.id
      const file = await fs.readFile(logPath, 'utf8')
      return file.indexOf(event(Number(first.slice('event-'.length))))
    }

    const initial = await readSessionEvents('oversized-session')

    expect(initial.some(({ id }) => id === 'event-0')).toBe(false)
    expect(initial.at(-1)?.id).toBe('event-19')
    expect(logWindowStart(initial)).toBeGreaterThan(0)
    expect(logWindowStart(initial)).toBe(await offsetOf(initial))

    await appendFile(
      logPath,
      `${Array.from({ length: 20 }, (_, offset) => event(offset + 20)).join('\n')}\n`,
    )
    const advanced = await readSessionEvents('oversized-session')

    expect(advanced.some(({ id }) => id === 'event-19')).toBe(false)
    expect(advanced.at(-1)?.id).toBe('event-39')
    // The window slid: the offset moves with it.
    expect(logWindowStart(advanced)).toBeGreaterThan(logWindowStart(initial)!)
    expect(logWindowStart(advanced)).toBe(await offsetOf(advanced))
  })

  it('preserves foreground lifecycle state before the retained window', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'event-log-test-'))
    directories.push(directory)
    vi.stubEnv('COPILOT_HOME', directory)
    const sessionDirectory = path.join(directory, 'session-state', 'active-session')
    await mkdir(sessionDirectory, { recursive: true })
    const logPath = path.join(sessionDirectory, 'events.jsonl')
    const content = 'x'.repeat(1024 * 1024)
    const filler = Array.from({ length: 20 }, (_, id) => JSON.stringify({
      type: 'assistant.message',
      id: `message-${id}`,
      data: { content },
    }))
    await writeFile(logPath, [
      JSON.stringify({ type: 'assistant.turn_start', id: 'foreground-start', data: {} }),
      JSON.stringify({
        type: 'session.idle',
        id: 'background-idle',
        agentId: 'background-agent',
        data: {},
      }),
      ...filler,
      '',
    ].join('\n'))

    const events = await readSessionEvents('active-session')

    expect(events.some(({ id }) => id === 'foreground-start')).toBe(true)
    expect(events.some(({ id }) => id === 'background-idle')).toBe(false)
    expect(events.at(-1)?.id).toBe('message-19')
    // The reader says where the contiguous tail begins, after what it carried.
    expect(events[0]?.id).toBe('foreground-start')
    expect(contiguousLogStart(events)).toBe(1)
  })

  it('drops lifecycle state from before the latest session reset', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'event-log-test-'))
    directories.push(directory)
    vi.stubEnv('COPILOT_HOME', directory)
    const sessionDirectory = path.join(directory, 'session-state', 'resumed-session')
    await mkdir(sessionDirectory, { recursive: true })
    const logPath = path.join(sessionDirectory, 'events.jsonl')
    const content = 'x'.repeat(1024 * 1024)
    await writeFile(logPath, [
      JSON.stringify({ type: 'assistant.turn_start', id: 'stale-start', data: {} }),
      JSON.stringify({ type: 'session.resume', id: 'latest-resume', data: {} }),
      ...Array.from({ length: 20 }, (_, id) => JSON.stringify({
        type: 'assistant.message',
        id: `message-${id}`,
        data: { content },
      })),
      '',
    ].join('\n'))

    const events = await readSessionEvents('resumed-session')

    expect(events.some(({ id }) => id === 'stale-start')).toBe(false)
    expect(events.at(-1)?.id).toBe('message-19')
  })

  it('bounds lifecycle events retained from before the recent window', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'event-log-test-'))
    directories.push(directory)
    vi.stubEnv('COPILOT_HOME', directory)
    const sessionDirectory = path.join(directory, 'session-state', 'lifecycle-heavy-session')
    await mkdir(sessionDirectory, { recursive: true })
    const logPath = path.join(sessionDirectory, 'events.jsonl')
    const lifecycle = Array.from({ length: 100 }, (_, id) => JSON.stringify({
      type: id % 2 === 0 ? 'assistant.turn_start' : 'session.idle',
      id: `lifecycle-${id}`,
      data: {},
    }))
    const content = 'x'.repeat(1024 * 1024)
    await writeFile(logPath, [
      ...lifecycle,
      ...Array.from({ length: 20 }, (_, id) => JSON.stringify({
        type: 'assistant.message',
        id: `message-${id}`,
        data: { content },
      })),
      '',
    ].join('\n'))

    const events = await readSessionEvents('lifecycle-heavy-session')
    const retainedLifecycle = events.filter(({ type }) =>
      type === 'assistant.turn_start' || type === 'session.idle')

    expect(retainedLifecycle).toHaveLength(32)
    expect(retainedLifecycle.at(-1)?.id).toBe('lifecycle-99')
    expect(events.at(-1)?.id).toBe('message-19')
  })

  it('stops at EOF when a large log shrinks between stat and open', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'event-log-test-'))
    directories.push(directory)
    vi.stubEnv('COPILOT_HOME', directory)
    const sessionDirectory = path.join(directory, 'session-state', 'shrinking-session')
    await mkdir(sessionDirectory, { recursive: true })
    const logPath = path.join(sessionDirectory, 'events.jsonl')
    await writeFile(logPath, ' '.repeat(2 * 1024 * 1024))
    const handle = await fs.open(logPath, 'r')
    const originalRead = handle.read
    let truncated = false
    vi.spyOn(Object.getPrototypeOf(handle), 'read').mockImplementation(async function (
      this: fs.FileHandle,
      ...args: unknown[]
    ) {
      if (!truncated) {
        await writeFile(logPath, '{"id":"remaining-event"}\n')
        truncated = true
      }
      return Reflect.apply(originalRead, this, args)
    })
    await handle.close()

    expect((await readSessionEvents('shrinking-session')).map((event) => event.id))
      .toEqual(['remaining-event'])
  })

  it('reads complete tmux events as delivered history while ignoring an in-progress final line', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'event-log-test-'))
    directories.push(directory)
    vi.stubEnv('COPILOT_HOME', directory)
    const sessionDirectory = path.join(directory, 'session-state', 'session-1')
    await mkdir(sessionDirectory, { recursive: true })
    await writeFile(
      path.join(sessionDirectory, 'events.jsonl'),
      [
        JSON.stringify({
          type: 'user.message',
          id: 'event-1',
          parentId: null,
          timestamp: '2026-07-22T00:00:00.000Z',
          data: { content: 'hello' },
        }),
        '{"type":"assistant.message"',
      ].join('\n'),
    )

    const events = await readSessionEvents('session-1')

    expect(events).toHaveLength(1)
    expect(events[0]).toMatchObject({ type: 'user.message' })
    const transcript = messagesFromHistory(events)
    expect(transcript[0]).toMatchObject({ role: 'user', deliveryConfirmed: true })
    expect(filterSentMessages(transcript, '', [], { status: 'running' })).toEqual(transcript)
    expect(await sessionEventLogVersion('session-1')).toMatch(/^\d+:\d+/)
  })

  it('reads current cwd and title from workspace metadata', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'event-log-test-'))
    directories.push(directory)
    vi.stubEnv('COPILOT_HOME', directory)
    const sessionDirectory = path.join(directory, 'session-state', 'session-1')
    await mkdir(sessionDirectory, { recursive: true })
    await writeFile(
      path.join(sessionDirectory, 'workspace.yaml'),
      [
        'id: session-1',
        'cwd: "/tmp/project with spaces"',
        "name: 'Current project'",
        'updated_at: 2026-07-26T04:00:00.000Z',
      ].join('\n'),
    )

    await expect(readSessionWorkspaceMetadata('session-1')).resolves.toEqual({
      cwd: '/tmp/project with spaces',
      title: 'Current project',
      updatedAt: '2026-07-26T04:00:00.000Z',
    })
    await expect(sessionWorkspaceVersion('session-1')).resolves.toMatch(
      /^\d+:\d+/,
    )
  })

  it('parses only appended events and completes a partial line', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'event-log-test-'))
    directories.push(directory)
    vi.stubEnv('COPILOT_HOME', directory)
    const sessionDirectory = path.join(directory, 'session-state', 'session-1')
    await mkdir(sessionDirectory, { recursive: true })
    const logPath = path.join(sessionDirectory, 'events.jsonl')
    const event = (id: string) =>
      JSON.stringify({
        type: 'user.message',
        id,
        parentId: null,
        timestamp: '2026-07-22T00:00:00.000Z',
        data: { content: `hello ${id}` },
      })

    expect(await sessionEventLogSize('session-1')).toBe(0)
    await writeFile(logPath, `${event('event-1')}\n`)
    expect(await sessionEventLogSize('session-1')).toBe(event('event-1').length + 1)
    const first = await readSessionEvents('session-1')
    expect(first).toHaveLength(1)
    expect(logWindowStart(first)).toBe(0)

    // A half-written line is withheld until its newline arrives.
    const second = event('event-2')
    await appendFile(logPath, second.slice(0, 10))
    expect(await readSessionEvents('session-1')).toHaveLength(1)

    await appendFile(logPath, `${second.slice(10)}\n${event('event-3')}\n`)
    const events = await readSessionEvents('session-1')
    expect(events.map((entry) => entry.id)).toEqual([
      'event-1',
      'event-2',
      'event-3',
    ])
    expect(logWindowStart(events)).toBe(0)
  })

  it('returns a complete final line that has no trailing newline', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'event-log-test-'))
    directories.push(directory)
    vi.stubEnv('COPILOT_HOME', directory)
    const sessionDirectory = path.join(directory, 'session-state', 'session-4')
    await mkdir(sessionDirectory, { recursive: true })
    const logPath = path.join(sessionDirectory, 'events.jsonl')
    const event = (id: string) =>
      JSON.stringify({
        type: 'user.message',
        id,
        parentId: null,
        timestamp: '2026-07-22T00:00:00.000Z',
        data: { content: 'hello' },
      })

    await writeFile(logPath, `${event('event-1')}\n${event('event-2')}`)
    expect(
      (await readSessionEvents('session-4')).map((entry) => entry.id),
    ).toEqual(['event-1', 'event-2'])

    // The same event must not be counted twice once its newline arrives.
    await appendFile(logPath, '\n')
    expect(
      (await readSessionEvents('session-4')).map((entry) => entry.id),
    ).toEqual(['event-1', 'event-2'])
  })

  it('re-reads a rotated or rewritten event log', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'event-log-test-'))
    directories.push(directory)
    vi.stubEnv('COPILOT_HOME', directory)
    const sessionDirectory = path.join(directory, 'session-state', 'session-2')
    await mkdir(sessionDirectory, { recursive: true })
    const logPath = path.join(sessionDirectory, 'events.jsonl')
    const event = (id: string) =>
      JSON.stringify({
        type: 'user.message',
        id,
        parentId: null,
        timestamp: '2026-07-22T00:00:00.000Z',
        data: { content: 'hello' },
      })

    await writeFile(logPath, `${event('event-1')}\n${event('event-2')}\n`)
    expect(await readSessionEvents('session-2')).toHaveLength(2)

    // Rotation shrinks the file, so the cached prefix must be discarded.
    await writeFile(logPath, `${event('event-9')}\n`)
    const rotated = await readSessionEvents('session-2')
    expect(rotated.map((entry) => entry.id)).toEqual(['event-9'])

    // An in-place rewrite keeps the size but changes the content.
    await writeFile(logPath, `${event('event-8')}\n`)
    const rewritten = await readSessionEvents('session-2')
    expect(rewritten.map((entry) => entry.id)).toEqual(['event-8'])

    // A rewrite that also grows the file must not reuse the cached prefix.
    await writeFile(
      logPath,
      `${event('event-a')}\n${event('event-b')}\n${event('event-c')}\n`,
    )
    const regrown = await readSessionEvents('session-2')
    expect(regrown.map((entry) => entry.id)).toEqual([
      'event-a',
      'event-b',
      'event-c',
    ])
  })

  it('forgets a cached log so a reused session id re-reads from disk', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'event-log-test-'))
    directories.push(directory)
    vi.stubEnv('COPILOT_HOME', directory)
    const sessionDirectory = path.join(directory, 'session-state', 'session-3')
    await mkdir(sessionDirectory, { recursive: true })
    const logPath = path.join(sessionDirectory, 'events.jsonl')
    await writeFile(
      logPath,
      `${JSON.stringify({
        type: 'user.message',
        id: 'event-1',
        parentId: null,
        timestamp: '2026-07-22T00:00:00.000Z',
        data: { content: 'hello' },
      })}\n`,
    )

    expect(await readSessionEvents('session-3')).toHaveLength(1)
    forgetSessionEvents('session-3')
    expect(await readSessionEvents('session-3')).toHaveLength(1)
  })

  it('lets reads that overlap share the cached parse', async () => {
    // A read that found the cache taken by another in flight parsed the whole
    // log again: a second copy of every event, for the length of a long log.
    const directory = await mkdtemp(path.join(tmpdir(), 'event-log-test-'))
    directories.push(directory)
    vi.stubEnv('COPILOT_HOME', directory)
    const sessionDirectory = path.join(directory, 'session-state', 'session-5')
    await mkdir(sessionDirectory, { recursive: true })
    const logPath = path.join(sessionDirectory, 'events.jsonl')
    const event = (id: string) =>
      `${JSON.stringify({
        type: 'user.message',
        id,
        parentId: null,
        timestamp: '2026-07-22T00:00:00.000Z',
        // Past the head sample, so the append alone is not taken for a rewrite.
        data: { content: 'hello '.repeat(60) },
      })}\n`
    await writeFile(logPath, `${event('event-1')}${event('event-2')}`)
    const [first] = await readSessionEvents('session-5')
    await appendFile(logPath, event('event-3'))

    const reads = await Promise.all([
      readSessionEvents('session-5'),
      readSessionEvents('session-5'),
      readSessionEvents('session-5'),
    ])

    for (const events of reads) {
      expect(events.map((entry) => entry.id)).toEqual(['event-1', 'event-2', 'event-3'])
      expect(events[0]).toBe(first)
    }
  })
})
