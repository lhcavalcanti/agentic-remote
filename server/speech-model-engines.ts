import { createReadStream } from 'node:fs'
import path from 'node:path'
import { speechModelFacts, type SpeechModelId } from '../shared/transcription-models.js'
import { ParakeetWorker } from './parakeet-worker.js'
import { installedSpeechModels, type SpeechModelPaths } from './speech-model-catalog.js'
import type { MeasurableModel, OpenedModel } from './speech-model-measurement.js'
import {
  readTranscriptionEngineConfig,
  type ParakeetConfig,
  type TranscriptionEngineConfig,
} from './transcription-engine-config.js'
import { LocalTranscriptionService, localTranscriptionOptions } from './transcription-service.js'

export interface MeasurableSpeechModelsOptions {
  dataDirectory: string
  env: NodeJS.ProcessEnv
  /** What this computer transcribes with. */
  engine: TranscriptionEngineConfig
  paths: SpeechModelPaths
  /** The warm worker recordings and live dictation use, when Parakeet transcribes here. */
  parakeetWorker?: ParakeetWorker
  createParakeetWorker?: (config: ParakeetConfig) => ParakeetWorker
}

/**
 * How to measure each installed model through the path recordings take here:
 * upload, probe, conversion, then the engine. Parakeet uses the worker that
 * already transcribes when there is one, and otherwise loads one just for the
 * measurement. Oracle voice's streaming recognizers are not measured yet.
 */
export function measurableSpeechModels(
  options: MeasurableSpeechModelsOptions,
): (id: SpeechModelId) => MeasurableModel | undefined {
  return (id) => {
    if (!installedSpeechModels(options.paths).has(id)) return undefined
    if (id === 'parakeet-ultra') return parakeetModel(options)
    if (id === 'whisper-small') return whisperModel(options)
    return undefined
  }
}

function parakeetModel(options: MeasurableSpeechModelsOptions): MeasurableModel | undefined {
  const shared = options.engine.engine === 'parakeet' ? options.parakeetWorker : undefined
  let config: ParakeetConfig
  if (options.engine.engine === 'parakeet') {
    config = options.engine.parakeet
  } else {
    try {
      const configured = readTranscriptionEngineConfig(
        { ...options.env, AGENTIC_REMOTE_TRANSCRIPTION_ENGINE: 'parakeet' },
        options.dataDirectory,
      )
      if (configured.engine !== 'parakeet') return undefined
      config = { ...configured.parakeet, modelDirectory: options.paths.parakeetDirectory }
    } catch {
      return undefined
    }
  }
  const facts = speechModelFacts('parakeet-ultra')
  return {
    id: facts.id,
    name: facts.name,
    version: facts.version,
    engine: 'parakeet',
    threads: config.threads,
    open: async (signal) => {
      const worker = shared
        ?? (options.createParakeetWorker ?? ((workerConfig: ParakeetConfig) => new ParakeetWorker(workerConfig)))(config)
      try {
        await worker.start()
        signal.throwIfAborted()
        const service = await measuringService(options, {
          engine: { engine: 'parakeet', parakeet: config },
          parakeetWorker: worker,
        })
        return opened(service, async () => {
          if (!shared) await worker.stop()
        })
      } catch (error) {
        if (!shared) await worker.stop()
        throw error
      }
    },
  }
}

function whisperModel(options: MeasurableSpeechModelsOptions): MeasurableModel {
  const facts = speechModelFacts('whisper-small')
  return {
    id: facts.id,
    name: facts.name,
    version: facts.version,
    engine: 'whisper',
    threads: localTranscriptionOptions(options.dataDirectory, options.env).threads,
    open: async () => opened(await measuringService(options, {}), async () => undefined),
  }
}

/** A transcription service of its own, whose job files never meet a recording's. */
async function measuringService(
  options: MeasurableSpeechModelsOptions,
  engine: Pick<ConstructorParameters<typeof LocalTranscriptionService>[0], 'engine' | 'parakeetWorker'>,
): Promise<LocalTranscriptionService> {
  const service = new LocalTranscriptionService({
    ...localTranscriptionOptions(options.dataDirectory, options.env),
    dataDirectory: path.join(options.dataDirectory, 'tmp', 'model-measurement'),
    ...engine,
  })
  await service.initialize()
  return service
}

function opened(service: LocalTranscriptionService, release: () => Promise<void>): OpenedModel {
  return {
    transcribe: async (file, signal) => {
      const result = await service.transcribe({
        filename: path.basename(file),
        mimeType: 'audio/wav',
        stream: createReadStream(file),
        truncated: () => false,
      }, signal)
      return { transcript: result.transcript, ...(result.engine ? { engine: result.engine } : {}) }
    },
    close: async () => {
      await service.stop()
      await release()
    },
  }
}
