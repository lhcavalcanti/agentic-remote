import { lstatSync, statSync, type Stats } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import type { SpeechRecognizerKind } from './speech-model-assets.js'

/** What the transcription worker loads: Parakeet by default, or a model chosen in Settings. */
export interface ParakeetConfig {
  /** As configured; the worker validates the model files. */
  modelDirectory: string
  threads: number
  /** Unset for Parakeet. */
  recognizer?: SpeechRecognizerKind
}

/** Where `auto`, the default engine setting, looked for a Parakeet model, and what it found. */
export interface AutomaticEngineChoice {
  modelDirectory: string
  /** The first model file the directory lacks. */
  missingFile?: string
  /** The last setup could not install or verify the installed model. */
  setupFailed?: true
}

export type TranscriptionEngineConfig =
  | { engine: 'unavailable'; automatic: AutomaticEngineChoice }
  | { engine: 'delegated' }
  | { engine: 'parakeet'; parakeet: ParakeetConfig; automatic?: AutomaticEngineChoice }

/** The `voice-install` profile that installs the Parakeet model. */
export const PARAKEET_PROFILE_ID = 'parakeet-ultra'
export const PARAKEET_MODEL_NAME = 'sherpa-onnx-nemo-parakeet-tdt-0.6b-ultra-int8'

/** The files the Parakeet worker loads from its model directory. */
export const PARAKEET_MODEL_FILES = [
  'encoder.int8.onnx',
  'decoder.int8.onnx',
  'joiner.int8.onnx',
  'tokens.txt',
] as const

const MAX_DEFAULT_THREADS = 4

/**
 * Where setup records that it could not install or verify the installed
 * model, until a later setup or voice-install activates it again; `setup`
 * and `doctor` in bin/agentic-remote use the same path.
 */
export function parakeetSetupFailureRecord(dataDirectory: string): string {
  return path.join(dataDirectory, 'models', 'oracle-voice', 'setup-failures', PARAKEET_PROFILE_ID)
}

/** Where `agentic-remote voice-install parakeet-ultra` activates the model. */
export function installedParakeetModelDirectory(dataDirectory: string): string {
  return path.join(
    dataDirectory,
    'models',
    'oracle-voice',
    'active',
    PARAKEET_PROFILE_ID,
    PARAKEET_MODEL_NAME,
  )
}

/** `AGENTIC_REMOTE_PARAKEET_MODEL_DIR`, else where voice-install activates the model. */
export function parakeetModelDirectory(env: NodeJS.ProcessEnv, dataDirectory: string): string {
  const configured = env.AGENTIC_REMOTE_PARAKEET_MODEL_DIR?.trim()
  return configured ? path.resolve(dataDirectory, configured) : installedParakeetModelDirectory(dataDirectory)
}

/** Whether a directory holds every file the Parakeet worker loads. */
export function holdsParakeetModel(modelDirectory: string): boolean {
  return PARAKEET_MODEL_FILES.every((file) => isFile(path.join(modelDirectory, file)))
}

/**
 * Reads the engine this computer transcribes with. Only the computer that
 * transcribes reads it, so a hub delegating elsewhere ignores its own value.
 * Unset or `auto` chooses Parakeet when its model directory holds a model.
 */
export function readTranscriptionEngineConfig(
  env: NodeJS.ProcessEnv,
  dataDirectory: string,
  cpuCount: number = os.availableParallelism(),
): TranscriptionEngineConfig {
  const engine = env.AGENTIC_REMOTE_TRANSCRIPTION_ENGINE?.trim().toLowerCase() || 'auto'
  if (engine !== 'parakeet' && engine !== 'auto' && engine !== 'whisper') {
    throw new Error('AGENTIC_REMOTE_TRANSCRIPTION_ENGINE must be auto or parakeet')
  }
  const configuredDirectory = env.AGENTIC_REMOTE_PARAKEET_MODEL_DIR?.trim()
  const modelDirectory = parakeetModelDirectory(env, dataDirectory)
  let automatic: AutomaticEngineChoice | undefined
  if (engine !== 'parakeet') {
    const missingFile = PARAKEET_MODEL_FILES.find((file) => !isFile(path.join(modelDirectory, file)))
    if (missingFile) return { engine: 'unavailable', automatic: { modelDirectory, missingFile } }
    if (!configuredDirectory && setupFailedSinceActivation(dataDirectory)) {
      return { engine: 'unavailable', automatic: { modelDirectory, setupFailed: true } }
    }
    automatic = { modelDirectory }
  }
  return {
    engine: 'parakeet',
    parakeet: {
      modelDirectory,
      threads: parakeetThreads(env.AGENTIC_REMOTE_PARAKEET_THREADS, cpuCount),
    },
    ...(automatic ? { automatic } : {}),
  }
}

/** Unreadable counts as missing without failing app startup. */
function isFile(file: string): boolean {
  return metadata(file, statSync)?.isFile() === true
}

/** Whether setup failed to install or verify the model after it was last activated. */
function setupFailedSinceActivation(dataDirectory: string): boolean {
  return failedSinceActivation(parakeetSetupFailureRecord(dataDirectory), path.dirname(installedParakeetModelDirectory(dataDirectory)))
}

/** Whether a setup failure record is newer than the profile activation it concerns. */
export function failedSinceActivation(failureRecord: string, activation: string): boolean {
  const failed = metadata(failureRecord, statSync)
  if (!failed) return false
  // voice-install replaces this link each time it activates the profile.
  const activated = metadata(activation, lstatSync)
  return !activated || activated.mtimeMs <= failed.mtimeMs
}

function metadata(file: string, read: (file: string) => Stats): Stats | undefined {
  try {
    return read(file)
  } catch {
    return undefined
  }
}

/**
 * Threads for a model chosen in Settings where Parakeet is not the engine
 * (AGENTIC_REMOTE_PARAKEET_THREADS). Nothing else reads the setting then, so
 * an unusable value falls back to the default rather than stopping the server.
 */
export function transcriptionWorkerThreads(env: NodeJS.ProcessEnv, cpuCount: number = os.availableParallelism()): number {
  try {
    return parakeetThreads(env.AGENTIC_REMOTE_PARAKEET_THREADS, cpuCount)
  } catch {
    return parakeetThreads(undefined, cpuCount)
  }
}

function parakeetThreads(value: string | undefined, cpuCount: number): number {
  const configured = value?.trim()
  if (!configured) return Math.max(1, Math.min(MAX_DEFAULT_THREADS, cpuCount))
  const threads = /^\d+$/.test(configured) ? Number(configured) : Number.NaN
  if (!Number.isInteger(threads) || threads < 1 || threads > 16) {
    throw new Error('AGENTIC_REMOTE_PARAKEET_THREADS must be an integer from 1 to 16')
  }
  return threads
}
