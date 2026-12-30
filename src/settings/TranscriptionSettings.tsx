import { useCallback, useEffect, useRef, useState } from 'react'
import { sameAudioOwnerPin, type AudioOwnerPin } from '../../shared/audio-owners'
import type { DictationCapabilities } from '../../shared/dictation'
import {
  speechModelFacts,
  type SpeechModelId,
  type TranscriptionModelAction,
  type TranscriptionModels,
} from '../../shared/transcription-models'
import { fetchTranscriptionModels, manageTranscriptionModel } from '../api'
import { fetchDictationCapabilities } from '../dictation/live-dictation-client'
import { microphonePermission } from '../microphone'
import { installedAsApp, onIPhoneOrIPad } from '../pwa'
import { SpeechModelCard, type SpeechModelControl } from './SpeechModelCard'

type MicrophonePermission = PermissionState | 'unknown'

export interface TranscriptionSettingsProps {
  fetchModels?: (signal?: AbortSignal) => Promise<TranscriptionModels>
  manageModel?: (action: TranscriptionModelAction, modelId: SpeechModelId, owner?: AudioOwnerPin) => Promise<TranscriptionModels>
  fetchCapabilities?: () => Promise<DictationCapabilities>
  queryMicrophonePermission?: () => Promise<MicrophonePermission>
  /** How often a download or switch in progress is read. */
  pollMs?: number
}

const permissionLabels: Record<MicrophonePermission, string> = {
  granted: 'Allowed',
  prompt: 'Asks each time',
  denied: 'Blocked',
  unknown: 'This browser does not report it',
}

const engineNames = { parakeet: 'Parakeet' } as const

/** Where focus goes in a card when the control that had it goes away: the next thing to press, else its name. */
const FOCUS_ORDER: readonly SpeechModelControl[] = ['keep', 'cancel', 'download', 'use', 'delete']

/** How this browser stops asking for the microphone, where it can. */
function askingAdvice(): string {
  if (onIPhoneOrIPad()) {
    return installedAsApp()
      ? 'iPhone and iPad ask once each time you open the installed app.'
      : 'To stop being asked, allow the microphone in the browser’s website settings.'
  }
  if (navigator.userAgent.includes('Firefox/')) return 'To stop being asked, tick “Remember this decision” when Firefox asks.'
  if (navigator.vendor.startsWith('Apple')) return 'To stop being asked, set Microphone to Allow in Safari’s Settings for This Website.'
  return 'To stop being asked, choose “Allow while visiting the site” when the browser asks.'
}

function messageOf(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback
}

/**
 * The speech-to-text models of the computer that transcribes for this hub,
 * with the speed and quality their publishers measured, downloading,
 * switching, and deleting them there, and this browser's microphone
 * permission.
 */
export function TranscriptionSettings({
  fetchModels = fetchTranscriptionModels,
  manageModel = manageTranscriptionModel,
  fetchCapabilities = fetchDictationCapabilities,
  queryMicrophonePermission = microphonePermission,
  pollMs = 1_000,
}: TranscriptionSettingsProps) {
  const [models, setModels] = useState<TranscriptionModels>()
  const [loadError, setLoadError] = useState<string>()
  const [attempt, setAttempt] = useState(0)
  const [capabilities, setCapabilities] = useState<DictationCapabilities | 'failed'>()
  const [microphone, setMicrophone] = useState<MicrophonePermission>()
  const [pending, setPending] = useState<{ modelId: SpeechModelId; action: TranscriptionModelAction }>()
  const [errors, setErrors] = useState<Partial<Record<SpeechModelId, string>>>({})
  const [confirming, setConfirming] = useState<{ modelId: SpeechModelId; owner?: AudioOwnerPin }>()
  const [announcement, setAnnouncement] = useState('')
  const [focusRequest, setFocusRequest] = useState<{ modelId: SpeechModelId; control: SpeechModelControl }>()
  const controls = useRef(new Map<string, HTMLElement>())
  const previous = useRef<TranscriptionModels>(undefined)
  const mounted = useRef(true)
  /** The card keyboard focus was last in, until a click or focus elsewhere. */
  const focusedCard = useRef<SpeechModelId>(undefined)
  const section = useRef<HTMLElement>(null)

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

  // Follows a download or switch, started here or anywhere else, until the list shows how it ended.
  useEffect(() => {
    if (!models?.download && !models?.switching) return
    const request = new AbortController()
    const timer = setTimeout(() => {
      fetchModels(request.signal).then(
        (listed) => {
          if (request.signal.aborted) return
          // A computer out of reach for a moment has not ended what it was doing: keep showing it, and keep asking.
          setModels((last) => (listed.unavailable && last && (last.download || last.switching)
            ? { ...last, unavailable: listed.unavailable }
            : listed))
        },
        // A missed reading is retried at the next interval.
        () => { if (!request.signal.aborted) setModels((last) => (last ? { ...last } : last)) },
      )
    }, pollMs)
    return () => {
      clearTimeout(timer)
      request.abort()
    }
  }, [fetchModels, models, pollMs])

  // Says how a download or switch ended once the list shows it.
  useEffect(() => {
    const before = previous.current
    previous.current = models
    if (!before || !models) return
    const failed = (modelId: SpeechModelId, action: 'download' | 'use', since: string) =>
      models.lastFailure?.modelId === modelId && models.lastFailure.action === action && models.lastFailure.at >= since
        ? models.lastFailure.message
        : undefined
    if (before.download && !models.download) {
      const { modelId, startedAt } = before.download
      const name = speechModelFacts(modelId).name
      const entry = models.models.find((model) => model.id === modelId)
      const failure = failed(modelId, 'download', startedAt)
      // Installed means found where Settings put it: a model Oracle voice runs from elsewhere is in use without that.
      if (failure) setAnnouncement(`Downloading ${name} stopped: ${failure}`)
      else if (entry?.installedBy !== undefined) setAnnouncement(`Downloaded ${name} on ${models.computerName}`)
    }
    if (before.switching && !models.switching) {
      const { modelId, startedAt } = before.switching
      const name = speechModelFacts(modelId).name
      const failure = failed(modelId, 'use', startedAt)
      if (models.engine?.model === modelId) setAnnouncement(`${models.computerName} now transcribes with ${name}`)
      else if (failure) setAnnouncement(`Switching to ${name} failed: ${failure}`)
    }
  }, [models])

  useEffect(() => {
    if (!focusRequest) return
    // Only where the control focus was on went away with the change: a user who moved on keeps their place.
    const lost = !document.activeElement || document.activeElement === document.body
    if (lost && focusedCard.current === focusRequest.modelId) {
      controls.current.get(`${focusRequest.modelId}:${focusRequest.control}`)?.focus()
    }
    setFocusRequest(undefined)
  }, [focusRequest, models, confirming])

  useEffect(() => {
    const follow = (event: Event) => {
      const { target } = event
      const card = event.type === 'focusin' && target instanceof Element && section.current?.contains(target)
        ? target.closest<HTMLElement>('[data-speech-model]')?.dataset.speechModel
        : undefined
      focusedCard.current = card as SpeechModelId | undefined
    }
    document.addEventListener('focusin', follow)
    document.addEventListener('pointerdown', follow)
    return () => {
      document.removeEventListener('focusin', follow)
      document.removeEventListener('pointerdown', follow)
    }
  }, [])

  // A button that a download, switch, or delete removes or disables takes keyboard focus with it; this keeps it in its card.
  useEffect(() => {
    const modelId = focusedCard.current
    if (!modelId || (document.activeElement && document.activeElement !== document.body)) return
    const usable = (control: SpeechModelControl) => {
      const element = controls.current.get(`${modelId}:${control}`)
      return element?.isConnected && !(element instanceof HTMLButtonElement && element.disabled) ? element : undefined
    }
    // While a request is on its way its buttons come back; only then is the name the place to wait.
    const next = FOCUS_ORDER.map(usable).find(Boolean) ?? (pending?.modelId === modelId ? undefined : usable('heading'))
    next?.focus({ preventScroll: true })
  })

  const register = useCallback((modelId: SpeechModelId, control: SpeechModelControl, element: HTMLElement | null) => {
    if (element) controls.current.set(`${modelId}:${control}`, element)
    else controls.current.delete(`${modelId}:${control}`)
  }, [])

  const act = useCallback(async (action: TranscriptionModelAction, modelId: SpeechModelId, owner?: AudioOwnerPin) => {
    setPending({ modelId, action })
    setErrors((current) => ({ ...current, [modelId]: undefined }))
    setAnnouncement('')
    try {
      const listed = await (owner ? manageModel(action, modelId, owner) : manageModel(action, modelId))
      if (!mounted.current) return
      setModels(listed)
      const name = speechModelFacts(modelId).name
      // An end the list already shows is said here; one still on its way is said when a later list shows it.
      if (action === 'use' && !listed.switching && listed.engine?.model === modelId) {
        setAnnouncement(`${listed.computerName} now transcribes with ${name}`)
      }
      if (action === 'cancel-download' && listed.download?.modelId !== modelId) {
        setAnnouncement(`Stopped downloading ${name} on ${listed.computerName}`)
      }
      if (action === 'delete') {
        setConfirming(undefined)
        setAnnouncement(`Deleted ${name} from ${listed.computerName}`)
        setFocusRequest({ modelId, control: 'download' })
      }
    } catch (error) {
      if (!mounted.current) return
      setErrors((current) => ({ ...current, [modelId]: messageOf(error, 'The hub did not answer') }))
      if (action === 'delete') {
        setConfirming(undefined)
        setFocusRequest({ modelId, control: 'delete' })
      }
    } finally {
      if (mounted.current) setPending(undefined)
    }
  }, [manageModel])

  // The latest answer wins; none is dropped because the page redrew meanwhile.
  const capabilityRequests = useRef(0)
  const refreshCapabilities = useCallback(() => {
    const request = ++capabilityRequests.current
    const latest = () => mounted.current && request === capabilityRequests.current
    fetchCapabilities().then(
      (reported) => { if (latest()) setCapabilities(reported) },
      () => { if (latest()) setCapabilities((last) => (typeof last === 'object' ? last : 'failed')) },
    )
  }, [fetchCapabilities])

  useEffect(() => { refreshCapabilities() }, [refreshCapabilities])

  // Live dictation follows the model in use, so ask again once another one takes over or comes up.
  const engineKey = models && !models.unavailable
    ? `${models.engine?.model ?? ''}:${models.engine?.available === false ? 'unavailable' : 'available'}`
    : undefined
  const lastEngineKey = useRef<string>(undefined)
  useEffect(() => {
    if (engineKey === undefined) return
    const before = lastEngineKey.current
    lastEngineKey.current = engineKey
    if (before !== undefined && before !== engineKey) refreshCapabilities()
  }, [engineKey, refreshCapabilities])

  useEffect(() => {
    let current = true
    Promise.resolve().then(queryMicrophonePermission).then(
      (state) => { if (current) setMicrophone(state) },
      () => { if (current) setMicrophone('unknown') },
    )
    return () => { current = false }
  }, [queryMicrophonePermission])

  const reported = typeof capabilities === 'object' ? capabilities : undefined
  const computerName = models?.computerName ?? reported?.computerName
  const engine = models?.engine
  return (
    <section aria-label="Speech to text" className="app-settings-section app-settings-section--wide speech-models" ref={section}>
      <div className="app-settings-section__title">
        <h4>Speech to text</h4>
      </div>
      <p className="dialog-message">
        The models that turn recordings and dictation into text on the computer
        that transcribes for this hub, with the speed and quality their
        publishers measured. Download one, choose the one in use, or delete
        one you no longer need.
      </p>
      <div aria-label="Transcribing computer" className="speech-models__facts" role="group">
        <dl className="transcription-facts">
          <dt>Transcribes on</dt>
          <dd>{computerName ?? (loadError ? 'Unknown' : 'Asking the hub…')}</dd>
          <dt>Engine</dt>
          <dd>{engine
            ? `${engine.model ? speechModelFacts(engine.model).name : engineNames[engine.name]}${engine.available === false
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
      {models && !models.unavailable && !models.manageable ? (
        <p className="dialog-message">Update {models.computerName} to download, delete, and switch its models here.</p>
      ) : null}
      {models ? (
        <ul className="speech-model-list">
          {models.models.map((model) => (
            <SpeechModelCard
              active={models.engine?.model === model.id}
              computerName={models.computerName}
              confirmingDelete={confirming?.modelId === model.id && sameAudioOwnerPin(confirming.owner, models.owner)}
              download={models.download?.modelId === model.id ? models.download : undefined}
              error={errors[model.id]}
              failure={models.lastFailure?.modelId === model.id ? models.lastFailure : undefined}
              key={model.id}
              manageable={models.manageable === true}
              model={model}
              onAction={(action) => {
                if (action === 'delete' &&
                  (confirming?.modelId !== model.id || !sameAudioOwnerPin(confirming.owner, models.owner))) return
                void act(action, model.id, action === 'delete' ? confirming?.owner : models.owner)
              }}
              onConfirmDelete={(open) => {
                setConfirming(open ? { modelId: model.id, owner: models.owner } : undefined)
                if (!open) setFocusRequest({ modelId: model.id, control: 'delete' })
              }}
              otherDownload={Boolean(models.download && models.download.modelId !== model.id)}
              otherSwitch={Boolean(models.switching && models.switching.modelId !== model.id)}
              pending={pending?.modelId === model.id ? pending.action : undefined}
              busy={pending !== undefined}
              register={(control, element) => register(model.id, control, element)}
              switching={models.switching?.modelId === model.id ? models.switching : undefined}
            />
          ))}
        </ul>
      ) : !loadError ? <p className="dialog-message" role="status">Asking the hub…</p> : null}
      <p className="visually-hidden" role="status">{announcement}</p>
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
      {microphone === 'denied' ? (
        <p className="dialog-message">
          Allow the microphone in this site’s settings, next to the address bar.
          On iPhone and iPad, an app added to the Home Screen asks again after
          each launch and has no setting to keep the permission; Safari itself
          keeps it.
        </p>
      ) : microphone && microphone !== 'granted' ? (
        <p className="dialog-message">
          {askingAdvice()} After a recording, the microphone stays on but muted
          for up to 5 minutes and records nothing, so{' '}
          {onIPhoneOrIPad() ? 'the orange dot' : 'the browser’s microphone sign'} can
          stay on that long.
        </p>
      ) : null}
    </section>
  )
}
