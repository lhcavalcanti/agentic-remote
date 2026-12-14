// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ComputerSummary } from '../../shared/contracts'
import { audioOwnerBinding } from '../../shared/audio-owners'
import { AudioOwnerSettings } from './AudioOwnerSettings'

afterEach(cleanup)

const hub: ComputerSummary = {
  id: 'hub',
  name: 'Hub',
  isLocal: true,
  online: true,
  lifecycleGeneration: 'hub-generation',
}
const studio: ComputerSummary = {
  id: 'studio',
  name: 'Studio',
  isLocal: false,
  online: true,
  lifecycleGeneration: 'studio-generation',
  voice: {
    available: true,
    sampleRate: 16_000,
    playbackSampleRate: 22_050,
    languages: ['en'],
    sttProfile: 'zipformer',
    ttsVoice: 'lessac',
    resourceClass: 'low',
  },
}

describe('audio owner settings', () => {
  it('shows independent owners and follows a rename by pairing identity', () => {
    render(
      <AudioOwnerSettings
        computers={[hub, { ...studio, name: 'Recording room' }]}
        conversationOwner={audioOwnerBinding(hub)}
        onConversationOwnerChange={vi.fn()}
        onTranscriptionOwnerChange={vi.fn()}
        transcriptionOwner={audioOwnerBinding(studio)}
      />,
    )

    expect(screen.getByLabelText('Dictation and transcription')).toHaveValue(
      JSON.stringify(['studio', 'studio-generation']),
    )
    expect(screen.getByText('Recording room is paired.')).toBeVisible()
    expect(screen.getByLabelText('Conversation')).toHaveValue(
      JSON.stringify(['hub', 'hub-generation']),
    )
    expect(screen.getByText('Hub is paired. Conversation needs a configured voice profile.')).toBeVisible()
  })

  it('requires reselection after replacement and saves the chosen current pairing', () => {
    const save = vi.fn()
    render(
      <AudioOwnerSettings
        computers={[
          hub,
          { ...studio, lifecycleGeneration: 'replacement-generation' },
        ]}
        conversationOwner={audioOwnerBinding(hub)}
        onConversationOwnerChange={vi.fn()}
        onTranscriptionOwnerChange={save}
        transcriptionOwner={audioOwnerBinding(studio)}
      />,
    )

    expect(screen.getByText(/was paired again/i)).toBeVisible()
    fireEvent.change(screen.getByLabelText('Dictation and transcription'), {
      target: {
        value: JSON.stringify(['studio', 'replacement-generation']),
      },
    })
    expect(save).toHaveBeenCalledWith({
      computerId: 'studio',
      lifecycleGeneration: 'replacement-generation',
      computerName: 'Studio',
    })
  })

  it('distinguishes legacy recorded dictation from offline Conversation', () => {
    const legacy = { ...studio, online: false, transcriptionViaHttp: true as const }
    render(
      <AudioOwnerSettings
        computers={[hub, legacy]}
        conversationOwner={audioOwnerBinding(legacy)}
        onConversationOwnerChange={vi.fn()}
        onTranscriptionOwnerChange={vi.fn()}
        transcriptionOwner={audioOwnerBinding(legacy)}
      />,
    )
    expect(screen.getByText('Studio can receive recordings over HTTP. Update it for live dictation.')).toBeVisible()
    expect(screen.getByText('Studio is offline. No audio will be sent.')).toBeVisible()
  })

  it('distinguishes same-name pairings in both controls without using connection details', () => {
    const second = {
      ...studio, id: 'studio-two', lifecycleGeneration: 'second-generation',
      baseUrl: 'https://private-host.invalid', token: 'synthetic-secret',
    }
    const save = vi.fn()
    render(
      <AudioOwnerSettings
        computers={[hub, studio, second]}
        conversationOwner={audioOwnerBinding(studio)}
        onConversationOwnerChange={save}
        onTranscriptionOwnerChange={save}
        transcriptionOwner={audioOwnerBinding(studio)}
      />,
    )
    for (const name of ['Dictation and transcription', 'Conversation']) {
      const select = screen.getByRole('combobox', { name })
      const options = within(select)
      expect(options.getByRole('option', { name: 'Studio (ID: studio)' })).toBeVisible()
      const other = options.getByRole<HTMLOptionElement>('option', { name: 'Studio (ID: studio-two)' })
      fireEvent.change(select, { target: { value: other.value } })
    }
    expect(save.mock.calls).toEqual([[audioOwnerBinding(second)], [audioOwnerBinding(second)]])
  })
})
