const HUB_EVENT_SILENCE_MS = 60_000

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
