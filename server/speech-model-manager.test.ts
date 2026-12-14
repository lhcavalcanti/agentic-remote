import { mkdir, mkdtemp, readdir, rm, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { SPEECH_MODELS, type SpeechModelId } from '../shared/transcription-models.js'
import type { ParakeetDecodeResult, ParakeetWorkerState } from './parakeet-worker.js'
import { RECOGNIZER_FILES, SPEECH_MODEL_ASSETS } from './speech-model-assets.js'
import { speechModelPaths } from './speech-model-catalog.js'
import { readSpeechModelChoice } from './speech-model-choice.js'
import { SpeechModelManager, SwitchableSpeechWorker, type SpeechWorker } from './speech-model-manager.js'
import type { ParakeetConfig } from './transcription-engine-config.js'

const roots: string[] = []

afterEach(async () => {
  vi.useRealTimers()
  await Promise.all(roots.splice(0).map((root) => rm(root, { recursive: true, force: true })))
})

async function dataDirectory(): Promise<string> {
  const root = await mkdtemp(path.join(os.tmpdir(), 'speech-model-manager-'))
  roots.push(root)
  return root
}

async function install(data: string, id: SpeechModelId, where: 'setup' | 'settings'): Promise<void> {
  const asset = SPEECH_MODEL_ASSETS[id]
  const directory = where === 'setup'
    ? path.join(data, 'models/oracle-voice/active', asset.profile, asset.directory)
    : path.join(data, 'models/speech', asset.directory)
  await mkdir(directory, { recursive: true })
  for (const file of RECOGNIZER_FILES[asset.recognizer]) await writeFile(path.join(directory, file), 'model')
}

/** A worker that loads when told to, and answers every decode with its own name. */
class FakeWorker implements SpeechWorker {
  state: ParakeetWorkerState = 'stopped'
  readonly decoded: number[] = []
  stopped = false
  #load?: { resolve: () => void; reject: (error: Error) => void }

  constructor(readonly config: ParakeetConfig, readonly name: string) {}

  start(): Promise<void> {
    if (this.state === 'ready') return Promise.resolve()
    this.state = 'starting'
    return new Promise((resolve, reject) => { this.#load = { resolve, reject } })
  }

  finishLoading(error?: Error): void {
    if (error) {
      this.state = 'failed'
      this.#load?.reject(error)
    } else {
      this.state = 'ready'
      this.#load?.resolve()
    }
  }

  async decode(samples: Float32Array): Promise<ParakeetDecodeResult> {
    this.decoded.push(samples.length)
    return { text: this.name, tokens: [], timestamps: [], durations: [] }
  }

  async tryDecode(samples: Float32Array): Promise<ParakeetDecodeResult | null> {
    return this.decode(samples)
  }

  async stop(): Promise<void> {
    this.stopped = true
    this.state = 'stopped'
  }
}

async function harness(options: { busy?: () => boolean; idleBudgetMs?: number; voiceSttDirectory?: (data: string) => string } = {}) {
  const data = await dataDirectory()
  await install(data, 'parakeet-ultra', 'setup')
  await install(data, 'zipformer-en', 'settings')
  const current = new FakeWorker({ modelDirectory: 'parakeet', threads: 4 }, 'parakeet')
  current.state = 'ready'
  const worker = new SwitchableSpeechWorker({ worker: current, model: 'parakeet-ultra' }, 'no model is installed')
  const created: FakeWorker[] = []
  let busy = false
  const downloads = {
    start: vi.fn(async (id: SpeechModelId) => ({ modelId: id, phase: 'downloading' as const, receivedBytes: 0, totalBytes: 10, startedAt: '2026-12-08T04:00:00.000Z' })),
    cancel: vi.fn((): 'cancelled' | 'not-downloading' | 'installing' => 'cancelled'),
    settled: vi.fn(async () => undefined),
    progress: vi.fn(() => undefined),
    lastFailure: vi.fn(() => undefined),
  }
  const manager = new SpeechModelManager({
    dataDirectory: data,
    computerName: () => 'development',
    paths: speechModelPaths(data, {}),
    worker,
    threads: 2,
    createWorker: (config) => {
      const next = new FakeWorker(config, `worker-${created.length + 1}`)
      created.push(next)
      return next
    },
    busy: options.busy ?? (() => busy),
    downloads,
    idlePollMs: 5,
    idleBudgetMs: options.idleBudgetMs ?? 60_000,
    ...(options.voiceSttDirectory ? { voiceSttDirectory: options.voiceSttDirectory(data) } : {}),
    now: () => new Date('2026-12-08T04:00:00.000Z'),
  })
  return { data, worker, current, created, manager, downloads, setBusy: (value: boolean) => { busy = value } }
}

const decodeWith = async (worker: SpeechWorker) => (await worker.decode(new Float32Array(16), { timeoutMs: 1_000 })).text

describe('switching the transcription model', () => {
  it('loads the chosen model beside the current one, swaps once nothing is being transcribed, and remembers it', async () => {
    const { data, worker, current, created, manager, setBusy } = await harness()
    setBusy(true)
    await manager.use('zipformer-en')
    expect(manager.switching()).toEqual({ modelId: 'zipformer-en', phase: 'loading', startedAt: '2026-12-08T04:00:00.000Z' })
    expect(created[0].config).toEqual({
      modelDirectory: path.join(data, 'models/speech', SPEECH_MODEL_ASSETS['zipformer-en'].directory),
      threads: 2,
      recognizer: 'zipformer',
    })
    created[0].finishLoading()
    await vi.waitFor(() => expect(manager.switching()?.phase).toBe('waiting'))
    // Dictation in progress keeps the model it started with.
    expect(await decodeWith(worker)).toBe('parakeet')
    expect(readSpeechModelChoice(data)).toBeUndefined()

    setBusy(false)
    await vi.waitFor(() => expect(manager.switching()).toBeUndefined())
    expect(worker.model).toBe('zipformer-en')
    expect(await decodeWith(worker)).toBe('worker-1')
    expect(current.stopped).toBe(true)
    expect(readSpeechModelChoice(data)).toMatchObject({ modelId: 'zipformer-en' })
    expect(manager.lastFailure()).toBeUndefined()
  })

  it('keeps the current model when the chosen one fails to load', async () => {
    const { data, worker, current, created, manager } = await harness()
    await manager.use('zipformer-en')
    created[0].finishLoading(new Error('model file is missing: tokens.txt'))
    await vi.waitFor(() => expect(manager.switching()).toBeUndefined())
    expect(worker.model).toBe('parakeet-ultra')
    expect(await decodeWith(worker)).toBe('parakeet')
    expect(current.stopped).toBe(false)
    expect(created[0].stopped).toBe(true)
    expect(readSpeechModelChoice(data)).toBeUndefined()
    expect(manager.lastFailure()).toEqual({
      modelId: 'zipformer-en', action: 'use', message: 'Zipformer English could not load on development: model file is missing: tokens.txt', at: '2026-12-08T04:00:00.000Z',
    })
  })

  it('gives up when recordings or dictation never stop, keeping the current model', async () => {
    const { worker, created, manager } = await harness({ busy: () => true, idleBudgetMs: 30 })
    await manager.use('zipformer-en')
    created[0].finishLoading()
    await vi.waitFor(() => expect(manager.switching()).toBeUndefined())
    expect(worker.model).toBe('parakeet-ultra')
    expect(created[0].stopped).toBe(true)
    expect(manager.lastFailure()?.message).toBe('development kept transcribing; choose Zipformer English again when it is idle')
  })

  it('refuses a model that is not installed, the one in use, and a second switch', async () => {
    const { manager, created } = await harness()
    await expect(manager.use('nemotron-streaming')).rejects.toMatchObject({ statusCode: 409, message: 'Nemotron 3.5 streaming is not installed on development' })
    await expect(manager.use('parakeet-ultra')).rejects.toMatchObject({ statusCode: 409, message: 'development already transcribes with Parakeet Ultra' })
    await manager.use('zipformer-en')
    await expect(manager.use('zipformer-en')).rejects.toMatchObject({ statusCode: 409, message: 'development is already switching to Zipformer English' })
    created[0].finishLoading()
    await vi.waitFor(() => expect(manager.switching()).toBeUndefined())
  })

  it('stops a model still loading when the server closes, without waiting for it', async () => {
    const { worker, created, manager } = await harness()
    await manager.use('zipformer-en')
    await manager.close()
    expect(created[0].stopped).toBe(true)
    expect(worker.model).toBe('parakeet-ultra')
    expect(manager.switching()).toBeUndefined()
  })

  it('keeps the current model when the chosen one stops while it waits for a quiet moment', async () => {
    const { data, worker, current, created, manager, setBusy } = await harness()
    setBusy(true)
    await manager.use('zipformer-en')
    created[0].finishLoading()
    await vi.waitFor(() => expect(manager.switching()?.phase).toBe('waiting'))
    // Its child process exits meanwhile.
    created[0].state = 'stopped'
    setBusy(false)
    await vi.waitFor(() => expect(manager.switching()).toBeUndefined())
    expect(worker.model).toBe('parakeet-ultra')
    expect(await decodeWith(worker)).toBe('parakeet')
    expect(current.stopped).toBe(false)
    expect(created[0].stopped).toBe(true)
    expect(readSpeechModelChoice(data)).toBeUndefined()
    expect(manager.lastFailure()?.message).toBe('Zipformer English stopped on development before it could take over; choose it again')
  })

  it('reloads the model in use when its worker has failed', async () => {
    const { worker, current, created, manager } = await harness()
    current.state = 'failed'
    await manager.use('parakeet-ultra')
    created[0].finishLoading()
    await vi.waitFor(() => expect(manager.switching()).toBeUndefined())
    expect(worker.model).toBe('parakeet-ultra')
    expect(worker.state).toBe('ready')
  })
})

describe('deleting and downloading models', () => {
  it('deletes only a model Settings downloaded that nothing uses, all at once', async () => {
    const { data, manager, created } = await harness()
    await expect(manager.remove('parakeet-ultra')).rejects.toMatchObject({
      statusCode: 409, message: 'Parakeet Ultra came with setup, which installs it again; Settings deletes only the models it downloaded',
    })
    await expect(manager.remove('nemotron-streaming')).rejects.toMatchObject({ statusCode: 409, message: 'Nemotron 3.5 streaming is not installed on development' })
    await manager.use('zipformer-en')
    created[0].finishLoading()
    await vi.waitFor(() => expect(manager.switching()).toBeUndefined())
    await expect(manager.remove('zipformer-en')).rejects.toMatchObject({
      statusCode: 409, message: 'Zipformer English is in use on development; choose another model first',
    })
    await manager.use('parakeet-ultra')
    created[1].finishLoading()
    await vi.waitFor(() => expect(manager.switching()).toBeUndefined())
    await manager.remove('zipformer-en')
    expect(await readdir(path.join(data, 'models/speech'))).toEqual([])
  })

  it('reserves every model being deleted, however many at once', async () => {
    const { data, manager, created } = await harness()
    await install(data, 'nemotron-streaming', 'settings')
    const removing = [manager.remove('nemotron-streaming'), manager.remove('zipformer-en')]
    await expect(manager.use('nemotron-streaming')).rejects.toMatchObject({ statusCode: 409, message: 'Nemotron 3.5 streaming is being deleted from development' })
    await expect(manager.use('zipformer-en')).rejects.toMatchObject({ statusCode: 409, message: 'Zipformer English is being deleted from development' })
    await Promise.all(removing)
    expect(created).toEqual([])
    expect(await readdir(path.join(data, 'models/speech'))).toEqual([])
  })

  it('does not switch to a model while it is being deleted', async () => {
    const { data, manager, created } = await harness()
    const removing = manager.remove('zipformer-en')
    await expect(manager.use('zipformer-en')).rejects.toMatchObject({ statusCode: 409, message: 'Zipformer English is being deleted from development' })
    await expect(manager.remove('zipformer-en')).rejects.toMatchObject({ statusCode: 409, message: 'Zipformer English is being deleted from development' })
    await removing
    expect(created).toEqual([])
    expect(await readdir(path.join(data, 'models/speech'))).toEqual([])
  })

  it('keeps a downloaded model Oracle voice loads', async () => {
    const { data, manager } = await harness({ voiceSttDirectory: (data) => path.join(data, 'models/speech', SPEECH_MODEL_ASSETS['zipformer-en'].directory) })
    await expect(manager.remove('zipformer-en')).rejects.toMatchObject({
      statusCode: 409, message: 'Oracle voice on development uses Zipformer English',
    })
    expect(await readdir(path.join(data, 'models/speech'))).toEqual([SPEECH_MODEL_ASSETS['zipformer-en'].directory])
  })

  it('downloads only a model this computer does not hold', async () => {
    const { manager, downloads } = await harness()
    await expect(manager.download('parakeet-ultra')).rejects.toMatchObject({ statusCode: 409 })
    await manager.download('nemotron-streaming')
    expect(downloads.start).toHaveBeenCalledWith('nemotron-streaming')
    await expect(manager.cancelDownload('zipformer-en')).resolves.toBeUndefined()
    expect(downloads.cancel).toHaveBeenCalledWith('zipformer-en')
  })

  it('answers a cancel once the download has stopped, and refuses one that comes too late', async () => {
    const { manager, downloads } = await harness()
    let stop = () => undefined as void
    downloads.settled.mockImplementationOnce(() => new Promise<undefined>((resolve) => { stop = () => resolve(undefined) }))
    let answered = false
    const cancelling = manager.cancelDownload('nemotron-streaming').then(() => { answered = true })
    await new Promise((resolve) => setImmediate(resolve))
    expect(answered).toBe(false)
    stop()
    await cancelling
    expect(answered).toBe(true)

    downloads.cancel.mockReturnValueOnce('installing')
    await expect(manager.cancelDownload('nemotron-streaming')).rejects.toMatchObject({
      statusCode: 409, message: 'Nemotron 3.5 streaming is already being installed on development',
    })
    downloads.cancel.mockReturnValueOnce('not-downloading')
    await expect(manager.cancelDownload('nemotron-streaming')).rejects.toMatchObject({
      statusCode: 409, message: 'development is not downloading Nemotron 3.5 streaming',
    })
  })
})

describe('the switchable worker', () => {
  it('stands in for a missing model with its reason', async () => {
    const worker = new SwitchableSpeechWorker(undefined, 'missing Parakeet model file: encoder.int8.onnx')
    expect(worker.state).toBe('failed')
    expect(worker.unavailableReason).toBe('missing Parakeet model file: encoder.int8.onnx')
    await expect(worker.decode(new Float32Array(1), { timeoutMs: 100 })).rejects.toThrow('missing Parakeet model file: encoder.int8.onnx')
    expect(SPEECH_MODELS.length).toBeGreaterThan(0)
  })
})
