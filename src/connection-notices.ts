import { type ConnectionCause, connectionNoticeDelay, isRefusalCause } from './connection-cause'

/** The event socket, or the reads that refresh the page's state. */
export type ConnectionSource = 'socket' | 'reads'

export interface ConnectionNotices {
  /** The source lost the hub, perhaps for a known cause; its clock starts at `since` or now. */
  lost(source: ConnectionSource, cause?: ConnectionCause, since?: number): void
  found(source: ConnectionSource): void
  /** The browser reports its network back: "offline" is no longer the cause. */
  online(): void
  setVisible(visible: boolean): void
  stop(): void
}

const sameCause = (a: ConnectionCause | undefined, b: ConnectionCause | undefined) =>
  JSON.stringify(a) === JSON.stringify(b)

/**
 * Decides the one waiting notice for a page that lost the hub. While the event
 * socket is lost, only its probe names the cause, so failing reads never make
 * the text alternate. A cause shows only once its delay has passed since the
 * first loss, so a normal hub restart shows nothing; once shown, a changed
 * cause replaces it at once, and recovering removes it. A refusal (sign-in or
 * 403) has a notice of its own and shows nothing here. Hidden pages show
 * nothing, and a page shown again starts every clock afresh.
 */
export function createConnectionNotices(
  publish: (socketLost: boolean, cause: ConnectionCause | undefined) => void,
): ConnectionNotices {
  const since = new Map<ConnectionSource, number>()
  const causes = new Map<ConnectionSource, ConnectionCause>()
  let shown: ConnectionCause | undefined
  let visible = true
  let timer: ReturnType<typeof setTimeout> | undefined
  let published: [boolean, ConnectionCause | undefined] | undefined

  const clearTimer = () => {
    if (timer !== undefined) clearTimeout(timer)
    timer = undefined
  }
  const emit = () => {
    const socketLost = visible && since.has('socket')
    if (published && published[0] === socketLost && sameCause(published[1], shown)) return
    published = [socketLost, shown]
    publish(socketLost, shown)
  }
  const update = () => {
    clearTimer()
    // The socket's own cause wins; the reads' fill in while its probe runs.
    const cause = causes.get('socket') ?? causes.get('reads')
    if (!visible || !since.size || !cause || isRefusalCause(cause)) {
      shown = undefined
    } else if (shown) {
      shown = cause
    } else {
      const remaining = Math.min(...since.values()) + connectionNoticeDelay(cause) - Date.now()
      if (remaining <= 0) shown = cause
      else timer = setTimeout(update, remaining)
    }
    emit()
  }

  return {
    lost(source, cause, at) {
      if (!since.has(source)) since.set(source, at ?? Date.now())
      if (cause) causes.set(source, cause)
      update()
    },
    found(source) {
      if (!since.delete(source)) return
      causes.delete(source)
      update()
    },
    online() {
      const now = Date.now()
      for (const [source, cause] of causes) {
        if (cause.kind !== 'offline') continue
        causes.delete(source)
        // A failure after the network is back waits its own grace.
        if (since.has(source)) since.set(source, now)
      }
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
