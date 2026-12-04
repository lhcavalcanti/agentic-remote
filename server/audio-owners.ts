import type { ComputerSummary } from '../shared/contracts.js'
import {
  audioOwnerBinding,
  migrateLegacyAudioOwner,
} from '../shared/audio-owners.js'
import type { SettingsProfileValues } from '../shared/settings-profile.js'
import type { SettingsProfileStore } from './settings-profile-store.js'

export interface LegacyAudioOwners {
  transcription?: string
  conversation?: string
}

/**
 * Seeds both owners once. Legacy names and IDs are resolved against one
 * pairing snapshot; an unresolved value is persisted so a later pairing
 * cannot silently claim it.
 */
export async function initializeAudioOwners(
  store: SettingsProfileStore,
  computers: readonly ComputerSummary[],
  legacy: LegacyAudioOwners,
): Promise<void> {
  const snapshot = store.snapshot()
  const local = computers.find((computer) => computer.isLocal)
  if (!local) throw new Error('The hub computer is unavailable')
  const values: SettingsProfileValues = {}
  if (!snapshot.values.transcriptionOwner) {
    values.transcriptionOwner = legacy.transcription
      ? migrateLegacyAudioOwner(legacy.transcription, computers)
      : audioOwnerBinding(local)
  }
  if (!snapshot.values.conversationOwner) {
    values.conversationOwner = legacy.conversation
      ? migrateLegacyAudioOwner(legacy.conversation, computers)
      : audioOwnerBinding(local)
  }
  if (Object.keys(values).length > 0) await store.seed(values)
}
