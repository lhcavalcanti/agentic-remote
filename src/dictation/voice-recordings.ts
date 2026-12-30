import { useSyncExternalStore } from 'react'
import type { AudioOwnerPin } from '../../shared/audio-owners'
import type { AudioTranscription } from '../../shared/contracts'
import { DICTATION_LIMITS } from '../../shared/dictation'
import { SubmissionError } from '../../shared/submission-error'
import { transcribeAudio } from '../api'
import type { PlacedWords } from './draft-span'
import { browserRecordingStore, type RecordingStore, type StoredRecording } from './recording-store'
import { wavFiles } from './wav'

/** The target of what is said to Oracle; a session's is its key. */
export const ORACLE_TARGET = 'oracle'
/** 16 kHz mono PCM16, as live dictation captures it. */
export const PCM = 'audio/pcm'

const BATCH_SAMPLES = 2 * DICTATION_LIMITS.sampleRate
const MAX_SAMPLES = DICTATION_LIMITS.maxDurationMs / 1_000 * DICTATION_LIMITS.sampleRate
const KEPT_MS = 24 * 60 * 60_000
const RETRY_DELAYS_MS = [2_000, 5_000, 15_000, 30_000]

/** A recording whose text did not come the usual way. */
export interface PendingRecording {
  id: string
  target: string
  state: 'transcribing' | 'failed'
  /** Left by a page that ended before its text came. */
  found: boolean
  placed?: PlacedWords
  /** All that was said, once it is known. */
  transcript?: string
  error?: string
}

interface Deps {
  store: RecordingStore
  transcribe(file: File, owner?: AudioOwnerPin): Promise<AudioTranscription>
}

interface Entry {
  recording: StoredRecording
  parts: Array<ArrayBuffer | Blob>
  /** What its files said so far, in order. */
  said: string[]
  release(): void
}

/** What is being said, kept until its text is in a draft. */
export class VoiceRecording {
  #recording: StoredRecording
  readonly #store: RecordingStore
  readonly #release: () => void
  readonly #recover: (entry: Entry, error: unknown) => void
  #parts: Array<ArrayBuffer | Blob> = []
  #batch: Int16Array[] = []
  #batchSamples = 0
  #samples = 0
  #saved = false
  #saving: Promise<void> = Promise.resolve()
  #ended = false

  constructor(
    recording: StoredRecording,
    store: RecordingStore,
    release: () => void,
    recover: (entry: Entry, error: unknown) => void,
  ) {
    this.#recording = recording
    this.#store = store
    this.#release = release
    this.#recover = recover
  }

  get heard(): boolean {
    return this.#parts.length > 0 || this.#batch.length > 0
  }

  append(audio: Int16Array | Blob): void {
    if (this.#ended) return
    if (audio instanceof Blob) {
      this.#keep(audio)
      return
    }
    this.#samples += audio.length
    if (this.#samples > MAX_SAMPLES) return
    this.#batch.push(audio)
    this.#batchSamples += audio.length
    if (this.#batchSamples >= BATCH_SAMPLES) this.flush()
  }

  /** Stores what has not been stored yet. */
  flush(): void {
    if (this.#batch.length === 0) return
    const samples = new Int16Array(this.#batchSamples)
    let at = 0
    for (const frame of this.#batch) {
      samples.set(frame, at)
      at += frame.length
    }
    this.#batch = []
    this.#batchSamples = 0
    this.#keep(samples.buffer)
  }

  /** The words of it that are now in the draft. */
  place(placed: PlacedWords): void {
    if (this.#ended) return
    this.#recording = { ...this.#recording, placed }
    if (this.#saved) this.#store.place(this.#recording.id, placed)
  }

  /** Its text is in the draft, or the person let it go. */
  drop(): void {
    if (this.#ended) return
    this.#ended = true
    this.#parts = []
    this.#batch = []
    const { id } = this.#recording
    void this.#saving
      .then(() => this.#saved ? this.#store.remove(id) : undefined)
      .catch(() => undefined)
      .then(this.#release)
  }

  /** Its page is going away; the next one finds it. */
  letGo(): void {
    if (this.#ended) return
    this.flush()
    this.#ended = true
    void this.#saving.then(this.#release)
  }

  /**
   * Has all of it transcribed, after `error` if that was tried already.
   * False when there is nothing in it to transcribe.
   */
  recover(error?: unknown): boolean {
    if (this.#ended) return false
    if (!this.heard || nothingSaid(error)) {
      this.drop()
      return false
    }
    this.flush()
    this.#ended = true
    this.#recover({ recording: this.#recording, parts: this.#parts, said: [], release: this.#release }, error)
    return true
  }

  #keep(part: ArrayBuffer | Blob): void {
    this.#parts.push(part)
    if (!this.#saved) {
      this.#saved = true
      this.#save((recording) => this.#store.put(recording))
    }
    this.#save(async ({ id }) => this.#store.append(id, part instanceof Blob ? await part.arrayBuffer() : part))
  }

  /** Storage that is full or missing leaves what is in memory. */
  #save(work: (recording: StoredRecording) => Promise<void>): void {
    const recording = this.#recording
    this.#saving = this.#saving.then(() => work(recording)).catch(() => undefined)
  }
}

/** The recordings of this page, and those a page before it left behind. */
export class VoiceRecordings {
  readonly #deps: Deps
  readonly #entries = new Map<string, Entry>()
  readonly #listeners = new Set<() => void>()
  #pending: readonly PendingRecording[] = []
  #work: Promise<void> = Promise.resolve()

  constructor(deps: Deps) {
    this.#deps = deps
  }

  begin({ target, owner, type }: { target: string; owner?: AudioOwnerPin; type: string }): VoiceRecording {
    const id = Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, '0')).join('')
    let release!: () => void
    const ended = new Promise<void>((resolve) => { release = resolve })
    void navigator.locks?.request(lockName(id), () => ended).catch(() => undefined)
    return new VoiceRecording(
      { id, target, startedAt: Date.now(), ...(owner ? { owner } : {}), type },
      this.#deps.store,
      release,
      (entry, error) => this.#add(entry, false, error),
    )
  }

  readonly subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener)
    return () => this.#listeners.delete(listener)
  }

  readonly snapshot = (): readonly PendingRecording[] => this.#pending

  /** Recovers what a page before this one left, unless another tab has it. */
  async recoverLeft(): Promise<void> {
    const { store } = this.#deps
    for (const recording of await store.list().catch(() => [])) {
      if (this.#entries.has(recording.id)) continue
      const release = await claim(recording.id)
      if (!release) continue
      try {
        const parts = await store.parts(recording.id)
        if (parts.length > 0 && Date.now() - recording.startedAt <= KEPT_MS) {
          this.#add({ recording, parts, said: [], release }, true)
          continue
        }
        await store.remove(recording.id)
      } catch {
        // Unreadable now; the next page tries again.
      }
      release()
    }
  }

  retry(id: string): void {
    const entry = this.#entries.get(id)
    if (!entry || this.#pending.find((pending) => pending.id === id)?.state !== 'failed') return
    this.#change(id, { state: 'transcribing', error: undefined })
    this.#queue(entry)
  }

  /** Its text is in the draft, or the person let it go. */
  finish(id: string): void {
    const entry = this.#entries.get(id)
    if (!entry) return
    this.#entries.delete(id)
    this.#show(this.#pending.filter((pending) => pending.id !== id))
    void this.#deps.store.remove(id).catch(() => undefined).then(entry.release)
  }

  #add(entry: Entry, found: boolean, error?: unknown): void {
    const { id, target, placed } = entry.recording
    this.#entries.set(id, entry)
    this.#show([...this.#pending, { id, target, state: 'transcribing', found, ...(placed ? { placed } : {}) }])
    this.#queue(entry, error)
  }

  /** One at a time: the computer that transcribes takes no more than two. */
  #queue(entry: Entry, error?: unknown): void {
    this.#work = this.#work.then(() => this.#transcribe(entry, error))
  }

  async #transcribe({ recording: { id, owner, type }, parts, said }: Entry, error?: unknown): Promise<void> {
    const files = type === PCM
      ? wavFiles(parts as ArrayBuffer[])
      : [new File(parts, `recording.${type.includes('mp4') ? 'm4a' : 'webm'}`, { type })]
    let failure = error
    for (let attempt = 0; this.#entries.has(id); attempt += 1) {
      if (failure === undefined) {
        await visible()
        try {
          while (said.length < files.length) said.push(await this.#hear(files[said.length], owner))
          const transcript = said.filter(Boolean).join(' ')
          if (transcript) this.#change(id, { transcript })
          else this.finish(id)
          return
        } catch (caught) {
          failure = caught
        }
      }
      if (attempt === RETRY_DELAYS_MS.length || !worthAnotherTry(failure)) {
        this.#change(id, { state: 'failed', error: failure instanceof Error ? failure.message : String(failure) })
        return
      }
      await new Promise((resolve) => { setTimeout(resolve, RETRY_DELAYS_MS[attempt]) })
      failure = undefined
    }
  }

  async #hear(file: File, owner: AudioOwnerPin | undefined): Promise<string> {
    try {
      return (await this.#deps.transcribe(file, owner)).transcript.trim()
    } catch (error) {
      if (nothingSaid(error)) return ''
      throw error
    }
  }

  #change(id: string, change: Partial<PendingRecording>): void {
    this.#show(this.#pending.map((pending) => pending.id === id ? { ...pending, ...change } : pending))
  }

  #show(pending: readonly PendingRecording[]): void {
    this.#pending = pending
    for (const listener of [...this.#listeners]) listener()
  }
}

export const voiceRecordings = new VoiceRecordings({
  store: browserRecordingStore,
  transcribe: (file, owner) => transcribeAudio(file, owner),
})

/** The recordings whose text did not come yet, or waits to be put in a draft. */
export function usePendingRecordings(): readonly PendingRecording[] {
  return useSyncExternalStore(voiceRecordings.subscribe, voiceRecordings.snapshot)
}

function lockName(id: string): string {
  return `agentic-remote.voice-recording.${id}`
}

/** Takes over a recording no tab has, until the returned function is called. */
function claim(id: string): Promise<(() => void) | undefined> {
  if (!navigator.locks) return Promise.resolve(() => undefined)
  return new Promise((resolve) => {
    navigator.locks.request(lockName(id), { ifAvailable: true }, (lock) => {
      if (!lock) {
        resolve(undefined)
        return undefined
      }
      return new Promise<void>((release) => { resolve(() => release()) })
    }).catch(() => resolve(undefined))
  })
}

function visible(): Promise<void> {
  if (document.visibilityState !== 'hidden') return Promise.resolve()
  return new Promise((resolve) => {
    const changed = () => {
      if (document.visibilityState === 'hidden') return
      document.removeEventListener('visibilitychange', changed)
      resolve()
    }
    document.addEventListener('visibilitychange', changed)
  })
}

function nothingSaid(error: unknown): boolean {
  return error instanceof SubmissionError && error.statusCode === 422
}

/** No answer, a busy computer, or a hub in trouble; anything else would be refused again. */
function worthAnotherTry(error: unknown): boolean {
  return !(error instanceof SubmissionError) || error.statusCode === 429 || error.statusCode >= 500
}
