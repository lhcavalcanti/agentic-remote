import { useId } from 'react'
import { Check } from 'lucide-react'
import {
  formatRealTimeFactor,
  formatSpeechSeconds,
  formatWordErrorRate,
  qualityStep,
  speedStep,
  summarizeMeasurement,
  type MeasurementFailure,
  type MeasurementProgress,
  type MeterStep,
  type SpeechModel,
} from '../../shared/transcription-models'

const stateLabels: Record<SpeechModel['state'], string> = {
  'in-use': 'In use',
  installed: 'Installed',
  'not-installed': 'Not installed',
  unknown: 'State unknown',
}

const useLabels: Record<SpeechModel['use'], string> = {
  transcription: 'Dictation and recordings',
  conversation: 'Oracle voice',
}

export interface SpeechModelCardProps {
  model: SpeechModel
  /** The computer that transcribes for this hub. */
  computerName: string
  now: Date
  /** This model's measurement in progress. */
  progress?: MeasurementProgress
  /** Another model is being measured, or is starting to be. */
  blocked: boolean
  starting: boolean
  failure?: MeasurementFailure
  startError?: string
  onMeasure: () => void
}

/** One model: what it is, how fast and how accurately it transcribed here, and its state. */
export function SpeechModelCard({
  model, computerName, now, progress, blocked, starting, failure, startError, onMeasure,
}: SpeechModelCardProps) {
  const nameId = useId()
  const measurement = model.measurement
  const summary = measurement ? summarizeMeasurement(measurement) : undefined
  const busy = starting || progress !== undefined
  const canMeasure = model.measurable && model.state !== 'unknown' && model.state !== 'not-installed'
  let speed: MeterProps
  let quality: MeterProps
  if (measurement && summary) {
    const source = `measured on ${measurement.computerName}, ${measuredDay(measurement.measuredAt, now)}`
    const rtf = formatRealTimeFactor(summary.realTimeFactor)
    const tenSeconds = `10 s of speech in ${formatSpeechSeconds(summary.secondsPerTenSeconds)}`
    const errors = formatWordErrorRate(summary.quality.overall.rate)
    const { english, portuguese } = summary.quality
    const languages = [
      english ? `English ${formatWordErrorRate(english.rate)}` : undefined,
      portuguese ? `Portuguese ${formatWordErrorRate(portuguese.rate)}` : undefined,
    ].filter((line): line is string => Boolean(line)).join(', ')
    const harder = summary.harder ? `${formatWordErrorRate(summary.harder.rate)} on noisy and interrupted clips` : undefined
    speed = {
      label: 'Speed',
      step: speedStep(summary.realTimeFactor),
      value: `${rtf} real time`,
      details: [tenSeconds],
      name: `Speed ${speedStep(summary.realTimeFactor)} of 5: ${rtf} real time, ${tenSeconds}, ${source}`,
    }
    const qualityDetails = [languages, harder].filter((line): line is string => Boolean(line))
    quality = {
      label: 'Quality',
      step: qualityStep(summary.quality.overall.rate),
      value: `${errors} word errors`,
      details: qualityDetails,
      name: [`Quality ${qualityStep(summary.quality.overall.rate)} of 5: ${errors} word errors on clean speech`, ...qualityDetails, source].join(', '),
    }
  } else {
    const where = `Not measured on ${computerName}`
    speed = { label: 'Speed', value: where, name: `Speed: not measured on ${computerName}` }
    quality = { label: 'Quality', value: where, name: `Quality: not measured on ${computerName}` }
  }

  return (
    <li aria-labelledby={nameId} className="speech-model">
      <div className="speech-model__header">
        <h5 id={nameId}>{model.name}</h5>
        <span className={`speech-model__state speech-model__state--${model.state}`}>
          {model.state === 'in-use' ? <Check aria-hidden="true" size={13} strokeWidth={2.5} /> : null}
          {stateLabels[model.state]}
        </span>
      </div>
      <p className="speech-model__description">{model.description}</p>
      <div className="speech-model__meters">
        <Meter {...speed} />
        <Meter {...quality} />
      </div>
      {measurement && summary ? (
        <p className="speech-model__source">
          Measured on {measurement.computerName}, {measuredDay(measurement.measuredAt, now)}, with {measurement.threads}
          {measurement.threads === 1 ? ' thread' : ' threads'} over {summary.clips} clips ({Math.round(summary.audioSeconds)} s of speech).
        </p>
      ) : null}
      {progress ? <MeasurementStatus computerName={computerName} model={model} progress={progress} /> : null}
      {failure && !progress ? <p className="speech-model__problem" role="alert">The last measurement stopped: {failure.message}</p> : null}
      {startError ? <p className="speech-model__problem" role="alert">{startError}</p> : null}
      <div className="speech-model__footer">
        <dl className="speech-model__facts">
          <div><dt>Size</dt><dd>{sizeText(model)}</dd></div>
          <div><dt>Languages</dt><dd>{model.languages}</dd></div>
          <div>
            <dt>Licence</dt>
            <dd>{model.licenceUrl
              ? <a href={model.licenceUrl} rel="noreferrer" target="_blank">{model.licence}</a>
              : model.licence}</dd>
          </div>
          <div><dt>Used for</dt><dd>{useLabels[model.use]}</dd></div>
        </dl>
        {canMeasure ? (
          <div className="speech-model__actions">
            <button
              aria-disabled={busy ? 'true' : undefined}
              className="secondary-button"
              disabled={blocked && !busy}
              onClick={() => {
                if (!busy) onMeasure()
              }}
              type="button"
            >
              Measure on {computerName}
            </button>
          </div>
        ) : null}
      </div>
    </li>
  )
}

interface MeterProps {
  label: string
  step?: MeterStep
  value: string
  details?: string[]
  /** The whole reading in words, for assistive technology. */
  name: string
}

function Meter({ label, step, value, details = [], name }: MeterProps) {
  return (
    <div aria-label={name} className={`speech-meter${step ? '' : ' speech-meter--empty'}`} role="img">
      <span className="speech-meter__label">{label}</span>
      <span className="speech-meter__steps">
        {[1, 2, 3, 4, 5].map((position) => (
          <span className={step && position <= step ? 'speech-meter__step speech-meter__step--on' : 'speech-meter__step'} key={position} />
        ))}
      </span>
      <span className="speech-meter__value">
        {value}
        {details.map((detail) => <small key={detail}>{detail}</small>)}
      </span>
    </div>
  )
}

function MeasurementStatus({ model, computerName, progress }: { model: SpeechModel; computerName: string; progress: MeasurementProgress }) {
  const text = progress.phase === 'waiting'
    ? `Waiting for ${computerName} to finish transcribing`
    : progress.phase === 'preparing'
      ? `Loading ${model.name} on ${computerName}`
      : `Measuring clip ${Math.min(progress.completed + 1, progress.total)} of ${progress.total} on ${computerName}`
  return (
    <div className="speech-model__progress">
      {progress.phase === 'measuring'
        ? <progress aria-label={`Measuring ${model.name}`} max={progress.total} value={progress.completed} />
        : <progress aria-label={`Measuring ${model.name}`} />}
      <span>{text}</span>
    </div>
  )
}

function megabytes(bytes: number): string {
  const value = bytes / 1_000_000
  return value >= 1_000 ? `${(value / 1_000).toFixed(1)} GB` : `${Math.round(value)} MB`
}

function sizeText(model: SpeechModel): string {
  const { downloadBytes, diskBytes } = model
  if (downloadBytes && diskBytes && downloadBytes !== diskBytes) {
    return `${megabytes(downloadBytes)} download, ${megabytes(diskBytes)} on disk`
  }
  const bytes = diskBytes ?? downloadBytes
  return bytes ? megabytes(bytes) : 'Not reported'
}

function measuredDay(iso: string, now: Date): string {
  const date = new Date(iso)
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    ...(date.getFullYear() === now.getFullYear() ? {} : { year: 'numeric' }),
  })
}
