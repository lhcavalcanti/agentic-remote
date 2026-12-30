import { constants } from 'node:fs'
import {
  chmod,
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rm,
  writeFile,
} from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { Readable } from 'node:stream'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { transcriptionDeadlineMs, type ParakeetDecoder } from './parakeet-transcription.js'
import {
  ParakeetTimeoutError,
  ParakeetUnavailableError,
  type ParakeetDecodeResult,
} from './parakeet-worker.js'
import { TRANSCRIPTION_TIMEOUT_MS } from './remote-node-client.js'
import {
  LocalTranscriptionService,
  LONGEST_TRANSCRIPTION_MS,
  MAX_AUDIO_DURATION_SECONDS,
  supportsAudioUpload,
  type CommandRunner,
  type TranscriptionLogger,
} from './transcription-service.js'

const directories: string[] = []

/** One second of 16 kHz mono PCM16, as ffmpeg writes it. */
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

interface FixtureOptions {
  runCommand?: CommandRunner
  parakeet?: ParakeetDecoder
  logger?: TranscriptionLogger
}

async function fixture(
  options: FixtureOptions = {},
): Promise<{
  dataDirectory: string
  service: LocalTranscriptionService
  commands: string[]
}> {
  const root = await mkdtemp(path.join(os.tmpdir(), 'transcription-test-'))
  directories.push(root)
  const dataDirectory = path.join(root, 'data')
  const binaryDirectory = path.join(root, 'bin')
  await mkdir(binaryDirectory, { recursive: true })
  const ffmpegBinary = path.join(binaryDirectory, 'ffmpeg')
  const ffprobeBinary = path.join(binaryDirectory, 'ffprobe')
  const executables = [ffmpegBinary, ffprobeBinary]
  await Promise.all(executables.map((file) => writeFile(file, '')))
  await Promise.all(executables.map((file) =>
    chmod(file, constants.S_IRUSR | constants.S_IWUSR | constants.S_IXUSR)))

  const commands: string[] = []
  const runner: CommandRunner =
    options.runCommand ||
    (async (command, args) => {
      commands.push(path.basename(command))
      if (command === ffprobeBinary) {
        return { stdout: '42.5\n', stderr: '' }
      }
      if (command === ffmpegBinary) {
        await writeFile(args.at(-1)!, convertedWave())
        return { stdout: '', stderr: '' }
      }
      throw new Error(`Unexpected command: ${command}`)
    })

  const service = new LocalTranscriptionService({
    dataDirectory,
    ffmpegBinary,
    ffprobeBinary,
    runCommand: runner,
    parakeetWorker: options.parakeet ?? parakeet(async () => decoded('Walking note transcript')),
    ...(options.logger ? { logger: options.logger } : {}),
  })
  await service.initialize()
  return { dataDirectory, service, commands }
}

function recording(name = 'idea.m4a') {
  return {
    filename: name,
    mimeType: 'audio/x-m4a',
    stream: Readable.from('audio data'),
    truncated: () => false,
  }
}

function decoded(text: string): ParakeetDecodeResult {
  return { text, tokens: [], timestamps: [], durations: [] }
}

function parakeet(
  decode: ParakeetDecoder['decode'],
): ParakeetDecoder & { decode: ReturnType<typeof vi.fn> } {
  return { decode: vi.fn(decode) }
}

function recordingLogger(): TranscriptionLogger & { lines: unknown[][] } {
  const lines: unknown[][] = []
  return {
    lines,
    info: vi.fn((...line: unknown[]) => { lines.push(['info', ...line]) }),
  }
}

async function jobsLeft(dataDirectory: string): Promise<string[]> {
  return readdir(path.join(dataDirectory, 'tmp', 'transcriptions'))
}

afterEach(async () => {
  vi.restoreAllMocks()
  await Promise.all(
    directories.splice(0).map((directory) =>
      rm(directory, { force: true, recursive: true }),
    ),
  )
})

describe('LocalTranscriptionService', () => {
  it('transcribes supported audio and removes temporary files', async () => {
    const { dataDirectory, service } = await fixture()

    await expect(
      service.transcribe({
        filename: 'idea.m4a',
        mimeType: 'audio/x-m4a',
        stream: Readable.from('audio data'),
        truncated: () => false,
      }),
    ).resolves.toEqual({
      transcript: 'Walking note transcript',
      durationSeconds: 42.5,
      engine: 'parakeet',
    })

    const jobs = await readdir(
      path.join(dataDirectory, 'tmp', 'transcriptions'),
    )
    expect(jobs).toEqual([])
  })

  it('rejects and cleans up truncated uploads', async () => {
    const { dataDirectory, service } = await fixture()

    await expect(
      service.transcribe({
        filename: 'idea.mp3',
        mimeType: 'audio/mpeg',
        stream: Readable.from('partial audio'),
        truncated: () => true,
      }),
    ).rejects.toMatchObject({ statusCode: 413 })

    expect(
      await readdir(path.join(dataDirectory, 'tmp', 'transcriptions')),
    ).toEqual([])
  })

  // A recorder that stops itself at 15 minutes ends a little after them.
  it.each([
    [900.4, 'transcribes'],
    [904.9, 'transcribes'],
    [905.1, 'refuses'],
  ])('takes 15 minutes and a few seconds: %d s, %s', async (seconds, outcome) => {
    const { service } = await fixture({ runCommand: async (command, args) => {
      if (path.basename(command) === 'ffmpeg') await writeFile(args.at(-1)!, convertedWave())
      return { stdout: String(seconds), stderr: '' }
    } })

    const result = service.transcribe(recording())
    if (outcome === 'transcribes') await expect(result).resolves.toMatchObject({ durationSeconds: seconds })
    else {
      await expect(result).rejects.toMatchObject({
        statusCode: 413, message: 'Audio recordings must be 15 minutes or shorter',
      })
    }
  })

  // A browser's WebM recording states no length, complete or cut off.
  it.each([
    ['42.5', { durationSeconds: 42.5 }],
    ['905.1', { statusCode: 413 }],
    ['N/A', { statusCode: 422 }],
  ])('takes the length of a recording that states none from its decoded audio: %s', async (decodedSeconds, outcome) => {
    const conversions: string[][] = []
    const { service } = await fixture({ runCommand: async (command, args) => {
      if (path.basename(command) === 'ffprobe') return { stdout: args.at(-1)!.endsWith('.wav') ? decodedSeconds : 'N/A', stderr: '' }
      conversions.push(args)
      await writeFile(args.at(-1)!, convertedWave())
      return { stdout: '', stderr: '' }
    } })

    const result = service.transcribe({ ...recording('recording.webm'), mimeType: 'audio/webm;codecs=opus' }).catch((error: unknown) => error)
    expect(await result).toMatchObject(outcome)
    // No more of it is decoded than it takes to see that it is too long.
    expect(conversions).toEqual([expect.arrayContaining(['-t', '906'])])
  })

  it('removes orphaned job directories during initialization', async () => {
    const { dataDirectory, service } = await fixture()
    const orphan = path.join(
      dataDirectory,
      'tmp',
      'transcriptions',
      'job-orphan',
    )
    await mkdir(orphan)
    await writeFile(path.join(orphan, 'input'), 'old audio')

    await service.initialize()

    await expect(readFile(path.join(orphan, 'input'))).rejects.toThrow()
  })
})

describe('LocalTranscriptionService engines', () => {
  it('decodes 16 kHz audio and logs timing without transcript text', async () => {
    const engine = parakeet(async () => decoded(' Parakeet transcript '))
    const logger = recordingLogger()
    const { dataDirectory, service, commands } = await fixture({
      parakeet: engine,
      logger,
    })

    await expect(service.transcribe(recording())).resolves.toEqual({
      transcript: 'Parakeet transcript',
      durationSeconds: 42.5,
      engine: 'parakeet',
    })

    expect(engine.decode).toHaveBeenCalledOnce()
    expect(engine.decode.mock.calls[0][0]).toHaveLength(16_000)
    expect(commands).toEqual(['ffprobe', 'ffmpeg'])
    expect(logger.info).toHaveBeenCalledWith(
      {
        engine: 'parakeet',
        audioSeconds: 42.5,
        decodeMs: expect.any(Number),
        outcome: 'transcribed',
      },
      'Transcription engine finished',
    )
    expect(JSON.stringify(logger.lines)).not.toContain('Parakeet transcript')
    expect(await jobsLeft(dataDirectory)).toEqual([])
  })

  it('admits one Parakeet recording beside the active one and refuses a third', async () => {
    const releases: Array<() => void> = []
    const engine = parakeet(async () => {
      await new Promise<void>((resolve) => { releases.push(resolve) })
      return decoded('queued fine')
    })
    const { dataDirectory, service } = await fixture({ parakeet: engine })

    const first = service.transcribe(recording())
    const second = service.transcribe(recording())
    await vi.waitFor(() => expect(releases).toHaveLength(2))
    await expect(service.transcribe(recording())).rejects.toMatchObject({
      statusCode: 429,
      message: 'Another audio recording is already being transcribed',
    })
    for (const release of releases) release()

    await expect(Promise.all([first, second])).resolves.toMatchObject([
      { transcript: 'queued fine', engine: 'parakeet' },
      { transcript: 'queued fine', engine: 'parakeet' },
    ])
    expect(await jobsLeft(dataDirectory)).toEqual([])
  })

  it.each([
    ['unavailable', new ParakeetUnavailableError('worker exited (SIGSEGV)')],
    ['timed out', new ParakeetTimeoutError('decode timed out after 600 s')],
  ])('reports Parakeet unavailable without invoking Whisper when it is %s', async (_label, failure) => {
    const logger = recordingLogger()
    const { dataDirectory, service, commands } = await fixture({
      parakeet: parakeet(async () => { throw failure }),
      logger,
    })

    await expect(service.transcribe(recording())).rejects.toMatchObject({
      statusCode: 503,
      message: expect.stringContaining(failure.message),
    })

    expect(commands).toEqual(['ffprobe', 'ffmpeg'])
    expect(logger.info).toHaveBeenCalledWith(
      {
        engine: 'parakeet',
        audioSeconds: 42.5,
        decodeMs: expect.any(Number),
        outcome: 'failed',
      },
      'Transcription engine finished',
    )
    expect(JSON.stringify(logger.lines)).not.toContain('Walking note transcript')
    expect(await jobsLeft(dataDirectory)).toEqual([])
  })

  it('reports no speech instead of an empty Parakeet transcript', async () => {
    const { dataDirectory, service, commands } = await fixture({
      parakeet: parakeet(async () => decoded('  ')),
    })

    await expect(service.transcribe(recording())).rejects.toMatchObject({
      statusCode: 422,
      message: 'No speech was detected in the recording',
      code: 'NO_SPEECH',
    })
    expect(commands).toEqual(['ffprobe', 'ffmpeg'])
    expect(await jobsLeft(dataDirectory)).toEqual([])
  })

  it('cancels a Parakeet recording', async () => {
    const controller = new AbortController()
    const { dataDirectory, service, commands } = await fixture({
      parakeet: parakeet(async (_samples, { signal }) => {
        controller.abort()
        throw signal?.reason
      }),
    })

    await expect(service.transcribe(recording(), controller.signal))
      .rejects.toMatchObject({ statusCode: 499 })
    expect(commands).toEqual(['ffprobe', 'ffmpeg'])
    expect(await jobsLeft(dataDirectory)).toEqual([])
  })

  it('still outwaits a recording from an older paired computer running its fallback', () => {
    expect(TRANSCRIPTION_TIMEOUT_MS).toBeGreaterThan(LONGEST_TRANSCRIPTION_MS + 600_000)
  })

  it('waits as long as the slowest model may take on the longest recording', () => {
    // Probing it twice and converting it may take two and a half minutes more.
    expect(LONGEST_TRANSCRIPTION_MS).toBeGreaterThanOrEqual(
      150_000 + transcriptionDeadlineMs('nemotron-streaming', MAX_AUDIO_DURATION_SECONDS + 5),
    )
  })
})

describe('LocalTranscriptionService and the model Settings chose', () => {
  it('says it is busy while a recording is being transcribed', async () => {
    let release = () => undefined as void
    const worker = parakeet(async () => {
      await new Promise<void>((resolve) => { release = resolve })
      return decoded('done')
    })
    const { service } = await fixture({ parakeet: worker })
    expect(service.busy).toBe(false)
    const transcribing = service.transcribe(recording())
    expect(service.busy).toBe(true)
    await vi.waitFor(() => expect(worker.decode).toHaveBeenCalled())
    expect(service.busy).toBe(true)
    release()
    await transcribing
    expect(service.busy).toBe(false)
  })

  it('fails before converting anything while its worker has no model, saying why', async () => {
    const worker = Object.assign(parakeet(async () => decoded('never')), {
      unavailableReason: 'missing Parakeet model file: encoder.int8.onnx',
    })
    const { service, commands } = await fixture({ parakeet: worker })
    await expect(service.transcribe(recording())).rejects.toMatchObject({
      statusCode: 503,
      message: expect.stringContaining('Parakeet is unavailable (missing Parakeet model file: encoder.int8.onnx)'),
    })
    expect(commands).toEqual([])
    expect(worker.decode).not.toHaveBeenCalled()
  })

  it('names the model chosen in Settings when it fails, and points back to Settings', async () => {
    const worker = Object.assign(parakeet(async () => { throw new ParakeetUnavailableError('worker exited (SIGSEGV)') }), {
      engineName: 'Zipformer English',
    })
    const { service } = await fixture({ parakeet: worker })
    await expect(service.transcribe(recording())).rejects.toMatchObject({
      statusCode: 503,
      message: 'Zipformer English is unavailable (worker exited (SIGSEGV)). On the computer that transcribes, '
        + 'choose another model in Settings → Models, or delete this one and download it again.',
    })
  })
})

describe('supportsAudioUpload', () => {
  it('accepts iOS and generic MIME types with known extensions', () => {
    expect(supportsAudioUpload('Voice Memo.m4a', 'audio/x-m4a')).toBe(true)
    expect(
      supportsAudioUpload('Voice Memo.m4a', 'application/octet-stream'),
    ).toBe(true)
    expect(supportsAudioUpload('Voice Memo.m4a', '')).toBe(true)
  })

  it('rejects non-audio uploads', () => {
    expect(supportsAudioUpload('payload.js', 'application/octet-stream')).toBe(
      false,
    )
    expect(supportsAudioUpload('payload.js', 'text/javascript')).toBe(false)
  })
})
