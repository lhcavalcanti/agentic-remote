import { afterEach, expect, it, vi } from 'vitest'
import { eventReconnectDelay } from '../shared/event-socket'
import { HUB_EVENT_MAX_RECONNECT_MS, hubEventReconnectDelay, watchHubEventSocket } from './hub-event-watchdog'

afterEach(() => vi.useRealTimers())

it('gives a visible socket a fresh silence deadline after each keepalive', () => {
  vi.useFakeTimers()
  const expired = vi.fn()
  const watchdog = watchHubEventSocket(expired, () => true)
  watchdog.activity()
  vi.advanceTimersByTime(25_000)
  watchdog.activity()
  vi.advanceTimersByTime(34_999)
  expect(expired).not.toHaveBeenCalled()
  vi.advanceTimersByTime(1)
  expect(expired).toHaveBeenCalledOnce()
  expect(vi.getTimerCount()).toBe(0)
})

it('suspends liveness checks while hidden and clears them when the socket goes away', () => {
  vi.useFakeTimers()
  let visible = true
  const expired = vi.fn()
  const watchdog = watchHubEventSocket(expired, () => visible)
  watchdog.activity()
  visible = false
  watchdog.activity()
  vi.advanceTimersByTime(120_000)
  expect(expired).not.toHaveBeenCalled()
  expect(vi.getTimerCount()).toBe(0)

  visible = true
  watchdog.activity()
  watchdog.stop()
  vi.advanceTimersByTime(60_000)
  expect(expired).not.toHaveBeenCalled()
  expect(vi.getTimerCount()).toBe(0)
})

it('does not enforce open-socket silence until the hub confirms keepalive support', () => {
  vi.useFakeTimers()
  let opened = false
  let keepaliveConfirmed = false
  const expired = vi.fn()
  const watchdog = watchHubEventSocket(expired, () => true, () => !opened || keepaliveConfirmed)
  watchdog.activity()
  vi.advanceTimersByTime(5_000)
  opened = true
  watchdog.activity()
  vi.advanceTimersByTime(120_000)
  expect(expired).not.toHaveBeenCalled()
  expect(vi.getTimerCount()).toBe(0)

  keepaliveConfirmed = true
  watchdog.activity()
  vi.advanceTimersByTime(35_000)
  expect(expired).toHaveBeenCalledOnce()
})

it('jitters event retries without stretching the maximum delay past 30 seconds', () => {
  expect(eventReconnectDelay(1_000, 0)).toBe(800)
  expect(eventReconnectDelay(1_000, 0.5)).toBe(1_000)
  expect(eventReconnectDelay(1_000, 1)).toBe(1_200)
  expect(eventReconnectDelay(30_000, 1)).toBe(30_000)
})

it('retries the hub at least every 10 seconds however long it has been down', () => {
  expect(HUB_EVENT_MAX_RECONNECT_MS).toBe(10_000)
  expect(hubEventReconnectDelay(1_000, 0.5)).toBe(1_000)
  expect(hubEventReconnectDelay(8_000, 1)).toBe(9_600)
  expect(hubEventReconnectDelay(10_000, 0)).toBe(8_000)
  expect(hubEventReconnectDelay(10_000, 1)).toBe(10_000)
})
