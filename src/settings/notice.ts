import type { SettingsProfileKey } from '../../shared/settings-profile'
import type { SettingsProfileState } from '../settings-profile'

export const settingNames: Record<SettingsProfileKey, string> = {
  appearance: 'Appearance',
  accent: 'Accent',
  statusline: 'Status line',
  newSessionRuntimes: 'New-session models',
  newSessionFolders: 'New-session folders',
  newSessionBackend: 'New-session backend',
  sessionSort: 'Session sort',
  computerOrder: 'Computer order',
  railOrder: 'Rail order',
  oracleResponseStyle: 'Oracle’s response style',
  notificationScope: 'What notifies you',
  previewFeatures: 'Preview features',
  schedulerAllowAllForOracle: 'Oracle schedule permissions',
  displayName: 'Display name',
  transcriptionOwner: 'Dictation and transcription computer',
  conversationOwner: 'Conversation computer',
}

/** What the app reports of a setting the hub refused or another device changed first. */
export function settingsNotice(state: SettingsProfileState): string | undefined {
  if (state.conflicts.length) {
    const names = state.conflicts.map((key) => settingNames[key])
    return `${names.join(', ')} ${names.length === 1 ? 'was' : 'were'} changed on another device first, so this device now uses that choice.`
  }
  if (!state.refused) return undefined
  return state.refusedKey
    ? `${settingNames[state.refusedKey]} wasn’t saved: ${state.refused}`
    : `Couldn’t save a setting: ${state.refused}`
}
