import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import type { ComputerSummary } from '../shared/contracts.js'
import { initializeAudioOwners } from './audio-owners.js'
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
})
