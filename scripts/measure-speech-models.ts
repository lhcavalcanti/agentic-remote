/**
 * Measures this computer's installed speech-to-text models with the module
 * behind Settings → Models → Speech to text, and caches the results in the
 * data directory, where the server reads them.
 *
 *   AGENTIC_REMOTE_TRANSCRIPTION_ENGINE=parakeet \
 *   AGENTIC_REMOTE_PARAKEET_MODEL_DIR=<model directory> \
 *     node --import tsx scripts/measure-speech-models.ts [--models parakeet-ultra,whisper-small] [--data-dir <dir>] [--dry-run]
 *
 * Give it the transcription settings of the computer's service. It cannot see
 * that service's recordings or live dictation, so run it while the computer
 * is idle; it loads a Parakeet worker of its own. With --dry-run the results
 * go to a temporary directory that is removed afterwards, and nothing in the
 * data directory changes except short-lived job files. It prints model
 * names, timings, and error rates, never recognized text.
 */
import { readFileSync } from 'node:fs'
import { mkdtemp, rm } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { parseArgs } from 'node:util'
import {
  SPEECH_MODEL_IDS,
  formatRealTimeFactor,
  formatSpeechSeconds,
  formatWordErrorRate,
  qualityStep,
  speechModelFacts,
  speechModelIdSchema,
  speedStep,
  summarizeMeasurement,
  type SpeechModelId,
} from '../shared/transcription-models.js'
import { resolveDataDirectory } from '../server/paths.js'
import { speechModelPaths } from '../server/speech-model-catalog.js'
import { measurableSpeechModels } from '../server/speech-model-engines.js'
import { SpeechModelMeasurements } from '../server/speech-model-measurement.js'
import { readTranscriptionEngineConfig } from '../server/transcription-engine-config.js'

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: {
      models: { type: 'string' },
      'data-dir': { type: 'string' },
      'dry-run': { type: 'boolean', default: false },
    },
  })
  const dataDirectory = values['data-dir'] ?? resolveDataDirectory()
  const engine = readTranscriptionEngineConfig(process.env, dataDirectory)
  const paths = speechModelPaths(dataDirectory, process.env, engine)
  const measurable = measurableSpeechModels({ dataDirectory, env: process.env, engine, paths })
  const requested = values.models
    ? values.models.split(',').map((id) => speechModelIdSchema.parse(id.trim()))
    : SPEECH_MODEL_IDS.filter((id) => measurable(id))
  const computerName = identityName(dataDirectory)
  const results = values['dry-run']
    ? await mkdtemp(path.join(os.tmpdir(), 'speech-model-measurements-'))
    : dataDirectory
  const measurements = new SpeechModelMeasurements({
    dataDirectory: results,
    computerName: () => computerName,
    model: measurable,
    activity: () => ({ busy: false, started: 0 }),
    log: { info: () => undefined, warn: (details, message) => console.warn(message, JSON.stringify(details)) },
  })
  try {
    const measured: SpeechModelId[] = []
    for (const id of requested) {
      if (!measurable(id)) {
        console.log(`${speechModelFacts(id).name}: not installed here, or not measurable yet`)
        continue
      }
      console.log(`Measuring ${speechModelFacts(id).name} on ${computerName}…`)
      await measurements.start(id)
      await measurements.settled()
      const failure = measurements.lastFailure()
      if (failure) {
        console.error(`${speechModelFacts(id).name}: ${failure.message}`)
        process.exitCode = 1
      } else {
        measured.push(id)
      }
    }
    report(await measurements.results(), measured)
    if (!values['dry-run'] && measured.length > 0) {
      console.log(`\nCached in ${path.join(results, 'transcription', 'model-measurements.json')}`)
    }
  } finally {
    if (values['dry-run']) await rm(results, { recursive: true, force: true })
  }
}

function report(results: Awaited<ReturnType<SpeechModelMeasurements['results']>>, measured: SpeechModelId[]): void {
  if (measured.length === 0) return
  const rate = (value?: { rate: number; edits: number; words: number }) =>
    value ? `${formatWordErrorRate(value.rate)} (${value.edits}/${value.words})` : 'not measured'
  console.log('\n| Model | Engine, threads | Speed | 10 s of speech | Quality: clean WER | English | Portuguese | Harder clips WER | Clips | Measured |')
  console.log('| --- | --- | --- | ---: | --- | ---: | ---: | ---: | ---: | --- |')
  for (const id of measured) {
    const measurement = results[id]!
    const summary = summarizeMeasurement(measurement)
    const { overall, english, portuguese } = summary.quality
    console.log([
      speechModelFacts(id).name,
      `${measurement.engine}, ${measurement.threads}`,
      `${speedStep(summary.realTimeFactor)}/5, ${formatRealTimeFactor(summary.realTimeFactor)} real time`,
      formatSpeechSeconds(summary.secondsPerTenSeconds),
      `${qualityStep(overall.rate)}/5, ${rate(overall)}`,
      rate(english),
      rate(portuguese),
      rate(summary.harder),
      `${summary.clips}, ${summary.audioSeconds.toFixed(1)} s`,
      `${measurement.computerName}, ${measurement.measuredAt}`,
    ].map((cell) => ` ${cell} `).join('|').replace(/^/, '|').concat('|'))
  }
  console.log('\nPer clip, upload to transcript:\n')
  console.log('| Model | Clip | Audio s | ms | Edits/words |')
  console.log('| --- | --- | ---: | ---: | ---: |')
  for (const id of measured) {
    for (const clip of results[id]!.fixtures) {
      const outcome = clip.outcome === 'no-speech' ? ' (no speech)' : ''
      console.log(`| ${speechModelFacts(id).name} | ${clip.fixture} | ${clip.audioSeconds} | ${clip.elapsedMs} | ${clip.edits}/${clip.referenceWords}${outcome} |`)
    }
  }
}

/** The computer's name as its service reports it, read without rewriting node.json. */
function identityName(dataDirectory: string): string {
  try {
    const identity = JSON.parse(readFileSync(path.join(dataDirectory, 'node.json'), 'utf8')) as { name?: unknown }
    if (typeof identity.name === 'string' && identity.name.trim()) {
      return process.env.AGENTIC_REMOTE_NODE_NAME?.trim() || identity.name.trim()
    }
  } catch {}
  return process.env.AGENTIC_REMOTE_NODE_NAME?.trim() || os.hostname()
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error))
  process.exitCode = 1
})
