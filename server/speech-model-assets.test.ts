import { readFile } from 'node:fs/promises'
import { describe, expect, it } from 'vitest'
import { SPEECH_MODELS } from '../shared/transcription-models.js'
import { ORACLE_VOICE_RECOGNIZER_FILES } from './oracle-voice-config.js'
import { SPEECH_MODEL_ASSETS } from './speech-model-assets.js'
import { PARAKEET_MODEL_FILES } from './transcription-engine-config.js'

interface PinnedAsset {
  id: string
  url: string
  bytes: number
  sha256: string
  expandedBytes: number
  entryCount: number
  archive?: string
}

describe('speech model assets', () => {
  it('downloads each model from its pinned speech-to-text asset, and nothing else', async () => {
    const manifest = JSON.parse(await readFile(new URL('../config/oracle-voice-profiles.json', import.meta.url), 'utf8')) as {
      profiles: Array<{ id: string; assets: PinnedAsset[] }>
    }
    for (const model of SPEECH_MODELS) {
      const asset = SPEECH_MODEL_ASSETS[model.id]
      const pinned = manifest.profiles.find((profile) => profile.id === asset.profile)?.assets.find((entry) => entry.id === asset.assetId)
      expect(pinned, model.id).toBeDefined()
      expect({
        url: asset.url, bytes: asset.bytes, sha256: asset.sha256,
        expandedBytes: asset.expandedBytes, entryCount: asset.entryCount, archive: asset.archive,
      }).toEqual({
        url: pinned!.url, bytes: pinned!.bytes, sha256: pinned!.sha256,
        expandedBytes: pinned!.expandedBytes, entryCount: pinned!.entryCount, archive: pinned!.archive,
      })
      expect(new URL(asset.url).protocol).toBe('https:')
      // The archive unpacks into one directory named after the pinned build.
      expect(asset.directory).toBe(model.version)
      expect(asset.bytes).toBe(model.downloadBytes)
    }
  })

  it('names the files each recognizer loads', () => {
    expect(SPEECH_MODEL_ASSETS['parakeet-ultra']).toMatchObject({ recognizer: 'parakeet', files: [...PARAKEET_MODEL_FILES] })
    expect(SPEECH_MODEL_ASSETS['nemotron-streaming']).toMatchObject({
      recognizer: 'nemotron',
      files: ['tokens.txt', ...Object.values(ORACLE_VOICE_RECOGNIZER_FILES.nemotron)],
    })
    expect(SPEECH_MODEL_ASSETS['zipformer-en']).toMatchObject({
      recognizer: 'zipformer',
      files: ['tokens.txt', ...Object.values(ORACLE_VOICE_RECOGNIZER_FILES.zipformer)],
    })
  })
})
