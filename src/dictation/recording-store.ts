import type { AudioOwnerPin } from '../../shared/audio-owners'
import type { PlacedWords } from './draft-span'

export interface StoredRecording {
  id: string
  /** The session, by its key, or Oracle that it was said to. */
  target: string
  startedAt: number
  /** The transcription pairing it was made for. */
  owner?: AudioOwnerPin
  type: string
  /** The words of it that are in the draft. */
  placed?: PlacedWords
}

/** Where recordings rest until their text is in a draft. */
export interface RecordingStore {
  list(): Promise<StoredRecording[]>
  /** The sound of one recording, in order. */
  parts(id: string): Promise<ArrayBuffer[]>
  put(recording: StoredRecording): Promise<void>
  /** Notes the words of a stored recording that are in the draft now, before it returns. */
  place(id: string, placed: PlacedWords): void
  append(id: string, part: ArrayBuffer): Promise<void>
  remove(id: string): Promise<void>
}

const RECORDINGS = 'recordings'
const PARTS = 'parts'
/** Beside the drafts, so that a page ended at any moment leaves both or neither. */
const PLACED_KEY = 'agentic-remote:dictated-words:'

let opening: Promise<IDBDatabase> | undefined

function database(): Promise<IDBDatabase> {
  opening ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('agentic-remote-voice', 1)
    request.onupgradeneeded = () => {
      request.result.createObjectStore(RECORDINGS, { keyPath: 'id' })
      request.result.createObjectStore(PARTS, { autoIncrement: true }).createIndex('recording', 'recording')
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
  return opening
}

async function attempt<T>(mode: IDBTransactionMode, work: (transaction: IDBTransaction) => IDBRequest<T> | undefined): Promise<T> {
  const open = await database()
  return new Promise<T>((resolve, reject) => {
    const transaction = open.transaction([RECORDINGS, PARTS], mode)
    const request = work(transaction)
    transaction.oncomplete = () => resolve(request?.result as T)
    transaction.onabort = () => reject(transaction.error)
  })
}

async function run<T>(mode: IDBTransactionMode, work: (transaction: IDBTransaction) => IDBRequest<T> | undefined): Promise<T> {
  try {
    return await attempt(mode, work)
  } catch {
    // An iPhone can drop the database of a page that was in the background.
    opening = undefined
    return attempt(mode, work)
  }
}

function placedWords(id: string): PlacedWords | undefined {
  try {
    return JSON.parse(localStorage.getItem(PLACED_KEY + id) ?? 'null') ?? undefined
  } catch {
    return undefined
  }
}

export const browserRecordingStore: RecordingStore = {
  list: async () => {
    const recordings = await run<StoredRecording[]>('readonly', (transaction) => transaction.objectStore(RECORDINGS).getAll())
    return recordings.map((recording) => {
      const placed = placedWords(recording.id)
      return placed ? { ...recording, placed } : recording
    })
  },
  parts: async (id) => {
    const parts = await run<Array<{ data: ArrayBuffer }>>('readonly', (transaction) =>
      transaction.objectStore(PARTS).index('recording').getAll(id))
    return parts.map(({ data }) => data)
  },
  put: async (recording) => {
    await run('readwrite', (transaction) => transaction.objectStore(RECORDINGS).put(recording))
  },
  place: (id, placed) => {
    try {
      localStorage.setItem(PLACED_KEY + id, JSON.stringify(placed))
    } catch {
      // Full or blocked, as the draft beside it then is.
    }
  },
  append: async (id, data) => {
    await run('readwrite', (transaction) => transaction.objectStore(PARTS).add({ recording: id, data }))
  },
  remove: async (id) => {
    await run<void>('readwrite', (transaction) => {
      transaction.objectStore(RECORDINGS).delete(id)
      const parts = transaction.objectStore(PARTS)
      parts.index('recording').getAllKeys(id).onsuccess = (event) => {
        for (const key of (event.target as IDBRequest<IDBValidKey[]>).result) parts.delete(key)
      }
      return undefined
    })
    localStorage.removeItem(PLACED_KEY + id)
  },
}
