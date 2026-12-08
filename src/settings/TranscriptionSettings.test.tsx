// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { DictationCapabilities } from '../../shared/dictation'
import type {
  ClipMeasurement,
  MeasurementProgress,
  SpeechModel,
  SpeechModelMeasurement,
  TranscriptionModels,
} from '../../shared/transcription-models'
import { TranscriptionSettings, type TranscriptionSettingsProps } from './TranscriptionSettings'

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

const measuredAt = '2026-12-05T18:00:00.000Z'
const day = new Date(measuredAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })

const clip = (fixture: string, language: string, audioSeconds: number, elapsedMs: number, referenceWords: number, edits: number, tags = ['clean']): ClipMeasurement =>
  ({ fixture, language, audioSeconds, elapsedMs, referenceWords, edits, outcome: 'transcribed', tags })

function measurement(modelId: SpeechModel['id'], fixtures: ClipMeasurement[], at = measuredAt): SpeechModelMeasurement {
  return { schemaVersion: 1, modelId, modelVersion: `${modelId}-v1`, engine: 'parakeet', threads: 4, measuredAt: at, computerName: 'development', fixtures }
}

const parakeetMeasured = measurement('parakeet-ultra', [
  clip('en-a.wav', 'en', 10, 700, 20, 1),
  clip('pt-a.wav', 'pt-BR', 10, 700, 20, 0),
  clip('en-noisy.wav', 'en', 5, 350, 10, 5, ['noisy']),
])
const remeasured = measurement('parakeet-ultra', [clip('en-a.wav', 'en', 10, 5_000, 20, 0)], '2026-12-05T19:00:00.000Z')

function model(id: SpeechModel['id'], state: SpeechModel['state'], extra: Partial<SpeechModel> = {}): SpeechModel {
  const facts = {
    'parakeet-ultra': { name: 'Parakeet Ultra', use: 'transcription', downloadBytes: 487_134_290, diskBytes: 671_342_366, languages: '25 European languages', licence: 'CC-BY-4.0', licenceUrl: 'https://huggingface.co/moondream/parakeet-ultra' },
    'nemotron-streaming': { name: 'Nemotron 3.5 streaming', use: 'conversation', downloadBytes: 475_273_363, diskBytes: 684_574_987, languages: '40 language-locales', licence: 'OpenMDW-1.1' },
    'zipformer-en': { name: 'Zipformer English', use: 'conversation', languages: 'English', licence: 'Apache-2.0' },
  } as const
  return { id, description: `${facts[id].name} description.`, version: `${id}-v1`, state, measurable: state === 'in-use' || state === 'installed', ...facts[id], ...extra }
}

function listing(change: Partial<TranscriptionModels> = {}): TranscriptionModels {
  return {
    computerName: 'development',
    engine: { name: 'parakeet', threads: 4 },
    models: [
      model('parakeet-ultra', 'in-use', { measurement: parakeetMeasured }),
      model('nemotron-streaming', 'not-installed'),
      model('zipformer-en', 'not-installed'),
    ],
    ...change,
  }
}

function setup(props: Partial<TranscriptionSettingsProps> & { models?: TranscriptionModels[] } = {}) {
  const queue = [...(props.models ?? [listing()])]
  const fetchModels = props.fetchModels ?? vi.fn(async () => (queue.length > 1 ? queue.shift()! : queue[0]))
  const startMeasurement = props.startMeasurement ?? vi.fn(async (modelId: SpeechModel['id']): Promise<MeasurementProgress> =>
    ({ modelId, phase: 'preparing', completed: 0, total: 9, startedAt: measuredAt }))
  render(
    <TranscriptionSettings
      fetchCapabilities={props.fetchCapabilities ?? (async (): Promise<DictationCapabilities> => ({ live: true, computerName: 'development' }))}
      fetchModels={fetchModels}
      now={() => new Date(measuredAt)}
      pollMs={props.pollMs ?? 5}
      queryMicrophonePermission={props.queryMicrophonePermission ?? (async () => 'granted')}
      startMeasurement={startMeasurement}
    />,
  )
  return { fetchModels, startMeasurement }
}

const card = (name: string) => screen.getByRole('listitem', { name })

describe('Speech to text models', () => {
  it('shows speed and quality as steps with the number and where it was measured', async () => {
    setup()
    const parakeet = await screen.findByRole('listitem', { name: 'Parakeet Ultra' })
    expect(within(parakeet).getByRole('img', {
      name: `Speed 5 of 5: 0.07× real time, 10 s of speech in 0.7 s, measured on development, ${day}`,
    })).toBeVisible()
    expect(within(parakeet).getByRole('img', {
      name: `Quality 5 of 5: 2.5% word errors on clean speech, English 5%, Portuguese 0%, 50% on noisy and interrupted clips, measured on development, ${day}`,
    })).toBeVisible()
    expect(parakeet).toHaveTextContent('0.07× real time')
    expect(parakeet).toHaveTextContent('10 s of speech in 0.7 s')
    expect(parakeet).toHaveTextContent('English 5%, Portuguese 0%')
    expect(parakeet).toHaveTextContent('50% on noisy and interrupted clips')
    expect(parakeet).toHaveTextContent(`Measured on development, ${day}, with 4 threads over 3 clips (25 s of speech)`)
    expect(within(parakeet).getByText('In use')).toBeVisible()
    expect(parakeet).toHaveTextContent('487 MB download, 671 MB on disk')
    expect(parakeet).toHaveTextContent('25 European languages')
    expect(within(parakeet).getByRole('link', { name: 'CC-BY-4.0' })).toHaveAttribute('href', 'https://huggingface.co/moondream/parakeet-ultra')
  })

  it('says a model that is not installed is not measured, without numbers or a way to measure it', async () => {
    setup()
    const nemotron = await screen.findByRole('listitem', { name: 'Nemotron 3.5 streaming' })
    expect(within(nemotron).getByText('Not installed')).toBeVisible()
    expect(within(nemotron).getByRole('img', { name: 'Speed: not measured on development' })).toBeVisible()
    expect(within(nemotron).getByRole('img', { name: 'Quality: not measured on development' })).toBeVisible()
    expect(nemotron).toHaveTextContent('Oracle voice')
    expect(nemotron).not.toHaveTextContent(/\d+(\.\d+)?\s*%|×/)
    expect(within(nemotron).queryByRole('button')).toBeNull()
  })

  it('names the computer that transcribes, its engine, and live dictation', async () => {
    setup()
    const facts = await screen.findByRole('group', { name: 'Transcribing computer' })
    expect(facts).toHaveTextContent('Transcribes ondevelopment')
    expect(facts).toHaveTextContent('EngineParakeet, 4 threads')
    expect(await within(facts).findByText('Available')).toBeVisible()
  })

  it('says when Parakeet has no working model on the transcribing computer', async () => {
    setup({
      models: [listing({
        engine: { name: 'parakeet', available: false },
        models: listing().models.map((entry) => entry.id === 'parakeet-ultra' ? { ...entry, state: 'not-installed', measurable: false, measurement: undefined } : entry),
      })],
      fetchCapabilities: async () => ({ live: false, reason: 'Live dictation needs the Parakeet engine on development', computerName: 'development' }),
    })
    const facts = await screen.findByRole('group', { name: 'Transcribing computer' })
    expect(await within(facts).findByText('Parakeet, unavailable')).toBeVisible()
    expect(await within(facts).findByText('Live dictation needs the Parakeet engine on development')).toBeVisible()
    expect(within(card('Parakeet Ultra')).getByText('Not installed')).toBeVisible()
  })

  it('measures a model on the transcribing computer, shows its progress, and announces the result', async () => {
    const owner = { computerId: 'card-computer', lifecycleGeneration: 'card-generation' }
    const waiting: MeasurementProgress = { modelId: 'parakeet-ultra', phase: 'waiting', completed: 0, total: 9, startedAt: measuredAt }
    // A computer on a later release may measure another model too; only one is measured at a time.
    const twoMeasurable = (change: Partial<TranscriptionModels> = {}) => {
      const listed = listing(change)
      return { ...listed, owner, models: listed.models.map((entry) => entry.id === 'zipformer-en' ? model('zipformer-en', 'installed') : entry) }
    }
    const startMeasurement = vi.fn(async () => waiting)
    const { fetchModels } = setup({
      startMeasurement,
      models: [
        twoMeasurable(),
        twoMeasurable({ measuring: waiting }),
        twoMeasurable({ measuring: { ...waiting, phase: 'measuring', completed: 3 } }),
        { ...listing({ owner }), models: listing().models.map((entry) => entry.id === 'parakeet-ultra' ? { ...entry, measurement: remeasured } : entry) },
      ],
      pollMs: 60_000,
    })
    const parakeet = await screen.findByRole('listitem', { name: 'Parakeet Ultra' })
    const button = within(parakeet).getByRole('button', { name: 'Measure on development' })
    vi.useFakeTimers()
    button.focus()
    fireEvent.click(button)
    await act(async () => { await Promise.resolve() })
    expect(startMeasurement).toHaveBeenCalledWith('parakeet-ultra', owner)
    // Still focusable, so the keyboard does not lose its place.
    expect(button).toHaveFocus()
    expect(button).not.toBeDisabled()
    expect(button).toHaveAttribute('aria-disabled', 'true')
    expect(parakeet).toHaveTextContent('Waiting for development to finish transcribing')
    expect(within(card('Zipformer English')).getByRole('button', { name: 'Measure on development' })).toBeDisabled()

    await act(async () => { await vi.advanceTimersByTimeAsync(60_000) })
    await act(async () => { await vi.advanceTimersByTimeAsync(60_000) })
    expect(within(parakeet).getByRole('progressbar', { name: 'Measuring Parakeet Ultra' })).toHaveAttribute('value', '3')
    expect(parakeet).toHaveTextContent('Measuring clip 4 of 9 on development')

    await act(async () => { await vi.advanceTimersByTimeAsync(60_000) })
    expect(screen.getByText('Measured Parakeet Ultra on development')).toHaveAttribute('role', 'status')
    expect(within(parakeet).getByRole('img', { name: /^Speed 2 of 5: 0\.50× real time/ })).toBeVisible()
    expect(button).not.toHaveAttribute('aria-disabled')
    const calls = vi.mocked(fetchModels).mock.calls.length
    await act(async () => { await vi.advanceTimersByTimeAsync(120_000) })
    expect(vi.mocked(fetchModels).mock.calls.length).toBe(calls)
  })

  it('follows a measurement that was already running when Settings opened, and announces its result', async () => {
    const running: MeasurementProgress = { modelId: 'parakeet-ultra', phase: 'measuring', completed: 5, total: 9, startedAt: measuredAt }
    setup({
      models: [
        listing({ measuring: running }),
        listing({ models: listing().models.map((entry) => entry.id === 'parakeet-ultra' ? { ...entry, measurement: remeasured } : entry) }),
      ],
    })
    const parakeet = await screen.findByRole('listitem', { name: 'Parakeet Ultra' })
    expect(parakeet).toHaveTextContent('Measuring clip 6 of 9 on development')
    expect(await screen.findByText('Measured Parakeet Ultra on development')).toHaveAttribute('role', 'status')
    expect(within(parakeet).getByRole('img', { name: /^Speed 2 of 5: 0\.50× real time/ })).toBeVisible()
  })

  it('says why a measurement could not start or stopped', async () => {
    const startMeasurement = vi.fn(async () => { throw new Error('Update development to measure its speech-to-text models') })
    setup({
      startMeasurement,
      models: [listing({ lastFailure: { modelId: 'parakeet-ultra', message: 'development kept transcribing; measure again when it is idle', at: measuredAt } })],
    })
    const parakeet = await screen.findByRole('listitem', { name: 'Parakeet Ultra' })
    expect(within(parakeet).getByRole('alert')).toHaveTextContent('The last measurement stopped: development kept transcribing; measure again when it is idle')

    fireEvent.click(within(parakeet).getByRole('button', { name: 'Measure on development' }))
    expect(await within(parakeet).findByText('Update development to measure its speech-to-text models')).toHaveAttribute('role', 'alert')
    expect(within(parakeet).getByRole('button', { name: 'Measure on development' })).toBeEnabled()
  })

  it('lists the models without states or measuring when the transcribing computer cannot say', async () => {
    const unknown = listing({
      computerName: 'Old box',
      engine: undefined,
      unavailable: 'Update Old box to see its speech-to-text models',
      models: listing().models.map((entry) => ({ ...entry, state: 'unknown', measurable: false, measurement: undefined })),
    })
    setup({ models: [unknown] })
    expect(await screen.findByText('Update Old box to see its speech-to-text models')).toBeVisible()
    const parakeet = card('Parakeet Ultra')
    expect(within(parakeet).getByText('State unknown')).toBeVisible()
    expect(within(parakeet).getByRole('img', { name: 'Speed: not measured on Old box' })).toBeVisible()
    expect(screen.queryByRole('button', { name: /Measure/ })).toBeNull()
  })

  it('says when the hub cannot list them, and tries again', async () => {
    const fetchModels = vi.fn()
      .mockRejectedValueOnce(new Error('Request failed (500)'))
      .mockResolvedValue(listing())
    setup({ fetchModels })
    expect(await screen.findByRole('alert')).toHaveTextContent('Speech-to-text models could not be loaded: Request failed (500)')
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByRole('listitem', { name: 'Parakeet Ultra' })).toBeVisible()
  })
})

describe('Microphone permission', () => {
  it('explains how to keep a prompted permission', async () => {
    setup({ queryMicrophonePermission: async () => 'prompt' })
    expect(await screen.findByText('Asks each time')).toBeVisible()
    expect(screen.getByText(/Allow while visiting the site/)).toBeVisible()
    expect(screen.getByText(/Home Screen/)).toBeVisible()
  })

  it('reports a blocked or unreadable permission without guessing', async () => {
    setup({ queryMicrophonePermission: async () => 'denied' })
    expect(await screen.findByText('Blocked')).toBeVisible()
    cleanup()
    setup({ queryMicrophonePermission: async () => { throw new TypeError('microphone is not a permission name') } })
    expect(await screen.findByText('This browser does not report it')).toBeVisible()
  })
})
