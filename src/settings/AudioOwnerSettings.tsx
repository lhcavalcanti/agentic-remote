import type { ComputerSummary } from '../../shared/contracts'
import {
  audioOwnerBinding,
  isAudioOwnerBinding,
  validateAudioOwner,
  type AudioOwnerSetting,
} from '../../shared/audio-owners'
import { SettingScope } from './controls'

function ownerValue(owner: AudioOwnerSetting): string {
  return isAudioOwnerBinding(owner)
    ? JSON.stringify([owner.computerId, owner.lifecycleGeneration])
    : JSON.stringify(['legacy', owner.legacyValue])
}

function currentValue(computer: ComputerSummary): string {
  return JSON.stringify([computer.id, computer.lifecycleGeneration])
}

function optionName(computer: ComputerSummary, options: ComputerSummary[]): string {
  const name = computer.name.trim().toLowerCase()
  if (!options.some((other) => other.id !== computer.id && other.name.trim().toLowerCase() === name)) {
    return computer.name
  }
  return `${computer.name} (${computer.isLocal ? 'this hub' : `ID: ${computer.id}`})`
}

function OwnerSelect({
  computers,
  conversation,
  label,
  onChange,
  owner,
}: {
  computers: ComputerSummary[]
  conversation?: boolean
  label: string
  onChange: (owner: AudioOwnerSetting) => void
  owner?: AudioOwnerSetting
}) {
  const validation = owner ? validateAudioOwner(owner, computers) : undefined
  const selectedComputer = validation?.valid ? validation.computer : undefined
  let availability = 'Loading the selected computer…'
  if (validation && !validation.valid) {
    availability = validation.message
  } else if (!conversation && selectedComputer?.transcriptionViaHttp) {
    availability = `${selectedComputer.name} can receive recordings over HTTP. Update it for live dictation.`
  } else if (selectedComputer && !selectedComputer.online) {
    availability = `${selectedComputer.name} is offline. No audio will be sent.`
  } else if (
    conversation
    && selectedComputer
    && !selectedComputer.isLocal
    && !selectedComputer.voice
  ) {
    availability = `${selectedComputer.name} does not report Conversation support.`
  } else if (
    conversation
    && selectedComputer?.voice
    && !selectedComputer.voice.available
  ) {
    availability = selectedComputer.voice.reason
  } else if (selectedComputer) {
    availability = `${selectedComputer.name} is paired.`
    if (conversation && selectedComputer.isLocal) availability += ' Conversation needs a configured voice profile.'
  }
  const options = computers.filter((computer) => computer.lifecycleGeneration)
  const selectedValue = owner ? ownerValue(owner) : ''
  const selectedIsCurrent = options.some((computer) =>
    currentValue(computer) === selectedValue)

  return (
    <label className="field">
      <span>{label}</span>
      <select
        aria-label={label}
        className="dialog-select"
        disabled={!owner}
        onChange={(event) => {
          const computer = options.find((candidate) =>
            currentValue(candidate) === event.target.value)
          if (computer) onChange(audioOwnerBinding(computer))
        }}
        value={selectedValue}
      >
        {!owner ? <option value="">Loading…</option> : null}
        {owner && !selectedIsCurrent ? (
          <option value={selectedValue}>
            {isAudioOwnerBinding(owner) ? owner.computerName : owner.legacyValue} (reselection required)
          </option>
        ) : null}
        {options.map((computer) => (
          <option key={currentValue(computer)} value={currentValue(computer)}>
            {optionName(computer, options)}{computer.online ? '' : ' (offline)'}
          </option>
        ))}
      </select>
      <small className={validation && !validation.valid ? 'form-error' : 'dialog-message'}>
        {availability}
      </small>
    </label>
  )
}

export function AudioOwnerSettings({
  computers,
  conversationOwner,
  onConversationOwnerChange,
  onTranscriptionOwnerChange,
  transcriptionOwner,
}: {
  computers: ComputerSummary[]
  conversationOwner?: AudioOwnerSetting
  onConversationOwnerChange: (owner: AudioOwnerSetting) => void
  onTranscriptionOwnerChange: (owner: AudioOwnerSetting) => void
  transcriptionOwner?: AudioOwnerSetting
}) {
  return (
    <section className="app-settings-section" id="settings-oracle-audio">
      <div className="app-settings-section__title">
        <h4>Audio computers</h4>
        <SettingScope synced />
      </div>
      <p className="dialog-message">
        Dictation and Conversation can use different computers. A saved choice
        stays with that pairing when it is renamed, and stops sending audio if
        the computer is removed or paired again.
      </p>
      <OwnerSelect
        computers={computers}
        label="Dictation and transcription"
        onChange={onTranscriptionOwnerChange}
        owner={transcriptionOwner}
      />
      <OwnerSelect
        computers={computers}
        conversation
        label="Conversation"
        onChange={onConversationOwnerChange}
        owner={conversationOwner}
      />
    </section>
  )
}
