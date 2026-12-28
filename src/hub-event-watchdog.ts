import { eventReconnectDelay } from '../shared/event-socket'

// The hub sends a keepalive every 25 s, so one missed by 10 s means the socket is dead.
const HUB_EVENT_SILENCE_MS = 35_000

/** Hub restarts take 10 to 17 s, so a page tries again at least this often. */
export const HUB_EVENT_MAX_RECONNECT_MS = 10_000

export function hubEventReconnectDelay(delay: number, random = Math.random()): number {
  return Math.min(HUB_EVENT_MAX_RECONNECT_MS, eventReconnectDelay(delay, random))
}

export function watchHubEventSocket(
  onSilent: () => void,
  visible: () => boolean,
  expectsTraffic: () => boolean = () => true,
) {
  let timer: ReturnType<typeof setTimeout> | undefined
  const stop = () => {
    clearTimeout(timer)
    timer = undefined
  }
  return {
    stop,
    activity() {
      stop()
      if (!visible() || !expectsTraffic()) return
      timer = setTimeout(() => {
        timer = undefined
        if (visible() && expectsTraffic()) onSilent()
      }, HUB_EVENT_SILENCE_MS)
    },
  }
}
