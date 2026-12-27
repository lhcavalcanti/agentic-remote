import type { ComputerSummary } from '../../shared/contracts'
import type { NotificationScope } from '../../shared/notifications'
import type { CollapsedCategoryShows } from '../../shared/session-categories'
import type { AppearanceSetting, NewSessionBackendSetting, OracleResponseStyle } from '../../shared/settings-profile'
import type { ShortcutBinding, ShortcutDefinition, ShortcutId } from '../app-shortcuts'
import type { SettingsProfileState } from '../settings-profile'
import type { DefaultRuntimeSettings, DefaultSessionFolders } from '../session-setup/types'
import type { accentThemes } from './options'
import type { AudioOwnerSetting } from '../../shared/audio-owners'
import type { RailOrderSettingProps } from './RailOrderSetting'

export type StatuslineSettings = {
  enabled: boolean
  computer: boolean
  provider: boolean
  path: boolean
  status: boolean
  queue: boolean
  backgroundTasks: boolean
  sessionId: boolean
  model: boolean
  effort: boolean
  contextTier: boolean
  contextUsage: boolean
  mode: boolean
  permissions: boolean
  update: boolean
}

export type AccentTheme = (typeof accentThemes)[number]['id']

export type AppSettingsDialogProps = {
  onDisplayNameChange?: (name: string) => void
  open: boolean
  computers: ComputerSummary[]
  onComputerAdded?: (computer: ComputerSummary) => void
  onComputerReconnected?: (computer: ComputerSummary) => void
  onComputerReplaced?: (previousComputerId: string, computer: ComputerSummary) => void
  onComputerRemoved?: (computerId: string, lifecycleGeneration?: string) => void
  onCheckComputerConnections?: () => Promise<ComputerSummary[]>
  onOpenHostMonitor?: () => void
  onClose: () => void
  onApplyUpdate: () => void
  onUpdateReady: (registration: ServiceWorkerRegistration) => void
  defaultRuntimes: DefaultRuntimeSettings
  onDefaultRuntimesChange: (settings: DefaultRuntimeSettings) => void
  defaultSessionFolders: DefaultSessionFolders
  onDefaultSessionFoldersChange: (settings: DefaultSessionFolders) => void
  newSessionBackend: NewSessionBackendSetting
  onNewSessionBackendChange: (backend: NewSessionBackendSetting) => void
  accentTheme: AccentTheme
  onAccentThemeChange: (theme: AccentTheme) => void
  appearance: AppearanceSetting
  onAppearanceChange: (appearance: AppearanceSetting) => void
  settingsSync: SettingsProfileState
  /** A refused or conflicting setting, which the classic dialog shows itself. */
  settingsNotice?: string
  onDismissSettingsNotice?: () => void
  oracleResponseStyle: OracleResponseStyle
  onOracleResponseStyleChange: (style: OracleResponseStyle) => void
  notificationScope: NotificationScope
  onNotificationScopeChange: (scope: NotificationScope) => void
  transcriptionOwner?: AudioOwnerSetting
  onTranscriptionOwnerChange: (owner: AudioOwnerSetting) => void
  conversationOwner?: AudioOwnerSetting
  onConversationOwnerChange: (owner: AudioOwnerSetting) => void
  schedulerAllowAllForOracle?: boolean
  onSchedulerAllowAllForOracleChange?: (allowed: boolean) => void
  statusline: StatuslineSettings
  onStatuslineChange: (settings: StatuslineSettings) => void
  /** What a collapsed category keeps in sight, kept on the hub with its categories. */
  collapsedCategoryShows: CollapsedCategoryShows
  /** Why the hub cannot keep that choice now, if it cannot. */
  collapsedCategoryShowsUnavailable?: string
  onCollapsedCategoryShowsChange: (value: CollapsedCategoryShows) => void
  /** The desktop rail's order; unset where the rail is not shown (phone, classic UI). */
  railOrder?: RailOrderSettingProps
  shortcuts: ShortcutDefinition[]
  shortcutOverrides: Partial<Record<ShortcutId, ShortcutBinding>>
  onShortcutsChange: (
    overrides: Partial<Record<ShortcutId, ShortcutBinding>>,
  ) => void
  updateRegistration?: ServiceWorkerRegistration
  updatingApp: boolean
  /** The element to open at, such as Oracle's model; the top when unset. */
  initialSection?: string
}
