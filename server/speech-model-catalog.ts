import { lstatSync, readdirSync, realpathSync, statSync } from 'node:fs'
import path from 'node:path'
import {
  MANAGEMENT_FAILURE_MESSAGE_MAX,
  SPEECH_MODELS,
  SPEECH_MODEL_IDS,
  speechModelFacts,
  type DownloadProgress,
  type ManagementFailure,
  type SpeechModel,
  type SpeechModelId,
  type SpeechModelState,
  type SwitchProgress,
  type TranscriptionModels,
} from '../shared/transcription-models.js'
import type { OracleVoiceSttProfile } from './oracle-voice-config.js'
import type { ParakeetWorkerState } from './parakeet-worker.js'
import { RECOGNIZER_FILES, SPEECH_MODEL_ASSETS } from './speech-model-assets.js'
import { failedSinceActivation, parakeetSetupFailureRecord } from './transcription-engine-config.js'

/** Where this computer keeps, or would keep, each model. */
export interface SpeechModelPaths {
  /** AGENTIC_REMOTE_PARAKEET_MODEL_DIR, when it names Parakeet's directory. */
  configuredParakeet?: string
  /** Where setup and voice-install activate each profile. */
  voiceProfiles: string
  /** Where Settings installs the models it downloads, one directory per pinned build. */
  downloads: string
  /** Where setup records that it could not install or verify Parakeet. */
  parakeetSetupFailure: string
  /** Whether that record keeps setup's Parakeet out, as with the default `auto` engine; a forced `parakeet` loads it anyway. */
  honourSetupFailure: boolean
}

export type SpeechModelInstallation = NonNullable<SpeechModel['installedBy']>

export interface SpeechModelLocation {
  directory: string
  installedBy: SpeechModelInstallation
}

export function speechModelPaths(dataDirectory: string, env: NodeJS.ProcessEnv): SpeechModelPaths {
  const configured = env.AGENTIC_REMOTE_PARAKEET_MODEL_DIR?.trim()
  return {
    ...(configured ? { configuredParakeet: path.resolve(dataDirectory, configured) } : {}),
    voiceProfiles: path.join(dataDirectory, 'models', 'oracle-voice', 'active'),
    downloads: path.join(dataDirectory, 'models', 'speech'),
    parakeetSetupFailure: parakeetSetupFailureRecord(dataDirectory),
    honourSetupFailure: (env.AGENTIC_REMOTE_TRANSCRIPTION_ENGINE?.trim().toLowerCase() || 'auto') !== 'parakeet',
  }
}

/**
 * Where each installed model is, by the files its recognizer loads: the
 * configured Parakeet directory instead of setup's when one is set, a voice
 * profile's speech-to-text directory, then what Settings downloaded. Setup's
 * Parakeet does not count once setup has failed to verify it, as with the
 * default `auto` engine, unless the engine is forced to `parakeet`.
 */
export function speechModelLocations(paths: SpeechModelPaths): Partial<Record<SpeechModelId, SpeechModelLocation>> {
  const locations: Partial<Record<SpeechModelId, SpeechModelLocation>> = {}
  for (const id of SPEECH_MODEL_IDS) {
    const asset = SPEECH_MODEL_ASSETS[id]
    const install = path.join(paths.voiceProfiles, asset.profile, asset.directory)
    const installedBy = id === 'parakeet-ultra' ? 'setup' : 'voice-install'
    // A configured directory that is setup's own install is still setup's.
    const installedByProfile: SpeechModelLocation = id === 'parakeet-ultra' && paths.configuredParakeet
      ? { directory: paths.configuredParakeet, installedBy: sameDirectory(paths.configuredParakeet, install) ? 'setup' : 'configured' }
      : { directory: install, installedBy }
    const rejected = id === 'parakeet-ultra' && !paths.configuredParakeet && paths.honourSetupFailure
      && failedSinceActivation(paths.parakeetSetupFailure, path.dirname(install))
    const candidates = [
      ...(rejected ? [] : [installedByProfile]),
      { directory: path.join(paths.downloads, asset.directory), installedBy: 'settings' as const },
    ]
    const found = candidates.find((candidate) => RECOGNIZER_FILES[asset.recognizer]
      .every((file) => isFile(path.join(candidate.directory, file))))
    if (found) locations[id] = found
  }
  return locations
}

export interface TranscriptionModelsSource {
  snapshot(): Promise<TranscriptionModels>
}

/** What Settings is doing with this computer's models. */
export interface SpeechModelManagement {
  downloading(): DownloadProgress | undefined
  switching(): SwitchProgress | undefined
  lastFailure(): ManagementFailure | undefined
}

export interface LocalTranscriptionModelsOptions {
  computerName: () => string
  /** False on a hub that sends its recordings to another computer. */
  transcribes: boolean
  threads?: number
  /** The worker recordings use and the model it runs; one that has failed leaves transcription unavailable here. */
  worker?: { readonly state: ParakeetWorkerState; readonly model?: SpeechModelId }
  /** The recognizer Oracle voice runs here, when it runs here, and the directory it loads it from. */
  voiceSttProfile?: OracleVoiceSttProfile
  voiceSttDirectory?: string
  paths: SpeechModelPaths
  /** Present where Settings can download, delete, and switch models. */
  management?: SpeechModelManagement
}

/** This computer's speech-to-text models, which of them it uses, and what Settings is doing with them. */
export class LocalTranscriptionModels implements TranscriptionModelsSource {
  readonly #options: LocalTranscriptionModelsOptions

  constructor(options: LocalTranscriptionModelsOptions) {
    this.#options = options
  }

  /** The model recordings and dictation use here, if it can transcribe. */
  active(locations = speechModelLocations(this.#options.paths)): SpeechModelId | undefined {
    const { transcribes, worker } = this.#options
    if (!transcribes || !worker?.model || worker.state === 'failed') return undefined
    return locations[worker.model] ? worker.model : undefined
  }

  async snapshot(): Promise<TranscriptionModels> {
    const { computerName, transcribes, threads, management } = this.#options
    const locations = speechModelLocations(this.#options.paths)
    const active = this.active(locations)
    const download = management?.downloading()
    const switching = management?.switching()
    const lastFailure = management?.lastFailure()
    return {
      computerName: computerName(),
      ...(!transcribes
        ? {}
        : { engine: active
          ? { name: 'parakeet' as const, ...(threads ? { threads } : {}), model: active }
          : { name: 'parakeet' as const, available: false } }),
      ...(management ? { manageable: true } : {}),
      models: SPEECH_MODELS.map((facts) => {
        const location = locations[facts.id]
        const oracleVoice = SPEECH_MODEL_ASSETS[facts.id].recognizer === this.#options.voiceSttProfile
        const state: SpeechModelState = facts.id === active || oracleVoice
          ? 'in-use'
          : location ? 'installed' : 'not-installed'
        return {
          ...facts,
          version: this.#version(facts.id, facts.version, location, oracleVoice),
          state,
          measurable: false,
          ...(location
            ? {
                installedBy: location.installedBy,
                usedBytes: directoryBytes(location.directory),
                // As the delete guard has it: not while the worker holds it, even after a failure, nor while switching to it.
                removable: Boolean(management) && location.installedBy === 'settings' && state === 'installed'
                  && this.#options.worker?.model !== facts.id && switching?.modelId !== facts.id,
              }
            : {}),
          ...(oracleVoice ? { oracleVoice: true } : {}),
        }
      }),
      ...(download ? { download } : {}),
      ...(switching ? { switching } : {}),
      ...(lastFailure ? { lastFailure: { ...lastFailure, message: clipped(lastFailure.message, MANAGEMENT_FAILURE_MESSAGE_MAX) } } : {}),
    }
  }

  /**
   * The pinned build where setup, voice-install, or Settings put it, however
   * the directory is named; any other directory holds weights this release
   * cannot vouch for, so its card shows no published figures.
   */
  #version(id: SpeechModelId, pinned: string, location: SpeechModelLocation | undefined, oracleVoice: boolean): string {
    if (location?.installedBy === 'configured') return CUSTOM_BUILD
    const { voiceSttDirectory, paths } = this.#options
    if (oracleVoice && voiceSttDirectory) {
      const asset = SPEECH_MODEL_ASSETS[id]
      const pinnedPlaces = [path.join(paths.voiceProfiles, asset.profile, asset.directory), path.join(paths.downloads, asset.directory)]
      if (!pinnedPlaces.some((place) => sameDirectory(voiceSttDirectory, place))) return CUSTOM_BUILD
    }
    return pinned
  }
}

/** The build reported for weights in a directory this release did not install. */
export const CUSTOM_BUILD = 'custom'

/** Whether two paths name the same directory, followed through links. */
export function sameDirectory(left: string, right: string): boolean {
  try {
    return realpathSync(left) === realpathSync(right)
  } catch {
    return false
  }
}

/** The catalogue alone, for a transcribing computer that cannot say what it holds. */
export function unreachableTranscriptionModels(computerName: string, reason: string): TranscriptionModels {
  return {
    computerName,
    models: SPEECH_MODEL_IDS.map((id) => ({ ...speechModelFacts(id), state: 'unknown', measurable: false })),
    unavailable: reason,
  }
}

/** The size of a model's files, following the link a profile is activated through but none inside it. */
function directoryBytes(directory: string): number {
  let total = 0
  const pending = [realpathOrSelf(directory)]
  while (pending.length > 0) {
    const current = pending.pop()!
    let names: string[]
    try {
      names = readdirSync(current)
    } catch {
      continue
    }
    for (const name of names) {
      const entry = path.join(current, name)
      try {
        const metadata = lstatSync(entry)
        if (metadata.isDirectory()) pending.push(entry)
        else if (metadata.isFile()) total += metadata.size
      } catch {
        // Gone between the listing and the look.
      }
    }
  }
  return total
}

function realpathOrSelf(directory: string): string {
  try {
    return realpathSync(directory)
  } catch {
    return directory
  }
}

/** A message cut to a limit, ending in an ellipsis where it was cut. */
function clipped(text: string, limit: number): string {
  return text.length <= limit ? text : `${text.slice(0, limit - 1)}…`
}

function isFile(file: string): boolean {
  try {
    return statSync(file).isFile()
  } catch {
    return false
  }
}
