import { randomBytes } from 'node:crypto'
import { rename, rm } from 'node:fs/promises'
import path from 'node:path'
import {
  speechModelFacts,
  type DownloadProgress,
  type ManagementFailure,
  type SpeechModelId,
  type SwitchProgress,
} from '../shared/transcription-models.js'
import {
  ParakeetUnavailableError,
  type ParakeetDecodeOptions,
  type ParakeetDecodeResult,
  type ParakeetWorkerState,
} from './parakeet-worker.js'
import { SPEECH_MODEL_ASSETS } from './speech-model-assets.js'
import {
  sameDirectory,
  speechModelLocations,
  type SpeechModelLocation,
  type SpeechModelManagement,
  type SpeechModelPaths,
} from './speech-model-catalog.js'
import { writeSpeechModelChoice } from './speech-model-choice.js'
import { ModelManagementRefusal, type SpeechModelDownloads } from './speech-model-downloads.js'
import type { ParakeetConfig } from './transcription-engine-config.js'

export { ModelManagementRefusal } from './speech-model-downloads.js'

/** What recordings and live dictation need of the worker that runs a model. */
export interface SpeechWorker {
  readonly state: ParakeetWorkerState
  readonly pid?: number
  start(): Promise<void>
  decode(samples: Float32Array, options: ParakeetDecodeOptions): Promise<ParakeetDecodeResult>
  tryDecode(samples: Float32Array, options: ParakeetDecodeOptions): Promise<ParakeetDecodeResult | null>
  stop(): Promise<void>
}

/**
 * The worker recordings and live dictation share. Settings replaces the
 * model it runs; each call goes to the worker in place when it is made.
 */
export class SwitchableSpeechWorker implements SpeechWorker {
  #current: SpeechWorker | undefined
  #model: SpeechModelId | undefined
  readonly #emptyReason: string

  constructor(initial: { worker: SpeechWorker; model: SpeechModelId } | undefined, emptyReason: string) {
    this.#current = initial?.worker
    this.#model = initial?.model
    this.#emptyReason = emptyReason
  }

  /** The model in place, if any. */
  get model(): SpeechModelId | undefined {
    return this.#model
  }

  /** Why nothing can be transcribed, while no model is in place. */
  get unavailableReason(): string | undefined {
    return this.#current ? undefined : this.#emptyReason
  }

  /** How errors name the model: "Parakeet" by default, else the model chosen in Settings. */
  get engineName(): string {
    return this.#model && this.#model !== 'parakeet-ultra' ? speechModelFacts(this.#model).name : 'Parakeet'
  }

  get state(): ParakeetWorkerState {
    return this.#current?.state ?? 'failed'
  }

  get pid(): number | undefined {
    return this.#current?.pid
  }

  start(): Promise<void> {
    return this.#current ? this.#current.start() : Promise.reject(new ParakeetUnavailableError(this.#emptyReason))
  }

  decode(samples: Float32Array, options: ParakeetDecodeOptions): Promise<ParakeetDecodeResult> {
    return this.#current
      ? this.#current.decode(samples, options)
      : Promise.reject(new ParakeetUnavailableError(this.#emptyReason))
  }

  tryDecode(samples: Float32Array, options: ParakeetDecodeOptions): Promise<ParakeetDecodeResult | null> {
    return this.#current
      ? this.#current.tryDecode(samples, options)
      : Promise.reject(new ParakeetUnavailableError(this.#emptyReason))
  }

  /** Puts another model's worker in place and returns the one it replaced. */
  replace(worker: SpeechWorker, model: SpeechModelId): SpeechWorker | undefined {
    const previous = this.#current
    this.#current = worker
    this.#model = model
    return previous
  }

  stop(): Promise<void> {
    return this.#current?.stop() ?? Promise.resolve()
  }
}

export interface SpeechModelManagerOptions {
  dataDirectory: string
  computerName: () => string
  paths: SpeechModelPaths
  worker: SwitchableSpeechWorker
  createWorker: (config: ParakeetConfig) => SpeechWorker
  threads: number
  /** Whether a recording or live dictation is being transcribed now. */
  busy: () => boolean
  /** The directory Oracle voice loads its recognizer from, when it runs here. */
  voiceSttDirectory?: string
  downloads: Pick<SpeechModelDownloads, 'start' | 'cancel' | 'settled' | 'progress' | 'lastFailure'>
  /** How often a switch looks for a quiet moment. Default 250 ms. */
  idlePollMs?: number
  /** How long a switch waits for one before giving up. Default 10 minutes. */
  idleBudgetMs?: number
  now?: () => Date
  log?: {
    info(object: Record<string, unknown>, message?: string): void
    warn(object: Record<string, unknown>, message?: string): void
  }
}

/**
 * Downloads, deletes, and switches the models of the computer that
 * transcribes. A switch loads the chosen model beside the current one, waits
 * until no recording or live dictation is being transcribed, puts it in
 * place, and only then records the choice; a model that fails to load leaves
 * the current one in place.
 */
export class SpeechModelManager implements SpeechModelManagement {
  readonly #options: SpeechModelManagerOptions
  #switching: SwitchProgress | undefined
  #failure: ManagementFailure | undefined
  #closed = false
  /** The chosen model's worker while it loads. */
  #pending: SpeechWorker | undefined
  #switched: Promise<void> = Promise.resolve()
  /** Models being deleted, which nothing may start using meanwhile. */
  readonly #deleting = new Set<SpeechModelId>()

  constructor(options: SpeechModelManagerOptions) {
    this.#options = options
  }

  downloading(): DownloadProgress | undefined {
    return this.#options.downloads.progress()
  }

  switching(): SwitchProgress | undefined {
    return this.#switching ? { ...this.#switching } : undefined
  }

  /** The latest failure of a download, switch, or delete. */
  lastFailure(): ManagementFailure | undefined {
    const downloaded = this.#options.downloads.lastFailure()
    const download: ManagementFailure | undefined = downloaded ? { ...downloaded, action: 'download' } : undefined
    if (!download) return this.#failure
    if (!this.#failure) return download
    return download.at > this.#failure.at ? download : this.#failure
  }

  /** Starts downloading a model this computer does not hold anywhere. */
  async download(id: SpeechModelId): Promise<DownloadProgress> {
    if (this.#locations()[id]) {
      throw new ModelManagementRefusal(`${speechModelFacts(id).name} is already installed on ${this.#options.computerName()}`, 409)
    }
    return this.#options.downloads.start(id)
  }

  /** Stops the model's download and answers once it has stopped, so the list then shows how it ended. */
  async cancelDownload(id: SpeechModelId): Promise<void> {
    const computer = this.#options.computerName()
    const name = speechModelFacts(id).name
    const outcome = this.#options.downloads.cancel(id)
    if (outcome === 'installing') throw new ModelManagementRefusal(`${name} is already being installed on ${computer}`, 409)
    if (outcome === 'not-downloading') throw new ModelManagementRefusal(`${computer} is not downloading ${name}`, 409)
    await this.#options.downloads.settled()
  }

  /** Starts switching recordings and dictation to an installed model. */
  async use(id: SpeechModelId): Promise<SwitchProgress> {
    const computer = this.#options.computerName()
    const name = speechModelFacts(id).name
    if (this.#switching) {
      throw new ModelManagementRefusal(`${computer} is already switching to ${speechModelFacts(this.#switching.modelId).name}`, 409)
    }
    if (this.#deleting.has(id)) throw new ModelManagementRefusal(`${name} is being deleted from ${computer}`, 409)
    const location = this.#locations()[id]
    if (!location) throw new ModelManagementRefusal(`${name} is not installed on ${computer}`, 409)
    const { worker } = this.#options
    if (worker.model === id && worker.state !== 'failed') {
      throw new ModelManagementRefusal(`${computer} already transcribes with ${name}`, 409)
    }
    this.#switching = { modelId: id, phase: 'loading', startedAt: this.#now() }
    this.#switched = this.#switch(id, location)
    return this.switching()!
  }

  /** Deletes a model Settings downloaded, unless something uses it. */
  async remove(id: SpeechModelId): Promise<void> {
    const computer = this.#options.computerName()
    const name = speechModelFacts(id).name
    if (this.#deleting.has(id)) throw new ModelManagementRefusal(`${name} is being deleted from ${computer}`, 409)
    const location = this.#locations()[id]
    if (!location) throw new ModelManagementRefusal(`${name} is not installed on ${computer}`, 409)
    if (location.installedBy !== 'settings') throw new ModelManagementRefusal(keptReason(name, location), 409)
    if (this.#options.worker.model === id) {
      throw new ModelManagementRefusal(`${name} is in use on ${computer}; choose another model first`, 409)
    }
    if (this.#switching?.modelId === id) {
      throw new ModelManagementRefusal(`${computer} is switching to ${name}`, 409)
    }
    if (this.#options.voiceSttDirectory && sameDirectory(this.#options.voiceSttDirectory, location.directory)) {
      throw new ModelManagementRefusal(`Oracle voice on ${computer} uses ${name}`, 409)
    }
    // Moved aside first, so the model is gone at once even if removing its files is interrupted.
    const trash = path.join(this.#options.paths.downloads, `.trash-${id}-${randomBytes(6).toString('hex')}`)
    this.#deleting.add(id)
    try {
      await rename(location.directory, trash)
    } catch (error) {
      this.#fail(id, 'delete', `${name} could not be deleted from ${computer}: ${messageOf(error)}`)
      throw new ModelManagementRefusal(this.#failure!.message, 409)
    } finally {
      this.#deleting.delete(id)
    }
    await rm(trash, { recursive: true, force: true }).catch(() => undefined)
    this.#options.log?.info({ modelId: id }, 'Speech-to-text model deleted')
  }

  /** Stops a model still loading rather than waiting for it, and lets a waiting switch end. */
  async close(): Promise<void> {
    this.#closed = true
    const pending = this.#pending
    if (pending) {
      this.#switching = undefined
      await pending.stop().catch(() => undefined)
      return
    }
    await this.#switched
  }

  async #switch(id: SpeechModelId, location: SpeechModelLocation): Promise<void> {
    const computer = this.#options.computerName()
    const name = speechModelFacts(id).name
    const { recognizer } = SPEECH_MODEL_ASSETS[id]
    const next = this.#options.createWorker({
      modelDirectory: location.directory,
      threads: this.#options.threads,
      ...(recognizer === 'parakeet' ? {} : { recognizer }),
    })
    this.#pending = next
    try {
      try {
        await next.start()
      } catch (error) {
        if (!this.#closed) this.#fail(id, 'use', `${name} could not load on ${computer}: ${messageOf(error)}`)
        await next.stop().catch(() => undefined)
        return
      } finally {
        this.#pending = undefined
      }
      const budget = this.#options.idleBudgetMs ?? 600_000
      const started = Date.now()
      while (this.#options.busy()) {
        if (this.#closed || Date.now() - started > budget) {
          if (!this.#closed) this.#fail(id, 'use', `${computer} kept transcribing; choose ${name} again when it is idle`)
          await next.stop().catch(() => undefined)
          return
        }
        if (this.#switching) this.#switching.phase = 'waiting'
        await new Promise((resolve) => setTimeout(resolve, this.#options.idlePollMs ?? 250))
      }
      if (this.#closed) {
        await next.stop().catch(() => undefined)
        return
      }
      if (next.state !== 'ready') {
        this.#fail(id, 'use', `${name} stopped on ${computer} before it could take over; choose it again`)
        await next.stop().catch(() => undefined)
        return
      }
      // Nothing awaits between the last look and the swap, so no stream starts in between.
      const previous = this.#options.worker.replace(next, id)
      this.#options.log?.info({ modelId: id }, 'Transcription switched to another speech-to-text model')
      if (this.#failure?.modelId === id) this.#failure = undefined
      try {
        await writeSpeechModelChoice(this.#options.dataDirectory, { modelId: id, chosenAt: this.#now() })
      } catch (error) {
        this.#fail(id, 'use', `${computer} now uses ${name}, but could not keep that choice for its next start: ${messageOf(error)}`)
      }
      if (previous && previous !== next) await previous.stop().catch(() => undefined)
    } finally {
      this.#switching = undefined
    }
  }

  #locations(): Partial<Record<SpeechModelId, SpeechModelLocation>> {
    return speechModelLocations(this.#options.paths)
  }

  #fail(modelId: SpeechModelId, action: ManagementFailure['action'], message: string): void {
    this.#failure = { modelId, action, message, at: this.#now() }
    this.#options.log?.warn({ modelId, action, reason: message }, 'Speech-to-text model management failed')
  }

  #now(): string {
    return (this.#options.now?.() ?? new Date()).toISOString()
  }
}

function keptReason(name: string, location: SpeechModelLocation): string {
  switch (location.installedBy) {
    case 'setup':
      return `${name} came with setup, which installs it again; Settings deletes only the models it downloaded`
    case 'voice-install':
      return `${name} belongs to an Oracle voice profile installed with voice-install; Settings deletes only the models it downloaded`
    case 'configured':
      return `${name} is the model AGENTIC_REMOTE_PARAKEET_MODEL_DIR names; Settings deletes only the models it downloaded`
    case 'settings':
      return `${name} can be deleted`
  }
}

function messageOf(error: unknown): string {
  return error instanceof Error && error.message ? error.message : String(error)
}
