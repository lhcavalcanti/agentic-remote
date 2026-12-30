// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SubmissionError } from '../../shared/submission-error'
import type { AudioTranscription } from '../../shared/contracts'
import type { AudioOwnerPin } from '../../shared/audio-owners'
import type { RecordingStore, StoredRecording } from './recording-store'
import { PCM, VoiceRecordings } from './voice-recordings'

const owner = { computerId: 'voice', lifecycleGeneration: 'pairing-1' }
const HOUR = 60 * 60_000

function memoryStore(broken = false) {
  const recordings = new Map<string, StoredRecording>()
  const parts = new Map<string, ArrayBuffer[]>()
  const refuse = () => { if (broken) throw new DOMException('full', 'QuotaExceededError') }
  const store: RecordingStore = {
    list: async () => { refuse(); return [...recordings.values()] },
    parts: async (id) => parts.get(id) ?? [],
    put: async (recording) => { refuse(); recordings.set(recording.id, recording) },
    place: (id, placed) => { recordings.set(id, { ...recordings.get(id)!, placed }) },
    append: async (id, part) => { refuse(); parts.set(id, [...parts.get(id) ?? [], part]) },
    remove: async (id) => { recordings.delete(id); parts.delete(id) },
  }
  return { store, recordings, parts }
}

/** The browser's Web Locks, shared by the "tabs" of one test. */
function webLocks() {
  const held = new Set<string>()
  return {
    held,
    request: async (name: string, options: unknown, callback?: (lock: unknown) => unknown) => {
      const work = (callback ?? options) as (lock: unknown) => unknown
      if (held.has(name) && callback) return work(null)
      held.add(name)
      try { return await work({ name }) } finally { held.delete(name) }
    },
  }
}

const seconds = (count: number, value = 100) => new Int16Array(16_000 * count).fill(value)

describe('voice recordings', () => {
  let visibility: DocumentVisibilityState
  let kept: ReturnType<typeof memoryStore>
  const transcribe = vi.fn(async (_file: File, _owner?: AudioOwnerPin) => ({ transcript: ' all of it ' } as AudioTranscription))
  const settled = () => vi.advanceTimersByTimeAsync(0)
  const tab = (store = kept.store) => new VoiceRecordings({ store, transcribe })
  const begin = (recordings: VoiceRecordings, type = PCM) => recordings.begin({ target: 'studio:one', owner, type })

  beforeEach(() => {
    vi.useFakeTimers({ now: new Date('2026-12-30T10:00:00Z') })
    visibility = 'visible'
    vi.spyOn(document, 'visibilityState', 'get').mockImplementation(() => visibility)
    Object.defineProperty(navigator, 'locks', { configurable: true, value: webLocks() })
    transcribe.mockReset().mockResolvedValue({ transcript: ' all of it ' } as AudioTranscription)
    kept = memoryStore()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
    Reflect.deleteProperty(navigator, 'locks')
  })

  it('stores what is said in batches of two seconds, and the rest when asked', async () => {
    const recording = begin(tab())
    for (let frame = 0; frame < 25; frame += 1) recording.append(new Int16Array(1_600).fill(frame))
    await settled()
    const [stored] = [...kept.recordings.values()]
    expect(stored).toEqual({ id: expect.any(String), target: 'studio:one', owner, type: PCM, startedAt: Date.now() })
    expect(kept.parts.get(stored.id)!.map((part) => part.byteLength)).toEqual([64_000])
    recording.flush()
    await settled()
    expect(kept.parts.get(stored.id)!.map((part) => part.byteLength)).toEqual([64_000, 16_000])
  })

  it('deletes a recording whose text arrived, and stores nothing more of it', async () => {
    const recordings = tab()
    const recording = begin(recordings)
    recording.append(seconds(2))
    recording.drop()
    recording.append(seconds(2))
    await settled()
    expect(kept.recordings.size + kept.parts.size).toBe(0)
    expect(recordings.snapshot()).toEqual([])
    expect((navigator.locks as unknown as ReturnType<typeof webLocks>).held.size).toBe(0)
  })

  it('transcribes all of it when its text did not arrive, and deletes it once that is in the draft', async () => {
    const recordings = tab()
    const recording = begin(recordings)
    const listener = vi.fn()
    recordings.subscribe(listener)
    recording.append(seconds(2))
    recording.append(new Int16Array(800))
    recording.place({ text: 'all', start: 3, length: 6 })
    expect(recording.recover()).toBe(true)
    expect(recordings.snapshot()).toEqual([expect.objectContaining({ target: 'studio:one', state: 'transcribing', found: false })])
    await settled()
    const [file, pinned] = transcribe.mock.calls[0]
    expect(file.size).toBe(44 + 64_000 + 1_600)
    expect(pinned).toEqual(owner)
    const [done] = recordings.snapshot()
    expect(done).toMatchObject({ transcript: 'all of it', placed: { text: 'all', start: 3, length: 6 } })
    expect(listener).toHaveBeenCalled()
    expect(kept.recordings.size).toBe(1)
    recordings.finish(done.id)
    await settled()
    expect(recordings.snapshot()).toEqual([])
    expect(kept.recordings.size + kept.parts.size).toBe(0)
  })

  it('notes the words in the draft at once, as the draft is saved', async () => {
    const recording = begin(tab())
    recording.place({ text: 'all', start: 0, length: 3 })
    recording.append(seconds(2))
    await settled()
    const words = () => [...kept.recordings.values()].map(({ placed }) => placed?.text)
    expect(words()).toEqual(['all'])
    // A page can end right after, before anything that waits.
    recording.place({ text: 'all of', start: 0, length: 6 })
    expect(words()).toEqual(['all of'])
  })

  it('has nothing to recover when nothing was heard', () => {
    const recordings = tab()
    expect(begin(recordings).recover()).toBe(false)
    expect(recordings.snapshot()).toEqual([])
  })

  it('waits for the page to be visible, and tries again while the hub does not answer', async () => {
    visibility = 'hidden'
    transcribe.mockRejectedValueOnce(new TypeError('Load failed'))
      .mockRejectedValueOnce(new SubmissionError('The gateway could not reach Agentic Remote (502).', 502))
    const recordings = tab()
    const recording = begin(recordings)
    recording.append(seconds(1))
    recording.recover()
    await vi.advanceTimersByTimeAsync(HOUR)
    expect(transcribe).not.toHaveBeenCalled()
    visibility = 'visible'
    document.dispatchEvent(new Event('visibilitychange'))
    await settled()
    expect(transcribe).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(2_000)
    expect(transcribe).toHaveBeenCalledTimes(2)
    await vi.advanceTimersByTimeAsync(5_000)
    expect(recordings.snapshot()).toEqual([expect.objectContaining({ transcript: 'all of it' })])
  })

  it('keeps the audio when it still fails, for Try again or Discard', async () => {
    transcribe.mockRejectedValue(new TypeError('Load failed'))
    const recordings = tab()
    const recording = begin(recordings)
    recording.append(seconds(1))
    recording.recover()
    await vi.advanceTimersByTimeAsync(5 * 60_000)
    expect(transcribe).toHaveBeenCalledTimes(5)
    const [failed] = recordings.snapshot()
    expect(failed).toMatchObject({ state: 'failed', error: 'Load failed' })
    expect(kept.recordings.size).toBe(1)

    transcribe.mockResolvedValueOnce({ transcript: 'got it' } as AudioTranscription)
    recordings.retry(failed.id)
    expect(recordings.snapshot()).toEqual([expect.objectContaining({ state: 'transcribing', error: undefined })])
    await settled()
    expect(recordings.snapshot()).toEqual([expect.objectContaining({ transcript: 'got it' })])

    const other = begin(recordings)
    other.append(seconds(1))
    other.recover(new SubmissionError('The transcription computer changed.', 409))
    await settled()
    // Asking again would be refused the same way.
    const refused = recordings.snapshot()[1]
    expect(refused).toMatchObject({ state: 'failed', error: 'The transcription computer changed.' })
    recordings.finish(refused.id)
    await settled()
    expect([...kept.recordings.keys()]).toEqual([failed.id])
  })

  it('does not send again what was transcribed before a part of it failed', async () => {
    transcribe.mockResolvedValueOnce({ transcript: 'first five minutes' } as AudioTranscription)
      .mockRejectedValueOnce(new TypeError('Load failed'))
      .mockResolvedValueOnce({ transcript: 'and the end' } as AudioTranscription)
    const recordings = tab()
    const recording = begin(recordings)
    for (let minute = 0; minute < 6; minute += 1) recording.append(seconds(60))
    recording.recover()
    await vi.advanceTimersByTimeAsync(2_000)
    expect(transcribe).toHaveBeenCalledTimes(3)
    expect(recordings.snapshot()[0].transcript).toBe('first five minutes and the end')
  })

  it('lets go of a recording in which nothing was said', async () => {
    transcribe.mockRejectedValue(new SubmissionError('No speech was detected in the recording', 422))
    const recordings = tab()
    const recording = begin(recordings)
    recording.append(seconds(1, 0))
    recording.recover()
    await settled()
    expect(recordings.snapshot()).toEqual([])
    expect(kept.recordings.size).toBe(0)

    // An upload already told its person so.
    const upload = begin(recordings, 'audio/webm')
    upload.append(new Blob(['quiet']))
    expect(upload.recover(new SubmissionError('No speech was detected in the recording', 422))).toBe(false)
  })

  it('goes on without storage, as before', async () => {
    kept = memoryStore(true)
    const recordings = tab()
    await recordings.recoverLeft()
    const recording = begin(recordings)
    recording.append(seconds(2))
    recording.append(seconds(2))
    recording.recover()
    await settled()
    expect(transcribe.mock.calls[0][0].size).toBe(44 + 128_000)
    expect(recordings.snapshot()).toEqual([expect.objectContaining({ transcript: 'all of it' })])
  })

  describe('left by a page that ended', () => {
    const left = (id: string, change: Partial<StoredRecording> = {}, parts = [seconds(1).buffer as ArrayBuffer]) => {
      kept.recordings.set(id, { id, target: 'studio:one', startedAt: Date.now() - HOUR, owner, type: PCM, ...change })
      kept.parts.set(id, parts)
    }

    it('is transcribed with the pairing and format it was recorded with', async () => {
      const placed = { text: 'so far', start: 0, length: 6 }
      left('dictated', { placed })
      left('recorded', { target: 'oracle', type: 'audio/mp4' }, [new Uint8Array([1, 2]).buffer, new Uint8Array([3]).buffer])
      const recordings = tab()
      await recordings.recoverLeft()
      await settled()
      expect(recordings.snapshot()).toEqual([
        expect.objectContaining({ id: 'dictated', found: true, placed, transcript: 'all of it' }),
        expect.objectContaining({ id: 'recorded', target: 'oracle', found: true, transcript: 'all of it' }),
      ])
      expect(transcribe.mock.calls.map(([file, pinned]) => [file.name, file.type, file.size, pinned])).toEqual([
        ['recording.wav', 'audio/wav', 44 + 32_000, owner],
        ['recording.m4a', 'audio/mp4', 3, owner],
      ])
    })

    it('is deleted once it is a day old, or holds no sound', async () => {
      left('old', { startedAt: Date.now() - 24 * HOUR - 1 })
      left('empty', {}, [])
      const recordings = tab()
      await recordings.recoverLeft()
      expect(kept.recordings.size).toBe(0)
      expect(transcribe).not.toHaveBeenCalled()
    })

    it('is left to the tab that has it', async () => {
      const first = tab()
      begin(first).append(seconds(2))
      await settled()
      const second = tab()
      await second.recoverLeft()
      expect(second.snapshot()).toEqual([])
      expect(kept.recordings.size).toBe(1)

      left('found')
      const third = tab()
      await Promise.all([second.recoverLeft(), third.recoverLeft()])
      await settled()
      expect([...second.snapshot(), ...third.snapshot()].map(({ id }) => id)).toEqual(['found'])
      expect(transcribe).toHaveBeenCalledOnce()
    })

    it('stays for the next page when its own goes away', async () => {
      const recording = begin(tab())
      recording.append(new Int16Array(800))
      recording.letGo()
      await settled()
      const next = tab()
      await next.recoverLeft()
      await settled()
      expect(next.snapshot()).toEqual([expect.objectContaining({ found: true, transcript: 'all of it' })])
    })
  })
})
