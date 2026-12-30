import { NO_SPEECH } from '../../shared/audio-owners'
import { SubmissionError } from '../../shared/submission-error'
import { getTranscriptionOwner, transcribeAudio } from '../api'
import { muLaw, wavFile } from './wav'

/** Where what is said to Oracle belongs; what is said to a session belongs to its key. */
export const ORACLE = 'oracle'
/** Dispatched on the window when this tab or another leaves, reads, or discards a recording. */
export const RECORDINGS_CHANGED = 'agentic-remote:recordings-changed'
/** The message box says itself that it could not be saved; this is right after a reload as well. */
export const UNSAVED = 'Check whether the message has its text.'
const PLACED = 'Its text is in the message. This browser could not delete the recording.'
export const UNDELETED = 'This browser could not delete it.'
const KEPT_MS = 24 * 60 * 60_000
const LOCK = 'agentic-remote.recording.'

/** Where a recording belongs: Oracle, or a session's key with the pairing its computer had, where that is known. */
export interface Origin {
  target: string
  generation?: string
}

export interface Recording extends Origin {
  id: string
  startedAt: number
  type: string
  /** Its parts so far: each holds a second, under the key [id, second]. */
  seconds: number
  /** Why its text did not come, where something said so. */
  reason?: string
}

export interface KeptAudio {
  /** Takes 100 ms of live dictation, or a second of a recorder. */
  append(audio: Int16Array | Blob): void
  /**
   * It was cancelled, or its text is in a saved draft (`placed`): its audio is
   * deleted. Whichever of this and `leave` is first counts.
   */
  end(placed?: boolean): void
  /**
   * It did not, so its audio waits with the reason, unless nothing was said in
   * it. Resolves to whether its row now says why, so that nothing else has to.
   */
  leave(failure?: unknown): Promise<boolean>
}

/** The rows on screen: whether each would show what is left of an origin now. */
export const rows = new Set<(origin: Origin) => boolean>()

let opening: Promise<IDBDatabase> | undefined

function database(): Promise<IDBDatabase> {
  opening ??= new Promise((resolve, reject) => {
    const request = indexedDB.open('agentic-remote-recordings', 1)
    request.onupgradeneeded = () => {
      request.result.createObjectStore('recordings', { keyPath: 'id' })
      request.result.createObjectStore('parts')
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
  return opening
}

async function run<T>(work: (recordings: IDBObjectStore, parts: IDBObjectStore) => IDBRequest<T>, again = true): Promise<T> {
  try {
    const transaction = (await database()).transaction(['recordings', 'parts'], 'readwrite')
    const request = work(transaction.objectStore('recordings'), transaction.objectStore('parts'))
    return await new Promise((resolve, reject) => {
      transaction.oncomplete = () => resolve(request.result)
      transaction.onabort = () => reject(transaction.error)
    })
  } catch (error) {
    // An iPhone can drop the database of a page that was in the background.
    opening = undefined
    if (again) return run(work, false)
    throw error
  }
}

const partsOf = (id: string) => IDBKeyRange.bound([id], [id, []])
const remove = (id: string) => run((recordings, parts) => {
  parts.delete(partsOf(id))
  return recordings.delete(id)
})

export const reasonOf = (failure: unknown) => failure instanceof Error ? failure.message : String(failure)

const supported = () => Boolean(globalThis.navigator?.locks && globalThis.indexedDB)
const tabs = supported() ? new BroadcastChannel(RECORDINGS_CHANGED) : undefined
const lookAgain = () => { window.dispatchEvent(new Event(RECORDINGS_CHANGED)) }
tabs?.addEventListener('message', lookAgain)
const changed = () => {
  lookAgain()
  tabs?.postMessage(null)
}

/** Stores what is being said a second at a time, under a lock that says it is live. */
export function keepAudio(origin: Origin, type = 'audio/wav'): KeptAudio {
  if (!supported()) return { append() {}, end() {}, leave: async () => false }
  const recording: Recording = { ...origin, id: crypto.randomUUID(), startedAt: Date.now(), type, seconds: 0 }
  let release!: () => void
  const over = new Promise<void>((resolve) => { release = resolve })
  // Until its lock is gone it counts as live, so only then is it announced.
  void navigator.locks.request(LOCK + recording.id, () => over).then(changed)
  let ended = false
  let frames: Uint8Array<ArrayBuffer>[] = []
  // Each part waits for the one before it, and none follows one that failed.
  let stored: Promise<unknown> = Promise.resolve()
  const store = (part: Blob) => {
    stored = stored.then(async () => {
      const data = await part.arrayBuffer()
      const seconds = recording.seconds + 1
      await run((recordings, parts) => {
        parts.put(data, [recording.id, seconds])
        return recordings.put({ ...recording, seconds })
      })
      recording.seconds = seconds
      // From now on every tab waits for its lock.
      if (recording.seconds === 1) changed()
    })
    stored.catch(() => undefined)
  }
  const flush = () => { if (frames.length > 0) store(new Blob(frames.splice(0))) }
  const explain = (reason: string) => run((recordings) => recordings.put({ ...recording, reason }))
  const finish = async (forget: boolean, failure?: unknown, undeleted = UNDELETED) => {
    if (ended) return false
    flush()
    ended = true
    const says = await stored.then(async () => {
      if (forget || failure === undefined || recording.seconds === 0) return false
      await explain(reasonOf(failure))
      return [...rows].some((takes) => takes(origin))
    }).catch(() => false)
    // With nothing stored there is nothing to delete, nor to say why.
    if (forget && recording.seconds > 0) await remove(recording.id).catch(() => explain(undeleted)).catch(() => undefined)
    release()
    return says
  }
  return {
    append(audio) {
      if (ended) return
      if (audio instanceof Blob) return store(audio)
      if (frames.push(muLaw(audio)) === 10) flush()
    },
    end: (placed) => void finish(true, undefined, placed ? PLACED : UNDELETED),
    leave: (failure) => finish(failure instanceof SubmissionError && failure.code === NO_SPEECH, failure),
  }
}

/** The recordings left on this device, the oldest first. One a day old is deleted. */
export async function unfinishedRecordings(): Promise<Recording[]> {
  if (!supported()) return []
  // The locks before and after: one may begin or end while the list is read.
  const locks = async () => (await navigator.locks.query()).held?.flatMap(({ name, mode }) => mode === 'exclusive' ? name : []) ?? []
  const before = await locks()
  const all = await run<Recording[]>((recordings) => recordings.getAll())
  const live = new Set([...before, ...await locks()])
  const left = all.filter(({ id }) => !live.has(LOCK + id))
  // The others are looked at again once their lock is gone, also when the tab that held it was closed.
  for (const { id } of all) if (live.has(LOCK + id)) void navigator.locks.request(LOCK + id, { mode: 'shared' }, lookAgain)
  const expired = left.filter(({ startedAt }) => Date.now() - startedAt >= KEPT_MS)
  // One that cannot be deleted now is tried again the next time.
  await Promise.all(expired.map(({ id }) => remove(id).catch(() => undefined)))
  return left.filter((recording) => !expired.includes(recording)).sort((one, other) => one.startedAt - other.startedAt)
}

/** Has a recording transcribed, and deletes it once `place` has put its text in a saved draft; else it keeps the reason. */
export async function finishRecording(recording: Recording, place: (text: string, origin: Origin) => boolean): Promise<void> {
  const { id, type } = recording
  await navigator.locks.request(LOCK + id, { ifAvailable: true }, async (lock) => {
    // Another tab is getting its text, got it, or discarded it.
    const parts = lock ? await run<ArrayBuffer[]>((_, all) => all.getAll(partsOf(id))) : []
    if (parts.length === 0) return
    changed()
    try {
      const file = type === 'audio/wav' ? wavFile(parts)
        : new File(parts, `recording.${type.includes('mp4') ? 'm4a' : 'webm'}`, { type })
      const { transcript } = await transcribeAudio(file, await getTranscriptionOwner())
      if (!place(transcript.trim(), recording)) throw new Error('This browser could not save the text.')
      await remove(id).catch(() => { throw new Error(PLACED) })
    } catch (failure) {
      await run((recordings) => recordings.put({ ...recording, reason: reasonOf(failure) })).catch(() => { throw failure })
    }
  }).finally(changed)
}

export async function discardRecording(id: string): Promise<void> {
  await navigator.locks.request(LOCK + id, { ifAvailable: true }, (lock) => lock ? remove(id) : undefined)
  changed()
}

/** Deletes the audio of sessions that went with their computer: of one being made or read, once that is over. */
export async function discardRecordings(belongs: (target: string) => boolean): Promise<void> {
  if (!supported()) return
  for (const { id, target } of await run<Recording[]>((recordings) => recordings.getAll())) {
    if (belongs(target)) void navigator.locks.request(LOCK + id, () => remove(id)).then(changed, changed)
  }
}
