import { type ConnectionCause, connectionNoticeDelay, isRefusalCause } from './connection-cause'

export type ConnectionNoticeView = { kind: 'cause'; cause: ConnectionCause } | { kind: 'reconnected' }

/** The event socket, or the reads that refresh the page's state. */
export type ConnectionSource = 'socket' | 'reads'

export const RECONNECTED_NOTICE_MS = 4_000

export interface ConnectionNotices {
  /** The source lost the hub, perhaps for a known cause; its clock starts at `since` or now. */
  lost(source: ConnectionSource, cause?: ConnectionCause, since?: number): void
  found(source: ConnectionSource): void
  setVisible(visible: boolean): void
  stop(): void
}

/**
 * Decides the one waiting notice for a page that lost the hub. A cause shows
 * only once its delay has passed since the first loss, so a normal hub restart
 * shows nothing; once shown, a changed cause replaces it at once. Recovering
 * after a shown notice says "Reconnected." once. A refusal (sign-in or 403) has
 * a notice of its own and shows nothing here. Hidden pages show nothing, and a
 * page shown again starts every clock afresh.
 */
export function createConnectionNotices(
  publish: (socketLost: boolean, notice: ConnectionNoticeView | undefined) => void,
): ConnectionNotices {
  const since = new Map<ConnectionSource, number>()
  let cause: ConnectionCause | undefined
  let notice: ConnectionNoticeView | undefined
  let visible = true
  let timer: ReturnType<typeof setTimeout> | undefined
  let published = ''

  const clearTimer = () => {
    if (timer !== undefined) clearTimeout(timer)
    timer = undefined
  }
  const emit = () => {
    const socketLost = visible && since.has('socket')
    const key = JSON.stringify([socketLost, notice])
    if (key === published) return
    published = key
    publish(socketLost, notice)
  }
  const update = () => {
    // A "Reconnected." with nothing lost again keeps its own timer.
    if (visible && !since.size && notice?.kind === 'reconnected') return
    clearTimer()
    if (!visible) {
      notice = undefined
    } else if (!since.size) {
      if (notice?.kind === 'cause') {
        notice = { kind: 'reconnected' }
        timer = setTimeout(() => {
          timer = undefined
          notice = undefined
          emit()
        }, RECONNECTED_NOTICE_MS)
      }
    } else if (!cause || isRefusalCause(cause)) {
      notice = undefined
    } else if (notice?.kind === 'cause') {
      notice = { kind: 'cause', cause }
    } else {
      notice = undefined
      const remaining = Math.min(...since.values()) + connectionNoticeDelay(cause) - Date.now()
      if (remaining <= 0) notice = { kind: 'cause', cause }
      else timer = setTimeout(update, remaining)
    }
    emit()
  }

  return {
    lost(source, next, at) {
      if (!since.has(source)) since.set(source, at ?? Date.now())
      if (next) cause = next
      update()
    },
    found(source) {
      if (!since.delete(source)) return
      if (!since.size) cause = undefined
      update()
    },
    setVisible(next) {
      if (visible === next) return
      visible = next
      if (visible) {
        const now = Date.now()
        for (const source of since.keys()) since.set(source, now)
      }
      update()
    },
    stop() {
      clearTimer()
    },
  }
}
