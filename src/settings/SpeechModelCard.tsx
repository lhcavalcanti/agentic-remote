import { Fragment, useEffect, useId, useRef } from 'react'
import { Check } from 'lucide-react'
import {
  describeQualityBenchmark,
  describeSpeedBenchmark,
  formatBenchmarkDate,
  publishedBenchmarks,
  type BenchmarkSource,
  type DownloadProgress,
  type ManagementFailure,
  type SpeechModel,
  type SpeechModelBenchmarks,
  type SwitchProgress,
  type TranscriptionModelAction,
} from '../../shared/transcription-models'

type Badge = SpeechModel['state'] | 'downloading' | 'oracle-voice'

const badgeLabels: Record<Badge, string> = {
  'in-use': 'In use',
  installed: 'Installed',
  'not-installed': 'Not installed',
  unknown: 'State unknown',
  downloading: 'Downloading',
  'oracle-voice': 'Oracle voice',
}

const installedByLabels: Record<NonNullable<SpeechModel['installedBy']>, string> = {
  setup: 'installed by setup',
  'voice-install': 'installed with voice-install',
  settings: 'downloaded in Settings',
  configured: 'from AGENTIC_REMOTE_PARAKEET_MODEL_DIR',
}

/** What can hold focus in a card: its buttons, its confirmation's Keep, and its name. */
export type SpeechModelControl = 'keep' | 'cancel' | 'download' | 'use' | 'delete' | 'heading'

export interface SpeechModelCardProps {
  model: SpeechModel
  /** The computer that transcribes for this hub. */
  computerName: string
  /** Whether that computer transcribes with this model now. */
  active: boolean
  /** Whether that computer can download, delete, and switch its models. */
  manageable: boolean
  /** This model's download in progress. */
  download?: DownloadProgress
  /** A switch to this model in progress. */
  switching?: SwitchProgress
  /** Another model is downloading, or being switched to, there. */
  otherDownload: boolean
  otherSwitch: boolean
  /** This model's latest failure there. */
  failure?: ManagementFailure
  /** Why the last request about this model was refused. */
  error?: string
  /** A request about this model on its way. */
  pending?: TranscriptionModelAction
  /** A request about any model on its way: one change runs at a time. */
  busy: boolean
  confirmingDelete: boolean
  register: (control: SpeechModelControl, element: HTMLElement | null) => void
  onAction: (action: TranscriptionModelAction) => void
  onConfirmDelete: (open: boolean) => void
}

/** One model: what it is, the speed and quality its publishers measured, its state there, and what can be done with it. */
export function SpeechModelCard({
  model, computerName, active, manageable, download, switching, otherDownload, otherSwitch, failure, error, pending, busy,
  confirmingDelete, register, onAction, onConfirmDelete,
}: SpeechModelCardProps) {
  const nameId = useId()
  const badge: Badge = download
    ? 'downloading'
    : active || (model.state === 'in-use' && !model.oracleVoice)
      ? 'in-use'
      : model.oracleVoice ? 'oracle-voice' : model.state
  // Only a copy this computer found where setup, voice-install, or Settings put it can be switched to.
  const selectable = model.installedBy !== undefined
  return (
    <li aria-labelledby={nameId} className="speech-model" data-speech-model={model.id}>
      <div className="speech-model__header">
        <h5 id={nameId} ref={(element) => register('heading', element)} tabIndex={-1}>{model.name}</h5>
        <span className={`speech-model__state speech-model__state--${badge}`}>
          {badge === 'in-use' ? <Check aria-hidden="true" size={13} strokeWidth={2.5} /> : null}
          {badgeLabels[badge]}
        </span>
      </div>
      <p className="speech-model__description">{model.description}</p>
      <PublishedBenchmarks benchmarks={publishedBenchmarks(model)} name={model.name} />
      <dl className="speech-model__facts">
        <div><dt>Size</dt><dd>{selectable && model.usedBytes !== undefined ? installedSize(model) : sizeText(model)}</dd></div>
        <div><dt>Languages</dt><dd>{model.languages}</dd></div>
        <div>
          <dt>Licence</dt>
          <dd>{model.licenceUrl
            ? <a href={model.licenceUrl} rel="noreferrer" target="_blank">{model.licence}</a>
            : model.licence}</dd>
        </div>
      </dl>
      {download ? <DownloadStatus download={download} name={model.name} /> : null}
      {switching ? <SwitchStatus computerName={computerName} name={model.name} switching={switching} /> : null}
      {failure && !download && !switching ? <p className="speech-model__problem" role="alert">{failure.message}</p> : null}
      {error ? <p className="speech-model__problem" role="alert">{error}</p> : null}
      {manageable && model.state !== 'unknown' ? (
        confirmingDelete ? (
          <DeleteConfirmation
            computerName={computerName}
            model={model}
            onCancel={() => onConfirmDelete(false)}
            onDelete={() => onAction('delete')}
            busy={busy}
            pending={pending === 'delete'}
            register={register}
          />
        ) : (
          <div className="speech-model__actions">
            {download ? (
              <button
                aria-label={`Cancel downloading ${model.name}`}
                className="secondary-button"
                disabled={busy}
                onClick={() => onAction('cancel-download')}
                ref={(element) => register('cancel', element)}
                type="button"
              >
                Cancel
              </button>
            ) : !selectable ? (
              <button
                aria-label={`Download ${megabytes(model.downloadBytes ?? 0)}, ${model.name}`}
                className="secondary-button"
                disabled={otherDownload || busy}
                onClick={() => onAction('download')}
                ref={(element) => register('download', element)}
                type="button"
              >
                Download {shownSize(model.downloadBytes ?? 0)}
              </button>
            ) : (
              <>
                {!active && !switching ? (
                  <button
                    aria-label={`Use for dictation, ${model.name}`}
                    className="secondary-button"
                    disabled={otherSwitch || busy}
                    onClick={() => onAction('use')}
                    ref={(element) => register('use', element)}
                    type="button"
                  >
                    Use for dictation
                  </button>
                ) : null}
                {model.removable ? (
                  <button
                    aria-label={`Delete ${model.name}`}
                    className="secondary-button"
                    disabled={busy}
                    onClick={() => onConfirmDelete(true)}
                    ref={(element) => register('delete', element)}
                    type="button"
                  >
                    Delete
                  </button>
                ) : null}
              </>
            )}
          </div>
        )
      ) : null}
    </li>
  )
}

function DeleteConfirmation({ model, computerName, pending, busy, register, onCancel, onDelete }: {
  model: SpeechModel
  computerName: string
  pending: boolean
  busy: boolean
  register: SpeechModelCardProps['register']
  onCancel: () => void
  onDelete: () => void
}) {
  const keep = useRef<HTMLButtonElement | null>(null)
  // A delete for good never starts focused.
  useEffect(() => { keep.current?.focus() }, [])
  const frees = model.usedBytes ?? model.diskBytes
  return (
    <div aria-label={`Confirm deleting ${model.name}`} className="speech-model__confirmation" role="group">
      <p>
        Delete {model.name} from {computerName}?{frees ? ` This frees ${shownSize(frees)}, and you can download it again.` : ' You can download it again.'}
      </p>
      <div className="speech-model__actions">
        <button
          className="secondary-button"
          disabled={pending}
          onClick={onCancel}
          ref={(element) => {
            keep.current = element
            register('keep', element)
          }}
          type="button"
        >
          Keep
        </button>
        <button className="danger-button" disabled={busy} onClick={onDelete} type="button">
          {pending ? 'Deleting…' : 'Delete'}
        </button>
      </div>
    </div>
  )
}

function DownloadStatus({ download, name }: { download: DownloadProgress; name: string }) {
  const text = download.phase === 'downloading'
    ? `${wholeMegabytes(download.receivedBytes)} of ${shownSize(download.totalBytes)}`
    : download.phase === 'verifying' ? 'Checking the download' : 'Unpacking and installing'
  return (
    <div className="speech-model__progress">
      {download.phase === 'downloading'
        ? <progress aria-label={`Downloading ${name}`} max={download.totalBytes} value={download.receivedBytes} />
        : <progress aria-label={`Installing ${name}`} />}
      <span>{text}</span>
    </div>
  )
}

function SwitchStatus({ switching, name, computerName }: { switching: SwitchProgress; name: string; computerName: string }) {
  return (
    <div className="speech-model__progress">
      <progress aria-label={`Switching to ${name}`} />
      <span>{switching.phase === 'loading'
        ? `Loading ${name} on ${computerName}`
        : `Waiting for recordings and dictation on ${computerName} to finish`}</span>
    </div>
  )
}

function PublishedBenchmarks({ benchmarks, name }: { benchmarks?: SpeechModelBenchmarks; name: string }) {
  const speed = benchmarks?.speed ? describeSpeedBenchmark(benchmarks.speed) : undefined
  const quality = benchmarks?.quality ? describeQualityBenchmark(benchmarks.quality) : undefined
  return (
    <div aria-label={`Published benchmarks for ${name}`} className="speech-model__benchmarks" role="group">
      <dl className="speech-benchmarks">
        <dt>Speed</dt>
        <dd>{speed ? <><strong>{speed.value}</strong><small>{speed.detail}</small></> : <NoBenchmark />}</dd>
        <dt>Quality</dt>
        <dd>
          {quality ? (
            <>
              <strong>{quality.value}</strong>
              <small>{quality.detail}</small>
              {quality.more ? <small>{quality.more}</small> : null}
            </>
          ) : <NoBenchmark />}
        </dd>
      </dl>
      {benchmarks ? <Sources benchmarks={benchmarks} /> : null}
    </div>
  )
}

function NoBenchmark() {
  return <span className="speech-benchmarks__none">No published benchmark</span>
}

/** Who published the figures and when, then how that differs from what runs here. */
function Sources({ benchmarks }: { benchmarks: SpeechModelBenchmarks }) {
  const { speed, quality } = benchmarks
  const cited: Array<{ source: BenchmarkSource; covers?: string }> = speed && quality && speed.source.url !== quality.source.url
    ? [{ source: speed.source, covers: 'speed' }, { source: quality.source, covers: 'quality' }]
    : [speed?.source ?? quality?.source].flatMap((source) => (source ? [{ source }] : []))
  return (
    <p className="speech-model__source">
      Benchmarks from{' '}
      {cited.map(({ source, covers }, index) => (
        <Fragment key={source.url}>
          {index > 0 ? ' and ' : null}
          the <a href={source.url} rel="noreferrer" target="_blank">{source.name}</a>
          {covers
            ? ` (${covers}, ${sourceDate(source)})`
            : `, ${sourceDate(source)}`}
        </Fragment>
      ))}
      . {benchmarks.caveat}
    </p>
  )
}

function sourceDate(source: BenchmarkSource): string {
  const month = formatBenchmarkDate(source.date)
  return source.dated === 'retrieved' ? `read ${month}` : month
}

/** A size as a screen reader names it. */
function megabytes(bytes: number): string {
  const value = bytes / 1_000_000
  return value >= 1_000 ? `${(value / 1_000).toFixed(1)} GB` : `${Math.round(value)} MB`
}

/** A size as it is shown, its number and unit kept on one line. */
function shownSize(bytes: number): string {
  return megabytes(bytes).replace(' ', '\u00a0')
}

/** Received so far, never rounded up to the total before it arrives. */
function wholeMegabytes(bytes: number): string {
  return `${Math.floor(bytes / 1_000_000)}`
}

function installedSize(model: SpeechModel): string {
  const size = `${shownSize(model.usedBytes ?? 0)} on disk`
  return model.installedBy ? `${size}, ${installedByLabels[model.installedBy]}` : size
}

function sizeText(model: SpeechModel): string {
  const { downloadBytes, diskBytes } = model
  if (downloadBytes && diskBytes && downloadBytes !== diskBytes) {
    return `${shownSize(downloadBytes)} download, ${shownSize(diskBytes)} on disk`
  }
  const bytes = diskBytes ?? downloadBytes
  return bytes ? shownSize(bytes) : 'Not reported'
}
