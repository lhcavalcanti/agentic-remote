const HUB_EVENT_SILENCE_MS = 60_000

export function watchHubEventSocket(onSilent: () => void, visible: () => boolean) {
  let timer: ReturnType<typeof setTimeout> | undefined
  const stop = () => {
    clearTimeout(timer)
    timer = undefined
  }
  return {
    stop,
    activity() {
      stop()
      if (!visible()) return
      timer = setTimeout(() => {
        timer = undefined
        if (visible()) onSilent()
      }, HUB_EVENT_SILENCE_MS)
    },
  }
}
