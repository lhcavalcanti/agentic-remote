import { describe, expect, it } from 'vitest'
import {
  formatRealTimeFactor,
  formatSpeechSeconds,
  formatWordErrorRate,
  qualityStep,
  speechModelMeasurementSchema,
  speedStep,
  summarizeMeasurement,
  transcriptionModelsSchema,
  type SpeechModelMeasurement,
} from './transcription-models.js'

function measurement(fixtures: SpeechModelMeasurement['fixtures']): SpeechModelMeasurement {
  return {
    schemaVersion: 1,
    modelId: 'parakeet-ultra',
    modelVersion: 'sherpa-onnx-nemo-parakeet-tdt-0.6b-ultra-int8',
    engine: 'parakeet',
    threads: 4,
    measuredAt: '2026-12-05T18:00:00.000Z',
    computerName: 'development',
    fixtures,
  }
}

const clip = (fixture: string, language: string, audioSeconds: number, elapsedMs: number, referenceWords: number, edits: number, tags = ['clean']) =>
  ({ fixture, language, audioSeconds, elapsedMs, referenceWords, edits, outcome: referenceWords ? 'transcribed' : 'no-speech', tags } as const)

describe('meter steps', () => {
  it('scores speed by real-time factor, inclusive at each bound', () => {
    expect([0.05, 0.1, 0.1001, 0.2, 0.35, 0.6, 0.61, 3].map(speedStep)).toEqual([5, 5, 4, 4, 3, 2, 1, 1])
  })

  it('scores quality by overall word error rate, inclusive at each bound', () => {
    expect([0, 0.05, 0.0501, 0.1, 0.15, 0.25, 0.2501, 1].map(qualityStep)).toEqual([5, 5, 4, 4, 3, 2, 1, 1])
  })
})

describe('measurement summary', () => {
  it('pools time over audio for every clip, and scores quality on clean speech apart from the harder clips', () => {
    const summary = summarizeMeasurement(measurement([
      clip('en-a.wav', 'en', 4, 400, 10, 2),
      clip('en-b.wav', 'en-US', 6, 300, 20, 0),
      clip('pt-a.wav', 'pt-BR', 8, 500, 40, 1),
      clip('en-noisy.wav', 'en', 4, 300, 10, 10, ['noisy']),
      clip('silence.wav', 'und', 2, 100, 0, 2, ['silence']),
    ]))
    expect(summary.audioSeconds).toBe(24)
    expect(summary.clips).toBe(5)
    expect(summary.realTimeFactor).toBeCloseTo(1.6 / 24)
    expect(summary.secondsPerTenSeconds).toBeCloseTo(16 / 24)
    expect(summary.quality.overall).toEqual({ edits: 3, words: 70, rate: 3 / 70 })
    expect(summary.quality.english).toEqual({ edits: 2, words: 30, rate: 2 / 30 })
    expect(summary.quality.portuguese).toEqual({ edits: 1, words: 40, rate: 1 / 40 })
    // Words heard in silence count against the harder clips.
    expect(summary.harder).toEqual({ edits: 12, words: 10, rate: 1.2 })
  })

  it('leaves out a language and harder clips the measurement did not cover', () => {
    const summary = summarizeMeasurement(measurement([clip('en-a.wav', 'en', 4, 400, 10, 1)]))
    expect(summary.quality.portuguese).toBeUndefined()
    expect(summary.harder).toBeUndefined()
  })
})

describe('formatting', () => {
  it('writes speed as a factor and as seconds for ten seconds of speech', () => {
    expect(formatRealTimeFactor(0.0712)).toBe('0.07×')
    expect(formatRealTimeFactor(0.004)).toBe('under 0.01×')
    expect(formatRealTimeFactor(1.234)).toBe('1.23×')
    expect(formatSpeechSeconds(0.712)).toBe('0.7 s')
    expect(formatSpeechSeconds(0.04)).toBe('under 0.1 s')
    expect(formatSpeechSeconds(12.34)).toBe('12 s')
  })

  it('writes word error rates as percentages', () => {
    expect(formatWordErrorRate(0)).toBe('0%')
    expect(formatWordErrorRate(0.0456)).toBe('4.6%')
    expect(formatWordErrorRate(0.25)).toBe('25%')
  })
})

describe('schemas', () => {
  it('accepts a measurement with fields from a newer computer and refuses impossible values', () => {
    const value = { ...measurement([clip('en-a.wav', 'en', 4, 400, 10, 1)]), extra: 'newer field' }
    expect(speechModelMeasurementSchema.parse(value)).not.toHaveProperty('extra')
    expect(speechModelMeasurementSchema.safeParse({ ...value, threads: 0 }).success).toBe(false)
    expect(speechModelMeasurementSchema.safeParse({ ...value, fixtures: [] }).success).toBe(false)
    expect(speechModelMeasurementSchema.safeParse({ ...value, schemaVersion: 2 }).success).toBe(false)
  })

  it('drops a measurement a computer attached to another model or version', () => {
    const card = {
      id: 'parakeet-ultra', name: 'Parakeet Ultra', description: 'Dictation', version: 'sherpa-onnx-nemo-parakeet-tdt-0.6b-ultra-int8',
      use: 'transcription', languages: '25 European languages', licence: 'CC-BY-4.0', state: 'in-use', measurable: true,
    }
    const own = measurement([clip('en-a.wav', 'en', 4, 400, 10, 1)])
    const parse = (value: unknown) => transcriptionModelsSchema.parse({ computerName: 'development', models: [value] }).models[0]
    expect(parse({ ...card, measurement: own }).measurement).toEqual(own)
    expect(parse({ ...card, measurement: { ...own, modelId: 'zipformer-en' } })).not.toHaveProperty('measurement')
    expect(parse({ ...card, measurement: { ...own, modelVersion: 'an-older-export' } })).not.toHaveProperty('measurement')
  })

  it('refuses a model list with no model it can read', () => {
    expect(transcriptionModelsSchema.safeParse({ computerName: 'development', models: [] }).success).toBe(false)
    expect(transcriptionModelsSchema.safeParse({ computerName: 'development', models: [{ id: 'future-model' }, 7] }).success).toBe(false)
  })

  it('reads a model list with a model this release does not know', () => {
    const parsed = transcriptionModelsSchema.parse({
      computerName: 'development',
      models: [
        {
          id: 'parakeet-ultra', name: 'Parakeet Ultra', description: 'Dictation', version: 'v1',
          use: 'transcription', languages: '25 European languages', licence: 'CC-BY-4.0',
          state: 'in-use', measurable: true,
        },
        {
          id: 'future-model', name: 'Future', description: 'Later', version: 'v9',
          use: 'transcription', languages: 'Many', licence: 'MIT', state: 'installed', measurable: true,
        },
      ],
    })
    expect(parsed.models.map((model) => model.id)).toEqual(['parakeet-ultra'])
  })

  it('drops the Whisper model and engine an older computer still reports', () => {
    const parsed = transcriptionModelsSchema.parse({
      computerName: 'Old box',
      engine: { name: 'whisper', threads: 3 },
      models: [
        {
          id: 'parakeet-ultra', name: 'Parakeet Ultra', description: 'Dictation', version: 'v1',
          use: 'transcription', languages: '25 European languages', licence: 'CC-BY-4.0',
          state: 'installed', measurable: true,
        },
        {
          id: 'whisper-small', name: 'Whisper small', description: 'Recordings', version: 'ggml-small.bin',
          use: 'transcription', languages: '99 languages', licence: 'MIT', state: 'in-use', measurable: true,
        },
      ],
    })
    expect(parsed.engine).toBeUndefined()
    expect(parsed.models.map((model) => model.id)).toEqual(['parakeet-ultra'])
  })
})
