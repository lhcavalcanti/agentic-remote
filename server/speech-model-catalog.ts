import { statSync } from 'node:fs'
import path from 'node:path'
import {
  SPEECH_MODELS,
  SPEECH_MODEL_IDS,
  speechModelFacts,
  type MeasurementProgress,
  type SpeechModelId,
  type SpeechModelState,
  type TranscriptionModels,
} from '../shared/transcription-models.js'
import { ORACLE_VOICE_RECOGNIZER_FILES, type OracleVoiceSttProfile } from './oracle-voice-config.js'
import type { ParakeetWorkerState } from './parakeet-worker.js'
import { MeasurementRefusal, type MeasurableModel, type SpeechModelMeasurements } from './speech-model-measurement.js'
import {
  holdsParakeetModel,
  parakeetModelDirectory,
  type TranscriptionEngineConfig,
} from './transcription-engine-config.js'

/** The voice-install profile and Oracle voice recognizer behind each streaming model. */
const VOICE_PROFILES: Partial<Record<SpeechModelId, { profile: string; recognizer: OracleVoiceSttProfile }>> = {
  'nemotron-streaming': { profile: 'multilingual-quality', recognizer: 'nemotron' },
  'zipformer-en': { profile: 'fast-en', recognizer: 'zipformer' },
}

/** Where this computer keeps, or would keep, each model. */
export interface SpeechModelPaths {
  parakeetDirectory: string
  /** Where voice-install activates each profile. */
  voiceProfiles: string
}

export function speechModelPaths(
  dataDirectory: string,
  env: NodeJS.ProcessEnv,
  engine: TranscriptionEngineConfig,
): SpeechModelPaths {
  return {
    parakeetDirectory: engine.engine === 'parakeet'
      ? engine.parakeet.modelDirectory
      : parakeetModelDirectory(env, dataDirectory),
    voiceProfiles: path.join(dataDirectory, 'models', 'oracle-voice', 'active'),
  }
}

/** Which models this computer holds, by the files each one loads. */
export function installedSpeechModels(paths: SpeechModelPaths): Set<SpeechModelId> {
  const installed = new Set<SpeechModelId>()
  if (holdsParakeetModel(paths.parakeetDirectory)) installed.add('parakeet-ultra')
  for (const [id, voice] of Object.entries(VOICE_PROFILES) as Array<[SpeechModelId, { profile: string; recognizer: OracleVoiceSttProfile }]>) {
    const directory = path.join(paths.voiceProfiles, voice.profile, speechModelFacts(id).version)
    const files = ['tokens.txt', ...Object.values(ORACLE_VOICE_RECOGNIZER_FILES[voice.recognizer])]
    if (files.every((file) => isFile(path.join(directory, file)))) installed.add(id)
  }
  return installed
}

export interface TranscriptionModelsSource {
  snapshot(): Promise<TranscriptionModels>
  measure(id: SpeechModelId): Promise<MeasurementProgress>
}

export interface LocalTranscriptionModelsOptions {
  computerName: () => string
  /** What this computer transcribes with. */
  engine: TranscriptionEngineConfig
  /** The worker recordings use; one that has failed leaves Parakeet unavailable here. */
  worker?: { readonly state: ParakeetWorkerState }
  /** The recognizer Oracle voice runs here, when it runs here. */
  voiceSttProfile?: OracleVoiceSttProfile
  paths: SpeechModelPaths
  measurable: (id: SpeechModelId) => MeasurableModel | undefined
  measurements: SpeechModelMeasurements
}

/** This computer's speech-to-text models, what it uses, and how each measured here. */
export class LocalTranscriptionModels implements TranscriptionModelsSource {
  readonly #options: LocalTranscriptionModelsOptions

  constructor(options: LocalTranscriptionModelsOptions) {
    this.#options = options
  }

  async snapshot(): Promise<TranscriptionModels> {
    const { computerName, engine, measurements } = this.#options
    const installed = installedSpeechModels(this.#options.paths)
    const results = await measurements.results()
    const measuring = measurements.progress()
    const lastFailure = measurements.lastFailure()
    const reported = engineReport(engine, this.#transcribing(installed))
    return {
      computerName: computerName(),
      ...(reported ? { engine: reported } : {}),
      models: SPEECH_MODELS.map((facts) => {
        const state = this.#state(facts.id, installed)
        // A model that is gone shows no numbers, whatever it measured before.
        const measurement = state === 'not-installed' ? undefined : results[facts.id]
        return {
          ...facts,
          state,
          measurable: state !== 'not-installed' && this.#options.measurable(facts.id) !== undefined,
          ...(measurement && measurement.modelVersion === facts.version ? { measurement } : {}),
        }
      }),
      ...(measuring ? { measuring } : {}),
      ...(lastFailure ? { lastFailure } : {}),
    }
  }

  async measure(id: SpeechModelId): Promise<MeasurementProgress> {
    const computer = this.#options.computerName()
    const facts = speechModelFacts(id)
    if (this.#state(id, installedSpeechModels(this.#options.paths)) === 'not-installed') {
      throw new MeasurementRefusal(`${facts.name} is not installed on ${computer}`, 409)
    }
    if (!this.#options.measurable(id)) {
      throw new MeasurementRefusal(`${facts.name} cannot be measured here yet`, 409)
    }
    return this.#options.measurements.start(id)
  }

  #state(id: SpeechModelId, installed: Set<SpeechModelId>): SpeechModelState {
    const { voiceSttProfile } = this.#options
    // Oracle voice checked its recognizer's files when it started, wherever they are.
    if (VOICE_PROFILES[id] && VOICE_PROFILES[id].recognizer === voiceSttProfile) return 'in-use'
    if (!installed.has(id)) return 'not-installed'
    return id === 'parakeet-ultra' && this.#transcribing(installed) ? 'in-use' : 'installed'
  }

  /** Whether Parakeet can transcribe here: chosen, its model files present, and its worker not failed. */
  #transcribing(installed: Set<SpeechModelId>): boolean {
    const { engine, worker } = this.#options
    return engine.engine === 'parakeet' && installed.has('parakeet-ultra') && worker?.state !== 'failed'
  }
}

/** Parakeet, and whether it can transcribe here; a hub that sends recordings elsewhere has none. */
function engineReport(engine: TranscriptionEngineConfig, transcribing: boolean): TranscriptionModels['engine'] {
  if (engine.engine === 'delegated') return undefined
  return engine.engine === 'parakeet' && transcribing
    ? { name: 'parakeet', threads: engine.parakeet.threads }
    : { name: 'parakeet', available: false }
}

/** The catalogue alone, for a transcribing computer that cannot say what it holds. */
export function unreachableTranscriptionModels(computerName: string, reason: string): TranscriptionModels {
  return {
    computerName,
    models: SPEECH_MODEL_IDS.map((id) => ({ ...speechModelFacts(id), state: 'unknown', measurable: false })),
    unavailable: reason,
  }
}

function isFile(file: string): boolean {
  try {
    return statSync(file).isFile()
  } catch {
    return false
  }
}
