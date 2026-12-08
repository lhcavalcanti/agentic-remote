import { createHash } from 'node:crypto'
import { mkdir, mkdtemp, open, readdir, rename, rm, stat, statfs } from 'node:fs/promises'
import path from 'node:path'
import { speechModelFacts, type DownloadProgress, type SpeechModelId } from '../shared/transcription-models.js'
import { extractVoiceArchive, type VoiceArchiveExtraction } from './speech-model-archive.js'
import { SPEECH_MODEL_ASSETS, type SpeechModelAsset } from './speech-model-assets.js'

/** A request this computer refuses, with the status the API answers. */
export class ModelManagementRefusal extends Error {
  constructor(message: string, readonly statusCode: 404 | 409 | 503 | 507) {
    super(message)
    this.name = 'ModelManagementRefusal'
  }
}

export interface DownloadFailure {
  modelId: SpeechModelId
  message: string
  at: string
}

export interface DownloadFile {
  write(chunk: Uint8Array): Promise<unknown>
  close(): Promise<void>
}

export interface SpeechModelDownloadsOptions {
  /** Where downloaded models live, one directory per pinned build: `<data>/models/speech`. */
  directory: string
  computerName: () => string
  /** Whether this computer holds the model anywhere already. */
  installed: (id: SpeechModelId) => boolean
  assets?: Readonly<Record<SpeechModelId, SpeechModelAsset>>
  freeBytes?: (directory: string) => Promise<number>
  fetch?: typeof fetch
  openFile?: (file: string) => Promise<DownloadFile>
  extract?: (input: VoiceArchiveExtraction) => Promise<void>
  /** Tests serve archives over plain HTTP; pinned assets and their redirects are HTTPS only. */
  allowHttp?: boolean
  /** How long a download may go without receiving a byte. Default 60 s. */
  stallMs?: number
  now?: () => Date
  log?: {
    info(object: Record<string, unknown>, message?: string): void
    warn(object: Record<string, unknown>, message?: string): void
  }
}

/** Room kept free beyond the archive and what it unpacks to. */
const DISK_RESERVE_BYTES = 100_000_000
const MAX_REDIRECTS = 5

interface Running {
  id: SpeechModelId
  progress: DownloadProgress
  controller: AbortController
  cancelled: boolean
  /** Unpacked and checked: it is being put in place, and can no longer be cancelled. */
  committing: boolean
}

/** What a cancel did: stopped the download, found none, or came after it could stop. */
export type DownloadCancellation = 'cancelled' | 'not-downloading' | 'installing'

/** A failure worth reporting as it stands, rather than wrapped in a generic one. */
class DownloadError extends Error {}

/**
 * Downloads, checks, and installs a model's pinned speech-to-text archive,
 * one at a time per computer. Nothing is installed until the archive has the
 * pinned size and digest and unpacks to the pinned entry count and size; it
 * is unpacked in a staging directory beside its destination and renamed into
 * place, and anything a failed, cancelled, or interrupted download leaves is
 * removed.
 */
export class SpeechModelDownloads {
  readonly #options: SpeechModelDownloadsOptions
  readonly #assets: Readonly<Record<SpeechModelId, SpeechModelAsset>>
  #running: Running | undefined
  #done: Promise<void> = Promise.resolve()
  #failure: DownloadFailure | undefined

  constructor(options: SpeechModelDownloadsOptions) {
    this.#options = options
    this.#assets = options.assets ?? SPEECH_MODEL_ASSETS
  }

  progress(): DownloadProgress | undefined {
    return this.#running ? { ...this.#running.progress } : undefined
  }

  lastFailure(): DownloadFailure | undefined {
    return this.#failure
  }

  /** Starts a download after checking that it may run and that the disk has room. */
  async start(id: SpeechModelId): Promise<DownloadProgress> {
    const computer = this.#options.computerName()
    const name = speechModelFacts(id).name
    const asset = this.#assets[id]
    if (this.#options.installed(id)) throw new ModelManagementRefusal(`${name} is already installed on ${computer}`, 409)
    if (this.#running) {
      throw new ModelManagementRefusal(`${computer} is already downloading ${speechModelFacts(this.#running.id).name}`, 409)
    }
    if (!this.#allowed(new URL(asset.url))) {
      throw new ModelManagementRefusal(`${name} is pinned to an address that is not HTTPS`, 409)
    }
    const running: Running = {
      id,
      progress: {
        modelId: id,
        phase: 'downloading',
        receivedBytes: 0,
        totalBytes: asset.bytes,
        startedAt: (this.#options.now?.() ?? new Date()).toISOString(),
      },
      controller: new AbortController(),
      cancelled: false,
      committing: false,
    }
    // Claimed before the first await, so two requests cannot both start.
    this.#running = running
    const prepared = this.#prepare(running, asset)
    // Ends once the download has, however it ends, so a cancel can answer after it.
    this.#done = prepared.then(() => this.#run(running, asset), () => undefined)
    await prepared
    this.#options.log?.info({ modelId: id, bytes: asset.bytes }, 'Speech-to-text model download started')
    return this.progress() ?? { ...running.progress }
  }

  /** Checks the disk has room, then makes the directory; a refusal releases the claim. */
  async #prepare(running: Running, asset: SpeechModelAsset): Promise<void> {
    const computer = this.#options.computerName()
    const name = speechModelFacts(running.id).name
    try {
      // Asked where the directory will be, before creating anything on a disk that may be full.
      const free = await (this.#options.freeBytes ?? availableBytes)(await nearestExisting(this.#options.directory))
      const needed = asset.bytes + asset.expandedBytes + DISK_RESERVE_BYTES
      if (free < needed) {
        throw new ModelManagementRefusal(
          `Not enough free space on ${computer} for ${name}: it needs ${megabytes(needed)} and ${megabytes(free)} is free`,
          507,
        )
      }
      await mkdir(this.#options.directory, { recursive: true, mode: 0o700 })
    } catch (error) {
      this.#running = undefined
      throw error
    }
    if (this.#failure?.modelId === running.id) this.#failure = undefined
  }

  /** Stops the model's download, if it is the one running and not yet being put in place; nothing of it is kept. */
  cancel(id: SpeechModelId): DownloadCancellation {
    const running = this.#running
    if (!running || running.id !== id) return 'not-downloading'
    if (running.committing) return 'installing'
    running.cancelled = true
    running.controller.abort()
    return 'cancelled'
  }

  /** Resolves once the download running now, if any, has ended and left nothing behind. */
  settled(): Promise<void> {
    return this.#done
  }

  /** Removes the staging and trash directories an interrupted download or delete left. */
  async removeLeftovers(): Promise<void> {
    let names: string[]
    try {
      names = await readdir(this.#options.directory)
    } catch {
      return
    }
    await Promise.all(names
      .filter((name) => name.startsWith('.staging-') || name.startsWith('.trash-'))
      .map((name) => rm(path.join(this.#options.directory, name), { recursive: true, force: true })))
  }

  async close(): Promise<void> {
    if (this.#running) this.cancel(this.#running.id)
    await this.#done
  }

  async #run(running: Running, asset: SpeechModelAsset): Promise<void> {
    const name = speechModelFacts(running.id).name
    let staging: string | undefined
    try {
      // Cancelled while the disk was being checked.
      if (running.cancelled) return
      staging = await mkdtemp(path.join(this.#options.directory, `.staging-${running.id}-`))
      const archive = path.join(staging, 'download')
      await this.#fetch(running, asset, archive)
      running.progress.phase = 'installing'
      const tree = path.join(staging, 'tree')
      await (this.#options.extract ?? extractVoiceArchive)({
        archive,
        type: asset.archive,
        destination: tree,
        expectedBytes: asset.expandedBytes,
        expectedEntries: asset.entryCount,
        signal: running.controller.signal,
      }).catch((error: unknown) => {
        if (running.cancelled) throw error
        throw new DownloadError(`${name} could not be unpacked: ${messageOf(error)}`)
      })
      // From here the model is checked and put in place; a cancel now is refused rather than half-honoured.
      if (running.cancelled) return
      running.committing = true
      const unpacked = path.join(tree, asset.directory)
      const layout = await readdir(tree)
      if (layout.length !== 1 || layout[0] !== asset.directory) {
        throw new DownloadError(`${name} unpacked to an unexpected layout`)
      }
      for (const file of asset.files) {
        if (!(await stat(path.join(unpacked, file)).catch(() => undefined))?.isFile()) {
          throw new DownloadError(`${name} unpacked without ${file}`)
        }
      }
      const destination = path.join(this.#options.directory, asset.directory)
      if (await stat(destination).catch(() => undefined)) throw new DownloadError(`${name} is already installed`)
      await rename(unpacked, destination)
      this.#options.log?.info({ modelId: running.id }, 'Speech-to-text model installed')
    } catch (error) {
      if (!running.cancelled) {
        this.#failure = {
          modelId: running.id,
          message: this.#failureMessage(error, name),
          at: (this.#options.now?.() ?? new Date()).toISOString(),
        }
        this.#options.log?.warn({ modelId: running.id, reason: this.#failure.message }, 'Speech-to-text model download failed')
      }
    } finally {
      if (staging) await rm(staging, { recursive: true, force: true }).catch(() => undefined)
      this.#running = undefined
    }
  }

  async #fetch(running: Running, asset: SpeechModelAsset, archive: string): Promise<void> {
    const name = speechModelFacts(running.id).name
    const { signal } = running.controller
    const fetchUrl = this.#options.fetch ?? fetch
    const stallMs = this.#options.stallMs ?? 60_000
    let stalled = false
    let watchdog: ReturnType<typeof setTimeout> | undefined
    const watch = () => {
      clearTimeout(watchdog)
      watchdog = setTimeout(() => {
        stalled = true
        running.controller.abort()
      }, stallMs)
    }
    watch()
    try {
      let url = new URL(asset.url)
      let response = await fetchUrl(url, { redirect: 'manual', signal })
      for (let redirects = 0; response.status >= 300 && response.status < 400; redirects += 1) {
        const location = response.headers.get('location')
        await response.body?.cancel().catch(() => undefined)
        if (!location || redirects >= MAX_REDIRECTS) {
          throw new DownloadError(`The download of ${name} was redirected too many times`)
        }
        url = new URL(location, url)
        if (!this.#allowed(url)) {
          throw new DownloadError(`The download of ${name} was redirected to an address that is not HTTPS`)
        }
        response = await fetchUrl(url, { redirect: 'manual', signal })
      }
      if (!response.ok || !response.body) {
        throw new DownloadError(`The download of ${name} failed: the server answered ${response.status}`)
      }
      const hash = createHash('sha256')
      const file = await (this.#options.openFile ?? exclusiveFile)(archive)
      let received = 0
      try {
        for await (const chunk of response.body as AsyncIterable<Uint8Array>) {
          watch()
          if (received + chunk.length > asset.bytes) {
            throw new DownloadError(`The download of ${name} is larger than its pinned ${asset.bytes} bytes`)
          }
          await file.write(chunk)
          hash.update(chunk)
          received += chunk.length
          running.progress.receivedBytes = received
        }
      } finally {
        await file.close()
      }
      if (received !== asset.bytes) {
        throw new DownloadError(`The download of ${name} ended after ${received} of its pinned ${asset.bytes} bytes`)
      }
      running.progress.phase = 'verifying'
      if (hash.digest('hex') !== asset.sha256) {
        throw new DownloadError(`The download of ${name} does not match its pinned checksum`)
      }
    } catch (error) {
      if (stalled && !running.cancelled) {
        throw new DownloadError(`The download of ${name} stopped: nothing arrived for ${Math.round(stallMs / 1_000)} s`)
      }
      throw error
    } finally {
      clearTimeout(watchdog)
    }
  }

  #allowed(url: URL): boolean {
    return url.protocol === 'https:' || (this.#options.allowHttp === true && url.protocol === 'http:')
  }

  #failureMessage(error: unknown, name: string): string {
    if (error instanceof DownloadError) return error.message
    if (typeof error === 'object' && error !== null && Reflect.get(error, 'code') === 'ENOSPC') {
      return `The disk on ${this.#options.computerName()} filled up while downloading ${name}`
    }
    return `The download of ${name} stopped: ${messageOf(error)}`
  }
}

/** The directory itself if it exists, else its closest existing parent. */
async function nearestExisting(directory: string): Promise<string> {
  let current = path.resolve(directory)
  for (;;) {
    if (await stat(current).then((metadata) => metadata.isDirectory(), () => false)) return current
    const parent = path.dirname(current)
    if (parent === current) return current
    current = parent
  }
}

async function availableBytes(directory: string): Promise<number> {
  const stats = await statfs(directory)
  return stats.bavail * stats.bsize
}

async function exclusiveFile(file: string): Promise<DownloadFile> {
  return fileWriter(await open(file, 'wx', 0o600))
}

interface WritableHandle {
  write(buffer: Uint8Array, offset: number, length: number): Promise<{ bytesWritten: number }>
  close(): Promise<void>
}

/** Writes each chunk whole: a write can take only part of one, and the digest covers every byte received. */
export function fileWriter(handle: WritableHandle): DownloadFile {
  return {
    write: async (chunk) => {
      for (let offset = 0; offset < chunk.length;) {
        const { bytesWritten } = await handle.write(chunk, offset, chunk.length - offset)
        if (bytesWritten <= 0) throw new Error('The disk took none of the download')
        offset += bytesWritten
      }
    },
    close: () => handle.close(),
  }
}

function megabytes(bytes: number): string {
  return `${Math.round(bytes / 1_000_000)} MB`
}

function messageOf(error: unknown): string {
  if (!(error instanceof Error)) return String(error)
  const cause = error.cause instanceof Error && error.cause.message ? `: ${error.cause.message}` : ''
  return `${error.message || error.name}${cause}`
}
