import type { SpeechModelId } from '../shared/transcription-models.js'
import { ORACLE_VOICE_RECOGNIZER_FILES } from './oracle-voice-config.js'
import { PARAKEET_MODEL_FILES } from './transcription-engine-config.js'

/** How the transcription worker loads a model: Parakeet whole windows, the others as streams. */
export type SpeechRecognizerKind = 'parakeet' | 'nemotron' | 'zipformer'

/**
 * The one asset Settings downloads for a model: its speech-to-text archive,
 * as pinned in config/oracle-voice-profiles.json (a test keeps them in step).
 * A profile's voice and other assets are never fetched from Settings.
 */
export interface SpeechModelAsset {
  profile: string
  assetId: string
  url: string
  bytes: number
  sha256: string
  expandedBytes: number
  entryCount: number
  archive: 'tar.bz2'
  /** The archive's one top-level directory, named after the pinned build. */
  directory: string
  recognizer: SpeechRecognizerKind
  /** What the recognizer loads, relative to `directory`. */
  files: readonly string[]
}

/** What each recognizer loads from its model directory. */
export const RECOGNIZER_FILES: Readonly<Record<SpeechRecognizerKind, readonly string[]>> = {
  parakeet: [...PARAKEET_MODEL_FILES],
  nemotron: ['tokens.txt', ...Object.values(ORACLE_VOICE_RECOGNIZER_FILES.nemotron)],
  zipformer: ['tokens.txt', ...Object.values(ORACLE_VOICE_RECOGNIZER_FILES.zipformer)],
}

export const SPEECH_MODEL_ASSETS: Readonly<Record<SpeechModelId, SpeechModelAsset>> = {
  'parakeet-ultra': {
    profile: 'parakeet-ultra',
    assetId: 'parakeet-tdt-0.6b-ultra-int8',
    url: 'https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/sherpa-onnx-nemo-parakeet-tdt-0.6b-ultra-int8.tar.bz2',
    bytes: 487_134_290,
    sha256: 'd216b71d7f628b3f2f2a20ee7ead39ff0b075984959eb4bf6ddf8dc8da737c09',
    expandedBytes: 671_342_366,
    entryCount: 11,
    archive: 'tar.bz2',
    directory: 'sherpa-onnx-nemo-parakeet-tdt-0.6b-ultra-int8',
    recognizer: 'parakeet',
    files: RECOGNIZER_FILES.parakeet,
  },
  'nemotron-streaming': {
    profile: 'multilingual-quality',
    assetId: 'nemotron-3.5-160ms-int8',
    url: 'https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/sherpa-onnx-nemotron-3.5-asr-streaming-0.6b-160ms-int8-2026-06-11.tar.bz2',
    bytes: 475_273_363,
    sha256: 'a81909a1780d84cff16d73c15e13e67d9d81d8839faf14870d507d8499f7a61a',
    expandedBytes: 684_574_987,
    entryCount: 16,
    archive: 'tar.bz2',
    directory: 'sherpa-onnx-nemotron-3.5-asr-streaming-0.6b-160ms-int8-2026-06-11',
    recognizer: 'nemotron',
    files: RECOGNIZER_FILES.nemotron,
  },
  'zipformer-en': {
    profile: 'fast-en',
    assetId: 'zipformer-en-20m',
    url: 'https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/sherpa-onnx-streaming-zipformer-en-20M-2023-02-17.tar.bz2',
    bytes: 127_887_156,
    sha256: '9c559283e8498d3fe95913c79ca1cb454bb26281ac2b102b41306c7d752765d9',
    expandedBytes: 136_398_588,
    entryCount: 15,
    archive: 'tar.bz2',
    directory: 'sherpa-onnx-streaming-zipformer-en-20M-2023-02-17',
    recognizer: 'zipformer',
    files: RECOGNIZER_FILES.zipformer,
  },
}
