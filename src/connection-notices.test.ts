import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createConnectionNotices, type ConnectionNoticeView, RECONNECTED_NOTICE_MS } from './connection-notices'

describe('connection notices', () => {
  let shown: ConnectionNoticeView | undefined
  let socketLost = false
  let published = 0
  const notices = () => createConnectionNotices((lost, notice) => {
    socketLost = lost
    shown = notice
    published += 1
  })

  beforeEach(() => {
    vi.useFakeTimers()
    shown = undefined
    socketLost = false
    published = 0
  })
  afterEach(() => vi.useRealTimers())

  it('says nothing about a hub restart shorter than its grace', () => {
    const watch = notices()
    watch.lost('socket')
    expect(socketLost).toBe(true)
    vi.advanceTimersByTime(1_000)
    watch.lost('socket', { kind: 'hub-not-answering' })
    vi.advanceTimersByTime(16_000)
    watch.found('socket')
    vi.advanceTimersByTime(60_000)
    expect(shown).toBeUndefined()
    expect(socketLost).toBe(false)
  })

  it('names the cause 30 s after the first loss, announces each cause once, and says Reconnected once', () => {
    const watch = notices()
    watch.lost('socket', { kind: 'hub-not-answering' })
    vi.advanceTimersByTime(29_999)
    expect(shown).toBeUndefined()
    vi.advanceTimersByTime(1)
    expect(shown).toEqual({ kind: 'cause', cause: { kind: 'hub-not-answering' } })
    const before = published
    // Each retry reports the same cause again.
    watch.lost('socket', { kind: 'hub-not-answering' })
    watch.lost('reads', { kind: 'hub-not-answering' })
    expect(published).toBe(before)
    // Once a notice shows, a new cause replaces it at once.
    watch.lost('socket', { kind: 'cloudflare' })
    expect(shown).toEqual({ kind: 'cause', cause: { kind: 'cloudflare' } })

    watch.found('socket')
    expect(shown).toEqual({ kind: 'cause', cause: { kind: 'cloudflare' } })
    watch.found('reads')
    expect(shown).toEqual({ kind: 'reconnected' })
    vi.advanceTimersByTime(RECONNECTED_NOTICE_MS)
    expect(shown).toBeUndefined()
  })

  it('says offline after 10 s, and leaves a refusal to its own notice', () => {
    const watch = notices()
    watch.lost('socket', { kind: 'offline' })
    vi.advanceTimersByTime(9_999)
    expect(shown).toBeUndefined()
    vi.advanceTimersByTime(1)
    expect(shown).toEqual({ kind: 'cause', cause: { kind: 'offline' } })
    watch.lost('socket', { kind: 'sign-in' })
    expect(shown).toBeUndefined()
  })

  it('counts the grace from when the reads first failed', () => {
    const watch = notices()
    const since = Date.now()
    vi.advanceTimersByTime(20_000)
    watch.lost('reads', { kind: 'unreachable' }, since)
    vi.advanceTimersByTime(9_999)
    expect(shown).toBeUndefined()
    vi.advanceTimersByTime(1)
    expect(shown).toEqual({ kind: 'cause', cause: { kind: 'unreachable' } })
  })

  it('shows nothing while hidden and starts the grace afresh when shown again', () => {
    const watch = notices()
    watch.lost('socket', { kind: 'hub-not-answering' })
    vi.advanceTimersByTime(30_000)
    expect(shown).toBeDefined()
    watch.setVisible(false)
    expect(shown).toBeUndefined()
    expect(socketLost).toBe(false)
    vi.advanceTimersByTime(600_000)
    watch.setVisible(true)
    expect(socketLost).toBe(true)
    vi.advanceTimersByTime(29_999)
    expect(shown).toBeUndefined()
    vi.advanceTimersByTime(1)
    expect(shown).toEqual({ kind: 'cause', cause: { kind: 'hub-not-answering' } })
  })
})
