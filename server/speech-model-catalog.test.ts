import { chmod, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { SPEECH_MODELS, type SpeechModelMeasurement } from '../shared/transcription-models.js'
import {
  LocalTranscriptionModels,
  speechModelPaths,
  unreachableTranscriptionModels,
} from './speech-model-catalog.js'
import { SpeechModelMeasurements, type MeasurableModel } from './speech-model-measurement.js'
import { ORACLE_VOICE_RECOGNIZER_FILES } from './oracle-voice-config.js'
import { PARAKEET_MODEL_FILES, type TranscriptionEngineConfig } from './transcription-engine-config.js'

const roots: string[] = []

afterEach(async () => {
  await Promise.all(roots.splice(0).map((root) => rm(root, { recursive: true, force: true })))
})

async function dataDirectory(): Promise<string> {
  const root = await mkdtemp(path.join(os.tmpdir(), 'speech-model-catalog-'))
  roots.push(root)
  return root
}

async function touch(file: string, mode = 0o644): Promise<void> {
  await mkdir(path.dirname(file), { recursive: true })
  await writeFile(file, 'model')
  await chmod(file, mode)
}

/** Installs Parakeet where setup puts it, Whisper where it is configured, and the Nemotron profile. */
async function installModels(data: string): Promise<{ whisperBinary: string; whisperModel: string }> {
  const parakeet = path.join(data, 'models/oracle-voice/active/parakeet-ultra/sherpa-onnx-nemo-parakeet-tdt-0.6b-ultra-int8')
  for (const file of PARAKEET_MODEL_FILES) await touch(path.join(parakeet, file))
  const nemotron = path.join(data, 'models/oracle-voice/active/multilingual-quality',
    'sherpa-onnx-nemotron-3.5-asr-streaming-0.6b-160ms-int8-2026-06-11')
  for (const file of ['tokens.txt', ...Object.values(ORACLE_VOICE_RECOGNIZER_FILES.nemotron)]) await touch(path.join(nemotron, file))
  const whisperBinary = path.join(data, 'bin/whisper-cli')
  const whisperModel = path.join(data, 'models/ggml-small.bin')
  await touch(whisperBinary, 0o755)
  await touch(whisperModel)
  return { whisperBinary, whisperModel }
}

function measurement(modelVersion: string): SpeechModelMeasurement {
  return {
    schemaVersion: 1, modelId: 'parakeet-ultra', modelVersion, engine: 'parakeet', threads: 4,
    measuredAt: '2026-12-05T18:00:00.000Z', computerName: 'development',
    fixtures: [{ fixture: 'en.wav', language: 'en', audioSeconds: 4, elapsedMs: 280, referenceWords: 10, edits: 1, outcome: 'transcribed', tags: ['clean'] }],
  }
}

async function catalogue(data: string, engine: TranscriptionEngineConfig, options: {
  voiceSttProfile?: 'zipformer' | 'nemotron'
  measurable?: (id: string) => MeasurableModel | undefined
} = {}) {
  const env = {
    AGENTIC_REMOTE_WHISPER_BIN: path.join(data, 'bin/whisper-cli'),
    AGENTIC_REMOTE_WHISPER_MODEL: path.join(data, 'models/ggml-small.bin'),
  }
  const paths = speechModelPaths(data, env, engine)
  const measurable = options.measurable ?? (() => undefined)
  const measurements = new SpeechModelMeasurements({
    dataDirectory: data,
    computerName: () => 'development',
    model: measurable as never,
    activity: () => ({ busy: false, started: 0 }),
  })
  return new LocalTranscriptionModels({
    computerName: () => 'development',
    engine,
    threads: 4,
    voiceSttProfile: options.voiceSttProfile,
    paths,
    measurable: measurable as never,
    measurements,
  })
}

const parakeetEngine = (data: string): TranscriptionEngineConfig => ({
  engine: 'parakeet',
  parakeet: {
    modelDirectory: path.join(data, 'models/oracle-voice/active/parakeet-ultra/sherpa-onnx-nemo-parakeet-tdt-0.6b-ultra-int8'),
    threads: 4,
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

    const parakeet = await (await catalogue(data, parakeetEngine(data))).snapshot()
    expect(parakeet.computerName).toBe('development')
    expect(parakeet.engine).toEqual({ name: 'parakeet', threads: 4 })
    expect(Object.fromEntries(parakeet.models.map((model) => [model.id, model.state]))).toEqual({
      'parakeet-ultra': 'in-use',
      'whisper-small': 'installed',
      'nemotron-streaming': 'installed',
      'zipformer-en': 'not-installed',
    })

    const whisper = await (await catalogue(data, { engine: 'whisper' }, { voiceSttProfile: 'zipformer' })).snapshot()
    expect(Object.fromEntries(whisper.models.map((model) => [model.id, model.state]))).toEqual({
      'parakeet-ultra': 'installed',
      'whisper-small': 'in-use',
      'nemotron-streaming': 'installed',
      // Oracle voice here is configured with it, wherever its files are.
      'zipformer-en': 'in-use',
    })
  })

  it('counts a streaming recognizer installed only with every file Oracle voice loads', async () => {
    const data = await dataDirectory()
    const zipformer = path.join(data, 'models/oracle-voice/active/fast-en/sherpa-onnx-streaming-zipformer-en-20M-2023-02-17')
    await touch(path.join(zipformer, 'tokens.txt'))
    const state = async () => (await (await catalogue(data, { engine: 'whisper' })).snapshot())
      .models.find((model) => model.id === 'zipformer-en')?.state
    expect(await state()).toBe('not-installed')
    for (const file of Object.values(ORACLE_VOICE_RECOGNIZER_FILES.zipformer)) await touch(path.join(zipformer, file))
    expect(await state()).toBe('installed')
  })

  it('drops the numbers of a model that is no longer installed', async () => {
    const data = await dataDirectory()
    const file = path.join(data, 'transcription/model-measurements.json')
    await mkdir(path.dirname(file), { recursive: true })
    await writeFile(file, JSON.stringify({
      schemaVersion: 1, measurements: { 'parakeet-ultra': measurement('sherpa-onnx-nemo-parakeet-tdt-0.6b-ultra-int8') },
    }))
    const parakeet = (await (await catalogue(data, { engine: 'whisper' })).snapshot())
      .models.find((model) => model.id === 'parakeet-ultra')
    expect(parakeet?.state).toBe('not-installed')
    expect(parakeet).not.toHaveProperty('measurement')
  })

  it('shows a measurement only for the installed version, and only measurable models offer measuring', async () => {
    const data = await dataDirectory()
    await installModels(data)
    const file = path.join(data, 'transcription/model-measurements.json')
    await mkdir(path.dirname(file), { recursive: true })
    const current = measurement('sherpa-onnx-nemo-parakeet-tdt-0.6b-ultra-int8')
    await writeFile(file, JSON.stringify({ schemaVersion: 1, measurements: { 'parakeet-ultra': current } }))
    const parakeetModel = { id: 'parakeet-ultra' } as MeasurableModel
    const models = await (await catalogue(data, parakeetEngine(data), {
      measurable: (id) => (id === 'parakeet-ultra' ? parakeetModel : undefined),
    })).snapshot()
    const parakeet = models.models.find((model) => model.id === 'parakeet-ultra')!
    expect(parakeet).toMatchObject({ measurable: true, measurement: current })
    expect(models.models.filter((model) => model.measurable).map((model) => model.id)).toEqual(['parakeet-ultra'])

    await writeFile(file, JSON.stringify({ schemaVersion: 1, measurements: { 'parakeet-ultra': measurement('an-older-export') } }))
    const older = await (await catalogue(data, parakeetEngine(data))).snapshot()
    expect(older.models.find((model) => model.id === 'parakeet-ultra')).not.toHaveProperty('measurement')
  })

  it('refuses to measure a model that is not installed, or one this release cannot measure, by name', async () => {
    const data = await dataDirectory()
    await installModels(data)
    const models = await catalogue(data, parakeetEngine(data))
    await expect(models.measure('zipformer-en')).rejects.toMatchObject({
      statusCode: 409, message: 'Zipformer English is not installed on development',
    })
    await expect(models.measure('nemotron-streaming')).rejects.toMatchObject({
      statusCode: 409, message: 'Nemotron 3.5 streaming cannot be measured here yet',
    })
  })

  it('lists the catalogue without states when the transcribing computer cannot be asked', () => {
    const models = unreachableTranscriptionModels('development', 'Update development to see its speech-to-text models')
    expect(models.unavailable).toBe('Update development to see its speech-to-text models')
    expect(models.models.map((model) => [model.id, model.state, model.measurable])).toEqual([
      ['parakeet-ultra', 'unknown', false],
      ['whisper-small', 'unknown', false],
      ['nemotron-streaming', 'unknown', false],
      ['zipformer-en', 'unknown', false],
    ])
  })
})
