import { execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
import { constants } from 'node:fs'
import {
  access,
  mkdir,
  mkdtemp,
  readdir,
  rm,
} from 'node:fs/promises'
import { createReadStream, createWriteStream } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { performance } from 'node:perf_hooks'
import { pipeline } from 'node:stream/promises'
import type { Readable } from 'node:stream'
import { promisify } from 'node:util'
import { NO_SPEECH } from '../shared/audio-owners.js'
import type { AudioTranscription } from '../shared/contracts.js'
import {
  PARAKEET_TRANSCRIPTION_TIMEOUT_MS,
  ParakeetSpeechEngine,
  STREAMING_TRANSCRIPTION_FACTOR,
  type ParakeetDecoder,
} from './parakeet-transcription.js'

export const MAX_AUDIO_BYTES = 25 * 1024 * 1024
export const MAX_AUDIO_DURATION_SECONDS = 15 * 60
/** A recorder that stops itself at the limit ends a little after it. */
const DURATION_MARGIN_SECONDS = 5

const PROBE_TIMEOUT_MS = 30_000
const CONVERSION_TIMEOUT_MS = 90_000
/**
 * The longest one recording can take on the computer that transcribes it:
 * probing it twice, conversion, and the slowest model's attempt on the longest
 * recording, which reaches its deadline.
 */
export const LONGEST_TRANSCRIPTION_MS =
  2 * PROBE_TIMEOUT_MS
  + CONVERSION_TIMEOUT_MS
  + Math.max(PARAKEET_TRANSCRIPTION_TIMEOUT_MS, (MAX_AUDIO_DURATION_SECONDS + DURATION_MARGIN_SECONDS) * STREAMING_TRANSCRIPTION_FACTOR * 1_000)

const execFileAsync = promisify(execFile)
const require = createRequire(import.meta.url)
const ffmpegStatic: unknown = require('ffmpeg-static')
const ffprobeStatic: unknown = require('ffprobe-static')
const packagedFfmpegPath = packagedBinary(ffmpegStatic)
const packagedFfprobePath = packagedBinary(ffprobeStatic, 'path')

/**
 * SHA-256 digests of the `ffmpeg-static`/`ffprobe-static` binaries this project
 * is pinned against, keyed by `${platform}-${arch}`. `pnpm test` recomputes
 * them from the resolved packages, so a dependency bump fails the suite with
 * the replacement values instead of a runtime 503.
 */
export const packagedMediaDigests: Record<
  string,
  { ffmpeg: string; ffprobe: string }
> = {
  'linux-x64': {
    ffmpeg: 'e7e7fb30477f717e6f55f9180a70386c62677ef8a4d4d1a5d948f4098aa3eb99',
    ffprobe: 'e3624d8ff953c7e2f1f3e3ee24bfa64399bcb3bd5c302b2216d3f794b31bbbf6',
  },
}

export const packagedMediaPaths: {
  ffmpeg: string | undefined
  ffprobe: string | undefined
} = { ffmpeg: packagedFfmpegPath, ffprobe: packagedFfprobePath }
const genericMimeTypes = new Set(['', 'application/octet-stream'])
const supportedExtensions = new Set([
  '.aac',
  '.flac',
  '.m4a',
  '.mp3',
  '.mp4',
  '.ogg',
  '.wav',
  '.webm',
])

function packagedBinary(
  moduleValue: unknown,
  property?: string,
): string | undefined {
  const value =
    property &&
    typeof moduleValue === 'object' &&
    moduleValue !== null
      ? Reflect.get(moduleValue, property)
      : moduleValue
  return typeof value === 'string' ? value : undefined
}

async function sha256(filePath: string): Promise<string> {
  const hash = createHash('sha256')
  for await (const chunk of createReadStream(filePath)) {
    hash.update(chunk)
  }
  return hash.digest('hex')
}

export class TranscriptionError extends Error {
  constructor(
    message: string,
    readonly statusCode: number,
    readonly code?: string,
  ) {
    super(message)
    this.name = 'TranscriptionError'
  }
}

export interface AudioUpload {
  expectedOwner?: import('../shared/audio-owners.js').AudioOwnerPin
  filename: string
  mimeType: string
  stream: Readable
  truncated: () => boolean
}

export interface TranscriptionService {
  initialize(): Promise<void>
  transcribe(
    upload: AudioUpload,
    signal?: AbortSignal,
  ): Promise<AudioTranscription>
  stop(): Promise<void>
}

interface CommandOptions {
  signal?: AbortSignal
  timeoutMs: number
}

interface CommandResult {
  stdout: string
  stderr: string
}

export type CommandRunner = (
  command: string,
  args: string[],
  options: CommandOptions,
) => Promise<CommandResult>

/** Metrics only; never audio or transcript text. */
export interface TranscriptionLogger {
  info(details: object, message: string): void
}

const silentLogger: TranscriptionLogger = {
  info: () => undefined,
}

export interface LocalTranscriptionOptions {
  dataDirectory: string
  ffmpegBinary?: string
  ffprobeBinary?: string
  runCommand?: CommandRunner
  /**
   * The worker that decodes. One that can be left without a model says why
   * (`unavailableReason`), and one running a model chosen in Settings names it
   * (`engineName`).
   */
  parakeetWorker?: ParakeetDecoder & { readonly unavailableReason?: string; readonly engineName?: string }
  unavailableReason?: string
  modelOverride?: boolean
  logger?: TranscriptionLogger
}

async function defaultCommandRunner(
  command: string,
  args: string[],
  options: CommandOptions,
): Promise<CommandResult> {
  const result = await execFileAsync(command, args, {
    encoding: 'utf8',
    killSignal: 'SIGKILL',
    maxBuffer: 2 * 1024 * 1024,
    signal: options.signal,
    timeout: options.timeoutMs,
  })
  return {
    stdout: result.stdout,
    stderr: result.stderr,
  }
}

export function localTranscriptionOptions(
  dataDirectory: string,
  env: NodeJS.ProcessEnv = process.env,
): LocalTranscriptionOptions {
  return {
    dataDirectory,
    ffmpegBinary:
      env.AGENTIC_REMOTE_FFMPEG_BIN?.trim() ||
      packagedFfmpegPath ||
      '/usr/bin/ffmpeg',
    ffprobeBinary:
      env.AGENTIC_REMOTE_FFPROBE_BIN?.trim() ||
      packagedFfprobePath ||
      '/usr/bin/ffprobe',
  }
}

export function supportsAudioUpload(filename: string, mimeType: string): boolean {
  const normalizedMimeType = mimeType.trim().toLowerCase()
  if (
    normalizedMimeType.startsWith('audio/') ||
    normalizedMimeType === 'video/mp4'
  ) {
    return true
  }
  return (
    genericMimeTypes.has(normalizedMimeType) &&
    supportedExtensions.has(path.extname(filename).toLowerCase())
  )
}

function elapsedMs(started: number): number {
  return Math.round(performance.now() - started)
}

function requireDuration(seconds: number): void {
  if (seconds <= MAX_AUDIO_DURATION_SECONDS + DURATION_MARGIN_SECONDS) return
  throw new TranscriptionError(`Audio recordings must be ${MAX_AUDIO_DURATION_SECONDS / 60} minutes or shorter`, 413)
}

function unknownDuration(): TranscriptionError {
  return new TranscriptionError('The audio duration could not be determined', 422)
}

/** A transcript that reaches the caller is never empty. */
function spoken(transcript: string): string {
  const text = transcript.trim()
  if (!text) {
    throw new TranscriptionError('No speech was detected in the recording', 422, NO_SPEECH)
  }
  return text
}

export class LocalTranscriptionService implements TranscriptionService {
  private readonly transcriptionDirectory: string
  private readonly ffmpegBinary: string
  private readonly ffprobeBinary: string
  private readonly runCommand: CommandRunner
  private readonly parakeet?: ParakeetSpeechEngine
  private readonly worker?: LocalTranscriptionOptions['parakeetWorker']
  private readonly unavailableReason?: string
  private readonly modelOverride: boolean
  private readonly logger: TranscriptionLogger
  private readonly active = new Set<AbortController>()
  private packagedMediaValidated = false

  constructor(options: LocalTranscriptionOptions) {
    if (options.parakeetWorker) {
      this.parakeet = new ParakeetSpeechEngine(options.parakeetWorker)
      this.worker = options.parakeetWorker
    }
    this.unavailableReason = options.unavailableReason
    this.modelOverride = options.modelOverride ?? false
    this.logger = options.logger ?? silentLogger
    this.transcriptionDirectory = path.join(
      options.dataDirectory,
      'tmp',
      'transcriptions',
    )
    this.ffmpegBinary = options.ffmpegBinary || '/usr/bin/ffmpeg'
    this.ffprobeBinary = options.ffprobeBinary || '/usr/bin/ffprobe'
    this.runCommand = options.runCommand || defaultCommandRunner
  }

  async initialize(): Promise<void> {
    await mkdir(this.transcriptionDirectory, { recursive: true, mode: 0o700 })
    const entries = await readdir(this.transcriptionDirectory, {
      withFileTypes: true,
    })
    await Promise.all(
      entries
        .filter((entry) => entry.isDirectory() && entry.name.startsWith('job-'))
        .map((entry) =>
          rm(path.join(this.transcriptionDirectory, entry.name), {
            force: true,
            recursive: true,
          }),
        ),
    )
  }

  async transcribe(
    upload: AudioUpload,
    signal?: AbortSignal,
  ): Promise<AudioTranscription> {
    if (this.active.size >= 2) {
      throw new TranscriptionError(
        'Another audio recording is already being transcribed',
        429,
      )
    }
    if (!supportsAudioUpload(upload.filename, upload.mimeType)) {
      throw new TranscriptionError('Unsupported audio file type', 415)
    }
    const parakeet = this.parakeet
    const unavailable = parakeet ? this.worker?.unavailableReason : this.unavailableReason ?? 'no local model loaded'
    if (!parakeet || unavailable) {
      throw this.parakeetUnavailable(unavailable ?? 'no local model loaded')
    }

    const controller = new AbortController()
    this.active.add(controller)
    const abort = () => controller.abort(signal?.reason)
    signal?.addEventListener('abort', abort, { once: true })
    if (signal?.aborted) {
      abort()
    }
    let jobDirectory: string | undefined

    try {
      jobDirectory = await mkdtemp(
        path.join(this.transcriptionDirectory, 'job-'),
      )
      const inputPath = path.join(jobDirectory, 'input')
      const wavPath = path.join(jobDirectory, 'audio.wav')
      await this.assertRuntimeAvailable()
      await pipeline(
        upload.stream,
        createWriteStream(inputPath, { flags: 'wx', mode: 0o600 }),
        { signal: controller.signal },
      )
      if (upload.truncated()) {
        throw new TranscriptionError(
          `Audio files must be no larger than ${MAX_AUDIO_BYTES / 1024 / 1024} MB`,
          413,
        )
      }

      const stated = await this.probeDuration(inputPath, controller.signal)
      requireDuration(stated ?? 0)
      await this.convertAudio(inputPath, wavPath, controller.signal)
      // A browser's WebM recording states no length, complete or cut off.
      const durationSeconds = stated ?? await this.probeDuration(wavPath, controller.signal)
      if (durationSeconds === undefined) throw unknownDuration()
      requireDuration(durationSeconds)
      return await this.transcribeWithParakeet(parakeet, wavPath, durationSeconds, controller.signal)
    } catch (error) {
      if (error instanceof TranscriptionError) {
        throw error
      }
      if (controller.signal.aborted) {
        throw new TranscriptionError('Audio transcription was cancelled', 499)
      }
      throw new TranscriptionError(
        error instanceof Error
          ? `Audio transcription failed: ${error.message}`
          : 'Audio transcription failed',
        500,
      )
    } finally {
      signal?.removeEventListener('abort', abort)
      this.active.delete(controller)
      if (jobDirectory) {
        await rm(jobDirectory, { force: true, recursive: true })
      }
    }
  }

  /** Whether a recording is being transcribed now, which a model switch waits for. */
  get busy(): boolean {
    return this.active.size > 0
  }

  async stop(): Promise<void> {
    for (const controller of this.active) controller.abort()
  }

  private async transcribeWithParakeet(
    parakeet: ParakeetSpeechEngine,
    wavPath: string,
    audioSeconds: number,
    signal: AbortSignal,
  ): Promise<AudioTranscription> {
    try {
      return await this.measured({ engine: 'parakeet', audioSeconds }, signal, async () => ({
        transcript: spoken(await parakeet.transcribe(wavPath, signal)),
        durationSeconds: audioSeconds,
        engine: 'parakeet',
      }))
    } catch (error) {
      if (error instanceof TranscriptionError || signal.aborted) throw error
      throw this.parakeetUnavailable(error instanceof Error && error.message ? error.message : 'decode failed')
    }
  }

  private parakeetUnavailable(reason: string): TranscriptionError {
    const chosen = this.worker?.engineName
    if (chosen && chosen !== 'Parakeet') {
      return new TranscriptionError(
        `${chosen} is unavailable (${reason}). On the computer that transcribes, `
        + 'choose another model in Settings → Models, or delete this one and download it again.',
        503,
      )
    }
    // voice-install refuses to replace an installed version that fails its integrity check.
    const action = this.modelOverride
      ? 'repair the configured model or unset AGENTIC_REMOTE_PARAKEET_MODEL_DIR'
      : 'check agentic-remote doctor and reinstall with agentic-remote voice-install parakeet-ultra, '
        + 'moving a damaged models/oracle-voice/profiles/parakeet-ultra in its data directory aside first'
    return new TranscriptionError(
      `Parakeet is unavailable (${reason}). On the computer that transcribes, ${action}, then restart Agentic Remote.`,
      503,
    )
  }

  /** Logs how one engine attempt went: never audio or text, only its timing and outcome. */
  private async measured<T>(
    details: { engine: 'parakeet'; audioSeconds: number },
    signal: AbortSignal,
    attempt: () => Promise<T>,
  ): Promise<T> {
    const started = performance.now()
    let outcome = 'failed'
    try {
      const result = await attempt()
      outcome = 'transcribed'
      return result
    } catch (error) {
      if (signal.aborted) outcome = 'cancelled'
      else if (error instanceof TranscriptionError && error.code === NO_SPEECH) outcome = 'no-speech'
      throw error
    } finally {
      this.logger.info(
        { ...details, decodeMs: elapsedMs(started), outcome },
        'Transcription engine finished',
      )
    }
  }

  private async assertRuntimeAvailable(): Promise<void> {
    const requirements = [
      ['FFmpeg', this.ffmpegBinary],
      ['FFprobe', this.ffprobeBinary],
    ] as const
    for (const [name, target] of requirements) {
      try {
        await access(target, constants.X_OK)
      } catch {
        throw new TranscriptionError(
          `${name} is not installed or readable on the Agentic Remote hub`,
          503,
        )
      }
    }
    await this.assertPackagedMediaIntegrity()
  }

  private async assertPackagedMediaIntegrity(): Promise<void> {
    if (this.packagedMediaValidated) {
      return
    }
    const usesPackagedFfmpeg = this.ffmpegBinary === packagedFfmpegPath
    const usesPackagedFfprobe = this.ffprobeBinary === packagedFfprobePath
    if (!usesPackagedFfmpeg && !usesPackagedFfprobe) {
      this.packagedMediaValidated = true
      return
    }
    const expected = packagedMediaDigests[`${process.platform}-${process.arch}`]
    if (!expected) {
      throw new TranscriptionError(
        'Packaged media binaries are not verified for this platform',
        503,
      )
    }
    const checks: Array<Promise<boolean>> = []
    if (usesPackagedFfmpeg) {
      checks.push(
        sha256(this.ffmpegBinary).then((digest) => digest === expected.ffmpeg),
      )
    }
    if (usesPackagedFfprobe) {
      checks.push(
        sha256(this.ffprobeBinary).then((digest) => digest === expected.ffprobe),
      )
    }
    if ((await Promise.all(checks)).some((valid) => !valid)) {
      throw new TranscriptionError(
        'Packaged media binary integrity verification failed',
        503,
      )
    }
    this.packagedMediaValidated = true
  }

  /** The length the file states, if it states one. */
  private async probeDuration(
    inputPath: string,
    signal: AbortSignal,
  ): Promise<number | undefined> {
    let result: CommandResult
    try {
      result = await this.runCommand(
        this.ffprobeBinary,
        [
          '-v',
          'error',
          '-show_entries',
          'format=duration',
          '-of',
          'default=noprint_wrappers=1:nokey=1',
          inputPath,
        ],
        { signal, timeoutMs: PROBE_TIMEOUT_MS },
      )
    } catch (error) {
      if (signal.aborted) {
        throw error
      }
      throw unknownDuration()
    }
    const duration = Number.parseFloat(result.stdout.trim())
    return duration > 0 && Number.isFinite(duration) ? duration : undefined
  }

  private async convertAudio(
    inputPath: string,
    wavPath: string,
    signal: AbortSignal,
  ): Promise<void> {
    try {
      await this.runCommand(
        this.ffmpegBinary,
        [
          '-nostdin',
          '-v',
          'error',
          '-i',
          inputPath,
          // Enough to see that it is too long, whatever length it states.
          '-t',
          String(MAX_AUDIO_DURATION_SECONDS + DURATION_MARGIN_SECONDS + 1),
          '-vn',
          '-ac',
          '1',
          '-ar',
          '16000',
          '-c:a',
          'pcm_s16le',
          wavPath,
        ],
        { signal, timeoutMs: CONVERSION_TIMEOUT_MS },
      )
    } catch (error) {
      if (signal.aborted) {
        throw error
      }
      throw new TranscriptionError(
        'The audio file could not be decoded',
        422,
      )
    }
  }
}
