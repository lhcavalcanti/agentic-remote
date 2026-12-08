import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import type { ComputerSummary } from '../shared/contracts.js'
import { initializeAudioOwners } from './audio-owners.js'
import { ComputerManager } from './computer-manager.js'
import { ComputerRegistry } from './computer-registry.js'
import type { NodeIdentityStore } from './node-identity.js'
import type { SessionService } from './session-service.js'
import { SettingsProfileStore } from './settings-profile-store.js'

const directories: string[] = []
const hub: ComputerSummary = {
  id: 'hub-id',
  name: 'Hub',
  isLocal: true,
  online: true,
  lifecycleGeneration: 'hub-generation',
}
const transcription: ComputerSummary = {
  id: 'transcription-id',
  name: 'Transcription',
  isLocal: false,
  online: true,
  lifecycleGeneration: 'transcription-generation',
}
const conversation: ComputerSummary = {
  id: 'conversation-id',
  name: 'Conversation',
  isLocal: false,
  online: true,
  lifecycleGeneration: 'conversation-generation',
}

async function profile(): Promise<SettingsProfileStore> {
  const directory = await mkdtemp(path.join(tmpdir(), 'audio-owners-'))
  directories.push(directory)
  const store = new SettingsProfileStore(directory)
  await store.initialize()
  return store
}

afterEach(async () => {
  await Promise.all(directories.splice(0).map((directory) =>
    rm(directory, { recursive: true, force: true })))
})

describe('audio owner initialization', () => {
  it('persists independent unique legacy owners once', async () => {
    const store = await profile()
    await initializeAudioOwners(store, [hub, transcription, conversation], {
      transcription: 'Transcription',
      conversation: 'conversation-id',
    })

    expect(store.snapshot().values).toMatchObject({
      transcriptionOwner: {
        computerId: 'transcription-id',
        lifecycleGeneration: 'transcription-generation',
      },
      conversationOwner: {
        computerId: 'conversation-id',
        lifecycleGeneration: 'conversation-generation',
      },
    })
    expect(store.snapshot().revision).toBe(0)

    await initializeAudioOwners(store, [
      hub,
      { ...transcription, lifecycleGeneration: 'replacement-generation' },
      conversation,
    ], {
      transcription: 'Transcription',
      conversation: 'conversation-id',
    })
    expect(store.snapshot().values.transcriptionOwner).toMatchObject({
      lifecycleGeneration: 'transcription-generation',
    })
  })

  it('persists an unresolved legacy owner instead of claiming a later pairing', async () => {
    const store = await profile()
    await initializeAudioOwners(store, [hub], {
      transcription: 'missing',
    })
    await initializeAudioOwners(store, [
      hub,
      { ...transcription, name: 'missing' },
    ], {
      transcription: 'missing',
    })

    expect(store.snapshot().values.transcriptionOwner)
      .toEqual({ unavailable: true, legacyValue: 'missing' })
    expect(store.snapshot().values.conversationOwner).toMatchObject({
      computerId: 'hub-id',
      lifecycleGeneration: 'hub-generation',
    })
  })

  it('does not migrate a legacy name to a replacement with a fresh routing ID', async () => {
    const store = await profile()
    const replacement: ComputerSummary = {
      ...transcription,
      id: 'replacement-id',
      lifecycleGeneration: 'replacement-generation',
      requiresExplicitAudioSelection: true,
    }

    await initializeAudioOwners(store, [hub, replacement, conversation], {
      transcription: 'Transcription',
      conversation: 'conversation-id',
    })

    expect(store.snapshot().values).toMatchObject({
      transcriptionOwner: { unavailable: true, legacyValue: 'Transcription' },
      conversationOwner: { computerId: 'conversation-id' },
    })
  })

  it('starts with an unresolved owner when a legacy name exceeds the profile limit', async () => {
    const store = await profile()
    await initializeAudioOwners(store, [hub, conversation], {
      transcription: 'missing-'.repeat(100),
      conversation: 'conversation-id',
    })
    expect(store.snapshot().values).toMatchObject({
      transcriptionOwner: { unavailable: true },
      conversationOwner: { computerId: 'conversation-id' },
    })
  })

  it('seeds owners without evicting an existing profile close to its size limit', async () => {
    const store = await profile()
    const folders = Object.fromEntries(Array.from({ length: 8 }, (_, index) =>
      [`computer-id-${index}`, `/${'x'.repeat(4069)}`]))
    await store.import({ newSessionFolders: folders })

    await initializeAudioOwners(store, [hub], {})
    expect(store.snapshot().values).toMatchObject({
      newSessionFolders: folders,
      transcriptionOwner: { computerId: 'hub-id' },
      conversationOwner: { computerId: 'hub-id' },
    })
  })

  it.each(['transcriptionOwner', 'conversationOwner'] as const)('does not reset %s to a legacy selection', async (key) => {
    const store = await profile()
    await initializeAudioOwners(store, [hub, transcription], {})

    await expect(store.update({ [key]: { value: null, baseRevision: 0 } }))
      .rejects.toMatchObject({ statusCode: 400 })
    expect(store.snapshot().values[key]).toMatchObject({ computerId: 'hub-id' })
  })

  it.each(['old ID as a name', 'a reused name after removal'] as const)('does not auto-select a prior owner through %s', async (kind) => {
    const directory = await mkdtemp(path.join(tmpdir(), 'audio-owners-registry-'))
    directories.push(directory)
    const registry = new ComputerRegistry(directory)
    await registry.initialize()
    const old = {
      id: 'legacy-id', name: 'Legacy desk', baseUrl: 'http://fixture.invalid', token: 'synthetic-only',
      lifecycleGeneration: 'old-generation',
    }
    await registry.upsert(old)
    const legacy = kind === 'old ID as a name' ? old.id.toUpperCase() : old.name
    if (kind === 'old ID as a name') {
      await registry.replace(old.id, { ...old, id: 'fresh-route', nodeId: 'legacy-id' })
      await registry.upsert({ ...old, id: 'unrelated', name: legacy, lifecycleGeneration: 'unrelated-generation' })
    } else {
      await registry.remove(old.id)
      await registry.upsert({ ...old, id: 'unrelated', lifecycleGeneration: 'new-generation' })
    }
    const reopened = new ComputerRegistry(directory)
    await reopened.initialize()
    const manager = new ComputerManager(
      { providers: () => [] } as unknown as SessionService,
      { info: { id: hub.id, name: hub.name, version: 'test' }, lifecycleGeneration: hub.lifecycleGeneration } as NodeIdentityStore,
      reopened,
    )
    try {
      const store = await profile()
      await initializeAudioOwners(store, manager.listComputers(), { transcription: legacy },
        (value) => manager.legacyAudioOwnerNeedsSelection(value))
      expect(store.snapshot().values.transcriptionOwner).toEqual({ unavailable: true, legacyValue: legacy })
    } finally {
      manager.stop()
    }
  })
})
