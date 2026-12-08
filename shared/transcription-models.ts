import { z } from 'zod'

/** The speech-to-text models this release knows, in the order Settings lists them. */
export const SPEECH_MODEL_IDS = ['parakeet-ultra', 'nemotron-streaming', 'zipformer-en'] as const
export const speechModelIdSchema = z.enum(SPEECH_MODEL_IDS)
export type SpeechModelId = z.infer<typeof speechModelIdSchema>

export const SPEECH_MODEL_MEASUREMENT_VERSION = 1

const timestamp = z.iso.datetime({ offset: true })
const computerName = z.string().min(1).max(200)

export const clipMeasurementSchema = z.object({
  fixture: z.string().min(1).max(200),
  language: z.string().min(1).max(35),
  audioSeconds: z.number().positive().max(3_600),
  /** Upload to transcript through the computer's real transcription path. */
  elapsedMs: z.number().nonnegative().max(3_600_000),
  referenceWords: z.number().int().nonnegative().max(100_000),
  edits: z.number().int().nonnegative().max(100_000),
  outcome: z.enum(['transcribed', 'no-speech']),
  /** From the clip manifest; `clean` marks unmodified speech. */
  tags: z.array(z.string().min(1).max(40)).max(10),
})
export type ClipMeasurement = z.infer<typeof clipMeasurementSchema>

/** One model's measurement on the computer that transcribes, as cached there. */
export const speechModelMeasurementSchema = z.object({
  schemaVersion: z.literal(SPEECH_MODEL_MEASUREMENT_VERSION),
  modelId: speechModelIdSchema,
  modelVersion: z.string().min(1).max(200),
  engine: z.enum(['parakeet']),
  threads: z.number().int().positive().max(1_024),
  measuredAt: timestamp,
  computerName,
  fixtures: z.array(clipMeasurementSchema).min(1).max(100),
})
export type SpeechModelMeasurement = z.infer<typeof speechModelMeasurementSchema>

export const speechModelStateSchema = z.enum(['in-use', 'installed', 'not-installed', 'unknown'])
export type SpeechModelState = z.infer<typeof speechModelStateSchema>

const speechModelFields = z.object({
  id: speechModelIdSchema,
  name: z.string().min(1).max(80),
  description: z.string().max(300),
  version: z.string().min(1).max(200),
  /** What the model transcribes: recordings and dictation, or Oracle voice conversations. */
  use: z.enum(['transcription', 'conversation']),
  downloadBytes: z.number().int().positive().optional(),
  diskBytes: z.number().int().positive().optional(),
  languages: z.string().min(1).max(120),
  licence: z.string().min(1).max(120),
  licenceUrl: z.url({ protocol: /^https$/ }).max(500).optional(),
  state: speechModelStateSchema,
  /** Whether this computer's release can measure it. */
  measurable: z.boolean(),
  measurement: speechModelMeasurementSchema.optional(),
})

/** A measurement belongs on its own model's card, and only for the version installed. */
export const speechModelSchema = speechModelFields.transform(({ measurement, ...model }): SpeechModel => (
  measurement && measurement.modelId === model.id && measurement.modelVersion === model.version
    ? { ...model, measurement }
    : model
))
export type SpeechModel = z.output<typeof speechModelFields>

export type SpeechModelFacts = Omit<SpeechModel, 'state' | 'measurable' | 'measurement'>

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
    description: 'NVIDIA Nemotron 3.5 streaming recognizer for Oracle voice conversations, from the research-only multilingual-quality profile.',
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
    description: 'A small streaming English recognizer for Oracle voice conversations on modest hardware, from the fast-en profile.',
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

export const measurementProgressSchema = z.object({
  modelId: speechModelIdSchema,
  /** Waiting for a recording or live dictation to finish, loading and warming up the model, or measuring a clip. */
  phase: z.enum(['waiting', 'preparing', 'measuring']),
  completed: z.number().int().nonnegative().max(100),
  total: z.number().int().positive().max(100),
  startedAt: timestamp,
})
export type MeasurementProgress = z.infer<typeof measurementProgressSchema>

export const measurementFailureSchema = z.object({
  modelId: speechModelIdSchema,
  message: z.string().min(1).max(300),
  at: timestamp,
})
export type MeasurementFailure = z.infer<typeof measurementFailureSchema>

/** Drops what fails to parse, so a newer computer's extra model or state does not hide the rest. */
function tolerant<T extends z.ZodType>(schema: T) {
  return z.unknown().transform((value) => {
    const parsed = schema.safeParse(value)
    return parsed.success ? parsed.data as z.infer<T> : undefined
  })
}

const ownerPinSchema = z.object({
  computerId: z.string().min(1).max(200),
  lifecycleGeneration: z.string().min(1).max(200),
}).strict()

export const transcriptionModelsSchema = z.object({
  /** The computer that transcribes for this hub. */
  computerName,
  engine: tolerant(z.object({
    name: z.enum(['parakeet']),
    threads: z.number().int().positive().max(1_024).optional(),
    /** False when that computer has no Parakeet model to load or its worker failed, so recordings and dictation fail there. */
    available: z.boolean().optional(),
  })).optional(),
  models: z.array(z.unknown()).max(50).transform((models) => models.flatMap((model) => {
    const parsed = speechModelSchema.safeParse(model)
    return parsed.success ? [parsed.data] : []
  })).refine((models) => models.length > 0, 'The list names no speech-to-text model this release knows'),
  measuring: tolerant(measurementProgressSchema).optional(),
  lastFailure: tolerant(measurementFailureSchema).optional(),
  /** Why the transcribing computer could not report its own models. */
  unavailable: z.string().min(1).max(300).optional(),
})
export const hubTranscriptionModelsSchema = transcriptionModelsSchema.extend({
  /** Hub routing identity behind this snapshot. Older hubs omit it. */
  owner: ownerPinSchema.optional(),
})
export type TranscriptionModels = z.infer<typeof hubTranscriptionModelsSchema>

export const measureRequestSchema = z.object({ modelId: speechModelIdSchema }).strict()
export type MeasureRequest = z.infer<typeof measureRequestSchema>
export const hubMeasureRequestSchema = measureRequestSchema.extend({ owner: ownerPinSchema })

/**
 * The upper bound of each meter step, from five down to two; anything above
 * the last is one. See docs/design/speech-to-text-models.md before changing them.
 */
export const SPEED_STEP_BOUNDS = [0.10, 0.20, 0.35, 0.60] as const
export const QUALITY_STEP_BOUNDS = [0.05, 0.10, 0.15, 0.25] as const

export type MeterStep = 1 | 2 | 3 | 4 | 5

function step(value: number, bounds: readonly number[]): MeterStep {
  const index = bounds.findIndex((bound) => value <= bound)
  return (index < 0 ? 1 : 5 - index) as MeterStep
}

/** Five for a model that transcribes 10 s of speech in a second or less. */
export function speedStep(realTimeFactor: number): MeterStep {
  return step(realTimeFactor, SPEED_STEP_BOUNDS)
}

/** Five for at most one word in twenty wrong. */
export function qualityStep(wordErrorRate: number): MeterStep {
  return step(wordErrorRate, QUALITY_STEP_BOUNDS)
}

export interface ErrorRate {
  edits: number
  words: number
  rate: number
}

export interface MeasurementSummary {
  /** Processing time over audio time, pooled across every clip. */
  realTimeFactor: number
  secondsPerTenSeconds: number
  audioSeconds: number
  clips: number
  /** Word errors on clean speech, which the quality meter scores. */
  quality: {
    overall: ErrorRate
    english?: ErrorRate
    portuguese?: ErrorRate
  }
  /** Word errors on the other clips: noise, a second voice, a false start, and words heard in silence. */
  harder?: ErrorRate
}

function errorRate(clips: readonly ClipMeasurement[]): ErrorRate {
  const edits = clips.reduce((total, clip) => total + clip.edits, 0)
  const words = clips.reduce((total, clip) => total + clip.referenceWords, 0)
  return { edits, words, rate: words > 0 ? edits / words : edits > 0 ? 1 : 0 }
}

function inLanguage(clips: readonly ClipMeasurement[], language: string): ErrorRate | undefined {
  const matching = clips.filter((clip) => clip.language.split('-')[0].toLowerCase() === language)
  return matching.length > 0 ? errorRate(matching) : undefined
}

/**
 * Time over audio across every clip, and edits over reference words: on the
 * clean clips for quality, and on the rest apart from them.
 */
export function summarizeMeasurement(measurement: SpeechModelMeasurement): MeasurementSummary {
  const clips = measurement.fixtures
  const audioSeconds = clips.reduce((total, clip) => total + clip.audioSeconds, 0)
  const elapsedSeconds = clips.reduce((total, clip) => total + clip.elapsedMs, 0) / 1_000
  const realTimeFactor = elapsedSeconds / audioSeconds
  const clean = clips.filter((clip) => clip.tags.includes('clean'))
  const harder = clips.filter((clip) => !clip.tags.includes('clean'))
  const scored = clean.length > 0 ? clean : clips
  const english = inLanguage(scored, 'en')
  const portuguese = inLanguage(scored, 'pt')
  return {
    realTimeFactor,
    secondsPerTenSeconds: realTimeFactor * 10,
    audioSeconds,
    clips: clips.length,
    quality: {
      overall: errorRate(scored),
      ...(english ? { english } : {}),
      ...(portuguese ? { portuguese } : {}),
    },
    ...(clean.length > 0 && harder.length > 0 ? { harder: errorRate(harder) } : {}),
  }
}

export function formatRealTimeFactor(realTimeFactor: number): string {
  return realTimeFactor < 0.01 ? 'under 0.01×' : `${realTimeFactor.toFixed(2)}×`
}

/** How long ten seconds of speech take, for example "0.7 s". */
export function formatSpeechSeconds(seconds: number): string {
  if (seconds < 0.1) return 'under 0.1 s'
  return seconds >= 10 ? `${Math.round(seconds)} s` : `${seconds.toFixed(1)} s`
}

export function formatWordErrorRate(rate: number): string {
  const percent = rate * 100
  return `${Number.isInteger(percent) ? percent : percent.toFixed(1)}%`
}
