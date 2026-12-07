import { EventEmitter } from 'node:events'
import { chmod, mkdir, mkdtemp, readdir, rm, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import type { ParakeetChildMessage, ParakeetParentMessage } from './parakeet-worker-protocol.js'
import { ParakeetWorker, type ParakeetChildProcess } from './parakeet-worker.js'
import { speechModelPaths } from './speech-model-catalog.js'
import { measurableSpeechModels } from './speech-model-engines.js'
import {
  installedParakeetModelDirectory,
  PARAKEET_MODEL_FILES,
  type ParakeetConfig,
  type TranscriptionEngineConfig,
} from './transcription-engine-config.js'

const roots: string[] = []

afterEach(async () => {
  await Promise.all(roots.splice(0).map((root) => rm(root, { recursive: true, force: true })))
})

/** One second of 16 kHz mono PCM16 silence, as ffmpeg writes it. */
function convertedWave(): Buffer {
  const header = Buffer.alloc(44)
  header.write('RIFF', 0, 'ascii')
  header.writeUInt32LE(36 + 32_000, 4)
  header.write('WAVEfmt ', 8, 'ascii')
  header.writeUInt32LE(16, 16)
  header.writeUInt16LE(1, 20)
  header.writeUInt16LE(1, 22)
  header.writeUInt32LE(16_000, 24)
  header.writeUInt32LE(32_000, 28)
  header.writeUInt16LE(2, 32)
  header.writeUInt16LE(16, 34)
  header.write('data', 36, 'ascii')
  header.writeUInt32LE(32_000, 40)
  return Buffer.concat([header, Buffer.alloc(32_000)])
}

/** A data directory with stand-ins for ffprobe and ffmpeg, and the environment that names them. */
async function computer(): Promise<{ data: string; env: NodeJS.ProcessEnv; clip: string }> {
  const root = await mkdtemp(path.join(os.tmpdir(), 'speech-model-engines-'))
  roots.push(root)
  const bin = path.join(root, 'bin')
  await mkdir(bin)
  const wave = path.join(root, 'converted.wav')
  await writeFile(wave, convertedWave())
  const scripts = {
    ffprobe: '#!/bin/sh\necho 1.0\n',
    ffmpeg: `#!/bin/sh\nfor last; do :; done\ncp '${wave}' "$last"\n`,
  }
  for (const [name, script] of Object.entries(scripts)) {
    await writeFile(path.join(bin, name), script)
    await chmod(path.join(bin, name), 0o700)
  }
  const data = path.join(root, 'data')
  await mkdir(data)
  const clip = path.join(root, 'clip.wav')
  await writeFile(clip, convertedWave())
  return {
    data,
    clip,
    env: {
      HOME: root,
      AGENTIC_REMOTE_FFPROBE_BIN: path.join(bin, 'ffprobe'),
      AGENTIC_REMOTE_FFMPEG_BIN: path.join(bin, 'ffmpeg'),
    },
  }
}

async function installParakeet(data: string): Promise<string> {
  const directory = installedParakeetModelDirectory(data)
  await mkdir(directory, { recursive: true })
  await Promise.all(PARAKEET_MODEL_FILES.map((file) => writeFile(path.join(directory, file), 'model')))
  return directory
}

/** A worker child that loads and answers every decode. */
class FakeParakeetChild extends EventEmitter implements ParakeetChildProcess {
  readonly pid = 4_242
  killed = false

  constructor() {
    super()
    this.#post({ type: 'ready' })
  }

  send(message: ParakeetParentMessage, callback?: (error: Error | null) => void): boolean {
    callback?.(null)
    this.#post({ type: 'result', id: message.id, result: { text: 'Parakeet transcript', tokens: [], timestamps: [], durations: [] } })
    return true
  }

  kill(signal: NodeJS.Signals = 'SIGTERM'): boolean {
    this.killed = true
    setImmediate(() => this.emit('exit', null, signal))
    return true
  }

  #post(message: ParakeetChildMessage): void {
    setImmediate(() => this.emit('message', message))
  }
}

function workers() {
  const children: FakeParakeetChild[] = []
  return {
    children,
    create: (config: ParakeetConfig) => new ParakeetWorker(config, {}, {
      fork: () => {
        const child = new FakeParakeetChild()
        children.push(child)
        return child
      },
    }),
  }
}

function models(data: string, env: NodeJS.ProcessEnv, engine: TranscriptionEngineConfig, options: {
  parakeetWorker?: ParakeetWorker
  createParakeetWorker?: (config: ParakeetConfig) => ParakeetWorker
} = {}) {
  return measurableSpeechModels({ dataDirectory: data, env, engine, paths: speechModelPaths(data, env, engine), ...options })
}

const signal = new AbortController().signal

/** An installed model the last setup could not verify, so this computer does not transcribe with it. */
const unverified = (data: string): TranscriptionEngineConfig => ({
  engine: 'unavailable',
  automatic: { modelDirectory: installedParakeetModelDirectory(data), setupFailed: true },
})

describe('measurable speech models', () => {
  it('measures Parakeet with the warm worker this computer transcribes with, apart from recordings in progress', async () => {
    const { data, env, clip } = await computer()
    const directory = await installParakeet(data)
    const inProgress = path.join(data, 'tmp', 'transcriptions', 'job-recording')
    await mkdir(inProgress, { recursive: true })
    const pool = workers()
    const engine: TranscriptionEngineConfig = { engine: 'parakeet', parakeet: { modelDirectory: directory, threads: 3 } }
    const worker = pool.create(engine.parakeet)
    await worker.start()

    const model = models(data, env, engine, { parakeetWorker: worker })('parakeet-ultra')
    expect(model).toMatchObject({ name: 'Parakeet Ultra', version: 'sherpa-onnx-nemo-parakeet-tdt-0.6b-ultra-int8', engine: 'parakeet', threads: 3 })
    const opened = await model!.open(signal)
    await expect(opened.transcribe(clip, signal)).resolves.toEqual({ transcript: 'Parakeet transcript' })
    await opened.close()
    expect(worker.state).toBe('ready')
    expect(pool.children).toHaveLength(1)
    expect(await readdir(path.dirname(inProgress))).toEqual(['job-recording'])
    await worker.stop()
  })

  it('loads a worker of its own for an installed Parakeet that does not transcribe here, and stops it afterwards', async () => {
    const { data, env, clip } = await computer()
    await installParakeet(data)
    const pool = workers()
    const model = models(data, { ...env, AGENTIC_REMOTE_PARAKEET_THREADS: '2' }, unverified(data), {
      createParakeetWorker: pool.create,
    })('parakeet-ultra')
    expect(model).toMatchObject({ engine: 'parakeet', threads: 2 })
    expect(pool.children).toHaveLength(0)

    const opened = await model!.open(signal)
    expect(pool.children).toHaveLength(1)
    await expect(opened.transcribe(clip, signal)).resolves.toEqual({ transcript: 'Parakeet transcript' })
    await opened.close()
    expect(pool.children[0].killed).toBe(true)
  })

  it('stops a worker of its own that finishes loading after the measurement stopped', async () => {
    const { data, env } = await computer()
    await installParakeet(data)
    const pool = workers()
    const model = models(data, env, unverified(data), { createParakeetWorker: pool.create })('parakeet-ultra')
    const stopping = new AbortController()
    const opening = model!.open(stopping.signal)
    stopping.abort(new Error('Agentic Remote is stopping'))
    await expect(opening).rejects.toThrow('Agentic Remote is stopping')
    expect(pool.children[0].killed).toBe(true)
  })

  it('offers nothing to measure for a model that is missing or that this release cannot measure', async () => {
    const { data, env } = await computer()
    const measurable = models(data, env, {
      engine: 'unavailable',
      automatic: { modelDirectory: installedParakeetModelDirectory(data), missingFile: 'encoder.int8.onnx' },
    })
    expect(measurable('parakeet-ultra')).toBeUndefined()
    expect(measurable('nemotron-streaming')).toBeUndefined()
  })
})
