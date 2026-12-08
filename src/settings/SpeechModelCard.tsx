import { Fragment, useId } from 'react'
import { Check } from 'lucide-react'
import {
  describeQualityBenchmark,
  describeSpeedBenchmark,
  formatBenchmarkDate,
  publishedBenchmarks,
  type BenchmarkSource,
  type SpeechModel,
  type SpeechModelBenchmarks,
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
}

/** One model: what it is, the speed and quality its publishers measured, and its state here. */
export function SpeechModelCard({ model }: SpeechModelCardProps) {
  const nameId = useId()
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
      <PublishedBenchmarks benchmarks={publishedBenchmarks(model)} name={model.name} />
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
    </li>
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
