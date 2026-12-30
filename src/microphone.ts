/** How long the microphone stays ready, muted, after a recording. */
const READY_MS = 5 * 60_000
/** How long one handed over waits for the recording that is to take it. */
const HANDOVER_MS = 10_000
/** Safari forgets a permission it asked for one minute after recording ended; a little longer, to be sure. */
const SAFARI_FORGETS_MS = 90_000

const CONSTRAINTS: MediaStreamConstraints = {
  // Browsers turn gain control on unasked; Oracle's Conversation counts on it.
  audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true },
}

export interface OpenMicrophone {
  readonly stream: MediaStream
  /**
   * Ends this use of the microphone. One that was not `used` is not kept ready,
   * and one handed over only until a recording that starts now can take it.
   */
  release(used?: boolean | 'handover'): void
}

let ready: { stream: MediaStream; forget(): void } | undefined
let prompted: PermissionStatus | undefined
let streams = 0
let lastStopped = -Infinity

/**
 * The browser's permission for the microphone. Safari calls one it asked for
 * granted while it records and for a minute after, and then asks again, so
 * there `prompt` stands for that long once it was seen. The answer that said it
 * changes only when the person changes the setting itself.
 */
export async function microphonePermission(): Promise<PermissionState | 'unknown'> {
  try {
    const status = await navigator.permissions.query({ name: 'microphone' as PermissionName })
    const { state } = status
    if (state === 'prompt' && prompted?.state !== 'prompt') {
      if (prompted) prompted.onchange = null
      prompted = status
      status.onchange = () => { if (status.state === 'granted') letGo() }
    }
    const passing = state === 'granted' && prompted?.state === 'prompt' && navigator.vendor.startsWith('Apple') &&
      (streams > 0 || Date.now() - lastStopped < SAFARI_FORGETS_MS)
    return passing ? 'prompt' : state
  } catch {
    return 'unknown'
  }
}

/**
 * The microphone for one recording. Where the browser would ask again for the
 * next one, a microphone that is released stays on, muted, for a few minutes,
 * and the next recording gets it without a question.
 */
export async function openMicrophone(
  mediaDevices: Pick<MediaDevices, 'getUserMedia'> = navigator.mediaDevices,
): Promise<OpenMicrophone> {
  const kept = takeReady()
  let asksAgain = true
  // Read before asking: the answer changes what the browser says.
  if (!kept) void microphonePermission().then((state) => { asksAgain = state !== 'granted' })
  const stream = kept ?? await mediaDevices.getUserMedia(CONSTRAINTS)
  if (!kept) streams += 1
  let released = false
  return {
    stream,
    release(used = true) {
      if (released) return
      released = true
      if (used && asksAgain) keepReady(stream, used === 'handover' ? HANDOVER_MS : READY_MS)
      else stopTracks(stream)
    },
  }
}

function keepReady(stream: MediaStream, forMs: number): void {
  letGo()
  if (!usable(stream) || document.visibilityState === 'hidden') {
    stopTracks(stream)
    return
  }
  const listeners = new AbortController()
  const { signal } = listeners
  for (const track of stream.getTracks()) {
    track.enabled = false
    track.addEventListener('ended', letGo, { signal })
    track.addEventListener('mute', letGo, { signal })
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') letGo()
  }, { signal })
  window.addEventListener('pagehide', letGo, { signal })
  const timer = setTimeout(letGo, forMs)
  ready = {
    stream,
    forget() {
      ready = undefined
      clearTimeout(timer)
      listeners.abort()
    },
  }
  // Allowed for good during the recording, so the next one asks nothing.
  void microphonePermission().then((state) => {
    if (state === 'granted' && ready?.stream === stream) letGo()
  })
}

function takeReady(): MediaStream | undefined {
  if (!ready) return undefined
  const { stream, forget } = ready
  forget()
  if (!usable(stream)) {
    stopTracks(stream)
    return undefined
  }
  for (const track of stream.getTracks()) track.enabled = true
  return stream
}

function letGo(): void {
  if (!ready) return
  const { stream, forget } = ready
  forget()
  stopTracks(stream)
}

/** Neither ended nor silenced by the system, as a phone call does. */
function usable(stream: MediaStream): boolean {
  const tracks = stream.getTracks()
  return tracks.length > 0 && tracks.every((track) => track.readyState === 'live' && !track.muted)
}

function stopTracks(stream: MediaStream): void {
  streams -= 1
  lastStopped = Date.now()
  for (const track of stream.getTracks()) track.stop()
}
