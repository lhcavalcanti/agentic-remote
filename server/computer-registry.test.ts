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
  it('atomically replaces a routing ID and persists its retirement in the version 2 registry', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'computer-registry-test-'))
    directories.push(directory)
    const registry = new ComputerRegistry(directory)
    await registry.initialize()
    const original = {
      id: 'peer', name: 'Old node', baseUrl: 'http://127.0.0.1:4001',
      token: 'old-token', lifecycleGeneration: 'old-generation',
    }
    const replacement = {
      ...original, id: 'fresh-routing-id', nodeId: 'peer',
      baseUrl: 'http://127.0.0.1:4002', token: 'new-token', lifecycleGeneration: 'new-generation',
    }
    await registry.upsert(original)
    const retireCatalog = vi.fn(async (publish: () => Promise<void>) => publish())
    const obstruction = path.join(directory, 'computers.json.tmp')
    await mkdir(obstruction)
    const refused = registry.replace('peer', replacement, undefined, retireCatalog).catch((error: unknown) => error)
    expect(registry.get('peer')).toEqual(original)
    expect(await refused).toMatchObject({ code: 'EISDIR' })
    expect(retireCatalog).not.toHaveBeenCalled()
    expect(registry.get('peer')).toEqual(original)
    await rm(obstruction, { recursive: true })

    await registry.replace('peer', replacement, undefined, retireCatalog)
    expect(retireCatalog).toHaveBeenCalledOnce()
    const restarted = new ComputerRegistry(directory)
    await restarted.initialize()
    expect(registry.get('peer')).toBeUndefined()
    expect(restarted.get('peer')).toBeUndefined()
    expect(restarted.get(replacement.id)).toEqual(replacement)
    expect(JSON.parse(await readFile(path.join(directory, 'computers.json'), 'utf8'))).toMatchObject({
      version: 2, retiredComputerIds: ['peer'],
    })
    await expect(restarted.upsert(original)).rejects.toMatchObject({ statusCode: 409 })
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
    expect(reloaded.isRetired('remove-me')).toBe(true)
    await reloaded.remove('unknown')
    expect(reloaded.isRetired('unknown')).toBe(false)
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

  it('detaches a historical pairing with a malformed name and remembers its valid labels', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'computer-registry-test-'))
    directories.push(directory)
    await writeFile(path.join(directory, 'computers.json'), JSON.stringify({
      version: 2,
      computers: [{
        id: 'legacy-route', nodeId: 'legacy-node', name: { unexpected: 'label' },
        baseUrl: 'http://127.0.0.1:4001', token: 'legacy-token', lifecycleGeneration: 'legacy-generation',
      }],
    }))
    const registry = new ComputerRegistry(directory)
    await registry.initialize()
    await registry.remove('legacy-route')

    const restarted = new ComputerRegistry(directory)
    await restarted.initialize()
    expect(restarted.list()).toEqual([])
    expect(restarted.wasDetached('LEGACY-ROUTE')).toBe(true)
    expect(restarted.wasDetached('legacy-node')).toBe(true)
    expect(restarted.wasDetached('[object Object]')).toBe(false)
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
