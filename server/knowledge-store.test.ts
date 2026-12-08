import {
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rm,
  rmdir,
  stat,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { KnowledgeStore } from './knowledge-store.js'

const directories: string[] = []

afterEach(async () => {
  await Promise.all(
    directories.splice(0).map((directory) =>
      rm(directory, { recursive: true, force: true }),
    ),
  )
})

async function temporaryDirectory(): Promise<string> {
  const directory = await mkdtemp(path.join(tmpdir(), 'knowledge-test-'))
  directories.push(directory)
  return directory
}

describe('KnowledgeStore', () => {
  it('persists unique roots privately and removes them', async () => {
    const directory = await temporaryDirectory()
    const store = new KnowledgeStore(directory)
    await store.initialize()
    expect(await readdir(directory)).toEqual(['knowledge.json'])
    const input = {
      computerId: 'computer',
      computerName: 'development',
      path: '/home/user/notes',
      name: 'notes',
    }

    const first = await store.addRoot(input)
    const duplicate = await store.addRoot(input)

    expect(duplicate.id).toBe(first.id)
    expect(store.listRoots()).toHaveLength(1)
    expect((await stat(path.join(directory, 'knowledge.json'))).mode & 0o777).toBe(
      0o600,
    )

    const restored = new KnowledgeStore(directory)
    await restored.initialize()
    expect(restored.listRoots()).toEqual([first])
    expect(restored.getRoot(first.id)).toEqual(first)
    await expect(restored.removeRoot(first.id)).resolves.toBe(true)
    await expect(restored.removeRoot(first.id)).resolves.toBe(false)
  })

  it('writes rollback-readable roots and restores their pins from private metadata', async () => {
    const directory = await temporaryDirectory()
    const store = new KnowledgeStore(directory)
    await store.initialize()
    const owner = { computerId: 'fresh-route', computerName: 'development', lifecycleGeneration: 'pairing' }
    const catalogRoot = await store.addRoot({ ...owner, path: '/home/user/notes', name: 'notes' })
    const confinedRoot = await store.reserveRoot({
      ...owner, path: '/home/user/project/notes', name: 'confined notes',
    }, { confinementPath: '/home/user/project' })
    await confinedRoot.finalize()

    const catalog = JSON.parse(await readFile(path.join(directory, 'knowledge.json'), 'utf8'))
    const metadata = JSON.parse(await readFile(path.join(directory, 'knowledge-confined.json'), 'utf8'))
    expect(catalog.roots[0]).not.toHaveProperty('lifecycleGeneration')
    expect(metadata.roots[0]).not.toHaveProperty('lifecycleGeneration')

    const restored = new KnowledgeStore(directory)
    await restored.initialize()
    expect(restored.getRoot(catalogRoot.id)).toEqual(catalogRoot)
    expect(restored.getRoot(confinedRoot.root.id)).toEqual(confinedRoot.root)
  })

  it('persists the read confinement of a session-created root', async () => {
    const directory = await temporaryDirectory()
    const store = new KnowledgeStore(directory)
    await store.initialize()
    const reservation = await store.reserveRoot({
      computerId: 'computer',
      computerName: 'development',
      path: '/home/user/project/knowledge',
      name: 'knowledge',
    }, {
      confinementPath: '/home/user/project',
    })
    await reservation.finalize()

    expect(store.getRootConfinement(reservation.root.id)).toBe(
      '/home/user/project',
    )
    const restored = new KnowledgeStore(directory)
    await restored.initialize()
    expect(restored.getRootConfinement(reservation.root.id)).toBe(
      '/home/user/project',
    )
  })

  it('rejects a confinement claim whose binding revision cannot advance', async () => {
    const directory = await temporaryDirectory()
    const store = new KnowledgeStore(directory)
    await store.initialize()

    await expect(store.reserveRoot({
      computerId: 'computer',
      computerName: 'development',
      path: '/home/user/project/knowledge',
      name: 'knowledge',
    }, {
      confinementPath: '/home/user/project',
      binding: {
        computerId: 'computer',
        sessionId: 'session',
        expectedRevision: Number.MAX_SAFE_INTEGER,
      },
    })).rejects.toThrow('cannot advance')
    expect(store.listRoots()).toEqual([])
  })

  it('rolls back a confinement added to an existing root when binding fails', async () => {
    const directory = await temporaryDirectory()
    const store = new KnowledgeStore(directory)
    await store.initialize()
    const existing = await store.addRoot({
      computerId: 'computer',
      computerName: 'development',
      path: '/home/user/project/knowledge',
      name: 'knowledge',
    })

    const reservation = await store.reserveRoot({
      computerId: 'computer',
      computerName: 'development',
      path: '/home/user/project/knowledge',
      name: 'knowledge',
    }, {
      confinementPath: '/home/user/project',
      binding: {
        computerId: 'computer',
        sessionId: 'session',
        expectedRevision: 0,
      },
    })
    expect(store.getRootConfinement(existing.id)).toBe('/home/user/project')

    await expect(reservation.rollback()).resolves.toBe(false)
    expect(store.getRoot(existing.id)).toEqual(existing)
    expect(store.getRootConfinement(existing.id)).toBeUndefined()
  })

  it('rolls back an uncommitted existing-root confinement after restart', async () => {
    const directory = await temporaryDirectory()
    const store = new KnowledgeStore(directory)
    await store.initialize()
    const existing = await store.addRoot({
      computerId: 'computer',
      computerName: 'development',
      path: '/home/user/project/knowledge',
      name: 'knowledge',
    })
    await store.reserveRoot({
      computerId: 'computer',
      computerName: 'development',
      path: '/home/user/project/knowledge',
      name: 'knowledge',
    }, {
      confinementPath: '/home/user/project',
      binding: {
        computerId: 'computer',
        sessionId: 'session',
        expectedRevision: 0,
      },
    })

    const restored = new KnowledgeStore(directory)
    await restored.initialize()
    await restored.recoverProvisionalRoots([])

    expect(restored.getRoot(existing.id)).toEqual(existing)
    expect(restored.getRootConfinement(existing.id)).toBeUndefined()
  })

  it('finalizes a committed existing-root confinement after restart', async () => {
    const directory = await temporaryDirectory()
    const store = new KnowledgeStore(directory)
    await store.initialize()
    const existing = await store.addRoot({
      computerId: 'computer',
      computerName: 'development',
      path: '/home/user/project/knowledge',
      name: 'knowledge',
    })
    await store.reserveRoot({
      computerId: 'computer',
      computerName: 'development',
      path: '/home/user/project/knowledge',
      name: 'knowledge',
    }, {
      confinementPath: '/home/user/project',
      binding: {
        computerId: 'computer',
        sessionId: 'session',
        expectedRevision: 0,
      },
    })

    const restored = new KnowledgeStore(directory)
    await restored.initialize()
    await restored.recoverProvisionalRoots([{
      computerId: 'computer',
      sessionId: 'session',
      rootId: existing.id,
      rootPath: '.',
      revision: 1,
    }])

    expect(restored.getRootConfinement(existing.id)).toBe(
      '/home/user/project',
    )
    const finalRestart = new KnowledgeStore(directory)
    await finalRestart.initialize()
    await finalRestart.recoverProvisionalRoots([])
    expect(finalRestart.getRootConfinement(existing.id)).toBe(
      '/home/user/project',
    )
  })

  it('does not recover confinement from the pre-update binding revision', async () => {
    const directory = await temporaryDirectory()
    const store = new KnowledgeStore(directory)
    await store.initialize()
    const existing = await store.addRoot({
      computerId: 'computer',
      computerName: 'development',
      path: '/home/user/project/knowledge',
      name: 'knowledge',
    })
    await store.reserveRoot({
      computerId: 'computer',
      computerName: 'development',
      path: '/home/user/project/knowledge',
      name: 'knowledge',
    }, {
      confinementPath: '/home/user/project',
      binding: {
        computerId: 'computer',
        sessionId: 'session',
        expectedRevision: 0,
      },
    })

    const restored = new KnowledgeStore(directory)
    await restored.initialize()
    await restored.recoverProvisionalRoots([{
      computerId: 'computer',
      sessionId: 'session',
      rootId: existing.id,
      rootPath: '.',
      revision: 0,
    }])

    expect(restored.getRootConfinement(existing.id)).toBeUndefined()
  })

  it('does not recover path-mode confinement from a nested root binding', async () => {
    const directory = await temporaryDirectory()
    const store = new KnowledgeStore(directory)
    await store.initialize()
    const existing = await store.addRoot({
      computerId: 'computer',
      computerName: 'development',
      path: '/home/user/project/knowledge',
      name: 'knowledge',
    })
    await store.reserveRoot({
      computerId: 'computer',
      computerName: 'development',
      path: '/home/user/project/knowledge',
      name: 'knowledge',
    }, {
      confinementPath: '/home/user/project',
      binding: {
        computerId: 'computer',
        sessionId: 'session',
        expectedRevision: 0,
      },
    })

    const restored = new KnowledgeStore(directory)
    await restored.initialize()
    await restored.recoverProvisionalRoots([{
      computerId: 'computer',
      sessionId: 'session',
      rootId: existing.id,
      rootPath: 'docs',
      revision: 1,
    }])

    expect(restored.getRootConfinement(existing.id)).toBeUndefined()
  })

  it('does not let a duplicate-root reservation finalize another claim', async () => {
    const directory = await temporaryDirectory()
    const store = new KnowledgeStore(directory)
    await store.initialize()
    const input = {
      computerId: 'computer',
      computerName: 'development',
      path: '/home/user/project/knowledge',
      name: 'knowledge',
    }
    await store.addRoot(input)
    const pathReservation = await store.reserveRoot(input, {
      confinementPath: '/home/user/project',
      binding: {
        computerId: 'computer',
        sessionId: 'session',
        expectedRevision: 0,
      },
    })
    const duplicateRoot = await store.reserveRoot(input)

    await expect(duplicateRoot.finalize()).resolves.toBe(true)
    await expect(pathReservation.rollback()).resolves.toBe(false)

    expect(
      store.getRootConfinement(pathReservation.root.id),
    ).toBeUndefined()
  })

  it('requires each concurrent confinement claim to commit its binding', async () => {
    const directory = await temporaryDirectory()
    const store = new KnowledgeStore(directory)
    await store.initialize()
    const input = {
      computerId: 'computer',
      computerName: 'development',
      path: '/home/user/project/knowledge',
      name: 'knowledge',
    }
    await store.addRoot(input)
    const first = await store.reserveRoot(input, {
      confinementPath: '/home/user/project',
      binding: {
        computerId: 'computer',
        sessionId: 'first',
        expectedRevision: 0,
      },
    })
    const second = await store.reserveRoot(input, {
      confinementPath: '/home/user/project',
      binding: {
        computerId: 'computer',
        sessionId: 'second',
        expectedRevision: 0,
      },
    })

    expect(first.requiresBindingCommit).toBe(true)
    expect(second.requiresBindingCommit).toBe(true)
  })

  it('does not treat another root at the claimed revision as a committed retry', async () => {
    const directory = await temporaryDirectory()
    const store = new KnowledgeStore(directory)
    await store.initialize()
    const input = {
      computerId: 'computer',
      computerName: 'development',
      path: '/home/user/project/knowledge',
      name: 'knowledge',
    }
    const existing = await store.addRoot(input)
    const other = await store.addRoot({
      ...input,
      path: '/home/user/project/other',
      name: 'other',
    })
    await store.reserveRoot(input, {
      confinementPath: '/home/user/project',
      binding: {
        computerId: 'computer',
        sessionId: 'session',
        expectedRevision: 0,
      },
    })
    const retry = await store.reserveRoot(input, {
      confinementPath: '/home/user/project',
      binding: {
        computerId: 'computer',
        sessionId: 'session',
        expectedRevision: 1,
        committed: {
          rootId: other.id,
          rootPath: '.',
          revision: 1,
        },
      },
    })

    expect(retry.requiresBindingCommit).toBe(true)
    const restored = new KnowledgeStore(directory)
    await restored.initialize()
    await restored.recoverProvisionalRoots([{
      computerId: 'computer',
      sessionId: 'session',
      rootId: existing.id,
      rootPath: '.',
      revision: 2,
    }])
    expect(restored.getRootConfinement(existing.id)).toBe(
      '/home/user/project',
    )
  })

  it('rejects a conflicting confinement while another claim is pending', async () => {
    const directory = await temporaryDirectory()
    const store = new KnowledgeStore(directory)
    await store.initialize()
    const input = {
      computerId: 'computer',
      computerName: 'development',
      path: '/home/user/project/knowledge',
      name: 'knowledge',
    }
    await store.addRoot(input)
    await store.reserveRoot(input, {
      confinementPath: '/home/user/project',
      binding: {
        computerId: 'computer',
        sessionId: 'first',
        expectedRevision: 0,
      },
    })

    await expect(store.reserveRoot(input, {
      confinementPath: '/home/user',
      binding: {
        computerId: 'computer',
        sessionId: 'second',
        expectedRevision: 0,
      },
    })).rejects.toMatchObject({ statusCode: 409 })
  })

  it('rejects a conflicting confinement after the root is finalized', async () => {
    const directory = await temporaryDirectory()
    const store = new KnowledgeStore(directory)
    await store.initialize()
    const input = {
      computerId: 'computer',
      computerName: 'development',
      path: '/home/user/project/knowledge',
      name: 'knowledge',
    }
    const first = await store.reserveRoot(input, {
      confinementPath: '/home/user/project',
      binding: {
        computerId: 'computer',
        sessionId: 'first',
        expectedRevision: 0,
      },
    })
    await first.finalize()

    await expect(store.reserveRoot(input, {
      confinementPath: '/home/user',
      binding: {
        computerId: 'computer',
        sessionId: 'second',
        expectedRevision: 0,
      },
    })).rejects.toMatchObject({ statusCode: 409 })
  })

  it('keeps confined roots out of the catalog file earlier releases serve', async () => {
    const directory = await temporaryDirectory()
    const catalogPath = path.join(directory, 'knowledge.json')
    const store = new KnowledgeStore(directory)
    await store.initialize()
    const notes = await store.addRoot({
      computerId: 'computer',
      computerName: 'development',
      path: '/home/user/notes',
      name: 'notes',
    })
    const confined = await store.reserveRoot({
      computerId: 'computer',
      computerName: 'development',
      path: '/home/user/project/knowledge',
      name: 'knowledge',
    }, {
      confinementPath: '/home/user/project',
      binding: {
        computerId: 'computer',
        sessionId: 'session',
        expectedRevision: 0,
      },
    })
    await confined.finalize()

    // An earlier release loads only `roots` and serves each one unconfined.
    expect(JSON.parse(await readFile(catalogPath, 'utf8'))).toEqual({
      roots: [notes],
    })

    // When it saves, it rewrites that file with only the roots it knows.
    const added = {
      id: 'added-by-earlier-release',
      computerId: 'computer',
      computerName: 'development',
      path: '/home/user/specs',
      name: 'specs',
      createdAt: '2026-11-07T00:00:00.000Z',
    }
    await writeFile(catalogPath, JSON.stringify({ roots: [added, notes] }))

    const upgraded = new KnowledgeStore(directory)
    await upgraded.initialize()
    expect(upgraded.listRoots()).toEqual([added, confined.root, notes])
    expect(upgraded.getRootConfinement(confined.root.id)).toBe(
      '/home/user/project',
    )
    expect(
      (await stat(path.join(directory, 'knowledge-confined.json'))).mode &
        0o777,
    ).toBe(0o600)
  })

  it('hides an existing root from earlier releases only while it is confined', async () => {
    const directory = await temporaryDirectory()
    const catalogPath = path.join(directory, 'knowledge.json')
    const confinedPath = path.join(directory, 'knowledge-confined.json')
    const store = new KnowledgeStore(directory)
    await store.initialize()
    const input = {
      computerId: 'computer',
      computerName: 'development',
      path: '/home/user/project/knowledge',
      name: 'knowledge',
    }
    const notes = await store.addRoot({
      ...input,
      path: '/home/user/notes',
      name: 'notes',
    })
    const root = await store.addRoot(input)
    const options = {
      confinementPath: '/home/user/project',
      binding: {
        computerId: 'computer',
        sessionId: 'session',
        expectedRevision: 0,
      },
    }
    const legacyRoots = async () =>
      JSON.parse(await readFile(catalogPath, 'utf8')).roots
    const reloaded = async () => {
      const restarted = new KnowledgeStore(directory)
      await restarted.initialize()
      return restarted
    }

    // The two files are replaced one at a time, so a move between them must
    // never pass through a state in which neither file lists the root.
    await mkdir(`${confinedPath}.tmp`)
    await expect(store.reserveRoot(input, options)).rejects.toThrow()
    expect((await reloaded()).listRoots()).toEqual([root, notes])
    await rmdir(`${confinedPath}.tmp`)

    await store.reserveRoot(input, options)
    expect(await legacyRoots()).toEqual([notes])
    const confined = await reloaded()
    expect(confined.listRoots()).toEqual([root, notes])
    expect(confined.getRootConfinement(root.id)).toBe('/home/user/project')

    await mkdir(`${catalogPath}.tmp`)
    await expect(confined.recoverProvisionalRoots([])).rejects.toThrow()
    const interrupted = await reloaded()
    expect(interrupted.listRoots()).toEqual([root, notes])
    expect(interrupted.getRootConfinement(root.id)).toBe('/home/user/project')
    await rmdir(`${catalogPath}.tmp`)

    // Without a committed binding, recovery drops the confinement and the
    // root returns to the catalog every release reads.
    await interrupted.recoverProvisionalRoots([])
    expect(interrupted.getRootConfinement(root.id)).toBeUndefined()
    expect(await legacyRoots()).toEqual([root, notes])
  })

  it('moves confinements an earlier build kept in the catalog file', async () => {
    const directory = await temporaryDirectory()
    const catalogPath = path.join(directory, 'knowledge.json')
    const root = (id: string, folder: string) => ({
      id,
      computerId: 'computer',
      computerName: 'development',
      path: `/home/user/${folder}`,
      name: path.basename(folder),
      createdAt: '2026-11-06T00:00:00.000Z',
    })
    const pending = root('pending', 'draft/knowledge')
    const confined = root('confined', 'project/knowledge')
    const notes = root('notes', 'notes')
    await writeFile(catalogPath, JSON.stringify({
      roots: [pending, confined, notes],
      provisionalRootIds: [pending.id],
      rootConfinements: {
        [pending.id]: '/home/user/draft',
        [confined.id]: '/home/user/project',
      },
      provisionalRootConfinements: {
        [pending.id]: {
          path: '/home/user/draft',
          claims: [{
            token: 'claim',
            computerId: 'computer',
            sessionId: 'session',
            committedRevision: 1,
            rootPath: '.',
          }],
        },
      },
    }))

    const store = new KnowledgeStore(directory)
    await store.initialize()

    expect(store.listRoots()).toEqual([pending, confined, notes])
    expect(store.getRootConfinement(confined.id)).toBe('/home/user/project')
    // Startup moves them before any rollback can serve them unconfined.
    expect(JSON.parse(await readFile(catalogPath, 'utf8'))).toEqual({
      roots: [notes],
    })
    await expect(store.recoverProvisionalRoots([])).resolves.toBe(1)
    const restarted = new KnowledgeStore(directory)
    await restarted.initialize()
    expect(restarted.listRoots()).toEqual([confined, notes])
    expect(restarted.getRootConfinement(confined.id)).toBe('/home/user/project')
  })

  it('loads a state file written before roots replaced bookmarks', async () => {
    const directory = await temporaryDirectory()
    const root = {
      id: 'existing-root',
      computerId: 'computer',
      computerName: 'development',
      path: '/home/user/notes',
      name: 'notes',
      createdAt: '2026-01-01T00:00:00.000Z',
    }
    await writeFile(
      path.join(directory, 'knowledge.json'),
      JSON.stringify({
        bookmarks: [{ id: 'old', path: 'README.md', kind: 'file' }],
        roots: [root],
      }),
    )

    const store = new KnowledgeStore(directory)
    await store.initialize()

    expect(store.listRoots()).toEqual([root])

    // The obsolete key is dropped rather than carried forward.
    await store.removeRoot(root.id)
    const written = JSON.parse(
      await readFile(path.join(directory, 'knowledge.json'), 'utf8'),
    )
    expect(written).not.toHaveProperty('bookmarks')
  })

  it('drops the roots of a computer that is no longer paired', async () => {
    const directory = await temporaryDirectory()
    const store = new KnowledgeStore(directory)
    await store.initialize()
    await store.addRoot({
      computerId: 'worker',
      computerName: 'worker-node',
      path: '/home/user/notes',
      name: 'notes',
    })
    await store.addRoot({
      computerId: 'worker',
      computerName: 'worker-node',
      path: '/home/user/specs',
      name: 'specs',
    })
    const kept = await store.addRoot({
      computerId: 'hub',
      computerName: 'development',
      path: '/home/user/reference',
      name: 'reference',
    })

    await expect(store.removeRootsForComputer('worker')).resolves.toBe(2)
    expect(store.listRoots()).toEqual([kept])
    await expect(store.removeRootsForComputer('worker')).resolves.toBe(0)

    const restored = new KnowledgeStore(directory)
    await restored.initialize()
    expect(restored.listRoots()).toEqual([kept])
  })

  it('keeps a provisional root when another request finalizes its reuse', async () => {
    const directory = await temporaryDirectory()
    const store = new KnowledgeStore(directory)
    await store.initialize()
    const input = {
      computerId: 'worker',
      computerName: 'worker-node',
      path: '/home/user/notes',
      name: 'notes',
    }

    const creator = await store.reserveRoot(input)
    const reuser = await store.reserveRoot(input)
    expect(creator.created).toBe(true)
    expect(reuser.created).toBe(false)

    await reuser.finalize()
    await expect(creator.rollback()).resolves.toBe(false)
    expect(store.listRoots()).toEqual([creator.root])
  })

  it('removes a provisional root after every request rolls back', async () => {
    const directory = await temporaryDirectory()
    const store = new KnowledgeStore(directory)
    await store.initialize()
    const input = {
      computerId: 'worker',
      computerName: 'worker-node',
      path: '/home/user/notes',
      name: 'notes',
    }

    const creator = await store.reserveRoot(input)
    const reuser = await store.reserveRoot(input)

    await expect(creator.rollback()).resolves.toBe(false)
    await expect(reuser.rollback()).resolves.toBe(true)
    expect(store.listRoots()).toEqual([])
  })

  it('never rolls back a root that existed before the reservation', async () => {
    const directory = await temporaryDirectory()
    const store = new KnowledgeStore(directory)
    await store.initialize()
    const input = {
      computerId: 'worker',
      computerName: 'worker-node',
      path: '/home/user/notes',
      name: 'notes',
    }
    const existing = await store.addRoot(input)

    const reservation = await store.reserveRoot(input)
    expect(reservation.created).toBe(false)
    await expect(reservation.rollback()).resolves.toBe(false)
    expect(store.listRoots()).toEqual([existing])
  })

  it('rolls back a provisional root when guarded finalization is refused', async () => {
    const directory = await temporaryDirectory()
    const store = new KnowledgeStore(directory)
    await store.initialize()
    const reservation = await store.reserveRoot({
      computerId: 'worker',
      computerName: 'worker-node',
      path: '/home/user/notes',
      name: 'notes',
    })

    await expect(
      reservation.finalize(() => false),
    ).resolves.toBe(false)
    expect(store.listRoots()).toEqual([])
  })

  it('removes an unreferenced provisional root after restart recovery', async () => {
    const directory = await temporaryDirectory()
    const initial = new KnowledgeStore(directory)
    await initial.initialize()
    const reservation = await initial.reserveRoot({
      computerId: 'worker',
      computerName: 'worker-node',
      path: '/home/user/notes',
      name: 'notes',
    })

    const restored = new KnowledgeStore(directory)
    await restored.initialize()
    await expect(restored.recoverProvisionalRoots([])).resolves.toBe(1)
    expect(restored.listRoots()).toEqual([])

    const persisted = JSON.parse(
      await readFile(path.join(directory, 'knowledge-confined.json'), 'utf8'),
    )
    expect(persisted.provisionalRootIds).toEqual([])
    expect(persisted.order).not.toContain(reservation.root.id)
    expect(
      JSON.parse(
        await readFile(path.join(directory, 'knowledge.json'), 'utf8'),
      ).roots,
    ).not.toContainEqual(reservation.root)
  })

  it('finalizes a referenced provisional root after restart recovery', async () => {
    const directory = await temporaryDirectory()
    const initial = new KnowledgeStore(directory)
    await initial.initialize()
    const reservation = await initial.reserveRoot({
      computerId: 'worker',
      computerName: 'worker-node',
      path: '/home/user/notes',
      name: 'notes',
    })

    const restored = new KnowledgeStore(directory)
    await restored.initialize()
    await expect(
      restored.recoverProvisionalRoots([reservation.root.id]),
    ).resolves.toBe(0)
    expect(restored.listRoots()).toEqual([reservation.root])

    const finalRestart = new KnowledgeStore(directory)
    await finalRestart.initialize()
    await expect(finalRestart.recoverProvisionalRoots([])).resolves.toBe(0)
    expect(finalRestart.listRoots()).toEqual([reservation.root])
  })
})
