import { useCallback, useEffect, useRef, useState } from 'react'
import { sameAudioOwnerPin, type AudioOwnerPin } from '../shared/audio-owners'
import { DICTATION_OWNER_CHANGED_MESSAGE } from '../shared/dictation'
import { getTranscriptionOwner, transcribeAudio } from './api'
import { ORACLE_TARGET, voiceRecordings, type VoiceRecording } from './dictation/voice-recordings'
import { useKeepAwake } from './keep-awake'
import { openMicrophone, type OpenMicrophone } from './microphone'

/** "1:05" for a recording that has run 65 seconds. */
export function recordingDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60)
  return `${minutes}:${String(seconds % 60).padStart(2, '0')}`
}

const MAX_SECONDS = 15 * 60

/**
 * Records what is said to Oracle and hands it back, transcribed on the hub
 * like the session composer's recordings. Cancelling discards the recording.
 * One whose transcription fails is kept and tried again
 * (`usePendingRecordings`), and one whose page goes away is found by the next.
 */
export function useVoiceRecorder({
  onTranscript,
  onError,
}: {
  onTranscript: (text: string) => void
  onError: (message: string) => void
}) {
  const [recording, setRecording] = useState(false)
  const [starting, setStarting] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const [transcribing, setTranscribing] = useState(false)
  const recorderRef = useRef<MediaRecorder | undefined>(undefined)
  // The microphone being asked for, and whether it is still wanted when it arrives.
  const acquiringRef = useRef<{ wanted: boolean } | undefined>(undefined)
  const disposedRef = useRef(false)
  const microphoneRef = useRef<OpenMicrophone | undefined>(undefined)
  const chunksRef = useRef<Blob[]>([])
  const keptRef = useRef<VoiceRecording | undefined>(undefined)
  const discardRef = useRef(false)
  const timerRef = useRef<number | undefined>(undefined)
  const [awake, setAwake] = useState(false)
  useKeepAwake(awake)
  const callbacks = useRef({ onTranscript, onError })
  useEffect(() => {
    callbacks.current = { onTranscript, onError }
  })

  const release = useCallback(() => {
    if (timerRef.current !== undefined) {
      window.clearInterval(timerRef.current)
      timerRef.current = undefined
    }
    microphoneRef.current?.release()
    microphoneRef.current = undefined
    recorderRef.current = undefined
    setAwake(false)
    setRecording(false)
    setSeconds(0)
  }, [])

  const transcribe = useCallback(async (file: File, owner: AudioOwnerPin | undefined, kept: VoiceRecording | undefined) => {
    setTranscribing(true)
    try {
      const result = await transcribeAudio(file, owner)
      if (result.transcript.trim()) callbacks.current.onTranscript(result.transcript.trim())
      kept?.drop()
    } catch (caught) {
      if (!kept?.recover(caught)) callbacks.current.onError(caught instanceof Error ? caught.message : String(caught))
    } finally {
      setTranscribing(false)
    }
  }, [])

  const stop = useCallback((discard = false) => {
    // Asked to stop before the microphone arrived: it is released on arrival.
    if (acquiringRef.current) acquiringRef.current.wanted = false
    const recorder = recorderRef.current
    if (!recorder || recorder.state === 'inactive') {
      release()
      return
    }
    discardRef.current = discard
    recorder.stop()
  }, [release])

  const start = useCallback(async (capture?: { owner: AudioOwnerPin | undefined }) => {
    if (recorderRef.current || acquiringRef.current || transcribing || disposedRef.current) return
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      callbacks.current.onError('Microphone recording is not supported in this browser')
      return
    }
    const acquisition = { wanted: true }
    acquiringRef.current = acquisition
    setStarting(true)
    setAwake(true)
    try {
      const current = await getTranscriptionOwner()
      if (!acquisition.wanted || disposedRef.current) return
      if (capture && !sameAudioOwnerPin(capture.owner, current)) throw new Error(DICTATION_OWNER_CHANGED_MESSAGE)
      const owner = capture ? capture.owner : current
      const microphone = await openMicrophone()
      if (!acquisition.wanted || disposedRef.current) {
        microphone.release(false)
        return
      }
      // Held from here, so every way out below releases it.
      microphoneRef.current = microphone
      const preferredType = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm']
        .find((type) => MediaRecorder.isTypeSupported(type))
      const recorder = new MediaRecorder(microphone.stream, preferredType ? { mimeType: preferredType } : undefined)
      recorderRef.current = recorder
      chunksRef.current = []
      discardRef.current = false
      recorder.addEventListener('dataavailable', (event) => {
        if (event.data.size === 0) return
        chunksRef.current.push(event.data)
        keptRef.current ??= voiceRecordings.begin({
          target: ORACLE_TARGET, owner, type: recorder.mimeType || event.data.type || 'audio/webm',
        })
        keptRef.current.append(event.data)
      })
      let ended = false
      const end = () => {
        if (ended) return
        ended = true
        const chunks = chunksRef.current
        const kept = keptRef.current
        const mimeType = recorder.mimeType || chunks[0]?.type || 'audio/webm'
        chunksRef.current = []
        keptRef.current = undefined
        release()
        if (discardRef.current || chunks.length === 0) {
          kept?.drop()
          return
        }
        const extension = mimeType.includes('mp4') ? 'm4a' : 'webm'
        void transcribe(new File(chunks, `recording.${extension}`, { type: mimeType }), owner, kept)
      }
      recorder.addEventListener('stop', end)
      recorder.addEventListener('error', () => {
        // What was recorded before the failure is transcribed. A recorder that
        // stopped by itself gives its last part, then says it stopped.
        if (recorder.state !== 'inactive') recorder.stop()
        else window.setTimeout(end, 1_000)
        callbacks.current.onError('The microphone recording failed')
      })
      recorder.start(1_000)
      const startedAt = Date.now()
      setRecording(true)
      setSeconds(0)
      timerRef.current = window.setInterval(() => {
        const elapsed = Math.floor((Date.now() - startedAt) / 1_000)
        setSeconds(elapsed)
        if (elapsed >= MAX_SECONDS && recorder.state !== 'inactive') recorder.stop()
      }, 250)
    } catch (caught) {
      release()
      if (acquisition.wanted && !disposedRef.current) {
        callbacks.current.onError(
          caught instanceof DOMException && caught.name === 'NotAllowedError'
            ? 'Microphone permission was denied'
            : caught instanceof Error ? caught.message : String(caught),
        )
      }
    } finally {
      if (acquiringRef.current === acquisition) acquiringRef.current = undefined
      if (!disposedRef.current) setStarting(false)
    }
  }, [release, transcribe, transcribing])

  // Leaving never keeps the microphone on, including one still being granted.
  // Set up again on every mount: StrictMode unmounts and remounts once.
  useEffect(() => {
    disposedRef.current = false
    return () => {
      disposedRef.current = true
      if (acquiringRef.current) acquiringRef.current.wanted = false
      keptRef.current?.letGo()
      discardRef.current = true
      const recorder = recorderRef.current
      if (recorder && recorder.state !== 'inactive') recorder.stop()
      if (timerRef.current !== undefined) window.clearInterval(timerRef.current)
      microphoneRef.current?.release()
    }
  }, [])

  return { recording, starting, seconds, transcribing, start, stop }
}
