import { mkdir, mkdtemp, readFile, rm, symlink, utimes, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { SPEECH_MODELS, transcriptionModelsSchema, type SpeechModelId } from '../shared/transcription-models.js'
import {
  LocalTranscriptionModels,
  speechModelLocations,
  speechModelPaths,
  unreachableTranscriptionModels,
  type SpeechModelManagement,
} from './speech-model-catalog.js'
import { ORACLE_VOICE_RECOGNIZER_FILES } from './oracle-voice-config.js'
import { RECOGNIZER_FILES, SPEECH_MODEL_ASSETS } from './speech-model-assets.js'
import {
  installedParakeetModelDirectory,
  PARAKEET_MODEL_FILES,
  parakeetSetupFailureRecord,
  type TranscriptionEngineConfig,
} from './transcription-engine-config.js'

const roots: string[] = []

afterEach(async () => {
  await Promise.all(roots.splice(0).map((root) => rm(root, { recursive: true, force: true })))
})

async function dataDirectory(): Promise<string> {
  const root = await mkdtemp(path.join(os.tmpdir(), 'speech-model-catalog-'))
  roots.push(root)
  return root
}

async function touch(file: string): Promise<void> {
  await mkdir(path.dirname(file), { recursive: true })
  await writeFile(file, 'model')
}

/** Installs Parakeet where setup puts it, and the Nemotron profile. */
async function installModels(data: string): Promise<void> {
  const parakeet = path.join(data, 'models/oracle-voice/active/parakeet-ultra/sherpa-onnx-nemo-parakeet-tdt-0.6b-ultra-int8')
  for (const file of PARAKEET_MODEL_FILES) await touch(path.join(parakeet, file))
  const nemotron = path.join(data, 'models/oracle-voice/active/multilingual-quality',
    'sherpa-onnx-nemotron-3.5-asr-streaming-0.6b-160ms-int8-2026-06-11')
  for (const file of ['tokens.txt', ...Object.values(ORACLE_VOICE_RECOGNIZER_FILES.nemotron)]) await touch(path.join(nemotron, file))
}

/** As app.ts builds it: the worker runs Parakeet unless told otherwise, and none runs where no model loads. */
function catalogue(data: string, engine: TranscriptionEngineConfig, options: {
  voiceSttProfile?: 'zipformer' | 'nemotron'
  voiceSttDirectory?: string
  worker?: { readonly state: 'stopped' | 'starting' | 'ready' | 'failed'; readonly model?: SpeechModelId }
  management?: SpeechModelManagement
  env?: NodeJS.ProcessEnv
} = {}) {
  return new LocalTranscriptionModels({
    computerName: () => 'development',
    transcribes: engine.engine !== 'delegated',
    ...(engine.engine === 'parakeet' ? { threads: engine.parakeet.threads } : {}),
    worker: engine.engine === 'parakeet' ? { state: 'ready', model: 'parakeet-ultra', ...options.worker } : options.worker,
    voiceSttProfile: options.voiceSttProfile,
    voiceSttDirectory: options.voiceSttDirectory,
    paths: speechModelPaths(data, options.env ?? {}),
    management: options.management,
  })
}

/** Installs a model where Settings puts the ones it downloads. */
async function download(data: string, id: SpeechModelId): Promise<string> {
  const directory = path.join(data, 'models/speech', SPEECH_MODELS.find((model) => model.id === id)!.version)
  for (const file of RECOGNIZER_FILES[SPEECH_MODEL_ASSETS[id].recognizer]) await touch(path.join(directory, file))
  return directory
}

const noManagement: SpeechModelManagement = { downloading: () => undefined, switching: () => undefined, lastFailure: () => undefined }

const parakeetEngine = (data: string): TranscriptionEngineConfig => ({
  engine: 'parakeet',
  parakeet: {
    modelDirectory: path.join(data, 'models/oracle-voice/active/parakeet-ultra/sherpa-onnx-nemo-parakeet-tdt-0.6b-ultra-int8'),
    threads: 4,
  },
})

/** No working Parakeet model here: the last setup could not verify it, or it is not installed. */
const unavailableEngine = (data: string, setupFailed = false): TranscriptionEngineConfig => ({
  engine: 'unavailable',
  automatic: {
    modelDirectory: installedParakeetModelDirectory(data),
    ...(setupFailed ? { setupFailed: true as const } : { missingFile: 'encoder.int8.onnx' }),
  },
})

describe('speech model catalogue', () => {
  it('keeps the pinned facts of each profile model in step with config/oracle-voice-profiles.json', async () => {
    const manifest = JSON.parse(await readFile(new URL('../config/oracle-voice-profiles.json', import.meta.url), 'utf8')) as {
      profiles: Array<{ id: string; version: string; configuration: Record<string, string>; assets: Array<{ id: string; bytes: number; expandedBytes: number; licenseUrl: string }> }>
    }
    const pinned = (profileId: string, assetId: string) => {
      const profile = manifest.profiles.find((entry) => entry.id === profileId)!
      const asset = profile.assets.find((entry) => entry.id === assetId)!
      return {
        version: profile.configuration.AGENTIC_REMOTE_PARAKEET_MODEL_DIR ?? profile.configuration.AGENTIC_REMOTE_VOICE_STT_MODEL_DIR,
        downloadBytes: asset.bytes,
        diskBytes: asset.expandedBytes,
        licenceUrl: asset.licenseUrl,
      }
    }
    const facts = (id: string) => {
      const { version, downloadBytes, diskBytes, licenceUrl } = SPEECH_MODELS.find((model) => model.id === id)!
      return { version, downloadBytes, diskBytes, licenceUrl }
    }
    expect(facts('parakeet-ultra')).toEqual(pinned('parakeet-ultra', 'parakeet-tdt-0.6b-ultra-int8'))
    expect(facts('nemotron-streaming')).toEqual(pinned('multilingual-quality', 'nemotron-3.5-160ms-int8'))
    expect(facts('zipformer-en')).toEqual(pinned('fast-en', 'zipformer-en-20m'))
  })

  it('says which models are installed here and which one transcribes', async () => {
    const data = await dataDirectory()
    await installModels(data)

    const parakeet = await catalogue(data, parakeetEngine(data)).snapshot()
    expect(parakeet.computerName).toBe('development')
    expect(parakeet.engine).toEqual({ name: 'parakeet', threads: 4, model: 'parakeet-ultra' })
    expect(Object.fromEntries(parakeet.models.map((model) => [model.id, model.state]))).toEqual({
      'parakeet-ultra': 'in-use',
      'nemotron-streaming': 'installed',
      'zipformer-en': 'not-installed',
    })

    const unverified = await catalogue(data, unavailableEngine(data, true), { voiceSttProfile: 'zipformer' }).snapshot()
    expect(unverified.engine).toEqual({ name: 'parakeet', available: false })
    expect(Object.fromEntries(unverified.models.map((model) => [model.id, model.state]))).toEqual({
      'parakeet-ultra': 'installed',
      'nemotron-streaming': 'installed',
      // Oracle voice here is configured with it, wherever its files are.
      'zipformer-en': 'in-use',
    })
  })

  it('reads the engine as unavailable while its model is missing or its worker has failed', async () => {
    const data = await dataDirectory()
    // Named explicitly, the engine leaves checking the model's files to its worker.
    const missing = await catalogue(data, parakeetEngine(data)).snapshot()
    expect(missing.engine).toEqual({ name: 'parakeet', available: false })
    expect(missing.models.find((model) => model.id === 'parakeet-ultra')?.state).toBe('not-installed')

    await installModels(data)
    const failed = await catalogue(data, parakeetEngine(data), { worker: { state: 'failed' } }).snapshot()
    expect(failed.engine).toEqual({ name: 'parakeet', available: false })
    expect(failed.models.find((model) => model.id === 'parakeet-ultra')?.state).toBe('installed')

    const ready = await catalogue(data, parakeetEngine(data), { worker: { state: 'ready' } }).snapshot()
    expect(ready.engine).toEqual({ name: 'parakeet', threads: 4, model: 'parakeet-ultra' })
    expect(ready.models.find((model) => model.id === 'parakeet-ultra')?.state).toBe('in-use')
  })

  it('counts a streaming recognizer installed only with every file Oracle voice loads', async () => {
    const data = await dataDirectory()
    const zipformer = path.join(data, 'models/oracle-voice/active/fast-en/sherpa-onnx-streaming-zipformer-en-20M-2023-02-17')
    await touch(path.join(zipformer, 'tokens.txt'))
    const state = async () => (await catalogue(data, unavailableEngine(data)).snapshot())
      .models.find((model) => model.id === 'zipformer-en')?.state
    expect(await state()).toBe('not-installed')
    for (const file of Object.values(ORACLE_VOICE_RECOGNIZER_FILES.zipformer)) await touch(path.join(zipformer, file))
    expect(await state()).toBe('installed')
  })

  it('reports a configured directory outside the pinned install as a custom build, so other weights get no published figures', async () => {
    const data = await dataDirectory()
    await installModels(data)
    const nemotron = path.join(data, 'models/oracle-voice/active/multilingual-quality/sherpa-onnx-nemotron-3.5-asr-streaming-0.6b-160ms-int8-2026-06-11')
    // Named directly, or through another path to the same place, the pinned install keeps its build.
    await symlink(installedParakeetModelDirectory(data), path.join(data, 'parakeet-link'))
    const pinned = await catalogue(data, { engine: 'parakeet', parakeet: { modelDirectory: path.join(data, 'parakeet-link'), threads: 4 } }, {
      voiceSttProfile: 'nemotron',
      voiceSttDirectory: nemotron,
      env: { AGENTIC_REMOTE_PARAKEET_MODEL_DIR: path.join(data, 'parakeet-link') },
    }).snapshot()
    expect(pinned.models.map((model) => model.version)).toEqual(SPEECH_MODELS.map((model) => model.version))
    // Setup's own install, named in the environment, is still setup's.
    expect(pinned.models.find((model) => model.id === 'parakeet-ultra')?.installedBy).toBe('setup')

    // A directory named like the pinned build is still not known to hold it.
    const custom = path.join(data, 'models/custom/sherpa-onnx-nemo-parakeet-tdt-0.6b-ultra-int8')
    for (const file of PARAKEET_MODEL_FILES) await touch(path.join(custom, file))
    const configured = await catalogue(data, { engine: 'parakeet', parakeet: { modelDirectory: custom, threads: 4 } }, {
      voiceSttProfile: 'zipformer',
      voiceSttDirectory: path.join(data, 'voices', 'z'.repeat(240)),
      env: { AGENTIC_REMOTE_PARAKEET_MODEL_DIR: custom },
    }).snapshot()
    expect(Object.fromEntries(configured.models.map((model) => [model.id, model.version]))).toEqual({
      'parakeet-ultra': 'custom',
      'nemotron-streaming': 'sherpa-onnx-nemotron-3.5-asr-streaming-0.6b-160ms-int8-2026-06-11',
      'zipformer-en': 'custom',
    })
  })

  it('tells hubs on releases that measured models that none can be measured', async () => {
    const data = await dataDirectory()
    await installModels(data)
    // A stale cache from those releases changes nothing.
    await touch(path.join(data, 'transcription/model-measurements.json'))
    const models = await catalogue(data, parakeetEngine(data)).snapshot()
    expect(models.models.map((model) => model.measurable)).toEqual([false, false, false])
    expect(models.models.some((model) => 'measurement' in model)).toBe(false)
    expect(models).not.toHaveProperty('measuring')
  })

  it('finds each model where it was installed, and says what put it there and what it takes on disk', async () => {
    const data = await dataDirectory()
    await installModels(data)
    const zipformer = await download(data, 'zipformer-en')
    expect(speechModelLocations(speechModelPaths(data, {}))).toEqual({
      'parakeet-ultra': { directory: installedParakeetModelDirectory(data), installedBy: 'setup' },
      'nemotron-streaming': {
        directory: path.join(data, 'models/oracle-voice/active/multilingual-quality/sherpa-onnx-nemotron-3.5-asr-streaming-0.6b-160ms-int8-2026-06-11'),
        installedBy: 'voice-install',
      },
      'zipformer-en': { directory: zipformer, installedBy: 'settings' },
    })
    // AGENTIC_REMOTE_PARAKEET_MODEL_DIR replaces setup's directory, even while it holds no model.
    expect(speechModelLocations(speechModelPaths(data, { AGENTIC_REMOTE_PARAKEET_MODEL_DIR: 'models/custom' }))['parakeet-ultra']).toBeUndefined()
    const custom = path.join(data, 'models/custom')
    for (const file of PARAKEET_MODEL_FILES) await touch(path.join(custom, file))
    expect(speechModelLocations(speechModelPaths(data, { AGENTIC_REMOTE_PARAKEET_MODEL_DIR: 'models/custom' }))['parakeet-ultra'])
      .toEqual({ directory: custom, installedBy: 'configured' })

    const models = await catalogue(data, parakeetEngine(data), { management: noManagement }).snapshot()
    const zipformerCard = models.models.find((model) => model.id === 'zipformer-en')!
    // Four files of "model": five bytes each.
    expect(zipformerCard).toMatchObject({ installedBy: 'settings', usedBytes: 20, removable: true })
  })

  it('passes over setup’s Parakeet once setup has failed to verify it, as the default engine does', async () => {
    const data = await dataDirectory()
    await installModels(data)
    const failure = parakeetSetupFailureRecord(data)
    await touch(failure)
    const later = new Date(Date.now() + 60_000)
    await utimes(failure, later, later)
    expect(speechModelLocations(speechModelPaths(data, {}))['parakeet-ultra']).toBeUndefined()
    // As AGENTIC_REMOTE_TRANSCRIPTION_ENGINE=parakeet loads it anyway, so it counts then.
    expect(speechModelLocations(speechModelPaths(data, { AGENTIC_REMOTE_TRANSCRIPTION_ENGINE: 'parakeet' }))['parakeet-ultra'])
      .toEqual({ directory: installedParakeetModelDirectory(data), installedBy: 'setup' })
    // A copy Settings downloaded still counts.
    const downloaded = await download(data, 'parakeet-ultra')
    expect(speechModelLocations(speechModelPaths(data, {}))['parakeet-ultra']).toEqual({ directory: downloaded, installedBy: 'settings' })
  })

  it('reports the model the worker runs as in use, and lets Settings delete only what it downloaded and nothing uses', async () => {
    const data = await dataDirectory()
    await installModels(data)
    await download(data, 'zipformer-en')
    const models = await catalogue(data, parakeetEngine(data), {
      worker: { state: 'ready', model: 'zipformer-en' },
      voiceSttProfile: 'nemotron',
      management: noManagement,
    }).snapshot()
    expect(models.engine).toEqual({ name: 'parakeet', threads: 4, model: 'zipformer-en' })
    expect(models.manageable).toBe(true)
    expect(models.models.map((model) => [model.id, model.state, model.removable, model.oracleVoice ?? false])).toEqual([
      // Setup installs Parakeet again, and Oracle voice's profile owns Nemotron.
      ['parakeet-ultra', 'installed', false, false],
      ['nemotron-streaming', 'in-use', false, true],
      ['zipformer-en', 'in-use', false, false],
    ])
    // Without management, as on an older computer, nothing is removable.
    const unmanaged = await catalogue(data, parakeetEngine(data), { worker: { state: 'ready', model: 'parakeet-ultra' } }).snapshot()
    expect(unmanaged.manageable).toBeUndefined()
    expect(unmanaged.models.find((model) => model.id === 'zipformer-en')).toMatchObject({ state: 'installed', removable: false })
    // A worker that failed still holds its model, which Settings may not delete until another is chosen.
    const failed = await catalogue(data, parakeetEngine(data), { worker: { state: 'failed', model: 'zipformer-en' }, management: noManagement }).snapshot()
    expect(failed.models.find((model) => model.id === 'zipformer-en')).toMatchObject({ state: 'installed', removable: false })
  })

  it('reports what Settings is doing with the models', async () => {
    const data = await dataDirectory()
    await installModels(data)
    await download(data, 'zipformer-en')
    const switching = { modelId: 'zipformer-en' as const, phase: 'waiting' as const, startedAt: '2026-12-08T04:00:00.000Z' }
    const progress = { modelId: 'nemotron-streaming' as const, phase: 'downloading' as const, receivedBytes: 10, totalBytes: 100, startedAt: '2026-12-08T04:00:00.000Z' }
    const failure = { modelId: 'nemotron-streaming' as const, action: 'download' as const, message: 'The download stopped', at: '2026-12-08T03:00:00.000Z' }
    const models = await catalogue(data, parakeetEngine(data), {
      management: { downloading: () => progress, switching: () => switching, lastFailure: () => failure },
    }).snapshot()
    expect(models).toMatchObject({ download: progress, switching, lastFailure: failure })
    // The model being switched to cannot be deleted meanwhile.
    expect(models.models.find((model) => model.id === 'zipformer-en')?.removable).toBe(false)
  })

  it('shortens a long failure to what a list may carry, so a hub still shows it', async () => {
    const data = await dataDirectory()
    await installModels(data)
    const message = `Nemotron 3.5 streaming could not load on development: ${'onnxruntime said no. '.repeat(30)}`
    const failure = { modelId: 'nemotron-streaming' as const, action: 'use' as const, message, at: '2026-12-08T03:00:00.000Z' }
    const models = await catalogue(data, parakeetEngine(data), {
      management: { downloading: () => undefined, switching: () => undefined, lastFailure: () => failure },
    }).snapshot()
    const shown = transcriptionModelsSchema.parse(JSON.parse(JSON.stringify(models))).lastFailure
    expect(shown?.message).toHaveLength(300)
    expect(shown?.message.startsWith('Nemotron 3.5 streaming could not load on development: onnxruntime said no.')).toBe(true)
    expect(shown?.message.endsWith('…')).toBe(true)
  })

  it('lists the catalogue without states when the transcribing computer cannot be asked', () => {
    const models = unreachableTranscriptionModels('development', 'Update development to see its speech-to-text models')
    expect(models.unavailable).toBe('Update development to see its speech-to-text models')
    expect(models.models.map((model) => [model.id, model.state, model.measurable])).toEqual([
      ['parakeet-ultra', 'unknown', false],
      ['nemotron-streaming', 'unknown', false],
      ['zipformer-en', 'unknown', false],
    ])
  })
})
