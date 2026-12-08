import { randomUUID } from 'node:crypto'
import { EventEmitter } from 'node:events'
import { execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import http from 'node:http'
import type { AddressInfo } from 'node:net'
import path from 'node:path'
import { promisify } from 'node:util'
import Fastify from 'fastify'
import fastifyWebsocket from '@fastify/websocket'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nodeEventIdentity } from '../shared/event-socket.js'
import type { SpeechModelId, TranscriptionModels } from '../shared/transcription-models.js'
import { buildApp } from './app.js'
import type { ParakeetChildMessage, ParakeetParentMessage } from './parakeet-worker-protocol.js'
import { ParakeetWorker, type ParakeetChildProcess } from './parakeet-worker.js'
import type { SessionService } from './session-service.js'
import type { TranscriptionModelsSource } from './speech-model-catalog.js'
import { ModelManagementRefusal } from './speech-model-downloads.js'
import type { TranscriptionModelActions } from './transcription-model-routes.js'
import { SPEECH_MODEL_ASSETS } from './speech-model-assets.js'
import { readSpeechModelChoice } from './speech-model-choice.js'
import { installedParakeetModelDirectory, PARAKEET_MODEL_FILES, type ParakeetConfig } from './transcription-engine-config.js'

const trusted = { host: 'hub.test', origin: 'https://hub.test' }
const roots: string[] = []
const apps: Array<{ close(): Promise<unknown> }> = []

class TestSessionService extends EventEmitter {
  readonly start = vi.fn(async () => undefined)
  readonly stop = vi.fn(async () => undefined)
  providers() { return [] }
  listSessions() { return [] }
  listHistory() { return [] }
}

/** A computer's models as it would report them, recording what it was asked to do with them. */
class FakeModels implements TranscriptionModelsSource {
  readonly done: Array<[string, SpeechModelId]> = []
  refusal?: ModelManagementRefusal
  readonly actions: TranscriptionModelActions

  constructor(readonly computerName: string) {
    const act = (action: string) => async (id: SpeechModelId) => {
      if (this.refusal) throw this.refusal
      this.done.push([action, id])
    }
    this.actions = { download: act('download'), cancelDownload: act('cancel'), remove: act('delete'), use: act('use') }
  }

  async snapshot(): Promise<TranscriptionModels> {
    return {
      computerName: this.computerName,
      engine: { name: 'parakeet', threads: 4 },
      models: [{
        id: 'parakeet-ultra', name: 'Parakeet Ultra', description: 'Dictation', version: 'v1', use: 'transcription',
        languages: '25 European languages', licence: 'CC-BY-4.0', state: 'in-use', measurable: false,
      }],
    }
  }
}

async function testRoot(label: string): Promise<string> {
  const root = path.join(process.cwd(), 'test-results', `${label}-${randomUUID()}`)
  await mkdir(root, { recursive: true })
  roots.push(root)
  return root
}

interface Runtime {
  baseUrl: string
  root: string
  token: string
  name: string
  close(): Promise<unknown>
}

async function runtime(options: {
  role: 'hub' | 'node'
  models?: TranscriptionModelsSource
  root?: string
  parakeetWorkerFactory?: (config: ParakeetConfig) => ParakeetWorker
  speechModelDownloads?: { assets: typeof SPEECH_MODEL_ASSETS; allowHttp: boolean; freeBytes: () => Promise<number> }
}): Promise<Runtime> {
  const root = options.root ?? await testRoot(`transcription-models-${options.role}`)
  const built = await buildApp({
    dataDirectory: root,
    logger: false,
    role: options.role,
    service: new TestSessionService() as unknown as SessionService,
    managerAgent: false,
    ...(options.models ? { transcriptionModels: options.models } : {}),
    ...(options.parakeetWorkerFactory ? { parakeetWorkerFactory: options.parakeetWorkerFactory } : {}),
    ...(options.speechModelDownloads ? { speechModelDownloads: options.speechModelDownloads } : {}),
  })
  apps.push(built.app)
  await built.app.listen({ host: '127.0.0.1', port: 0 })
  const { port } = built.app.server.address() as AddressInfo
  return {
    baseUrl: `http://127.0.0.1:${port}`,
    root,
    token: built.identity.token,
    name: built.identity.info.name,
    close: () => built.app.close(),
  }
}

function requestJson(
  baseUrl: string,
  method: string,
  pathname: string,
  headers: Record<string, string> = trusted,
  body?: unknown,
): Promise<{ statusCode: number; body: unknown }> {
  const url = new URL(pathname, baseUrl)
  const payload = body === undefined ? undefined : JSON.stringify(body)
  return new Promise((resolve, reject) => {
    const request = http.request({
      hostname: url.hostname,
      port: url.port,
      method,
      path: `${url.pathname}${url.search}`,
      agent: false,
      headers: {
        connection: 'close',
        ...headers,
        ...(payload ? { 'content-type': 'application/json', 'content-length': String(Buffer.byteLength(payload)) } : {}),
      },
    }, (response) => {
      const chunks: Buffer[] = []
      response.on('data', (chunk: Buffer) => chunks.push(chunk))
      response.on('end', () => {
        const text = Buffer.concat(chunks).toString('utf8')
        resolve({ statusCode: response.statusCode ?? 0, body: text ? JSON.parse(text) as unknown : undefined })
      })
    })
    request.once('error', reject)
    if (payload) request.write(payload)
    request.end()
  })
}

const models = (runtime: Runtime, headers = trusted) =>
  requestJson(runtime.baseUrl, 'GET', '/api/transcription/models', headers)

async function pair(hub: Runtime, node: { baseUrl: string; token: string }, name = 'Speech node'): Promise<void> {
  const paired = await requestJson(hub.baseUrl, 'POST', '/api/computers', trusted, { baseUrl: node.baseUrl, token: node.token, name })
  expect(paired.statusCode).toBe(201)
}

/** A paired computer released before speech model lists, or one that answers nonsense. */
async function olderNode(answer?: unknown): Promise<{ baseUrl: string; token: string }> {
  const app = Fastify({ logger: false })
  await app.register(fastifyWebsocket)
  const token = 'older-token'
  app.addHook('onRequest', async (request, reply) => {
    if (request.headers.authorization !== `Bearer ${token}`) return reply.code(401).send({ error: 'Invalid node token' })
  })
  app.get('/node-api/info', async () => ({ id: 'older-node', name: 'Old box', version: '2.15.0' }))
  app.get('/node-api/sessions', async () => ({ sessions: [] }))
  app.get('/node-api/history', async () => ({ sessions: [] }))
  app.get('/node-api/events', { websocket: true }, (socket) => socket.send(nodeEventIdentity('older-node')))
  if (answer !== undefined) app.get('/node-api/transcription/models', async () => answer)
  apps.push(app)
  await app.listen({ host: '127.0.0.1', port: 0 })
  const { port } = app.server.address() as AddressInfo
  return { baseUrl: `http://127.0.0.1:${port}`, token }
}

beforeEach(() => {
  vi.stubEnv('AGENTIC_REMOTE_ALLOWED_ORIGINS', trusted.origin)
  vi.stubEnv('AGENTIC_REMOTE_ORACLE_VOICE', 'off')
  vi.stubEnv('AGENTIC_REMOTE_TRANSCRIPTION_COMPUTER', '')
})

afterEach(async () => {
  await Promise.allSettled(apps.splice(0).map((app) => app.close()))
  await Promise.all(roots.splice(0).map((root) => rm(root, { recursive: true, force: true })))
  vi.unstubAllEnvs()
})

describe('speech model routes', () => {
  it('lists the hub’s own models, under its Host and Origin policy', async () => {
    const local = new FakeModels('Studio')
    const hub = await runtime({ role: 'hub', models: local })

    expect(await models(hub)).toEqual({ statusCode: 200, body: await local.snapshot() })
    for (const headers of [{ host: trusted.host, origin: 'https://evil.test' }, { host: 'evil.test', origin: trusted.origin }]) {
      expect((await models(hub, headers)).statusCode).toBe(403)
    }
  })

  it('asks the paired computer that transcribes for this hub, which answers only its hub', async () => {
    const remote = new FakeModels('Speech node')
    const node = await runtime({ role: 'node', models: remote })
    vi.stubEnv('AGENTIC_REMOTE_TRANSCRIPTION_COMPUTER', 'Speech node')
    const hub = await runtime({ role: 'hub', models: new FakeModels('Studio') })
    await pair(hub, node)

    await vi.waitFor(async () => {
      expect(await models(hub)).toEqual({ statusCode: 200, body: { ...await remote.snapshot(), computerName: 'Speech node' } })
    })
    const authorized = { authorization: `Bearer ${node.token}` }
    expect((await requestJson(node.baseUrl, 'GET', '/node-api/transcription/models', {})).statusCode).toBe(401)
    expect((await requestJson(node.baseUrl, 'GET', '/node-api/transcription/models', { ...authorized, origin: 'https://hub.test' })).statusCode).toBe(403)
    expect((await requestJson(node.baseUrl, 'GET', '/node-api/transcription/models', authorized)).statusCode).toBe(200)
  })

  it('lists the catalogue and says why when the transcribing computer cannot answer', async () => {
    const older = await olderNode()
    const confused = await olderNode({ computerName: 7, models: 'none' })
    vi.stubEnv('AGENTIC_REMOTE_TRANSCRIPTION_COMPUTER', 'Old box')
    const hub = await runtime({ role: 'hub', models: new FakeModels('Studio') })
    await pair(hub, older, 'Old box')

    await vi.waitFor(async () => {
      const listed = (await models(hub)).body as TranscriptionModels
      expect(listed.unavailable).toBe('Update Old box to see its speech-to-text models')
    })
    const listed = (await models(hub)).body as TranscriptionModels
    expect(listed.computerName).toBe('Old box')
    expect(listed.models.map((model) => model.state)).toEqual(['unknown', 'unknown', 'unknown'])

    vi.stubEnv('AGENTIC_REMOTE_TRANSCRIPTION_COMPUTER', 'Confused box')
    const second = await runtime({ role: 'hub', models: new FakeModels('Studio') })
    await pair(second, confused, 'Confused box')
    await vi.waitFor(async () => {
      expect(((await models(second)).body as TranscriptionModels).unavailable)
        .toBe('Confused box sent a list of speech-to-text models this hub cannot read')
    })

    vi.stubEnv('AGENTIC_REMOTE_TRANSCRIPTION_COMPUTER', 'Nowhere')
    const third = await runtime({ role: 'hub', models: new FakeModels('Studio') })
    expect(((await models(third)).body as TranscriptionModels).unavailable).toBe('Nowhere is not paired')
  })

  it('reads the list a computer on a release that measured models sends', async () => {
    const measuring = await olderNode({
      computerName: 'Measuring box',
      engine: { name: 'parakeet', threads: 4 },
      models: [{
        id: 'parakeet-ultra', name: 'Parakeet Ultra', description: 'Dictation', version: 'v1', use: 'transcription',
        languages: '25 European languages', licence: 'CC-BY-4.0', state: 'in-use', measurable: true,
        measurement: { schemaVersion: 1, modelId: 'parakeet-ultra', modelVersion: 'v1' },
      }],
      measuring: { modelId: 'parakeet-ultra', phase: 'waiting', completed: 0, total: 9, startedAt: '2026-12-05T18:00:00.000Z' },
    })
    vi.stubEnv('AGENTIC_REMOTE_TRANSCRIPTION_COMPUTER', 'Measuring box')
    const hub = await runtime({ role: 'hub', models: new FakeModels('Studio') })
    await pair(hub, measuring, 'Measuring box')

    await vi.waitFor(async () => {
      const listed = (await models(hub)).body as TranscriptionModels
      expect(listed.models.map((model) => [model.id, model.state])).toEqual([['parakeet-ultra', 'in-use']])
    })
    const listed = (await models(hub)).body as Record<string, unknown> & TranscriptionModels
    expect(listed.models[0]).not.toHaveProperty('measurement')
    expect(listed).not.toHaveProperty('measuring')
  })
})

describe('managing speech models', () => {
  const manage = (runtime: Runtime, method: string, path: string, headers: Record<string, string> = trusted) =>
    requestJson(runtime.baseUrl, method, `/api/transcription/models/${path}`, headers)

  it('downloads, cancels, deletes, and switches the hub’s own models, only from its own page', async () => {
    const local = new FakeModels('Studio')
    const hub = await runtime({ role: 'hub', models: local })

    expect(await manage(hub, 'POST', 'zipformer-en/download')).toEqual({ statusCode: 202, body: await local.snapshot() })
    expect((await manage(hub, 'DELETE', 'zipformer-en/download')).statusCode).toBe(200)
    expect((await manage(hub, 'POST', 'zipformer-en/use')).statusCode).toBe(202)
    expect((await manage(hub, 'DELETE', 'nemotron-streaming')).statusCode).toBe(200)
    expect(local.done).toEqual([['download', 'zipformer-en'], ['cancel', 'zipformer-en'], ['use', 'zipformer-en'], ['delete', 'nemotron-streaming']])

    // Another origin, an empty or missing one, an unknown model, or a refusal changes nothing.
    for (const headers of [{ host: trusted.host, origin: 'https://evil.test' }, { host: trusted.host, origin: '' }, { host: trusted.host }] as Array<Record<string, string>>) {
      expect((await manage(hub, 'POST', 'zipformer-en/download', headers)).statusCode).toBe(403)
    }
    expect(await manage(hub, 'POST', 'whisper-small/download')).toMatchObject({ statusCode: 400 })
    local.refusal = new ModelManagementRefusal('Not enough free space on Studio for Zipformer English: it needs 364 MB and 50 MB is free', 507)
    expect(await manage(hub, 'POST', 'zipformer-en/download')).toEqual({
      statusCode: 507, body: { error: 'Not enough free space on Studio for Zipformer English: it needs 364 MB and 50 MB is free' },
    })
    expect(local.done).toHaveLength(4)
  })

  it('manages the paired computer that transcribes through its node API, which answers only its hub', async () => {
    const remote = new FakeModels('Speech node')
    const node = await runtime({ role: 'node', models: remote })
    vi.stubEnv('AGENTIC_REMOTE_TRANSCRIPTION_COMPUTER', 'Speech node')
    const local = new FakeModels('Studio')
    const hub = await runtime({ role: 'hub', models: local })
    await pair(hub, node)
    await vi.waitFor(async () => {
      const listed = (await models(hub)).body as TranscriptionModels
      expect(listed.computerName).toBe('Speech node')
      expect(listed.unavailable).toBeUndefined()
    })

    expect(await manage(hub, 'POST', 'zipformer-en/use')).toEqual({
      statusCode: 202, body: { ...await remote.snapshot(), computerName: 'Speech node' },
    })
    expect(remote.done).toEqual([['use', 'zipformer-en']])
    expect(local.done).toEqual([])
    remote.refusal = new ModelManagementRefusal('Zipformer English is in use on Speech node; choose another model first', 409)
    expect(await manage(hub, 'DELETE', 'zipformer-en')).toEqual({
      statusCode: 409, body: { error: 'Zipformer English is in use on Speech node; choose another model first' },
    })

    const authorized = { authorization: `Bearer ${node.token}` }
    const nodeRoute = (headers: Record<string, string>) =>
      requestJson(node.baseUrl, 'POST', '/node-api/transcription/models/zipformer-en/download', headers)
    expect((await nodeRoute({})).statusCode).toBe(401)
    expect((await nodeRoute({ ...authorized, origin: 'https://hub.test' })).statusCode).toBe(403)
    expect(remote.done).toEqual([['use', 'zipformer-en']])
  })

  it('asks to update a computer without the routes, and names one that cannot be reached', async () => {
    const older = await olderNode(await new FakeModels('Old box').snapshot())
    vi.stubEnv('AGENTIC_REMOTE_TRANSCRIPTION_COMPUTER', 'Old box')
    const hub = await runtime({ role: 'hub', models: new FakeModels('Studio') })
    await pair(hub, older, 'Old box')
    await vi.waitFor(async () => expect(((await models(hub)).body as TranscriptionModels).unavailable).toBeUndefined())
    expect(await manage(hub, 'POST', 'zipformer-en/download')).toEqual({
      statusCode: 409, body: { error: 'Update Old box to manage its speech-to-text models' },
    })

    vi.stubEnv('AGENTIC_REMOTE_TRANSCRIPTION_COMPUTER', 'Nowhere')
    const unpaired = await runtime({ role: 'hub', models: new FakeModels('Studio') })
    expect(await manage(unpaired, 'POST', 'zipformer-en/use')).toEqual({ statusCode: 503, body: { error: 'Nowhere is not paired' } })
  })
})

/** A worker child that loads at once, so the files below need not be a real model. */
class FakeParakeetChild extends EventEmitter implements ParakeetChildProcess {
  readonly pid = 4_242

  constructor() {
    super()
    this.#post({ type: 'ready' })
  }

  send(message: ParakeetParentMessage, callback?: (error: Error | null) => void): boolean {
    callback?.(null)
    this.#post({ type: 'result', id: message.id, result: { text: 'hello', tokens: [], timestamps: [], durations: [] } })
    return true
  }

  kill(signal: NodeJS.Signals = 'SIGTERM'): boolean {
    setImmediate(() => this.emit('exit', null, signal))
    return true
  }

  #post(message: ParakeetChildMessage): void {
    setImmediate(() => this.emit('message', message))
  }
}

const fakeParakeetWorker = (config: ParakeetConfig) => new ParakeetWorker(config, {}, { fork: () => new FakeParakeetChild() })

/** Parakeet installed where setup puts it. */
async function parakeetComputer(root: string): Promise<void> {
  const model = installedParakeetModelDirectory(root)
  await mkdir(model, { recursive: true })
  await Promise.all(PARAKEET_MODEL_FILES.map((file) => writeFile(path.join(model, file), 'model')))
  vi.stubEnv('AGENTIC_REMOTE_TRANSCRIPTION_ENGINE', 'auto')
  vi.stubEnv('AGENTIC_REMOTE_PARAKEET_THREADS', '2')
}

describe('speech models on this computer', () => {
  it('reports the Parakeet model setup installed as in use, and nothing to measure', async () => {
    const root = await testRoot('transcription-models-local')
    await parakeetComputer(root)
    // A real worker would refuse these stand-in files, at a moment the request below could race.
    const hub = await runtime({ role: 'hub', root, parakeetWorkerFactory: fakeParakeetWorker })
    const listed = (await models(hub)).body as TranscriptionModels
    expect(listed.computerName).toBe(hub.name)
    expect(listed.engine).toEqual({ name: 'parakeet', threads: 2, model: 'parakeet-ultra' })
    expect(listed.models.map((model) => [model.id, model.state, model.measurable])).toEqual([
      ['parakeet-ultra', 'in-use', false],
      ['nemotron-streaming', 'not-installed', false],
      ['zipformer-en', 'not-installed', false],
    ])
  })

  it('downloads a model, switches to it across a restart, switches back, and deletes it', async () => {
    const root = await testRoot('transcription-models-manage')
    await parakeetComputer(root)
    // A stand-in Zipformer: the pinned layout, served over plain HTTP from this test.
    const asset = SPEECH_MODEL_ASSETS['zipformer-en']
    const source = path.join(root, 'archive-source', asset.directory)
    await mkdir(source, { recursive: true })
    let expandedBytes = 0
    for (const file of asset.files) {
      await writeFile(path.join(source, file), `model ${file}`)
      expandedBytes += Buffer.byteLength(`model ${file}`)
    }
    const archive = path.join(root, 'zipformer.tar.bz2')
    await promisify(execFile)('tar', ['-cjf', archive, '-C', path.dirname(source), asset.directory])
    const bytes = await readFile(archive)
    const served = http.createServer((_request, response) => {
      response.writeHead(200, { 'content-length': String(bytes.length) })
      response.end(bytes)
    })
    await new Promise<void>((resolve) => served.listen(0, '127.0.0.1', resolve))
    apps.push({ close: () => new Promise((resolve) => served.close(resolve)) })
    const assets = {
      ...SPEECH_MODEL_ASSETS,
      'zipformer-en': {
        ...asset,
        url: `http://127.0.0.1:${(served.address() as AddressInfo).port}/zipformer.tar.bz2`,
        bytes: bytes.length,
        sha256: createHash('sha256').update(bytes).digest('hex'),
        expandedBytes,
        entryCount: asset.files.length + 1,
      },
    }
    const loaded: ParakeetConfig[] = []
    const factory = (config: ParakeetConfig) => {
      loaded.push(config)
      return fakeParakeetWorker(config)
    }
    const options = { role: 'hub' as const, root, parakeetWorkerFactory: factory, speechModelDownloads: { assets, allowHttp: true, freeBytes: async () => 10 ** 12 } }
    const hub = await runtime(options)
    const manage = (method: string, url: string) => requestJson(hub.baseUrl, method, `/api/transcription/models/${url}`)
    const listed = async () => (await models(hub)).body as TranscriptionModels
    const zipformer = (list: TranscriptionModels) => list.models.find((model) => model.id === 'zipformer-en')!

    expect((await manage('POST', 'zipformer-en/download')).statusCode).toBe(202)
    await vi.waitFor(async () => expect(zipformer(await listed())).toMatchObject({ state: 'installed', installedBy: 'settings', removable: true }), { timeout: 15_000, interval: 50 })

    expect((await manage('POST', 'zipformer-en/use')).statusCode).toBe(202)
    await vi.waitFor(async () => {
      const list = await listed()
      expect([list.engine?.model, list.switching]).toEqual(['zipformer-en', undefined])
    }, { timeout: 15_000, interval: 50 })
    expect(loaded.at(-1)).toEqual({ modelDirectory: path.join(root, 'models/speech', asset.directory), threads: 2, recognizer: 'zipformer' })
    expect(readSpeechModelChoice(root)?.modelId).toBe('zipformer-en')
    expect(await manage('DELETE', 'zipformer-en')).toMatchObject({ statusCode: 409 })

    // The choice survives a restart, without the environment changing.
    await hub.close()
    const restarted = await runtime(options)
    const after = (await requestJson(restarted.baseUrl, 'GET', '/api/transcription/models')).body as TranscriptionModels
    expect(after.engine?.model).toBe('zipformer-en')
    expect(loaded.at(-1)?.recognizer).toBe('zipformer')

    const manageAfter = (method: string, url: string) => requestJson(restarted.baseUrl, method, `/api/transcription/models/${url}`)
    expect((await manageAfter('POST', 'parakeet-ultra/use')).statusCode).toBe(202)
    await vi.waitFor(async () => {
      expect(((await requestJson(restarted.baseUrl, 'GET', '/api/transcription/models')).body as TranscriptionModels).engine?.model).toBe('parakeet-ultra')
    }, { timeout: 15_000, interval: 50 })
    expect((await manageAfter('DELETE', 'zipformer-en')).statusCode).toBe(200)
    expect(zipformer((await requestJson(restarted.baseUrl, 'GET', '/api/transcription/models')).body as TranscriptionModels).state).toBe('not-installed')
    expect(await readdir(path.join(root, 'models/speech'))).toEqual([])
  })
})
