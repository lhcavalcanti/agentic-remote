import type { ComputerSummary } from './contracts.js'

export const MAX_AUDIO_OWNER_LABEL_LENGTH = 200
export const TRANSCRIPTION_OWNER_HEADER = 'x-agentic-remote-transcription-owner'
export const PINNED_TRANSCRIPTION_PATH = '/api/transcriptions/pinned'
/** The code of the one 422 that says nothing was said; an older computer sends none. */
export const NO_SPEECH = 'NO_SPEECH'
export const PINNED_DICTATION_TICKETS_PATH = '/api/dictation/pinned-tickets'
export const TRANSCRIPTION_PIN_PROTOCOL_UNAVAILABLE =
  'The hub no longer supports this transcription pairing. Reload the page before trying again.'

export interface AudioOwnerPin {
  computerId: string
  lifecycleGeneration: string
}

export function audioOwnerPin({ computerId, lifecycleGeneration }: AudioOwnerPin): AudioOwnerPin {
  return { computerId, lifecycleGeneration }
}

export function sameAudioOwnerPin(left: AudioOwnerPin | undefined, right: AudioOwnerPin | undefined): boolean {
  if (!left || !right) return left === right
  return left.computerId === right.computerId && left.lifecycleGeneration === right.lifecycleGeneration
}

export interface AudioOwnerBinding extends AudioOwnerPin {
  /** Last known name, used only while the bound pairing is unavailable. */
  computerName: string
}

export interface UnresolvedAudioOwner {
  unavailable: true
  legacyValue: string
}

export type AudioOwnerSetting = AudioOwnerBinding | UnresolvedAudioOwner

export type AudioOwnerValidation =
  | { valid: true; computer: ComputerSummary; binding: AudioOwnerBinding }
  | {
      valid: false
      reason: 'legacy-unresolved' | 'missing' | 'replaced'
      computerName: string
      message: string
    }

export function isAudioOwnerBinding(
  owner: AudioOwnerSetting,
): owner is AudioOwnerBinding {
  return !('unavailable' in owner)
}

/**
 * Resolves only an exact durable pairing. Names are display metadata and never
 * participate after a legacy selection has migrated.
 */
export function validateAudioOwner(
  owner: AudioOwnerSetting,
  computers: readonly ComputerSummary[],
): AudioOwnerValidation {
  if (!isAudioOwnerBinding(owner)) {
    return {
      valid: false,
      reason: 'legacy-unresolved',
      computerName: owner.legacyValue,
      message: `"${owner.legacyValue}" did not identify one paired computer. Choose it again.`,
    }
  }
  const computer = computers.find((candidate) => candidate.id === owner.computerId)
  if (!computer) {
    return {
      valid: false,
      reason: 'missing',
      computerName: owner.computerName,
      message: `${owner.computerName} is no longer paired. Choose a computer again.`,
    }
  }
  if (
    !computer.lifecycleGeneration
    || computer.lifecycleGeneration !== owner.lifecycleGeneration
  ) {
    return {
      valid: false,
      reason: 'replaced',
      computerName: computer.name,
      message: `${computer.name} was paired again. Choose it again before sending audio.`,
    }
  }
  return { valid: true, computer, binding: owner }
}

/**
 * A legacy name or ID migrates only when all matching fields identify one
 * computer that does not require explicit selection.
 */
export function migrateLegacyAudioOwner(
  legacyValue: string,
  computers: readonly ComputerSummary[],
): AudioOwnerSetting {
  const label = legacyValue.trim()
  if (!label || label.length > MAX_AUDIO_OWNER_LABEL_LENGTH) {
    return { unavailable: true, legacyValue: label.slice(0, MAX_AUDIO_OWNER_LABEL_LENGTH) || 'Unspecified computer' }
  }
  const wanted = label.toLowerCase()
  const matches = computers.filter((computer) =>
    computer.id.toLowerCase() === wanted || computer.name.toLowerCase() === wanted)
  if (
    matches.length !== 1
    || !matches[0].lifecycleGeneration
    || matches[0].requiresExplicitAudioSelection
  ) {
    return { unavailable: true, legacyValue: label }
  }
  return audioOwnerBinding(matches[0])
}

export function audioOwnerBinding(
  computer: Pick<ComputerSummary, 'id' | 'name' | 'lifecycleGeneration'>,
): AudioOwnerBinding {
  if (!computer.lifecycleGeneration) {
    throw new Error(`${computer.name} has no durable pairing identity`)
  }
  return {
    computerId: computer.id,
    lifecycleGeneration: computer.lifecycleGeneration,
    computerName: computer.name.trim().slice(0, MAX_AUDIO_OWNER_LABEL_LENGTH) || 'Unnamed computer',
  }
}

export function sameAudioOwner(
  left: AudioOwnerSetting,
  right: AudioOwnerSetting,
): boolean {
  if (!isAudioOwnerBinding(left) || !isAudioOwnerBinding(right)) {
    return (
      !isAudioOwnerBinding(left)
      && !isAudioOwnerBinding(right)
      && left.legacyValue === right.legacyValue
    )
  }
  return sameAudioOwnerPin(left, right)
}
