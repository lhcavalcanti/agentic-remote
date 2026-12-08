// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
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
})
