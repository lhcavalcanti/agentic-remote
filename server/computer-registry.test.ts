import { mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ComputerRegistry } from './computer-registry.js'

const directories: string[] = []

vi.mock(import('node:fs/promises'), async (importOriginal) => {
  const actual = await importOriginal()
  return { ...actual, rename: vi.fn(actual.rename) }
})

afterEach(async () => {
  await Promise.all(
    directories.splice(0).map((directory) =>
      rm(directory, { recursive: true, force: true }),
    ),
  )
})

describe('ComputerRegistry', () => {
  it('keeps the previous same-ID binding visible until a replacement is written', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'computer-registry-test-'))
    directories.push(directory)
    const registry = new ComputerRegistry(directory)
    await registry.initialize()
    const original = {
      id: 'peer', name: 'Old node', baseUrl: 'http://127.0.0.1:4001',
      token: 'old-token', lifecycleGeneration: 'old-generation',
    }
    const replacement = {
      ...original, baseUrl: 'http://127.0.0.1:4002', token: 'new-token', lifecycleGeneration: 'new-generation',
    }
    await registry.upsert(original)
    const obstruction = path.join(directory, 'computers.json.tmp')
    await mkdir(obstruction)
    const refused = registry.replace('peer', replacement).catch((error: unknown) => error)
    expect(registry.get('peer')).toEqual(original)
    expect(await refused).toMatchObject({ code: 'EISDIR' })
    expect(registry.get('peer')).toEqual(original)
    await rm(obstruction, { recursive: true })

    await registry.replace('peer', replacement)
    const restarted = new ComputerRegistry(directory)
    await restarted.initialize()
    expect(registry.get('peer')).toEqual(replacement)
    expect(restarted.get('peer')).toEqual(replacement)
  })

  it('serializes concurrent trust changes without resurrecting removals', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'computer-registry-test-'))
    directories.push(directory)
    const registry = new ComputerRegistry(directory)
    await registry.initialize()
    await registry.upsert({
      id: 'remove-me',
      name: 'Old node',
      baseUrl: 'http://127.0.0.1:4001',
      token: 'old-token',
      lifecycleGeneration: 'old-generation',
    })

    await Promise.all([
      registry.upsert({
        id: 'keep-me',
        name: 'New node',
        baseUrl: 'http://127.0.0.1:4002',
        token: 'new-token',
        lifecycleGeneration: 'new-generation',
      }),
      registry.remove('remove-me'),
    ])

    const reloaded = new ComputerRegistry(directory)
    await reloaded.initialize()
    expect(reloaded.list()).toEqual([
      expect.objectContaining({ id: 'keep-me' }),
    ])
  })

  it('persists a lifecycle generation while migrating a legacy pairing', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'computer-registry-test-'))
    directories.push(directory)
    await writeFile(path.join(directory, 'computers.json'), JSON.stringify({
      version: 1,
      computers: [{
        id: 'legacy-node',
        name: 'Legacy node',
        baseUrl: 'http://127.0.0.1:4001',
        token: 'legacy-token',
      }],
    }))
    const registry = new ComputerRegistry(directory, {
      randomUUID: () => 'legacy-generation',
    })

    await registry.initialize()
    const restarted = new ComputerRegistry(directory)
    await restarted.initialize()

    expect(restarted.list()[0]?.lifecycleGeneration).toBe('legacy-generation')
    expect(JSON.parse(
      await readFile(path.join(directory, 'computers.json'), 'utf8'),
    )).toMatchObject({ version: 2 })
  })

  it('does not replace legacy pairings with an empty registry if the migration rename returns ENOENT', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'computer-registry-test-'))
    directories.push(directory)
    const file = path.join(directory, 'computers.json')
    const legacy = JSON.stringify({ version: 1, computers: [{
      id: 'legacy-node', name: 'Legacy node', baseUrl: 'http://127.0.0.1:4001', token: 'synthetic-only',
    }] })
    await writeFile(file, legacy)
    vi.mocked(rename).mockRejectedValueOnce(Object.assign(new Error('Synthetic migration rename error'), { code: 'ENOENT' }))
    await expect(new ComputerRegistry(directory).initialize()).rejects.toMatchObject({ code: 'ENOENT' })
    expect(await readFile(file, 'utf8')).toBe(legacy)
  })
})
