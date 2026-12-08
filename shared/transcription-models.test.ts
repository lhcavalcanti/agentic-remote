import { describe, expect, it } from 'vitest'
import {
  SPEECH_MODELS,
  SPEECH_MODEL_BENCHMARKS,
  describeQualityBenchmark,
  describeSpeedBenchmark,
  formatBenchmarkDate,
  publishedBenchmarks,
  transcriptionModelsSchema,
  type BenchmarkSource,
} from './transcription-models.js'

const source: BenchmarkSource = {
  name: 'A model card',
  url: 'https://example.com/card',
  date: '2026-09-22',
  dated: 'published',
}

describe('published benchmarks', () => {
  it('gives every catalogue model its figures for the pinned build, and none for another build', () => {
    for (const model of SPEECH_MODELS) {
      expect(publishedBenchmarks(model)).toBe(SPEECH_MODEL_BENCHMARKS[model.id])
      expect(publishedBenchmarks({ id: model.id, version: `${model.version}-newer` })).toBeUndefined()
    }
  })

  it('cites an HTTPS source with a date for every figure, and keeps each figure plausible', () => {
    for (const benchmarks of Object.values(SPEECH_MODEL_BENCHMARKS)) {
      const sources = [benchmarks.speed?.source, benchmarks.quality?.source].filter((cited) => cited !== undefined)
      expect(sources.length).toBeGreaterThan(0)
      for (const cited of sources) {
        expect(new URL(cited.url).protocol).toBe('https:')
        expect(cited.date).toMatch(/^\d{4}-\d{2}-\d{2}$/)
        expect(Number.isNaN(Date.parse(cited.date))).toBe(false)
      }
      if (benchmarks.speed) expect(benchmarks.speed.value).toBeGreaterThan(0)
      if (benchmarks.quality) {
        for (const rate of [benchmarks.quality.wordErrorRate, ...benchmarks.quality.more.map((figure) => figure.wordErrorRate)]) {
          expect(rate).toBeGreaterThan(0)
          expect(rate).toBeLessThan(100)
        }
      }
    }
  })

  it('writes speed in the unit the source published, as times real time where it can', () => {
    expect(describeSpeedBenchmark({
      measure: 'times-real-time', value: 9743, testSet: 'LibriSpeech test-clean', hardware: 'one NVIDIA B200 GPU', source,
    })).toEqual({ value: '9,743× real time', detail: 'LibriSpeech test-clean, one NVIDIA B200 GPU' })
    expect(describeSpeedBenchmark({
      measure: 'real-time-factor', value: 0.038, testSet: 'One LibriSpeech clip', hardware: 'one CPU thread', source,
    })).toEqual({ value: '26× real time', detail: 'One LibriSpeech clip, one CPU thread (real-time factor 0.038)' })
    expect(describeSpeedBenchmark({
      measure: 'concurrent-streams', value: 480, testSet: '160 ms chunks', hardware: 'one NVIDIA H100 GPU', source,
    })).toEqual({ value: '480 live streams at once', detail: '160 ms chunks, one NVIDIA H100 GPU' })
  })

  it('writes error rates with the precision the source published, what they count, and where', () => {
    expect(describeQualityBenchmark({
      wordErrorRate: 10,
      errors: 'words-and-characters',
      testSet: 'FLEURS, 19 locales',
      hardware: 'hardware not stated',
      more: [{ label: 'English', wordErrorRate: 8.88 }, { label: 'Portuguese', wordErrorRate: 6.1 }],
      source,
    })).toEqual({
      value: '10.00% word and character errors',
      detail: 'FLEURS, 19 locales, hardware not stated',
      more: 'English 8.88%, Portuguese 6.10%',
    })
    expect(describeQualityBenchmark({
      wordErrorRate: 5.8,
      testSet: 'Open ASR Leaderboard',
      hardware: 'on an NVIDIA GPU',
      moreTestSet: 'FLEURS',
      more: [{ label: 'English', wordErrorRate: 3.55 }, { label: 'Portuguese', wordErrorRate: 3.96 }],
      source,
    }).more).toBe('FLEURS: English 3.55%, Portuguese 3.96%')
    expect(describeQualityBenchmark({ wordErrorRate: 9.79, testSet: 'LibriSpeech test-other', hardware: 'hardware not stated', more: [], source }))
      .toEqual({ value: '9.79% word errors', detail: 'LibriSpeech test-other, hardware not stated', more: undefined })
  })

  it('dates a source by month, in UTC', () => {
    expect(formatBenchmarkDate('2026-09-22')).toBe('Sep 2026')
    expect(formatBenchmarkDate('2023-02-01')).toBe('Feb 2023')
  })
})

const parakeet = {
  id: 'parakeet-ultra', name: 'Parakeet Ultra', description: 'Dictation', version: 'sherpa-onnx-nemo-parakeet-tdt-0.6b-ultra-int8',
  use: 'transcription', languages: '25 European languages', licence: 'CC-BY-4.0', state: 'in-use',
}

describe('schemas', () => {
  it('reads a list from an older computer that still reports measuring', () => {
    const parsed = transcriptionModelsSchema.parse({
      computerName: 'development',
      models: [{ ...parakeet, measurable: true, measurement: { schemaVersion: 1, modelId: 'parakeet-ultra' } }],
      measuring: { modelId: 'parakeet-ultra', phase: 'measuring', completed: 1, total: 9, startedAt: '2026-12-05T18:00:00.000Z' },
    })
    expect(parsed.models[0]).not.toHaveProperty('measurement')
    // Nothing measures any more, whatever an older computer says.
    expect(parsed.models[0].measurable).toBe(false)
    expect(parsed).not.toHaveProperty('measuring')
  })

  it('reads what a computer that manages its models reports, and drops parts it cannot read', () => {
    const parsed = transcriptionModelsSchema.parse({
      computerName: 'development',
      engine: { name: 'parakeet', threads: 4, model: 'zipformer-en' },
      manageable: true,
      models: [
        { ...parakeet, state: 'installed', installedBy: 'setup', usedBytes: 671_342_366, removable: false },
        { ...parakeet, id: 'zipformer-en', name: 'Zipformer English', version: 'v1', state: 'in-use', installedBy: 'settings', removable: false },
      ],
      download: { modelId: 'nemotron-streaming', phase: 'downloading', receivedBytes: 1_000, totalBytes: 475_273_363, startedAt: '2026-12-08T04:00:00.000Z' },
      switching: { modelId: 'parakeet-ultra', phase: 'teleporting', startedAt: '2026-12-08T04:00:00.000Z' },
      lastFailure: { modelId: 'nemotron-streaming', action: 'download', message: 'The disk on development filled up', at: '2026-12-08T04:00:00.000Z' },
    })
    expect(parsed.engine).toEqual({ name: 'parakeet', threads: 4, model: 'zipformer-en' })
    expect(parsed.models.map((model) => [model.id, model.installedBy, model.removable])).toEqual([
      ['parakeet-ultra', 'setup', false], ['zipformer-en', 'settings', false],
    ])
    expect(parsed.download).toMatchObject({ modelId: 'nemotron-streaming', receivedBytes: 1_000 })
    // A phase from a newer release is dropped rather than failing the list.
    expect(parsed.switching).toBeUndefined()
    expect(parsed.lastFailure).toMatchObject({ action: 'download' })
  })

  it('reads a list that no longer says whether a model can be measured', () => {
    expect(transcriptionModelsSchema.parse({ computerName: 'development', models: [parakeet] }).models[0].state).toBe('in-use')
  })

  it('refuses a model list with no model it can read', () => {
    expect(transcriptionModelsSchema.safeParse({ computerName: 'development', models: [] }).success).toBe(false)
    expect(transcriptionModelsSchema.safeParse({ computerName: 'development', models: [{ id: 'future-model' }, 7] }).success).toBe(false)
  })

  it('reads a model list with a model this release does not know', () => {
    const parsed = transcriptionModelsSchema.parse({
      computerName: 'development',
      models: [
        parakeet,
        { ...parakeet, id: 'future-model', name: 'Future', version: 'v9', state: 'installed' },
      ],
    })
    expect(parsed.models.map((model) => model.id)).toEqual(['parakeet-ultra'])
  })

  it('drops the Whisper model and engine an older computer still reports', () => {
    const parsed = transcriptionModelsSchema.parse({
      computerName: 'Old box',
      engine: { name: 'whisper', threads: 3 },
      models: [
        { ...parakeet, state: 'installed' },
        { ...parakeet, id: 'whisper-small', name: 'Whisper small', version: 'ggml-small.bin', languages: '99 languages', licence: 'MIT' },
      ],
    })
    expect(parsed.engine).toBeUndefined()
    expect(parsed.models.map((model) => model.id)).toEqual(['parakeet-ultra'])
  })
})
