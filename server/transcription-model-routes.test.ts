import { randomUUID } from 'node:crypto'
import { EventEmitter } from 'node:events'
import { chmod, mkdir, rm, writeFile } from 'node:fs/promises'
import http from 'node:http'
import type { AddressInfo } from 'node:net'
import path from 'node:path'
import Fastify from 'fastify'
import fastifyWebsocket from '@fastify/websocket'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import WebSocket from 'ws'
import { audioOwnerBinding } from '../shared/audio-owners.js'
import type { ComputerSummary } from '../shared/contracts.js'
import { nodeEventIdentity } from '../shared/event-socket.js'
import type { SettingsProfileSnapshot } from '../shared/settings-profile.js'
import type { MeasurementProgress, SpeechModelId, TranscriptionModels } from '../shared/transcription-models.js'
import { buildApp } from './app.js'
import { ComputerRegistry } from './computer-registry.js'
import type { LiveDictationEngine, LiveDictationEngineState } from './live-dictation-host.js'
import type { LiveDecodeOptions, LiveDecodeResult } from './live-dictation-session.js'
import type { ParakeetChildMessage, ParakeetParentMessage } from './parakeet-worker-protocol.js'
import { ParakeetWorker, type ParakeetChildProcess } from './parakeet-worker.js'
import { RemoteNodeClient } from './remote-node-client.js'
import type { SessionService } from './session-service.js'
import type { TranscriptionModelsSource } from './speech-model-catalog.js'
import { MeasurementRefusal } from './speech-model-measurement.js'
import {
  installedParakeetModelDirectory,
  PARAKEET_MODEL_FILES,
  type ParakeetConfig,
} from './transcription-engine-config.js'

const trusted = { host: 'hub.test', origin: 'https://hub.test' }
const roots: string[] = []
const apps: Array<{ close(): Promise<unknown> }> = []
const sockets = new Set<WebSocket>()

class TestSessionService extends EventEmitter {
  readonly start = vi.fn(async () => undefined)
  readonly stop = vi.fn(async () => undefined)
  providers() { return [] }
  listSessions() { return [] }
  listHistory() { return [] }
}

/** A computer's models as it would report them, recording what it was asked to measure. */
class FakeModels implements TranscriptionModelsSource {
  readonly measured: SpeechModelId[] = []
  refusal?: MeasurementRefusal

  constructor(readonly computerName: string) {}

  async snapshot(): Promise<TranscriptionModels> {
    return {
      computerName: this.computerName,
      engine: { name: 'parakeet', threads: 4 },
      models: [{
        id: 'parakeet-ultra', name: 'Parakeet Ultra', description: 'Dictation', version: 'v1', use: 'transcription',
        languages: '25 European languages', licence: 'CC-BY-4.0', state: 'in-use', measurable: true,
      }],
    }
  }

  async measure(id: SpeechModelId): Promise<MeasurementProgress> {
    if (this.refusal) throw this.refusal
    this.measured.push(id)
    return { modelId: id, phase: 'waiting', completed: 0, total: 9, startedAt: '2026-12-05T18:00:00.000Z' }
  }
}

/** Live dictation that hears "hello" until it is cancelled. */
class FakeEngine implements LiveDictationEngine {
  state: LiveDictationEngineState = 'ready'
  async tryDecode(_samples: Float32Array, _options: LiveDecodeOptions): Promise<LiveDecodeResult | null> {
    return { text: 'hello', tokens: [' hello'], timestamps: [0.1], durations: [0.2] }
  }
  async decode(_samples: Float32Array, _options: LiveDecodeOptions): Promise<LiveDecodeResult> {
    return { text: 'hello', tokens: [' hello'], timestamps: [0.1], durations: [0.2] }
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
  wsUrl: string
  root: string
  token: string
  name: string
  close(): Promise<unknown>
}

async function runtime(options: {
  role: 'hub' | 'node'
  models?: TranscriptionModelsSource
  root?: string
  liveDecoder?: LiveDictationEngine
  parakeetWorkerFactory?: (config: ParakeetConfig) => ParakeetWorker
}): Promise<Runtime> {
  const root = options.root ?? await testRoot(`transcription-models-${options.role}`)
  const built = await buildApp({
    dataDirectory: root,
    logger: false,
    role: options.role,
    service: new TestSessionService() as unknown as SessionService,
    managerAgent: false,
    ...(options.models ? { transcriptionModels: options.models } : {}),
    ...(options.liveDecoder ? { liveDecoder: options.liveDecoder } : {}),
    ...(options.parakeetWorkerFactory ? { parakeetWorkerFactory: options.parakeetWorkerFactory } : {}),
  })
  apps.push(built.app)
  await built.app.listen({ host: '127.0.0.1', port: 0 })
  const { port } = built.app.server.address() as AddressInfo
  return {
    baseUrl: `http://127.0.0.1:${port}`,
    wsUrl: `ws://127.0.0.1:${port}`,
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
const measure = (runtime: Runtime, body: unknown, headers = trusted) =>
  requestJson(runtime.baseUrl, 'POST', '/api/transcription/models/measure', headers, body)

async function pair(hub: Runtime, node: { baseUrl: string; token: string }, name = 'Speech node'): Promise<ComputerSummary> {
  const paired = await requestJson(hub.baseUrl, 'POST', '/api/computers', trusted, { baseUrl: node.baseUrl, token: node.token, name })
  expect(paired.statusCode).toBe(201)
  return (paired.body as { computer: ComputerSummary }).computer
}

async function selectTranscriptionOwner(hub: Runtime, computer: ComputerSummary): Promise<void> {
  const profile = await requestJson(hub.baseUrl, 'GET', '/api/settings')
  const { settings } = profile.body as { settings: SettingsProfileSnapshot }
  const updated = await requestJson(hub.baseUrl, 'PATCH', '/api/settings', trusted, {
    changes: {
      transcriptionOwner: {
        value: audioOwnerBinding(computer),
        baseRevision: settings.revision,
      },
    },
  })
  expect(updated.statusCode).toBe(200)
}

/** A paired computer released before speech model measurements, or one that answers nonsense. */
async function olderNode(answer?: unknown, started?: unknown): Promise<{ baseUrl: string; token: string }> {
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
  if (started !== undefined) app.post('/node-api/transcription/models/measure', async (_request, reply) => reply.code(202).send(started))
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
  await Promise.allSettled([...sockets].map((socket) => new Promise<void>((resolve) => {
    if (socket.readyState === WebSocket.CLOSED) return resolve()
    socket.once('close', () => resolve())
    socket.terminate()
  })))
  sockets.clear()
  await Promise.allSettled(apps.splice(0).map((app) => app.close()))
  await Promise.all(roots.splice(0).map((root) => rm(root, { recursive: true, force: true })))
  vi.unstubAllEnvs()
})

describe('speech model routes', () => {
  it('lists and measures the hub’s own models, under its Host and Origin policy', async () => {
    const local = new FakeModels('Studio')
    const hub = await runtime({ role: 'hub', models: local })

    const listed = await models(hub)
    const { owner } = listed.body as TranscriptionModels
    expect(listed).toEqual({ statusCode: 200, body: {
      ...await local.snapshot(),
      owner: { computerId: expect.any(String), lifecycleGeneration: expect.any(String) },
    } })
    expect(await measure(hub, { modelId: 'parakeet-ultra', owner })).toEqual({
      statusCode: 202,
      body: { measuring: { modelId: 'parakeet-ultra', phase: 'waiting', completed: 0, total: 9, startedAt: '2026-12-05T18:00:00.000Z' } },
    })
    expect(local.measured).toEqual(['parakeet-ultra'])

    for (const headers of [{ host: trusted.host, origin: 'https://evil.test' }, { host: 'evil.test', origin: trusted.origin }]) {
      expect((await models(hub, headers)).statusCode).toBe(403)
      expect((await measure(hub, { modelId: 'parakeet-ultra', owner }, headers)).statusCode).toBe(403)
    }
    expect(local.measured).toEqual(['parakeet-ultra'])
  })

  it('refuses a request that does not name one known model, and passes on a refusal', async () => {
    const local = new FakeModels('Studio')
    const hub = await runtime({ role: 'hub', models: local })
    const { owner } = (await models(hub)).body as TranscriptionModels
    for (const body of [{ owner }, { owner, modelId: 'gpt-voice' }, { owner, modelId: 'parakeet-ultra', url: 'https://models.test/x.bin' }]) {
      expect((await measure(hub, body)).statusCode).toBe(400)
    }
    local.refusal = new MeasurementRefusal('Studio is already measuring a model', 409)
    expect(await measure(hub, { modelId: 'parakeet-ultra', owner })).toEqual({
      statusCode: 409, body: { error: 'Studio is already measuring a model' },
    })
    expect(local.measured).toEqual([])
  })

  it('asks the paired computer that transcribes for this hub, which accepts only its hub', async () => {
    const remote = new FakeModels('Speech node')
    const node = await runtime({ role: 'node', models: remote })
    const local = new FakeModels('Studio')
    const hub = await runtime({ role: 'hub', models: local })
    const computer = await pair(hub, node)
    await selectTranscriptionOwner(hub, computer)
    const owner = { computerId: computer.id, lifecycleGeneration: computer.lifecycleGeneration }

    await vi.waitFor(async () => {
      expect(await models(hub)).toEqual({ statusCode: 200, body: { ...await remote.snapshot(), computerName: 'Speech node', owner } })
    })
    expect((await measure(hub, { modelId: 'parakeet-ultra', owner })).statusCode).toBe(202)
    expect(remote.measured).toEqual(['parakeet-ultra'])
    expect(local.measured).toEqual([])

    remote.refusal = new MeasurementRefusal('Parakeet Ultra is not installed on Speech node', 409)
    expect(await measure(hub, { modelId: 'parakeet-ultra', owner })).toEqual({
      statusCode: 409, body: { error: 'Parakeet Ultra is not installed on Speech node' },
    })

    const authorized = { authorization: `Bearer ${node.token}` }
    expect((await requestJson(node.baseUrl, 'GET', '/node-api/transcription/models', {})).statusCode).toBe(401)
    expect((await requestJson(node.baseUrl, 'POST', '/node-api/transcription/models/measure', {}, { modelId: 'parakeet-ultra' })).statusCode).toBe(401)
    expect((await requestJson(node.baseUrl, 'POST', '/node-api/transcription/models/measure',
      { ...authorized, origin: 'https://hub.test' }, { modelId: 'parakeet-ultra' })).statusCode).toBe(403)
    expect(remote.measured).toEqual(['parakeet-ultra'])
  })

  it('lists the catalogue and says why when the transcribing computer cannot answer', async () => {
    const older = await olderNode()
    const confused = await olderNode({ computerName: 7, models: 'none' })
    const hub = await runtime({ role: 'hub', models: new FakeModels('Studio') })
    const old = await pair(hub, older, 'Old box')
    await selectTranscriptionOwner(hub, old)

    await vi.waitFor(async () => {
      const listed = (await models(hub)).body as TranscriptionModels
      expect(listed.unavailable).toBe('Update Old box to see its speech-to-text models')
    })
    const listed = (await models(hub)).body as TranscriptionModels
    expect(listed.computerName).toBe('Old box')
    expect(listed.models.map((model) => model.state)).toEqual(['unknown', 'unknown', 'unknown'])
    const owner = { computerId: old.id, lifecycleGeneration: old.lifecycleGeneration }
    expect(await measure(hub, { modelId: 'parakeet-ultra', owner })).toEqual({
      statusCode: 409, body: { error: 'Update Old box to measure its speech-to-text models' },
    })

    const second = await runtime({ role: 'hub', models: new FakeModels('Studio') })
    await selectTranscriptionOwner(second, await pair(second, confused, 'Confused box'))
    await vi.waitFor(async () => {
      expect(((await models(second)).body as TranscriptionModels).unavailable)
        .toBe('Confused box sent a list of speech-to-text models this hub cannot read')
    })

    const quiet = await olderNode(await new FakeModels('Quiet box').snapshot(), {})
    const fourth = await runtime({ role: 'hub', models: new FakeModels('Studio') })
    await selectTranscriptionOwner(fourth, await pair(fourth, quiet, 'Quiet box'))
    await vi.waitFor(async () => {
      expect(((await models(fourth)).body as TranscriptionModels).unavailable).toBeUndefined()
    })
    const quietOwner = ((await models(fourth)).body as TranscriptionModels).owner
    expect(await measure(fourth, { modelId: 'parakeet-ultra', owner: quietOwner })).toEqual({
      statusCode: 502, body: { error: 'Quiet box did not confirm the measurement' },
    })

    vi.stubEnv('AGENTIC_REMOTE_TRANSCRIPTION_COMPUTER', 'Nowhere')
    const third = await runtime({ role: 'hub', models: new FakeModels('Studio') })
    const reason = '"Nowhere" did not identify one paired computer. Choose it again.'
    expect(((await models(third)).body as TranscriptionModels).unavailable).toBe(reason)
    expect(await measure(third, { modelId: 'parakeet-ultra', owner })).toEqual({ statusCode: 409, body: { error: reason } })
  })

  it('does not measure on a same-name replacement until its new pairing is selected', async () => {
    const retired = await runtime({ role: 'node' })
    const replacementModels = new FakeModels('Replacement')
    const replacement = await runtime({ role: 'node', models: replacementModels })
    const hub = await runtime({ role: 'hub' })
    const original = await pair(hub, retired)
    await selectTranscriptionOwner(hub, original)
    const stale = { computerId: original.id, lifecycleGeneration: original.lifecycleGeneration }
    const replaced = await requestJson(hub.baseUrl, 'POST', `/api/computers/${original.id}/replace`, trusted, {
      baseUrl: replacement.baseUrl,
      token: replacement.token,
      name: original.name,
      expectedLifecycleGeneration: original.lifecycleGeneration,
      confirm: true,
    })
    expect(replaced.statusCode).toBe(200)
    const current = (replaced.body as { computer: ComputerSummary }).computer
    expect(current).toMatchObject({ name: original.name, requiresExplicitAudioSelection: true })
    expect(current.id).not.toBe(original.id)
    expect((await measure(hub, { modelId: 'parakeet-ultra', owner: stale })).statusCode).toBe(409)
    expect(replacementModels.measured).toEqual([])

    await selectTranscriptionOwner(hub, current)
    await vi.waitFor(async () => {
      expect(((await models(hub)).body as TranscriptionModels).unavailable).toBeUndefined()
    })
    expect((await measure(hub, { modelId: 'parakeet-ultra', owner: stale })).statusCode).toBe(409)
    expect(replacementModels.measured).toEqual([])
    const { owner } = (await models(hub)).body as TranscriptionModels
    expect(owner).toEqual({ computerId: current.id, lifecycleGeneration: current.lifecycleGeneration })
    expect((await measure(hub, { modelId: 'parakeet-ultra', owner })).statusCode).toBe(202)
    expect(replacementModels.measured).toEqual(['parakeet-ultra'])
  })

  it('refuses unpinned and stale cards when the selected pairing has changed', async () => {
    const first = new FakeModels('Speech node')
    const local = new FakeModels('Hub')
    const node = await runtime({ role: 'node', models: first })
    const hub = await runtime({ role: 'hub', models: local })
    const original = await pair(hub, node)
    const localCard = await models(hub)
    await selectTranscriptionOwner(hub, original)
    const modelId = 'parakeet-ultra'

    expect((await measure(hub, { modelId })).statusCode).toBe(400)
    const { owner } = localCard.body as { owner: unknown }
    expect(owner).toMatchObject({ computerId: expect.any(String), lifecycleGeneration: expect.any(String) })
    expect((await measure(hub, { modelId, owner })).statusCode).toBe(409)
    expect(first.measured).toEqual([])
    expect(local.measured).toEqual([])
  })

  it('refuses to dispatch a measurement if the selected owner changes during HTTP identity verification', async () => {
    const root = await testRoot('transcription-models-verify')
    const registry = new ComputerRegistry(root)
    await registry.initialize()
    const owner = { computerId: 'original-route', lifecycleGeneration: 'original-generation' }
    await registry.upsert({
      id: owner.computerId, lifecycleGeneration: owner.lifecycleGeneration,
      nodeId: 'original-node', name: 'Speech node', baseUrl: 'http://fixture.invalid', token: 'synthetic-only',
    })
    const connection = vi.spyOn(RemoteNodeClient.prototype, 'connect').mockImplementation(() => undefined)
    const online = vi.spyOn(RemoteNodeClient.prototype, 'online', 'get').mockReturnValue(true)
    let provideInfo!: (response: Response) => void
    const info = new Promise<Response>((resolve) => { provideInfo = resolve })
    let checkingIdentity!: () => void
    const checking = new Promise<void>((resolve) => { checkingIdentity = resolve })
    let reads = 0
    const outbound = vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      const pathname = new URL(String(url)).pathname
      if (pathname === '/node-api/info') {
        if (++reads === 1) return Response.json({}, { status: 503 }) // Startup read.
        checkingIdentity()
        return info
      }
      if (pathname === '/node-api/transcription/models/measure') {
        return Response.json({ measuring: await new FakeModels('Speech node').measure('parakeet-ultra') })
      }
      return Response.json({ sessions: [] })
    })
    try {
      const hub = await runtime({ role: 'hub', root })
      const available = await requestJson(hub.baseUrl, 'GET', '/api/computers')
      const { computers } = available.body as { computers: ComputerSummary[] }
      await selectTranscriptionOwner(hub, computers.find((computer) => computer.id === owner.computerId)!)
      const pending = measure(hub, { modelId: 'parakeet-ultra', owner })
      expect(await Promise.race([checking.then(() => 'verifying'), pending.then((result) => result.statusCode)]))
        .toBe('verifying')

      await selectTranscriptionOwner(hub, computers.find((computer) => computer.isLocal)!)
      provideInfo(Response.json({ id: 'original-node', name: 'Speech node', version: 'test' }))
      expect((await pending).statusCode).toBe(409)
      expect(outbound.mock.calls.map(([url]) => new URL(String(url)).pathname))
        .not.toContain('/node-api/transcription/models/measure')
    } finally {
      provideInfo(Response.json({}, { status: 503 }))
      outbound.mockRestore()
      online.mockRestore()
      connection.mockRestore()
    }
  })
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

/** A Parakeet worker child that loads and hears the same words in every window. */
class FakeParakeetChild extends EventEmitter implements ParakeetChildProcess {
  readonly pid = 4_242

  constructor() {
    super()
    this.#post({ type: 'ready' })
  }

  send(message: ParakeetParentMessage, callback?: (error: Error | null) => void): boolean {
    callback?.(null)
    this.#post({
      type: 'result',
      id: message.id,
      result: { text: 'Then Lakkha Singh took the lead', tokens: [], timestamps: [], durations: [] },
    })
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

/** Parakeet installed where setup puts it, through stand-ins for ffprobe and ffmpeg. */
async function parakeetComputer(root: string): Promise<void> {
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
  const model = installedParakeetModelDirectory(root)
  await mkdir(model, { recursive: true })
  await Promise.all(PARAKEET_MODEL_FILES.map((file) => writeFile(path.join(model, file), 'model')))
  vi.stubEnv('AGENTIC_REMOTE_TRANSCRIPTION_ENGINE', 'auto')
  vi.stubEnv('AGENTIC_REMOTE_PARAKEET_THREADS', '2')
  vi.stubEnv('AGENTIC_REMOTE_FFPROBE_BIN', path.join(bin, 'ffprobe'))
  vi.stubEnv('AGENTIC_REMOTE_FFMPEG_BIN', path.join(bin, 'ffmpeg'))
}

async function openDictation(hub: Runtime): Promise<WebSocket> {
  const ticket = (await requestJson(hub.baseUrl, 'POST', '/api/dictation/tickets')).body as { ticket: string }
  const socket = new WebSocket(`${hub.wsUrl}/api/dictation?ticket=${encodeURIComponent(ticket.ticket)}`, {
    headers: { host: trusted.host }, origin: trusted.origin,
  })
  sockets.add(socket)
  await new Promise((resolve, reject) => { socket.once('open', resolve); socket.once('error', reject) })
  return socket
}

describe('speech model measurement on this computer', () => {
  it('waits for live dictation to end, measures the installed engine, and keeps the result after a restart', async () => {
    const root = await testRoot('transcription-models-measure')
    await parakeetComputer(root)
    const hub = await runtime({ role: 'hub', root, liveDecoder: new FakeEngine(), parakeetWorkerFactory: fakeParakeetWorker })
    const before = (await models(hub)).body as TranscriptionModels
    expect(before.engine).toEqual({ name: 'parakeet', threads: 2 })
    expect(before.models.find((model) => model.id === 'parakeet-ultra')).toMatchObject({ state: 'in-use', measurable: true })

    const dictation = await openDictation(hub)
    dictation.send(JSON.stringify({ protocol: 1, type: 'start', streamId: 'stream-1' }))
    await new Promise((resolve) => setTimeout(resolve, 100))
    expect((await measure(hub, { modelId: 'parakeet-ultra', owner: before.owner })).statusCode).toBe(202)
    await new Promise((resolve) => setTimeout(resolve, 600))
    expect(((await models(hub)).body as TranscriptionModels).measuring).toMatchObject({
      modelId: 'parakeet-ultra', phase: 'waiting', completed: 0,
    })

    dictation.send(JSON.stringify({ protocol: 1, type: 'cancel' }))
    await vi.waitFor(async () => {
      const after = (await models(hub)).body as TranscriptionModels
      expect(after.measuring).toBeUndefined()
      expect(after.lastFailure).toBeUndefined()
      expect(after.models.find((model) => model.id === 'parakeet-ultra')?.measurement).toMatchObject({
        modelId: 'parakeet-ultra', engine: 'parakeet', threads: 2, computerName: hub.name,
      })
    }, { timeout: 15_000, interval: 100 })
    const measured = ((await models(hub)).body as TranscriptionModels).models.find((model) => model.id === 'parakeet-ultra')?.measurement

    await hub.close()
    const restarted = await runtime({ role: 'hub', root, parakeetWorkerFactory: fakeParakeetWorker })
    expect(((await models(restarted)).body as TranscriptionModels).models.find((model) => model.id === 'parakeet-ultra')?.measurement)
      .toEqual(measured)
  })
})
