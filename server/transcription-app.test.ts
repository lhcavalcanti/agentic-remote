import { EventEmitter } from 'node:events'
import { chmod, mkdir, mkdtemp, rm, utimes, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { TRANSCRIPTION_OWNER_HEADER, type AudioOwnerPin } from '../shared/audio-owners.js'
import type { TranscriptionModels } from '../shared/transcription-models.js'
import { buildApp } from './app.js'
import { ComputerRegistry } from './computer-registry.js'
import type { ParakeetChildMessage, ParakeetParentMessage } from './parakeet-worker-protocol.js'
import { ParakeetWorker, type ParakeetChildProcess } from './parakeet-worker.js'
import {
  installedParakeetModelDirectory,
  PARAKEET_MODEL_FILES,
  parakeetSetupFailureRecord,
  type ParakeetConfig,
} from './transcription-engine-config.js'

const directories: string[] = []

afterEach(async () => {
  vi.unstubAllEnvs()
  await Promise.all(directories.splice(0).map((directory) =>
    rm(directory, { recursive: true, force: true })))
})

async function fixtureDirectory(): Promise<string> {
  const parent = path.join(process.cwd(), '.agentic-remote')
  await mkdir(parent, { recursive: true })
  const directory = await mkdtemp(path.join(parent, 'transcription-app-test-'))
  directories.push(directory)
  return directory
}

/** One second of 16 kHz mono PCM16 silence. */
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

/** Stand-ins for ffprobe and ffmpeg that answer like the real tools. */
async function fakeMediaTools(root: string): Promise<void> {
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
  vi.stubEnv('AGENTIC_REMOTE_FFPROBE_BIN', path.join(bin, 'ffprobe'))
  vi.stubEnv('AGENTIC_REMOTE_FFMPEG_BIN', path.join(bin, 'ffmpeg'))
}

/** Places a model where `voice-install parakeet-ultra` activates it. */
async function installModel(dataDirectory: string): Promise<void> {
  const directory = installedParakeetModelDirectory(dataDirectory)
  await mkdir(directory, { recursive: true })
  await Promise.all(PARAKEET_MODEL_FILES.map((file) => writeFile(path.join(directory, file), 'model')))
}

/** A worker child that loads, or fails to, and answers every decode. */
class FakeParakeetChild extends EventEmitter implements ParakeetChildProcess {
  readonly pid = 4_242

  constructor(loads: boolean) {
    super()
    this.#post(loads ? { type: 'ready' } : { type: 'failed', message: 'model file is missing: tokens.txt' })
  }

  send(message: ParakeetParentMessage, callback?: (error: Error | null) => void): boolean {
    callback?.(null)
    this.#post({
      type: 'result',
      id: message.id,
      result: { text: 'Parakeet transcript', tokens: [], timestamps: [], durations: [] },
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

/** Builds real Parakeet workers whose children are stand-ins, counting the ones started. */
function parakeetWorkers(loads = true) {
  const children: FakeParakeetChild[] = []
  return {
    children,
    create: (config: ParakeetConfig) => new ParakeetWorker(config, {}, {
      fork: () => {
        const child = new FakeParakeetChild(loads)
        children.push(child)
        return child
      },
    }),
  }
}

function logLines(): { lines: string[]; logger: { level: string; stream: { write: (line: string) => void } } } {
  const lines: string[] = []
  return { lines, logger: { level: 'info', stream: { write: (line: string) => lines.push(line) } } }
}

function nodeRecording(token: string) {
  return {
    method: 'POST' as const,
    url: '/node-api/transcriptions',
    headers: {
      authorization: `Bearer ${token}`,
      'content-type': 'application/octet-stream',
      'x-agentic-audio-filename': Buffer.from('note.webm').toString('base64url'),
      'x-agentic-audio-type': 'audio/webm',
    },
    payload: Buffer.from('recorded audio'),
  }
}

function recording(owner: AudioOwnerPin): { headers: Record<string, string>; payload: Buffer } {
  const boundary = 'transcription-app-boundary'
  return {
    headers: {
      host: 'hub.example.test',
      origin: 'https://hub.example.test',
      'content-type': `multipart/form-data; boundary=${boundary}`,
      [TRANSCRIPTION_OWNER_HEADER]: encodeURIComponent(JSON.stringify(owner)),
    },
    payload: Buffer.from([
      `--${boundary}`,
      'Content-Disposition: form-data; name="audio"; filename="note.webm"',
      'Content-Type: audio/webm',
      '',
      'recorded audio',
      `--${boundary}--`,
      '',
    ].join('\r\n')),
  }
}

describe('transcription engine wiring', () => {
  it('saves the legacy Conversation pairing even when Conversation is off', async () => {
    const root = await fixtureDirectory()
    const registry = new ComputerRegistry(root)
    await registry.initialize()
    await registry.upsert({
      id: 'legacy-conversation', name: 'Speech node', lifecycleGeneration: 'conversation-generation',
      baseUrl: 'http://127.0.0.1:0', token: 'synthetic-only',
    })
    vi.stubEnv('AGENTIC_REMOTE_ORACLE_VOICE', 'off')
    vi.stubEnv('AGENTIC_REMOTE_VOICE_COMPUTER', ' Speech node ')
    vi.stubEnv('AGENTIC_REMOTE_TRANSCRIPTION_COMPUTER', '')
    const runtime = await buildApp({ dataDirectory: root, logger: false, role: 'hub', managerAgent: false })
    try {
      expect(runtime.voiceConfig.enabled).toBe(false)
      expect(runtime.settingsProfileStore?.snapshot().values).toMatchObject({
        conversationOwner: {
          computerId: 'legacy-conversation', lifecycleGeneration: 'conversation-generation', computerName: 'Speech node',
        },
        transcriptionOwner: { computerId: runtime.identity.info.id },
      })
    } finally {
      await runtime.app.close()
    }
  })

  it('refuses to start with an unknown transcription engine', async () => {
    vi.stubEnv('AGENTIC_REMOTE_TRANSCRIPTION_ENGINE', 'gpu')
    const dataDirectory = await fixtureDirectory()

    await expect(buildApp({ dataDirectory, logger: false, managerAgent: false }))
      .rejects.toThrow('AGENTIC_REMOTE_TRANSCRIPTION_ENGINE must be auto or parakeet')
  })

  it.each([undefined, 'gpu'])(
    'loads no engine on a hub that sends recordings to another computer, with the engine %j',
    async (engine) => {
      if (engine) vi.stubEnv('AGENTIC_REMOTE_TRANSCRIPTION_ENGINE', engine)
      vi.stubEnv('AGENTIC_REMOTE_TRANSCRIPTION_COMPUTER', 'workstation')
      const dataDirectory = await fixtureDirectory()
      await installModel(dataDirectory)
      const parakeet = parakeetWorkers()
      const runtime = await buildApp({
        dataDirectory,
        logger: false,
        managerAgent: false,
        parakeetWorkerFactory: parakeet.create,
      })
      try {
        await runtime.app.ready()
        expect(runtime.transcriptionEngine).toEqual({ config: { engine: 'delegated' } })
        expect(parakeet.children).toHaveLength(0)
      } finally {
        await runtime.app.close()
      }
    },
  )

  it('reads the engine on a hub assigned to transcribe for itself', async () => {
    vi.stubEnv('AGENTIC_REMOTE_NODE_NAME', 'hub-host')
    vi.stubEnv('AGENTIC_REMOTE_TRANSCRIPTION_COMPUTER', ' HUB-HOST ')
    vi.stubEnv('AGENTIC_REMOTE_TRANSCRIPTION_ENGINE', 'gpu')
    const dataDirectory = await fixtureDirectory()

    await expect(buildApp({ dataDirectory, logger: false, managerAgent: false }))
      .rejects.toThrow('AGENTIC_REMOTE_TRANSCRIPTION_ENGINE must be auto or parakeet')
  })

  it('does not start a Parakeet worker when no model is installed, and says why', async () => {
    const dataDirectory = await fixtureDirectory()
    const { lines, logger } = logLines()
    const runtime = await buildApp({ dataDirectory, logger, managerAgent: false })
    try {
      const modelDirectory = installedParakeetModelDirectory(dataDirectory)
      expect(runtime.transcriptionEngine.config).toEqual({
        engine: 'unavailable', automatic: { modelDirectory, missingFile: 'encoder.int8.onnx' },
      })
      // A worker without a model stands ready for one chosen in Settings, and says why it has none.
      expect(runtime.transcriptionEngine.worker?.model).toBeUndefined()
      expect(runtime.transcriptionEngine.worker?.unavailableReason).toBe('missing Parakeet model file: encoder.int8.onnx')
      expect(lines.map((line) => JSON.parse(line))).toContainEqual(expect.objectContaining({
        engine: 'parakeet',
        modelDirectory,
        missingFile: 'encoder.int8.onnx',
        msg: 'Parakeet transcription is unavailable (agentic-remote doctor says why)',
      }))
    } finally {
      await runtime.app.close()
    }
  })

  it('does not start a Parakeet worker if setup could not verify the model, and says why', async () => {
    const dataDirectory = await fixtureDirectory()
    await installModel(dataDirectory)
    const record = parakeetSetupFailureRecord(dataDirectory)
    await mkdir(path.dirname(record), { recursive: true })
    await writeFile(record, 'voice profile integrity check failed: parakeet-ultra 1\n')
    await utimes(path.dirname(installedParakeetModelDirectory(dataDirectory)), new Date(1_000_000), new Date(1_000_000))
    const parakeet = parakeetWorkers()
    const { lines, logger } = logLines()
    const runtime = await buildApp({
      dataDirectory,
      logger,
      managerAgent: false,
      parakeetWorkerFactory: parakeet.create,
    })
    try {
      await runtime.app.ready()
      expect(runtime.transcriptionEngine.worker?.model).toBeUndefined()
      expect(lines.map((line) => JSON.parse(line))).toContainEqual(expect.objectContaining({
        engine: 'parakeet',
        setupFailed: true,
        msg: 'Parakeet transcription is unavailable (agentic-remote doctor says why)',
      }))
      expect(parakeet.children).toHaveLength(0)
    } finally {
      await runtime.app.close()
    }
  })

  it('warms Parakeet at startup on a hub that transcribes for itself, and says why', async () => {
    const dataDirectory = await fixtureDirectory()
    await installModel(dataDirectory)
    const parakeet = parakeetWorkers()
    const { lines, logger } = logLines()
    const runtime = await buildApp({
      dataDirectory,
      logger,
      managerAgent: false,
      parakeetWorkerFactory: parakeet.create,
    })
    try {
      const modelDirectory = installedParakeetModelDirectory(dataDirectory)
      expect(runtime.transcriptionEngine.config).toMatchObject({ engine: 'parakeet', automatic: { modelDirectory } })
      expect(lines.map((line) => JSON.parse(line))).toContainEqual(expect.objectContaining({
        engine: 'parakeet',
        modelDirectory,
        msg: 'Transcription engine auto chose Parakeet: its model is installed',
      }))
      await runtime.app.ready()
      expect(parakeet.children).toHaveLength(1)
      expect(runtime.transcriptionEngine.worker?.state).toBe('starting')
    } finally {
      await runtime.app.close()
    }
  })

  it('uses Parakeet and warns instead of honoring a retired Whisper setting', async () => {
    vi.stubEnv('AGENTIC_REMOTE_TRANSCRIPTION_ENGINE', 'whisper')
    const dataDirectory = await fixtureDirectory()
    await installModel(dataDirectory)
    const parakeet = parakeetWorkers()
    const { lines, logger } = logLines()
    const runtime = await buildApp({
      dataDirectory,
      logger,
      managerAgent: false,
      parakeetWorkerFactory: parakeet.create,
    })
    try {
      await runtime.app.ready()
      expect(parakeet.children).toHaveLength(1)
      expect(lines.map((line) => JSON.parse(line))).toContainEqual(expect.objectContaining({
        level: 40,
        msg: expect.stringMatching(/whisper.*no longer supported/i),
      }))
    } finally {
      await runtime.app.close()
    }
  })

  it('starts with every Whisper setting an upgrade left behind and no Parakeet model, and says voice is unavailable', async () => {
    const root = await fixtureDirectory()
    await fakeMediaTools(root)
    await mkdir(path.join(root, 'data'))
    vi.stubEnv('AGENTIC_REMOTE_ALLOWED_ORIGINS', 'https://hub.example.test')
    vi.stubEnv('AGENTIC_REMOTE_TRANSCRIPTION_ENGINE', 'whisper')
    vi.stubEnv('AGENTIC_REMOTE_WHISPER_BIN', path.join(root, 'gone', 'whisper-cli'))
    vi.stubEnv('AGENTIC_REMOTE_WHISPER_MODEL', path.join(root, 'gone', 'ggml-small.bin'))
    vi.stubEnv('AGENTIC_REMOTE_WHISPER_THREADS', 'many')
    const { lines, logger } = logLines()
    const runtime = await buildApp({ dataDirectory: path.join(root, 'data'), logger, managerAgent: false })
    try {
      expect((await runtime.app.inject({ method: 'GET', url: '/health' })).statusCode).toBe(200)
      const listed = await runtime.app.inject({
        method: 'GET',
        url: '/api/transcription/models',
        headers: { host: 'hub.example.test', origin: 'https://hub.example.test' },
      })
      expect(listed.statusCode, listed.body).toBe(200)
      const models = listed.json() as TranscriptionModels
      expect(models.engine).toEqual({ name: 'parakeet', available: false })
      expect(models.models.map((model) => model.id)).toEqual(['parakeet-ultra', 'nemotron-streaming', 'zipformer-en'])
      expect(models.models[0]).toMatchObject({ state: 'not-installed', measurable: false })

      const recorded = await runtime.app.inject({
        method: 'POST',
        url: '/api/transcriptions/pinned',
        ...recording({ computerId: runtime.identity.info.id, lifecycleGeneration: runtime.identity.lifecycleGeneration }),
      })
      expect(recorded.statusCode, recorded.body).toBe(503)
      expect(recorded.body).toContain('voice-install parakeet-ultra')
      expect(lines.map((line) => JSON.parse(line))).toContainEqual(expect.objectContaining({
        level: 40,
        msg: expect.stringMatching(/whisper.*no longer supported/i),
      }))
    } finally {
      await runtime.app.close()
    }
  })

  it('starts Parakeet on a node at its first recording and keeps it warm', async () => {
    const root = await fixtureDirectory()
    await fakeMediaTools(root)
    const dataDirectory = path.join(root, 'data')
    await installModel(dataDirectory)
    const parakeet = parakeetWorkers()
    const { lines, logger } = logLines()
    const runtime = await buildApp({
      role: 'node',
      dataDirectory,
      logger,
      managerAgent: false,
      parakeetWorkerFactory: parakeet.create,
    })
    try {
      await runtime.app.ready()
      expect(runtime.transcriptionEngine.worker?.state).toBe('stopped')
      expect(lines.map((line) => JSON.parse(line).msg))
        .toContain('Transcription engine loads on its first recording or live dictation')
      const capabilities = await runtime.app.inject({
        method: 'GET',
        url: '/node-api/dictation/capabilities',
        headers: { authorization: `Bearer ${runtime.identity.token}` },
      })
      expect(capabilities.json()).toMatchObject({ live: true })
      expect(parakeet.children).toHaveLength(0)

      const first = await runtime.app.inject(nodeRecording(runtime.identity.token))
      const second = await runtime.app.inject(nodeRecording(runtime.identity.token))

      expect(first.statusCode, first.body).toBe(200)
      expect(first.json()).toEqual({ transcript: 'Parakeet transcript', durationSeconds: 1, engine: 'parakeet' })
      expect(second.json()).toMatchObject({ engine: 'parakeet' })
      expect(parakeet.children).toHaveLength(1)
      expect(runtime.transcriptionEngine.worker?.state).toBe('ready')
    } finally {
      await runtime.app.close()
    }
  })

  it('reports live dictation unavailable on a node only once its worker has failed', async () => {
    const root = await fixtureDirectory()
    await fakeMediaTools(root)
    const dataDirectory = path.join(root, 'data')
    await installModel(dataDirectory)
    const parakeet = parakeetWorkers(false)
    const runtime = await buildApp({
      role: 'node',
      dataDirectory,
      logger: false,
      managerAgent: false,
      parakeetWorkerFactory: parakeet.create,
    })
    const capabilities = async () => (await runtime.app.inject({
      method: 'GET',
      url: '/node-api/dictation/capabilities',
      headers: { authorization: `Bearer ${runtime.identity.token}` },
    })).json()
    try {
      await runtime.app.ready()
      expect(runtime.transcriptionEngine.worker?.state).toBe('stopped')
      expect(await capabilities()).toMatchObject({ live: true })

      const recorded = await runtime.app.inject(nodeRecording(runtime.identity.token))

      expect(recorded.statusCode, recorded.body).toBe(503)
      expect(recorded.body).toContain('model file is missing: tokens.txt')
      expect(runtime.transcriptionEngine.worker?.state).toBe('failed')
      expect(await capabilities()).toEqual({
        live: false,
        reason: `Parakeet is unavailable on ${runtime.identity.info.name}`,
        computerName: runtime.identity.info.name,
      })
    } finally {
      await runtime.app.close()
    }
  })

  it.each([
    ['default', undefined, [
      'voice-install parakeet-ultra',
      'moving a damaged models/oracle-voice/profiles/parakeet-ultra in its data directory aside first',
    ]],
    ['configured', 'models/override', ['unset AGENTIC_REMOTE_PARAKEET_MODEL_DIR']],
  ])('keeps the hub healthy, gives recovery steps, and shows the engine unavailable for a missing %s model', async (_label, override, steps) => {
    const root = await fixtureDirectory()
    await fakeMediaTools(root)
    await mkdir(path.join(root, 'data'))
    vi.stubEnv('AGENTIC_REMOTE_ALLOWED_ORIGINS', 'https://hub.example.test')
    vi.stubEnv('AGENTIC_REMOTE_TRANSCRIPTION_ENGINE', 'parakeet')
    vi.stubEnv('AGENTIC_REMOTE_PARAKEET_MODEL_DIR', override)
    vi.stubEnv('AGENTIC_REMOTE_PARAKEET_THREADS', '1')
    const runtime = await buildApp({
      dataDirectory: path.join(root, 'data'),
      logger: false,
      managerAgent: false,
    })
    try {
      const health = await runtime.app.inject({ method: 'GET', url: '/health' })
      expect(health.statusCode).toBe(200)
      const response = await runtime.app.inject({
        method: 'POST',
        url: '/api/transcriptions/pinned',
        ...recording({ computerId: runtime.identity.info.id, lifecycleGeneration: runtime.identity.lifecycleGeneration }),
      })

      expect(response.statusCode, response.body).toBe(503)
      for (const step of steps) expect(response.body).toContain(step)
      const listed = await runtime.app.inject({
        method: 'GET',
        url: '/api/transcription/models',
        headers: { host: 'hub.example.test', origin: 'https://hub.example.test' },
      })
      expect(listed.json()).toMatchObject({ engine: { name: 'parakeet', available: false } })
    } finally {
      await runtime.app.close()
    }
    expect(runtime.transcriptionEngine.worker?.pid).toBeUndefined()
  })
})
