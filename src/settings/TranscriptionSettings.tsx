import { useEffect, useState } from 'react'
import type { DictationCapabilities } from '../../shared/dictation'
import type { TranscriptionModels } from '../../shared/transcription-models'
import { fetchTranscriptionModels } from '../api'
import { fetchDictationCapabilities } from '../dictation/live-dictation-client'
import { SpeechModelCard } from './SpeechModelCard'

type MicrophonePermission = PermissionState | 'unknown'

export interface TranscriptionSettingsProps {
  fetchModels?: (signal?: AbortSignal) => Promise<TranscriptionModels>
  fetchCapabilities?: () => Promise<DictationCapabilities>
  queryMicrophonePermission?: () => Promise<PermissionState>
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

function messageOf(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback
}

/**
 * The speech-to-text models of the computer that transcribes for this hub,
 * with the speed and quality their publishers measured, and this browser's
 * microphone permission.
 */
export function TranscriptionSettings({
  fetchModels = fetchTranscriptionModels,
  fetchCapabilities = fetchDictationCapabilities,
  queryMicrophonePermission = browserMicrophonePermission,
}: TranscriptionSettingsProps) {
  const [models, setModels] = useState<TranscriptionModels>()
  const [loadError, setLoadError] = useState<string>()
  const [attempt, setAttempt] = useState(0)
  const [capabilities, setCapabilities] = useState<DictationCapabilities | 'failed'>()
  const [microphone, setMicrophone] = useState<MicrophonePermission>()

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

  const reported = typeof capabilities === 'object' ? capabilities : undefined
  const computerName = models?.computerName ?? reported?.computerName
  const engine = models?.engine
  return (
    <section aria-label="Speech to text" className="app-settings-section app-settings-section--wide speech-models">
      <div className="app-settings-section__title">
        <h4>Speech to text</h4>
      </div>
      <p className="dialog-message">
        The models that turn recordings and dictation into text on the computer
        that transcribes for this hub, with the speed and quality their
        publishers measured.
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
          {models.models.map((model) => <SpeechModelCard key={model.id} model={model} />)}
        </ul>
      ) : !loadError ? <p className="dialog-message" role="status">Asking the hub…</p> : null}
      <details className="speech-models__method">
        <summary>About these benchmarks</summary>
        <p>
          Each figure comes from the model’s maker or the project that packages
          it, measured on their own test sets and hardware, so compare them with
          care. Most ran full-precision models on datacenter GPUs; this app runs
          smaller int8 builds on the transcribing computer’s CPU, which is
          slower.
        </p>
        <p>
          Speed is how many seconds of audio one device transcribes in a second,
          or, for a streaming model whose source gives no such figure, how many
          live streams one device keeps up with at once. Quality is the share of
          words transcribed wrong: the source’s average over several test sets
          when it gives one, otherwise its hardest English test set.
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
