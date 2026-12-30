import { mkdtemp, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { LastOpenedSessionStore } from './last-opened-session-store.js'

const directories: string[] = []
const FILE = 'last-opened-session.json'

async function folder(): Promise<string> {
  const directory = await mkdtemp(path.join(tmpdir(), 'last-opened-session-test-'))
  directories.push(directory)
  return directory
}

async function store(directory?: string, now?: () => number) {
  const where = directory ?? await folder()
  const created = new LastOpenedSessionStore(where, now ? { now } : {})
  await created.initialize()
  return { store: created, directory: where, file: path.join(where, FILE) }
}

afterEach(async () => {
  await Promise.all(
    directories.splice(0).map((directory) => rm(directory, { recursive: true, force: true })),
  )
})

describe('LastOpenedSessionStore', () => {
  it('knows of no open before one is recorded, without writing a file for it', async () => {
    const { store: lastOpened, file } = await store()
    expect(lastOpened.current()).toBeNull()
    await expect(stat(file)).rejects.toMatchObject({ code: 'ENOENT' })
  })

  it('records the latest open in a private file of its own, at the hub time, and reloads it', async () => {
    let now = Date.parse('2026-12-05T12:00:00.000Z')
    const { store: lastOpened, directory, file } = await store(undefined, () => now)
    await lastOpened.record('hub', 'session-a')
    now += 60_000
    const recorded = await lastOpened.record('node-1', 'session-b')

    expect(recorded).toEqual({
      computerId: 'node-1', sessionId: 'session-b', openedAt: '2026-12-05T12:01:00.000Z',
    })
    expect(lastOpened.current()).toEqual(recorded)
    expect(JSON.parse(await readFile(file, 'utf8'))).toEqual({ version: 1, ...recorded })
    expect((await stat(file)).mode & 0o777).toBe(0o600)
    expect(await readdir(directory)).toEqual([FILE])

    const { store: reloaded } = await store(directory)
    expect(reloaded.current()).toEqual(recorded)
  })

  it('drops an open that arrives after a later one of its browser, whatever others opened between, across a restart', async () => {
    const { store: lastOpened, directory } = await store()
    const later = lastOpened.record('hub', 'session-b', { browser: 'home', count: 2 })
    const late = lastOpened.record('hub', 'session-a', { browser: 'home', count: 1 })
    await expect(late).resolves.toEqual(await later)

    const work = await lastOpened.record('hub', 'session-c', { browser: 'work', count: 1 })
    await expect(lastOpened.record('hub', 'session-a', { browser: 'home', count: 1 })).resolves.toEqual(work)
    expect(lastOpened.current()).toEqual(work)
    expect(work).toMatchObject({ sessionId: 'session-c', open: { browser: 'work', count: 1 } })

    const { store: reloaded } = await store(directory)
    await reloaded.record('hub', 'session-d', { browser: 'work', count: 3 })
    await reloaded.record('hub', 'session-c', { browser: 'work', count: 2 })
    expect(reloaded.current()).toMatchObject({ sessionId: 'session-d' })
  })

  it('keeps the last of several opens recorded at once', async () => {
    const { store: lastOpened, directory, file } = await store()
    await Promise.all(['a', 'b', 'c', 'd'].map((id) => lastOpened.record('hub', `session-${id}`)))

    expect(lastOpened.current()).toMatchObject({ sessionId: 'session-d' })
    expect(JSON.parse(await readFile(file, 'utf8'))).toMatchObject({ sessionId: 'session-d' })
    expect(await readdir(directory)).toEqual([FILE])
  })

  it.each([
    ['not JSON', '{"version":1,'],
    ['not a record', '["hub","session-a"]'],
    ['without a version', JSON.stringify({ computerId: 'hub', sessionId: 'session-a', openedAt: '2026-12-05T12:00:00.000Z' })],
    ['missing its session', JSON.stringify({ version: 1, computerId: 'hub', openedAt: '2026-12-05T12:00:00.000Z' })],
    ['with an empty computer', JSON.stringify({ version: 1, computerId: '', sessionId: 'session-a', openedAt: '2026-12-05T12:00:00.000Z' })],
    ['with an unreadable time', JSON.stringify({ version: 1, computerId: 'hub', sessionId: 'session-a', openedAt: 'yesterday' })],
  ])('reads a file %s as no open, and replaces it with the next one', async (_shape, content) => {
    const directory = await folder()
    await writeFile(path.join(directory, FILE), content)
    const { store: lastOpened, file } = await store(directory, () => Date.parse('2026-12-05T13:00:00.000Z'))
    expect(lastOpened.current()).toBeNull()

    await lastOpened.record('hub', 'session-b')
    expect(JSON.parse(await readFile(file, 'utf8'))).toEqual({
      version: 1, computerId: 'hub', sessionId: 'session-b', openedAt: '2026-12-05T13:00:00.000Z',
    })
  })

  it('reads a newer release\'s file as no open and never writes over it', async () => {
    const directory = await folder()
    const newer = JSON.stringify({
      version: 2, computerId: 'hub', sessionId: 'session-a', openedAt: '2026-12-05T12:00:00.000Z', device: 'phone',
    })
    await writeFile(path.join(directory, FILE), newer)
    const { store: lastOpened, file } = await store(directory)
    expect(lastOpened.current()).toBeNull()

    // Remembered while this release runs, so its browsers still agree.
    const recorded = await lastOpened.record('hub', 'session-b')
    expect(lastOpened.current()).toEqual(recorded)
    expect(await readFile(file, 'utf8')).toBe(newer)
  })
})
