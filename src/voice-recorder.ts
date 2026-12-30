import { useCallback, useEffect, useRef, useState } from 'react'
import { sameAudioOwnerPin, type AudioOwnerPin } from '../shared/audio-owners'
import { DICTATION_OWNER_CHANGED_MESSAGE } from '../shared/dictation'
import { getTranscriptionOwner, transcribeAudio } from './api'
import { keepAudio, ORACLE, UNSAVED, type KeptAudio } from './dictation/kept-audio'
import { useKeepAwake } from './keep-awake'
import { letGo, openMicrophone, type OpenMicrophone } from './microphone'

/** "1:05" for a recording that has run 65 seconds. */
export function recordingDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60)
  return `${minutes}:${String(seconds % 60).padStart(2, '0')}`
}

const MAX_SECONDS = 15 * 60

/**
 * Records from the microphone and hands back what was said, transcribed on
 * the hub like the session composer's recordings. Cancelling discards the
 * recording; one whose text does not come waits to be read (UnfinishedRecording).
 */
export function useVoiceRecorder({
  onTranscript,
  onError,
}: {
  /** Puts it in the message, and answers whether the browser saved that. */
  onTranscript: (text: string) => boolean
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
  const keptRef = useRef<KeptAudio | undefined>(undefined)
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
    microphoneRef.current?.release(chunksRef.current.length > 0)
    microphoneRef.current = undefined
    recorderRef.current = undefined
    setAwake(false)
    setRecording(false)
    setSeconds(0)
  }, [])

  const transcribe = useCallback(async (file: File, owner: AudioOwnerPin | undefined, kept: KeptAudio) => {
    setTranscribing(true)
    try {
      const result = await transcribeAudio(file, owner)
      const text = result.transcript.trim()
      if (!text || callbacks.current.onTranscript(text)) kept.end(true)
      else void kept.leave(UNSAVED)
    } catch (caught) {
      if (!await kept.leave(caught)) callbacks.current.onError(caught instanceof Error ? caught.message : String(caught))
    } finally {
      setTranscribing(false)
    }
  }, [])

  const stop = useCallback((discard = false) => {
    // Asked to stop before the microphone arrived: it is released on arrival.
    if (acquiringRef.current) {
      acquiringRef.current.wanted = false
      letGo()
    }
    // Cancelled at any time before the recorder's stop event, its audio goes nowhere.
    if (discard) discardRef.current = true
    const recorder = recorderRef.current
    if (!recorder) release()
    // Stopped before, its last audio and its stop event are still to come.
    else if (recorder.state !== 'inactive') recorder.stop()
  }, [release])

  const start = useCallback(async (capture?: { owner: AudioOwnerPin | undefined }) => {
    if (recorderRef.current || acquiringRef.current || transcribing || disposedRef.current) {
      letGo()
      return
    }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      letGo()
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
      const kept = keepAudio({ target: ORACLE }, recorder.mimeType || 'audio/webm')
      keptRef.current = kept
      recorder.addEventListener('dataavailable', (event) => {
        if (event.data.size === 0) return
        chunksRef.current.push(event.data)
        kept.append(event.data)
      })
      recorder.addEventListener('stop', () => {
        const chunks = chunksRef.current
        const discarded = discardRef.current
        const mimeType = recorder.mimeType || chunks[0]?.type || 'audio/webm'
        release()
        chunksRef.current = []
        if (discarded || chunks.length === 0) {
          kept.end()
          return
        }
        const extension = mimeType.includes('mp4') ? 'm4a' : 'webm'
        void transcribe(new File(chunks, `recording.${extension}`, { type: mimeType }), owner, kept)
      })
      recorder.addEventListener('error', () => {
        // Its stop event follows, and what was recorded until then is transcribed.
        if (recorder.state !== 'inactive') recorder.stop()
        else release()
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
      microphoneRef.current?.release(false)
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
      if (!recorderRef.current) letGo()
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
      discardRef.current = true
      void keptRef.current?.leave()
      microphoneRef.current?.release(false)
      const recorder = recorderRef.current
      if (recorder && recorder.state !== 'inactive') recorder.stop()
      if (timerRef.current !== undefined) window.clearInterval(timerRef.current)
    }
  }, [])

  return { recording, starting, seconds, transcribing, start, stop }
}
