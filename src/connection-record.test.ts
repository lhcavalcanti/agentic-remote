import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { postConnectionDrop } from './api'
import { noteConnectionDrop, sendConnectionDrop } from './connection-record'

vi.mock('./api', () => ({ postConnectionDrop: vi.fn(async () => undefined) }))

const KEY = 'agentic-remote:connection-drop'

function memoryStorage() {
  const items = new Map<string, string>()
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => { items.set(key, value) },
    removeItem: (key: string) => { items.delete(key) },
  }
}

describe('connection record', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', memoryStorage())
    vi.mocked(postConnectionDrop).mockClear()
    vi.useFakeTimers({ toFake: ['Date'] })
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('sends the loss once, from when it was first noted, with its latest cause', () => {
    noteConnectionDrop('unreachable')
    vi.advanceTimersByTime(20_000)
    // A second page in the same outage, or a later probe, keeps the start.
    noteConnectionDrop('hub-not-answering')
    vi.advanceTimersByTime(5_000)

    sendConnectionDrop()
    sendConnectionDrop()
    expect(postConnectionDrop).toHaveBeenCalledExactlyOnceWith({ cause: 'hub-not-answering', seconds: 25, samePage: true })
    expect(localStorage.getItem(KEY)).toBeNull()
  })

  it('says when another page or an earlier load noted the loss, even if this page noted it too', () => {
    localStorage.setItem(KEY, JSON.stringify({ at: Date.now(), cause: 'offline' }))
    vi.advanceTimersByTime(3_000)
    noteConnectionDrop('unreachable')
    sendConnectionDrop()
    expect(postConnectionDrop).toHaveBeenCalledExactlyOnceWith({ cause: 'unreachable', seconds: 3, samePage: false })
  })

  it('keeps quiet when storage is blocked or the hub refuses the drop', async () => {
    vi.mocked(postConnectionDrop).mockRejectedValueOnce(new Error('Not found'))
    noteConnectionDrop('cloudflare')
    sendConnectionDrop()
    await Promise.resolve()
    expect(postConnectionDrop).toHaveBeenCalledOnce()

    vi.stubGlobal('localStorage', { getItem: () => { throw new DOMException('blocked', 'SecurityError') } })
    expect(() => noteConnectionDrop('offline')).not.toThrow()
    expect(() => sendConnectionDrop()).not.toThrow()
    expect(postConnectionDrop).toHaveBeenCalledOnce()
  })
})
