import { createHash } from 'node:crypto'
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { SpeechModelId } from '../shared/transcription-models.js'
import {
  MeasurementRefusal,
  SpeechModelMeasurements,
  VOICE_FIXTURE_DIRECTORY,
  readVoiceFixtures,
  type MeasurableModel,
  type SpeechModelMeasurementsOptions,
  type VoiceFixture,
} from './speech-model-measurement.js'
import { TranscriptionError } from './transcription-service.js'

const roots: string[] = []

afterEach(async () => {
  await Promise.all(roots.splice(0).map((root) => rm(root, { recursive: true, force: true })))
})

async function temporaryRoot(): Promise<string> {
  const root = await mkdtemp(path.join(os.tmpdir(), 'speech-model-measurement-'))
  roots.push(root)
  return root
}

const corpus: VoiceFixture[] = [
  { fixture: 'pt-long.wav', language: 'pt-BR', expectedTranscript: 'Insetos foram os primeiros animais', durationSeconds: 6, tags: ['clean', 'long'] },
  { fixture: 'en-short.wav', language: 'en', expectedTranscript: 'Then, Lakkha Singh took the lead.', durationSeconds: 4, tags: ['clean'] },
  { fixture: 'silence.wav', language: 'und', expectedTranscript: '', durationSeconds: 2 },
]

interface Deferred { promise: Promise<void>; resolve: () => void }
function deferred(): Deferred {
  let resolve!: () => void
  const promise = new Promise<void>((done) => { resolve = done })
  return { promise, resolve }
}

/**
 * An engine that hears each clip as scripted and takes the scripted time on
 * the measurement's clock. `null` hears no speech.
 */
class FakeModel implements MeasurableModel {
  readonly id: SpeechModelId = 'parakeet-ultra'
  readonly name = 'Parakeet Ultra'
  readonly version = 'parakeet-v1'
  readonly engine = 'parakeet' as const
  readonly threads = 2
  readonly heard: string[] = []
  opened = 0
  closed = 0
  /** Holds loading the model until it resolves. */
  loading?: Promise<void>
  /** Runs inside a clip, before it is answered. */
  during?: (fixture: string) => Promise<void> | void
  readonly transcripts: Record<string, string | null> = {
    'pt-long.wav': 'Insetos foram os primeiros animais',
    'en-short.wav': 'Then Laka Singh took the lead',
    'silence.wav': null,
  }
  readonly milliseconds: Record<string, number> = { 'pt-long.wav': 600, 'en-short.wav': 400, 'silence.wav': 100 }

  constructor(private readonly clock: { now: number }) {}

  async open() {
    this.opened += 1
    await this.loading
    return {
      transcribe: async (file: string) => {
        const fixture = path.basename(file)
        this.heard.push(fixture)
        await this.during?.(fixture)
        this.clock.now += this.milliseconds[fixture]
        const transcript = this.transcripts[fixture]
        if (transcript === null) throw new TranscriptionError('No speech was detected in the recording', 422)
        return { transcript }
      },
      close: async () => { this.closed += 1 },
    }
  }
}

function measurements(root: string, overrides: Partial<SpeechModelMeasurementsOptions> = {}) {
  const clock = { now: 0 }
  const model = new FakeModel(clock)
  const service = new SpeechModelMeasurements({
    dataDirectory: root,
    computerName: () => 'development',
    model: (id) => (id === model.id ? model : undefined),
    activity: () => ({ busy: false, started: 0 }),
    fixtures: async () => corpus,
    fixtureDirectory: '/corpus',
    now: () => new Date('2026-12-05T18:00:00.000Z'),
    clock: () => clock.now,
    pollMs: 2,
    maxWaitMs: 2_000,
    ...overrides,
  })
  return { service, model, clock }
}

describe('speech model measurement', () => {
  it('measures every clip after one warm-up and keeps the result across restarts', async () => {
    const root = await temporaryRoot()
    const { service, model } = measurements(root)

    const started = await service.start('parakeet-ultra')
    expect(started).toMatchObject({ modelId: 'parakeet-ultra', phase: 'preparing', completed: 0, total: 3 })
    await service.settled()

    // The shortest clip with speech warms the engine up first.
    expect(model.heard).toEqual(['en-short.wav', 'pt-long.wav', 'en-short.wav', 'silence.wav'])
    expect(model.closed).toBe(model.opened)
    expect(service.progress()).toBeUndefined()
    const expected = {
      schemaVersion: 1,
      modelId: 'parakeet-ultra',
      modelVersion: 'parakeet-v1',
      engine: 'parakeet',
      threads: 2,
      measuredAt: '2026-12-05T18:00:00.000Z',
      computerName: 'development',
      fixtures: [
        { fixture: 'pt-long.wav', language: 'pt-BR', audioSeconds: 6, elapsedMs: 600, referenceWords: 5, edits: 0, outcome: 'transcribed', tags: ['clean', 'long'] },
        { fixture: 'en-short.wav', language: 'en', audioSeconds: 4, elapsedMs: 400, referenceWords: 6, edits: 1, outcome: 'transcribed', tags: ['clean'] },
        { fixture: 'silence.wav', language: 'und', audioSeconds: 2, elapsedMs: 100, referenceWords: 0, edits: 0, outcome: 'no-speech', tags: [] },
      ],
    }
    expect(await service.results()).toEqual({ 'parakeet-ultra': expected })

    const restarted = measurements(root).service
    expect(await restarted.results()).toEqual({ 'parakeet-ultra': expected })
    const file = JSON.parse(await readFile(path.join(root, 'transcription', 'model-measurements.json'), 'utf8'))
    expect(file).toEqual({ schemaVersion: 1, measurements: { 'parakeet-ultra': expected } })
  })

  it('runs one measurement at a time', async () => {
    const root = await temporaryRoot()
    const { service, model } = measurements(root)
    const gate = deferred()
    model.during = () => gate.promise

    await service.start('parakeet-ultra')
    await expect(service.start('parakeet-ultra')).rejects.toMatchObject({
      statusCode: 409, message: 'development is already measuring a model',
    })
    // The first clip warms the model up.
    await vi.waitFor(() => expect(service.progress()?.phase).toBe('preparing'))
    gate.resolve()
    await service.settled()
    await expect(service.start('parakeet-ultra')).resolves.toMatchObject({ completed: 0 })
    await service.settled()
  })

  it('waits until nothing is being transcribed', async () => {
    const root = await temporaryRoot()
    const work = { busy: true, started: 1 }
    const { service, model } = measurements(root, { activity: () => ({ ...work }) })

    expect(await service.start('parakeet-ultra')).toMatchObject({ phase: 'waiting' })
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(service.progress()?.phase).toBe('waiting')
    expect(model.opened).toBe(0)

    work.busy = false
    await service.settled()
    expect(model.heard).toEqual(['en-short.wav', 'pt-long.wav', 'en-short.wav', 'silence.wav'])
    expect(service.lastFailure()).toBeUndefined()
  })

  it('measures a clip again when a recording started during it, however briefly', async () => {
    const root = await temporaryRoot()
    const work = { busy: false, started: 0 }
    const { service, model } = measurements(root, { activity: () => ({ ...work }), pollMs: 60_000 })
    model.during = (fixture) => {
      // Started and finished between two looks at whether the computer is busy.
      if (fixture === 'pt-long.wav' && model.heard.filter((heard) => heard === fixture).length === 1) work.started += 1
    }

    await service.start('parakeet-ultra')
    await service.settled()
    expect(model.heard).toEqual(['en-short.wav', 'pt-long.wav', 'pt-long.wav', 'en-short.wav', 'silence.wav'])
    expect((await service.results())['parakeet-ultra']?.fixtures[0]).toMatchObject({ fixture: 'pt-long.wav', elapsedMs: 600 })
  })

  it('keeps measuring a clip again while real work overlaps it, until that work has cost it its budget', async () => {
    const root = await temporaryRoot()
    const work = { busy: false, started: 0 }
    const overlaps = (times: number) => (fixture: string) => {
      if (fixture === 'pt-long.wav' && model.heard.filter((heard) => heard === fixture).length <= times) work.started += 1
    }
    let { service, model } = measurements(root, { activity: () => ({ ...work }), maxWaitMs: 5_000 })
    model.during = overlaps(4)
    await service.start('parakeet-ultra')
    await service.settled()
    expect(model.heard.filter((heard) => heard === 'pt-long.wav')).toHaveLength(5)
    expect(service.lastFailure()).toBeUndefined()
    const before = await service.results()

    // Each lost attempt costs its 600 ms against a 1 s budget.
    ;({ service, model } = measurements(root, { activity: () => ({ ...work }), maxWaitMs: 1_000 }))
    model.during = overlaps(Number.POSITIVE_INFINITY)
    await service.start('parakeet-ultra')
    await service.settled()
    expect(model.heard.filter((heard) => heard === 'pt-long.wav')).toHaveLength(2)
    expect(service.lastFailure()?.message).toBe('development kept transcribing; measure again when it is idle')
    expect(await service.results()).toEqual(before)
  })

  it('gives up when the computer stays busy, and keeps the previous result', async () => {
    const root = await temporaryRoot()
    const first = measurements(root)
    await first.service.start('parakeet-ultra')
    await first.service.settled()
    const before = await first.service.results()

    const { service, model } = measurements(root, { activity: () => ({ busy: true, started: 1 }), maxWaitMs: 30 })
    await service.start('parakeet-ultra')
    await service.settled()
    expect(model.opened).toBe(0)
    expect(service.lastFailure()).toEqual({
      modelId: 'parakeet-ultra',
      message: 'development kept transcribing; measure again when it is idle',
      at: '2026-12-05T18:00:00.000Z',
    })
    expect(await service.results()).toEqual(before)
  })

  it('refuses a model that is not installed here', async () => {
    const root = await temporaryRoot()
    const { service } = measurements(root)
    await expect(service.start('zipformer-en')).rejects.toEqual(new MeasurementRefusal(
      'zipformer-en is not installed on development', 409,
    ))
    expect(service.progress()).toBeUndefined()
  })

  it('closes a model that finishes loading after the measurement was stopped', async () => {
    const root = await temporaryRoot()
    const { service, model } = measurements(root)
    const loaded = deferred()
    model.loading = loaded.promise
    await service.start('parakeet-ultra')
    await vi.waitFor(() => expect(model.opened).toBe(1))
    await service.close()
    expect(model.closed).toBe(0)
    loaded.resolve()
    await vi.waitFor(() => expect(model.closed).toBe(1))
    expect(model.heard).toEqual([])
  })

  it('stops a measurement when closed, without caching it', async () => {
    const root = await temporaryRoot()
    const { service, model } = measurements(root)
    model.during = () => new Promise(() => undefined)
    await service.start('parakeet-ultra')
    await vi.waitFor(() => expect(model.heard.length).toBe(1))
    await service.close()
    expect(model.closed).toBe(1)
    expect(service.progress()).toBeUndefined()
    expect(await service.results()).toEqual({})
  })

  it('ignores a cached result for a model this release no longer runs, and leaves it out when it saves', async () => {
    const root = await temporaryRoot()
    const file = path.join(root, 'transcription', 'model-measurements.json')
    await mkdir(path.dirname(file), { recursive: true })
    const clips = [{ fixture: 'a.wav', language: 'en', audioSeconds: 4, elapsedMs: 300, referenceWords: 9, edits: 1, outcome: 'transcribed', tags: ['clean'] }]
    const parakeet = {
      schemaVersion: 1, modelId: 'parakeet-ultra', modelVersion: 'parakeet-v1', engine: 'parakeet', threads: 4,
      measuredAt: '2026-12-01T10:00:00.000Z', computerName: 'development', fixtures: clips,
    }
    // As a release with the Whisper engine left it.
    const whisper = { ...parakeet, modelId: 'whisper-small', modelVersion: 'ggml-small.bin', engine: 'whisper', threads: 3 }
    await writeFile(file, JSON.stringify({ schemaVersion: 1, measurements: { 'parakeet-ultra': parakeet, 'whisper-small': whisper } }))

    const { service } = measurements(root)
    expect(await service.results()).toEqual({ 'parakeet-ultra': parakeet })
    await service.start('parakeet-ultra')
    await service.settled()
    expect(service.lastFailure()).toBeUndefined()
    const saved = JSON.parse(await readFile(file, 'utf8')) as { measurements: Record<string, unknown> }
    expect(Object.keys(saved.measurements)).toEqual(['parakeet-ultra'])
  })

  it('ignores a cache it cannot read and entries it does not understand', async () => {
    const root = await temporaryRoot()
    const file = path.join(root, 'transcription', 'model-measurements.json')
    await mkdir(path.dirname(file), { recursive: true })
    const read = async (contents: string) => {
      await writeFile(file, contents)
      return measurements(root).service.results()
    }
    const valid = {
      schemaVersion: 1, modelId: 'parakeet-ultra', modelVersion: 'v1', engine: 'parakeet', threads: 4,
      measuredAt: '2026-12-01T10:00:00.000Z', computerName: 'development',
      fixtures: [{ fixture: 'a.wav', language: 'en', audioSeconds: 4, elapsedMs: 300, referenceWords: 9, edits: 1, outcome: 'transcribed', tags: ['clean'] }],
    }
    expect(await read('{not json')).toEqual({})
    expect(await read(JSON.stringify({ schemaVersion: 2, measurements: { 'parakeet-ultra': valid } }))).toEqual({})
    expect(await read(JSON.stringify({
      schemaVersion: 1,
      measurements: {
        'parakeet-ultra': { ...valid, addedLater: true },
        'zipformer-en': { ...valid, modelId: 'zipformer-en', threads: -1 },
        'future-model': { ...valid, modelId: 'future-model' },
      },
    }))).toEqual({ 'parakeet-ultra': valid })
  })
})

describe('measurement corpus', () => {
  it('reads the committed clips and their references', async () => {
    const fixtures = await readVoiceFixtures(VOICE_FIXTURE_DIRECTORY)
    expect(fixtures.length).toBeGreaterThanOrEqual(9)
    expect(fixtures.map((fixture) => fixture.language)).toEqual(expect.arrayContaining(['en', 'pt-BR', 'und']))
    expect(fixtures.find((fixture) => fixture.language === 'und')?.expectedTranscript).toBe('')
  })

  it('refuses a clip that no longer matches its manifest', async () => {
    const root = await temporaryRoot()
    const manifest = JSON.parse(await readFile(path.join(VOICE_FIXTURE_DIRECTORY, 'manifest.json'), 'utf8'))
    const [first] = manifest.fixtures as Array<{ fixture: string; sha256: string }>
    await writeFile(path.join(root, 'manifest.json'), JSON.stringify({ ...manifest, fixtures: [first] }))
    await copyFile(path.join(VOICE_FIXTURE_DIRECTORY, first.fixture), path.join(root, first.fixture))
    await expect(readVoiceFixtures(root)).resolves.toHaveLength(1)

    await writeFile(path.join(root, first.fixture), Buffer.from('tampered'))
    expect(createHash('sha256').update('tampered').digest('hex')).not.toBe(first.sha256)
    await expect(readVoiceFixtures(root)).rejects.toThrow(`${first.fixture} does not match its manifest`)
  })
})
