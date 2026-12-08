// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  speechModelFacts,
  type SpeechModel,
  type TranscriptionModelAction,
  type TranscriptionModels,
} from '../../shared/transcription-models'
import { TranscriptionSettings } from './TranscriptionSettings'

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

const at = '2026-12-08T04:00:00.000Z'

function model(id: SpeechModel['id'], state: SpeechModel['state'], extra: Partial<SpeechModel> = {}): SpeechModel {
  return { ...speechModelFacts(id), state, ...extra }
}

/** Parakeet in use from setup, Nemotron not installed, Zipformer as given. */
function listing(zipformer: Partial<SpeechModel> & { state: SpeechModel['state'] }, change: Partial<TranscriptionModels> = {}): TranscriptionModels {
  return {
    computerName: 'development',
    engine: { name: 'parakeet', threads: 4, model: 'parakeet-ultra' },
    manageable: true,
    models: [
      model('parakeet-ultra', 'in-use', { installedBy: 'setup', usedBytes: 671_342_366, removable: false }),
      model('nemotron-streaming', 'not-installed'),
      model('zipformer-en', zipformer.state, zipformer),
    ],
    ...change,
  }
}

const notInstalled = listing({ state: 'not-installed' })
const downloading = (receivedBytes: number) => listing({ state: 'not-installed' }, {
  download: { modelId: 'zipformer-en', phase: 'downloading', receivedBytes, totalBytes: 127_887_156, startedAt: at },
})
const installed = listing({ state: 'installed', installedBy: 'settings', usedBytes: 136_398_588, removable: true })

function setup(
  listings: Array<TranscriptionModels | (() => Promise<TranscriptionModels>)>,
  manage: (action: TranscriptionModelAction, id: SpeechModel['id']) => Promise<TranscriptionModels>,
  fetchCapabilities = vi.fn(async () => ({ live: true, computerName: 'development' })),
) {
  const queue = [...listings]
  const fetchModels = vi.fn(async () => {
    const next = queue.length > 1 ? queue.shift()! : queue[0]
    return typeof next === 'function' ? next() : next
  })
  const manageModel = vi.fn(manage)
  render(
    <TranscriptionSettings
      fetchCapabilities={fetchCapabilities}
      fetchModels={fetchModels}
      manageModel={manageModel}
      pollMs={60_000}
      queryMicrophonePermission={async () => 'granted'}
    />,
  )
  return { fetchModels, manageModel, fetchCapabilities }
}

/** A promise the test settles. */
function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((settle) => { resolve = settle })
  return { promise, resolve }
}

const card = (name: string) => screen.getByRole('listitem', { name })
const poll = async () => { await act(async () => { await vi.advanceTimersByTimeAsync(60_000) }) }

describe('managing speech-to-text models', () => {
  it('downloads a model with its progress, then announces it is installed', async () => {
    const { manageModel } = setup([notInstalled, downloading(64_000_000), installed], async () => downloading(0))
    const zipformer = await screen.findByRole('listitem', { name: 'Zipformer English' })
    vi.useFakeTimers()
    fireEvent.click(within(zipformer).getByRole('button', { name: 'Download 128 MB, Zipformer English' }))
    await act(async () => { await Promise.resolve() })
    expect(manageModel).toHaveBeenCalledWith('download', 'zipformer-en')
    expect(within(zipformer).getByText('Downloading')).toBeVisible()
    // One download at a time: another model waits.
    expect(within(card('Nemotron 3.5 streaming')).getByRole('button', { name: 'Download 475 MB, Nemotron 3.5 streaming' })).toBeDisabled()

    await poll()
    expect(within(zipformer).getByRole('progressbar', { name: 'Downloading Zipformer English' })).toHaveAttribute('value', '64000000')
    expect(zipformer).toHaveTextContent('64 of 128 MB')
    await poll()
    expect(screen.getByText('Downloaded Zipformer English on development')).toHaveAttribute('role', 'status')
    expect(within(zipformer).getByText('Installed')).toBeVisible()
    expect(zipformer).toHaveTextContent('136 MB on disk, downloaded in Settings')
  })

  it('cancels a download in progress', async () => {
    const { manageModel } = setup([downloading(10_000_000)], async (action) => (action === 'cancel-download' ? notInstalled : downloading(0)))
    const zipformer = await screen.findByRole('listitem', { name: 'Zipformer English' })
    fireEvent.click(within(zipformer).getByRole('button', { name: 'Cancel downloading Zipformer English' }))
    await vi.waitFor(() => expect(manageModel).toHaveBeenCalledWith('cancel-download', 'zipformer-en'))
    expect(await within(zipformer).findByRole('button', { name: 'Download 128 MB, Zipformer English' })).toBeEnabled()
  })

  it('switches recordings and dictation to an installed model, showing why it waits, and announces it', async () => {
    const loading = listing({ state: 'installed', installedBy: 'settings', removable: false }, { switching: { modelId: 'zipformer-en', phase: 'loading', startedAt: at } })
    const waiting = { ...loading, switching: { modelId: 'zipformer-en' as const, phase: 'waiting' as const, startedAt: at } }
    const switched: TranscriptionModels = {
      ...installed,
      engine: { name: 'parakeet', threads: 4, model: 'zipformer-en' },
      models: installed.models.map((entry) => entry.id === 'parakeet-ultra'
        ? { ...entry, state: 'installed' }
        : entry.id === 'zipformer-en' ? { ...entry, state: 'in-use', removable: false } : entry),
    }
    const { manageModel } = setup([installed, waiting, switched], async () => loading)
    const zipformer = await screen.findByRole('listitem', { name: 'Zipformer English' })
    vi.useFakeTimers()
    fireEvent.click(within(zipformer).getByRole('button', { name: 'Use for dictation, Zipformer English' }))
    await act(async () => { await Promise.resolve() })
    expect(manageModel).toHaveBeenCalledWith('use', 'zipformer-en')
    expect(zipformer).toHaveTextContent('Loading Zipformer English on development')
    await poll()
    expect(zipformer).toHaveTextContent('Waiting for recordings and dictation on development to finish')
    await poll()
    expect(screen.getByText('development now transcribes with Zipformer English')).toHaveAttribute('role', 'status')
    expect(within(zipformer).getByText('In use')).toBeVisible()
    expect(within(card('Parakeet Ultra')).getByRole('button', { name: 'Use for dictation, Parakeet Ultra' })).toBeEnabled()
    expect(within(zipformer).queryByRole('button', { name: /^Delete/ })).toBeNull()
  })

  it('asks before deleting, starting on Keep, and returns focus where it belongs', async () => {
    const owner = { computerId: 'shown-node', lifecycleGeneration: 'shown-pairing' }
    const { manageModel } = setup([{ ...installed, owner }], async () => ({ ...notInstalled, owner }))
    const zipformer = await screen.findByRole('listitem', { name: 'Zipformer English' })
    const remove = within(zipformer).getByRole('button', { name: 'Delete Zipformer English' })
    fireEvent.click(remove)
    const confirm = within(zipformer).getByRole('group', { name: 'Confirm deleting Zipformer English' })
    expect(confirm).toHaveTextContent('Delete Zipformer English from development? This frees 136 MB, and you can download it again.')
    expect(within(confirm).getByRole('button', { name: 'Keep' })).toHaveFocus()
    fireEvent.click(within(confirm).getByRole('button', { name: 'Keep' }))
    expect(within(zipformer).queryByRole('group', { name: 'Confirm deleting Zipformer English' })).toBeNull()
    expect(within(zipformer).getByRole('button', { name: 'Delete Zipformer English' })).toHaveFocus()
    expect(manageModel).not.toHaveBeenCalled()

    fireEvent.click(within(zipformer).getByRole('button', { name: 'Delete Zipformer English' }))
    fireEvent.click(within(zipformer).getByRole('button', { name: 'Delete' }))
    expect(await screen.findByText('Deleted Zipformer English from development')).toHaveAttribute('role', 'status')
    expect(manageModel).toHaveBeenCalledWith('delete', 'zipformer-en', owner)
    // Focus moves once the list has been redrawn, which can come a moment after the announcement.
    await vi.waitFor(() => expect(within(zipformer).getByRole('button', { name: 'Download 128 MB, Zipformer English' })).toHaveFocus())
  })

  it('keeps each size’s number and unit on one line', async () => {
    setup([installed], async () => installed)
    const zipformer = await screen.findByRole('listitem', { name: 'Zipformer English' })
    expect(zipformer.textContent).toContain('136\u00a0MB on disk')
    fireEvent.click(within(zipformer).getByRole('button', { name: 'Delete Zipformer English' }))
    expect(within(zipformer).getByRole('group', { name: 'Confirm deleting Zipformer English' }).textContent).toContain('frees 136\u00a0MB')
    expect(within(card('Nemotron 3.5 streaming')).getByRole('button', { name: 'Download 475 MB, Nemotron 3.5 streaming' }).textContent)
      .toBe('Download 475\u00a0MB')
  })

  it('announces a switch that ended before its answer came back', async () => {
    const switched: TranscriptionModels = {
      ...installed,
      engine: { name: 'parakeet', threads: 4, model: 'zipformer-en' },
      models: installed.models.map((entry) => entry.id === 'parakeet-ultra'
        ? { ...entry, state: 'installed' }
        : entry.id === 'zipformer-en' ? { ...entry, state: 'in-use', removable: false } : entry),
    }
    setup([installed], async () => switched)
    const zipformer = await screen.findByRole('listitem', { name: 'Zipformer English' })
    fireEvent.click(within(zipformer).getByRole('button', { name: 'Use for dictation, Zipformer English' }))
    expect(await screen.findByText('development now transcribes with Zipformer English')).toHaveAttribute('role', 'status')
  })

  it('announces a cancelled download', async () => {
    setup([downloading(10_000_000)], async () => notInstalled)
    const zipformer = await screen.findByRole('listitem', { name: 'Zipformer English' })
    fireEvent.click(within(zipformer).getByRole('button', { name: 'Cancel downloading Zipformer English' }))
    expect(await screen.findByText('Stopped downloading Zipformer English on development')).toHaveAttribute('role', 'status')
  })

  it('keeps keyboard focus in the card when the button it was on goes away', async () => {
    const loading = listing({ state: 'installed', installedBy: 'settings', removable: false }, { switching: { modelId: 'zipformer-en', phase: 'loading', startedAt: at } })
    setup([installed], async () => loading)
    const zipformer = await screen.findByRole('listitem', { name: 'Zipformer English' })
    const use = within(zipformer).getByRole('button', { name: 'Use for dictation, Zipformer English' })
    use.focus()
    fireEvent.click(use)
    // Nothing is left to press while it switches, so focus stays on the card's name.
    await vi.waitFor(() => expect(within(zipformer).getByRole('heading', { name: 'Zipformer English' })).toHaveFocus())
  })

  it('moves focus on to Use for dictation when the download it was on finishes', async () => {
    vi.useFakeTimers()
    setup([downloading(10_000_000), installed], async () => installed)
    await act(async () => { await vi.advanceTimersByTimeAsync(0) })
    const zipformer = card('Zipformer English')
    within(zipformer).getByRole('button', { name: 'Cancel downloading Zipformer English' }).focus()
    await poll()
    expect(within(zipformer).getByRole('button', { name: 'Use for dictation, Zipformer English' })).toHaveFocus()
  })

  it('leaves focus where a click put it', async () => {
    vi.useFakeTimers()
    setup([downloading(10_000_000), installed], async () => installed)
    await act(async () => { await vi.advanceTimersByTimeAsync(0) })
    const zipformer = card('Zipformer English')
    const cancel = within(zipformer).getByRole('button', { name: 'Cancel downloading Zipformer English' })
    cancel.focus()
    fireEvent.pointerDown(document.body)
    cancel.blur()
    await poll()
    expect(within(zipformer).getByRole('button', { name: 'Use for dictation, Zipformer English' })).toBeVisible()
    expect(document.body).toHaveFocus()
  })

  it('keeps following a download through a moment the transcribing computer is offline', async () => {
    const offline: TranscriptionModels = {
      computerName: 'development',
      models: installed.models.map((entry) => ({ ...speechModelFacts(entry.id), state: 'unknown' })),
      unavailable: 'development is offline',
    }
    vi.useFakeTimers()
    setup([downloading(10_000_000), offline, installed], async () => installed)
    await act(async () => { await vi.advanceTimersByTimeAsync(0) })
    const zipformer = card('Zipformer English')
    await poll()
    expect(screen.getByText('development is offline')).toBeVisible()
    expect(within(zipformer).getByRole('progressbar', { name: 'Downloading Zipformer English' })).toBeVisible()
    await poll()
    expect(screen.getByText('Downloaded Zipformer English on development')).toHaveAttribute('role', 'status')
    expect(screen.queryByText('development is offline')).toBeNull()
  })

  it('lets one change run at a time', async () => {
    const answer = deferred<TranscriptionModels>()
    setup([installed], async () => answer.promise)
    const zipformer = await screen.findByRole('listitem', { name: 'Zipformer English' })
    const nemotron = () => within(card('Nemotron 3.5 streaming')).getByRole('button', { name: 'Download 475 MB, Nemotron 3.5 streaming' })
    expect(nemotron()).toBeEnabled()
    fireEvent.click(within(zipformer).getByRole('button', { name: 'Delete Zipformer English' }))
    fireEvent.click(within(zipformer).getByRole('button', { name: 'Delete' }))
    expect(nemotron()).toBeDisabled()
    await act(async () => { answer.resolve(notInstalled) })
    expect(nemotron()).toBeEnabled()
  })

  it('offers to download a model Oracle voice runs from a directory Settings cannot switch to', async () => {
    const voiceOnly = listing({ state: 'not-installed' }, {
      models: installed.models.map((entry) => entry.id === 'nemotron-streaming' ? { ...entry, state: 'in-use', oracleVoice: true } : entry),
    })
    setup([voiceOnly], async () => voiceOnly)
    const nemotron = await screen.findByRole('listitem', { name: 'Nemotron 3.5 streaming' })
    expect(within(nemotron).getByText('Oracle voice')).toBeVisible()
    expect(within(nemotron).getByRole('button', { name: 'Download 475 MB, Nemotron 3.5 streaming' })).toBeEnabled()
    expect(within(nemotron).queryByRole('button', { name: /^Use for dictation/ })).toBeNull()
  })

  it('says a download stopped, not that it finished, for a model Oracle voice runs from elsewhere', async () => {
    const voiceOnly = (change: Partial<TranscriptionModels>) => listing({ state: 'not-installed' }, {
      models: installed.models.map((entry) => entry.id === 'nemotron-streaming' ? { ...entry, state: 'in-use', oracleVoice: true } : entry),
      ...change,
    })
    const started = voiceOnly({
      download: { modelId: 'nemotron-streaming', phase: 'downloading', receivedBytes: 1, totalBytes: 475_273_363, startedAt: at },
    })
    const failed = voiceOnly({
      lastFailure: { modelId: 'nemotron-streaming', action: 'download', message: 'The download of Nemotron 3.5 streaming does not match its pinned checksum', at },
    })
    vi.useFakeTimers()
    setup([started, failed], async () => failed)
    await act(async () => { await vi.advanceTimersByTimeAsync(0) })
    await poll()
    expect(screen.getByText('Downloading Nemotron 3.5 streaming stopped: The download of Nemotron 3.5 streaming does not match its pinned checksum'))
      .toHaveAttribute('role', 'status')
    expect(screen.queryByText(/^Downloaded/)).toBeNull()
  })

  it('leaves focus where the user moved it in the same card while a delete was on its way', async () => {
    const answer = deferred<TranscriptionModels>()
    setup([installed], async () => answer.promise)
    const zipformer = await screen.findByRole('listitem', { name: 'Zipformer English' })
    fireEvent.click(within(zipformer).getByRole('button', { name: 'Delete Zipformer English' }))
    fireEvent.click(within(zipformer).getByRole('button', { name: 'Delete' }))
    const licence = within(zipformer).getByRole('link', { name: 'Apache-2.0' })
    licence.focus()
    await act(async () => { answer.resolve(notInstalled) })
    expect(await screen.findByText('Deleted Zipformer English from development')).toBeInTheDocument()
    expect(licence).toHaveFocus()
  })

  it('leaves focus where the user moved it while a delete was on its way', async () => {
    const answer = deferred<TranscriptionModels>()
    setup([installed], async () => answer.promise)
    const zipformer = await screen.findByRole('listitem', { name: 'Zipformer English' })
    fireEvent.click(within(zipformer).getByRole('button', { name: 'Delete Zipformer English' }))
    fireEvent.click(within(zipformer).getByRole('button', { name: 'Delete' }))
    const elsewhere = screen.getByRole('group', { name: 'Microphone in this browser' }).ownerDocument.createElement('button')
    document.body.append(elsewhere)
    elsewhere.focus()
    await act(async () => { answer.resolve(notInstalled) })
    expect(await screen.findByText('Deleted Zipformer English from development')).toBeInTheDocument()
    expect(elsewhere).toHaveFocus()
    elsewhere.remove()
  })

  it('names the model in use as the engine, and asks again whether live dictation works after a switch', async () => {
    const switched: TranscriptionModels = {
      ...installed,
      engine: { name: 'parakeet', threads: 4, model: 'zipformer-en' },
      models: installed.models.map((entry) => entry.id === 'parakeet-ultra'
        ? { ...entry, state: 'installed' }
        : entry.id === 'zipformer-en' ? { ...entry, state: 'in-use', removable: false } : entry),
    }
    const fetchCapabilities = vi.fn()
      .mockResolvedValueOnce({ live: false, reason: 'Parakeet is unavailable on development', computerName: 'development' })
      .mockResolvedValue({ live: true, computerName: 'development' })
    setup([installed], async () => switched, fetchCapabilities)
    const facts = await screen.findByRole('group', { name: 'Transcribing computer' })
    await vi.waitFor(() => expect(facts).toHaveTextContent('EngineParakeet Ultra, 4 threads'))
    expect(facts).toHaveTextContent('Live dictationParakeet is unavailable on development')
    fireEvent.click(within(card('Zipformer English')).getByRole('button', { name: 'Use for dictation, Zipformer English' }))
    await vi.waitFor(() => expect(facts).toHaveTextContent('EngineZipformer English, 4 threads'))
    await vi.waitFor(() => expect(facts).toHaveTextContent('Live dictationAvailable'))
    expect(fetchCapabilities).toHaveBeenCalledTimes(2)
  })

  it('says why a model cannot be deleted', async () => {
    setup([installed], async () => installed)
    const parakeet = await screen.findByRole('listitem', { name: 'Parakeet Ultra' })
    expect(within(parakeet).queryByRole('button', { name: /^Delete/ })).toBeNull()
    expect(parakeet).toHaveTextContent('671 MB on disk, installed by setup')
  })

  it('shows a refusal or failure on its card, with a way to try again', async () => {
    const failed = listing({ state: 'not-installed' }, {
      lastFailure: { modelId: 'zipformer-en', action: 'download', message: 'The download of Zipformer English does not match its pinned checksum', at },
    })
    const manageModel = vi.fn<(action: TranscriptionModelAction, id: SpeechModel['id']) => Promise<TranscriptionModels>>()
      .mockRejectedValueOnce(new Error('Not enough free space on development for Zipformer English: it needs 364 MB and 50 MB is free'))
      .mockResolvedValue(downloading(0))
    setup([failed], manageModel)
    const zipformer = await screen.findByRole('listitem', { name: 'Zipformer English' })
    expect(within(zipformer).getByRole('alert')).toHaveTextContent('The download of Zipformer English does not match its pinned checksum')
    fireEvent.click(within(zipformer).getByRole('button', { name: 'Download 128 MB, Zipformer English' }))
    expect(await within(zipformer).findByText('Not enough free space on development for Zipformer English: it needs 364 MB and 50 MB is free'))
      .toHaveAttribute('role', 'alert')
    fireEvent.click(within(zipformer).getByRole('button', { name: 'Download 128 MB, Zipformer English' }))
    await vi.waitFor(() => expect(manageModel).toHaveBeenCalledTimes(2))
  })

  it('offers nothing to manage on a computer that cannot, and says to update it', async () => {
    setup([{ ...installed, manageable: undefined }], async () => installed)
    await screen.findByRole('listitem', { name: 'Zipformer English' })
    expect(screen.queryByRole('button', { name: /^(Download|Use|Delete)/ })).toBeNull()
    expect(screen.getByText('Update development to download, delete, and switch its models here.')).toBeVisible()
  })
})
