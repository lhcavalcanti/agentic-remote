import { z } from 'zod'

/** The speech-to-text models this release knows, in the order Settings lists them. */
export const SPEECH_MODEL_IDS = ['parakeet-ultra', 'nemotron-streaming', 'zipformer-en'] as const
export const speechModelIdSchema = z.enum(SPEECH_MODEL_IDS)
export type SpeechModelId = z.infer<typeof speechModelIdSchema>

const computerName = z.string().min(1).max(200)
const timestamp = z.iso.datetime({ offset: true })

export const speechModelStateSchema = z.enum(['in-use', 'installed', 'not-installed', 'unknown'])
export type SpeechModelState = z.infer<typeof speechModelStateSchema>

export const speechModelSchema = z.object({
  id: speechModelIdSchema,
  name: z.string().min(1).max(80),
  description: z.string().max(300),
  version: z.string().min(1).max(200),
  /**
   * What the model was pinned for: recordings and dictation, or Oracle voice
   * conversations. Since 3.4 any of them can transcribe recordings and dictation.
   */
  use: z.enum(['transcription', 'conversation']),
  downloadBytes: z.number().int().positive().optional(),
  diskBytes: z.number().int().positive().optional(),
  languages: z.string().min(1).max(120),
  licence: z.string().min(1).max(120),
  licenceUrl: z.url({ protocol: /^https$/ }).max(500).optional(),
  state: speechModelStateSchema,
  /**
   * Always false: releases 2.16 to 3.2 measured models on the computer and
   * read this from it. Sent until no hub runs those releases, and read as
   * false from those releases' nodes, since nothing measures any more.
   */
  measurable: z.boolean().transform(() => false as const).optional(),
  /**
   * What put it there: the AGENTIC_REMOTE_PARAKEET_MODEL_DIR setting, setup
   * (the default model), voice-install (an Oracle voice profile), or Settings.
   */
  installedBy: z.enum(['configured', 'setup', 'voice-install', 'settings']).optional(),
  /** Bytes its files take on that computer's disk. */
  usedBytes: z.number().int().nonnegative().optional(),
  /** Whether Settings may delete it there: downloaded there, and in use by nothing. */
  removable: z.boolean().optional(),
  /** Whether Oracle voice there runs it. */
  oracleVoice: z.boolean().optional(),
})

export type SpeechModel = z.output<typeof speechModelSchema>

export type SpeechModelFacts = Omit<SpeechModel, 'state' | 'measurable' | 'installedBy' | 'usedBytes' | 'removable' | 'oracleVoice'>

/**
 * The speech-to-text models this release runs. They mirror their pinned
 * assets in config/oracle-voice-profiles.json, which a test keeps in step
 * (server/speech-model-catalog.test.ts).
 */
export const SPEECH_MODELS: readonly SpeechModelFacts[] = [
  {
    id: 'parakeet-ultra',
    name: 'Parakeet Ultra',
    description: 'NVIDIA Parakeet TDT 0.6B v3, post-trained by Moondream. Transcribes recordings and live dictation.',
    version: 'sherpa-onnx-nemo-parakeet-tdt-0.6b-ultra-int8',
    use: 'transcription',
    downloadBytes: 487_134_290,
    diskBytes: 671_342_366,
    languages: '25 European languages',
    licence: 'CC-BY-4.0',
    licenceUrl: 'https://huggingface.co/moondream/parakeet-ultra',
  },
  {
    id: 'nemotron-streaming',
    name: 'Nemotron 3.5 streaming',
    description: 'NVIDIA Nemotron 3.5 streaming recognizer for 40 language-locales, which detects the language itself. Oracle voice’s multilingual-quality profile runs it too.',
    version: 'sherpa-onnx-nemotron-3.5-asr-streaming-0.6b-160ms-int8-2026-06-11',
    use: 'conversation',
    downloadBytes: 475_273_363,
    diskBytes: 684_574_987,
    languages: '40 language-locales',
    licence: 'OpenMDW-1.1',
    licenceUrl: 'https://openmdw.ai/license/1-1/',
  },
  {
    id: 'zipformer-en',
    name: 'Zipformer English',
    description: 'A small, fast streaming English recognizer for modest hardware; it writes in lower case without punctuation. Oracle voice’s fast-en profile runs it too.',
    version: 'sherpa-onnx-streaming-zipformer-en-20M-2023-02-17',
    use: 'conversation',
    downloadBytes: 127_887_156,
    diskBytes: 136_398_588,
    languages: 'English',
    licence: 'Apache-2.0',
    licenceUrl: 'https://www.apache.org/licenses/LICENSE-2.0',
  },
]

export function speechModelFacts(id: SpeechModelId): SpeechModelFacts {
  return SPEECH_MODELS.find((model) => model.id === id)!
}

/** Drops what fails to parse, so a newer computer's extra model or state does not hide the rest. */
function tolerant<T extends z.ZodType>(schema: T) {
  return z.unknown().transform((value) => {
    const parsed = schema.safeParse(value)
    return parsed.success ? parsed.data as z.infer<T> : undefined
  })
}

export const downloadProgressSchema = z.object({
  modelId: speechModelIdSchema,
  /** Fetching the archive, checking its digest, then unpacking and installing it. */
  phase: z.enum(['downloading', 'verifying', 'installing']),
  receivedBytes: z.number().int().nonnegative(),
  totalBytes: z.number().int().positive(),
  startedAt: timestamp,
})
export type DownloadProgress = z.infer<typeof downloadProgressSchema>

export const switchProgressSchema = z.object({
  modelId: speechModelIdSchema,
  /** Loading the model beside the current one, then waiting for recordings and dictation to finish. */
  phase: z.enum(['loading', 'waiting']),
  startedAt: timestamp,
})
export type SwitchProgress = z.infer<typeof switchProgressSchema>

/** The longest failure message a list of models carries. */
export const MANAGEMENT_FAILURE_MESSAGE_MAX = 300

export const managementFailureSchema = z.object({
  modelId: speechModelIdSchema,
  action: z.enum(['download', 'use', 'delete']),
  message: z.string().min(1).max(MANAGEMENT_FAILURE_MESSAGE_MAX),
  at: timestamp,
})
export type ManagementFailure = z.infer<typeof managementFailureSchema>

export type TranscriptionModelAction = 'download' | 'cancel-download' | 'delete' | 'use'

/** Each action's route below `/api/transcription/models/:modelId` (and `/node-api/…`), and its success status. */
export const TRANSCRIPTION_MODEL_ACTIONS: ReadonlyArray<{
  action: TranscriptionModelAction
  method: 'POST' | 'DELETE'
  suffix: '' | '/download' | '/use'
  status: 200 | 202
  verb: string
}> = [
  { action: 'download', method: 'POST', suffix: '/download', status: 202, verb: 'start downloading' },
  { action: 'cancel-download', method: 'DELETE', suffix: '/download', status: 200, verb: 'cancel the download of' },
  { action: 'delete', method: 'DELETE', suffix: '', status: 200, verb: 'delete' },
  { action: 'use', method: 'POST', suffix: '/use', status: 202, verb: 'switch to' },
]

export const transcriptionModelsSchema = z.object({
  /** The computer that transcribes for this hub. */
  computerName,
  engine: tolerant(z.object({
    name: z.enum(['parakeet']),
    threads: z.number().int().positive().max(1_024).optional(),
    /** False when that computer has no model to load or its worker failed, so recordings and dictation fail there. */
    available: z.boolean().optional(),
    /** The model it transcribes with; before 3.4 always Parakeet Ultra. */
    model: speechModelIdSchema.optional(),
  })).optional(),
  /** Whether that computer can download, delete, and switch its models (3.4 and later). */
  manageable: z.boolean().optional(),
  download: tolerant(downloadProgressSchema).optional(),
  switching: tolerant(switchProgressSchema).optional(),
  lastFailure: tolerant(managementFailureSchema).optional(),
  models: z.array(z.unknown()).max(50).transform((models) => models.flatMap((model) => {
    const parsed = speechModelSchema.safeParse(model)
    return parsed.success ? [parsed.data] : []
  })).refine((models) => models.length > 0, 'The list names no speech-to-text model this release knows'),
  /** Why the transcribing computer could not report its own models. */
  unavailable: z.string().min(1).max(300).optional(),
})
export const PINNED_TRANSCRIPTION_MODELS_PATH = '/api/transcription/pinned-models'

export const hubTranscriptionModelsSchema = transcriptionModelsSchema.extend({
  owner: z.object({ computerId: z.string().min(1).max(200), lifecycleGeneration: z.string().min(1).max(200) }).optional(),
})
export type TranscriptionModels = z.infer<typeof hubTranscriptionModelsSchema>

/** Where a published figure comes from. */
export interface BenchmarkSource {
  /** Link text naming the publication. */
  name: string
  url: string
  /** ISO date the figures were published, or, for an undated page, read. */
  date: string
  dated: 'published' | 'retrieved'
}

/** Speed as its source published it: one device, on named audio. */
export interface SpeedBenchmark {
  /**
   * `times-real-time`: seconds of audio per second of processing;
   * `real-time-factor`: processing time over audio time;
   * `concurrent-streams`: live streams one device keeps up with at once.
   */
  measure: 'times-real-time' | 'real-time-factor' | 'concurrent-streams'
  value: number
  /** The audio, or the setting, the figure was measured with. */
  testSet: string
  hardware: string
  source: BenchmarkSource
}

/** Error rates in percent, as their source published them. */
export interface QualityBenchmark {
  /** The source's own average when it gives one, else its hardest English test set. */
  wordErrorRate: number
  /** Set when the average also counts characters, as for Japanese and Korean. */
  errors?: 'words-and-characters'
  testSet: string
  /** Where it ran, as the source says, or that it does not say. */
  hardware: string
  /** The same source's figures by language, or on an easier test set. */
  more: Array<{ label: string; wordErrorRate: number }>
  /** The test set of all of `more`, when it is not the headline's. */
  moreTestSet?: string
  source: BenchmarkSource
}

export interface SpeechModelBenchmarks {
  /** The pinned build the figures were checked against; a new pin needs them checked again. */
  version: string
  speed?: SpeedBenchmark
  quality?: QualityBenchmark
  /** What was measured, and how it differs from what this app runs: say so when it is only the base model. */
  caveat: string
}

const MOONDREAM_CARD: BenchmarkSource = {
  name: 'Moondream model card',
  url: 'https://huggingface.co/moondream/parakeet-ultra',
  date: '2026-09-22',
  dated: 'published',
}

const NVIDIA_NEMOTRON_CARD: BenchmarkSource = {
  name: 'NVIDIA model card',
  url: 'https://huggingface.co/nvidia/nemotron-3.5-asr-streaming-0.6b',
  date: '2026-06-04',
  dated: 'published',
}

/**
 * Figures published for each model, never measured here; see
 * docs/design/speech-to-text-models.md for how they were chosen.
 */
export const SPEECH_MODEL_BENCHMARKS: Readonly<Record<SpeechModelId, SpeechModelBenchmarks>> = {
  'parakeet-ultra': {
    version: 'sherpa-onnx-nemo-parakeet-tdt-0.6b-ultra-int8',
    speed: {
      measure: 'times-real-time',
      value: 9_743,
      testSet: 'LibriSpeech test-clean',
      hardware: 'one NVIDIA B200 GPU with 128 requests at a time',
      source: MOONDREAM_CARD,
    },
    quality: {
      wordErrorRate: 5.8,
      testSet: 'Average of the Open ASR Leaderboard’s 7 English test sets',
      hardware: 'on an NVIDIA GPU',
      more: [
        { label: 'English', wordErrorRate: 3.55 },
        { label: 'Portuguese', wordErrorRate: 3.96 },
      ],
      moreTestSet: 'FLEURS',
      source: MOONDREAM_CARD,
    },
    caveat: 'Published for the full-precision model on an NVIDIA GPU. This app runs its int8 sherpa-onnx build on the CPU, which is slower, and its words can differ slightly.',
  },
  'nemotron-streaming': {
    version: 'sherpa-onnx-nemotron-3.5-asr-streaming-0.6b-160ms-int8-2026-06-11',
    speed: {
      measure: 'concurrent-streams',
      value: 480,
      testSet: '160 ms chunks, audio not stated',
      hardware: 'one NVIDIA H100 GPU',
      source: NVIDIA_NEMOTRON_CARD,
    },
    quality: {
      wordErrorRate: 10,
      errors: 'words-and-characters',
      testSet: 'FLEURS, average of 19 locales (characters for Japanese and Korean), 160 ms chunks with the language given',
      hardware: 'hardware not stated',
      more: [
        { label: 'English', wordErrorRate: 8.88 },
        { label: 'Portuguese', wordErrorRate: 6.1 },
      ],
      source: NVIDIA_NEMOTRON_CARD,
    },
    caveat: 'Published for the full-precision model on NVIDIA GPUs; it averages 10.67% when it detects the language itself. This app runs the int8 sherpa-onnx build of its 160 ms setting on the CPU.',
  },
  'zipformer-en': {
    version: 'sherpa-onnx-streaming-zipformer-en-20M-2023-02-17',
    speed: {
      measure: 'real-time-factor',
      value: 0.038,
      testSet: 'One LibriSpeech clip',
      hardware: 'one CPU thread',
      source: {
        name: 'sherpa-onnx documentation',
        url: 'https://k2-fsa.github.io/sherpa/onnx/pretrained_models/online-transducer/zipformer-transducer-models.html#csukuangfj-sherpa-onnx-streaming-zipformer-en-20m-2023-02-17-english',
        date: '2026-12-08',
        dated: 'retrieved',
      },
    },
    quality: {
      wordErrorRate: 9.79,
      testSet: 'LibriSpeech test-other, greedy search',
      hardware: 'hardware not stated',
      more: [{ label: 'LibriSpeech test-clean', wordErrorRate: 3.94 }],
      source: {
        name: 'icefall model card',
        url: 'https://huggingface.co/desh2608/icefall-asr-librispeech-pruned-transducer-stateless7-streaming-small',
        date: '2023-02-12',
        dated: 'published',
      },
    },
    caveat: 'Speed is an example run of the int8 build this app uses; quality is for the full-precision checkpoint that build was exported from.',
  },
}

/** A model's published figures, when they were checked against the build it reports. */
export function publishedBenchmarks(model: { id: SpeechModelId; version: string }): SpeechModelBenchmarks | undefined {
  const benchmarks = SPEECH_MODEL_BENCHMARKS[model.id]
  return benchmarks.version === model.version ? benchmarks : undefined
}

const wholeNumber = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })

export function describeSpeedBenchmark(speed: SpeedBenchmark): { value: string; detail: string } {
  const where = `${speed.testSet}, ${speed.hardware}`
  switch (speed.measure) {
    case 'times-real-time':
      return { value: `${wholeNumber.format(speed.value)}× real time`, detail: where }
    case 'real-time-factor':
      return {
        value: `${wholeNumber.format(1 / speed.value)}× real time`,
        detail: `${where} (real-time factor ${speed.value})`,
      }
    case 'concurrent-streams':
      return { value: `${wholeNumber.format(speed.value)} live streams at once`, detail: where }
  }
}

function percent(rate: number): string {
  return `${rate.toFixed(2)}%`
}

export function describeQualityBenchmark(quality: QualityBenchmark): { value: string; detail: string; more?: string } {
  return {
    value: `${percent(quality.wordErrorRate)} ${quality.errors === 'words-and-characters' ? 'word and character' : 'word'} errors`,
    detail: `${quality.testSet}, ${quality.hardware}`,
    more: quality.more.length > 0
      ? `${quality.moreTestSet ? `${quality.moreTestSet}: ` : ''}${quality.more
        .map((figure) => `${figure.label} ${percent(figure.wordErrorRate)}`).join(', ')}`
      : undefined,
  }
}

const monthYear = new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' })

/** "Sep 2026" for 2026-09-22. */
export function formatBenchmarkDate(isoDate: string): string {
  return monthYear.format(new Date(`${isoDate}T00:00:00Z`))
}
