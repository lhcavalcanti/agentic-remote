import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ConnectionCause } from './connection-cause'
import { createConnectionNotices } from './connection-notices'

describe('connection notices', () => {
  let shown: ConnectionCause | undefined
  let socketLost = false
  let published = 0
  const notices = () => createConnectionNotices((lost, cause) => {
    socketLost = lost
    shown = cause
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

  it('names the cause 30 s after the first loss, announces each cause once, and goes away when the hub is back', () => {
    const watch = notices()
    watch.lost('socket', { kind: 'hub-not-answering' })
    vi.advanceTimersByTime(29_999)
    expect(shown).toBeUndefined()
    vi.advanceTimersByTime(1)
    expect(shown).toEqual({ kind: 'hub-not-answering' })
    const before = published
    // Each retry reports the same cause again.
    watch.lost('socket', { kind: 'hub-not-answering' })
    watch.lost('reads', { kind: 'hub-not-answering' })
    expect(published).toBe(before)
    // Once a notice shows, a new cause replaces it at once.
    watch.lost('socket', { kind: 'cloudflare' })
    expect(shown).toEqual({ kind: 'cloudflare' })

    // With the socket back, the reads' own cause speaks.
    watch.found('socket')
    expect(shown).toEqual({ kind: 'hub-not-answering' })
    watch.found('reads')
    expect(shown).toBeUndefined()
  })

  it('lets the socket name the cause while it is lost, so the text stays put when the reads disagree', () => {
    const watch = notices()
    watch.lost('socket', { kind: 'hub-not-answering' })
    vi.advanceTimersByTime(30_000)
    expect(shown).toEqual({ kind: 'hub-not-answering' })
    const before = published
    watch.lost('reads', { kind: 'unreachable' })
    // A retry that has no answer yet keeps the cause it had.
    watch.lost('socket')
    watch.lost('reads', { kind: 'failed', code: '525' })
    expect(shown).toEqual({ kind: 'hub-not-answering' })
    expect(published).toBe(before)
    // With the socket back, the reads speak for themselves.
    watch.found('socket')
    expect(shown).toEqual({ kind: 'failed', code: '525' })
  })

  it('takes "offline" away as soon as the network is back', () => {
    const watch = notices()
    watch.lost('socket', { kind: 'offline' })
    watch.lost('reads', { kind: 'offline' })
    vi.advanceTimersByTime(10_000)
    expect(shown).toEqual({ kind: 'offline' })
    watch.online()
    expect(shown).toBeUndefined()
    expect(socketLost).toBe(true)
    // The first failure with the network back waits its own grace, not the offline spell's.
    watch.lost('socket', { kind: 'unreachable' })
    expect(shown).toBeUndefined()
    vi.advanceTimersByTime(29_999)
    expect(shown).toBeUndefined()
    vi.advanceTimersByTime(1)
    expect(shown).toEqual({ kind: 'unreachable' })
  })

  it("keeps the reads' cause up while the socket's probe runs", () => {
    const watch = notices()
    watch.lost('reads', { kind: 'hub-not-answering' })
    watch.lost('socket')
    vi.advanceTimersByTime(30_000)
    expect(shown).toEqual({ kind: 'hub-not-answering' })
    watch.found('socket')
    watch.lost('socket')
    expect(shown).toEqual({ kind: 'hub-not-answering' })
    watch.lost('socket', { kind: 'cloudflare' })
    expect(shown).toEqual({ kind: 'cloudflare' })
  })

  it('says offline after 10 s, and leaves a refusal to its own notice', () => {
    const watch = notices()
    watch.lost('socket', { kind: 'offline' })
    vi.advanceTimersByTime(9_999)
    expect(shown).toBeUndefined()
    vi.advanceTimersByTime(1)
    expect(shown).toEqual({ kind: 'offline' })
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
    expect(shown).toEqual({ kind: 'unreachable' })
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
    expect(shown).toEqual({ kind: 'hub-not-answering' })
  })
})
