import { useCallback, useEffect, useRef, useState } from 'react'
import type { AudioOwnerPin } from '../../shared/audio-owners'
import type { DictationCapabilities } from '../../shared/dictation'
import type {
  MeasurementProgress,
  SpeechModelId,
  TranscriptionModels,
} from '../../shared/transcription-models'
import { fetchTranscriptionModels, measureTranscriptionModel } from '../api'
import { fetchDictationCapabilities } from '../dictation/live-dictation-client'
import { SpeechModelCard } from './SpeechModelCard'

type MicrophonePermission = PermissionState | 'unknown'

export interface TranscriptionSettingsProps {
  fetchModels?: (signal?: AbortSignal) => Promise<TranscriptionModels>
  startMeasurement?: (modelId: SpeechModelId, owner?: AudioOwnerPin) => Promise<MeasurementProgress>
  fetchCapabilities?: () => Promise<DictationCapabilities>
  queryMicrophonePermission?: () => Promise<PermissionState>
  /** How often a measurement's progress is read. */
  pollMs?: number
  now?: () => Date
}

const permissionLabels: Record<MicrophonePermission, string> = {
  granted: 'Allowed',
  prompt: 'Asks each time',
  denied: 'Blocked',
  unknown: 'This browser does not report it',
}

const engineNames = { parakeet: 'Parakeet' } as const

async function browserMicrophonePermission(): Promise<PermissionState> {
  const status = await navigator.permissions.query({ name: 'microphone' as PermissionName })
  return status.state
}

const currentTime = () => new Date()

interface Watched {
  modelId: SpeechModelId
  name: string
  /** When the model was last measured before this measurement started. */
  measuredBefore?: string
  startedAt: string
}

function messageOf(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback
}

/**
 * The speech-to-text models of the computer that transcribes for this hub,
 * with how fast and how accurately each one transcribed there, and this
 * browser's microphone permission.
 */
export function TranscriptionSettings({
  fetchModels = fetchTranscriptionModels,
  startMeasurement = measureTranscriptionModel,
  fetchCapabilities = fetchDictationCapabilities,
  queryMicrophonePermission = browserMicrophonePermission,
  pollMs = 1_000,
  now = currentTime,
}: TranscriptionSettingsProps) {
  const [models, setModels] = useState<TranscriptionModels>()
  const [loadError, setLoadError] = useState<string>()
  const [attempt, setAttempt] = useState(0)
  const [capabilities, setCapabilities] = useState<DictationCapabilities | 'failed'>()
  const [microphone, setMicrophone] = useState<MicrophonePermission>()
  const [starting, setStarting] = useState<SpeechModelId>()
  const [startErrors, setStartErrors] = useState<Partial<Record<SpeechModelId, string>>>({})
  const [watched, setWatched] = useState<Watched>()
  const [announcement, setAnnouncement] = useState('')
  const mounted = useRef(true)

  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])

  useEffect(() => {
    const request = new AbortController()
    setLoadError(undefined)
    fetchModels(request.signal).then(
      (listed) => { if (!request.signal.aborted) setModels(listed) },
      (error: unknown) => {
        if (!request.signal.aborted) setLoadError(messageOf(error, 'The hub did not answer'))
      },
    )
    return () => request.abort()
  }, [fetchModels, attempt])

  useEffect(() => {
    let current = true
    fetchCapabilities().then(
      (reported) => { if (current) setCapabilities(reported) },
      () => { if (current) setCapabilities('failed') },
    )
    Promise.resolve().then(queryMicrophonePermission).then(
      (state) => { if (current) setMicrophone(state) },
      () => { if (current) setMicrophone('unknown') },
    )
    return () => { current = false }
  }, [fetchCapabilities, queryMicrophonePermission])

  // Follows a running measurement until the list shows how it ended.
  useEffect(() => {
    if (!models?.measuring && !watched) return
    const request = new AbortController()
    const timer = setTimeout(() => {
      fetchModels(request.signal).then(
        (listed) => { if (!request.signal.aborted) setModels(listed) },
        // A missed reading is retried at the next interval.
        () => { if (!request.signal.aborted) setModels((previous) => (previous ? { ...previous } : previous)) },
      )
    }, pollMs)
    return () => {
      clearTimeout(timer)
      request.abort()
    }
  }, [fetchModels, models, pollMs, watched])

  // A measurement already running, started here or anywhere else, is followed to its end too.
  useEffect(() => {
    const running = models?.measuring
    if (!running || watched?.modelId === running.modelId) return
    const model = models.models.find((entry) => entry.id === running.modelId)
    setWatched({
      modelId: running.modelId,
      name: model?.name ?? running.modelId,
      measuredBefore: model?.measurement?.measuredAt,
      startedAt: running.startedAt,
    })
  }, [models, watched])

  useEffect(() => {
    if (!watched || !models || models.measuring) return
    const measuredAt = models.models.find((entry) => entry.id === watched.modelId)?.measurement?.measuredAt
    const failure = models.lastFailure?.modelId === watched.modelId && models.lastFailure.at >= watched.startedAt
      ? models.lastFailure
      : undefined
    if (measuredAt && measuredAt !== watched.measuredBefore) {
      setAnnouncement(`Measured ${watched.name} on ${models.computerName}`)
    } else if (failure) {
      setAnnouncement(`Measuring ${watched.name} stopped: ${failure.message}`)
    } else {
      setAnnouncement(`Measuring ${watched.name} ended without a result`)
    }
    setWatched(undefined)
  }, [models, watched])

  const measure = useCallback(async (modelId: SpeechModelId) => {
    const model = models?.models.find((entry) => entry.id === modelId)
    if (!models || !model) return
    setStarting(modelId)
    setStartErrors((errors) => ({ ...errors, [modelId]: undefined }))
    setAnnouncement('')
    try {
      const progress = await startMeasurement(modelId, models.owner)
      if (!mounted.current) return
      setWatched({ modelId, name: model.name, measuredBefore: model.measurement?.measuredAt, startedAt: progress.startedAt })
      setModels((previous) => (previous ? { ...previous, measuring: previous.measuring ?? progress } : previous))
    } catch (error) {
      if (mounted.current) {
        setStartErrors((errors) => ({ ...errors, [modelId]: messageOf(error, 'The measurement could not start') }))
      }
    } finally {
      if (mounted.current) setStarting(undefined)
    }
  }, [models, startMeasurement])

  const reported = typeof capabilities === 'object' ? capabilities : undefined
  const computerName = models?.computerName ?? reported?.computerName
  const engine = models?.engine
  const today = now()
  return (
    <section aria-label="Speech to text" className="app-settings-section app-settings-section--wide speech-models">
      <div className="app-settings-section__title">
        <h4>Speech to text</h4>
      </div>
      <p className="dialog-message">
        The models that turn recordings and dictation into text on the computer
        that transcribes for this hub. Each is measured there, on the same short
        English and Portuguese clips.
      </p>
      <div aria-label="Transcribing computer" className="speech-models__facts" role="group">
        <dl className="transcription-facts">
          <dt>Transcribes on</dt>
          <dd>{computerName ?? (loadError ? 'Unknown' : 'Asking the hub…')}</dd>
          <dt>Engine</dt>
          <dd>{engine
            ? `${engineNames[engine.name]}${engine.available === false
              ? ', unavailable'
              : engine.threads ? `, ${engine.threads} ${engine.threads === 1 ? 'thread' : 'threads'}` : ''}`
            : models ? `Not reported by ${models.computerName}` : '…'}</dd>
          <dt>Live dictation</dt>
          <dd>{reported
            ? (reported.live ? 'Available' : reported.reason || 'Unavailable')
            : capabilities === 'failed' ? 'The hub did not say' : '…'}</dd>
        </dl>
        <p className="dialog-message">
          Recordings and dictation never leave your computers.
        </p>
      </div>
      {loadError ? (
        <div className="speech-models__error">
          <p role="alert">Speech-to-text models could not be loaded: {loadError}</p>
          <button className="secondary-button" onClick={() => setAttempt((count) => count + 1)} type="button">Try again</button>
        </div>
      ) : null}
      {models?.unavailable ? <p className="dialog-message" role="status">{models.unavailable}</p> : null}
      {models ? (
        <ul className="speech-model-list">
          {models.models.map((model) => (
            <SpeechModelCard
              blocked={Boolean((models.measuring && models.measuring.modelId !== model.id) || (starting && starting !== model.id))}
              computerName={models.computerName}
              failure={models.lastFailure?.modelId === model.id ? models.lastFailure : undefined}
              key={model.id}
              model={model}
              now={today}
              onMeasure={() => { void measure(model.id) }}
              progress={models.measuring?.modelId === model.id ? models.measuring : undefined}
              startError={startErrors[model.id]}
              starting={starting === model.id}
            />
          ))}
        </ul>
      ) : !loadError ? <p className="dialog-message" role="status">Asking the hub…</p> : null}
      <p className="visually-hidden" role="status">{announcement}</p>
      <details className="speech-models__method">
        <summary>How speed and quality are measured</summary>
        <p>
          Measuring runs nine clips from the FLEURS dataset (CC BY 4.0), about
          55 seconds of English and Brazilian Portuguese with a reference
          transcript each, through the path a recording takes: upload,
          conversion, then the model, after one warm-up clip. It waits while a
          recording or live dictation is being transcribed, measures a clip
          again when one started during it, and keeps the result on that
          computer.
        </p>
        <p>
          Speed is processing time over the length of the audio: 0.10× real time
          transcribes 10 s of speech in 1 s. Its steps are 0.10× or less, 0.20×,
          0.35×, 0.60×, and slower. Quality is the share of words wrong on the
          four clean clips. Its steps are 5% or less, 10%, 15%, 25%, and more.
          Clips with noise, a second voice, a false start, or silence are scored
          apart. A few clips give a rough comparison between models on this
          computer, not a benchmark.
        </p>
      </details>
      <div aria-label="Microphone in this browser" className="speech-models__facts" role="group">
        <dl className="transcription-facts">
          <dt>Microphone in this browser</dt>
          <dd>{microphone ? permissionLabels[microphone] : 'Checking…'}</dd>
        </dl>
      </div>
      {microphone && microphone !== 'granted' ? (
        <p className="dialog-message">
          {microphone === 'denied'
            ? 'Allow the microphone in this site’s settings, next to the address bar. '
            : 'To stop being asked: in Chrome choose “Allow while visiting the site” rather than “Allow this time”; in Firefox tick “Remember this decision”; in Safari set Microphone to Allow in Settings for This Website. '}
          On iPhone and iPad, an app added to the Home Screen asks again after
          each launch and has no setting to keep the permission; Safari itself
          keeps it.
        </p>
      ) : null}
    </section>
  )
}
