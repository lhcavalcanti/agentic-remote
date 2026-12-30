// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { microphonePermission, openMicrophone } from './microphone'

const FIVE_MINUTES = 5 * 60_000

class FakeTrack extends EventTarget {
  enabled = true
  muted = false
  readyState: MediaStreamTrackState = 'live'
  readonly stop = vi.fn(() => { this.readyState = 'ended' })
}

function stream() {
  const track = new FakeTrack()
  return { track, getTracks: () => [track] }
}

type FakeStream = ReturnType<typeof stream>

describe('openMicrophone', () => {
  const getUserMedia = vi.fn(async (_constraints: MediaStreamConstraints) => stream() as unknown as MediaStream)
  let permission: PermissionState | 'unknown'
  // The page's answers, which live as long as it does.
  const statuses: Array<{ state: PermissionState; onchange?: (() => void) | null }> = []
  let visibility: DocumentVisibilityState
  const settled = () => vi.advanceTimersByTimeAsync(0)
  const opened: Array<{ release(used?: boolean | 'handover'): void }> = []
  const open = async () => {
    const microphone = await openMicrophone()
    opened.push(microphone)
    await settled()
    return { ...microphone, track: (microphone.stream as unknown as FakeStream).track }
  }
  const setVendor = (vendor: string) => vi.spyOn(navigator, 'vendor', 'get').mockReturnValue(vendor)

  beforeEach(() => {
    vi.useFakeTimers()
    permission = 'prompt'
    visibility = 'visible'
    getUserMedia.mockReset().mockImplementation(async () => stream() as unknown as MediaStream)
    setVendor('Google Inc.')
    vi.spyOn(document, 'visibilityState', 'get').mockImplementation(() => visibility)
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia } })
    Object.defineProperty(navigator, 'permissions', {
      configurable: true,
      value: {
        query: async () => {
          if (permission === 'unknown') throw new TypeError('microphone is not a permission name')
          statuses.push({ state: permission })
          return statuses.at(-1)
        },
      },
    })
  })

  afterEach(() => {
    for (const microphone of opened.splice(0)) microphone.release(false)
    window.dispatchEvent(new Event('pagehide'))
    vi.useRealTimers()
    vi.restoreAllMocks()
    Reflect.deleteProperty(navigator, 'mediaDevices')
    Reflect.deleteProperty(navigator, 'permissions')
  })

  it('keeps one handed over only for as long as the recording that is to take it needs', async () => {
    const first = await open()
    first.release('handover')
    await vi.advanceTimersByTimeAsync(9_000)
    const second = await open()
    expect(second.track).toBe(first.track)
    expect(getUserMedia).toHaveBeenCalledOnce()
    second.release('handover')
    await vi.advanceTimersByTimeAsync(10_000)
    expect(second.track.stop).toHaveBeenCalledOnce()
  })

  it('asks for one cleaned-up channel at a steady level', async () => {
    await open()
    expect(getUserMedia).toHaveBeenCalledWith({
      audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    })
  })

  it.each(['prompt', 'unknown'] as const)(
    'keeps the microphone ready, muted, and hands it on without asking again when the permission is %s',
    async (state) => {
      permission = state
      const first = await open()
      first.release()
      await settled()
      expect(first.track.enabled).toBe(false)
      expect(first.track.stop).not.toHaveBeenCalled()

      const second = await open()
      expect(second.track).toBe(first.track)
      expect(second.track.enabled).toBe(true)
      expect(getUserMedia).toHaveBeenCalledOnce()
      await vi.advanceTimersByTimeAsync(FIVE_MINUTES)
      expect(second.track.stop).not.toHaveBeenCalled()

      // Its first user is done with it and cannot end the second one's use.
      first.release()
      await settled()
      expect(second.track.enabled).toBe(true)
    },
  )

  it('stops the microphone right away when the browser keeps the permission', async () => {
    permission = 'granted'
    const first = await open()
    first.release()
    expect(first.track.stop).toHaveBeenCalledOnce()
    await open()
    expect(getUserMedia).toHaveBeenCalledTimes(2)
  })

  it('stops it once the browser says the permission was given for good while recording', async () => {
    const first = await open()
    permission = 'granted'
    first.release()
    await settled()
    expect(first.track.stop).toHaveBeenCalledOnce()
  })

  it('does not take the permission Safari reports while recording as one it keeps', async () => {
    setVendor('Apple Computer, Inc.')
    const first = await open()
    // Safari says so from the answer to its question until a minute after the recording.
    permission = 'granted'
    expect(await microphonePermission()).toBe('prompt')
    first.release()
    await settled()
    expect(first.track.stop).not.toHaveBeenCalled()

    window.dispatchEvent(new Event('pagehide'))
    const second = await open()
    expect(second.track).not.toBe(first.track)
    second.release()
    await settled()
    expect(second.track.stop).not.toHaveBeenCalled()
  })

  it('believes Safari once a minute has passed since it recorded, as after a change in its settings', async () => {
    setVendor('Apple Computer, Inc.')
    const first = await open()
    permission = 'granted'
    first.release()
    window.dispatchEvent(new Event('pagehide'))
    expect(await microphonePermission()).toBe('prompt')
    await vi.advanceTimersByTimeAsync(2 * 60_000)
    expect(await microphonePermission()).toBe('granted')

    const second = await open()
    second.release()
    expect(second.track.stop).toHaveBeenCalledOnce()
  })

  it.each(['during a recording', 'after it'])('believes a change to Allow in the settings of Safari made %s', async (moment) => {
    setVendor('Apple Computer, Inc.')
    const first = await open()
    const allow = () => {
      // Safari tells an earlier answer only of a change in its settings, not of the one to its question.
      for (const status of statuses.filter(({ state }) => state === 'prompt')) {
        status.state = 'granted'
        status.onchange?.()
      }
    }
    permission = 'granted'
    if (moment === 'during a recording') allow()
    first.release()
    await settled()
    if (moment === 'after it') {
      expect(first.track.stop).not.toHaveBeenCalled()
      allow()
    }
    expect(first.track.stop).toHaveBeenCalledOnce()
    expect(await microphonePermission()).toBe('granted')
    const second = await open()
    second.release()
    expect(second.track.stop).toHaveBeenCalledOnce()
  })

  it('listens to one answer however often it asks', async () => {
    for (let count = 0; count < 3; count += 1) expect(await microphonePermission()).toBe('prompt')
    expect(statuses.filter(({ onchange }) => onchange)).toHaveLength(1)
  })

  it('stops a microphone that was not used', async () => {
    const first = await open()
    first.release(false)
    expect(first.track.stop).toHaveBeenCalledOnce()
  })

  it.each([
    ['five minutes passed', () => vi.advanceTimersByTime(FIVE_MINUTES)],
    ['the page was hidden', () => {
      visibility = 'hidden'
      document.dispatchEvent(new Event('visibilitychange'))
      visibility = 'visible'
    }],
    ['the page is going away', () => window.dispatchEvent(new Event('pagehide'))],
    ['a call took the microphone', (track: FakeTrack) => track.dispatchEvent(new Event('mute'))],
    ['the microphone was unplugged', (track: FakeTrack) => {
      track.readyState = 'ended'
      track.dispatchEvent(new Event('ended'))
    }],
  ])('lets a ready microphone go once %s', async (_label, happen) => {
    const first = await open()
    first.release()
    await settled()
    await vi.advanceTimersByTimeAsync(FIVE_MINUTES - 1_000)
    expect(first.track.stop).not.toHaveBeenCalled()
    happen(first.track)
    expect(first.track.stop).toHaveBeenCalledOnce()
    expect((await open()).track).not.toBe(first.track)
    expect(getUserMedia).toHaveBeenCalledTimes(2)
  })

  it.each([
    ['ended', (track: FakeTrack) => { track.readyState = 'ended' }],
    ['muted by the system', (track: FakeTrack) => { track.muted = true }],
  ])('never keeps or hands out a microphone that is %s', async (_label, spoil) => {
    const lost = await open()
    spoil(lost.track)
    lost.release()
    expect(lost.track.stop).toHaveBeenCalledOnce()

    const kept = await open()
    expect(kept.track).not.toBe(lost.track)
    kept.release()
    await settled()
    spoil(kept.track)
    expect((await open()).track).not.toBe(kept.track)
    expect(kept.track.stop).toHaveBeenCalledOnce()
  })

  it('stops the microphone of a recording that ends in the background', async () => {
    const first = await open()
    visibility = 'hidden'
    first.release()
    expect(first.track.stop).toHaveBeenCalledOnce()
  })

  it('gives two recordings at once a microphone each, and keeps only one ready', async () => {
    const first = await open()
    const second = await open()
    expect(second.track).not.toBe(first.track)
    first.release()
    second.release()
    await settled()
    expect(first.track.stop).toHaveBeenCalledOnce()
    expect(second.track.stop).not.toHaveBeenCalled()
    const [third, fourth] = await Promise.all([open(), open()])
    expect(third.track).toBe(second.track)
    expect(fourth.track).not.toBe(second.track)
  })

  it('passes a refusal on as the browser gave it', async () => {
    const refusal = new DOMException('no', 'NotAllowedError')
    getUserMedia.mockRejectedValueOnce(refusal)
    await expect(openMicrophone()).rejects.toBe(refusal)
  })
})
