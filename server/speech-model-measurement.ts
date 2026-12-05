import { createHash } from 'node:crypto'
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { performance } from 'node:perf_hooks'
import { fileURLToPath } from 'node:url'
import { z } from 'zod'
import {
  SPEECH_MODEL_MEASUREMENT_VERSION,
  speechModelMeasurementSchema,
  type ClipMeasurement,
  type MeasurementFailure,
  type MeasurementProgress,
  type SpeechModelId,
  type SpeechModelMeasurement,
} from '../shared/transcription-models.js'
import { wordEdits } from './word-error-rate.js'

/** The committed FLEURS clips; a release carries them beside `server/`. */
export const VOICE_FIXTURE_DIRECTORY = fileURLToPath(new URL('../fixtures/voice/', import.meta.url))

const voiceFixtureSchema = z.object({
  fixture: z.string().regex(/^[A-Za-z0-9][A-Za-z0-9._-]*\.wav$/),
  language: z.string().min(1).max(35),
  expectedTranscript: z.string().max(2_000),
  normalizedTranscript: z.string().max(2_000).optional(),
  durationSeconds: z.number().positive().max(600),
  sha256: z.string().regex(/^[a-f0-9]{64}$/).optional(),
  tags: z.array(z.string().min(1).max(40)).max(10).optional(),
})
export type VoiceFixture = z.infer<typeof voiceFixtureSchema>

/** Reads the clip manifest and checks every clip against its digest. */
export async function readVoiceFixtures(directory: string = VOICE_FIXTURE_DIRECTORY): Promise<VoiceFixture[]> {
  const manifest = z.object({ fixtures: z.array(voiceFixtureSchema).min(1).max(100) })
    .parse(JSON.parse(await readFile(path.join(directory, 'manifest.json'), 'utf8')))
  for (const fixture of manifest.fixtures) {
    if (!fixture.sha256) continue
    const digest = createHash('sha256').update(await readFile(path.join(directory, fixture.fixture))).digest('hex')
    if (digest !== fixture.sha256) throw new Error(`${fixture.fixture} does not match its manifest`)
  }
  return manifest.fixtures
}

export interface ClipTranscriber {
  /** Transcribes one clip through the computer's real transcription path. */
  transcribe(file: string, signal: AbortSignal): Promise<{ transcript: string; engine?: string }>
}

export interface OpenedModel extends ClipTranscriber {
  close(): Promise<void>
}

/** An installed model this computer can measure. */
export interface MeasurableModel {
  readonly id: SpeechModelId
  readonly name: string
  readonly version: string
  readonly engine: 'parakeet' | 'whisper'
  readonly threads: number
  /** Readies the engine, such as a worker that loads the model, for one measurement. */
  open(signal: AbortSignal): Promise<OpenedModel>
}

export class MeasurementRefusal extends Error {
  constructor(message: string, readonly statusCode: number) {
    super(message)
    this.name = 'MeasurementRefusal'
  }
}

export interface MeasurementLog {
  info(details: object, message: string): void
  warn(details: object, message: string): void
}

/** Real work here: whether a recording or live dictation is being transcribed, and how many have started. */
export interface TranscriptionActivity {
  busy: boolean
  started: number
}

export interface SpeechModelMeasurementsOptions {
  dataDirectory: string
  computerName: () => string
  /** The model when it is installed here and this release can measure it. */
  model: (id: SpeechModelId) => MeasurableModel | undefined
  activity: () => TranscriptionActivity
  fixtures?: () => Promise<VoiceFixture[]>
  fixtureDirectory?: string
  now?: () => Date
  /** Milliseconds, for clip timings. */
  clock?: () => number
  pollMs?: number
  /**
   * How long real work may hold one measurement up, waiting for it or
   * measuring clips again that it overlapped, before the measurement gives up.
   */
  maxWaitMs?: number
  log?: MeasurementLog
}

const cacheFileSchema = z.object({
  schemaVersion: z.literal(SPEECH_MODEL_MEASUREMENT_VERSION),
  measurements: z.record(z.string(), z.unknown()),
})

interface Run {
  model: MeasurableModel
  progress: MeasurementProgress
  controller: AbortController
  /** Time real work has cost this measurement so far. */
  heldUpMs: number
  done: Promise<void>
}

const engineNames = { parakeet: 'Parakeet', whisper: 'Whisper' } as const
const DEFAULT_MAX_WAIT_MS = 10 * 60_000

class BusyError extends Error {}

/**
 * Measures how fast and how accurately an installed model transcribes the
 * committed clips here, one model at a time and only while nothing else is
 * being transcribed, and keeps the latest result per model in the data
 * directory.
 */
export class SpeechModelMeasurements {
  readonly #options: SpeechModelMeasurementsOptions
  readonly #file: string
  #cache: Promise<Map<SpeechModelId, SpeechModelMeasurement>> | undefined
  #running: Run | undefined
  #lastFailure: MeasurementFailure | undefined

  constructor(options: SpeechModelMeasurementsOptions) {
    this.#options = options
    this.#file = path.join(options.dataDirectory, 'transcription', 'model-measurements.json')
  }

  async results(): Promise<Partial<Record<SpeechModelId, SpeechModelMeasurement>>> {
    return Object.fromEntries(await this.#load())
  }

  progress(): MeasurementProgress | undefined {
    return this.#running ? { ...this.#running.progress } : undefined
  }

  lastFailure(): MeasurementFailure | undefined {
    return this.#lastFailure
  }

  /** Starts measuring and returns at once; the result arrives in `results()`. */
  async start(id: SpeechModelId): Promise<MeasurementProgress> {
    const computer = this.#options.computerName()
    if (this.#running) throw new MeasurementRefusal(`${computer} is already measuring a model`, 409)
    const model = this.#options.model(id)
    if (!model) throw new MeasurementRefusal(`${id} is not installed on ${computer}`, 409)
    const run: Run = {
      model,
      progress: {
        modelId: id,
        phase: this.#options.activity().busy ? 'waiting' : 'preparing',
        completed: 0,
        total: 1,
        startedAt: this.#now().toISOString(),
      },
      controller: new AbortController(),
      heldUpMs: 0,
      done: Promise.resolve(),
    }
    // Claimed before the first await, so a second start is refused.
    this.#running = run
    let fixtures: VoiceFixture[]
    try {
      fixtures = await (this.#options.fixtures ?? (() => readVoiceFixtures(this.#fixtureDirectory)))()
    } catch (error) {
      this.#running = undefined
      throw new MeasurementRefusal(`The measurement clips on ${computer} are missing or changed: ${messageOf(error)}`, 503)
    }
    run.progress.total = fixtures.length
    run.done = this.#run(run, fixtures)
    return { ...run.progress }
  }

  /** Resolves once the current measurement, if any, has finished. */
  async settled(): Promise<void> {
    await this.#running?.done
  }

  async close(): Promise<void> {
    const run = this.#running
    if (!run) return
    run.controller.abort(new Error('Agentic Remote is stopping'))
    await run.done
  }

  get #fixtureDirectory(): string {
    return this.#options.fixtureDirectory ?? VOICE_FIXTURE_DIRECTORY
  }

  #now(): Date {
    return this.#options.now?.() ?? new Date()
  }

  async #run(run: Run, fixtures: VoiceFixture[]): Promise<void> {
    const { model } = run
    const signal = run.controller.signal
    const log = this.#options.log
    let opened: OpenedModel | undefined
    try {
      await this.#waitForIdle(run, 'preparing')
      const opening = model.open(signal)
      try {
        opened = await abortable(opening, signal)
      } catch (error) {
        // A model that finishes loading after the measurement stopped is closed then.
        if (signal.aborted) void opening.then((late) => late.close(), () => undefined)
        throw error
      }
      // The first decode after loading can be slower than the rest.
      const spoken = fixtures.filter((fixture) => (fixture.normalizedTranscript ?? fixture.expectedTranscript).trim())
      const warmup = [...spoken].sort((left, right) => left.durationSeconds - right.durationSeconds)[0]
      if (warmup) {
        await this.#waitForIdle(run, 'preparing')
        await this.#clip(opened, model, warmup, signal)
      }
      const clips: ClipMeasurement[] = []
      for (const fixture of fixtures) {
        clips.push(await this.#measureWhenIdle(run, opened, fixture))
        run.progress.completed += 1
      }
      const measurement: SpeechModelMeasurement = {
        schemaVersion: SPEECH_MODEL_MEASUREMENT_VERSION,
        modelId: model.id,
        modelVersion: model.version,
        engine: model.engine,
        threads: model.threads,
        measuredAt: this.#now().toISOString(),
        computerName: this.#options.computerName(),
        fixtures: clips,
      }
      await this.#save(measurement)
      this.#lastFailure = undefined
      log?.info({ modelId: model.id, engine: model.engine, threads: model.threads, clips: clips.length },
        'Speech model measured')
    } catch (error) {
      if (!signal.aborted) {
        this.#lastFailure = { modelId: model.id, message: messageOf(error).slice(0, 300), at: this.#now().toISOString() }
        log?.warn({ modelId: model.id, reason: this.#lastFailure.message }, 'Speech model measurement failed')
      }
    } finally {
      await opened?.close().catch(() => undefined)
      this.#running = undefined
    }
  }

  /**
   * Measures a clip until no real work started or ran while it did; every
   * attempt real work spoiled counts against the time it may cost.
   */
  async #measureWhenIdle(run: Run, opened: OpenedModel, fixture: VoiceFixture): Promise<ClipMeasurement> {
    const { activity, maxWaitMs = DEFAULT_MAX_WAIT_MS } = this.#options
    const clock = this.#options.clock ?? (() => performance.now())
    for (;;) {
      await this.#waitForIdle(run, 'measuring')
      const before = activity()
      const started = clock()
      const clip = await this.#clip(opened, run.model, fixture, run.controller.signal)
      const after = activity()
      if (!before.busy && !after.busy && after.started === before.started) return clip
      run.heldUpMs += clock() - started
      if (run.heldUpMs >= maxWaitMs) throw this.#busyError()
    }
  }

  /** Transcribes and scores one clip; a clip without speech counts as an empty transcript. */
  async #clip(opened: OpenedModel, model: MeasurableModel, fixture: VoiceFixture, signal: AbortSignal): Promise<ClipMeasurement> {
    const clock = this.#options.clock ?? (() => performance.now())
    const reference = fixture.normalizedTranscript ?? fixture.expectedTranscript
    const started = clock()
    let transcript = ''
    let outcome: ClipMeasurement['outcome'] = 'transcribed'
    try {
      const result = await abortable(opened.transcribe(path.join(this.#fixtureDirectory, fixture.fixture), signal), signal)
      if (result.engine && result.engine !== model.engine) {
        const answered = engineNames[result.engine as keyof typeof engineNames] ?? result.engine
        throw new Error(`${model.name} could not transcribe ${fixture.fixture}; ${answered} answered instead`)
      }
      transcript = result.transcript
    } catch (error) {
      if (signal.aborted || statusCodeOf(error) !== 422) throw error
      outcome = 'no-speech'
    }
    const elapsedMs = Math.max(0, Math.round(clock() - started))
    const { edits, words } = wordEdits(reference, transcript)
    return {
      fixture: fixture.fixture,
      language: fixture.language,
      audioSeconds: fixture.durationSeconds,
      elapsedMs,
      referenceWords: words,
      edits,
      outcome,
      tags: fixture.tags ?? [],
    }
  }

  /** Waits while real work runs here, then moves on to the next phase. */
  async #waitForIdle(run: Run, next: 'preparing' | 'measuring'): Promise<void> {
    const { activity, pollMs = 250, maxWaitMs = DEFAULT_MAX_WAIT_MS } = this.#options
    const signal = run.controller.signal
    while (activity().busy) {
      run.progress.phase = 'waiting'
      if (run.heldUpMs >= maxWaitMs) throw this.#busyError()
      await delay(pollMs, signal)
      run.heldUpMs += pollMs
    }
    signal.throwIfAborted()
    run.progress.phase = next
  }

  #busyError(): BusyError {
    return new BusyError(`${this.#options.computerName()} kept transcribing; measure again when it is idle`)
  }

  #load(): Promise<Map<SpeechModelId, SpeechModelMeasurement>> {
    this.#cache ??= this.#read()
    return this.#cache
  }

  async #read(): Promise<Map<SpeechModelId, SpeechModelMeasurement>> {
    const measurements = new Map<SpeechModelId, SpeechModelMeasurement>()
    let contents: string
    try {
      contents = await readFile(this.#file, 'utf8')
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
        this.#options.log?.warn({ reason: messageOf(error) }, 'Speech model measurements could not be read')
      }
      return measurements
    }
    let parsed: unknown
    try {
      parsed = JSON.parse(contents)
    } catch {
      this.#options.log?.warn({}, 'Speech model measurements are not valid JSON; measuring again replaces them')
      return measurements
    }
    const file = cacheFileSchema.safeParse(parsed)
    if (!file.success) {
      this.#options.log?.warn({}, 'Speech model measurements have an unknown format; measuring again replaces them')
      return measurements
    }
    for (const value of Object.values(file.data.measurements)) {
      const measurement = speechModelMeasurementSchema.safeParse(value)
      if (measurement.success) measurements.set(measurement.data.modelId, measurement.data)
    }
    return measurements
  }

  async #save(measurement: SpeechModelMeasurement): Promise<void> {
    const measurements = new Map(await this.#load())
    measurements.set(measurement.modelId, measurement)
    const directory = path.dirname(this.#file)
    await mkdir(directory, { recursive: true, mode: 0o700 })
    const temporary = `${this.#file}.${process.pid}.${Date.now()}.tmp`
    try {
      await writeFile(temporary, `${JSON.stringify({
        schemaVersion: SPEECH_MODEL_MEASUREMENT_VERSION,
        measurements: Object.fromEntries(measurements),
      }, null, 2)}\n`, { mode: 0o600, flag: 'wx' })
      await rename(temporary, this.#file)
    } catch (error) {
      await rm(temporary, { force: true })
      throw error
    }
    this.#cache = Promise.resolve(measurements)
  }
}

function abortable<T>(work: Promise<T>, signal: AbortSignal): Promise<T> {
  if (signal.aborted) return Promise.reject(signal.reason)
  return new Promise<T>((resolve, reject) => {
    const abort = () => reject(signal.reason)
    signal.addEventListener('abort', abort, { once: true })
    work.then(
      (value) => { signal.removeEventListener('abort', abort); resolve(value) },
      (error: unknown) => { signal.removeEventListener('abort', abort); reject(error) },
    )
  })
}

function delay(milliseconds: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(signal.reason)
      return
    }
    const abort = () => {
      clearTimeout(timer)
      reject(signal.reason)
    }
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', abort)
      resolve()
    }, milliseconds)
    signal.addEventListener('abort', abort, { once: true })
  })
}

function statusCodeOf(error: unknown): number | undefined {
  if (typeof error !== 'object' || error === null) return undefined
  const statusCode = Reflect.get(error, 'statusCode')
  return typeof statusCode === 'number' ? statusCode : undefined
}

function messageOf(error: unknown): string {
  return error instanceof Error && error.message ? error.message : String(error)
}
