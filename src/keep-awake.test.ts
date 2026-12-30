// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { keepAwake, useKeepAwake } from './keep-awake'

function wakeLock() {
  return { release: vi.fn(async () => undefined) }
}

describe('keepAwake', () => {
  const request = vi.fn(async (_type: string) => wakeLock())
  let visibility: DocumentVisibilityState = 'visible'
  const turn = (state: DocumentVisibilityState) => {
    visibility = state
    document.dispatchEvent(new Event('visibilitychange'))
  }
  const settled = () => new Promise((resolve) => setTimeout(resolve, 0))
  const held = async () => Promise.all(request.mock.results.map((result) => result.value as Promise<ReturnType<typeof wakeLock>>))

  beforeEach(() => {
    visibility = 'visible'
    request.mockReset().mockImplementation(async () => wakeLock())
    vi.spyOn(document, 'visibilityState', 'get').mockImplementation(() => visibility)
    Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request } })
  })

  afterEach(() => {
    vi.restoreAllMocks()
    Reflect.deleteProperty(navigator, 'wakeLock')
  })

  it('keeps the screen on until the last user ends', async () => {
    const first = keepAwake()
    const second = keepAwake()
    await settled()
    expect(request).toHaveBeenCalledWith('screen')
    first()
    first()
    await settled()
    for (const lock of await held()) expect(lock.release).not.toHaveBeenCalled()
    second()
    await settled()
    for (const lock of await held()) expect(lock.release).toHaveBeenCalledOnce()
  })

  it('hands the lock from one user to the next without asking again', async () => {
    // Older Safari refuses a request made after the tap.
    const dictation = keepAwake()
    await settled()
    dictation()
    const recording = keepAwake()
    await settled()
    expect(request).toHaveBeenCalledOnce()
    const [lock] = await held()
    expect(lock.release).not.toHaveBeenCalled()
    recording()
    await settled()
    expect(lock.release).toHaveBeenCalledOnce()
  })

  it('asks again when the page is visible while still needed, and not after', async () => {
    const release = keepAwake()
    turn('hidden')
    expect(request).toHaveBeenCalledTimes(1)
    turn('visible')
    expect(request).toHaveBeenCalledTimes(2)
    await settled()
    release()
    turn('hidden')
    turn('visible')
    expect(request).toHaveBeenCalledTimes(2)
    await settled()
    for (const lock of await held()) expect(lock.release).toHaveBeenCalledOnce()
  })

  it('lets go of a lock that arrives after the last user ended', async () => {
    let grant!: (lock: ReturnType<typeof wakeLock>) => void
    request.mockReturnValueOnce(new Promise((resolve) => { grant = resolve }))
    const release = keepAwake()
    release()
    const late = wakeLock()
    grant(late)
    await settled()
    expect(late.release).toHaveBeenCalledOnce()
  })

  it('is silent when the browser refuses or cannot', async () => {
    const unhandled = vi.fn()
    process.on('unhandledRejection', unhandled)
    try {
      request.mockRejectedValueOnce(new DOMException('low battery', 'NotAllowedError'))
      const refused = keepAwake()
      await settled()
      refused()
      request.mockResolvedValueOnce({ release: vi.fn(async () => { throw new Error('gone') }) })
      const failing = keepAwake()
      await settled()
      failing()
      Reflect.deleteProperty(navigator, 'wakeLock')
      keepAwake()()
      await settled()
      expect(unhandled).not.toHaveBeenCalled()
    } finally {
      process.off('unhandledRejection', unhandled)
    }
  })

  it('holds only while its component needs it', async () => {
    const { rerender, unmount } = renderHook(({ active }) => useKeepAwake(active), { initialProps: { active: false } })
    expect(request).not.toHaveBeenCalled()
    rerender({ active: true })
    expect(request).toHaveBeenCalledOnce()
    await act(settled)
    rerender({ active: false })
    await act(settled)
    expect((await held())[0].release).toHaveBeenCalledOnce()
    rerender({ active: true })
    await act(settled)
    unmount()
    await act(settled)
    expect((await held())[1].release).toHaveBeenCalledOnce()
  })
})
