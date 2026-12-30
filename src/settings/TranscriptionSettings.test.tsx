// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { DictationCapabilities } from '../../shared/dictation'
import { speechModelFacts, type SpeechModel, type TranscriptionModels } from '../../shared/transcription-models'
import { TranscriptionSettings, type TranscriptionSettingsProps } from './TranscriptionSettings'

afterEach(() => {
  cleanup()
})

function model(id: SpeechModel['id'], state: SpeechModel['state'], extra: Partial<SpeechModel> = {}): SpeechModel {
  return { ...speechModelFacts(id), state, ...extra }
}

function listing(change: Partial<TranscriptionModels> = {}): TranscriptionModels {
  return {
    computerName: 'development',
    engine: { name: 'parakeet', threads: 4 },
    models: [
      model('parakeet-ultra', 'in-use'),
      model('nemotron-streaming', 'not-installed'),
      model('zipformer-en', 'installed'),
    ],
    ...change,
  }
}

function setup(props: Partial<TranscriptionSettingsProps> & { models?: TranscriptionModels } = {}) {
  const fetchModels = props.fetchModels ?? vi.fn(async () => props.models ?? listing())
  render(
    <TranscriptionSettings
      fetchCapabilities={props.fetchCapabilities ?? (async (): Promise<DictationCapabilities> => ({ live: true, computerName: 'development' }))}
      fetchModels={fetchModels}
      queryMicrophonePermission={props.queryMicrophonePermission ?? (async () => 'granted')}
    />,
  )
  return { fetchModels }
}

const card = (name: string) => screen.getByRole('listitem', { name })
const benchmarks = (name: string) => within(card(name)).getByRole('group', { name: `Published benchmarks for ${name}` })

describe('Speech to text models', () => {
  it('shows the speed and quality each model’s publisher measured, with the test set, hardware and source', async () => {
    setup()
    const parakeet = await screen.findByRole('listitem', { name: 'Parakeet Ultra' })
    const figures = benchmarks('Parakeet Ultra')
    expect(figures).toHaveTextContent('Speed9,743× real timeLibriSpeech test-clean, one NVIDIA B200 GPU with 128 requests at a time')
    expect(figures).toHaveTextContent('Quality5.80% word errorsAverage of the Open ASR Leaderboard’s 7 English test sets, on an NVIDIA GPU')
    expect(figures).toHaveTextContent('FLEURS: English 3.55%, Portuguese 3.96%')
    expect(within(figures).getByRole('link', { name: 'Moondream model card' })).toHaveAttribute('href', 'https://huggingface.co/moondream/parakeet-ultra')
    expect(figures).toHaveTextContent('Benchmarks from the Moondream model card, Sep 2026.')
    expect(figures).toHaveTextContent('This app runs its int8 sherpa-onnx build on the CPU')
    expect(within(parakeet).getByText('In use')).toBeVisible()
    expect(parakeet).toHaveTextContent('487 MB download, 671 MB on disk')
    expect(parakeet).toHaveTextContent('25 European languages')
    expect(within(parakeet).getByRole('link', { name: 'CC-BY-4.0' })).toHaveAttribute('href', 'https://huggingface.co/moondream/parakeet-ultra')
    // Nothing on the page measures anything.
    expect(screen.queryByRole('button', { name: /Measure/ })).toBeNull()
    expect(screen.queryByRole('img')).toBeNull()
  })

  it('names both sources when speed and quality come from different publications', async () => {
    setup()
    await screen.findByRole('listitem', { name: 'Zipformer English' })
    const figures = benchmarks('Zipformer English')
    expect(figures).toHaveTextContent('26× real timeOne LibriSpeech clip, one CPU thread (real-time factor 0.038)')
    expect(figures).toHaveTextContent('9.79% word errorsLibriSpeech test-other, greedy search, hardware not stated')
    expect(figures).toHaveTextContent('LibriSpeech test-clean 3.94%')
    expect(figures).toHaveTextContent('Benchmarks from the sherpa-onnx documentation (speed, read Dec 2026) and the icefall model card (quality, Feb 2023).')
    expect(within(figures).getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual([
      'https://k2-fsa.github.io/sherpa/onnx/pretrained_models/online-transducer/zipformer-transducer-models.html#csukuangfj-sherpa-onnx-streaming-zipformer-en-20m-2023-02-17-english',
      'https://huggingface.co/desh2608/icefall-asr-librispeech-pruned-transducer-stateless7-streaming-small',
    ])
  })

  it('gives a streaming model’s published capacity where its source gives no real-time factor, installed or not', async () => {
    setup()
    const nemotron = await screen.findByRole('listitem', { name: 'Nemotron 3.5 streaming' })
    expect(within(nemotron).getByText('Not installed')).toBeVisible()
    const figures = benchmarks('Nemotron 3.5 streaming')
    expect(figures).toHaveTextContent('480 live streams at once160 ms chunks, audio not stated, one NVIDIA H100 GPU')
    expect(figures).toHaveTextContent('10.00% word and character errors')
    expect(figures).toHaveTextContent('English 8.88%, Portuguese 6.10%')
    expect(figures).toHaveTextContent('it averages 10.67% when it detects the language itself')
    expect(nemotron).toHaveTextContent('Oracle voice')
    expect(within(nemotron).queryByRole('button')).toBeNull()
  })

  it('says there is no published benchmark for a build the figures were not checked against', async () => {
    setup({ models: listing({ models: [model('parakeet-ultra', 'in-use', { version: 'sherpa-onnx-nemo-parakeet-tdt-0.6b-ultra-int8-2027' })] }) })
    await screen.findByRole('listitem', { name: 'Parakeet Ultra' })
    const figures = benchmarks('Parakeet Ultra')
    expect(figures).toHaveTextContent('SpeedNo published benchmark')
    expect(figures).toHaveTextContent('QualityNo published benchmark')
    expect(figures).not.toHaveTextContent(/\d+(\.\d+)?\s*%|×/)
    expect(within(figures).queryByRole('link')).toBeNull()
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
      models: listing({
        engine: { name: 'parakeet', available: false },
        models: listing().models.map((entry) => entry.id === 'parakeet-ultra' ? { ...entry, state: 'not-installed' } : entry),
      }),
      fetchCapabilities: async () => ({ live: false, reason: 'Live dictation needs the Parakeet engine on development', computerName: 'development' }),
    })
    const facts = await screen.findByRole('group', { name: 'Transcribing computer' })
    expect(await within(facts).findByText('Parakeet, unavailable')).toBeVisible()
    expect(await within(facts).findByText('Live dictation needs the Parakeet engine on development')).toBeVisible()
    expect(within(card('Parakeet Ultra')).getByText('Not installed')).toBeVisible()
  })

  it('still shows the published figures when the transcribing computer cannot say what it holds', async () => {
    setup({
      models: listing({
        computerName: 'Old box',
        engine: undefined,
        unavailable: 'Update Old box to see its speech-to-text models',
        models: listing().models.map((entry) => ({ ...entry, state: 'unknown' })),
      }),
    })
    expect(await screen.findByText('Update Old box to see its speech-to-text models')).toBeVisible()
    expect(within(card('Parakeet Ultra')).getByText('State unknown')).toBeVisible()
    expect(benchmarks('Parakeet Ultra')).toHaveTextContent('9,743× real time')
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
  const ready = (sign: string) =>
    `After a recording, the microphone stays on but muted for up to 5 minutes and records nothing, so ${sign} can stay on that long.`

  it.each([
    ['Chrome', 'Google Inc.', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36',
      'To stop being asked, choose “Allow while visiting the site” when the browser asks.'],
    ['Firefox', '', 'Mozilla/5.0 (X11; Linux x86_64; rv:146.0) Gecko/20100101 Firefox/146.0',
      'To stop being asked, tick “Remember this decision” when Firefox asks.'],
    ['Safari', 'Apple Computer, Inc.', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15',
      'To stop being asked, set Microphone to Allow in Safari’s Settings for This Website.'],
  ])('says how %s stops asking, and that the microphone stays ready until then', async (_browser, vendor, userAgent, way) => {
    vi.spyOn(navigator, 'vendor', 'get').mockReturnValue(vendor)
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(userAgent)
    setup({ queryMicrophonePermission: async () => 'prompt' })
    expect(await screen.findByText('Asks each time')).toBeVisible()
    expect(screen.getByText(/^To stop being asked/)).toHaveTextContent(`${way} ${ready('the browser’s microphone sign')}`)
    cleanup()
    // One that does not say is kept ready the same way.
    setup({ queryMicrophonePermission: async () => 'unknown' })
    expect(await screen.findByText(/^To stop being asked/)).toHaveTextContent(ready('the browser’s microphone sign'))
    vi.restoreAllMocks()
  })

  describe('on an iPhone or iPad', () => {
    const iPhone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.4 Mobile/15E148 Safari/604.1'
    const iPad = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.4 Safari/605.1.15'
    const device = (userAgent: string, installed: boolean) => {
      vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(userAgent)
      Object.defineProperty(navigator, 'maxTouchPoints', { configurable: true, value: 5 })
      Object.defineProperty(navigator, 'standalone', { configurable: true, value: installed })
    }

    afterEach(() => {
      vi.restoreAllMocks()
      Reflect.deleteProperty(navigator, 'maxTouchPoints')
      Reflect.deleteProperty(navigator, 'standalone')
    })

    it.each([['iPhone', iPhone], ['iPad', iPad]])('says what the installed app cannot change on an %s', async (_label, userAgent) => {
      device(userAgent, true)
      setup({ queryMicrophonePermission: async () => 'prompt' })
      expect(await screen.findByText(/^iPhone and iPad ask once each time you open the installed app\./)).toHaveTextContent(
        ready('the orange dot'),
      )
      expect(screen.queryByText(/Allow while visiting the site/)).not.toBeInTheDocument()
    })

    it('says where a browser tab can allow it for good', async () => {
      device(iPhone, false)
      setup({ queryMicrophonePermission: async () => 'prompt' })
      expect(await screen.findByText(/website settings/)).toHaveTextContent(
        `To stop being asked, allow the microphone in the browser’s website settings. ${ready('the orange dot')}`,
      )
      expect(screen.queryByText(/Allow while visiting the site/)).not.toBeInTheDocument()
    })

    it('says nothing more once it is allowed, and still explains a blocked one', async () => {
      device(iPhone, true)
      setup()
      expect(await screen.findByText('Allowed')).toBeVisible()
      expect(screen.queryByText(/orange dot/)).not.toBeInTheDocument()
      cleanup()
      setup({ queryMicrophonePermission: async () => 'denied' })
      expect(await screen.findByText(/Allow the microphone in this site’s settings/)).toBeVisible()
    })
  })

  it('reports a blocked or unreadable permission without guessing', async () => {
    setup({ queryMicrophonePermission: async () => 'denied' })
    expect(await screen.findByText('Blocked')).toBeVisible()
    cleanup()
    setup({ queryMicrophonePermission: async () => { throw new TypeError('microphone is not a permission name') } })
    expect(await screen.findByText('This browser does not report it')).toBeVisible()
  })
})
