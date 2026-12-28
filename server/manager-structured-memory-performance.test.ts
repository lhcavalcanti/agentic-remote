import { createHash } from 'node:crypto'
import { mkdir, mkdtemp, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { performance } from 'node:perf_hooks'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  MANAGER_STRUCTURED_MEMORY_MAX_STORE_BYTES,
  type ManagerStructuredMemoryState,
} from '../shared/manager-structured-memory.js'
import {
  formatStructuredMemoryContext,
} from './manager-structured-memory-search.js'
import { ManagerStructuredMemoryStore } from './manager-structured-memory-store.js'

const now = () => new Date('2026-10-16T13:00:00.000Z')

// Measure synchronous work in this Vitest fork, not time off the CPU.
function cpuMs(run: () => void): number {
  const started = process.cpuUsage()
  run()
  const { user, system } = process.cpuUsage(started)
  return (user + system) / 1_000
}

// Work of the same kind as a search without any of the memory code: text
// normalisation, Set lookups over every entry, and a sort whose ties fall to
// localeCompare, as the benchmark's records all tie but for their IDs.
function calibrationLoop(size: number): () => number {
  const entries = Array.from({ length: size }, (_, index) => ({
    key: `${index.toString(16).padStart(8, '0')}-calibration`,
    tokens: new Set(`calibration entry ${index} keeps a steady cost`.split(' ')),
  }))
  return () => {
    const tokens = 'Calibration  entry 9999 STEADY'.normalize('NFKC')
      .replace(/\s+/g, ' ').toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []
    const ranked = entries.map((entry) => {
      let overlap = 0
      for (const token of tokens) if (entry.tokens.has(token)) overlap += 1
      return { key: entry.key, overlap }
    })
    ranked.sort((left, right) => right.overlap - left.overlap || left.key.localeCompare(right.key))
    return JSON.stringify(ranked.slice(0, 8)).length
  }
}

function benchmarkState(size: number): ManagerStructuredMemoryState {
  return {
    version: 1,
    revision: size,
    records: Array.from({ length: size }, (_, index) => ({
      schemaVersion: 1,
      id: `${index.toString(16).padStart(8, '0')}-aaaa-4aaa-8aaa-aaaaaaaaaaaa`,
      kind: 'preference',
      canonicalKey: `workflow preference ${index}`,
      content:
        `Keep workflow preference number ${index} concise and deterministic.`,
      scope: { type: 'user' },
      provenance: {
        origin: 'direct-user',
        requestId: `benchmark-${index}`,
        sourceDigest: createHash('sha256')
          .update(`benchmark-${index}`)
          .digest('hex'),
      },
      authority: 'direct-user',
      confidence: 1,
      createdAt: '2026-10-16T12:00:00.000Z',
      updatedAt: '2026-10-16T12:00:00.000Z',
    })),
    tombstones: [],
    audit: [],
    appliedRequests: [],
  }
}

describe('structured memory performance', () => {
  let root: string

  beforeEach(async () => {
    root = await mkdtemp(path.join(tmpdir(), 'manager-memory-performance-'))
  })

  afterEach(async () => {
    await rm(root, { recursive: true, force: true })
  })

  async function openFixture(name: string, size: number) {
    const directory = path.join(root, name)
    await mkdir(directory, { recursive: true })
    await writeFile(
      path.join(directory, 'structured-memory.json'),
      JSON.stringify(benchmarkState(size)),
      { mode: 0o600 },
    )
    const store = new ManagerStructuredMemoryStore(directory, { now })
    const startedAt = performance.now()
    await store.initialize()
    return {
      directory,
      startupMs: performance.now() - startedAt,
      store,
    }
  }

  it('keeps representative and stress retrieval plus prompt assembly within budgets of a calibration loop', async () => {
    const representative = await openFixture('representative', 1_000)
    const stress = await openFixture('stress', 10_000)
    const calibrate = calibrationLoop(10_000)
    let checksum = 0
    let assembled = 0
    const search = (store: ManagerStructuredMemoryStore) => () => {
      assembled += formatStructuredMemoryContext(store.search({
        query: 'workflow preference 9999 concise',
        scopes: [{ type: 'user' }],
      })).recordCount
    }
    const runs = [() => { checksum += calibrate() }, search(representative.store), search(stress.store)]
    for (const run of runs) run()

    // The runs alternate and each keeps its fastest CPU time: load only adds
    // time, and what slows every round slows the calibration loop as well.
    const fastest = runs.map(() => Infinity)
    for (let round = 0; round < 15; round += 1) {
      runs.forEach((run, index) => {
        fastest[index] = Math.min(fastest[index], cpuMs(run))
      })
    }
    const [calibrationMs, representativeMs, stressMs] = fastest

    expect(checksum).toBeGreaterThan(0)
    expect(assembled).toBeGreaterThan(0)
    // Measured on the dev VM (representative, stress): idle over 35 runs
    // 0.44-0.73 and 1.31-2.69, beside six busy loops over 30 runs 0.49-0.68
    // and 1.92-2.64.
    // A search made three times as slow gave 1.05-1.30 and 5.23-7.09, and the
    // deopt loop the rank tables used to fall into a stress of 6.5-7.7.
    expect(representativeMs / calibrationMs).toBeLessThanOrEqual(0.9)
    expect(stressMs / calibrationMs).toBeLessThanOrEqual(4)
  })

  it('keeps startup and memory growth bounded at the maximum record count', async () => {
    const rssBefore = process.memoryUsage().rss
    const emptyDirectory = path.join(root, 'empty')
    const emptyStore = new ManagerStructuredMemoryStore(emptyDirectory, {
      now,
    })
    const emptyStartedAt = performance.now()
    await emptyStore.initialize()
    const emptyStartupMs = performance.now() - emptyStartedAt

    const loaded = await openFixture('loaded', 10_000)
    const rssGrowth = process.memoryUsage().rss - rssBefore
    const stateSize = (await stat(
      path.join(loaded.directory, 'structured-memory.json'),
    )).size

    expect(emptyStartupMs).toBeLessThanOrEqual(100)
    expect(loaded.startupMs).toBeLessThanOrEqual(2_000)
    expect(rssGrowth).toBeLessThanOrEqual(192 * 1024 * 1024)
    expect(stateSize).toBeLessThanOrEqual(
      MANAGER_STRUCTURED_MEMORY_MAX_STORE_BYTES,
    )
  })

  it('serializes concurrent writes and repeated restart/search cycles without unbounded files', async () => {
    const fixture = await openFixture('cycles', 1_000)
    const writeStartedAt = performance.now()
    await Promise.all(Array.from({ length: 20 }, (_, index) =>
      fixture.store.remember({
        requestId: `concurrent-${index}`,
        kind: 'preference',
        canonicalKey: `concurrent preference ${index}`,
        content: `Keep concurrent workflow ${index} deterministic.`,
        scope: { type: 'user' },
        confidence: 1,
      })))
    const writeDurationMs = performance.now() - writeStartedAt
    expect(fixture.store.snapshot().records).toHaveLength(1_020)
    expect(writeDurationMs).toBeLessThanOrEqual(5_000)

    for (let index = 0; index < 10; index += 1) {
      const reopened = new ManagerStructuredMemoryStore(
        fixture.directory,
        { now },
      )
      await reopened.initialize()
      expect(reopened.search({
        query: 'concurrent workflow',
        scopes: [{ type: 'user' }],
      }).records).toHaveLength(8)
    }

    const files = await import('node:fs/promises').then(({ readdir }) =>
      readdir(fixture.directory))
    expect(files.filter((file) => file.endsWith('.pending'))).toEqual([])
    expect(files.sort()).toEqual([
      'structured-memory.backup.json',
      'structured-memory.json',
    ])
  })
})
