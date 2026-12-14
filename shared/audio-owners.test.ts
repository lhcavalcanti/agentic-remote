import { describe, expect, it } from 'vitest'
import type { ComputerSummary } from './contracts.js'
import {
  audioOwnerBinding,
  migrateLegacyAudioOwner,
  validateAudioOwner,
} from './audio-owners.js'

const hub: ComputerSummary = {
  id: 'hub-id',
  name: 'Hub',
  isLocal: true,
  online: true,
  lifecycleGeneration: 'hub-generation',
}
const studio: ComputerSummary = {
  id: 'studio-id',
  name: 'Studio',
  isLocal: false,
  online: true,
  lifecycleGeneration: 'studio-generation',
}

describe('durable audio owners', () => {
  it('migrates a unique legacy name or ID into an exact pairing', () => {
    expect(migrateLegacyAudioOwner('STUDIO', [hub, studio]))
      .toEqual(audioOwnerBinding(studio))
    expect(migrateLegacyAudioOwner(' studio-id ', [hub, studio]))
      .toEqual(audioOwnerBinding(studio))
  })

  it('refuses a legacy value that collides between a name and an ID', () => {
    expect(migrateLegacyAudioOwner('studio-id', [
      hub,
      studio,
      {
        id: 'other-id',
        name: 'studio-id',
        isLocal: false,
        online: true,
        lifecycleGeneration: 'other-generation',
      },
    ])).toEqual({ unavailable: true, legacyValue: 'studio-id' })
  })

  it('survives a rename but fails closed after removal or same-ID replacement', () => {
    const owner = audioOwnerBinding(studio)
    expect(validateAudioOwner(owner, [hub, { ...studio, name: 'Recording room' }]))
      .toMatchObject({ valid: true, computer: { name: 'Recording room' } })
    expect(validateAudioOwner(owner, [hub])).toMatchObject({
      valid: false,
      reason: 'missing',
    })
    expect(validateAudioOwner(owner, [
      hub,
      { ...studio, lifecycleGeneration: 'replacement-generation' },
    ])).toMatchObject({
      valid: false,
      reason: 'replaced',
    })
  })
})
