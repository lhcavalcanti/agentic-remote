// @vitest-environment jsdom
import { StrictMode } from 'react'
import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getTranscriptionOwner, transcribeAudio } from './api'
import { createPcmCapture } from './dictation/capture'
import { keepAudio } from './dictation/kept-audio'
import { openMicrophone } from './microphone'
import { recordingDuration, useVoiceRecorder } from './voice-recorder'

vi.mock('./api', () => ({ getTranscriptionOwner: vi.fn(), transcribeAudio: vi.fn() }))
vi.mock('./dictation/kept-audio', async (importOriginal) => ({
  ...await importOriginal<typeof import('./dictation/kept-audio')>(), keepAudio: vi.fn(),
}))

const originalOwner = { computerId: 'original-voice', lifecycleGeneration: 'old-pairing' }

class FakeRecorder extends EventTarget {
  static isTypeSupported = (type: string) => type === 'audio/mp4'
  static last: FakeRecorder | undefined
  state: 'inactive' | 'recording' = 'inactive'
  readonly mimeType: string
  constructor(_stream: unknown, options?: { mimeType?: string }) {
    super()
    this.mimeType = options?.mimeType ?? ''
    FakeRecorder.last = this
  }
  start() {
    this.state = 'recording'
  }
  stop() {
    this.state = 'inactive'
    this.dispatchEvent(Object.assign(new Event('dataavailable'), { data: new Blob(['audio'], { type: 'audio/mp4' }) }))
    this.dispatchEvent(new Event('stop'))
  }
}

describe('useVoiceRecorder', () => {
  let track: { stop: ReturnType<typeof vi.fn> }
  /** Told what became of the audio; only the first counts. */
  const became = vi.fn()
  const kept = { append: vi.fn(), end: () => became('end'), leave: async (...failure: unknown[]) => { became('leave', ...failure); return rowSays } }
  let rowSays = false

  beforeEach(() => {
    FakeRecorder.last = undefined
    vi.useFakeTimers()
    track = { stop: vi.fn() }
    vi.stubGlobal('MediaRecorder', FakeRecorder)
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia: vi.fn(async () => ({ getTracks: () => [track] })) },
    })
    // A browser that keeps the permission, so a recording that ends lets its microphone go.
    Object.defineProperty(navigator, 'permissions', { configurable: true, value: { query: async () => ({ state: 'granted' }) } })
    vi.mocked(getTranscriptionOwner).mockReset().mockResolvedValue(originalOwner)
    vi.mocked(transcribeAudio).mockReset()
    kept.append.mockReset()
    became.mockReset()
    rowSays = false
    vi.mocked(keepAudio).mockReset().mockReturnValue(kept)
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
    Reflect.deleteProperty(navigator, 'mediaDevices')
    Reflect.deleteProperty(navigator, 'permissions')
    Reflect.deleteProperty(navigator, 'wakeLock')
  })

  it('counts the time recorded and stops by itself at 15 minutes', async () => {
    vi.mocked(transcribeAudio).mockResolvedValue({ transcript: ' long note ' } as Awaited<ReturnType<typeof transcribeAudio>>)
    const onTranscript = vi.fn()
    const { result } = renderHook(() => useVoiceRecorder({ onTranscript, onError: vi.fn() }))
    await act(() => result.current.start())
    expect(result.current.recording).toBe(true)
    vi.mocked(getTranscriptionOwner).mockResolvedValue({ computerId: 'new-voice', lifecycleGeneration: 'new-pairing' })
    act(() => vi.advanceTimersByTime(65_000))
    expect(recordingDuration(result.current.seconds)).toBe('1:05')
    await act(async () => {
      vi.advanceTimersByTime(14 * 60_000)
    })
    expect(result.current.recording).toBe(false)
    expect(FakeRecorder.last?.state).toBe('inactive')
    expect(track.stop).toHaveBeenCalled()
    await act(async () => undefined)
    expect(transcribeAudio).toHaveBeenCalledWith(expect.objectContaining({ name: 'recording.m4a', type: 'audio/mp4' }), originalOwner)
    expect(getTranscriptionOwner).toHaveBeenCalledOnce()
    expect(onTranscript).toHaveBeenCalledWith('long note')
  })

  it('releases the microphone when the page goes away mid-recording', async () => {
    const { result, unmount } = renderHook(() => useVoiceRecorder({ onTranscript: vi.fn(), onError: vi.fn() }))
    await act(() => result.current.start())
    unmount()
    expect(track.stop).toHaveBeenCalled()
    await act(async () => undefined)
    expect(transcribeAudio).not.toHaveBeenCalled()
  })

  it('transcribes all of a recording stopped twice before its recorder has said so', async () => {
    vi.mocked(transcribeAudio).mockResolvedValue({ transcript: 'all of it' } as Awaited<ReturnType<typeof transcribeAudio>>)
    const { result } = renderHook(() => useVoiceRecorder({ onTranscript: vi.fn(), onError: vi.fn() }))
    await act(() => result.current.start())
    const recorder = FakeRecorder.last!
    const heard = (audio: string) => recorder.dispatchEvent(Object.assign(new Event('dataavailable'), { data: new Blob([audio]) }))
    recorder.stop = () => { recorder.state = 'inactive' }
    heard('first ')
    act(() => result.current.stop())
    act(() => result.current.stop())
    heard('last')
    await act(async () => { recorder.dispatchEvent(new Event('stop')) })
    expect(transcribeAudio).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ size: 10 }), originalOwner)
  })

  it.each(['heard', ''])('decides by the last audio (%j) whether a recording stopped twice leaves the microphone ready', async (audio) => {
    Object.defineProperty(navigator, 'permissions', { configurable: true, value: { query: async () => ({ state: 'prompt' }) } })
    const live = Object.assign(new EventTarget(), { stop: vi.fn(), enabled: true, muted: false, readyState: 'live' })
    vi.mocked(navigator.mediaDevices.getUserMedia).mockResolvedValue({ getTracks: () => [live] } as unknown as MediaStream)
    const { result } = renderHook(() => useVoiceRecorder({ onTranscript: vi.fn(), onError: vi.fn() }))
    await act(() => result.current.start())
    FakeRecorder.last!.stop = () => { FakeRecorder.last!.state = 'inactive' }
    act(() => result.current.stop())
    act(() => result.current.stop())
    expect(live.stop).not.toHaveBeenCalled()
    const recorder = FakeRecorder.last!
    if (audio) recorder.dispatchEvent(Object.assign(new Event('dataavailable'), { data: new Blob([audio]) }))
    vi.mocked(transcribeAudio).mockResolvedValue({ transcript: '' } as Awaited<ReturnType<typeof transcribeAudio>>)
    await act(async () => { recorder.dispatchEvent(new Event('stop')) })
    expect(live.stop).toHaveBeenCalledTimes(audio ? 0 : 1)
    window.dispatchEvent(new Event('pagehide'))
    expect(live.stop).toHaveBeenCalledOnce()
  })

  describe('taking over a microphone that is ready', () => {
    const live = () => Object.assign(new EventTarget(), { stop: vi.fn(), enabled: true, muted: false, readyState: 'live' })
    let ready: ReturnType<typeof live>
    let provideOwner!: (owner: typeof originalOwner) => void

    beforeEach(async () => {
      Object.defineProperty(navigator, 'permissions', { configurable: true, value: { query: async () => ({ state: 'prompt' }) } })
      ready = live()
      vi.mocked(navigator.mediaDevices.getUserMedia).mockResolvedValue({ getTracks: () => [ready] } as unknown as MediaStream)
      ;(await openMicrophone()).release()
      expect(ready.stop).not.toHaveBeenCalled()
      vi.mocked(getTranscriptionOwner).mockReturnValue(new Promise((resolve) => { provideOwner = resolve }))
    })

    it('stops it at once when the recording is cancelled before it takes it', async () => {
      const { result } = renderHook(() => useVoiceRecorder({ onTranscript: vi.fn(), onError: vi.fn() }))
      let starting!: Promise<void>
      act(() => { starting = result.current.start({ owner: originalOwner }) })
      act(() => result.current.stop(true))
      expect(ready.stop).toHaveBeenCalledOnce()
      provideOwner(originalOwner)
      await act(() => starting)
    })

    it('stops it in a browser that cannot record', async () => {
      vi.stubGlobal('MediaRecorder', undefined)
      const { result } = renderHook(() => useVoiceRecorder({ onTranscript: vi.fn(), onError: vi.fn() }))
      await act(() => result.current.start({ owner: originalOwner }))
      expect(ready.stop).toHaveBeenCalledOnce()
    })

    it('stops it when the recording may not start', async () => {
      const onError = vi.fn()
      const { result } = renderHook(() => useVoiceRecorder({ onTranscript: vi.fn(), onError }))
      let starting!: Promise<void>
      act(() => { starting = result.current.start({ owner: originalOwner }) })
      provideOwner({ ...originalOwner, lifecycleGeneration: 'new-pairing' })
      await act(() => starting)
      expect(onError).toHaveBeenCalledOnce()
      expect(ready.stop).toHaveBeenCalledOnce()
    })
  })

  it('sends nothing of a recording cancelled after it was stopped, before its recorder has said so', async () => {
    const { result } = renderHook(() => useVoiceRecorder({ onTranscript: vi.fn(), onError: vi.fn() }))
    await act(() => result.current.start())
    const recorder = FakeRecorder.last!
    recorder.stop = () => { recorder.state = 'inactive' }
    recorder.dispatchEvent(Object.assign(new Event('dataavailable'), { data: new Blob(['heard']) }))
    act(() => result.current.stop())
    act(() => result.current.stop(true))
    await act(async () => { recorder.dispatchEvent(new Event('stop')) })
    expect(transcribeAudio).not.toHaveBeenCalled()
    expect(became.mock.calls).toEqual([['end']])
  })

  it.each([
    ['is deleted once its text is there', undefined, ['end']],
    ['is handed the reason of an upload that fails', new TypeError('Load failed'), ['leave', new TypeError('Load failed')]],
  ] as const)('keeps the audio, which %s', async (_label, failure, outcome) => {
    if (failure) vi.mocked(transcribeAudio).mockRejectedValue(failure)
    else vi.mocked(transcribeAudio).mockResolvedValue({ transcript: 'said' } as Awaited<ReturnType<typeof transcribeAudio>>)
    const { result } = renderHook(() => useVoiceRecorder({ onTranscript: () => true, onError: vi.fn() }))
    await act(() => result.current.start())
    expect(keepAudio).toHaveBeenCalledExactlyOnceWith('oracle', 'audio/mp4')
    expect(became).not.toHaveBeenCalled()
    await act(async () => result.current.stop())
    await act(async () => undefined)
    expect(kept.append).toHaveBeenCalledExactlyOnceWith(expect.any(Blob))
    expect(became.mock.calls).toEqual([outcome])
  })

  it('keeps the audio when its text could not be saved', async () => {
    vi.mocked(transcribeAudio).mockResolvedValue({ transcript: 'said' } as Awaited<ReturnType<typeof transcribeAudio>>)
    const onTranscript = vi.fn(() => false)
    const { result } = renderHook(() => useVoiceRecorder({ onTranscript, onError: vi.fn() }))
    await act(() => result.current.start())
    await act(async () => result.current.stop())
    expect(onTranscript).toHaveBeenCalledExactlyOnceWith('said')
    expect(became.mock.calls[0]).toEqual(['leave', 'Its text is in the message, but this browser could not save it.'])
  })

  it('deletes the audio of a cancelled recording, and keeps what one had whose page went away', async () => {
    const { result, unmount } = renderHook(() => useVoiceRecorder({ onTranscript: vi.fn(), onError: vi.fn() }))
    for (const [end, outcome] of [
      [() => result.current.stop(true), ['end']],
      [unmount, ['leave']],
    ] as const) {
      became.mockReset()
      await act(() => result.current.start())
      await act(async () => { end() })
      expect(became.mock.calls[0]).toEqual(outcome)
    }
  })

  it('keeps the audio when its page goes away before its text is there', async () => {
    vi.mocked(transcribeAudio).mockReturnValue(new Promise(() => undefined))
    const { result, unmount } = renderHook(() => useVoiceRecorder({ onTranscript: vi.fn(), onError: vi.fn() }))
    await act(() => result.current.start())
    await act(async () => result.current.stop())
    expect(became).not.toHaveBeenCalled()
    unmount()
    expect(became.mock.calls[0]).toEqual(['leave'])
  })

  it.each([false, true])('leaves it to the row to say why it failed, where that does (%s)', async (says) => {
    rowSays = says
    vi.mocked(transcribeAudio).mockRejectedValue(new Error('Answer 503'))
    const onError = vi.fn()
    const { result } = renderHook(() => useVoiceRecorder({ onTranscript: vi.fn(), onError }))
    await act(() => result.current.start())
    await act(async () => result.current.stop())
    expect(onError.mock.calls).toEqual(says ? [] : [['Answer 503']])
    expect(result.current.transcribing).toBe(false)
  })

  it('reports a transcription that fails', async () => {
    vi.mocked(transcribeAudio).mockRejectedValue(new Error('Whisper is not installed on this computer'))
    const onError = vi.fn()
    const { result } = renderHook(() => useVoiceRecorder({ onTranscript: vi.fn(), onError }))
    await act(() => result.current.start())
    await act(async () => {
      result.current.stop()
    })
    await act(async () => undefined)
    expect(onError).toHaveBeenCalledWith('Whisper is not installed on this computer')
    expect(result.current.transcribing).toBe(false)
  })

  it('asks for the microphone once, and releases it if the page goes away while asking', async () => {
    let grant: (stream: unknown) => void = () => undefined
    vi.mocked(navigator.mediaDevices.getUserMedia).mockImplementation(() => new Promise((resolve) => {
      grant = resolve as (stream: unknown) => void
    }))
    const onError = vi.fn()
    const { result, unmount } = renderHook(() => useVoiceRecorder({ onTranscript: vi.fn(), onError }))
    let first: Promise<void> | undefined
    act(() => {
      first = result.current.start()
    })
    expect(result.current.starting).toBe(true)
    await act(() => result.current.start())
    expect(navigator.mediaDevices.getUserMedia).toHaveBeenCalledTimes(1)
    unmount()
    await act(async () => {
      grant({ getTracks: () => [track] })
      await first
    })
    expect(track.stop).toHaveBeenCalled()
    expect(FakeRecorder.last).toBeUndefined()
    expect(onError).not.toHaveBeenCalled()
  })

  it('releases the microphone it is still being granted when stopped, also where the browser asks each time', async () => {
    const track = Object.assign(new EventTarget(), { enabled: true, muted: false, readyState: 'live', stop: vi.fn() })
    Object.defineProperty(navigator, 'permissions', { configurable: true, value: { query: async () => ({ state: 'prompt' }) } })
    let grant: (stream: unknown) => void = () => undefined
    vi.mocked(navigator.mediaDevices.getUserMedia).mockImplementation(() => new Promise((resolve) => {
      grant = resolve as (stream: unknown) => void
    }))
    const { result } = renderHook(() => useVoiceRecorder({ onTranscript: vi.fn(), onError: vi.fn() }))
    let started: Promise<void> | undefined
    await act(async () => {
      started = result.current.start()
    })
    expect(navigator.mediaDevices.getUserMedia).toHaveBeenCalledOnce()
    act(() => result.current.stop(true))
    await act(async () => {
      grant({ getTracks: () => [track] })
      await started
    })

    expect(track.stop).toHaveBeenCalled()
    expect(result.current.recording).toBe(false)
    expect(result.current.starting).toBe(false)
  })

  it('does not open the microphone after stopping a pending owner lookup', async () => {
    let provideOwner!: (owner: typeof originalOwner) => void
    vi.mocked(getTranscriptionOwner).mockReturnValueOnce(new Promise((resolve) => { provideOwner = resolve }))
    const { result } = renderHook(() => useVoiceRecorder({ onTranscript: vi.fn(), onError: vi.fn() }))
    let started: Promise<void> | undefined
    act(() => { started = result.current.start() })
    act(() => result.current.stop(true))
    await act(async () => {
      provideOwner(originalOwner)
      await started
    })
    expect(navigator.mediaDevices.getUserMedia).not.toHaveBeenCalled()
    expect(result.current.starting).toBe(false)
  })

  it('does not record the fallback on a newly selected pairing', async () => {
    vi.mocked(getTranscriptionOwner).mockResolvedValue({ ...originalOwner, lifecycleGeneration: 'different-generation' })
    const onError = vi.fn()
    const { result } = renderHook(() => useVoiceRecorder({ onTranscript: vi.fn(), onError }))
    await act(() => result.current.start({ owner: originalOwner }))
    expect(navigator.mediaDevices.getUserMedia).not.toHaveBeenCalled()
    expect(onError).toHaveBeenCalledWith(expect.stringMatching(/transcription computer changed/i))
  })

  it('releases the microphone when a recorder cannot be made for it, also where the browser asks each time', async () => {
    const track = Object.assign(new EventTarget(), { enabled: true, muted: false, readyState: 'live', stop: vi.fn() })
    vi.mocked(navigator.mediaDevices.getUserMedia).mockResolvedValue({ getTracks: () => [track] } as unknown as MediaStream)
    Object.defineProperty(navigator, 'permissions', { configurable: true, value: { query: async () => ({ state: 'prompt' }) } })
    vi.stubGlobal('MediaRecorder', Object.assign(function Broken() {
      throw new Error('Recording is not available')
    }, { isTypeSupported: () => false }))
    const onError = vi.fn()
    const { result } = renderHook(() => useVoiceRecorder({ onTranscript: vi.fn(), onError }))
    await act(() => result.current.start())
    expect(track.stop).toHaveBeenCalled()
    expect(onError).toHaveBeenCalledWith('Recording is not available')
    expect(result.current.recording).toBe(false)
  })

  it('stops the microphone of a recording that failed before it began, also where the browser asks each time', async () => {
    const track = Object.assign(new EventTarget(), { enabled: true, muted: false, readyState: 'live', stop: vi.fn() })
    vi.mocked(navigator.mediaDevices.getUserMedia).mockResolvedValue({ getTracks: () => [track] } as unknown as MediaStream)
    Object.defineProperty(navigator, 'permissions', { configurable: true, value: { query: async () => ({ state: 'prompt' }) } })
    const { result } = renderHook(() => useVoiceRecorder({ onTranscript: vi.fn(), onError: vi.fn() }))
    await act(() => result.current.start())
    await act(async () => {
      FakeRecorder.last!.state = 'inactive'
      FakeRecorder.last!.dispatchEvent(new Event('error'))
    })
    expect(track.stop).toHaveBeenCalledOnce()
  })

  it('transcribes what was recorded until its recorder failed, and says that it failed', async () => {
    vi.mocked(transcribeAudio).mockResolvedValue({ transcript: 'until then' } as Awaited<ReturnType<typeof transcribeAudio>>)
    const onError = vi.fn()
    const onTranscript = vi.fn(() => true)
    const { result } = renderHook(() => useVoiceRecorder({ onTranscript, onError }))
    await act(() => result.current.start())
    await act(async () => { FakeRecorder.last!.dispatchEvent(new Event('error')) })
    expect(onError).toHaveBeenCalledExactlyOnceWith('The microphone recording failed')
    expect(onTranscript).toHaveBeenCalledExactlyOnceWith('until then')
    expect(became.mock.calls[0]).toEqual(['end'])
    expect(track.stop).toHaveBeenCalled()
    expect(result.current.recording).toBe(false)
  })

  it('keeps the screen on from the tap until the recording ends, and not while it is transcribed', async () => {
    const release = vi.fn(async () => undefined)
    const request = vi.fn(async () => ({ release }))
    Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request } })
    let provideOwner!: (owner: typeof originalOwner) => void
    vi.mocked(getTranscriptionOwner).mockReturnValueOnce(new Promise((resolve) => { provideOwner = resolve }))
    vi.mocked(transcribeAudio).mockReturnValue(new Promise(() => undefined))
    const { result } = renderHook(() => useVoiceRecorder({ onTranscript: vi.fn(), onError: vi.fn() }))
    let started: Promise<void> | undefined
    await act(async () => { started = result.current.start() })
    expect(request).toHaveBeenCalledOnce()
    await act(async () => {
      provideOwner(originalOwner)
      await started
    })
    expect(result.current.recording).toBe(true)
    expect(release).not.toHaveBeenCalled()
    await act(async () => result.current.stop())
    expect(result.current.transcribing).toBe(true)
    expect(release).toHaveBeenCalledOnce()
  })

  it('lets the screen go when it is stopped before the microphone arrived', async () => {
    const release = vi.fn(async () => undefined)
    Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request: vi.fn(async () => ({ release })) } })
    vi.mocked(getTranscriptionOwner).mockReturnValueOnce(new Promise(() => undefined))
    const { result } = renderHook(() => useVoiceRecorder({ onTranscript: vi.fn(), onError: vi.fn() }))
    await act(async () => { void result.current.start() })
    expect(release).not.toHaveBeenCalled()
    await act(async () => result.current.stop(true))
    expect(release).toHaveBeenCalledOnce()
  })

  it('records with the microphone live dictation could not use, without asking again', async () => {
    const microphone = Object.assign(new EventTarget(), { enabled: true, muted: false, readyState: 'live', stop: vi.fn() })
    vi.mocked(navigator.mediaDevices.getUserMedia).mockResolvedValue({ getTracks: () => [microphone] } as unknown as MediaStream)
    Object.defineProperty(navigator, 'permissions', { configurable: true, value: { query: async () => ({ state: 'prompt' }) } })
    const live = createPcmCapture({
      audioWorkletSupported: () => true,
      createAudioContext: () => Object.assign(new EventTarget(), {
        state: 'suspended', resume: async () => undefined, close: async () => undefined,
      }) as unknown as AudioContext,
    })
    await expect(live.start(vi.fn(), vi.fn())).rejects.toMatchObject({ code: 'audio-suspended' })

    const { result, unmount } = renderHook(() => useVoiceRecorder({ onTranscript: vi.fn(), onError: vi.fn() }))
    await act(() => result.current.start({ owner: originalOwner }))
    expect(result.current.recording).toBe(true)
    expect(microphone.enabled).toBe(true)
    expect(navigator.mediaDevices.getUserMedia).toHaveBeenCalledOnce()
    // Leaving never keeps it on.
    unmount()
    expect(microphone.stop).toHaveBeenCalledOnce()
  })

  it('still records after StrictMode unmounts and remounts it', async () => {
    const { result } = renderHook(() => useVoiceRecorder({ onTranscript: vi.fn(), onError: vi.fn() }), { wrapper: StrictMode })
    await act(() => result.current.start())
    expect(navigator.mediaDevices.getUserMedia).toHaveBeenCalledTimes(1)
    expect(result.current.recording).toBe(true)
  })
})
